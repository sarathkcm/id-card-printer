#!/usr/bin/env node
/**
 * Checks client/src/config/*.json before they ship.
 *
 * Run after editing any catalogue file:  npm run validate:catalogue
 * Also part of CI.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configDir = path.join(root, "client/src/config");

const readConfig = (name) => JSON.parse(readFileSync(path.join(configDir, name), "utf8"));

const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

const isString = (v) => typeof v === "string" && v.trim().length > 0;
const isSize = (v) => typeof v === "number" && Number.isFinite(v) && v >= 1 && v <= 2000;
const CATEGORIES = ["id_card", "passport", "full_page"];

// ---------------------------------------------------------------- languages
const languages = readConfig("languages.json");
if (!Array.isArray(languages) || languages.length === 0) {
  fail("languages.json must be a non-empty array");
}
const langCodes = new Set();
languages.forEach((lang, i) => {
  if (!isString(lang.code) || !/^[a-z]{2,3}(-[A-Za-z]+)?$/.test(lang.code)) fail(`languages[${i}]: bad code ${JSON.stringify(lang.code)}`);
  if (langCodes.has(lang.code)) fail(`languages: duplicate code ${lang.code}`);
  langCodes.add(lang.code);
  if (!isString(lang.name)) fail(`languages[${lang.code}]: missing name`);
  if (!isString(lang.nativeName)) fail(`languages[${lang.code}]: missing nativeName`);
});
if (!langCodes.has("en")) fail('languages.json must include "en"');
if (languages[0]?.code !== "en") warn("languages.json: English (en) is usually listed first");
const nonEnglish = [...langCodes].filter((c) => c !== "en");

/** Checks a { lang: text } map. Returns the codes present. */
function checkNames(label, names, { requireAll = false, englishName } = {}) {
  if (!names || typeof names !== "object" || Array.isArray(names)) {
    fail(`${label}: names must be an object`);
    return new Set();
  }
  const present = new Set();
  for (const [code, text] of Object.entries(names)) {
    if (!langCodes.has(code)) fail(`${label}: unknown language "${code}"`);
    if (!isString(text)) fail(`${label}: empty text for "${code}"`);
    present.add(code);
  }
  if (englishName !== undefined && names.en !== undefined && names.en !== englishName) {
    fail(`${label}: names.en must equal the English name "${englishName}"`);
  }
  if (englishName !== undefined && names.en === undefined) fail(`${label}: names.en is missing`);
  if (requireAll) {
    const missing = nonEnglish.filter((c) => !present.has(c));
    if (missing.length) fail(`${label}: missing translations for ${missing.join(", ")}`);
  }
  return present;
}

// -------------------------------------------------------------------- kinds
const kinds = readConfig("document-kinds.json");
const kindKeys = Object.keys(kinds);
if (kindKeys.length === 0) fail("document-kinds.json is empty");
for (const [key, kind] of Object.entries(kinds)) {
  const label = `kind ${key}`;
  if (!/^[a-z_]+$/.test(key)) fail(`${label}: key should be lower_snake_case`);
  if (!isString(kind.name)) fail(`${label}: missing name`);
  if (!CATEGORIES.includes(kind.category)) fail(`${label}: category must be one of ${CATEGORIES.join(", ")}`);
  if (kind.sides !== 1 && kind.sides !== 2) fail(`${label}: sides must be 1 or 2`);
  checkNames(label, kind.names, { requireAll: true, englishName: kind.name });
}

// --------------------------------------------------------------------- data
const countries = readConfig("countries.json");
for (const [code, country] of Object.entries(countries)) {
  if (!/^[A-Z]{2}$/.test(code)) fail(`country ${code}: code must be ISO 3166-1 alpha-2 (two capitals)`);
  if (!isString(country.name)) fail(`country ${code}: missing name`);
  checkNames(`country ${code}`, country.names, { englishName: country.name });
}

// --------------------------------------------------------------------- ui
const ui = readConfig("ui-strings.json");
for (const [key, names] of Object.entries(ui)) {
  checkNames(`ui.${key}`, names, { requireAll: true });
  for (const [code, text] of Object.entries(names)) {
    const open = (text.match(/\{[^}]+\}/g) || []).length;
    const inEnglish = ((ui[key].en.match(/\{[^}]+\}/g) || []).length);
    if (open !== inEnglish) fail(`ui.${key}.${code}: placeholders do not match English ("${ui[key].en}")`);
  }
}

// --------------------------------------------------------------- documents
const documents = readConfig("documents.json");
if (!Array.isArray(documents) || documents.length === 0) fail("documents.json must be a non-empty array");
const ids = new Set();
const countryKind = new Map();
const ranks = new Map();
let featuredCount = 0;
let nonStandard = 0;

documents.forEach((doc, i) => {
  const label = `documents[${i}] (${doc.id ?? "no id"})`;
  if (!isString(doc?.id) || !/^[a-z0-9-]+$/.test(doc.id)) {
    fail(`${label}: id must be lower-kebab-case`);
  } else {
    if (ids.has(doc.id)) fail(`${label}: duplicate id`);
    ids.add(doc.id);
  }
  if (!(doc.country === null || (isString(doc.country) && countries[doc.country]))) {
    fail(`${label}: country ${JSON.stringify(doc.country)} is not in countries.json (use null for international)`);
  }
  if (!kinds[doc.kind]) fail(`${label}: unknown kind ${JSON.stringify(doc.kind)}`);
  if (!isString(doc.name)) fail(`${label}: missing name`);
  if (doc.nativeName !== undefined && typeof doc.nativeName !== "string") fail(`${label}: nativeName must be a string`);
  if (!doc.sizeMM || !isSize(doc.sizeMM.w) || !isSize(doc.sizeMM.h)) {
    fail(`${label}: sizeMM.w and sizeMM.h must be numbers between 1 and 2000`);
  } else if (doc.sizeMM.w !== 85.6 || doc.sizeMM.h !== 53.98) {
    nonStandard++;
  }
  if (doc.sides !== undefined && doc.sides !== 1 && doc.sides !== 2) fail(`${label}: sides must be 1 or 2`);
  if (doc.featured !== undefined && typeof doc.featured !== "boolean") fail(`${label}: featured must be true or false`);

  const key = `${doc.country}|${doc.kind}`;
  if (doc.country !== null) {
    if (countryKind.has(key)) fail(`${label}: duplicates ${countryKind.get(key)} (same country and kind)`);
    countryKind.set(key, doc.id);
  }

  if (doc.featured === true) {
    featuredCount++;
    if (!Number.isInteger(doc.rank) || doc.rank < 1) fail(`${label}: featured entries need a positive integer rank`);
    else if (ranks.has(doc.rank)) fail(`${label}: rank ${doc.rank} is also used by ${ranks.get(doc.rank)}`);
    else ranks.set(doc.rank, doc.id);
    if (doc.names !== undefined) checkNames(label, doc.names, { requireAll: true });
  } else {
    if (doc.rank !== undefined) fail(`${label}: only featured entries may set rank`);
    if (doc.names !== undefined) checkNames(label, doc.names);
    if (doc.note !== undefined && typeof doc.note !== "string") fail(`${label}: note must be a string`);
  }
});
if (featuredCount === 0) fail("documents.json: at least one entry must be featured (the first featured entry is the default)");

// ----------------------------------------------------------------- summary
const report = (message) => console.log(message);
report(`languages: ${languages.length} (${langCodes.size} codes)`);
report(`kinds: ${kindKeys.length}`);
report(`countries: ${Object.keys(countries).length}`);
report(`documents: ${documents.length} (${featuredCount} featured, ${nonStandard} other than 85.6 × 53.98 mm)`);

const countriesWithoutFullNames = Object.entries(countries)
  .filter(([, c]) => nonEnglish.some((code) => !c.names?.[code]))
  .map(([code]) => code);
if (countriesWithoutFullNames.length) {
  warn(`${countriesWithoutFullNames.length} countries have English fallback names in some languages: ${countriesWithoutFullNames.join(", ")}`);
}

for (const message of warnings) console.warn(`warning: ${message}`);
if (errors.length) {
  for (const message of errors) console.error(`error: ${message}`);
  console.error(`\n${errors.length} problem(s) found in client/src/config.`);
  process.exit(1);
}
console.log("Catalogue is valid.");
