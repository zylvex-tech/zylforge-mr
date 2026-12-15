//! Export tessellated meshes for the Quick Parts catalogue images.
//!
//! Runs each recipe chain through the REAL kernel pipeline — the same
//! `PlannedOperation` sequence the workbench authors, replayed
//! feature-attributed exactly like `regenerate_native_model` does — and
//! writes the measured `ShapeData` (including the tessellated mesh) as JSON
//! for the SVG renderer in `scripts/render-quick-parts.mjs`.
//!
//! This is image evidence, not marketing art: every triangle in the rendered
//! SVGs comes from OCCT tessellating the actual solid.
//!
//! Usage:
//!   cargo build -p zylforge-step-parser
//!   cargo run -p zylforge-kernel --example export_quick_parts -- <out-dir>
//!
//! The sidecar binary is discovered the same way the production session
//! client discovers it (walk up to the workspace `target/{debug,release}`).

use std::path::PathBuf;

use zylforge_kernel::approval::ApprovalAuthority;
use zylforge_kernel::geometry::isolated_parser::ShapeData;
use zylforge_kernel::model::geometry_value::{BooleanKind, ProfileValue};
use zylforge_kernel::plan::{
    authorize_plan, execute_feature_with_document, ApprovedOperation, GeometryDocument,
    OperationPlan, PlannedOperation,
};

const TWO_PI: f64 = std::f64::consts::TAU;

fn rect(w: f64, h: f64) -> ProfileValue {
    ProfileValue::Polygon {
        points_mm: vec![[0.0, 0.0, 0.0], [w, 0.0, 0.0], [w, h, 0.0], [0.0, h, 0.0]],
    }
}

fn poly(points: &[[f64; 3]]) -> ProfileValue {
    ProfileValue::Polygon {
        points_mm: points.to_vec(),
    }
}

fn circle(r: f64, center: [f64; 3]) -> ProfileValue {
    ProfileValue::Circle {
        r_mm: r,
        normal: [0.0, 0.0, 1.0],
        center_mm: center,
    }
}

fn revolve_rect_around_x(x0: f64, x1: f64, y0: f64, y1: f64) -> PlannedOperation {
    PlannedOperation::RevolveActive {
        profile: poly(&[[x0, y0, 0.0], [x1, y0, 0.0], [x1, y1, 0.0], [x0, y1, 0.0]]),
        axis_origin: [0.0, 0.0, 0.0],
        axis_direction: [1.0, 0.0, 0.0],
        angle_rad: TWO_PI,
    }
}

fn through_hole(x: f64, y: f64, top_z: f64, radius: f64) -> PlannedOperation {
    PlannedOperation::HoleActive {
        position: [x, y, top_z],
        direction: [0.0, 0.0, -1.0],
        radius_mm: radius,
        depth_mm: top_z,
        through_all: true,
    }
}

fn union_with(tool_feature: &str) -> PlannedOperation {
    PlannedOperation::BooleanActive {
        kind: BooleanKind::Union,
        tool_feature: tool_feature.to_string(),
    }
}

/// The six recipes, mirroring `apps/desktop/src/domain/quickParts.ts`
/// step-for-step (including the flange's bore-after-union ordering). Cross
/// references use the same per-feature ids the runner authors.
fn recipe(id: &str) -> Vec<(&'static str, PlannedOperation)> {
    let fid = |feature: &str| format!("qp-img-{id}-{feature}");
    match id {
        "drilled-plate" => vec![
            (
                "plate",
                PlannedOperation::ExtrudeProfile {
                    profile: rect(120.0, 80.0),
                    vector_mm: [0.0, 0.0, 12.0],
                    plane_feature: None,
                },
            ),
            ("hole-a", through_hole(30.0, 40.0, 12.0, 10.0)),
            ("hole-b", through_hole(90.0, 40.0, 12.0, 10.0)),
        ],
        "bearing-block" => vec![
            (
                "block",
                PlannedOperation::ExtrudeProfile {
                    profile: rect(80.0, 50.0),
                    vector_mm: [0.0, 0.0, 40.0],
                    plane_feature: None,
                },
            ),
            ("bore", through_hole(40.0, 25.0, 40.0, 12.0)),
        ],
        "flange" => vec![
            (
                "plate",
                PlannedOperation::ExtrudeProfile {
                    profile: circle(40.0, [0.0, 0.0, 0.0]),
                    vector_mm: [0.0, 0.0, 8.0],
                    plane_feature: None,
                },
            ),
            (
                "hub",
                PlannedOperation::ExtrudeProfile {
                    profile: circle(15.0, [0.0, 0.0, 8.0]),
                    vector_mm: [0.0, 0.0, 30.0],
                    plane_feature: None,
                },
            ),
            ("join", union_with(&fid("plate"))),
            ("bore", through_hole(0.0, 0.0, 38.0, 8.0)),
        ],
        "stepped-shaft" => vec![
            ("shaft", revolve_rect_around_x(0.0, 100.0, 0.0, 10.0)),
            ("collar", revolve_rect_around_x(30.0, 40.0, 0.0, 15.0)),
            ("join", union_with(&fid("shaft"))),
        ],
        "corner-bracket" => vec![
            (
                "base",
                PlannedOperation::ExtrudeProfile {
                    profile: poly(&[
                        [0.0, 0.0, 0.0],
                        [120.0, 0.0, 0.0],
                        [120.0, 50.0, 0.0],
                        [0.0, 50.0, 0.0],
                    ]),
                    vector_mm: [0.0, 0.0, 6.0],
                    plane_feature: None,
                },
            ),
            (
                "wall",
                PlannedOperation::ExtrudeProfile {
                    // XZ-plane profile (y=0) extruded across +Y; the polygon
                    // must vary in Z, not Y, or the prism degenerates.
                    profile: poly(&[
                        [0.0, 0.0, 0.0],
                        [6.0, 0.0, 0.0],
                        [6.0, 0.0, 80.0],
                        [0.0, 0.0, 80.0],
                    ]),
                    vector_mm: [0.0, 50.0, 0.0],
                    plane_feature: None,
                },
            ),
            (
                "gusset",
                PlannedOperation::ExtrudeProfile {
                    profile: poly(&[[0.0, 0.0, 0.0], [50.0, 0.0, 0.0], [0.0, 0.0, 50.0]]),
                    vector_mm: [0.0, 6.0, 0.0],
                    plane_feature: None,
                },
            ),
            ("join-base", union_with(&fid("base"))),
            ("join-wall", union_with(&fid("wall"))),
        ],
        "spacer-tube" => vec![("tube", revolve_rect_around_x(0.0, 30.0, 8.0, 16.0))],
        other => panic!("unknown recipe id {other}"),
    }
}

fn main() {
    let out_dir = std::env::args()
        .nth(1)
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("docs/media/quick-parts/mesh"));
    std::fs::create_dir_all(&out_dir).expect("create output directory");

    let ids = [
        "drilled-plate",
        "bearing-block",
        "flange",
        "stepped-shaft",
        "corner-bracket",
        "spacer-tube",
    ];

    for id in ids {
        let authority = ApprovalAuthority::generate();
        let mut doc = GeometryDocument::default();
        let mut shape: Option<ShapeData> = None;
        for (feature, operation) in recipe(id).into_iter() {
            let feature_id = format!("qp-img-{id}-{feature}");
            let mut plan = OperationPlan::for_operation(
                operation,
                format!("quick parts image: {id}/{feature}"),
            );
            authorize_plan(&mut plan, &authority).expect("plan must authorize");
            let approved = ApprovedOperation::from(&plan);
            let step_shape =
                execute_feature_with_document(&approved, &authority, &mut doc, &feature_id)
                    .unwrap_or_else(|e| panic!("{id} step {feature} failed: {e}"));
            println!("{id}/{feature}: volume {:.2} mm^3", step_shape.volume_mm3);
            shape = Some(step_shape);
        }
        let shape = shape.expect("recipe produced no shape");
        let json = serde_json::to_string_pretty(&shape).expect("serialize ShapeData");
        let path = out_dir.join(format!("{id}.json"));
        std::fs::write(&path, json).expect("write mesh json");
        println!(
            "{id}: FINAL volume {:.2} mm^3, {} faces, {} triangles -> {}",
            shape.volume_mm3,
            shape.face_count,
            shape.mesh.indices.len() / 3,
            path.display()
        );
    }
}
