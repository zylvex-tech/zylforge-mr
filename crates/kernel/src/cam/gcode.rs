//! G-code generator.
//!
//! Converts toolpath points into standard G-code (G0/G1, G2/G3, M3/M5, F, S).
//! Supports cutter compensation (G41/G42), work coordinate systems (G54–G59),
//! tool length compensation (G43), and 4th/5th axis positioning (A/B).
//! Follows LinuxCNC / GRBL compatible conventions.

use super::toolpath::{MoveType, ToolpathPoint};
use super::{CutterCompensation, MultiAxisConfig, WorkCoordinateSystem};

/// Configuration for G-code generation.
#[derive(Debug, Clone)]
pub struct GcodeConfig {
    /// Tool number (T command).
    pub tool_number: u32,
    /// Program number (O command).
    pub program_number: u32,
    /// Cutter compensation mode (G41/G42).
    pub cutter_compensation: CutterCompensation,
    /// Work coordinate system (G54–G59).
    pub work_coordinate: WorkCoordinateSystem,
    /// Enable tool length compensation (G43).
    pub tool_length_compensation: bool,
    /// Tool length offset in mm (H command value).
    pub tool_length_offset_mm: f64,
    /// Multi-axis configuration (4th/5th axis).
    pub multi_axis: MultiAxisConfig,
    /// Enable coolant (M8 flood).
    pub coolant_on: bool,
}

impl Default for GcodeConfig {
    fn default() -> Self {
        Self {
            tool_number: 1,
            program_number: 1,
            cutter_compensation: CutterCompensation::Off,
            work_coordinate: WorkCoordinateSystem::G54,
            tool_length_compensation: false,
            tool_length_offset_mm: 0.0,
            multi_axis: MultiAxisConfig::default(),
            coolant_on: false,
        }
    }
}

/// Generate G-code lines from a toolpath with full CNC configuration.
///
/// The header includes safety commands (G21 metric, G90 absolute, G17 XY plane).
/// The footer includes M5 spindle stop and M30 program end.
pub fn generate_gcode_with_config(toolpath: &[ToolpathPoint], config: &GcodeConfig) -> Vec<String> {
    let mut lines = Vec::new();

    // Header
    lines.push(format!(
        "O{:04} (ZylForge CAM Program)",
        config.program_number
    ));
    lines.push("G21 (metric, mm)".into());
    lines.push("G90 (absolute positioning)".into());
    lines.push("G17 (XY plane)".into());
    lines.push("G40 G80 (cancel cutter comp, cancel canned cycles)".into());
    lines.push(format!(
        "{} (work coordinate system)",
        config.work_coordinate
    ));
    lines.push(String::new());

    // Tool change
    lines.push(format!("T{} M6 (tool change)", config.tool_number));
    lines.push(String::new());

    // Tool length compensation (G43)
    if config.tool_length_compensation {
        lines.push(format!(
            "G43 H{} Z{:.4} (tool length compensation)",
            config.tool_number, config.tool_length_offset_mm
        ));
    }

    // Cutter compensation (G41/G42)
    match config.cutter_compensation {
        CutterCompensation::Off => {}
        CutterCompensation::Left => {
            lines.push(format!(
                "G41 D{} (cutter compensation left)",
                config.tool_number
            ));
        }
        CutterCompensation::Right => {
            lines.push(format!(
                "G42 D{} (cutter compensation right)",
                config.tool_number
            ));
        }
    }

    // Coolant control
    if config.coolant_on {
        lines.push("M8 (coolant flood on)".into());
    }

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
                let mut line = format!("G0 X{:.4} Y{:.4} Z{:.4}", pt.x, pt.y, pt.z);
                if config.multi_axis.enable_4th_axis {
                    line.push_str(&format!(" A{:.4}", config.multi_axis.a_angle_deg));
                }
                if config.multi_axis.enable_5th_axis {
                    line.push_str(&format!(" B{:.4}", config.multi_axis.b_angle_deg));
                }
                lines.push(line);
            }
            MoveType::Linear | MoveType::Plunge => {
                // Set feed rate if changed
                if pt.feed_rate_mm_min > 0.0 && (pt.feed_rate_mm_min - current_feed).abs() > 0.1 {
                    lines.push(format!("F{:.1}", pt.feed_rate_mm_min));
                    current_feed = pt.feed_rate_mm_min;
                }
                let mut line = format!("G1 X{:.4} Y{:.4} Z{:.4}", pt.x, pt.y, pt.z);
                if config.multi_axis.enable_4th_axis {
                    line.push_str(&format!(" A{:.4}", config.multi_axis.a_angle_deg));
                }
                if config.multi_axis.enable_5th_axis {
                    line.push_str(&format!(" B{:.4}", config.multi_axis.b_angle_deg));
                }
                if let Some(ref comment) = pt.comment {
                    line.push_str(&format!(" ({})", comment));
                }
                lines.push(line);
            }
            MoveType::Retract => {
                lines.push(format!("G0 Z{:.4}", pt.z));
            }
            MoveType::ArcCw {
                center_offset,
                end_x,
                end_y,
            } => {
                if pt.feed_rate_mm_min > 0.0 && (pt.feed_rate_mm_min - current_feed).abs() > 0.1 {
                    lines.push(format!("F{:.1}", pt.feed_rate_mm_min));
                    current_feed = pt.feed_rate_mm_min;
                }
                lines.push(format!(
                    "G2 X{:.4} Y{:.4} Z{:.4} I{:.4} J{:.4}",
                    end_x, end_y, pt.z, center_offset[0], center_offset[1]
                ));
            }
            MoveType::ArcCcw {
                center_offset,
                end_x,
                end_y,
            } => {
                if pt.feed_rate_mm_min > 0.0 && (pt.feed_rate_mm_min - current_feed).abs() > 0.1 {
                    lines.push(format!("F{:.1}", pt.feed_rate_mm_min));
                    current_feed = pt.feed_rate_mm_min;
                }
                lines.push(format!(
                    "G3 X{:.4} Y{:.4} Z{:.4} I{:.4} J{:.4}",
                    end_x, end_y, pt.z, center_offset[0], center_offset[1]
                ));
            }
        }
    }

    // Cancel cutter compensation before retract
    if config.cutter_compensation != CutterCompensation::Off {
        lines.push("G40 (cancel cutter compensation)".into());
    }

    // Footer
    lines.push(String::new());
    if spindle_on {
        lines.push("M5 (spindle stop)".into());
    }
    if config.coolant_on {
        lines.push("M9 (coolant off)".into());
    }
    lines.push("G0 Z50.0 (retract to safe Z)".into());
    lines.push("G0 X0 Y0 (return to origin)".into());
    lines.push("M30 (program end)".into());

    lines
}

/// Generate G-code lines from a toolpath.
///
/// The header includes safety commands (G21 metric, G90 absolute, G17 XY plane).
/// The footer includes M5 spindle stop and M30 program end.
pub fn generate_gcode(
    toolpath: &[ToolpathPoint],
    tool_number: u32,
    program_number: u32,
) -> Vec<String> {
    let config = GcodeConfig {
        tool_number,
        program_number,
        ..Default::default()
    };
    generate_gcode_with_config(toolpath, &config)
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
            MoveType::Linear | MoveType::Plunge if first.feed_rate_mm_min > 0.0 => {
                cutting_count += 1;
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

/// Generate a multi-axis move command (G0 or G1 with A/B axis).
pub fn format_multi_axis_move(
    x: f64,
    y: f64,
    z: f64,
    a_angle: Option<f64>,
    b_angle: Option<f64>,
    is_rapid: bool,
) -> String {
    let g_code = if is_rapid { "G0" } else { "G1" };
    let mut line = format!("{} X{:.4} Y{:.4} Z{:.4}", g_code, x, y, z);
    if let Some(a) = a_angle {
        line.push_str(&format!(" A{:.4}", a));
    }
    if let Some(b) = b_angle {
        line.push_str(&format!(" B{:.4}", b));
    }
    line
}

/// Generate work coordinate system command (G54–G59).
pub fn work_coordinate_command(wcs: &WorkCoordinateSystem) -> String {
    format!("{} (work coordinate system)", wcs)
}

/// Generate cutter compensation command (G41/G42).
pub fn cutter_compensation_command(comp: &CutterCompensation, tool_number: u32) -> String {
    match comp {
        CutterCompensation::Off => "G40 (cancel cutter compensation)".to_string(),
        CutterCompensation::Left => format!("G41 D{} (cutter compensation left)", tool_number),
        CutterCompensation::Right => format!("G42 D{} (cutter compensation right)", tool_number),
    }
}

/// Generate tool length compensation command (G43).
pub fn tool_length_compensation_command(tool_number: u32, offset_mm: f64) -> String {
    format!(
        "G43 H{} Z{:.4} (tool length compensation)",
        tool_number, offset_mm
    )
}

/// Generate coolant control command (M8/M9).
pub fn coolant_command(on: bool) -> String {
    if on {
        "M8 (coolant flood on)".to_string()
    } else {
        "M9 (coolant off)".to_string()
    }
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

    // -----------------------------------------------------------------------
    // T2.1A — CAM G-code validation tests
    // -----------------------------------------------------------------------

    /// Verify cutter compensation lifecycle: G41 activation before cutting,
    /// correct tool reference, G40 cancellation before retract.
    #[test]
    fn cutter_comp_left_lifecycle() {
        let config = GcodeConfig {
            tool_number: 5,
            cutter_compensation: CutterCompensation::Left,
            ..Default::default()
        };
        let gcode = generate_gcode_with_config(&sample_toolpath(), &config);
        let g41_line = gcode.iter().position(|l| l.contains("G41"));
        // Match G1 followed by a space or coordinate letter (X/Y/Z),
        // excluding G10, G17, G18, G19 etc.
        let first_cut = gcode.iter().position(|l| {
            l.starts_with("G1 ")
                || l.starts_with("G1X")
                || l.starts_with("G1Y")
                || l.starts_with("G1Z")
        });
        let g40_line = gcode
            .iter()
            .position(|l| l.starts_with("G40 ") && l.contains("cancel cutter"));
        let retract = gcode.iter().position(|l| l.contains("G0 Z"));

        assert!(g41_line.is_some(), "G41 must appear in output");
        assert!(first_cut.is_some(), "G1 cutting move must appear");
        assert!(
            g41_line.unwrap() < first_cut.unwrap(),
            "G41 (line {}) must activate before first cut (line {})",
            g41_line.unwrap(),
            first_cut.unwrap(),
        );
        assert!(
            gcode[g41_line.unwrap()].contains("D5"),
            "G41 must reference tool number: got '{}'",
            gcode[g41_line.unwrap()],
        );
        assert!(g40_line.is_some(), "G40 cancellation must appear");
        assert!(retract.is_some(), "retract must appear");
        assert!(
            g40_line.unwrap() < retract.unwrap(),
            "G40 (line {}) must cancel before retract (line {})",
            g40_line.unwrap(),
            retract.unwrap(),
        );
    }

    /// Verify cutter compensation right mode.
    #[test]
    fn cutter_comp_right_emits_g42() {
        let config = GcodeConfig {
            tool_number: 3,
            cutter_compensation: CutterCompensation::Right,
            ..Default::default()
        };
        let gcode = generate_gcode_with_config(&sample_toolpath(), &config);
        assert!(
            gcode.iter().any(|l| l.contains("G42") && l.contains("D3")),
            "G42 D3 must appear for right compensation with tool 3",
        );
        // Must not appear in Off mode
        let config_off = GcodeConfig {
            cutter_compensation: CutterCompensation::Off,
            ..Default::default()
        };
        let gcode_off = generate_gcode_with_config(&sample_toolpath(), &config_off);
        assert!(
            !gcode_off
                .iter()
                .any(|l| l.contains("G41") || l.contains("G42")),
            "Off mode must not emit G41 or G42",
        );
    }

    /// Verify WCS emission for each supported coordinate system.
    #[test]
    fn wcs_emits_correct_g_code() {
        use super::WorkCoordinateSystem;
        let wcs_codes = [
            (WorkCoordinateSystem::G54, "G54"),
            (WorkCoordinateSystem::G55, "G55"),
            (WorkCoordinateSystem::G56, "G56"),
            (WorkCoordinateSystem::G57, "G57"),
            (WorkCoordinateSystem::G58, "G58"),
            (WorkCoordinateSystem::G59, "G59"),
        ];
        for (wcs, expected_code) in &wcs_codes {
            let config = GcodeConfig {
                work_coordinate: *wcs,
                ..Default::default()
            };
            let gcode = generate_gcode_with_config(&sample_toolpath(), &config);
            assert!(
                gcode.iter().any(|l| l.contains(expected_code)),
                "WCS {:?} must emit {} in output",
                wcs,
                expected_code,
            );
        }
    }

    /// Verify tool-length compensation (G43) lifecycle.
    #[test]
    fn tool_length_compensation_lifecycle() {
        let config = GcodeConfig {
            tool_number: 7,
            tool_length_compensation: true,
            tool_length_offset_mm: 50.0,
            ..Default::default()
        };
        let gcode = generate_gcode_with_config(&sample_toolpath(), &config);
        let g43_line = gcode.iter().find(|l| l.contains("G43"));
        assert!(
            g43_line.is_some(),
            "G43 must appear when tool_length_compensation=true"
        );
        let line = g43_line.unwrap();
        assert!(
            line.contains("H7"),
            "G43 must reference tool number as H offset: got '{}'",
            line
        );
        assert!(
            line.contains("50"),
            "G43 must include offset value: got '{}'",
            line
        );
    }
}
