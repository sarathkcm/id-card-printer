#!/usr/bin/env node
/**
 * Keeps the catalogue counts in README.md and docs/index.html in step with
 * client/src/config/*.json.
 *
 * In the sources a count is written as a number followed by an invisible
 * marker comment, for example:
 *
 *     143<!-- count:documents --> documents from 68<!-- count:countries --> countries
 *
 * A bare __DOCUMENTS__, __COUNTRIES__ or __LANGUAGES__ token is turned into
 * that form on the first run. The markers are HTML comments: they do not show
 * on GitHub or on the website, and this script finds them again on every run.
 *
 *   npm run sync:copy            update the counts in place
 *   npm run sync:copy -- --check exit 1 if a file is out of date (CI)
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configDir = path.join(root, "client/src/config");
const readConfig = (name) => JSON.parse(readFileSync(path.join(configDir, name), "utf8"));

const languages = readConfig("languages.json");
const documents = readConfig("documents.json");
const counts = {
  documents: String(documents.length),
  countries: String(new Set(documents.map((doc) => doc.country).filter(Boolean)).size),
  languages: String(languages.length),
};

/** Replaces each count token or previously written value with the current count. */
function render(text) {
  let out = text;
  for (const [key, value] of Object.entries(counts)) {
    const marker = `<!-- count:${key} -->`;
    // First run: a bare token becomes "<count><marker>".
    out = out.replaceAll(`__${key.toUpperCase()}__`, `${value}${marker}`);
    // Later runs: the number in front of an existing marker is refreshed.
    out = out.replace(new RegExp(`\\d+(?=<!-- count:${key} -->)`, "g"), value);
  }
  return out;
}

const targets = ["README.md", "docs/index.html"];
const check = process.argv.includes("--check");
let stale = false;
let failed = false;

for (const rel of targets) {
  const file = path.join(root, rel);
  const before = readFileSync(file, "utf8");
  const after = render(before);

  const leftover = [...new Set(after.match(/__[A-Z][A-Z_]+__/g) || [])];
  if (leftover.length) {
    console.error(`${rel}: unknown placeholder(s) left: ${leftover.join(", ")}`);
    failed = true;
  }

  if (after !== before) {
    stale = true;
    if (check) {
      console.error(`${rel}: counts are out of date. Run "npm run sync:copy".`);
    } else {
      writeFileSync(file, after);
      console.log(`updated ${rel}`);
    }
  }
}

if (stale && check) failed = true;
if (!failed) {
  const summary = `${counts.documents} documents, ${counts.countries} countries/regions, ${counts.languages} languages`;
  console.log(check ? `counts are up to date (${summary})` : `counts: ${summary}`);
}
process.exitCode = failed ? 1 : 0;
