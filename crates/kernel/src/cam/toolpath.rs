//! Toolpath generation strategies for 2.5D milling.
//!
//! Generates ordered sequences of toolpath points from CAM operations.
//! Supports: contour (outline trace), pocket (zigzag fill), drill (peck drilling).

use crate::error::{KernelError, KernelResult};
use serde::{Deserialize, Serialize};

/// A lead-in/out ramp configuration.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RampConfig {
    /// Ramp angle in degrees (typically 5–15°). Helical entry at this angle.
    pub angle_deg: f64,
    /// Ramp length along the boundary before reaching full depth, in mm.
    /// Computed as `step_down / tan(angle)`.
    pub length_mm: f64,
}

impl RampConfig {
    /// Compute ramp length from step-down and ramp angle.
    pub fn new(angle_deg: f64, step_down_mm: f64) -> Self {
        let angle_rad = angle_deg.to_radians();
        let length = if angle_rad > 0.0 {
            step_down_mm / angle_rad.tan()
        } else {
            0.0
        };
        RampConfig {
            angle_deg,
            length_mm: length,
        }
    }
}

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

/// Move type for toolpath points.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub enum MoveType {
    /// Rapid traverse (G0)
    Rapid,
    /// Linear feed move (G1)
    Linear,
    /// Plunge into material
    Plunge,
    /// Retract from material
    Retract,
    /// Arc clockwise (G2)
    ArcCw {
        /// Center offset [Ix, Jy] relative to start point
        center_offset: [f64; 2],
        /// End X position
        end_x: f64,
        /// End Y position
        end_y: f64,
    },
    /// Arc counter-clockwise (G3)
    ArcCcw {
        /// Center offset [Ix, Jy] relative to start point
        center_offset: [f64; 2],
        /// End X position
        end_x: f64,
        /// End Y position
        end_y: f64,
    },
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
    /// FinishPass: light spring pass at final depth with higher feed rate.
    /// `boundary` same contour polygon, `finish_feed_factor` (0.0–1.0) applied to
    /// base feed rate; if 0.0, defaults to 0.5.
    FinishPass {
        boundary: Vec<[f64; 2]>,
        finish_feed_factor: f64,
    },
    /// ProfileFromGeometry: extract a 2D wire from an OCCT face boundary,
    /// project to XY plane, then contour machine along that wire.
    /// `face_boundary_3d` is the ordered list of 3D points along the face edge.
    ProfileFromGeometry { face_boundary_3d: Vec<[f64; 3]> },
}

/// Generate a contour toolpath.
///
/// Strategy: at each depth level, move to start of contour, plunge, trace the
/// boundary polygon, retract, rapid to start of next level.
///
/// If `ramp_angle_deg` is Some, helical ramp-in is used at each depth level
/// instead of a vertical plunge, improving tool life.
pub fn generate_contour(
    boundary: &[[f64; 2]],
    target_depth: f64,
    step_down: f64,
    safe_height: f64,
    feed_rate: f64,
    spindle_speed: f64,
    ramp_angle_deg: Option<f64>,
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

        // Entry move: ramp or plunge
        if let Some(ramp_angle) = ramp_angle_deg {
            let ramp = RampConfig::new(ramp_angle, step_down);
            // Helical ramp along the first edge of the boundary
            let ramp_seg_count = 4;
            let ramp_seg_len = ramp.length_mm / ramp_seg_count as f64;
            let edge_dx = boundary[1][0] - start[0];
            let edge_dy = boundary[1][1] - start[1];
            let edge_len = (edge_dx * edge_dx + edge_dy * edge_dy).sqrt();
            let prev_z = current_z + step_down;
            for seg in 0..ramp_seg_count {
                let frac = (seg + 1) as f64 / ramp_seg_count as f64;
                let seg_z = prev_z - (current_z - prev_z).abs() * frac;
                let seg_x = if edge_len > 0.0 {
                    start[0] + edge_dx / edge_len * ramp_seg_len * (seg + 1) as f64
                } else {
                    start[0]
                };
                let seg_y = if edge_len > 0.0 {
                    start[1] + edge_dy / edge_len * ramp_seg_len * (seg + 1) as f64
                } else {
                    start[1]
                };
                points.push(ToolpathPoint {
                    x: seg_x,
                    y: seg_y,
                    z: seg_z,
                    move_type: MoveType::Linear,
                    feed_rate_mm_min: feed_rate * 0.6,
                    spindle_speed_rpm: 0.0,
                    comment: Some(format!("Ramp segment {}/{}", seg + 1, ramp_seg_count)),
                });
            }
        } else {
            // Vertical plunge at half feed
            points.push(ToolpathPoint {
                x: start[0],
                y: start[1],
                z: current_z,
                move_type: MoveType::Plunge,
                feed_rate_mm_min: feed_rate * 0.5,
                spindle_speed_rpm: 0.0,
                comment: Some(format!("Plunge to Z={:.2}", current_z)),
            });
        }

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

        // Lead-out ramp along last boundary edge before retract
        if let Some(ramp_angle) = ramp_angle_deg {
            let ramp = RampConfig::new(ramp_angle, step_down);
            let ramp_seg_count = 4;
            let ramp_seg_len = ramp.length_mm / ramp_seg_count as f64;
            let last = boundary[boundary.len() - 1];
            let edge_dx = start[0] - last[0];
            let edge_dy = start[1] - last[1];
            let edge_len = (edge_dx * edge_dx + edge_dy * edge_dy).sqrt();
            for seg in 0..ramp_seg_count {
                let frac = (seg + 1) as f64 / ramp_seg_count as f64;
                let seg_z = current_z + (step_down * frac);
                let seg_x = if edge_len > 0.0 {
                    start[0] + edge_dx / edge_len * ramp_seg_len * (seg + 1) as f64
                } else {
                    start[0]
                };
                let seg_y = if edge_len > 0.0 {
                    start[1] + edge_dy / edge_len * ramp_seg_len * (seg + 1) as f64
                } else {
                    start[1]
                };
                points.push(ToolpathPoint {
                    x: seg_x,
                    y: seg_y,
                    z: seg_z,
                    move_type: MoveType::Linear,
                    feed_rate_mm_min: feed_rate * 0.6,
                    spindle_speed_rpm: 0.0,
                    comment: Some(format!("Lead-out ramp {}/{}", seg + 1, ramp_seg_count)),
                });
            }
        }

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
#[allow(clippy::too_many_arguments)]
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

/// Generate a finish pass toolpath.
///
/// Strategy: single spring pass at final depth with reduced feed for better surface finish.
/// `finish_feed_factor` is applied to base feed_rate (0.0 defaults to 0.5).
pub fn generate_finish_pass(
    boundary: &[[f64; 2]],
    target_depth: f64,
    safe_height: f64,
    feed_rate: f64,
    spindle_speed: f64,
    finish_feed_factor: f64,
) -> KernelResult<Vec<ToolpathPoint>> {
    if boundary.len() < 3 {
        return Err(KernelError::Geometry(
            "CAM_FINISH_NEEDS_3_POINTS: boundary must have at least 3 points".into(),
        ));
    }
    if target_depth >= 0.0 {
        return Err(KernelError::Geometry(
            "CAM_INVALID_DEPTH: target_depth must be negative".into(),
        ));
    }

    let factor = if finish_feed_factor > 0.0 && finish_feed_factor <= 1.0 {
        finish_feed_factor
    } else {
        0.5
    };
    let finish_feed = feed_rate * factor;

    let mut points = Vec::new();
    let start = boundary[0];

    points.push(ToolpathPoint {
        x: start[0],
        y: start[1],
        z: safe_height,
        move_type: MoveType::Rapid,
        feed_rate_mm_min: 0.0,
        spindle_speed_rpm: spindle_speed,
        comment: Some("Finish pass start".into()),
    });

    // Plunge to final depth
    points.push(ToolpathPoint {
        x: start[0],
        y: start[1],
        z: target_depth,
        move_type: MoveType::Plunge,
        feed_rate_mm_min: finish_feed * 0.5,
        spindle_speed_rpm: 0.0,
        comment: Some(format!("Finish plunge to Z={:.2}", target_depth)),
    });

    // Single trace around boundary
    for &pt in boundary.iter().skip(1) {
        points.push(ToolpathPoint {
            x: pt[0],
            y: pt[1],
            z: target_depth,
            move_type: MoveType::Linear,
            feed_rate_mm_min: finish_feed,
            spindle_speed_rpm: 0.0,
            comment: None,
        });
    }
    // Close loop
    points.push(ToolpathPoint {
        x: start[0],
        y: start[1],
        z: target_depth,
        move_type: MoveType::Linear,
        feed_rate_mm_min: finish_feed,
        spindle_speed_rpm: 0.0,
        comment: None,
    });

    // Retract
    points.push(ToolpathPoint {
        x: start[0],
        y: start[1],
        z: safe_height,
        move_type: MoveType::Retract,
        feed_rate_mm_min: 0.0,
        spindle_speed_rpm: 0.0,
        comment: Some("Finish pass complete".into()),
    });

    Ok(points)
}

/// Generate a profile toolpath from a 3D face boundary.
///
/// Projects the 3D edge points to XY (ignores Z), then generates a contour
/// toolpath at the specified target depth.
pub fn generate_profile_from_geometry(
    face_boundary_3d: &[[f64; 3]],
    target_depth: f64,
    step_down: f64,
    safe_height: f64,
    feed_rate: f64,
    spindle_speed: f64,
) -> KernelResult<Vec<ToolpathPoint>> {
    if face_boundary_3d.len() < 3 {
        return Err(KernelError::Geometry(
            "CAM_PROFILE_NEEDS_3_POINTS: face boundary must have at least 3 points".into(),
        ));
    }

    // Project to XY plane
    let boundary_2d: Vec<[f64; 2]> = face_boundary_3d.iter().map(|p| [p[0], p[1]]).collect();

    generate_contour(
        &boundary_2d,
        target_depth,
        step_down,
        safe_height,
        feed_rate,
        spindle_speed,
        None,
    )
}

/// Add coolant control commands to G-code output.
pub fn inject_coolant(lines: &mut Vec<String>, coolant_on: bool) {
    if coolant_on {
        lines.push("M8 (coolant flood on)".into());
    } else {
        lines.push("M9 (coolant off)".into());
    }
}

/// Generate arc-interpolated circular toolpath segments.
///
/// For a circular arc defined by center, radius, start_angle, and end_angle,
/// generates `MoveType::ArcCw` or `MoveType::ArcCcw` points that emit G2/G3
/// commands in the G-code output. This replaces linear chord approximations
/// with true arc moves for smoother surface finish on circular features.
// The nine parameters are the typed arc-contour contract (geometry + feed +
// speed + heights); a struct would churn every call site without adding
// meaning.
#[allow(clippy::too_many_arguments)]
pub fn generate_arc_contour(
    center: [f64; 2],
    radius: f64,
    start_angle_rad: f64,
    end_angle_rad: f64,
    clockwise: bool,
    target_depth: f64,
    safe_height: f64,
    feed_rate: f64,
    spindle_speed: f64,
) -> KernelResult<Vec<ToolpathPoint>> {
    if radius <= 0.0 {
        return Err(KernelError::Geometry(
            "CAM_ARC_INVALID_RADIUS: radius must be positive".into(),
        ));
    }
    if target_depth >= 0.0 {
        return Err(KernelError::Geometry(
            "CAM_INVALID_DEPTH: target_depth must be negative".into(),
        ));
    }

    let mut points = Vec::new();

    // Start position on the arc
    let start_x = center[0] + radius * start_angle_rad.cos();
    let start_y = center[1] + radius * start_angle_rad.sin();

    points.push(ToolpathPoint {
        x: start_x,
        y: start_y,
        z: safe_height,
        move_type: MoveType::Rapid,
        feed_rate_mm_min: 0.0,
        spindle_speed_rpm: spindle_speed,
        comment: Some("Arc contour start".into()),
    });

    // Plunge to depth
    points.push(ToolpathPoint {
        x: start_x,
        y: start_y,
        z: target_depth,
        move_type: MoveType::Plunge,
        feed_rate_mm_min: feed_rate * 0.5,
        spindle_speed_rpm: 0.0,
        comment: Some(format!("Plunge to Z={:.2}", target_depth)),
    });

    // Compute end point
    let end_x = center[0] + radius * end_angle_rad.cos();
    let end_y = center[1] + radius * end_angle_rad.sin();

    // Center offset relative to start point (I, J in G-code)
    let i_offset = center[0] - start_x;
    let j_offset = center[1] - start_y;

    let move_type = if clockwise {
        MoveType::ArcCw {
            center_offset: [i_offset, j_offset],
            end_x,
            end_y,
        }
    } else {
        MoveType::ArcCcw {
            center_offset: [i_offset, j_offset],
            end_x,
            end_y,
        }
    };

    points.push(ToolpathPoint {
        x: end_x,
        y: end_y,
        z: target_depth,
        move_type,
        feed_rate_mm_min: feed_rate,
        spindle_speed_rpm: 0.0,
        comment: Some(format!(
            "Arc {} R={:.2}",
            if clockwise { "CW" } else { "CCW" },
            radius
        )),
    });

    // Retract
    points.push(ToolpathPoint {
        x: end_x,
        y: end_y,
        z: safe_height,
        move_type: MoveType::Retract,
        feed_rate_mm_min: 0.0,
        spindle_speed_rpm: 0.0,
        comment: Some("Arc contour complete".into()),
    });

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
            None, // no ramp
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
    fn contour_with_ramp_generates_ramp_segments() {
        let toolpath = generate_contour(
            &square_boundary(),
            -4.0,
            2.0,
            5.0,
            1000.0,
            5000.0,
            Some(10.0), // 10° ramp angle
        )
        .unwrap();

        // Ramp should produce linear segments instead of plunges
        let ramp_moves: Vec<_> = toolpath
            .iter()
            .filter(|p| {
                p.comment
                    .as_deref()
                    .unwrap_or("")
                    .starts_with("Ramp segment")
            })
            .collect();
        assert_eq!(
            ramp_moves.len(),
            8,
            "should have 8 ramp segments (4 per depth level)"
        );
    }

    #[test]
    fn contour_rejects_too_few_points() {
        let result = generate_contour(
            &[[0.0, 0.0], [1.0, 0.0]],
            -5.0,
            1.0,
            5.0,
            1000.0,
            5000.0,
            None,
        );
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

    #[test]
    fn finish_pass_single_trace() {
        let toolpath = generate_finish_pass(
            &square_boundary(),
            -8.0,
            5.0,
            1000.0,
            5000.0,
            0.4, // 40% of base feed
        )
        .unwrap();

        // Should have: 1 rapid + 1 plunge + 4 boundary segments (close reuses start point from loop) + 1 retract = 7
        assert_eq!(toolpath.len(), 7);
        let plunge = toolpath
            .iter()
            .find(|p| p.move_type == MoveType::Plunge)
            .unwrap();
        assert!(
            (plunge.feed_rate_mm_min - 200.0).abs() < 1.0,
            "plunge should be at 40% of 1000 / 2 = 200"
        );
    }

    #[test]
    fn profile_from_geometry_projects_to_xy() {
        let face_3d = vec![
            [0.0, 0.0, 10.0],
            [50.0, 0.0, 10.0],
            [50.0, 30.0, 10.0],
            [0.0, 30.0, 10.0],
        ];
        let toolpath =
            generate_profile_from_geometry(&face_3d, -5.0, 2.5, 5.0, 800.0, 6000.0).unwrap();

        // Should have Z values at -2.5 and -5.0 (two depth levels), all XY projected
        let linear: Vec<_> = toolpath
            .iter()
            .filter(|p| p.move_type == MoveType::Linear)
            .collect();
        assert!(!linear.is_empty());
        // All Z coords on cutting moves should be negative
        for pt in &linear {
            assert!(
                pt.z < 0.0,
                "projected profile Z should be negative, got {}",
                pt.z
            );
        }
    }

    #[test]
    fn ramp_config_computes_length() {
        let ramp = RampConfig::new(10.0, 2.0);
        // length = 2.0 / tan(10°) ≈ 2.0 / 0.1763 ≈ 11.34
        assert!((ramp.length_mm - 11.34).abs() < 0.5);
    }

    #[test]
    fn coolant_inject_adds_m8_m9() {
        let mut lines = Vec::new();
        inject_coolant(&mut lines, true);
        assert!(lines.last().unwrap().contains("M8"));
        inject_coolant(&mut lines, false);
        assert!(lines.last().unwrap().contains("M9"));
    }

    #[test]
    fn contour_with_ramp_has_lead_out() {
        let toolpath = generate_contour(
            &square_boundary(),
            -4.0,
            2.0,
            5.0,
            1000.0,
            5000.0,
            Some(10.0),
        )
        .unwrap();

        let lead_out: Vec<_> = toolpath
            .iter()
            .filter(|p| {
                p.comment
                    .as_deref()
                    .unwrap_or("")
                    .starts_with("Lead-out ramp")
            })
            .collect();
        assert_eq!(
            lead_out.len(),
            8,
            "should have 8 lead-out ramp segments (4 per depth level)"
        );
    }

    #[test]
    fn arc_contour_generates_arc_move() {
        let toolpath = generate_arc_contour(
            [50.0, 50.0],         // center
            30.0,                 // radius
            0.0,                  // start angle
            std::f64::consts::PI, // end angle (half circle)
            false,                // counter-clockwise
            -5.0,
            5.0,
            800.0,
            6000.0,
        )
        .unwrap();

        // Should have: rapid + plunge + arc + retract = 4 points
        assert_eq!(toolpath.len(), 4);
        let arc = toolpath
            .iter()
            .find(|p| matches!(p.move_type, MoveType::ArcCcw { .. }))
            .unwrap();
        if let MoveType::ArcCcw {
            center_offset,
            end_x,
            end_y,
        } = &arc.move_type
        {
            // End point should be at (20, 50) for half-circle CCW from (80, 50)
            assert!(
                (end_x - 20.0).abs() < 0.1,
                "end_x should be ≈20, got {end_x}"
            );
            assert!(
                (end_y - 50.0).abs() < 0.1,
                "end_y should be ≈50, got {end_y}"
            );
            // Center offset I = 50-80 = -30, J = 50-50 = 0
            assert!((center_offset[0] - (-30.0)).abs() < 0.1);
            assert!(center_offset[1].abs() < 0.1);
        } else {
            panic!("expected ArcCcw move type");
        }
    }

    #[test]
    fn arc_contour_cw_direction() {
        let toolpath = generate_arc_contour(
            [0.0, 0.0],
            10.0,
            0.0,
            std::f64::consts::FRAC_PI_2,
            true, // clockwise
            -3.0,
            5.0,
            500.0,
            3000.0,
        )
        .unwrap();

        assert_eq!(toolpath.len(), 4);
        assert!(toolpath
            .iter()
            .any(|p| matches!(p.move_type, MoveType::ArcCw { .. })));
    }

    #[test]
    fn arc_contour_rejects_bad_params() {
        assert!(
            generate_arc_contour([0.0, 0.0], -5.0, 0.0, 1.0, false, -5.0, 5.0, 100.0, 1000.0)
                .is_err()
        );
        assert!(
            generate_arc_contour([0.0, 0.0], 5.0, 0.0, 1.0, false, 5.0, 10.0, 100.0, 1000.0)
                .is_err()
        );
    }

    // -----------------------------------------------------------------------
    // T2.1A — CAM toolpath validation tests
    // -----------------------------------------------------------------------

    /// Verify that pocket step-over controls the number of lateral passes.
    /// With a 100mm × 50mm boundary, 10mm tool, and 50% step-over:
    /// pass_spacing = 10 * 0.5 = 5mm
    /// pocket width in Y = 50 - 2*(10/2) = 40mm
    /// expected Y passes ≈ 40/5 + 1 = 9
    #[test]
    fn pocket_step_over_controls_pass_count() {
        let boundary: Vec<[f64; 2]> = vec![[0.0, 0.0], [100.0, 0.0], [100.0, 50.0], [0.0, 50.0]];
        let tool_dia = 10.0;

        for (step_over, label, min_passes, max_passes) in [
            (0.5, "50%", 7, 11),
            (0.3, "30%", 11, 16),
            (0.8, "80%", 4, 7),
        ] {
            let toolpath = generate_pocket(
                &boundary, -4.0, 2.0, 5.0, step_over, tool_dia, 1000.0, 5000.0,
            )
            .unwrap();

            // Count unique Y positions of linear cutting moves at the first depth
            let mut first_z = None;
            let y_positions: Vec<f64> = toolpath
                .iter()
                .filter(|p| p.move_type == MoveType::Linear)
                .filter(|p| {
                    let z = first_z.get_or_insert(p.z);
                    (p.z - *z).abs() < 1e-6
                })
                .map(|p| p.y)
                .collect();
            let unique_y: std::collections::HashSet<i64> = y_positions
                .iter()
                .map(|y| (y * 1000.0).round() as i64)
                .collect();
            let pass_count = unique_y.len();

            eprintln!(
                "[pocket {label}] step_over={:.0}%, unique Y passes={}",
                step_over * 100.0,
                pass_count,
            );
            assert!(
                pass_count >= min_passes && pass_count <= max_passes,
                "[{label}] expected {}-{} Y passes, got {}",
                min_passes,
                max_passes,
                pass_count,
            );
        }
    }
}
