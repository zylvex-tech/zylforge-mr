# ZYLFORGE TOOL CAPABILITY MATRIX

**Date:** 2026-08-16
**Environment:** Cascade / VS Code
**Repository:** C:\Projects\zylforge-mr

---

## Available Tools (Verified)

| Tool | Source | Status | Notes |
|------|--------|--------|-------|
| Filesystem (read/write/list/search) | Cascade | **AVAILABLE** | Full filesystem access verified |
| Terminal (PowerShell/CMD) | Cascade | **AVAILABLE** | PowerShell commands executed successfully |
| Git | Cascade | **AVAILABLE** | Git operations working after safe.directory fix |
| Web search / URL retrieval | Cascade | **AVAILABLE** | Not tested in this session but available |
| Node.js / npm | System | **AVAILABLE** | Used in apps/desktop (package.json present) |
| Python | System | **UNKNOWN** | Not tested |
| Rust / Cargo | System | **AVAILABLE** | Cargo workspace verified (20 tests passing) |
| Browser automation | Cascade | **UNKNOWN** | Playwright not verified |

---

## MCP Servers

| MCP Server | Source | Status | Notes |
|------------|--------|--------|-------|
| TestSprite | testsprite_tests/tmp/mcp.log | **AVAILABLE BUT NOT CONNECTED** | Prior bootstrap logged, tools not exposed this session |
| Filesystem | Cascade | **AVAILABLE** | Built-in |
| Git | Cascade | **AVAILABLE** | Built-in |
| Figma | Official | **NOT CONFIGURED** | No MCP configuration found |
| Stitch | Official | **NOT CONFIGURED** | No MCP configuration found (skills present in .opencode/skills/) |
| GitHub | Cascade | **UNKNOWN** | Not verified |

---

## Design Tools

| Tool | Source | Status | Notes |
|------|--------|--------|-------|
| Stitch (skills) | .opencode/skills/ | **AVAILABLE (SKILLS ONLY)** | 15 Stitch-related skills present, no MCP connection |
| Figma | Official | **NOT CONFIGURED** | No MCP server configured |
| Penpot | Community | **NOT INSTALLED** | Not present |

---

## Development Tools

| Tool | Source | Status | Notes |
|------|--------|--------|-------|
| GitHub | Cascade | **UNKNOWN** | Git operations available, GitHub API not verified |
| Playwright | System | **UNKNOWN** | Not present in package.json |
| TypeScript | System | **AVAILABLE** | Used in apps/desktop (tsconfig.json present) |
| Vite | System | **AVAILABLE** | Used in apps/desktop (vite.config.ts present) |
| Tauri | System | **AVAILABLE** | Desktop app framework (apps/desktop/src-tauri/) |

---

## 3D / Engineering Tools

| Tool | Source | Status | Notes |
|------|--------|--------|-------|
| Unreal Engine | Epic | **NOT PRESENT** | No Unreal integration found in repository |
| Blender | System | **UNKNOWN** | Not tested |
| FreeCAD | System | **UNKNOWN** | Not tested |
| OCCT (OpenCascade) | vendor/occt-8.0.0/ | **AVAILABLE** | Vendored OCCT 8.0.0 libs (758 MB) |

---

## Critical Findings

1. **No Unreal Engine integration exists** - The repository contains no Unreal-related code, no `unreal_render.ts`, and no Unreal Engine project files.

2. **Repository is Rust-based** - This is a Rust workspace with Tauri desktop app, not a TypeScript/Node.js backend project.

3. **Stitch skills present but not MCP-connected** - `.opencode/skills/` contains 15 Stitch-related skills, but no MCP server connection is configured.

4. **No Figma MCP** - Official Figma MCP server is not configured.

5. **Real geometry kernel implemented** - Phase 1 is complete with real OCCT 8.0.0 geometry engine (20/20 tests passing).

---

## Architecture Mismatch with Master Prompt

The master prompt assumes:
- TypeScript/Node.js backend with `unreal_render.ts`
- Unreal Engine 5.8 integration
- Existing Unreal render pipeline to implement

**Actual repository:**
- Rust workspace with OCCT 8.0.0 geometry kernel
- Tauri desktop app (Rust backend, TypeScript frontend)
- CAD/engineering focus (STEP parsing, geometry validation)
- No Unreal Engine integration

**STOP CONDITION TRIGGERED:** Repository identity is ambiguous relative to the master prompt's assumptions.
