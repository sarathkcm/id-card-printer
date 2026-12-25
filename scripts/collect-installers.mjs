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
 * Usage: node scripts/collect-installers.mjs <macOS|Windows|Linux> [bundle-dir]
 */

import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

/** platform -> [folder inside the bundle directory, file extension, stable name] */
const INSTALLERS = {
  macOS: [["dmg", ".dmg", "ID-Card-Printer-macOS-universal.dmg"]],
  Windows: [
    ["nsis", ".exe", "ID-Card-Printer-Windows-x64-setup.exe"],
    ["msi", ".msi", "ID-Card-Printer-Windows-x64.msi"],
  ],
  Linux: [
    ["appimage", ".AppImage", "ID-Card-Printer-Linux-x86_64.AppImage"],
    ["deb", ".deb", "ID-Card-Printer-Linux-x86_64.deb"],
  ],
};

const [platform, bundleDir = "src-tauri/target/release/bundle"] = process.argv.slice(2);
const installers = INSTALLERS[platform];
if (!installers) {
  console.error(`Unknown platform "${platform}". Expected one of: ${Object.keys(INSTALLERS).join(", ")}.`);
  process.exit(1);
}

const outDir = "release";
await mkdir(outDir, { recursive: true });

const checksums = [];
for (const [folder, extension, stableName] of installers) {
  const dir = path.join(bundleDir, folder);
  const matches = (await readdir(dir)).filter((file) => file.endsWith(extension));
  if (matches.length !== 1) {
    console.error(`Expected exactly one ${extension} file in ${dir}, found ${matches.length}: ${matches.join(", ") || "none"}`);
    process.exit(1);
  }
  const target = path.join(outDir, stableName);
  await copyFile(path.join(dir, matches[0]), target);
  const digest = createHash("sha256").update(await readFile(target)).digest("hex");
  checksums.push(`${digest}  ${stableName}`);
  console.log(`${path.join(dir, matches[0])} -> ${target}`);
}

const sumsFile = path.join(outDir, `SHA256SUMS-${platform}.txt`);
await writeFile(sumsFile, checksums.join("\n") + "\n");
console.log(`Wrote ${sumsFile}`);
