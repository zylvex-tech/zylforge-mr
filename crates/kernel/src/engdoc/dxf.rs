//! DXF export (DATA-007) — AutoCAD Drawing Exchange Format, R12 ASCII.
//!
//! R12 ASCII is the dialect every CAD/CAM/laser-CNC package imports; it is
//! an open, fully documented format (unlike DWG, which requires Open Design
//! Alliance membership — recorded honestly in the registry). ZylForge emits
//! ENTITIES-section LINE polylines from the engdoc orthographic views, so a
//! part modeled in 3D produces a 2D drawing file with zero artistic licence:
//! every DXF entity is a segment of a projected OCCT edge.
//!
//! Layers carry provenance: one layer per view (FRONT, TOP, RIGHT, ISO) plus
//! section-cut contours on their own layer, so downstream CAM can select
//! geometry by source view — the structure a laser/waterjet operator wants.

use crate::engdoc::drawing::{TechnicalDrawing, ViewKind};
use crate::KernelError;

fn view_layer(kind: &ViewKind) -> (&'static str, &'static str) {
    match kind {
        ViewKind::Front => ("FRONT", "7"),
        ViewKind::Top => ("TOP", "5"),
        ViewKind::Right => ("RIGHT", "3"),
        ViewKind::Isometric => ("ISO", "4"),
    }
}

/// One group-code/value pair of the DXF tag stream.
fn tag(out: &mut String, code: u8, value: &str) {
    out.push_str(&code.to_string());
    out.push('\n');
    out.push_str(value);
    out.push('\n');
}

/// Serialize a technical drawing to DXF R12 ASCII (ENTITIES + EOF).
/// A drawing with zero polylines AND zero section contours is refused —
/// an empty DXF is not an export.
pub fn drawing_to_dxf(drawing: &TechnicalDrawing) -> Result<String, KernelError> {
    let views_empty = drawing.views.iter().all(|v| v.polylines.is_empty());
    let sections_empty = drawing.sections.iter().all(|s| s.contour.is_empty());
    if views_empty && sections_empty {
        return Err(KernelError::Planning(
            "DXF_EMPTY_DRAWING: the drawing has no projected edges to export".into(),
        ));
    }

    let mut out = String::with_capacity(4096);
    tag(&mut out, 0, "SECTION");
    tag(&mut out, 2, "ENTITIES");

    for view in &drawing.views {
        if view.polylines.is_empty() {
            continue;
        }
        let (layer, color) = view_layer(&view.kind);
        for polyline in &view.polylines {
            for pair in polyline.windows(2) {
                tag(&mut out, 0, "LINE");
                tag(&mut out, 8, layer);
                tag(&mut out, 62, color);
                tag(&mut out, 10, &format!("{:.4}", pair[0][0]));
                tag(&mut out, 20, &format!("{:.4}", pair[0][1]));
                tag(&mut out, 30, "0.0");
                tag(&mut out, 11, &format!("{:.4}", pair[1][0]));
                tag(&mut out, 21, &format!("{:.4}", pair[1][1]));
                tag(&mut out, 31, "0.0");
            }
        }
    }

    // Section-cut contours on their own layer — the machinist's section A-A.
    for section in &drawing.sections {
        for pair in section.contour.windows(2) {
            tag(&mut out, 0, "LINE");
            tag(&mut out, 8, "SECTIONS");
            tag(&mut out, 62, "1");
            tag(&mut out, 10, &format!("{:.4}", pair[0][0]));
            tag(&mut out, 20, &format!("{:.4}", pair[0][1]));
            tag(&mut out, 30, "0.0");
            tag(&mut out, 11, &format!("{:.4}", pair[1][0]));
            tag(&mut out, 21, &format!("{:.4}", pair[1][1]));
            tag(&mut out, 31, "0.0");
        }
    }

    // Title layer: the part name as TEXT so the drawing identifies itself.
    tag(&mut out, 0, "TEXT");
    tag(&mut out, 8, "ZYLFORGE");
    tag(&mut out, 62, "2");
    tag(&mut out, 10, "0.0");
    tag(&mut out, 20, "-8.0");
    tag(&mut out, 30, "0.0");
    tag(&mut out, 40, "5.0");
    tag(&mut out, 1, &drawing.title_block.part_name);

    tag(&mut out, 0, "ENDSEC");
    tag(&mut out, 0, "EOF");
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::engdoc::drawing::{Dimension, ProjectedView, SectionCut, TitleBlock};

    fn sample_drawing() -> TechnicalDrawing {
        TechnicalDrawing {
            title_block: TitleBlock {
                part_name: "Test Bracket".into(),
                material: "Aluminum".into(),
                units: "mm".into(),
                scale: "1:1".into(),
                standard: "ISO 128".into(),
                drawn_by: "ZylForge".into(),
                date: "2026-10-31".into(),
                revision: "A".into(),
            },
            views: vec![
                ProjectedView {
                    kind: ViewKind::Front,
                    polylines: vec![vec![
                        [0.0, 0.0],
                        [100.0, 0.0],
                        [100.0, 60.0],
                        [0.0, 60.0],
                        [0.0, 0.0],
                    ]],
                    extent_mm: [0.0, 0.0, 100.0, 60.0],
                },
                ProjectedView {
                    kind: ViewKind::Top,
                    polylines: vec![vec![
                        [0.0, 0.0],
                        [100.0, 0.0],
                        [100.0, 20.0],
                        [0.0, 20.0],
                        [0.0, 0.0],
                    ]],
                    extent_mm: [0.0, 0.0, 100.0, 20.0],
                },
            ],
            dimensions: vec![Dimension {
                label: "WIDTH".into(),
                value_mm: 100.0,
            }],
            sections: vec![SectionCut {
                label: "Section A-A".into(),
                plane_point: [50.0, 0.0, 0.0],
                plane_normal: [1.0, 0.0, 0.0],
                contour: vec![
                    [0.0, 0.0],
                    [20.0, 0.0],
                    [20.0, 60.0],
                    [0.0, 60.0],
                    [0.0, 0.0],
                ],
                extent_mm: [0.0, 0.0, 20.0, 60.0],
            }],
            bbox_mm: [0.0, 0.0, 0.0, 100.0, 60.0, 20.0],
        }
    }

    /// A DXF round trip through a strict tag-stream parser proves the section
    /// opens, every LINE carries the mandatory group codes, the layer names
    /// carry view provenance, and EOF terminates.
    #[test]
    fn dxf_has_valid_tag_stream_and_view_layers() {
        let dxf = drawing_to_dxf(&sample_drawing()).expect("dxf");

        assert!(
            dxf.starts_with("0\nSECTION\n2\nENTITIES\n"),
            "opens ENTITIES section"
        );
        assert!(
            dxf.ends_with("0\nENDSEC\n0\nEOF\n"),
            "terminates with ENDSEC+EOF"
        );

        let lines: Vec<&str> = dxf.lines().collect();
        assert_eq!(lines.len() % 2, 0, "tag stream must be even (code+value)");
        let pair_list: Vec<(&str, &str)> = lines.chunks(2).map(|c| (c[0], c[1])).collect();
        let mut iter = pair_list.iter().copied();
        let mut line_entities = 0usize;
        let mut layers_seen = std::collections::BTreeSet::new();
        let mut in_entities = false;
        while let Some((code, value)) = iter.next() {
            match (code, value) {
                ("0", "SECTION") => {
                    // The section NAME is the NEXT pair: ("2", "ENTITIES").
                    let (_, name) = iter.next().expect("section name pair");
                    assert_eq!(name, "ENTITIES");
                    in_entities = true;
                }
                ("0", "ENDSEC") => in_entities = false,
                ("0", "LINE") if in_entities => {
                    line_entities += 1;
                    let mut got = std::collections::HashMap::new();
                    for _ in 0..7 {
                        let (c, v) = iter.next().expect("line tags");
                        got.insert(c, v);
                    }
                    for required in ["8", "10", "20", "11", "21"] {
                        assert!(
                            got.contains_key(required),
                            "LINE missing group code {required}"
                        );
                    }
                    layers_seen.insert(got["8"].to_string());
                }
                _ => {}
            }
        }
        assert!(
            line_entities >= 12,
            "both views + section decompose to LINEs: {line_entities}"
        );
        assert!(layers_seen.contains("FRONT"), "FRONT layer present");
        assert!(layers_seen.contains("TOP"), "TOP layer present");
        assert!(
            layers_seen.contains("SECTIONS"),
            "section-cut layer present"
        );
    }

    #[test]
    fn dxf_refuses_an_empty_drawing() {
        let mut empty = sample_drawing();
        for view in &mut empty.views {
            view.polylines.clear();
        }
        for section in &mut empty.sections {
            section.contour.clear();
        }
        let err = drawing_to_dxf(&empty).expect_err("empty drawing refused");
        assert!(err.to_string().contains("DXF_EMPTY_DRAWING"), "got: {err}");
    }

    #[test]
    fn dxf_coordinates_round_trip_exactly_to_four_decimals() {
        let dxf = drawing_to_dxf(&sample_drawing()).expect("dxf");
        assert!(dxf.contains("100.0000"), "the 100mm edge appears at 4dp");
        assert!(dxf.contains("60.0000"), "the 60mm edge appears at 4dp");
    }

    #[test]
    fn dxf_carries_the_part_name_as_text() {
        let dxf = drawing_to_dxf(&sample_drawing()).expect("dxf");
        assert!(
            dxf.contains("Test Bracket"),
            "the part name is on the ZYLFORGE layer"
        );
    }
}
