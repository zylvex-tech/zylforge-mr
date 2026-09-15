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

/// A section cut through the part: a plane defined by point + normal,
/// producing a contour of intersection edges projected into 2D.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SectionCut {
    /// Human-readable label (e.g. "Section A-A").
    pub label: String,
    /// A point on the cutting plane (mm, world coords).
    pub plane_point: [f64; 3],
    /// Normal of the cutting plane (mm, world coords, need not be unit).
    pub plane_normal: [f64; 3],
    /// The 2D projected contour of intersection (in section-plane-local coords).
    pub contour: Vec<[f64; 2]>,
    /// [xmin, ymin, xmax, ymax] of the contour.
    pub extent_mm: [f64; 4],
}

/// A complete multi-view technical drawing.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TechnicalDrawing {
    pub title_block: TitleBlock,
    pub views: Vec<ProjectedView>,
    pub dimensions: Vec<Dimension>,
    /// Section cuts through the part.
    pub sections: Vec<SectionCut>,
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

    // Generate a default section cut at the part's Z midplane.
    let z_mid = (bbox_mm[2] + bbox_mm[5]) / 2.0;
    let section = generate_section_cut(edges, [0.0, 0.0, z_mid], [0.0, 0.0, 1.0], "A-A");

    Ok(TechnicalDrawing {
        title_block,
        views,
        dimensions,
        sections: section.into_iter().collect(),
        bbox_mm,
    })
}

/// Generate a section cut by intersecting edges with a plane.
///
/// For each 3D edge that crosses the cutting plane, compute the intersection
/// point and project it into the section plane's local 2D coordinate system.
/// The X axis of the section plane is the projection of world X onto the plane,
/// and Y is the cross product of the normal with that X axis.
pub fn generate_section_cut(
    edges: &[Vec<[f64; 3]>],
    plane_point: [f64; 3],
    plane_normal: [f64; 3],
    label: &str,
) -> Option<SectionCut> {
    // Normalize the plane normal.
    let n_len =
        (plane_normal[0].powi(2) + plane_normal[1].powi(2) + plane_normal[2].powi(2)).sqrt();
    if n_len < 1e-12 {
        return None;
    }
    let n = [
        plane_normal[0] / n_len,
        plane_normal[1] / n_len,
        plane_normal[2] / n_len,
    ];

    // Build section-plane-local coordinate system.
    // X axis: component of world-X perpendicular to normal.
    let dot_xn = n[0];
    let sec_x = [1.0 - dot_xn * n[0], -dot_xn * n[1], -dot_xn * n[2]];
    let sec_x_len = (sec_x[0].powi(2) + sec_x[1].powi(2) + sec_x[2].powi(2)).sqrt();
    let sec_x = if sec_x_len > 1e-12 {
        [
            sec_x[0] / sec_x_len,
            sec_x[1] / sec_x_len,
            sec_x[2] / sec_x_len,
        ]
    } else {
        // Normal is along X — use world Y instead.
        let dot_yn = n[1];
        let sy = [-dot_yn * n[0], 1.0 - dot_yn * n[1], -dot_yn * n[2]];
        let sy_len = (sy[0].powi(2) + sy[1].powi(2) + sy[2].powi(2)).sqrt();
        [sy[0] / sy_len, sy[1] / sy_len, sy[2] / sy_len]
    };
    // Y axis: n × x.
    let sec_y = [
        n[1] * sec_x[2] - n[2] * sec_x[1],
        n[2] * sec_x[0] - n[0] * sec_x[2],
        n[0] * sec_x[1] - n[1] * sec_x[0],
    ];

    // Project a 3D point into section-local 2D.
    let to_2d = |p: [f64; 3]| -> [f64; 2] {
        let d = [
            p[0] - plane_point[0],
            p[1] - plane_point[1],
            p[2] - plane_point[2],
        ];
        [
            d[0] * sec_x[0] + d[1] * sec_x[1] + d[2] * sec_x[2],
            d[0] * sec_y[0] + d[1] * sec_y[1] + d[2] * sec_y[2],
        ]
    };

    // Signed distance from plane.
    let signed_dist = |p: [f64; 3]| -> f64 {
        (p[0] - plane_point[0]) * n[0]
            + (p[1] - plane_point[1]) * n[1]
            + (p[2] - plane_point[2]) * n[2]
    };

    let mut contour = Vec::new();
    let mut xmin = f64::INFINITY;
    let mut ymin = f64::INFINITY;
    let mut xmax = f64::NEG_INFINITY;
    let mut ymax = f64::NEG_INFINITY;

    for edge in edges {
        if edge.len() < 2 {
            continue;
        }
        for window in edge.windows(2) {
            let (a, b) = (window[0], window[1]);
            let da = signed_dist(a);
            let db = signed_dist(b);

            // Check if edge crosses the plane (opposite signs or one on the plane).
            if da * db < 0.0 {
                // Linear interpolation to find intersection.
                let t = da / (da - db);
                let ip = [
                    a[0] + t * (b[0] - a[0]),
                    a[1] + t * (b[1] - a[1]),
                    a[2] + t * (b[2] - a[2]),
                ];
                let p2d = to_2d(ip);
                xmin = xmin.min(p2d[0]);
                ymin = ymin.min(p2d[1]);
                xmax = xmax.max(p2d[0]);
                ymax = ymax.max(p2d[1]);
                contour.push(p2d);
            } else if da.abs() < 1e-6 {
                // Point A is on the plane.
                let p2d = to_2d(a);
                xmin = xmin.min(p2d[0]);
                ymin = ymin.min(p2d[1]);
                xmax = xmax.max(p2d[0]);
                ymax = ymax.max(p2d[1]);
                contour.push(p2d);
            }
        }
    }

    if contour.is_empty() {
        return None;
    }

    Some(SectionCut {
        label: label.to_string(),
        plane_point,
        plane_normal,
        contour,
        extent_mm: [xmin, ymin, xmax, ymax],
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
        // The default section cut at Z midplane should intersect 4 vertical edges.
        assert_eq!(dwg.sections.len(), 1);
        assert_eq!(dwg.sections[0].label, "A-A");
    }

    #[test]
    fn section_cut_at_z_midplane_intersects_verticals() {
        let edges = box_edges();
        let section = generate_section_cut(&edges, [0.0, 0.0, 2.5], [0.0, 0.0, 1.0], "A-A");
        assert!(section.is_some());
        let s = section.unwrap();
        // A box section at Z=2.5 intersects 4 vertical edges, producing 4 points.
        assert_eq!(s.contour.len(), 4);
        assert!(s.extent_mm.iter().all(|v| v.is_finite()));
    }

    #[test]
    fn section_cut_at_x_midplane() {
        let edges = box_edges();
        let section = generate_section_cut(&edges, [10.0, 0.0, 0.0], [1.0, 0.0, 0.0], "B-B");
        assert!(section.is_some());
        let s = section.unwrap();
        // A box section at X=10 intersects 4 edges along the X axis.
        assert_eq!(s.contour.len(), 4);
    }

    #[test]
    fn rejects_empty_and_non_finite() {
        assert!(project_view(&[], ViewKind::Front).is_err());
        let bad = vec![vec![[f64::NAN, 0.0, 0.0], [1.0, 1.0, 1.0]]];
        assert!(project_view(&bad, ViewKind::Front).is_err());
    }
}
