#!/usr/bin/env node
/**
 * Dependency-audit gate. Fails on any advisory that is not explicitly and
 * justifiably allowlisted in docs/security/dependency-audit-allowlist.json.
 *
 * Usage:
 *   node scripts/audit_gate.mjs --cargo
 *   node scripts/audit_gate.mjs --npm
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const repoRoot = join(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")), "..");
const allowlist = JSON.parse(
  readFileSync(join(repoRoot, "docs/security/dependency-audit-allowlist.json"), "utf8"),
);

function run(cmd, args, cwd) {
  // Windows: npm is a .cmd shim. Node refuses to spawn it without a shell
  // (CVE-2024-27980) and shell:true triggers a deprecation warning, so route
  // through cmd.exe explicitly. The arguments are fixed literals, never input.
  try {
    if (process.platform === "win32" && cmd === "npm") {
      return execFileSync(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", `npm ${args.join(" ")}`], {
        cwd,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
      });
    }
    return execFileSync(cmd, args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    // audit tools exit non-zero when findings exist; the JSON on stdout is what we need
    if (error.stdout) return error.stdout;
    throw error;
  }
}

function gate(kind, findings) {
  const allowed = allowlist[kind] ?? {};
  const unallowed = [...findings].filter((f) => !(f in allowed));
  console.log(`${kind}: ${findings.size} advisor${findings.size === 1 ? "y" : "ies"} found, ${findings.size - unallowed.length} allowlisted.`);
  for (const id of [...findings]) {
    console.log(`  ${unallowed.includes(id) ? "FAIL" : "allow"} ${id}${allowed[id] ? ` - ${allowed[id]}` : ""}`);
  }
  if (unallowed.length > 0) {
    console.error(`\nUNALLOWLISTED ${kind} advisories: ${unallowed.join(", ")}`);
    console.error("Fix them, or add a justified entry to docs/security/dependency-audit-allowlist.json.");
    process.exit(1);
  }
  console.log(`${kind} audit gate: PASS`);
}

if (process.argv.includes("--cargo")) {
  const json = JSON.parse(run("cargo", ["audit", "--json"], repoRoot) || "{}");
  const ids = new Set((json.vulnerabilities?.list ?? []).map((v) => v.advisory.id));
  gate("cargo", ids);
} else if (process.argv.includes("--npm")) {
  const json = JSON.parse(
    run("npm", ["audit", "--omit=dev", "--json"], join(repoRoot, "apps/desktop")) || "{}",
  );
  const ids = new Set();
  for (const vuln of Object.values(json.vulnerabilities ?? {})) {
    for (const via of vuln.via ?? []) {
      if (typeof via === "object" && via.url) ids.add(via.url.split("/").pop());
    }
  }
  gate("npm", ids);
} else {
  console.error("usage: node scripts/audit_gate.mjs --cargo | --npm");
  process.exit(2);
}
