use serde::{Deserialize, Serialize};
use zylforge_kernel::geometry::MeshData;
use zylforge_kernel::interop;

/// Supported export formats for mesh interoperability.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ExportFormat {
    Stl,
    Obj,
    Gltf,
    Dxf,
    Svg,
    ThreeMf,
}

/// Input for the interop_export IPC command.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InteropExportInput {
    pub format: ExportFormat,
    pub name: String,
    /// SVG-only: output width in pixels.
    #[serde(default = "default_svg_width")]
    pub svg_width: f64,
    /// SVG-only: output height in pixels.
    #[serde(default = "default_svg_height")]
    pub svg_height: f64,
}

fn default_svg_width() -> f64 {
    800.0
}

fn default_svg_height() -> f64 {
    600.0
}

/// Export the loaded shape's mesh to a file interchange format.
/// Returns the exported bytes (binary formats) or UTF-8 string (text formats)
/// as a base64-encoded string for IPC transport.
pub fn export_mesh(
    mesh: &MeshData,
    input: &InteropExportInput,
) -> Result<Vec<u8>, String> {
    match input.format {
        ExportFormat::Stl => interop::export_stl_binary(mesh, &input.name),
        ExportFormat::Obj => interop::export_obj(mesh, &input.name)
            .map(|s| s.into_bytes()),
        ExportFormat::Gltf => interop::export_glb(mesh, &input.name),
        ExportFormat::Dxf => interop::export_dxf(mesh, &input.name)
            .map(|s| s.into_bytes()),
        ExportFormat::Svg => interop::export_svg_projection(
            mesh,
            input.svg_width,
            input.svg_height,
            &input.name,
        )
        .map(|s| s.into_bytes()),
        ExportFormat::ThreeMf => interop::export_3mf(mesh, &input.name),
    }
    .map_err(|e| e.to_string())
}
