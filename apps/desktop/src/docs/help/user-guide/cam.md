# CAM Toolpath Generation

ZylForge includes a built-in 2.5D CAM system for generating toolpaths and
G-code from loaded geometry.

## What CAM Can Do

- **3 toolpath strategies** — contour, pocket, and drill
- **G-code generation** — LinuxCNC/GRBL compatible output
- **Feeds & speeds calculator** — lookup table for 6 material/tool combinations
- **RPM and feed rate computation** — standard machining formulas
- **Material removal rate** — computed from cut parameters

## Toolpath Strategies

### Contour

Traces the outline of the boundary at each depth level with step-down passes.
Used for profiling the outside of a part.

### Pocket

Zigzag fill within a boundary with tool-radius inset and step-over.
Used for clearing material from an enclosed area.

### Drill

Peck drilling with configurable peck depth and dwell time.
Used for creating holes at specific positions.

## Feeds & Speeds

The calculator uses a lookup table for common material/tool combinations:

| Material | Tool | SFM | Feed/Tooth (mm) |
|---|---|---|---|
| Steel | HSS | 80 | 0.05 |
| Steel | Carbide | 200 | 0.08 |
| Aluminum | HSS | 300 | 0.10 |
| Aluminum | Carbide | 800 | 0.15 |
| Titanium | HSS | 60 | 0.04 |
| Titanium | Carbide | 150 | 0.06 |

### Formulas

- **RPM** = (SFM × 12) / (π × D_inches)
- **Feed Rate** = RPM × feed_per_tooth × flutes
- **MRR** = DOC × WOC × Feed Rate

## G-Code Output

The generated G-code follows LinuxCNC/GRBL conventions:

- G21 (metric), G90 (absolute), G17 (XY plane)
- G40/G80 (cancel canned cycles)
- Tool change (T{N} M6)
- Spindle control (S{RPM} M3/M5)
- G0 rapids, G1 linear moves with feed rates
- M30 program end

## How to Use

1. Load geometry in the workbench
2. Navigate to **Engineering → Manufacturing**
3. Select material family and tool material
4. Set tool diameter and flute count
5. Choose strategy (contour/pocket/drill)
6. Set target depth and step-down
7. Click **Lookup Feeds & Speeds** then **Generate Toolpath**
8. Review the G-code preview

## Current Limitations

- **2.5D only** — no 3-axis or 5-axis toolpaths
- **No post-processors** — generic G-code only (no Haas, Fanuc, Siemens dialects)
- **No tool library** — tool parameters entered manually
- **No simulation** — no material removal simulation
- **No collision detection** — no gouge or collision checking

## API

```
cam_feeds_speeds_lookup(material_family, tool_material) → cut params
cam_generate_toolpath(setup) → results (toolpath + G-code)
```
