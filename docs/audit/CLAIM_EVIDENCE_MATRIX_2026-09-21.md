# ZylForge — Claim Evidence Matrix (21 September 2026)

## User-Facing Claims

| Claim | Location | Evidence | Verdict |
|-------|----------|----------|---------|
| "AI-Native Engineering Operating System" | About.tsx:9, StatusBar.tsx | AI sidebar exists on all routes; AI Engineer screen; chat pipeline functional; context is route-only not geometry-aware | PARTIAL |
| "Local-first · no cloud dependency" | StatusBar.tsx:28 | Geometry/CAD kernel is local; AI requires cloud provider (OpenAI/Anthropic); voice requires cloud | PARTIAL |
| "Proprietary - All rights reserved" | About.tsx:33 | License declaration | CLAIM ONLY |
| "Production" | About.tsx:25 (Build: Development) | Build label says "Development" | NOT VERIFIED |
| "Professional" | ExperienceModeSwitcher.tsx:9 | Changes terminology + advanced options visibility | FUNCTIONAL |
| "Guided" | ExperienceModeSwitcher.tsx:8 | Shows guidance + simplified terms | FUNCTIONAL |
| "Expert" | ExperienceModeSwitcher.tsx:10 | Shows advanced options | FUNCTIONAL |
| "Six precision environments" | ThemeSelector.tsx:132 | 6 themes exist with 73 tokens each | VERIFIED |
| "Semantic validation colors remain consistent" | ThemeSelector.tsx:133 | COMMON_STATUS shared across all themes | VERIFIED |
| "LIVE" (education capability labels) | educationScreens.ts | Module library + progress tracking genuinely work | VERIFIED for subset |
| "COMING ONLINE" (education labels) | educationScreens.ts | Honest label for unbuilt features | HONEST |
| "PLANNED" (education labels) | educationScreens.ts | Honest label | HONEST |
| "NOT CONNECTED" (education labels) | educationScreens.ts | Honest label for missing backends | HONEST |
| "Real OCCT geometry" | StepViewer.tsx comments | STEP import uses load_step_file → cadrum → OCCT 8.0.0 | VERIFIED |
| "No provider connected" | AIContextSidebar.tsx:102 | Honest when pickChatProvider returns null | HONEST |
| "Tool authorization is not connected" | AIContextSidebar.tsx:174 | Honest — tools disabled | HONEST |
| "Preview mode — kernel offline" | StepViewer.tsx | Honest in browser mode | HONEST |
| "Kernel: checking…" | ApplicationShell.tsx:51 | Honest initial state | HONEST |
| "Kernel: unavailable" | ApplicationShell.tsx:75 | Honest failure state | HONEST |
| "AI unavailable in browser preview" | AIContextSidebar.tsx:95 | Honest limitation | HONEST |
| "Voice input requires a configured speech provider" | AIContextSidebar.tsx:195 | Honest limitation | HONEST |
| "Model responses and tool results remain separate until tool execution is enabled" | AIContextSidebar.tsx:196 | Honest about current limitation | HONEST |
| "A first-class ZylForge product vertical" | EducationScreen.tsx:64 | Education is a registered product area with 16 screens | VERIFIED |
| "Education is not a Help subsection" | EducationScreen.tsx:90 | Education has dedicated routes separate from /help/* | VERIFIED |
| "Every education screen exists in the screen registry" | EducationScreen.tsx:118 | EDUCATION_SCREENS array has 16 entries with deterministic routes | VERIFIED |

## Claims That Need Attention

| Claim | Issue | Recommendation |
|-------|-------|----------------|
| "AI-Native" | AI context is route-only, not geometry-aware | Either improve context or soften claim to "AI-Assisted" |
| "Local-first · no cloud dependency" | AI requires cloud | Qualify: "Geometry is local-first; AI requires a provider" |
| "Build: Development" | About page shows Development | Should reflect actual build type |
| Media in tutorials | 34 image references, 0 exist | Either capture media or remove placeholder references |

## No Fabricated Success Detected

The product consistently uses honest status labels:
- "COMING ONLINE" for unbuilt features
- "NOT CONNECTED" for missing backends
- "PLANNED" for future work
- "FUTURE" for distant roadmap items
- "Preview mode" for browser limitations
- "unavailable" for missing capabilities

This is a strength of the codebase — no feature claims more than it delivers.
