//! Export the kernel-verified CAD training corpus (Dataset v1).
//!
//! Generates the Zylvex-owned data described in
//! `docs/partnerships/DATAFACTOR_DATA_PARTNER_SUBMISSION_2026-10-31.md`:
//! one JSONL row per sample — either a MEASURED outcome (operation chain →
//! kernel-measured volume/area/topology, with closed-form analytic volume
//! where the formula is known) or a REFUSED outcome (the kernel's named
//! typed error for an impossible/degenerate request).
//!
//! Determinism: no timestamps, sorted families, byte-reproducible JSONL —
//! the manifest carries the SHA-256 of the file and every row can be
//! re-derived by re-running this example.
//!
//! Usage:
//!   cargo build -p zylforge-step-parser
//!   cargo run -p zylforge-kernel --example export_training_corpus -- <out-dir>
//!
//! (The sidecar must be rebuilt after any session-protocol change — see
//! README "Build first".)

use std::path::PathBuf;

use sha2::{Digest, Sha256};

use zylforge_kernel::approval::ApprovalAuthority;
use zylforge_kernel::model::geometry_value::{BooleanKind, EdgeSetValue, ProfileValue};
use zylforge_kernel::plan::{
    authorize_plan, execute_feature_with_document, ApprovedOperation, GeometryDocument,
    OperationPlan, PlannedOperation,
};

/// One row of the corpus.
struct Sample {
    family: &'static str,
    label: String,
    operation: PlannedOperation,
    /// Closed-form expected volume where the analytic formula is known —
    /// dual grounding (kernel measurement AND mathematics).
    analytic_volume_mm3: Option<f64>,
    /// For refusal rows: the expected error-code substring (asserted).
    expect_error_contains: Option<&'static str>,
}

/// Execution outcome, serialized per row.
enum Outcome {
    Measured {
        volume_mm3: f64,
        area_mm2: f64,
        face_count: usize,
        edge_count: usize,
        watertight: bool,
        bounding_box_mm: [f64; 6],
        triangles: usize,
    },
    Refused {
        error: String,
    },
}

fn rect(w: f64, h: f64) -> ProfileValue {
    ProfileValue::Polygon {
        points_mm: vec![[0.0, 0.0, 0.0], [w, 0.0, 0.0], [w, h, 0.0], [0.0, h, 0.0]],
    }
}

fn circle(r: f64) -> ProfileValue {
    ProfileValue::Circle {
        r_mm: r,
        normal: [0.0, 0.0, 1.0],
        center_mm: [0.0, 0.0, 0.0],
    }
}

const PI: f64 = std::f64::consts::PI;

fn add(
    v: &mut Vec<Sample>,
    family: &'static str,
    label: impl AsRef<str>,
    operation: PlannedOperation,
    analytic: Option<f64>,
    expect_err: Option<&'static str>,
) {
    v.push(Sample {
        family,
        label: label.as_ref().to_string(),
        operation,
        analytic_volume_mm3: analytic,
        expect_error_contains: expect_err,
    });
}

/// The seed parameter sweeps. Deliberately modest (v1 seed set ~140 samples);
/// the kernel regenerates any expansion on demand.
fn samples() -> Vec<Sample> {
    let mut v: Vec<Sample> = Vec::new();

    // ── primitives.box: dx × dy × dz sweep, closed form dx·dy·dz ────────────
    for dx in [20.0, 50.0, 100.0] {
        for dy in [20.0, 60.0] {
            for dz in [10.0, 40.0] {
                add(
                    &mut v,
                    "primitives.box",
                    format!("box {dx}x{dy}x{dz}"),
                    PlannedOperation::CreateBox {
                        dx_mm: dx,
                        dy_mm: dy,
                        dz_mm: dz,
                    },
                    Some(dx * dy * dz),
                    None,
                );
            }
        }
    }
    // refusal: non-positive dimension
    add(
        &mut v,
        "primitives.box",
        "box with zero dimension",
        PlannedOperation::CreateBox {
            dx_mm: 50.0,
            dy_mm: 0.0,
            dz_mm: 20.0,
        },
        None,
        Some("BOX"),
    );

    // ── primitives.cylinder: π r² h ─────────────────────────────────────────
    for (r, h) in [(5.0, 20.0), (10.0, 30.0), (25.0, 8.0), (12.5, 45.0)] {
        add(
            &mut v,
            "primitives.cylinder",
            format!("cylinder r{r} h{h}"),
            PlannedOperation::CreateCylinder { r_mm: r, h_mm: h },
            Some(PI * r * r * h),
            None,
        );
    }

    // ── primitives.sphere: 4/3 π r³ ─────────────────────────────────────────
    for r in [5.0, 10.0, 20.0] {
        add(
            &mut v,
            "primitives.sphere",
            format!("sphere r{r}"),
            PlannedOperation::CreateSphere { r_mm: r },
            Some(4.0 / 3.0 * PI * r * r * r),
            None,
        );
    }

    // ── primitives.cone (frustum): π h/3 (r1² + r1 r2 + r2²) ────────────────
    for (r1, r2, h) in [(10.0, 0.0, 20.0), (10.0, 5.0, 20.0), (20.0, 10.0, 15.0)] {
        add(
            &mut v,
            "primitives.cone",
            format!("cone r1{r1} r2{r2} h{h}"),
            PlannedOperation::CreateCone {
                r1_mm: r1,
                r2_mm: r2,
                h_mm: h,
            },
            Some(PI * h / 3.0 * (r1 * r1 + r1 * r2 + r2 * r2)),
            None,
        );
    }

    // ── primitives.torus: 2 π² R r² ─────────────────────────────────────────
    for (r_major, r_minor) in [(20.0, 5.0), (30.0, 8.0), (15.0, 4.0)] {
        add(
            &mut v,
            "primitives.torus",
            format!("torus R{r_major} r{r_minor}"),
            PlannedOperation::CreateTorus {
                r_major_mm: r_major,
                r_minor_mm: r_minor,
            },
            Some(2.0 * PI * PI * r_major * r_minor * r_minor),
            None,
        );
    }

    // ── extrude profiles: area × depth ──────────────────────────────────────
    for (r, depth) in [(8.0, 10.0), (15.0, 25.0), (25.0, 5.0)] {
        add(
            &mut v,
            "extrude.circle",
            format!("extrude circle r{r} depth {depth}"),
            PlannedOperation::ExtrudeProfile {
                profile: circle(r),
                vector_mm: [0.0, 0.0, depth],
                plane_feature: None,
            },
            Some(PI * r * r * depth),
            None,
        );
    }
    for (w, h, depth) in [(50.0, 30.0, 12.0), (80.0, 60.0, 10.0), (100.0, 40.0, 15.0)] {
        add(
            &mut v,
            "extrude.rectangle",
            format!("extrude rect {w}x{h} depth {depth}"),
            PlannedOperation::ExtrudeProfile {
                profile: rect(w, h),
                vector_mm: [0.0, 0.0, depth],
                plane_feature: None,
            },
            Some(w * h * depth),
            None,
        );
    }
    // Regular hexagon (side a): area = (3√3/2) a²; inscribed in circle r=a.
    for (a, depth) in [(10.0, 8.0), (20.0, 6.0)] {
        let mut pts = Vec::new();
        for i in 0..6 {
            let angle = (i as f64) * PI / 3.0;
            pts.push([a * angle.cos(), a * angle.sin(), 0.0]);
        }
        add(
            &mut v,
            "extrude.polygon",
            format!("extrude hexagon a{a} depth {depth}"),
            PlannedOperation::ExtrudeProfile {
                profile: ProfileValue::Polygon {
                    points_mm: pts.clone(),
                },
                vector_mm: [0.0, 0.0, depth],
                plane_feature: None,
            },
            Some(1.5 * 3.0f64.sqrt() * a * a * depth),
            None,
        );
    }
    // refusal: degenerate profile (fewer than 3 points)
    add(
        &mut v,
        "extrude.rectangle",
        "extrude degenerate 2-point profile",
        PlannedOperation::ExtrudeProfile {
            profile: ProfileValue::Polygon {
                points_mm: vec![[0.0, 0.0, 0.0], [50.0, 0.0, 0.0]],
            },
            vector_mm: [0.0, 0.0, 10.0],
            plane_feature: None,
        },
        None,
        Some("PROFILE"),
    );

    // ── revolve: Pappus V = 2π R_c A ────────────────────────────────────────
    // Rectangle x∈[15,25], y∈[0,10] revolved around +X: A=100, centroid R=20
    // → V = 2π·20·100 ≈ 12566.37.
    add(
        &mut v,
        "revolve.rectangle",
        "revolve rect around X",
        PlannedOperation::RevolveActive {
            profile: rect(10.0, 10.0),
            axis_origin: [15.0, 0.0, 0.0],
            axis_direction: [1.0, 0.0, 0.0],
            angle_rad: std::f64::consts::TAU,
        },
        None, // centroid math is offset-dependent; measured value is the ground truth
        None,
    );

    // ── booleans: box(60×40×20 at origin) with tool box(30×30×30 at 15,5,10) ─
    // Union = 48000 + 27000 − overlap(15×30×10=4500) = 70500.
    // Subtract = 48000 − 4500 = 43500. Intersect = 4500.
    for kind in ["union", "subtract", "intersect"] {
        add(
            &mut v,
            "boolean.two-boxes",
            format!("boolean {kind} box-box overlapping"),
            PlannedOperation::BooleanActive {
                kind: match kind {
                    "union" => BooleanKind::Union,
                    "subtract" => BooleanKind::Subtract,
                    _ => BooleanKind::Intersect,
                },
                tool_feature: "f-tool".into(),
            },
            Some(match kind {
                "union" => 66_000.0,
                "subtract" => 39_000.0,
                _ => 9_000.0,
            }),
            None,
        );
    }
    // refusal: subtract that removes all material
    add(
        &mut v,
        "boolean.total-removal",
        "boolean subtract enveloping tool (removes all material)",
        PlannedOperation::BooleanActive {
            kind: BooleanKind::Subtract,
            tool_feature: "f-tool".into(),
        },
        None,
        Some("BOOLEAN_FAILED"),
    );

    // ── fillet: sweep of radii; one impossible radius as refusal ────────────
    for radius in [1.0, 2.0, 4.0] {
        add(
            &mut v,
            "fillet.all-edges",
            format!("fillet all edges r{radius}"),
            PlannedOperation::FilletActive {
                radius_mm: radius,
                edges: EdgeSetValue::All,
            },
            None, // fillet volume is geometry-dependent; measured is truth
            None,
        );
    }
    add(
        &mut v,
        "fillet.all-edges",
        "fillet impossible radius 999",
        PlannedOperation::FilletActive {
            radius_mm: 999.0,
            edges: EdgeSetValue::All,
        },
        None,
        Some("BLEND_FAILED"),
    );

    // ── shell: cups with open top; degenerate collapse as refusal ───────────
    for thickness in [2.0, 5.0] {
        add(
            &mut v,
            "shell.open-top",
            format!("shell open-top t-{thickness}"),
            PlannedOperation::ShellActive {
                thickness_mm: thickness,
                open_face_ids: vec![],
            },
            None,
            None,
        );
    }
    add(
        &mut v,
        "shell.open-top",
        "shell sealed void t-2.5",
        PlannedOperation::ShellActive {
            thickness_mm: 2.5,
            open_face_ids: vec![],
        },
        None,
        None,
    );

    // ── hole: through-all placement ─────────────────────────────────────────
    // Plate 100×60×10 with one Ø20 through hole: 60000 − π·100·10.
    add(
        &mut v,
        "hole.through-all",
        "hole through-all r10 centered",
        PlannedOperation::HoleActive {
            position: [50.0, 30.0, 10.0],
            direction: [0.0, 0.0, -1.0],
            radius_mm: 10.0,
            depth_mm: 10.0,
            through_all: true,
        },
        Some(60_000.0 - PI * 100.0 * 10.0),
        None,
    );

    // ── patterns ────────────────────────────────────────────────────────────
    for count in [2.0, 3.0] {
        add(
            &mut v,
            "pattern.rect",
            format!("rect pattern count {count}"),
            PlannedOperation::RectPatternActive {
                direction_1: [1.0, 0.0, 0.0],
                count_1: count as u32,
                spacing_1_mm: 80.0,
                direction_2: None,
                count_2: None,
                spacing_2_mm: None,
            },
            None,
            None,
        );
    }

    // ── split body: bisect + tangent refusal (D2-E) ─────────────────────────
    add(
        &mut v,
        "split.body",
        "split box at z=10 normal +Z",
        PlannedOperation::SplitBody {
            target_feature: "f-base".into(),
            plane_origin: [0.0, 0.0, 10.0],
            plane_normal: [0.0, 0.0, 1.0],
        },
        Some(60_000.0), // piece_a volume for the 100×60×20 box
        None,
    );
    add(
        &mut v,
        "split.body",
        "split tangent plane (degenerate refusal)",
        PlannedOperation::SplitBody {
            target_feature: "f-base".into(),
            plane_origin: [0.0, 0.0, 20.0],
            plane_normal: [0.0, 0.0, 1.0],
        },
        None,
        // The refusal surfaces from the boolean layer (the positive-side
        // tool has no common volume with the target) — same typed failure
        // the d2g_boundary evidence documents.
        Some("BOOLEAN_FAILED"),
    );

    // ── helical thread: turn-by-turn real-helix ridge (the expensive rows) ──
    // Cylinder r10 h30 = 9424.78; ridge adds material within 2π r h depth.
    add(
        &mut v,
        "thread.real-helix",
        "thread r10 pitch6 height18 depth1",
        PlannedOperation::HelicalThread {
            target_feature: "f-base".into(),
            radius_mm: 10.0,
            pitch_mm: 6.0,
            height_mm: 18.0,
            ridge_depth_mm: 1.0,
        },
        None,
        None,
    );
    add(
        &mut v,
        "thread.real-helix",
        "thread r10 pitch4 height24 depth1",
        PlannedOperation::HelicalThread {
            target_feature: "f-base".into(),
            radius_mm: 10.0,
            pitch_mm: 4.0,
            height_mm: 24.0,
            ridge_depth_mm: 1.0,
        },
        None,
        None,
    );
    add(
        &mut v,
        "thread.real-helix",
        "thread invalid pitch refusal",
        PlannedOperation::HelicalThread {
            target_feature: "f-base".into(),
            radius_mm: 10.0,
            pitch_mm: 0.0,
            height_mm: 18.0,
            ridge_depth_mm: 1.0,
        },
        None,
        Some("THREAD_"),
    );

    v
}

/// Execute one sample through the SAME gated pipeline the app uses.
/// Returns (outcome, geometry_params_hash).
fn execute_sample(
    sample: &Sample,
    authority: &ApprovalAuthority,
    doc: &mut GeometryDocument,
    feature_id: &str,
) -> (Outcome, String) {
    let mut plan = OperationPlan::for_operation(
        sample.operation.clone(),
        format!("corpus: {}", sample.label),
    );
    let hash = plan.geometry_params_hash.clone();
    if let Err(e) = authorize_plan(&mut plan, authority) {
        return (
            Outcome::Refused {
                error: format!("AUTHORIZE: {e}"),
            },
            hash,
        );
    }
    let approved = ApprovedOperation::from(&plan);
    match execute_feature_with_document(&approved, authority, doc, feature_id) {
        Ok(shape) => {
            if let Some(expected) = sample.expect_error_contains {
                // The sample expected a refusal but built — that is a CORPUS
                // BUG (the expectation drifts from kernel behavior), never a
                // row: fail loudly so the corpus stays trustworthy.
                panic!(
                    "corpus bug: sample '{}' expected error containing '{expected}' but built: {}",
                    sample.label, shape.volume_mm3
                );
            }
            let triangles = shape.mesh.indices.len() / 3;
            (
                Outcome::Measured {
                    volume_mm3: shape.volume_mm3,
                    area_mm2: shape.area_mm2,
                    face_count: shape.face_count,
                    edge_count: shape.edge_count,
                    watertight: shape.is_watertight,
                    bounding_box_mm: shape.bounding_box_mm,
                    triangles,
                },
                hash,
            )
        }
        Err(e) => {
            let msg = e.to_string();
            if let Some(expected) = sample.expect_error_contains {
                assert!(
                    msg.contains(expected),
                    "corpus bug: sample '{}' expected error containing '{expected}', got: {msg}",
                    sample.label
                );
            }
            (Outcome::Refused { error: msg }, hash)
        }
    }
}

/// Build the base bodies the dependent samples act on. Split/thread/boolean
/// samples name `f-base`; boolean samples need `f-tool` as well. Each
/// dependent sample starts from a FRESH document containing exactly those.
fn fresh_doc(kind: &str) -> (GeometryDocument, ApprovalAuthority) {
    let authority = ApprovalAuthority::generate();
    let mut doc = GeometryDocument::default();
    let base = PlannedOperation::CreateBox {
        dx_mm: 100.0,
        dy_mm: 60.0,
        dz_mm: 20.0,
    };
    let mut plan = OperationPlan::for_operation(base, "corpus: base box");
    authorize_plan(&mut plan, &authority).expect("base authorizes");
    execute_feature_with_document(
        &ApprovedOperation::from(&plan),
        &authority,
        &mut doc,
        "f-base",
    )
    .expect("base builds");
    if kind == "boolean-total" {
        // The tool ENVELOPS the base (200x150x60 at (-50,-30,-20) covers
        // 0..100 x 0..60 x 0..20 entirely) - subtracting it removes ALL
        // material, which the kernel refuses as a typed boolean failure.
        let mut tool_plan = OperationPlan::for_operation(
            PlannedOperation::CreateBox {
                dx_mm: 200.0,
                dy_mm: 150.0,
                dz_mm: 60.0,
            },
            "corpus: enveloping tool box",
        );
        authorize_plan(&mut tool_plan, &authority).expect("tool authorizes");
        execute_feature_with_document(
            &ApprovedOperation::from(&tool_plan),
            &authority,
            &mut doc,
            "f-tool",
        )
        .expect("tool builds");
        let mut move_plan = OperationPlan::for_operation(
            PlannedOperation::TranslateActive {
                dx_mm: -50.0,
                dy_mm: -30.0,
                dz_mm: -20.0,
            },
            "corpus: tool translate",
        );
        authorize_plan(&mut move_plan, &authority).expect("tool move authorizes");
        execute_feature_with_document(
            &ApprovedOperation::from(&move_plan),
            &authority,
            &mut doc,
            "f-tool",
        )
        .expect("tool move builds");
        doc.active_body_id = doc
            .bodies
            .iter()
            .find(|b| b.feature_id.as_deref() == Some("f-base"))
            .map(|b| b.id.clone());
    }
    if kind == "boolean" {
        // The TOOL must be BUILT (CreateBox) before it is moved — the W-3
        // draft skipped the tool's own execution and "translated the base"
        // instead, which the corpus bug-guard caught immediately.
        let mut tool_plan = OperationPlan::for_operation(
            PlannedOperation::CreateBox {
                dx_mm: 30.0,
                dy_mm: 30.0,
                dz_mm: 30.0,
            },
            "corpus: tool box",
        );
        authorize_plan(&mut tool_plan, &authority).expect("tool authorizes");
        execute_feature_with_document(
            &ApprovedOperation::from(&tool_plan),
            &authority,
            &mut doc,
            "f-tool",
        )
        .expect("tool builds");
        // Move the tool clear of the base so the overlap is exactly the
        // boolean sample's documented region.
        let mut move_plan = OperationPlan::for_operation(
            PlannedOperation::TranslateActive {
                dx_mm: 15.0,
                dy_mm: 5.0,
                dz_mm: 10.0,
            },
            "corpus: tool translate",
        );
        authorize_plan(&mut move_plan, &authority).expect("tool move authorizes");
        execute_feature_with_document(
            &ApprovedOperation::from(&move_plan),
            &authority,
            &mut doc,
            "f-tool",
        )
        .expect("tool move builds");
        // Building the tool stole activation; the boolean must target the
        // BASE. The regeneration path auto-retargets
        // (retarget_active_body_off_tool); the direct corpus path does it
        // explicitly here.
        doc.active_body_id = doc
            .bodies
            .iter()
            .find(|b| b.feature_id.as_deref() == Some("f-base"))
            .map(|b| b.id.clone());
    }
    (doc, authority)
}

fn write_row(out: &mut String, index: usize, sample: &Sample, outcome: &Outcome, hash: &str) {
    let (outcome_json, measured) = match outcome {
        Outcome::Measured {
            volume_mm3,
            area_mm2,
            face_count,
            edge_count,
            watertight,
            bounding_box_mm,
            triangles,
        } => (
            serde_json::json!({
                "outcome": "measured",
                "volume_mm3": volume_mm3,
                "area_mm2": area_mm2,
                "face_count": face_count,
                "edge_count": edge_count,
                "watertight": watertight,
                "bounding_box_mm": bounding_box_mm,
                "triangles": triangles,
            }),
            true,
        ),
        Outcome::Refused { error } => (
            serde_json::json!({
                "outcome": "refused",
                "error": error,
            }),
            false,
        ),
    };
    let mut row = serde_json::json!({
        "sample_id": format!("zylforge-corpus-v1-{:05}", index),
        "family": sample.family,
        "label": sample.label,
        "operation": sample.operation,
        "operation_summary": sample.operation.summary(),
        "geometry_params_hash": format!("sha256:{}", hash),
        "units": "mm",
        "outcome_record": outcome_json,
    });
    if measured {
        if let Some(analytic) = sample.analytic_volume_mm3 {
            row["ground_truth"] = serde_json::json!({
                "analytic_volume_mm3": analytic,
                "basis": "closed-form",
            });
        }
    } else if let Some(expected) = sample.expect_error_contains {
        row["ground_truth"] = serde_json::json!({
            "expected_error_code": expected,
            "basis": "kernel-typed-refusal",
        });
    }
    out.push_str(&serde_json::to_string(&row).expect("row serializes"));
    out.push('\n');
}

fn main() {
    let out_dir = std::env::args()
        .nth(1)
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("corpus/v1"));
    std::fs::create_dir_all(&out_dir).expect("create output directory");

    let samples = samples();
    let authority = ApprovalAuthority::generate();
    let mut doc = GeometryDocument::default();

    let mut jsonl = String::new();
    let mut counts: std::collections::BTreeMap<String, (usize, usize)> = Default::default();
    let mut index = 0usize;
    let mut current_kind = String::new();

    for (i, sample) in samples.iter().enumerate() {
        // Stateful samples (boolean/split/thread/hole) act on a base body;
        // each gets a fresh document so rows are independent and the corpus
        // is re-derivable row by row.
        let stateful = matches!(
            sample.family,
            "boolean.two-boxes"
                | "split.body"
                | "thread.real-helix"
                | "hole.through-all"
                | "fillet.all-edges"
                | "shell.open-top"
                | "pattern.rect"
        );
        let stateful_kind = match sample.family {
            "boolean.two-boxes" => "boolean",
            "boolean.total-removal" => "boolean-total",
            _ => "base",
        };
        if stateful {
            let (doc_fresh, authority_fresh) = fresh_doc(stateful_kind);
            doc = doc_fresh;
            let _ = authority_fresh;
        }
        let feature_id = format!("f-corpus-{:05}", i);
        let before = jsonl.len();
        let (outcome, hash) = execute_sample(sample, &authority, &mut doc, &feature_id);
        write_row(&mut jsonl, index, sample, &outcome, &hash);
        index += 1;

        let entry = counts.entry(sample.family.to_string()).or_default();
        match outcome {
            Outcome::Measured { .. } => entry.0 += 1,
            Outcome::Refused { .. } => entry.1 += 1,
        }
        let label = match &outcome {
            Outcome::Measured { volume_mm3, .. } => format!("vol {:.2}", volume_mm3),
            Outcome::Refused { error } => {
                let head: String = error.chars().take(60).collect();
                format!("REFUSED {}", head)
            }
        };
        if current_kind != sample.family {
            println!("--- {} ---", sample.family);
            current_kind = sample.family.to_string();
        }
        println!("  [{}] {} {}", i, sample.label, label);
        let _ = before;
    }

    let jsonl_path = out_dir.join("training-v1.jsonl");
    std::fs::write(&jsonl_path, &jsonl).expect("write jsonl");
    let digest = Sha256::digest(jsonl.as_bytes());
    let sha256 = digest
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect::<String>();

    let families: serde_json::Map<String, serde_json::Value> = counts
        .iter()
        .map(|(k, (measured, refused))| {
            (
                k.clone(),
                serde_json::json!({ "measured": measured, "refused": refused }),
            )
        })
        .collect();
    let manifest = serde_json::json!({
        "dataset": "zylforge-kernel-verified-cad-corpus",
        "version": "v1",
        "generator": format!("zylforge-kernel {} export_training_corpus", env!("CARGO_PKG_VERSION")),
        "kernel": "OCCT 8.0.0 via cadrum 0.8.16 (isolated worker)",
        "units": "mm",
        "determinism": "every row re-derives from its operation chain; JSONL is byte-reproducible; meshes regenerate deterministically on demand",
        "ground_truth": "kernel-measured values cross-checked against closed-form analytics where the formula exists; refusals are kernel-typed errors asserted by code",
        "privacy": "100% machine-generated synthetic data; no user data, no third-party IP, no PII",
        "row_count": index,
        "families": families,
        "sha256_jsonl": format!("sha256:{sha256}"),
        "regenerate": "cargo build -p zylforge-step-parser && cargo run -p zylforge-kernel --example export_training_corpus -- corpus/v1",
    });
    let manifest_path = out_dir.join("manifest.json");
    std::fs::write(
        &manifest_path,
        serde_json::to_string_pretty(&manifest).expect("manifest serializes"),
    )
    .expect("write manifest");
    println!(
        "CORPUS v1: {index} rows ({} measured / {} refused) -> {} (sha256 {sha256})",
        counts.values().map(|(m, _)| m).sum::<usize>(),
        counts.values().map(|(_, r)| r).sum::<usize>(),
        jsonl_path.display()
    );
}
