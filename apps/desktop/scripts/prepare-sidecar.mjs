import { copyFileSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const desktopDir = resolve(scriptDir, "..");
const repositoryRoot = resolve(desktopDir, "..", "..");
const release = !process.argv.includes("--debug");

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: repositoryRoot,
    encoding: "utf8",
    stdio: options.capture ? "pipe" : "inherit",
    shell: false,
  });
  if (result.status !== 0) {
    const detail = options.capture ? result.stderr || result.stdout : "";
    throw new Error(`${command} ${args.join(" ")} failed${detail ? `: ${detail.trim()}` : ""}`);
  }
  return result.stdout?.trim() ?? "";
}

const rustcInfo = run("rustc", ["-vV"], { capture: true });
const host = rustcInfo.match(/^host:\s*(\S+)$/m)?.[1];
if (!host) {
  throw new Error("could not determine the Rust host target for the Tauri sidecar");
}

const target = process.env.TAURI_ENV_TARGET_TRIPLE || host;
const cargoArgs = ["build", "-p", "zylforge-step-parser", "-p", "zylforge-daemon"];
if (release) cargoArgs.push("--release");
if (target !== host) cargoArgs.push("--target", target);
run("cargo", cargoArgs);

const profile = release ? "release" : "debug";
const extension = process.platform === "win32" ? ".exe" : "";
const destinationDir = resolve(desktopDir, "src-tauri", "binaries");

function stageSidecar(packageName, label) {
  const executable = process.platform === "win32" ? `${packageName}.exe` : packageName;
  const source = resolve(
    repositoryRoot,
    "target",
    target === host ? "" : target,
    profile,
    executable,
  );
  const destination = resolve(destinationDir, `${packageName}-${target}${extension}`);
  const temporary = `${destination}.${process.pid}.tmp`;
  mkdirSync(destinationDir, { recursive: true });
  copyFileSync(source, temporary);
  rmSync(destination, { force: true });
  renameSync(temporary, destination);
  console.log(`Prepared ${profile} ${label} sidecar: ${destination}`);
}

// STEP parser: the geometry worker (Tauri externalBin contract — name-target suffix).
stageSidecar("zylforge-step-parser", "STEP parser");

// Geometry daemon (MCP bridge): Tauri externalBin as well — the app spawns it
// itself at startup (spawn_daemon_sidecar) and resolves the same suffixed
// name next to the installed exe at runtime.
stageSidecar("zylforge-daemon", "geometry daemon");
