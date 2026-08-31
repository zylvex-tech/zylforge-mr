# Official integration mechanisms and current MCP research

Audit date: 2026-08-23  
Scope: primary-source research only; no ZylForge production code was modified.  
Research route: `agent-reach doctor --json` reported the Jina web-reader backend operational at the start of the run. Official pages were then requested directly. The backend later became unreachable, so every result below carries an evidence status.

## Evidence legend

- **VERIFIED** — the cited first-party page was retrieved and its relevant statement was present in the response.
- **PARTIALLY VERIFIED** — a first-party index or overview was retrieved, but a subordinate page or version-specific detail was not.
- **OFFICIAL SOURCE IDENTIFIED; CONTENT UNVERIFIED** — the URL is first-party, but the page could not be read during this run.
- **BLOCKED** — the official site returned a WAF/403/challenge or the network path failed.
- **AUDIT INFERENCE** — a proposed ZylForge connector shape, not a vendor claim and not evidence that an integration exists.

Important limitation: “No official MCP server verified” means only that this audit did not verify a vendor-published MCP server. It is not proof that none exists anywhere. No third-party MCP package should be trusted merely because it has a matching product name.

## Current Model Context Protocol baseline

### What the current official specification says

The official `latest` page resolved on 2026-08-23 to schema version **2026-07-28**. This matters because the current protocol is not accurately represented by older tutorials centered on the 2024/2025 initialization model. [M1]

| Area | Current evidence-backed position | Status |
| --- | --- | --- |
| Participants | MCP uses JSON-RPC 2.0 between a **host**, per-server **client** connectors inside that host, and **servers** that supply context/capabilities. The architecture guide says a host normally instantiates one client per server connection. [M1][M2] | VERIFIED |
| Core server primitives | Servers can expose **resources** (context/data), **prompts** (templated messages/workflows), and **tools** (model-invokable functions). [M1] | VERIFIED |
| Client feature | The current overview lists **elicitation**. The current architecture guide says sampling is deprecated as of protocol `2026-07-28`; do not design a new platform around server-initiated sampling without checking the deprecated/extension rules. [M1][M2] | VERIFIED |
| Discovery/versioning | The current architecture guide describes mandatory `server/discover`, supported-version/capability/identity discovery, and per-request metadata. The current overview describes stateless, self-contained requests and per-request capability negotiation. [M1][M2] | VERIFIED |
| Layers | MCP separates a JSON-RPC data layer from a transport layer. [M2] | VERIFIED |
| Local transport | **stdio** is the documented local-process transport. A local server generally serves one client and must keep stdout restricted to MCP messages. [M2][M3] | VERIFIED for architecture; stdout rules retrieved from 2025-11-25 transport page and must be rechecked against 2026-07-28 |
| Remote transport | **Streamable HTTP** is the documented remote/multi-client transport: HTTP POST, optional GET/SSE streaming, standard HTTP authentication; the architecture guide recommends OAuth for obtaining tokens. [M2] | VERIFIED |
| Authorization | The current architecture page confirms HTTP authentication and recommends OAuth. The exact 2026-07-28 authorization page could not be retrieved after the web route failed. The retrievable 2025-11-25 page used OAuth 2.1, RFC 9728 protected-resource metadata, authorization-server discovery, and client-registration choices; treat those details as historical corroboration, not proof of the current normative text. [M4] | PARTIALLY VERIFIED / CURRENT DETAIL UNVERIFIED |
| Lifecycle | Current discovery is `server/discover`, with version/capability information on requests. Session/reconnect rules remain transport-specific. Exact 2026-07-28 lifecycle/session language was not retrievable in this run. [M2] | PARTIALLY VERIFIED |
| Extensions | The current overview names opt-in negotiated extensions including asynchronous **Tasks**, **Skills over MCP**, and **MCP Apps**. [M1] | VERIFIED |
| Consent and safety | Current overview: users must understand and consent to data access and tool invocation; hosts must protect user data; tool descriptions/annotations are untrusted unless the server is trusted. [M1] | VERIFIED |
| HTTP hardening | The retrieved 2025-11-25 transport text required Origin validation, recommended localhost-only binding for local HTTP servers, and recommended authentication. Re-verify these clauses against the current 2026-07-28 transport page before implementation. [M3] | HISTORICAL NORMATIVE FLOOR; CURRENT WORDING UNVERIFIED |

### MCP implications for ZylForge

These are architectural conclusions, not claims about the existing code:

1. A durable MCP platform needs a host-level connection manager, one logical client per server, protocol-version discovery, capability snapshots, reconnect/health state, and transport-specific credential handling.
2. Tool discovery is not enough. ZylForge needs a permission policy, user-visible approval UX, provenance, schema/version pinning, invocation logs, cancellation/progress, output-size controls, and a quarantine path for untrusted servers.
3. Local stdio servers and remote Streamable HTTP servers have different trust boundaries. Remote OAuth tokens must not be exposed to renderers or arbitrary tools; local executables require explicit executable/path approval and sandboxing.
4. A connector to a vendor API is not automatically an MCP server. The safe pattern is usually **vendor-supported API/plugin/automation interface → narrow ZylForge adapter → policy-enforced MCP tools/resources**.
5. Neither file import nor a UI card proves integration. The end-to-end proof remains: user authorization → connector health → schema discovery → action → vendor-side result → persisted/auditable evidence.

## Fifteen-target official integration matrix

### 1. Autodesk Fusion

- **Official mechanisms:** Autodesk Platform Services (APS) Automation API explicitly lists Fusion among supported CAD engines for cloud jobs. Autodesk also publishes a Fusion desktop API/help set for scripts and add-ins, but that page became unreachable during this run, so current language/runtime details are not asserted. [A1][A2]
- **Cloud/API/auth:** APS is the legitimate cloud route; its OAuth and Data Management documentation are the correct sources for application/user authorization and cloud files. Those subordinate pages were not retrievable in this run. [A3][A4]
- **File exchange:** Fusion-supported STEP/IGES and other translator details are version- and entitlement-sensitive; exact current lists are **UNVERIFIED** here.
- **Licensing/platform constraints:** Desktop API use requires Fusion and must follow Fusion/Autodesk terms. Automation API has APS service terms/quotas/costs. Exact entitlements and desktop OS matrix are **UNVERIFIED**.
- **MCP potential — AUDIT INFERENCE:** (a) a signed/local Fusion add-in plus a narrow loopback or stdio sidecar for interactive desktop actions; or (b) an APS connector for asynchronous cloud jobs. Do not pretend a STEP upload is live Fusion control. No Autodesk-published Fusion MCP server was verified.
- **Evidence confidence:** PARTIAL.

### 2. Autodesk Inventor

- **Official mechanisms:** APS Automation API supports Inventor add-ins and iLogic over IAM/IPT/IDW/DWG, and exposes the full Inventor API in **server-only** mode. The retrieved page documents parameter/feature modification, assembly configuration, drawing updates, iLogic/custom code, and Inventor-supported output formats. [A1]
- **Desktop/plugin:** Autodesk’s Inventor help index exposes Programming Interface, iLogic, and iLogic API sections, but the attempted deep link returned “Page Not Found”; current desktop API detail is therefore only partially verified. [A5]
- **Auth:** Local desktop add-ins use the logged-in/local application boundary; APS jobs require APS authorization and storage/work-item controls. Exact current OAuth rules were not retrieved.
- **Licensing/platform:** Desktop and Automation entitlements must be validated separately. Inventor platform/system-requirement details are **UNVERIFIED in this run**.
- **File exchange:** Native IAM/IPT/IDW/DWG is verified for Automation; translator formats require version-specific verification.
- **MCP potential — AUDIT INFERENCE:** Windows add-in/COM-.NET bridge for interactive use; APS work-item adapter for durable server workflows. Every tool must identify document/version and reject arbitrary renderer-supplied paths. No official Inventor MCP server was verified.
- **Evidence confidence:** HIGH for APS Automation, PARTIAL for desktop.

### 3. AutoCAD

- **Official mechanisms:** The official 2025 developer index exposes AutoLISP/DCL, ActiveX/VBA, Managed .NET, ObjectARX C++, JavaScript, Core Console, DXF reference, plug-in bundles, and code signing. [A6]
- **Cloud automation:** APS Automation supports scripts over DWG for creation, query, purge, plotting/export, and related batch work. Autodesk explicitly says AutoCAD vertical commands/APIs are not exposed, although vertical Object Enablers are supported. [A1]
- **Auth:** Desktop plug-ins are local and should be signed/deployed through Autodesk’s supported bundle mechanisms. APS requires its cloud authorization model; exact current OAuth detail is unverified.
- **Licensing/platform:** API availability differs by AutoCAD edition and OS; ActiveX/ObjectARX/.NET assumptions must be checked against each API’s compatibility page. Do not promise cross-platform parity.
- **File exchange:** DWG and DXF are directly documented; DWF/PDF plotting is verified in APS Automation. [A1][A6]
- **MCP potential — AUDIT INFERENCE:** signed plug-in or Core Console worker for local/enterprise jobs; APS Automation for scalable batch jobs. An MCP adapter must expose command allowlists rather than arbitrary AutoLISP/command execution. No Autodesk AutoCAD MCP server was verified.
- **Evidence confidence:** HIGH.

### 4. Adobe Illustrator

- **Official mechanisms:** Adobe’s Illustrator developer page documents HTML/CSS/JavaScript panels, C++ plug-ins built for Windows or macOS, and scripts in JavaScript, AppleScript, or VBScript. It also documents web-service connectivity, custom tools/menu functions, automation, callbacks, and events. [D1]
- **Scripting/object model:** The Illustrator scripting guide exposes the application object model, path/shape/text APIs, transformations, printing, and separate AppleScript/JavaScript/VBScript guidance. [D2]
- **Auth:** Local scripts/plugins do not imply Adobe cloud authorization. Any Creative Cloud or third-party web API access needs its own developer-console credentials/OAuth and least-privilege storage.
- **Licensing/platform:** Illustrator installation/licensing is required; AppleScript is macOS-specific and VBScript is Windows-specific. Plug-in SDK/version compatibility must be pinned.
- **File exchange:** AI/PDF/SVG/EPS and other formats are plausible bridge formats, but the exact current import/export support matrix was not retrieved; mark it **UNVERIFIED**.
- **MCP potential — AUDIT INFERENCE:** in-process panel/C++ plug-in issuing narrow commands to a local sidecar, with document/selection scoping and explicit user confirmation for mutations. No Adobe Illustrator MCP server was verified.
- **Evidence confidence:** HIGH for extension mechanisms.

### 5. Adobe Premiere Pro

- **Official mechanisms:** Adobe’s official page documents UXP plugins for Premiere v25.6+, the low-level C++ SDK, and classic CEP panels using HTML/CSS/JavaScript. It notes that SDK download may require an Adobe account and suggests a Personal account if access is restricted. [D3]
- **Scripting lifecycle:** The scripting compendium reports that third-party extensibility moved to UXP in November 2025 and that ExtendScript integrations are planned to remain supported through September 2026. The page is Adobe-copyrighted but community-maintained, so treat this exact sunset date as **MEDIUM-confidence** and confirm before committing a connector roadmap. [D4]
- **Auth:** Local plugin execution and cloud-service access are separate trust domains. Adobe/third-party services require their own credentials.
- **Licensing/platform:** Premiere and SDK terms/version compatibility apply; C++ SDK access can be gated. CEP/ExtendScript is a migration liability.
- **File exchange:** Project/media/codec support is version- and SDK-specific; exact formats are **UNVERIFIED** here.
- **MCP potential — AUDIT INFERENCE:** prefer UXP for UI/workflow integration, C++ only for low-level media/codec needs, and treat CEP/ExtendScript as a transitional connector. Use a job model for renders/exports. No Adobe Premiere MCP server was verified.
- **Evidence confidence:** HIGH for UXP/C++/CEP; MEDIUM for ExtendScript sunset.

### 6. Blender

- **Official mechanisms:** Blender publishes a comprehensive `bpy` Python API and official command-line documentation. Python add-ons and headless/background scripts are the legitimate automation route; native C/C++ changes generally imply building/extending Blender itself rather than a stable third-party ABI. [B1][B2]
- **Auth:** Local Blender automation has no inherent OAuth. External asset/services and remote bridges need separate credentials and network policy.
- **Licensing/platform:** Blender is cross-platform and GPL-licensed; extensions must be assessed for GPL compatibility and distribution obligations. The official license page was identified but not retrieved in this run. [B3]
- **File exchange:** Blender’s official import/export manual is the source of truth; formats depend on bundled/enabled add-ons. Exact current list was not captured. [B4]
- **MCP potential — AUDIT INFERENCE:** strong fit for a local Python add-on plus stdio/localhost sidecar, or deterministic `--background --python` jobs. Restrict arbitrary Python execution, file paths, and network access. No Blender Foundation MCP server was verified.
- **Evidence confidence:** HIGH for Python API; PARTIAL for licensing/formats.

### 7. Unreal Engine

- **Official mechanisms:** Epic’s current site exposed the Unreal Python 5.8 API and labels it **Experimental**. Unreal also has the official C++ module/plugin system and Blueprint scripting; the attempted generic plug-in page returned a documentation index rather than the detailed page. [E1][E2]
- **Remote/IPC:** Epic documents Remote Control HTTP/WebSocket interfaces, but those pages were not retrieved in this run. Treat exact endpoints, enablement, and shipping security as **UNVERIFIED**. [E3]
- **Auth:** Local editor plugins normally rely on project/editor access. Any remote-control listener needs explicit binding/authentication; do not expose an unauthenticated editor port.
- **Licensing/platform:** Unreal Engine EULA/royalty/seat terms and platform SDK restrictions must be reviewed for the intended product/distribution. Python being experimental is a stability constraint.
- **File exchange:** Datasmith, FBX, USD/glTF and CAD import capabilities vary by engine/plugin/platform; exact support is unverified here.
- **MCP potential — AUDIT INFERENCE:** production connector should be a versioned C++ editor plugin or carefully scoped Remote Control adapter; Python is suitable for editor automation/prototyping but should not be the only durable contract while experimental. No Epic-published Unreal MCP server was verified.
- **Evidence confidence:** PARTIAL.

### 8. Unity

- **Official mechanisms:** Unity 6 provides C# `UnityEngine` and `UnityEditor` scripting APIs. The official editor-extension guide supports custom inspectors, property drawers, and Editor Windows and recommends UI Toolkit over IMGUI for modern/scalable editor extensions. [U1][U2]
- **Automation:** Unity’s official batch-mode/command-line documentation is the legitimate headless route, but it was not retrieved in this run. [U3]
- **Auth:** Local editor packages require no OAuth by themselves; Unity Services or external systems require their respective project/service credentials.
- **Licensing/platform:** Unity editor/runtime and seat/plan terms apply. Extension compatibility should be pinned to Unity editor/LTS versions and package APIs.
- **File exchange:** Asset importers and packages determine formats; exact CAD/FBX/glTF/USD support must be verified per package and license.
- **MCP potential — AUDIT INFERENCE:** signed/versioned Unity editor package in C#, connected to a localhost/stdio policy broker; batch-mode worker for deterministic imports/builds. Avoid arbitrary C# compilation or unrestricted `MenuItem` execution. No Unity-published MCP server was verified.
- **Evidence confidence:** HIGH for scripting/editor extension, PARTIAL for batch/formats.

### 9. FreeCAD

- **Official mechanisms:** FreeCAD’s official documentation identifies workbenches as its modular user/tool organization. The Python scripting page was blocked by the site’s Anubis proof-of-work challenge during this run, and current Python/C++ API details could not be captured. [F1][F2]
- **Auth:** Local open-source desktop automation has no inherent OAuth. Any external service/remote daemon needs a separate authentication boundary.
- **Licensing/platform:** FreeCAD is cross-platform open-source software; exact component/license obligations, including bundled geometry libraries, must be checked against the official license/source distribution. [F3]
- **File exchange:** STEP/IGES/BREP and other CAD translators are commonly associated with FreeCAD, but the official format page was not retrievable here; exact claims are **UNVERIFIED**. [F4]
- **MCP potential — AUDIT INFERENCE:** Python workbench/add-on or headless FreeCAD process behind a constrained job adapter. This is attractive for open automation, but arbitrary Python and unrestricted filesystem access are unacceptable defaults. No FreeCAD project MCP server was verified.
- **Evidence confidence:** LOW/PARTIAL due WAF block.

### 10. SOLIDWORKS

- **Official mechanisms:** Dassault Systèmes/SOLIDWORKS publishes an official SOLIDWORKS API Help/Programming Guide and API support page. Both became unreachable during this run. The expected mechanisms—desktop automation/object model, add-ins/macros, Document Manager, and PDM APIs—must therefore be treated as **OFFICIAL-SOURCE IDENTIFIED; CURRENT DETAILS UNVERIFIED**, not as verified capability. [S1][S2]
- **Auth:** Local desktop automation and 3DEXPERIENCE/cloud services are separate. Document Manager and cloud APIs can require vendor-issued credentials/keys; exact current requirements were not verified.
- **Licensing/platform:** SOLIDWORKS desktop/API compatibility is product-version, entitlement, and predominantly Windows dependent. Exact SDK redistribution/runtime rights require vendor confirmation.
- **File exchange:** Native SLDPRT/SLDASM/SLDDRW and translator formats should be confirmed against the installed version; do not equate STEP interchange with feature-tree integration.
- **MCP potential — AUDIT INFERENCE:** Windows add-in/COM service broker for live documents; Document Manager only for supported offline metadata/document operations; PDM connector for managed vault workflows. No SOLIDWORKS-published MCP server was verified.
- **Evidence confidence:** LOW due network block.

### 11. Rhino / Grasshopper

- **Official mechanisms:** McNeel publishes RhinoCommon, Grasshopper SDK guidance, and Rhino.Compute documentation. The official URLs were identified, but the web backend failed before their contents could be captured. Current language/runtime/version details are **UNVERIFIED** in this run. [R1][R2][R3]
- **Auth:** In-process Rhino/Grasshopper plugins are local. Rhino.Compute is a service boundary and must use its supported authentication/deployment controls; exact current key/header model was not retrieved.
- **Licensing/platform:** Rhino, Rhino.Compute, and compute scaling have separate license/deployment rules. RhinoCommon/Grasshopper compatibility differs by Rhino version and OS.
- **File exchange:** 3DM is the native exchange anchor; STEP/IGES and other translators must be checked per Rhino version.
- **MCP potential — AUDIT INFERENCE:** RhinoCommon plugin for interactive model state, Grasshopper components for explicit graph nodes, or Rhino.Compute for stateless geometry calls. Keep Grasshopper definition execution and file/network access permissioned. No McNeel-published MCP server was verified.
- **Evidence confidence:** LOW/PARTIAL due network block.

### 12. Siemens NX

- **Official mechanisms:** Siemens publishes NX Open/API material, but the official pages could not be retrieved after the web route failed. Supported bindings, journaling, deployment, and Teamcenter integration must be revalidated directly with the licensed NX documentation. [N1][N2]
- **Auth:** Local NX Open automation and Teamcenter/Xcelerator services have different identity boundaries. Enterprise connectors usually require site-specific Teamcenter credentials and governance.
- **Licensing/platform:** NX Open capabilities and runtime authoring licenses are entitlement-sensitive. Language and OS support vary by release; no current matrix was verified.
- **File exchange:** JT, Parasolid and STEP/IGES are likely architectural bridges, but exact import/export and semantic preservation are **UNVERIFIED** in this run.
- **MCP potential — AUDIT INFERENCE:** versioned NX Open add-in/journal broker for desktop, or an enterprise service integrated with Teamcenter. Do not expose generic journal execution. No Siemens-published NX MCP server was verified.
- **Evidence confidence:** LOW due network block and likely licensed documentation.

### 13. CATIA

- **Official mechanisms:** Dassault Systèmes publishes CAA/RADE and Automation developer documentation, but public pages were inaccessible/inconclusive in this run and much documentation is customer-login/role gated. [C1][C2]
- **Auth:** CATIA V5 local automation, 3DEXPERIENCE platform services, and ENOVIA data access are distinct. Platform connectors require tenant/role-aware authentication rather than desktop-session assumptions.
- **Licensing/platform:** CAA authoring/runtime roles, CATIA release compatibility, and deployment rights are commercial/licensed constraints. Exact current APIs/platforms are **UNVERIFIED**.
- **File exchange:** CATPart/CATProduct/3DXML plus STEP/IGES can bridge data, but do not preserve all features/PLM semantics.
- **MCP potential — AUDIT INFERENCE:** CAA/Automation adapter for controlled desktop operations, or role-authorized 3DEXPERIENCE service connector. A connector must model tenant, collaborative space, maturity state, and object revision. No Dassault-published CATIA MCP server was verified.
- **Evidence confidence:** LOW due gated docs.

### 14. Abaqus

- **Official mechanisms:** The official Abaqus documentation URLs for scripting and the kernel interface returned HTTP 403 in this run. The Abaqus Scripting Interface/Python automation, plug-in model, command-line/no-GUI jobs, and solver user-subroutine interfaces require confirmation from licensed local documentation before implementation. [Q1][Q2]
- **Auth:** Traditional local/HPC execution uses installation/license-manager and scheduler boundaries; 3DEXPERIENCE-hosted workflows use separate platform identity.
- **Licensing/platform:** Abaqus/CAE, Viewer, solver tokens, user subroutines, and HPC execution have separate entitlements. Windows/Linux compiler support is release-specific.
- **File exchange:** INP/ODB are native workflow artifacts; geometry translator support is release/licence dependent and not verified here.
- **MCP potential — AUDIT INFERENCE:** safest route is an asynchronous job adapter around approved Abaqus Python/no-GUI entry points and the site scheduler, with immutable input manifests and bounded result extraction. Never expose arbitrary solver commands or user-subroutine compilation as a generic tool. No SIMULIA/Abaqus MCP server was verified.
- **Evidence confidence:** LOW due 403.

### 15. MATLAB

- **Official mechanisms:** MathWorks publishes MATLAB Engine APIs, including official pages for Python and JavaScript, plus native/C/C++ integration and the `matlab` command-line entry point. The pages were reached, but the web-reader response was dominated by site chrome before the relevant body, so exact current version/platform details remain only partially verified. [T1][T2][T3][T4]
- **Additional service route:** MATLAB Production Server/compiled application interfaces may be preferable for server deployment, but no current service page was retrieved in this run. [T5]
- **Auth:** Local Engine APIs generally inherit local process/user and MATLAB license context. Production/server products require their own deployment authentication and license model.
- **Licensing/platform:** Engine use normally depends on a compatible MATLAB installation; redistribution requires compiler/runtime products and terms. Exact release compatibility is **UNVERIFIED**.
- **File exchange:** MAT-files, tables/text/HDF5 and domain formats are data bridges; Simulink/project semantics require product-specific APIs.
- **MCP potential — AUDIT INFERENCE:** Python/JavaScript/C++ Engine sidecar for local sessions, or a production service connector for controlled remote functions. Publish named functions with typed schemas; do not expose arbitrary `eval` as an MCP tool. No MathWorks-published MATLAB MCP server was verified.
- **Evidence confidence:** PARTIAL.

## Cross-target conclusions

1. **Best-supported near-term adapter families:** AutoCAD/Inventor APS Automation; Illustrator/Premiere official plugin surfaces; Blender Python; Unity C# editor package. These have clear first-party extension or automation mechanisms in retrieved sources.
2. **Enterprise/gated integrations:** SOLIDWORKS, NX, CATIA, and Abaqus require licensed documentation, entitlements, customer environments, and vendor-specific validation. Planning them as generic REST connectors would be fiction.
3. **CAD file exchange is not application integration:** STEP/IGES/JT/3DM/DWG transfer can move geometry/data, but it does not prove command execution, feature-history preservation, permissions, revision control, or round-trip fidelity.
4. **A scalable connector contract needs common metadata:** vendor/product/version, connector version, platform, required entitlement, auth type, supported object/file types, read/write effects, idempotency, long-running-job support, cancellation, health test, permission scopes, and evidence of the vendor-side result.
5. **MCP potential is generally adapter-based:** none of the 15 vendors was verified as exposing a first-party MCP server. The credible design is to wrap supported vendor APIs with narrow, versioned, permissioned MCP surfaces—not to automate GUIs with keystrokes as the primary architecture.

## Official source register

### MCP

- [M1] Model Context Protocol, current specification (`latest`, resolved during retrieval to 2026-07-28): https://modelcontextprotocol.io/specification/latest — VERIFIED.
- [M2] MCP architecture overview: https://modelcontextprotocol.io/docs/learn/architecture — VERIFIED.
- [M3] MCP 2025-11-25 transports (historical normative reference only): https://modelcontextprotocol.io/specification/2025-11-25/basic/transports — VERIFIED; do not substitute for current 2026-07-28 text.
- [M4] MCP 2025-11-25 authorization (historical corroboration only): https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization — VERIFIED; current detailed authorization page was not retrieved.

### Autodesk

- [A1] APS Automation API overview: https://aps.autodesk.com/en/docs/design-automation/v3/developers_guide/overview/ — VERIFIED.
- [A2] Fusion API introduction: https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/Introduction.htm — OFFICIAL SOURCE IDENTIFIED; CONTENT UNVERIFIED.
- [A3] APS OAuth overview: https://aps.autodesk.com/en/docs/oauth/v2/overview/ — OFFICIAL SOURCE IDENTIFIED; CONTENT UNVERIFIED.
- [A4] APS Data Management overview: https://aps.autodesk.com/en/docs/data/v2/overview/ — OFFICIAL SOURCE IDENTIFIED; CONTENT UNVERIFIED.
- [A5] Inventor 2025 Help / Programming Interface index: https://help.autodesk.com/view/INVNTOR/2025/ENU/ — PARTIALLY VERIFIED; attempted deep link returned Page Not Found.
- [A6] AutoCAD 2025 Developer and ObjectARX Help: https://help.autodesk.com/view/OARX/2025/ENU/ — VERIFIED.

### Adobe

- [D1] Adobe Illustrator developer page: https://developer.adobe.com/illustrator/ — VERIFIED.
- [D2] Illustrator Scripting Guide: https://ai-scripting.docsforadobe.dev/ — VERIFIED; Adobe-copyrighted documentation project.
- [D3] Adobe Premiere Pro developer page: https://developer.adobe.com/premiere-pro/ — VERIFIED.
- [D4] Premiere Pro Scripting Guide: https://ppro-scripting.docsforadobe.dev/ — VERIFIED page, but community-maintained; migration date is MEDIUM-confidence.

### Blender / Epic / Unity / FreeCAD

- [B1] Blender Python API: https://docs.blender.org/api/current/ — VERIFIED.
- [B2] Blender command-line manual: https://docs.blender.org/manual/en/latest/advanced/command_line/ — OFFICIAL SOURCE IDENTIFIED; retrieval output not retained.
- [B3] Blender license: https://www.blender.org/about/license/ — OFFICIAL SOURCE IDENTIFIED; CONTENT UNVERIFIED.
- [B4] Blender import/export manual: https://docs.blender.org/manual/en/latest/files/import_export.html — OFFICIAL SOURCE IDENTIFIED; CONTENT UNVERIFIED.
- [E1] Unreal Python API: https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api — VERIFIED; retrieved page was Unreal Python 5.8 Experimental.
- [E2] Unreal plugins documentation: https://dev.epicgames.com/documentation/en-us/unreal-engine/plugins — PARTIALLY VERIFIED; response resolved to general docs index.
- [E3] Unreal Remote Control docs: https://dev.epicgames.com/documentation/en-us/unreal-engine/remote-control-api-websocket-reference-for-unreal-engine — OFFICIAL SOURCE IDENTIFIED; CONTENT UNVERIFIED.
- [U1] Unity 6 Scripting API: https://docs.unity3d.com/6000.0/Documentation/ScriptReference/ — VERIFIED.
- [U2] Unity editor extension guide: https://docs.unity3d.com/6000.0/Documentation/Manual/ExtendingTheEditor.html — VERIFIED.
- [U3] Unity command-line arguments: https://docs.unity3d.com/6000.0/Documentation/Manual/EditorCommandLineArguments.html — OFFICIAL SOURCE IDENTIFIED; CONTENT UNVERIFIED.
- [F1] FreeCAD workbenches: https://wiki.freecad.org/Workbenches — PARTIALLY VERIFIED.
- [F2] FreeCAD Python scripting: https://wiki.freecad.org/Python_scripting — BLOCKED by Anubis challenge.
- [F3] FreeCAD license: https://www.freecad.org/license.php — OFFICIAL SOURCE IDENTIFIED; CONTENT UNVERIFIED.
- [F4] FreeCAD import/export: https://wiki.freecad.org/Import_Export — OFFICIAL SOURCE IDENTIFIED; CONTENT UNVERIFIED.

### Enterprise CAD/CAE and MATLAB

- [S1] SOLIDWORKS 2025 API Programming Guide: https://help.solidworks.com/2025/English/api/sldworksapiprogguide/Welcome.htm — OFFICIAL SOURCE IDENTIFIED; NETWORK BLOCKED.
- [S2] SOLIDWORKS API support: https://www.solidworks.com/support/api — OFFICIAL SOURCE IDENTIFIED; NETWORK BLOCKED.
- [R1] RhinoCommon overview: https://developer.rhino3d.com/guides/rhinocommon/what-is-rhinocommon/ — OFFICIAL SOURCE IDENTIFIED; NETWORK BLOCKED.
- [R2] Grasshopper developer guides: https://developer.rhino3d.com/guides/grasshopper/ — OFFICIAL SOURCE IDENTIFIED; NETWORK BLOCKED.
- [R3] Rhino.Compute overview: https://developer.rhino3d.com/guides/compute/what-is-compute/ — OFFICIAL SOURCE IDENTIFIED; NETWORK BLOCKED.
- [N1] Siemens NX Open page: https://www.sw.siemens.com/en-US/digital-transformation/cloud/nx-open/ — OFFICIAL SOURCE IDENTIFIED; NETWORK BLOCKED.
- [N2] Siemens NX Open API article: https://blogs.sw.siemens.com/nx-design/nx-open-api/ — OFFICIAL SOURCE IDENTIFIED; NETWORK BLOCKED.
- [C1] Dassault Systèmes CAA/RADE developer documentation: https://www.3ds.com/support/documentation/developers/caa-raa — OFFICIAL SOURCE IDENTIFIED; CONTENT INCONCLUSIVE/BLOCKED.
- [C2] Dassault Systèmes Automation developer documentation: https://www.3ds.com/support/documentation/developers/automation — OFFICIAL SOURCE IDENTIFIED; CONTENT INCONCLUSIVE/BLOCKED.
- [Q1] Abaqus scripting documentation: https://docs.software.vt.edu/abaqusv2024/English/SIMACAECAERefMap/simacae-c-scripting.htm — BLOCKED, HTTP 403.
- [Q2] Abaqus kernel/scripting interface overview: https://docs.software.vt.edu/abaqusv2024/English/SIMACAEKERRefMap/simaker-c-overview.htm — BLOCKED, HTTP 403.
- [T1] MATLAB Engine API for Python: https://www.mathworks.com/help/matlab/matlab-engine-api-for-python.html — PARTIALLY VERIFIED.
- [T2] MATLAB Engine API for JavaScript: https://www.mathworks.com/help/matlab/matlab-engine-api-for-javascript.html — PARTIALLY VERIFIED.
- [T3] MATLAB C/C++ integration: https://www.mathworks.com/help/matlab/call-matlab-c-mex-functions.html — PARTIALLY VERIFIED.
- [T4] MATLAB command-line entry point: https://www.mathworks.com/help/matlab/ref/matlab.html — PARTIALLY VERIFIED.
- [T5] MATLAB Production Server: https://www.mathworks.com/products/matlab-production-server.html — OFFICIAL SOURCE IDENTIFIED; CONTENT UNVERIFIED.

## Required follow-up before connector implementation

- Re-fetch the current MCP 2026-07-28 transport, authorization, and security pages and capture their normative requirements verbatim.
- Obtain licensed/current developer documentation for SOLIDWORKS, NX, CATIA, and Abaqus in the customer environment.
- Confirm per-version OS, API-language, SDK redistribution, headless automation, and license-token constraints for every selected target.
- Prototype no connector until its vendor-supported API can demonstrate a reversible read-only health action and produce auditable vendor-side evidence.

