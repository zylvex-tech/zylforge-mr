//! G-code generator.
//!
//! Converts toolpath points into standard G-code (G0/G1, M3/M5, F, S).
//! Follows LinuxCNC / GRBL compatible conventions.

use super::toolpath::{MoveType, ToolpathPoint};

/// Generate G-code lines from a toolpath.
///
/// The header includes safety commands (G21 metric, G90 absolute, G17 XY plane).
/// The footer includes M5 spindle stop and M30 program end.
pub fn generate_gcode(
    toolpath: &[ToolpathPoint],
    tool_number: u32,
    program_number: u32,
) -> Vec<String> {
    let mut lines = Vec::new();

    // Header
    lines.push(format!("O{:04} (ZylForge CAM Program)", program_number));
    lines.push("G21 (metric, mm)".into());
    lines.push("G90 (absolute positioning)".into());
    lines.push("G17 (XY plane)".into());
    lines.push("G40 G80 (cancel cutter comp, cancel canned cycles)".into());
    lines.push(String::new());

    // Tool change
    lines.push(format!("T{} M6 (tool change)", tool_number));
    lines.push(String::new());

    let mut current_feed = 0.0f64;
    let mut current_spindle = 0.0f64;
    let mut spindle_on = false;

    for pt in toolpath {
        // Spindle control
        if pt.spindle_speed_rpm > 0.0 && pt.spindle_speed_rpm != current_spindle {
            if spindle_on {
                lines.push("M5 (spindle stop)".into());
            }
            lines.push(format!("S{:.0} M3 (spindle CW)", pt.spindle_speed_rpm));
            current_spindle = pt.spindle_speed_rpm;
            spindle_on = true;
        }

        match pt.move_type {
            MoveType::Rapid => {
                lines.push(format!("G0 X{:.4} Y{:.4} Z{:.4}", pt.x, pt.y, pt.z));
            }
            MoveType::Linear | MoveType::Plunge => {
                // Set feed rate if changed
                if pt.feed_rate_mm_min > 0.0 && (pt.feed_rate_mm_min - current_feed).abs() > 0.1 {
                    lines.push(format!("F{:.1}", pt.feed_rate_mm_min));
                    current_feed = pt.feed_rate_mm_min;
                }
                let mut line = format!("G1 X{:.4} Y{:.4} Z{:.4}", pt.x, pt.y, pt.z);
                if let Some(ref comment) = pt.comment {
                    line.push_str(&format!(" ({})", comment));
                }
                lines.push(line);
            }
            MoveType::Retract => {
                lines.push(format!("G0 Z{:.4}", pt.z));
            }
        }
    }

    // Footer
    lines.push(String::new());
    if spindle_on {
        lines.push("M5 (spindle stop)".into());
    }
    lines.push("G0 Z50.0 (retract to safe Z)".into());
    lines.push("G0 X0 Y0 (return to origin)".into());
    lines.push("M30 (program end)".into());

    lines
}

/// Compute total distance and time estimate from a toolpath.
pub fn compute_toolpath_stats(toolpath: &[ToolpathPoint]) -> (f64, f64, u32, u32) {
    let mut total_distance = 0.0f64;
    let mut total_time = 0.0f64;
    let mut rapid_count = 0u32;
    let mut cutting_count = 0u32;

    // Count the first move
    if let Some(first) = toolpath.first() {
        match first.move_type {
            MoveType::Rapid => rapid_count += 1,
            MoveType::Linear | MoveType::Plunge => {
                if first.feed_rate_mm_min > 0.0 {
                    cutting_count += 1;
                }
            }
            _ => {}
        }
    }

    for i in 1..toolpath.len() {
        let prev = &toolpath[i - 1];
        let curr = &toolpath[i];

        let dx = curr.x - prev.x;
        let dy = curr.y - prev.y;
        let dz = curr.z - prev.z;
        let dist = (dx * dx + dy * dy + dz * dz).sqrt();

        if curr.move_type == MoveType::Rapid {
            rapid_count += 1;
            total_distance += dist;
            total_time += dist / 10000.0; // Assume 10m/min rapid speed
        } else if curr.feed_rate_mm_min > 0.0 {
            cutting_count += 1;
            total_distance += dist;
            total_time += dist / curr.feed_rate_mm_min * 60.0; // seconds
        }
    }

    (total_distance, total_time, rapid_count, cutting_count)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_toolpath() -> Vec<ToolpathPoint> {
        vec![
            ToolpathPoint {
                x: 0.0,
                y: 0.0,
                z: 5.0,
                move_type: MoveType::Rapid,
                feed_rate_mm_min: 0.0,
                spindle_speed_rpm: 5000.0,
                comment: Some("Start".into()),
            },
            ToolpathPoint {
                x: 0.0,
                y: 0.0,
                z: -2.0,
                move_type: MoveType::Plunge,
                feed_rate_mm_min: 500.0,
                spindle_speed_rpm: 0.0,
                comment: None,
            },
            ToolpathPoint {
                x: 100.0,
                y: 0.0,
                z: -2.0,
                move_type: MoveType::Linear,
                feed_rate_mm_min: 1000.0,
                spindle_speed_rpm: 0.0,
                comment: None,
            },
            ToolpathPoint {
                x: 100.0,
                y: 0.0,
                z: 5.0,
                move_type: MoveType::Retract,
                feed_rate_mm_min: 0.0,
                spindle_speed_rpm: 0.0,
                comment: None,
            },
        ]
    }

    #[test]
    fn gcode_has_header_and_footer() {
        let gcode = generate_gcode(&sample_toolpath(), 1, 1);
        assert!(gcode[0].contains("O0001"));
        assert!(gcode.iter().any(|l| l.contains("G21")));
        assert!(gcode.iter().any(|l| l.contains("M30")));
        assert!(gcode.iter().any(|l| l.contains("M5")));
    }

    #[test]
    fn gcode_has_tool_change() {
        let gcode = generate_gcode(&sample_toolpath(), 3, 1);
        assert!(gcode.iter().any(|l| l.contains("T3 M6")));
    }

    #[test]
    fn gcode_spindle_control() {
        let gcode = generate_gcode(&sample_toolpath(), 1, 1);
        assert!(gcode.iter().any(|l| l.contains("S5000 M3")));
    }

    #[test]
    fn gcode_rapid_and_linear_moves() {
        let gcode = generate_gcode(&sample_toolpath(), 1, 1);
        assert!(gcode.iter().any(|l| l.starts_with("G0")));
        assert!(gcode.iter().any(|l| l.starts_with("G1")));
    }

    #[test]
    fn toolpath_stats_computation() {
        let toolpath = sample_toolpath();
        let (dist, time, rapids, cuts) = compute_toolpath_stats(&toolpath);
        assert!(dist > 100.0, "distance should be > 100mm");
        assert!(time > 0.0, "time should be positive");
        assert_eq!(rapids, 1, "should have 1 rapid");
        assert_eq!(cuts, 2, "should have 2 cutting moves (plunge + linear)");
    }

    #[test]
    fn gcode_feed_rate_changes() {
        let gcode = generate_gcode(&sample_toolpath(), 1, 1);
        // Should have F500 for plunge and F1000 for linear
        assert!(gcode.iter().any(|l| l.contains("F500.0")));
        assert!(gcode.iter().any(|l| l.contains("F1000.0")));
    }
}
