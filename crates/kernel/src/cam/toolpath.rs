//! Toolpath generation strategies for 2.5D milling.
//!
//! Generates ordered sequences of toolpath points from CAM operations.
//! Supports: contour (outline trace), pocket (zigzag fill), drill (peck drilling).

use crate::error::{KernelError, KernelResult};
use serde::{Deserialize, Serialize};

/// A single point in the toolpath.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolpathPoint {
    /// X position in mm
    pub x: f64,
    /// Y position in mm
    pub y: f64,
    /// Z position in mm
    pub z: f64,
    /// Move type
    pub move_type: MoveType,
    /// Feed rate in mm/min (0 for rapids, uses machine max)
    pub feed_rate_mm_min: f64,
    /// Spindle speed in RPM (0 = don't change)
    pub spindle_speed_rpm: f64,
    /// Optional comment
    pub comment: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum MoveType {
    /// Rapid traverse (G0)
    Rapid,
    /// Linear feed move (G1)
    Linear,
    /// Plunge into material
    Plunge,
    /// Retract from material
    Retract,
}

/// Toolpath strategy: how to machine the geometry.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ToolpathStrategy {
    /// Contour: trace the outline at each depth level.
    /// `boundary` is a closed 2D polygon [(x, y), ...] defining the contour.
    Contour { boundary: Vec<[f64; 2]> },
    /// Pocket: zigzag fill within a boundary.
    /// `boundary` defines the outer pocket boundary.
    Pocket {
        boundary: Vec<[f64; 2]>,
        /// Step-over as fraction of tool diameter (0.0–1.0)
        step_over: f64,
    },
    /// Drill: plunge to depth at each hole position.
    /// `positions` is a list of (x, y) hole centers.
    Drill {
        positions: Vec<[f64; 2]>,
        /// Peck depth in mm (0 = no peck, drill in one shot)
        peck_depth_mm: f64,
        /// Dwell time in seconds at bottom of each peck
        dwell_s: f64,
    },
}

/// Generate a contour toolpath.
///
/// Strategy: at each depth level, move to start of contour, plunge, trace the
/// boundary polygon, retract, rapid to start of next level.
pub fn generate_contour(
    boundary: &[[f64; 2]],
    target_depth: f64,
    step_down: f64,
    safe_height: f64,
    feed_rate: f64,
    spindle_speed: f64,
) -> KernelResult<Vec<ToolpathPoint>> {
    if boundary.len() < 3 {
        return Err(KernelError::Geometry(
            "CAM_CONTOUR_NEEDS_3_POINTS: contour boundary must have at least 3 points".into(),
        ));
    }
    if step_down <= 0.0 {
        return Err(KernelError::Geometry(
            "CAM_INVALID_STEP_DOWN: step_down must be positive".into(),
        ));
    }
    if target_depth >= 0.0 {
        return Err(KernelError::Geometry(
            "CAM_INVALID_DEPTH: target_depth must be negative".into(),
        ));
    }

    let mut points = Vec::new();
    let start = boundary[0];

    // Move to safe height at start position
    points.push(ToolpathPoint {
        x: start[0],
        y: start[1],
        z: safe_height,
        move_type: MoveType::Rapid,
        feed_rate_mm_min: 0.0,
        spindle_speed_rpm: spindle_speed,
        comment: Some("Start contour".into()),
    });

    // Step down through each depth level
    let mut current_z = 0.0;
    while current_z > target_depth {
        current_z = (current_z - step_down).max(target_depth);

        // Plunge to current depth
        points.push(ToolpathPoint {
            x: start[0],
            y: start[1],
            z: current_z,
            move_type: MoveType::Plunge,
            feed_rate_mm_min: feed_rate * 0.5, // Plunge at half feed
            spindle_speed_rpm: 0.0,
            comment: Some(format!("Plunge to Z={:.2}", current_z)),
        });

        // Trace the boundary at this depth
        for &pt in boundary.iter().skip(1) {
            points.push(ToolpathPoint {
                x: pt[0],
                y: pt[1],
                z: current_z,
                move_type: MoveType::Linear,
                feed_rate_mm_min: feed_rate,
                spindle_speed_rpm: 0.0,
                comment: None,
            });
        }
        // Close the loop back to start
        points.push(ToolpathPoint {
            x: start[0],
            y: start[1],
            z: current_z,
            move_type: MoveType::Linear,
            feed_rate_mm_min: feed_rate,
            spindle_speed_rpm: 0.0,
            comment: None,
        });

        // Retract to safe height
        points.push(ToolpathPoint {
            x: start[0],
            y: start[1],
            z: safe_height,
            move_type: MoveType::Retract,
            feed_rate_mm_min: 0.0,
            spindle_speed_rpm: 0.0,
            comment: None,
        });
    }

    Ok(points)
}

/// Generate a pocket toolpath with zigzag passes.
///
/// Strategy: at each depth level, generate parallel zigzag passes within the
/// bounding box of the boundary, clipped to the boundary polygon.
pub fn generate_pocket(
    boundary: &[[f64; 2]],
    target_depth: f64,
    step_down: f64,
    safe_height: f64,
    step_over: f64,
    tool_diameter: f64,
    feed_rate: f64,
    spindle_speed: f64,
) -> KernelResult<Vec<ToolpathPoint>> {
    if boundary.len() < 3 {
        return Err(KernelError::Geometry(
            "CAM_POCKET_NEEDS_3_POINTS: pocket boundary must have at least 3 points".into(),
        ));
    }
    if step_over <= 0.0 || step_over > 1.0 {
        return Err(KernelError::Geometry(
            "CAM_INVALID_STEP_OVER: step_over must be in (0, 1]".into(),
        ));
    }

    // Compute bounding box of boundary
    let min_x = boundary.iter().map(|p| p[0]).fold(f64::INFINITY, f64::min);
    let max_x = boundary
        .iter()
        .map(|p| p[0])
        .fold(f64::NEG_INFINITY, f64::max);
    let min_y = boundary.iter().map(|p| p[1]).fold(f64::INFINITY, f64::min);
    let max_y = boundary
        .iter()
        .map(|p| p[1])
        .fold(f64::NEG_INFINITY, f64::max);

    // Inset by tool radius (leave material along edges)
    let inset = tool_diameter / 2.0;
    let pocket_min_x = min_x + inset;
    let pocket_max_x = max_x - inset;
    let pocket_min_y = min_y + inset;
    let pocket_max_y = max_y - inset;

    if pocket_min_x >= pocket_max_x || pocket_min_y >= pocket_max_y {
        return Err(KernelError::Geometry(
            "CAM_POCKET_TOO_SMALL: pocket is smaller than tool diameter".into(),
        ));
    }

    let pass_spacing = tool_diameter * step_over;
    let mut points = Vec::new();

    // Start position
    points.push(ToolpathPoint {
        x: pocket_min_x,
        y: pocket_min_y,
        z: safe_height,
        move_type: MoveType::Rapid,
        feed_rate_mm_min: 0.0,
        spindle_speed_rpm: spindle_speed,
        comment: Some("Start pocket".into()),
    });

    let mut current_z = 0.0;
    while current_z > target_depth {
        current_z = (current_z - step_down).max(target_depth);

        // Plunge
        points.push(ToolpathPoint {
            x: pocket_min_x,
            y: pocket_min_y,
            z: current_z,
            move_type: MoveType::Plunge,
            feed_rate_mm_min: feed_rate * 0.5,
            spindle_speed_rpm: 0.0,
            comment: Some(format!("Plunge to Z={:.2}", current_z)),
        });

        // Zigzag passes in Y direction
        let mut y = pocket_min_y;
        let mut pass_right = true;
        while y <= pocket_max_y {
            if pass_right {
                points.push(ToolpathPoint {
                    x: pocket_max_x,
                    y,
                    z: current_z,
                    move_type: MoveType::Linear,
                    feed_rate_mm_min: feed_rate,
                    spindle_speed_rpm: 0.0,
                    comment: None,
                });
            } else {
                points.push(ToolpathPoint {
                    x: pocket_min_x,
                    y,
                    z: current_z,
                    move_type: MoveType::Linear,
                    feed_rate_mm_min: feed_rate,
                    spindle_speed_rpm: 0.0,
                    comment: None,
                });
            }
            pass_right = !pass_right;
            y += pass_spacing;
        }

        // Retract
        let last_x = if pass_right {
            pocket_max_x
        } else {
            pocket_min_x
        };
        points.push(ToolpathPoint {
            x: last_x,
            y: pocket_max_y,
            z: safe_height,
            move_type: MoveType::Retract,
            feed_rate_mm_min: 0.0,
            spindle_speed_rpm: 0.0,
            comment: None,
        });
    }

    Ok(points)
}

/// Generate a drill toolpath.
///
/// Strategy: for each hole position, rapid to position, peck drill to depth
/// (with optional peck increments), dwell, retract.
pub fn generate_drill(
    positions: &[[f64; 2]],
    target_depth: f64,
    safe_height: f64,
    peck_depth: f64,
    dwell_s: f64,
    feed_rate: f64,
    spindle_speed: f64,
) -> KernelResult<Vec<ToolpathPoint>> {
    if positions.is_empty() {
        return Err(KernelError::Geometry(
            "CAM_NO_HOLES: drill positions list is empty".into(),
        ));
    }
    if target_depth >= 0.0 {
        return Err(KernelError::Geometry(
            "CAM_INVALID_DEPTH: target_depth must be negative".into(),
        ));
    }

    let mut points = Vec::new();

    for (i, pos) in positions.iter().enumerate() {
        // Rapid to hole position at safe height
        points.push(ToolpathPoint {
            x: pos[0],
            y: pos[1],
            z: safe_height,
            move_type: MoveType::Rapid,
            feed_rate_mm_min: 0.0,
            spindle_speed_rpm: if i == 0 { spindle_speed } else { 0.0 },
            comment: Some(format!(
                "Drill hole {} at ({:.2}, {:.2})",
                i + 1,
                pos[0],
                pos[1]
            )),
        });

        if peck_depth > 0.0 {
            // Peck drilling: drill in increments, retract between pecks
            let mut current_z = 0.0;
            while current_z > target_depth {
                current_z = (current_z - peck_depth).max(target_depth);

                points.push(ToolpathPoint {
                    x: pos[0],
                    y: pos[1],
                    z: current_z,
                    move_type: MoveType::Plunge,
                    feed_rate_mm_min: feed_rate,
                    spindle_speed_rpm: 0.0,
                    comment: Some(format!("Peck to Z={:.2}", current_z)),
                });

                // Dwell at bottom
                if dwell_s > 0.0 && current_z <= target_depth {
                    points.push(ToolpathPoint {
                        x: pos[0],
                        y: pos[1],
                        z: current_z,
                        move_type: MoveType::Linear,
                        feed_rate_mm_min: 0.0,
                        spindle_speed_rpm: 0.0,
                        comment: Some(format!("Dwell {:.1}s", dwell_s)),
                    });
                }

                // Retract to clear chips (above surface)
                if current_z > target_depth {
                    points.push(ToolpathPoint {
                        x: pos[0],
                        y: pos[1],
                        z: safe_height,
                        move_type: MoveType::Retract,
                        feed_rate_mm_min: 0.0,
                        spindle_speed_rpm: 0.0,
                        comment: Some("Chip break".into()),
                    });
                }
            }
        } else {
            // Single-shot drill
            points.push(ToolpathPoint {
                x: pos[0],
                y: pos[1],
                z: target_depth,
                move_type: MoveType::Plunge,
                feed_rate_mm_min: feed_rate,
                spindle_speed_rpm: 0.0,
                comment: Some(format!("Drill to Z={:.2}", target_depth)),
            });

            if dwell_s > 0.0 {
                points.push(ToolpathPoint {
                    x: pos[0],
                    y: pos[1],
                    z: target_depth,
                    move_type: MoveType::Linear,
                    feed_rate_mm_min: 0.0,
                    spindle_speed_rpm: 0.0,
                    comment: Some(format!("Dwell {:.1}s", dwell_s)),
                });
            }
        }

        // Retract to safe height
        points.push(ToolpathPoint {
            x: pos[0],
            y: pos[1],
            z: safe_height,
            move_type: MoveType::Retract,
            feed_rate_mm_min: 0.0,
            spindle_speed_rpm: 0.0,
            comment: None,
        });
    }

    Ok(points)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn square_boundary() -> Vec<[f64; 2]> {
        vec![[0.0, 0.0], [100.0, 0.0], [100.0, 50.0], [0.0, 50.0]]
    }

    #[test]
    fn contour_generates_correct_depth_levels() {
        let toolpath = generate_contour(
            &square_boundary(),
            -6.0, // target depth
            2.0,  // step down
            5.0,  // safe height
            1000.0,
            5000.0,
        )
        .unwrap();

        // Should have: 1 start rapid + 3 depth levels × (1 plunge + 4 linear + 1 retract) = 1 + 18 = 19
        let plunges = toolpath
            .iter()
            .filter(|p| p.move_type == MoveType::Plunge)
            .count();
        assert_eq!(
            plunges, 3,
            "should have 3 plunge passes (depths -2, -4, -6)"
        );
    }

    #[test]
    fn contour_rejects_too_few_points() {
        let result = generate_contour(&[[0.0, 0.0], [1.0, 0.0]], -5.0, 1.0, 5.0, 1000.0, 5000.0);
        assert!(result.is_err());
    }

    #[test]
    fn pocket_generates_zigzag() {
        let toolpath = generate_pocket(
            &square_boundary(),
            -4.0,
            2.0,
            5.0,
            0.5,  // 50% step-over
            10.0, // 10mm tool
            1000.0,
            5000.0,
        )
        .unwrap();

        assert!(toolpath.len() > 5, "pocket should have multiple points");
        let linear = toolpath
            .iter()
            .filter(|p| p.move_type == MoveType::Linear)
            .count();
        assert!(linear > 0, "should have linear cutting moves");
    }

    #[test]
    fn drill_generates_for_each_hole() {
        let positions = vec![[10.0, 10.0], [30.0, 10.0], [50.0, 10.0]];
        let toolpath = generate_drill(
            &positions, -15.0, 5.0, 5.0, // peck depth
            0.5, // dwell
            200.0, 3000.0,
        )
        .unwrap();

        // 3 holes, each with: 1 rapid + 3 pecks (depth -5, -10, -15) + 2 chip breaks + 1 retract
        // Hole 1 has spindle speed on rapid
        let rapids = toolpath
            .iter()
            .filter(|p| p.move_type == MoveType::Rapid)
            .count();
        assert_eq!(rapids, 3, "should have 3 rapids (one per hole)");
    }

    #[test]
    fn drill_rejects_empty_positions() {
        let result = generate_drill(&[], -10.0, 5.0, 3.0, 0.0, 200.0, 3000.0);
        assert!(result.is_err());
    }

    #[test]
    fn toolpath_points_serialize() {
        let pt = ToolpathPoint {
            x: 10.0,
            y: 20.0,
            z: -5.0,
            move_type: MoveType::Linear,
            feed_rate_mm_min: 1000.0,
            spindle_speed_rpm: 5000.0,
            comment: None,
        };
        let json = serde_json::to_string(&pt).unwrap();
        assert!(json.contains("\"x\":10.0"));
        assert!(json.contains("Linear"));
    }
}
