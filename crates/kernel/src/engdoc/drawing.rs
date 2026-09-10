//! Orthographic + isometric projection for technical drawings.
//!
//! A technical drawing view is a true projection of the part's measured 3D edges
//! onto a 2D plane. We drop one axis for each principal view and use the standard
//! isometric transform for the pictorial view. No perspective, no fabrication —
//! the same edge polylines the kernel tessellated, flattened deterministically.

use serde::{Deserialize, Serialize};

use crate::error::{KernelError, KernelResult};

/// Which projection a view uses. First-angle/third-angle layout is a sheet
/// concern; the projection math is identical, so we expose the four standard views.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ViewKind {
    /// Looking along -Y: keep (X, Z).
    Front,
    /// Looking along -Z: keep (X, Y).
    Top,
    /// Looking along -X: keep (Y, Z).
    Right,
    /// Standard 30° isometric pictorial.
    Isometric,
}

impl ViewKind {
    pub fn label(&self) -> &'static str {
        match self {
            ViewKind::Front => "Front",
            ViewKind::Top => "Top",
            ViewKind::Right => "Right",
            ViewKind::Isometric => "Isometric",
        }
    }
}

/// A projected 2D view: the flattened edge polylines and the view's 2D extent.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectedView {
    pub kind: ViewKind,
    /// Each polyline is a run of [x, y] points in mm (drawing space).
    pub polylines: Vec<Vec<[f64; 2]>>,
    /// [xmin, ymin, xmax, ymax] in mm.
    pub extent_mm: [f64; 4],
}

/// A single overall dimension callout.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Dimension {
    pub label: String,
    pub value_mm: f64,
}

/// The drawing title block — the metadata every engineering print carries.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TitleBlock {
    pub part_name: String,
    pub material: String,
    pub units: String,
    pub scale: String,
    pub standard: String,
    pub drawn_by: String,
    pub date: String,
    pub revision: String,
}

/// A complete multi-view technical drawing.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TechnicalDrawing {
    pub title_block: TitleBlock,
    pub views: Vec<ProjectedView>,
    pub dimensions: Vec<Dimension>,
    /// [xmin, ymin, zmin, xmax, ymax, zmax] in mm.
    pub bbox_mm: [f64; 6],
}

const ISO_COS30: f64 = 0.8660254037844387; // cos(30°)
const ISO_SIN30: f64 = 0.5; // sin(30°)

/// Project a single 3D point into the given view's 2D plane.
fn project_point(p: [f64; 3], kind: ViewKind) -> [f64; 2] {
    let [x, y, z] = p;
    match kind {
        ViewKind::Front => [x, z],
        ViewKind::Top => [x, y],
        ViewKind::Right => [y, z],
        ViewKind::Isometric => {
            // Standard isometric: horizontal = (x - y)cos30, vertical = z + (x + y)sin30.
            [(x - y) * ISO_COS30, z + (x + y) * ISO_SIN30]
        }
    }
}

/// Project a set of 3D edge polylines into a 2D view.
pub fn project_view(edges: &[Vec<[f64; 3]>], kind: ViewKind) -> KernelResult<ProjectedView> {
    if edges.is_empty() {
        return Err(KernelError::Geometry(
            "DRAWING_NO_EDGES: nothing to project".into(),
        ));
    }

    let mut polylines: Vec<Vec<[f64; 2]>> = Vec::with_capacity(edges.len());
    let mut xmin = f64::INFINITY;
    let mut ymin = f64::INFINITY;
    let mut xmax = f64::NEG_INFINITY;
    let mut ymax = f64::NEG_INFINITY;

    for edge in edges {
        if edge.len() < 2 {
            continue; // a degenerate edge contributes no drawable segment
        }
        let mut poly = Vec::with_capacity(edge.len());
        for &p in edge {
            if !p.iter().all(|c| c.is_finite()) {
                return Err(KernelError::Geometry(
                    "DRAWING_NON_FINITE: edge point is not finite".into(),
                ));
            }
            let q = project_point(p, kind);
            xmin = xmin.min(q[0]);
            ymin = ymin.min(q[1]);
            xmax = xmax.max(q[0]);
            ymax = ymax.max(q[1]);
            poly.push(q);
        }
        polylines.push(poly);
    }

    if polylines.is_empty() {
        return Err(KernelError::Geometry(
            "DRAWING_ALL_DEGENERATE: every edge was degenerate".into(),
        ));
    }

    Ok(ProjectedView {
        kind,
        polylines,
        extent_mm: [xmin, ymin, xmax, ymax],
    })
}

/// Choose a conventional drawing scale from the part's largest dimension so the
/// print fits a sheet. Returns a label like "1:1", "1:2", "2:1".
fn choose_scale(max_dim_mm: f64) -> String {
    // Target a ~200mm drawing envelope.
    if max_dim_mm <= 0.0 || !max_dim_mm.is_finite() {
        return "1:1".to_string();
    }
    let ratios = [1000.0, 500.0, 200.0, 100.0, 50.0, 20.0, 10.0, 5.0, 2.0, 1.0];
    for r in ratios {
        if max_dim_mm > r * 2.0 {
            return format!("1:{}", (max_dim_mm / 200.0).ceil() as u64);
        }
    }
    if max_dim_mm < 20.0 {
        return "2:1".to_string();
    }
    "1:1".to_string()
}

/// Generate a full technical drawing (front/top/right/iso + title block + overall
/// dimensions) from measured edge polylines and a bounding box.
pub fn generate_drawing(
    part_name: &str,
    material: &str,
    edges: &[Vec<[f64; 3]>],
    bbox_mm: [f64; 6],
    drawn_by: &str,
    date: &str,
) -> KernelResult<TechnicalDrawing> {
    if edges.is_empty() {
        return Err(KernelError::Geometry(
            "DRAWING_NO_EDGES: nothing to draw".into(),
        ));
    }
    if !bbox_mm.iter().all(|c| c.is_finite()) {
        return Err(KernelError::Geometry(
            "DRAWING_BAD_BBOX: bounding box is not finite".into(),
        ));
    }

    let dx = (bbox_mm[3] - bbox_mm[0]).abs();
    let dy = (bbox_mm[4] - bbox_mm[1]).abs();
    let dz = (bbox_mm[5] - bbox_mm[2]).abs();
    let max_dim = dx.max(dy).max(dz);

    let views = vec![
        project_view(edges, ViewKind::Front)?,
        project_view(edges, ViewKind::Top)?,
        project_view(edges, ViewKind::Right)?,
        project_view(edges, ViewKind::Isometric)?,
    ];

    let dimensions = vec![
        Dimension {
            label: "Length (X)".into(),
            value_mm: dx,
        },
        Dimension {
            label: "Width (Y)".into(),
            value_mm: dy,
        },
        Dimension {
            label: "Height (Z)".into(),
            value_mm: dz,
        },
    ];

    let title_block = TitleBlock {
        part_name: part_name.to_string(),
        material: material.to_string(),
        units: "mm".to_string(),
        scale: choose_scale(max_dim),
        standard: "ISO 128 / ISO 5457".to_string(),
        drawn_by: drawn_by.to_string(),
        date: date.to_string(),
        revision: "A".to_string(),
    };

    Ok(TechnicalDrawing {
        title_block,
        views,
        dimensions,
        bbox_mm,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The 12 edges of a 20 × 10 × 5 mm box as polylines.
    fn box_edges() -> Vec<Vec<[f64; 3]>> {
        let (x, y, z) = (20.0, 10.0, 5.0);
        let c = [
            [0.0, 0.0, 0.0],
            [x, 0.0, 0.0],
            [x, y, 0.0],
            [0.0, y, 0.0],
            [0.0, 0.0, z],
            [x, 0.0, z],
            [x, y, z],
            [0.0, y, z],
        ];
        let seg = |a: usize, b: usize| vec![c[a], c[b]];
        vec![
            seg(0, 1),
            seg(1, 2),
            seg(2, 3),
            seg(3, 0), // bottom
            seg(4, 5),
            seg(5, 6),
            seg(6, 7),
            seg(7, 4), // top
            seg(0, 4),
            seg(1, 5),
            seg(2, 6),
            seg(3, 7), // verticals
        ]
    }

    #[test]
    fn front_view_drops_the_y_axis() {
        let view = project_view(&box_edges(), ViewKind::Front).unwrap();
        // Front keeps (X, Z): extent x in [0,20], y(=Z) in [0,5].
        assert!((view.extent_mm[0] - 0.0).abs() < 1e-9);
        assert!((view.extent_mm[2] - 20.0).abs() < 1e-9);
        assert!((view.extent_mm[3] - 5.0).abs() < 1e-9);
    }

    #[test]
    fn top_view_drops_the_z_axis() {
        let view = project_view(&box_edges(), ViewKind::Top).unwrap();
        // Top keeps (X, Y): x in [0,20], y in [0,10].
        assert!((view.extent_mm[2] - 20.0).abs() < 1e-9);
        assert!((view.extent_mm[3] - 10.0).abs() < 1e-9);
    }

    #[test]
    fn right_view_drops_the_x_axis() {
        let view = project_view(&box_edges(), ViewKind::Right).unwrap();
        // Right keeps (Y, Z): x(=Y) in [0,10], y(=Z) in [0,5].
        assert!((view.extent_mm[2] - 10.0).abs() < 1e-9);
        assert!((view.extent_mm[3] - 5.0).abs() < 1e-9);
    }

    #[test]
    fn isometric_view_is_finite_and_nonempty() {
        let view = project_view(&box_edges(), ViewKind::Isometric).unwrap();
        assert_eq!(view.polylines.len(), 12);
        assert!(view.extent_mm.iter().all(|v| v.is_finite()));
    }

    #[test]
    fn full_drawing_has_four_views_and_three_dimensions() {
        let bbox = [0.0, 0.0, 0.0, 20.0, 10.0, 5.0];
        let dwg = generate_drawing(
            "Test Block",
            "A36 Steel",
            &box_edges(),
            bbox,
            "ZylForge",
            "2026-09-08",
        )
        .unwrap();
        assert_eq!(dwg.views.len(), 4);
        assert_eq!(dwg.dimensions.len(), 3);
        assert!((dwg.dimensions[0].value_mm - 20.0).abs() < 1e-9);
        assert!((dwg.dimensions[1].value_mm - 10.0).abs() < 1e-9);
        assert!((dwg.dimensions[2].value_mm - 5.0).abs() < 1e-9);
        assert_eq!(dwg.title_block.units, "mm");
        assert_eq!(dwg.title_block.revision, "A");
    }

    #[test]
    fn rejects_empty_and_non_finite() {
        assert!(project_view(&[], ViewKind::Front).is_err());
        let bad = vec![vec![[f64::NAN, 0.0, 0.0], [1.0, 1.0, 1.0]]];
        assert!(project_view(&bad, ViewKind::Front).is_err());
    }
}
