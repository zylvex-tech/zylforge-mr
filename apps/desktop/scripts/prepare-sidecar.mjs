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
const cargoArgs = ["build", "-p", "zylforge-step-parser"];
if (release) cargoArgs.push("--release");
if (target !== host) cargoArgs.push("--target", target);
run("cargo", cargoArgs);

const profile = release ? "release" : "debug";
const executable = process.platform === "win32" ? "zylforge-step-parser.exe" : "zylforge-step-parser";
const source = resolve(
  repositoryRoot,
  "target",
  target === host ? "" : target,
  profile,
  executable,
);
const extension = process.platform === "win32" ? ".exe" : "";
const destinationDir = resolve(desktopDir, "src-tauri", "binaries");
const destination = resolve(destinationDir, `zylforge-step-parser-${target}${extension}`);
const temporary = `${destination}.${process.pid}.tmp`;

mkdirSync(destinationDir, { recursive: true });
copyFileSync(source, temporary);
rmSync(destination, { force: true });
renameSync(temporary, destination);
console.log(`Prepared ${profile} STEP parser sidecar: ${destination}`);
