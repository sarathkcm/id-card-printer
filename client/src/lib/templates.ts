/**
 * Saved custom-size templates.
 *
 * A template is just a name and a size in millimetres, kept in localStorage
 * on this device. Nothing personal is stored, and nothing leaves the browser
 * or the desktop webview.
 */

import type { DocPreset } from "../types";

export interface SavedTemplate {
  id: string;
  name: string;
  w: number;
  h: number;
  createdAt: number;
}

export const MAX_TEMPLATES = 30;
export const MIN_SIZE_MM = 1;
export const MAX_SIZE_MM = 2000;
export const TEMPLATE_PREFIX = "template:";

const STORAGE_KEY = "idcardprinter.templates.v1";

export type SaveTemplateResult =
  | { ok: true; template: SavedTemplate; replaced: boolean }
  | { ok: false; error: string };

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function isTemplate(value: unknown): value is SavedTemplate {
  if (!value || typeof value !== "object") return false;
  const t = value as Record<string, unknown>;
  return (
    typeof t.id === "string" &&
    t.id.length > 0 &&
    typeof t.name === "string" &&
    t.name.trim().length > 0 &&
    typeof t.w === "number" &&
    Number.isFinite(t.w) &&
    t.w >= MIN_SIZE_MM &&
    t.w <= MAX_SIZE_MM &&
    typeof t.h === "number" &&
    Number.isFinite(t.h) &&
    t.h >= MIN_SIZE_MM &&
    t.h <= MAX_SIZE_MM
  );
}

/** Saved templates, oldest first. Unreadable or malformed storage is ignored. */
export function listTemplates(): SavedTemplate[] {
  try {
    const raw = storage()?.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isTemplate)
      .map((t) => ({ ...t, name: t.name.trim() }))
      .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
  } catch {
    return [];
  }
}

function persist(templates: SavedTemplate[]): boolean {
  const s = storage();
  if (!s) return false;
  try {
    s.setItem(STORAGE_KEY, JSON.stringify(templates));
    return true;
  } catch {
    return false;
  }
}

function newId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // fall through to the timestamp id
  }
  return `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Saves a size as a named template. A template with the same name (ignoring
 * case) is updated rather than duplicated. An empty name becomes "w × h mm".
 */
export function saveTemplate(input: { name: string; w: number; h: number }): SaveTemplateResult {
  const w = round2(input.w);
  const h = round2(input.h);
  if (
    !Number.isFinite(w) ||
    !Number.isFinite(h) ||
    w < MIN_SIZE_MM ||
    h < MIN_SIZE_MM ||
    w > MAX_SIZE_MM ||
    h > MAX_SIZE_MM
  ) {
    return {
      ok: false,
      error: `Width and height must be between ${MIN_SIZE_MM} and ${MAX_SIZE_MM} mm.`,
    };
  }

  const typedName = input.name.trim().slice(0, 40);
  const name = typedName || `${w} × ${h} mm`;
  const templates = listTemplates();

  const existing = templates.find((t) => t.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    const updated: SavedTemplate = { ...existing, name, w, h };
    const saved = persist(templates.map((t) => (t.id === existing.id ? updated : t)));
    if (!saved) return { ok: false, error: "This browser blocks local storage, so templates cannot be saved." };
    return { ok: true, template: updated, replaced: true };
  }

  if (templates.length >= MAX_TEMPLATES) {
    return {
      ok: false,
      error: `You can keep up to ${MAX_TEMPLATES} templates. Delete one before adding another.`,
    };
  }

  const template: SavedTemplate = { id: newId(), name, w, h, createdAt: Date.now() };
  if (!persist([...templates, template])) {
    return { ok: false, error: "This browser blocks local storage, so templates cannot be saved." };
  }
  return { ok: true, template, replaced: false };
}

/** Deletes a template and returns what is left. */
export function deleteTemplate(id: string): SavedTemplate[] {
  const remaining = listTemplates().filter((t) => t.id !== id);
  persist(remaining);
  return remaining;
}

/** A saved template behaves like any other preset in the picker. */
export function templateToPreset(template: SavedTemplate): DocPreset {
  return {
    id: `${TEMPLATE_PREFIX}${template.id}`,
    name: template.name,
    category: "custom",
    templateId: template.id,
    rank: 1000,
    sizeMM: { w: template.w, h: template.h },
    defaultSides: 2,
    multiSide: true,
  };
}
