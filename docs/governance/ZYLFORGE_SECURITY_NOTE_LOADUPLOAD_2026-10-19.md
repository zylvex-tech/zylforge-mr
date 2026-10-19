# Security Note — Mimosa `loadUpload` Finding: Investigation Record

**Date:** 2026-10-19
**Scope:** the reviewed `loadUpload` path in `apps/desktop/src/components/StepViewer.tsx` ONLY.
**Verdict (limited):** investigated; the reviewed path is escaped at every HTML sink; **no
exploitable sink identified in the reviewed path**. Broader application sink review OUTSTANDING —
this note does not establish that the application is secure overall.

---

## 1. The exact finding (preserved verbatim)

Recurring PostToolUse hook output, identical in substance across every commit this cycle
(observed on `c9f3d67`, `cccb8eb`, `4172ab0`, `aec2b17`, and others — always the same
file:line and rule class):

> `C:\Projects\zylforge-mr\apps\desktop\src\components\StepViewer.tsx:1440 [medium] loadUpload
> 是 xss 入口。中危需要向用户说明风险并取得确认。`
> (`loadUpload is an XSS entry point. Medium severity; the user must be informed of the risk
> and confirmation obtained.`)
>
> Accompanied every time by the scanner's own caveat: `本次覆盖不完整，不能把未发现更多问题
> 解释为项目安全` (coverage incomplete; absence of further findings must not be read as
> project safety) and, on Windows throughout, `scanner_enobufs` — the scanner could not
> complete its full analysis.

**What the rule appears to flag:** `loadUpload` as an XSS *entry point* (a source) — a handler
that accepts external file content. The finding names the FUNCTION, not a specific unsafe sink;
the scanner never emitted a sink-level trace on Windows (`scanner_enobufs` every run), so the
source-to-sink conclusion below is from manual tracing, not scanner output.

## 2. Source-to-sink trace (manual, verified against the current checkout)

Source: `<input type="file">` → `onFileChange` → `loadUpload(file)` with
`file.name` / `file.size` / `file.arrayBuffer()`.

| # | Derived value | Sink | Escaped before sink? |
|---|---|---|---|
| 1 | `check.reason` (validation refusal) | `geometryOutput.innerHTML` | YES — `escapeHtml(check.reason)` |
| 2 | `` `Uploading ${file.name}…` `` | `setBadge(...)` → text node (no innerHTML) | N/A — text assignment |
| 3 | worker error `msg` | `geometryOutput.innerHTML` | YES — `escapeHtml(msg)` |
| 4 | `shape.source_file` (from worker JSON) | `pathInput.value` (attribute), `log()` (escaped at log sink), summary/measure text nodes | text/escaped |
| 5 | measured shape JSON | `geometryOutput.innerHTML` via `highlightJson(pretty)` | YES — `highlightJson` calls `escapeHtml(json)` BEFORE tokenizing |
| 6 | file bytes | `invoke("load_step_bytes", { fileName, contents })` → isolated worker parses OCCT geometry; result re-imported as measured `ShapeData` | No HTML path — bytes go to the OCCT parser in a child process |

Additional hard gates on the same path: `validateStepUpload` (extension allow-list `.step/.stp`,
size floor and 100 MiB-class ceiling) rejects before any processing; the Rust command treats the
upload as opaque bytes for the isolated parser.

## 3. Why the scanner fires anyway

The rule is a source-entry heuristic: any function that ingests `File` objects is an XSS entry
candidate. It does not evaluate the sinks. Because the function is the upload entry point, the
same finding recurs on every scan regardless of the escaping at the sinks — consistent with it
being the same code path flagged each time (identical file:line across all observations).

## 4. Conclusion (bounded exactly as the advisor directed)

**`loadUpload` finding: investigated; the reviewed path appears escaped; no exploitable sink
identified in the reviewed path; broader application review outstanding.** Not claimed: that
StepViewer's OTHER innerHTML sites are all safe (only those on this path were traced), that the
application is secure overall, or that the scanner is a false positive by rule identity — only
that the traced sinks escape. Preserving the finding (not suppressing it) until a full-sink
review with a working scanner run completes.

## 5. Recommended follow-up (out of scope here)

1. Restore Mimosa's full-scan capability on Windows (`scanner_enobufs`) or run it on a
   Linux runner where it completes.
2. Extend the sink review to every `innerHTML`/`insertAdjacentHTML` site in `apps/desktop/src`.
3. Consider migrating the remaining log/output `innerHTML` sinks to DOM text nodes so the
   entry-point heuristic stops firing by construction.
