//! CAM (Computer-Aided Manufacturing) module.
//!
//! 2.5D milling operations: contour, pocket, drill.
//! Uses existing feeds & speeds calculator for cutting parameters.

pub mod gcode;
pub mod toolpath;

use crate::error::{KernelError, KernelResult};
use serde::{Deserialize, Serialize};

// Re-export key types
pub use toolpath::{ToolpathPoint, ToolpathStrategy};

/// Work coordinate system (G54–G59).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum WorkCoordinateSystem {
    G54,
    G55,
    G56,
    G57,
    G58,
    G59,
}

impl std::fmt::Display for WorkCoordinateSystem {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            WorkCoordinateSystem::G54 => write!(f, "G54"),
            WorkCoordinateSystem::G55 => write!(f, "G55"),
            WorkCoordinateSystem::G56 => write!(f, "G56"),
            WorkCoordinateSystem::G57 => write!(f, "G57"),
            WorkCoordinateSystem::G58 => write!(f, "G58"),
            WorkCoordinateSystem::G59 => write!(f, "G59"),
        }
    }
}

/// Cutter compensation mode (G41/G42).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum CutterCompensation {
    /// No compensation (G40).
    Off,
    /// Left compensation (G41).
    Left,
    /// Right compensation (G42).
    Right,
}

impl std::fmt::Display for CutterCompensation {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            CutterCompensation::Off => write!(f, "G40"),
            CutterCompensation::Left => write!(f, "G41"),
            CutterCompensation::Right => write!(f, "G42"),
        }
    }
}

/// Multi-axis configuration for 4th/5th axis machining.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MultiAxisConfig {
    /// Enable 4th axis (A-axis, rotation around X).
    pub enable_4th_axis: bool,
    /// Enable 5th axis (B-axis, rotation around Y).
    pub enable_5th_axis: bool,
    /// 4th axis angle in degrees (0 = no rotation).
    pub a_angle_deg: f64,
    /// 5th axis angle in degrees (0 = no rotation).
    pub b_angle_deg: f64,
    /// Maximum angular velocity in degrees/min.
    pub max_angular_velocity: f64,
}

impl Default for MultiAxisConfig {
    fn default() -> Self {
        Self {
            enable_4th_axis: false,
            enable_5th_axis: false,
            a_angle_deg: 0.0,
            b_angle_deg: 0.0,
            max_angular_velocity: 3600.0,
        }
    }
}

/// Stock definition: the raw material block to machine from.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StockDefinition {
    /// Width (X dimension) in mm
    pub width_mm: f64,
    /// Height (Y dimension) in mm
    pub height_mm: f64,
    /// Depth (Z dimension) in mm
    pub depth_mm: f64,
    /// Stock origin offset from work origin [x, y, z] in mm
    pub origin_offset_mm: [f64; 3],
}

impl StockDefinition {
    pub fn validate(&self) -> KernelResult<()> {
        if self.width_mm <= 0.0 || self.height_mm <= 0.0 || self.depth_mm <= 0.0 {
            return Err(KernelError::Geometry(
                "CAM_INVALID_STOCK: all dimensions must be positive".into(),
            ));
        }
        Ok(())
    }
}

/// Cutting tool definition.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolDefinition {
    /// Tool number (for tool change commands)
    pub tool_number: u32,
    /// Tool name (e.g. "10mm flat end mill")
    pub name: String,
    /// Tool type
    pub tool_type: ToolType,
    /// Diameter in mm
    pub diameter_mm: f64,
    /// Cutting length in mm
    pub cutting_length_mm: f64,
    /// Number of flutes (for end mills)
    pub flutes: u32,
    /// Tool material: "HSS" or "carbide"
    pub tool_material: ToolMaterial,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ToolType {
    FlatEndMill,
    BallEndMill,
    DrillBit,
    ChamferMill,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ToolMaterial {
    #[serde(rename = "HSS")]
    HSS,
    #[serde(rename = "carbide")]
    Carbide,
}

impl ToolDefinition {
    pub fn validate(&self) -> KernelResult<()> {
        if self.diameter_mm <= 0.0 {
            return Err(KernelError::Geometry(
                "CAM_INVALID_TOOL: diameter must be positive".into(),
            ));
        }
        if self.flutes == 0 {
            return Err(KernelError::Geometry(
                "CAM_INVALID_TOOL: flutes must be >= 1".into(),
            ));
        }
        Ok(())
    }
}

/// Material family for feeds & speeds lookup.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum MaterialFamily {
    Steel,
    Stainless,
    Aluminum,
    Titanium,
    Copper,
    Plastic,
    Magnesium,
    ToolSteel,
}

/// Feeds and speeds parameters (SFM, feed/rev, depth of cut ranges).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CutParams {
    /// Surface feet per minute
    pub sfm: f64,
    /// Feed per tooth in mm
    pub feed_per_tooth_mm: f64,
    /// Depth of cut range [min, max] in mm
    pub doc_range_mm: [f64; 2],
    /// Width of cut range [min, max] in mm (None for turning/drilling)
    pub woc_range_mm: Option<[f64; 2]>,
}

/// A single CAM operation to perform.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CamOperation {
    /// Unique operation ID
    pub id: String,
    /// Operation name
    pub name: String,
    /// Strategy to use
    pub strategy: ToolpathStrategy,
    /// Target depth (Z) in mm (negative = below stock top)
    pub target_depth_mm: f64,
    /// Step-down per pass in mm
    pub step_down_mm: f64,
    /// Safe retract height in mm above stock top
    pub safe_height_mm: f64,
    /// Feed rate in mm/min (computed from feeds & speeds)
    pub feed_rate_mm_min: f64,
    /// Spindle speed in RPM (computed from feeds & speeds)
    pub spindle_speed_rpm: f64,
    /// Cutter compensation mode (G41/G42).
    pub cutter_compensation: CutterCompensation,
    /// Work coordinate system (G54–G59).
    pub work_coordinate: WorkCoordinateSystem,
    /// Multi-axis configuration (4th/5th axis).
    pub multi_axis: MultiAxisConfig,
    /// Tool length compensation (G43) — apply tool length offset.
    pub tool_length_compensation: bool,
    /// Tool length offset value in mm (used with G43).
    pub tool_length_offset_mm: f64,
}

impl CamOperation {
    pub fn validate(&self) -> KernelResult<()> {
        if self.target_depth_mm >= 0.0 {
            return Err(KernelError::Geometry(
                "CAM_INVALID_OP: target_depth_mm must be negative (below stock top)".into(),
            ));
        }
        if self.step_down_mm <= 0.0 {
            return Err(KernelError::Geometry(
                "CAM_INVALID_OP: step_down_mm must be positive".into(),
            ));
        }
        if self.safe_height_mm <= 0.0 {
            return Err(KernelError::Geometry(
                "CAM_INVALID_OP: safe_height_mm must be positive".into(),
            ));
        }
        if self.feed_rate_mm_min <= 0.0 || self.spindle_speed_rpm <= 0.0 {
            return Err(KernelError::Geometry(
                "CAM_INVALID_OP: feed_rate and spindle_speed must be positive".into(),
            ));
        }
        Ok(())
    }
}

/// Complete CAM setup: stock + tool + operations.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CamSetup {
    pub stock: StockDefinition,
    pub tool: ToolDefinition,
    pub material: MaterialFamily,
    pub operations: Vec<CamOperation>,
}

impl CamSetup {
    pub fn validate(&self) -> KernelResult<()> {
        self.stock.validate()?;
        self.tool.validate()?;
        for op in &self.operations {
            op.validate()?;
        }
        if self.operations.is_empty() {
            return Err(KernelError::Geometry(
                "CAM_EMPTY_SETUP: at least one operation is required".into(),
            ));
        }
        Ok(())
    }
}

/// Result of toolpath generation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CamResults {
    /// Generated toolpath points
    pub toolpath: Vec<ToolpathPoint>,
    /// Generated G-code lines
    pub gcode: Vec<String>,
    /// Total machining time estimate in seconds
    pub estimated_time_s: f64,
    /// Total distance traveled in mm
    pub total_distance_mm: f64,
    /// Number of rapid moves
    pub rapid_count: u32,
    /// Number of cutting moves
    pub cutting_count: u32,
}

/// Look up feeds & speeds for a material/tool combination.
pub fn lookup_cut_params(material: MaterialFamily, tool_mat: ToolMaterial) -> CutParams {
    // Hard-coded lookup table matching the frontend MACHINING_DATA
    match (material, tool_mat) {
        (MaterialFamily::Steel, ToolMaterial::HSS) => CutParams {
            sfm: 100.0,
            feed_per_tooth_mm: 0.05,
            doc_range_mm: [0.3, 2.5],
            woc_range_mm: Some([1.0, 4.0]),
        },
        (MaterialFamily::Steel, ToolMaterial::Carbide) => CutParams {
            sfm: 400.0,
            feed_per_tooth_mm: 0.075,
            doc_range_mm: [0.3, 3.0],
            woc_range_mm: Some([1.0, 4.0]),
        },
        (MaterialFamily::Aluminum, ToolMaterial::HSS) => CutParams {
            sfm: 400.0,
            feed_per_tooth_mm: 0.08,
            doc_range_mm: [0.5, 4.0],
            woc_range_mm: Some([1.5, 10.0]),
        },
        (MaterialFamily::Aluminum, ToolMaterial::Carbide) => CutParams {
            sfm: 800.0,
            feed_per_tooth_mm: 0.1,
            doc_range_mm: [0.5, 6.0],
            woc_range_mm: Some([1.5, 10.0]),
        },
        (MaterialFamily::Titanium, ToolMaterial::HSS) => CutParams {
            sfm: 45.0,
            feed_per_tooth_mm: 0.03,
            doc_range_mm: [0.15, 1.0],
            woc_range_mm: Some([0.25, 1.5]),
        },
        (MaterialFamily::Titanium, ToolMaterial::Carbide) => CutParams {
            sfm: 150.0,
            feed_per_tooth_mm: 0.05,
            doc_range_mm: [0.2, 1.5],
            woc_range_mm: Some([0.25, 1.5]),
        },
        // Default fallback for other combinations
        _ => CutParams {
            sfm: 200.0,
            feed_per_tooth_mm: 0.05,
            doc_range_mm: [0.3, 2.0],
            woc_range_mm: Some([1.0, 5.0]),
        },
    }
}

/// Compute spindle speed (RPM) from SFM and tool diameter.
/// RPM = (SFM × 12) / (π × D_inches)
/// D_inches = D_mm / 25.4
pub fn compute_rpm(sfm: f64, diameter_mm: f64) -> f64 {
    let d_inches = diameter_mm / 25.4;
    if d_inches <= 0.0 {
        return 0.0;
    }
    (sfm * 12.0) / (std::f64::consts::PI * d_inches)
}

/// Compute feed rate (mm/min) from RPM, feed per tooth, and number of flutes.
/// Feed = RPM × feed_per_tooth × flutes
pub fn compute_feed_rate(rpm: f64, feed_per_tooth_mm: f64, flutes: u32) -> f64 {
    rpm * feed_per_tooth_mm * flutes as f64
}

/// Compute material removal rate (cm³/min) from feed rate, depth of cut, width of cut.
pub fn compute_mrr(feed_rate_mm_min: f64, doc_mm: f64, woc_mm: f64) -> f64 {
    // MRR = feed × DOC × WOC (mm³/min) → cm³/min
    feed_rate_mm_min * doc_mm * woc_mm / 1000.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stock_validation_rejects_negative() {
        let stock = StockDefinition {
            width_mm: -10.0,
            height_mm: 10.0,
            depth_mm: 10.0,
            origin_offset_mm: [0.0; 3],
        };
        assert!(stock.validate().is_err());
    }

    #[test]
    fn tool_validation_rejects_zero_diameter() {
        let tool = ToolDefinition {
            tool_number: 1,
            name: "test".into(),
            tool_type: ToolType::FlatEndMill,
            diameter_mm: 0.0,
            cutting_length_mm: 20.0,
            flutes: 4,
            tool_material: ToolMaterial::Carbide,
        };
        assert!(tool.validate().is_err());
    }

    #[test]
    fn cut_params_lookup_returns_reasonable_values() {
        let params = lookup_cut_params(MaterialFamily::Aluminum, ToolMaterial::Carbide);
        assert!(params.sfm > 0.0);
        assert!(params.feed_per_tooth_mm > 0.0);
        assert!(params.doc_range_mm[0] < params.doc_range_mm[1]);
    }

    #[test]
    fn rpm_computation() {
        // Aluminum carbide: SFM=800, 10mm tool
        // RPM = (800 × 12) / (π × 10/25.4) ≈ 9600 / 1.237 ≈ 7760
        let rpm = compute_rpm(800.0, 10.0);
        assert!(
            (rpm - 7758.0).abs() < 50.0,
            "RPM should be ~7758, got {}",
            rpm
        );
    }

    #[test]
    fn feed_rate_computation() {
        let rpm = 5000.0;
        let feed = compute_feed_rate(rpm, 0.1, 4);
        assert!(
            (feed - 2000.0).abs() < 1.0,
            "feed should be 2000, got {}",
            feed
        );
    }

    #[test]
    fn mrr_computation() {
        let mrr = compute_mrr(1000.0, 2.0, 5.0);
        // 1000 × 2 × 5 / 1000 = 10 cm³/min
        assert!((mrr - 10.0).abs() < 0.01, "MRR should be 10, got {}", mrr);
    }

    #[test]
    fn cam_setup_validation() {
        let setup = CamSetup {
            stock: StockDefinition {
                width_mm: 100.0,
                height_mm: 50.0,
                depth_mm: 20.0,
                origin_offset_mm: [0.0; 3],
            },
            tool: ToolDefinition {
                tool_number: 1,
                name: "10mm flat end mill".into(),
                tool_type: ToolType::FlatEndMill,
                diameter_mm: 10.0,
                cutting_length_mm: 30.0,
                flutes: 4,
                tool_material: ToolMaterial::Carbide,
            },
            material: MaterialFamily::Aluminum,
            operations: vec![CamOperation {
                id: "op1".into(),
                name: "Contour".into(),
                strategy: ToolpathStrategy::Contour {
                    boundary: vec![[0.0, 0.0], [100.0, 0.0], [100.0, 50.0], [0.0, 50.0]],
                },
                target_depth_mm: -10.0,
                step_down_mm: 2.0,
                safe_height_mm: 5.0,
                feed_rate_mm_min: 2000.0,
                spindle_speed_rpm: 8000.0,
                cutter_compensation: CutterCompensation::Off,
                work_coordinate: WorkCoordinateSystem::G54,
                multi_axis: MultiAxisConfig::default(),
                tool_length_compensation: false,
                tool_length_offset_mm: 0.0,
            }],
        };
        assert!(setup.validate().is_ok());
    }

    // -----------------------------------------------------------------------
    // T2.1A — CAM validation tests
    // -----------------------------------------------------------------------

    /// Verify that lookup_cut_params returns data for every supported
    /// material/tool combination and that values are dimensionally consistent.
    #[test]
    fn feeds_speeds_data_contract_all_families() {
        use MaterialFamily::*;
        use ToolMaterial::*;
        let combos = [
            (Steel, HSS),
            (Steel, Carbide),
            (Aluminum, HSS),
            (Aluminum, Carbide),
            (Titanium, HSS),
            (Titanium, Carbide),
        ];
        for (mat, tool) in &combos {
            let p = lookup_cut_params(*mat, *tool);
            assert!(p.sfm > 0.0, "{:?}/{:?}: SFM must be positive", mat, tool);
            assert!(
                p.feed_per_tooth_mm > 0.0,
                "{:?}/{:?}: feed/tooth must be positive",
                mat,
                tool
            );
            assert!(
                p.doc_range_mm[0] > 0.0,
                "{:?}/{:?}: min DOC must be positive",
                mat,
                tool
            );
            assert!(
                p.doc_range_mm[1] > p.doc_range_mm[0],
                "{:?}/{:?}: max DOC > min DOC",
                mat,
                tool
            );
            if let Some(woc) = p.woc_range_mm {
                assert!(
                    woc[0] > 0.0,
                    "{:?}/{:?}: min WOC must be positive",
                    mat,
                    tool
                );
                assert!(woc[1] > woc[0], "{:?}/{:?}: max WOC > min WOC", mat, tool);
            }
        }
    }

    /// Verify that the RPM formula is dimensionally correct.
    /// RPM = (SFM × 12) / (π × D_inches), D_inches = D_mm / 25.4
    #[test]
    fn rpm_formula_is_dimensionally_correct() {
        // 10mm tool, SFM=100: RPM = (100*12)/(pi*10/25.4) ≈ 970.9
        let rpm = compute_rpm(100.0, 10.0);
        let expected = (100.0 * 12.0) / (std::f64::consts::PI * 10.0 / 25.4);
        assert!(
            (rpm - expected).abs() < 0.01,
            "RPM formula: got {}, expected {}",
            rpm,
            expected,
        );
        // Zero diameter must not panic
        assert_eq!(compute_rpm(100.0, 0.0), 0.0);
    }

    /// Verify feed rate and MRR formulas.
    #[test]
    fn feed_rate_and_mrr_formulas() {
        let rpm = 1000.0;
        let feed = compute_feed_rate(rpm, 0.1, 4);
        assert!(
            (feed - 400.0).abs() < 0.01,
            "feed = RPM * fpt * flutes = 1000*0.1*4 = 400, got {}",
            feed,
        );
        // MRR (cm³/min) = feed(mm/min) * DOC(mm) * WOC(mm) / 1000
        let mrr = compute_mrr(400.0, 2.0, 10.0);
        assert!(
            (mrr - 8.0).abs() < 0.01,
            "MRR = feed*DOC*WOC/1000 = 400*2*10/1000 = 8.0 cm3/min, got {}",
            mrr,
        );
    }
}
