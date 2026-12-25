/**
 * The document catalogue.
 *
 * All of the data lives in ./config/*.json so it can be edited without
 * touching code:
 *   config/languages.json       - languages offered in the picker
 *   config/document-kinds.json  - document types (national ID card, driving
 *                                 licence, ...) with their names translated
 *   config/countries.json       - country/region names translated
 *   config/documents.json       - the catalogue entries: size, country, kind
 *   config/ui-strings.json      - picker labels translated
 *
 * Run `npm run validate:catalogue` after editing them.
 */

import languagesJson from "./config/languages.json";
import kindsJson from "./config/document-kinds.json";
import countriesJson from "./config/countries.json";
import documentsJson from "./config/documents.json";
import uiStringsJson from "./config/ui-strings.json";
import type { DocCategory, DocKind, DocPreset, LocalizedNames, SizeMM } from "./types";

export interface Language {
  code: string;
  name: string;
  nativeName: string;
  rtl?: boolean;
}

export const LANGUAGES: Language[] = languagesJson;
export const DEFAULT_LANGUAGE = "en";

interface KindDef {
  name: string;
  category: DocCategory;
  sides: 1 | 2;
  names: LocalizedNames;
}

interface CountryDef {
  name: string;
  names: LocalizedNames;
}

/** Catalogue entry as stored in config/documents.json. */
export interface DocumentDef {
  id: string;
  country: string | null;
  kind: DocKind;
  name: string;
  nativeName?: string;
  sizeMM: SizeMM;
  sides?: 1 | 2;
  featured?: boolean;
  rank?: number;
  names?: LocalizedNames;
  note?: string;
}

const KINDS = kindsJson as unknown as Record<string, KindDef>;
const COUNTRIES = countriesJson as unknown as Record<string, CountryDef>;
const DOCUMENTS = documentsJson as unknown as DocumentDef[];
const UI_STRINGS = uiStringsJson as unknown as Record<string, LocalizedNames>;

const KIND_ORDER = Object.keys(KINDS);
const KIND_INDEX: Record<string, number> = Object.fromEntries(KIND_ORDER.map((k, i) => [k, i]));

function toPreset(doc: DocumentDef): DocPreset {
  const kind = KINDS[doc.kind];
  const sides = doc.sides ?? kind?.sides ?? 2;
  return {
    id: doc.id,
    name: doc.name,
    category: kind?.category ?? "id_card",
    kind: doc.kind,
    country: doc.country,
    nativeName: doc.nativeName,
    names: doc.names,
    note: doc.note,
    rank: doc.rank,
    sizeMM: doc.sizeMM,
    defaultSides: sides,
    multiSide: sides > 1,
  };
}

/** Featured entries first (by rank), then the rest by country, kind and name. */
function sortPresets(presets: DocPreset[]): DocPreset[] {
  const featured = presets.filter((p) => p.rank !== undefined).sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  const rest = presets
    .filter((p) => p.rank === undefined)
    .sort((a, b) => {
      const countryA = a.country ? COUNTRIES[a.country]?.name ?? a.country : "\uffff";
      const countryB = b.country ? COUNTRIES[b.country]?.name ?? b.country : "\uffff";
      return (
        countryA.localeCompare(countryB, "en") ||
        (KIND_INDEX[a.kind ?? ""] ?? 99) - (KIND_INDEX[b.kind ?? ""] ?? 99) ||
        a.name.localeCompare(b.name, "en")
      );
    });
  return [...featured, ...rest];
}

/** Every catalogue document. Featured entries come first (Aadhaar is the default). */
export const ID_DOCUMENTS: DocPreset[] = sortPresets(DOCUMENTS.map(toPreset));

/** Countries that have at least one catalogue document, sorted by English name. */
export const COUNTRY_OPTIONS: { code: string; name: string }[] = Array.from(
  new Set(DOCUMENTS.map((d) => d.country).filter((c): c is string => !!c))
)
  .map((code) => ({ code, name: COUNTRIES[code]?.name ?? code }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

/** Name of a country or region in the given language, falling back to English. */
export function countryName(code: string, lang: string): string {
  const country = COUNTRIES[code];
  if (!country) return code;
  return (lang !== DEFAULT_LANGUAGE && country.names?.[lang]) || country.name;
}

/**
 * Display name of a document in the given language:
 * the document's own translation, else "kind (country)" from the translated
 * kind and country names, else the English name.
 */
export function localizedName(preset: DocPreset, lang: string): string {
  if (lang === DEFAULT_LANGUAGE) return preset.name;
  const own = preset.names?.[lang];
  if (own) return own;
  const kindName = preset.kind ? KINDS[preset.kind]?.names?.[lang] : undefined;
  const country = preset.country ? countryName(preset.country, lang) : undefined;
  if (kindName && country) return `${kindName} (${country})`;
  return kindName || preset.name;
}

/** A picker label from config/ui-strings.json. `{name}` placeholders are filled from vars. */
export function uiText(key: string, lang: string, vars?: Record<string, string>): string {
  const entry = UI_STRINGS[key];
  let text = (lang !== DEFAULT_LANGUAGE && entry?.[lang]) || entry?.en || key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.split(`{${name}}`).join(value);
    }
  }
  return text;
}

/** Lowercase and strip accents so "permiso" also finds "permisó" and "Führerschein" folds cleanly. */
function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const SEARCH_INDEX = new Map<string, string>();

function namesOf(names?: LocalizedNames): string[] {
  return Object.values(names ?? {}).filter((v): v is string => typeof v === "string" && v.length > 0);
}

function searchableText(preset: DocPreset): string {
  const parts: string[] = [preset.id, preset.name, preset.nativeName ?? ""];
  parts.push(...namesOf(preset.names));
  const kind = preset.kind ? KINDS[preset.kind] : undefined;
  if (kind) parts.push(kind.name, ...namesOf(kind.names));
  if (preset.country) {
    const country = COUNTRIES[preset.country];
    parts.push(preset.country);
    if (country) parts.push(country.name, ...namesOf(country.names));
  }
  parts.push(`${preset.sizeMM.w} × ${preset.sizeMM.h} mm`);
  return fold(parts.join("\n"));
}

for (const preset of ID_DOCUMENTS) SEARCH_INDEX.set(preset.id, searchableText(preset));

/** True when every word of the query appears in the document's names in any catalogued language. */
export function matchesDocument(preset: DocPreset, query: string): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = SEARCH_INDEX.get(preset.id) ?? "";
  return words.every((word) => text.includes(word));
}

// -------------------------------------------------------------- preferences
// Device-local preferences kept in localStorage. They hold no document data.

const REGION_KEY = "idcardprinter.region";
const LANGUAGE_KEY = "idcardprinter.language";

/** True for "all" or for a country/region code that has catalogue documents. */
export function isKnownRegion(value: string): boolean {
  return value === "all" || COUNTRY_OPTIONS.some((c) => c.code === value);
}

/** The saved country/region: an ISO code, "all", or null when nothing has been chosen yet. */
export function loadRegionPreference(): string | null {
  try {
    const stored = window.localStorage.getItem(REGION_KEY);
    if (stored && isKnownRegion(stored)) return stored;
  } catch {
    // Storage unavailable: treat it as not chosen.
  }
  return null;
}

export function saveRegionPreference(region: string) {
  try {
    window.localStorage.setItem(REGION_KEY, region);
  } catch {
    // ignore
  }
}

/** Language for document and country names, falling back to English. */
export function loadLanguagePreference(): string {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_KEY);
    if (stored && LANGUAGES.some((l) => l.code === stored)) return stored;
  } catch {
    // Storage unavailable: stay on English.
  }
  return DEFAULT_LANGUAGE;
}

export function saveLanguagePreference(code: string) {
  try {
    window.localStorage.setItem(LANGUAGE_KEY, code);
  } catch {
    // ignore
  }
}
