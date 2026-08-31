# ZylForge XR Skill

**Purpose:** Implement and maintain ZylForge immersive/XR features, including spatial computing and future XR interfaces.

## XR Philosophy

**Future Optional Integration:**
- XR is a future optional integration
- No current XR implementation
- Unreal Engine not required for current architecture
- XR may be added if architecture requires it

**Spatial Computing:**
- Spatial geometry visualization
- Immersive engineering workflows
- Spatial annotations
- Collaborative XR sessions

## XR Vision

**Spatial Interface:**
- Immersive 3D geometry viewer
- Spatial annotations
- Haptic input (Z-Pencil concept)
- Collaborative XR sessions

**Immersive Learning:**
- Spatial learning environments
- Immersive laboratories
- Instructor demonstrations
- Multi-user spatial sessions

## XR Technologies

**Options:**
- WebXR (browser-based)
- OpenXR (cross-platform)
- Platform-specific (Meta Quest, Apple Vision Pro, etc.)

**Current Status:** ABSENT (only aspirational mentions)
**Planned Status:** Future optional integration via API/SDK/MCP/Export

## XR Use Cases

**Education:**
- Immersive laboratories
- Spatial learning
- Collaborative classrooms
- Instructor demonstrations

**Engineering:**
- Spatial geometry inspection
- Collaborative design reviews
- Training simulations
- Remote assistance

## XR Integration Strategy

**Phase 6 (Horizon 6):** Immersive/XR development
**Architecture:** External integration via API/SDK/MCP/Export
**Not Current Dependency:** Unreal Engine not required for current architecture

**Possible Future Architecture:**
```
ZylForge MR
      |
      | API / SDK / MCP / Export
      |
      +------> Unreal Engine
      |
      +------> Blender
      |
      +------> Web/XR
      |
      +------> Other visualization engines
```

## XR UI/UX

**XR Dashboard:**
- XR overview and navigation
- Device management
- Session management
- Settings

**Spatial Workspace:**
- Immersive 3D geometry viewer
- Spatial annotations
- Collaboration tools
- Measurement tools

**Immersive Laboratory:**
- Spatial learning environment
- Guided exercises
- AI tutor integration
- Instructor monitoring

## XR Backend

**Current Status:** ABSENT (only aspirational mentions)
**Planned Status:** Future XR backend with:
- XR device management
- Spatial rendering engine
- Collaboration system
- Annotation system
- Session management

## Constraints

**No Unreal Implementation:**
- Do not add unreal_render.ts
- Do not add Unreal Engine dependencies
- Do not add Movie Render Queue integration
- Do not add Movie Render Graph integration
- Do not create fake Unreal configuration assets

**Future Optional:**
- Unreal may be added if immersive/XR architecture requires it
- Unreal integration via API/SDK/MCP/Export
- Not current dependency

## Usage

This skill should be invoked for:
- XR UI/UX implementation (future)
- Spatial computing features (future)
- XR integration planning (future)
- Unreal Engine integration (future, if required)

## Dependencies

- zylforge-core (for evidence-driven development)
- zylforge-engineering (for engineering workspace integration)
- XR backend (future implementation)
- Unreal Engine (future optional)

## Examples

**Spatial Visualization:**
1. Load geometry for spatial viewing
2. Enable spatial annotations
3. Support collaborative sessions
4. Provide measurement tools
5. Enable remote assistance

**Immersive Learning:**
1. Create spatial learning environment
2. Set up guided exercises
3. Integrate AI tutor
4. Enable instructor monitoring
5. Support multi-user sessions
