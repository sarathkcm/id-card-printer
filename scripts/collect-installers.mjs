#!/usr/bin/env node
/**
 * Copies the installers that `tauri build` produced into release/ under names
 * that contain no version number.
 *
 * The website links to
 * github.com/<owner>/<repo>/releases/latest/download/<file>, which only works
 * when a file keeps its name from one release to the next. Keep these names in
 * sync with the download links in docs/index.html.
 *
 * Windows also gets a portable build. Tauri has no portable bundle target, so
 * the plain release executable itself is published: no installer, just run it.
 *
 * Usage: node scripts/collect-installers.mjs <macOS|Windows|Linux> [bundle-dir]
 */

import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

/**
 * platform -> installers. `folder` + `ext` pick a file inside the bundle
 * directory; `portableExe` picks the release executable next to it.
 */
const INSTALLERS = {
  macOS: [{ folder: "dmg", ext: ".dmg", name: "ID-Card-Printer-macOS-universal.dmg" }],
  Windows: [
    { folder: "nsis", ext: ".exe", name: "ID-Card-Printer-Windows-x64-setup.exe" },
    { folder: "msi", ext: ".msi", name: "ID-Card-Printer-Windows-x64.msi" },
    { portableExe: true, name: "ID-Card-Printer-Windows-x64-portable.exe" },
  ],
  Linux: [
    { folder: "appimage", ext: ".AppImage", name: "ID-Card-Printer-Linux-x86_64.AppImage" },
    { folder: "deb", ext: ".deb", name: "ID-Card-Printer-Linux-x86_64.deb" },
  ],
};

/** Names the release executable can have: productName, and the Cargo package name. */
function exeCandidates() {
  const names = [];
  try {
    const conf = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8"));
    if (conf.productName) names.push(`${conf.productName}.exe`);
  } catch {
    // No config to read here; the Cargo name below still applies.
  }
  try {
    const cargo = readFileSync("src-tauri/Cargo.toml", "utf8");
    const match = cargo.match(/^\s*name\s*=\s*"([^"]+)"/m);
    if (match) names.push(`${match[1]}.exe`);
  } catch {
    // ignore
  }
  return names;
}

/** Finds the file an entry points at, or explains why it cannot. */
async function locate(entry, bundleDir) {
  if (entry.portableExe) {
    const releaseDir = path.dirname(path.resolve(bundleDir));
    for (const candidate of exeCandidates()) {
      if (existsSync(path.join(releaseDir, candidate))) return path.join(releaseDir, candidate);
    }
    const exes = (await readdir(releaseDir)).filter((file) => file.toLowerCase().endsWith(".exe"));
    if (exes.length === 1) return path.join(releaseDir, exes[0]);
    throw new Error(
      `Expected the release executable in ${releaseDir} (looked for ${exeCandidates().join(", ") || "*.exe"}), found: ${exes.join(", ") || "none"}`
    );
  }
  const dir = path.join(bundleDir, entry.folder);
  const matches = (await readdir(dir)).filter((file) => file.endsWith(entry.ext));
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one ${entry.ext} file in ${dir}, found ${matches.length}: ${matches.join(", ") || "none"}`);
  }
  return path.join(dir, matches[0]);
}

const [platform, bundleDir = "src-tauri/target/release/bundle"] = process.argv.slice(2);
const installers = INSTALLERS[platform];
if (!installers) {
  console.error(`Unknown platform "${platform}". Expected one of: ${Object.keys(INSTALLERS).join(", ")}.`);
  process.exit(1);
}

const outDir = "release";
await mkdir(outDir, { recursive: true });

const checksums = [];
for (const entry of installers) {
  let source;
  try {
    source = await locate(entry, bundleDir);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
  const target = path.join(outDir, entry.name);
  await copyFile(source, target);
  const digest = createHash("sha256").update(await readFile(target)).digest("hex");
  checksums.push(`${digest}  ${entry.name}`);
  console.log(`${source} -> ${target}`);
}

const sumsFile = path.join(outDir, `SHA256SUMS-${platform}.txt`);
await writeFile(sumsFile, checksums.join("\n") + "\n");
console.log(`Wrote ${sumsFile}`);
