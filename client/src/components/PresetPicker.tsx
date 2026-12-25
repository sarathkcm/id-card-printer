import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, CreditCard, FileText, Plus, Ruler, Search, X } from "lucide-react";
import { useApp } from "../store";
import { CUSTOM_PRESET, resolveDocSize } from "../presets";
import {
  COUNTRY_OPTIONS,
  ID_DOCUMENTS,
  LANGUAGES,
  countryName,
  loadLanguagePreference,
  localizedName,
  matchesDocument,
  saveLanguagePreference,
  uiText,
} from "../catalogue";
import type { DocPreset, SizeMM } from "../types";
import { MmInput } from "./MmInput";
import {
  MAX_SIZE_MM,
  MIN_SIZE_MM,
  TEMPLATE_PREFIX,
  deleteTemplate,
  listTemplates,
  saveTemplate,
  templateToPreset,
} from "../lib/templates";
import type { SavedTemplate } from "../lib/templates";

function presetIcon(p: DocPreset) {
  if (p.category === "custom") return <Ruler className="w-7 h-7" />;
  if (p.category === "full_page") return <FileText className="w-7 h-7" />;
  if (p.category === "passport") return <BookOpen className="w-7 h-7" />;
  return <CreditCard className="w-7 h-7" />;
}

function tileClass(active: boolean): string {
  return `flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl border transition-all ${
    active
      ? "border-indigo-600 bg-indigo-50 shadow-sm"
      : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"
  }`;
}

function iconBoxClass(active: boolean): string {
  return `w-9 h-9 rounded-lg flex items-center justify-center ${
    active ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-500"
  }`;
}

const clampSize = (n: number) =>
  Math.min(MAX_SIZE_MM, Math.max(MIN_SIZE_MM, Number.isFinite(n) ? n : MIN_SIZE_MM));

/** Catalogue notes can be a full sentence or two; keep the tile tooltip short. */
function shortNote(note: string): string {
  return note.length > 120 ? `${note.slice(0, 117).trimEnd()}…` : note;
}

export function PresetPicker({
  onSelect,
}: {
  /** `customSizeMM` is passed when the Custom preset is chosen, so it is applied in the same update. */
  onSelect: (p: DocPreset, customSizeMM?: SizeMM) => void;
}) {
  const { layout, actions, region } = useApp();
  const docSize = resolveDocSize(layout);

  const [query, setQuery] = useState("");
  const [lang, setLang] = useState(loadLanguagePreference);
  const [templates, setTemplates] = useState<SavedTemplate[]>(listTemplates);
  const [templateName, setTemplateName] = useState("");
  const [templateMessage, setTemplateMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const messageTimer = useRef<number | null>(null);

  // The region dropdown is the same choice as the one made when the app started.
  const selectedRegion = region ?? "all";

  useEffect(() => {
    saveLanguagePreference(lang);
  }, [lang]);

  useEffect(
    () => () => {
      if (messageTimer.current !== null) window.clearTimeout(messageTimer.current);
    },
    []
  );

  const say = (message: { kind: "ok" | "error"; text: string } | null) => {
    if (messageTimer.current !== null) window.clearTimeout(messageTimer.current);
    messageTimer.current = null;
    setTemplateMessage(message);
    if (message?.kind === "ok") {
      messageTimer.current = window.setTimeout(() => setTemplateMessage(null), 4000);
    }
  };

  const visible = useMemo(() => {
    const inScope = ID_DOCUMENTS.filter(
      (p) =>
        // The chosen region's documents plus the international ones (credit card, full page).
        (selectedRegion === "all" || p.country === selectedRegion || p.country === null) &&
        matchesDocument(p, query)
    );
    if (selectedRegion === "all") return inScope;
    // The region's own documents first; international ones after them.
    return [...inScope].sort((a, b) => Number(a.country === null) - Number(b.country === null));
  }, [selectedRegion, query]);

  const isCustomActive = layout.preset?.id === CUSTOM_PRESET.id;
  const heading = selectedRegion === "all" ? uiText("allCountries", lang) : countryName(selectedRegion, lang);

  const handleSelect = (preset: DocPreset) => {
    // Custom size starts from the size that is on the sheet right now.
    onSelect(preset, preset.id === CUSTOM_PRESET.id ? { ...docSize } : undefined);
  };

  const setCustomSize = (patch: Partial<{ w: number; h: number }>) => {
    actions.setLayout({
      customSizeMM: {
        w: clampSize(patch.w ?? layout.customSizeMM.w),
        h: clampSize(patch.h ?? layout.customSizeMM.h),
      },
    });
  };

  const handleSaveTemplate = () => {
    const result = saveTemplate({
      name: templateName,
      w: layout.customSizeMM.w,
      h: layout.customSizeMM.h,
    });
    if (!result.ok) {
      say({ kind: "error", text: result.error });
      return;
    }
    setTemplates(listTemplates());
    setTemplateName("");
    onSelect(templateToPreset(result.template));
    say({
      kind: "ok",
      text: uiText(result.replaced ? "templatesUpdated" : "templatesSaved", lang, { name: result.template.name }),
    });
  };

  const handleDeleteTemplate = (template: SavedTemplate) => {
    setTemplates(deleteTemplate(template.id));
    if (layout.preset?.id === `${TEMPLATE_PREFIX}${template.id}`) {
      // Keep the size on the sheet; it simply becomes a plain custom size again.
      onSelect(CUSTOM_PRESET, { w: template.w, h: template.h });
    }
    say(null);
  };

  const selectClass =
    "h-8 min-w-0 text-xs border border-slate-300 rounded-lg bg-white px-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500";

  return (
    <div className="no-print p-4 border-b border-slate-200 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Document size</h2>
        <span className="text-xs text-slate-500">Exact printed size</span>
      </div>

      {/* Current footprint and orientation */}
      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-800 font-mono">
            {docSize.w} × {docSize.h} mm
          </div>
          <div className="text-[10px] text-slate-500 truncate">
            {layout.docOrientation} · document footprint
          </div>
        </div>
        <div className="flex rounded-md border border-slate-300 overflow-hidden text-[10px] shrink-0">
          <button
            type="button"
            onClick={() => actions.setDocOrientation("portrait")}
            aria-pressed={layout.docOrientation === "portrait"}
            className={`px-2 py-1 ${
              layout.docOrientation === "portrait"
                ? "bg-indigo-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
            title="Swap the document to portrait (paper stays the same)"
          >
            Portrait
          </button>
          <button
            type="button"
            onClick={() => actions.setDocOrientation("landscape")}
            aria-pressed={layout.docOrientation === "landscape"}
            className={`px-2 py-1 border-l border-slate-300 ${
              layout.docOrientation === "landscape"
                ? "bg-indigo-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
            title="Swap the document to landscape (paper stays the same)"
          >
            Landscape
          </button>
        </div>
      </div>

      {/* Search, country/region filter and display language */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={uiText("searchHint", lang)}
            aria-label={uiText("searchHint", lang)}
            className="w-full h-8 pl-8 pr-7 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              title="Clear search"
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={selectedRegion}
            onChange={(e) => actions.setRegion(e.target.value)}
            aria-label={uiText("allCountries", lang)}
            title={uiText("allCountries", lang)}
            className={selectClass}
          >
            <option value="all">{uiText("allCountries", lang)}</option>
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {countryName(c.code, lang)}
              </option>
            ))}
          </select>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label={uiText("documentLanguage", lang)}
            title={uiText("documentLanguage", lang)}
            className={selectClass}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} lang={l.code}>
                {l.nativeName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Custom size and saved templates */}
      <div className="space-y-2">
        {templates.length > 0 && (
          <h3 className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
            {uiText("myTemplates", lang)}
          </h3>
        )}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handleSelect(CUSTOM_PRESET)}
            aria-pressed={isCustomActive}
            title={uiText("customSize", lang)}
            className={tileClass(isCustomActive)}
          >
            <div className={iconBoxClass(isCustomActive)}>
              <Ruler className="w-7 h-7" />
            </div>
            <div className="text-[11px] font-medium text-indigo-700 text-center leading-tight" lang={lang} dir="auto">
              {uiText("customSize", lang)}
            </div>
            <div className="text-[10px] text-slate-400 text-center">Your own mm</div>
          </button>

          {templates.map((t) => {
            const preset = templateToPreset(t);
            const active = layout.preset?.id === preset.id;
            return (
              <div key={t.id} className="relative">
                <button
                  type="button"
                  onClick={() => onSelect(preset)}
                  aria-pressed={active}
                  title={`${t.name} — ${t.w} × ${t.h} mm`}
                  className={`${tileClass(active)} w-full`}
                >
                  <div className={iconBoxClass(active)}>{presetIcon(preset)}</div>
                  <div
                    className="text-[11px] font-medium text-slate-700 text-center leading-tight break-words"
                    dir="auto"
                  >
                    {t.name}
                  </div>
                  <div className="text-[10px] text-slate-400 text-center">
                    {t.w} × {t.h} mm
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteTemplate(t)}
                  title={uiText("deleteTemplate", lang)}
                  aria-label={`${uiText("deleteTemplate", lang)}: ${t.name}`}
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-white border border-slate-300 text-slate-500 hover:text-red-600 hover:border-red-300 shadow-sm flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {templateMessage && (
          <p
            role={templateMessage.kind === "error" ? "alert" : "status"}
            className={`text-[11px] ${templateMessage.kind === "error" ? "text-red-600" : "text-green-700"}`}
          >
            {templateMessage.text}
          </p>
        )}

        {isCustomActive && (
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <MmInput
                label="Width (mm)"
                value={layout.customSizeMM.w}
                min={MIN_SIZE_MM}
                max={MAX_SIZE_MM}
                onCommit={(w) => setCustomSize({ w })}
              />
              <MmInput
                label="Height (mm)"
                value={layout.customSizeMM.h}
                min={MIN_SIZE_MM}
                max={MAX_SIZE_MM}
                onCommit={(h) => setCustomSize({ h })}
              />
            </div>
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSaveTemplate();
                }
              }}
              placeholder={uiText("templateName", lang)}
              aria-label={uiText("templateName", lang)}
              maxLength={40}
              className="w-full h-7 text-[11px] border border-slate-300 rounded px-1.5 bg-white placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={handleSaveTemplate}
              title={uiText("saveAsTemplate", lang)}
              className="w-full h-7 px-2 text-[11px] font-medium rounded-md border border-indigo-300 bg-white text-indigo-700 hover:bg-indigo-50 flex items-center justify-center gap-1"
            >
              <Plus className="w-3 h-3 shrink-0" />
              <span className="truncate">{uiText("saveAsTemplate", lang)}</span>
            </button>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              {MIN_SIZE_MM}–{MAX_SIZE_MM} mm. Templates are kept on this device only. Leave the name
              empty to use the size as the name.
            </p>
          </div>
        )}
      </div>

      {/* Catalogue */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3
            className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider truncate"
            lang={lang}
            dir="auto"
          >
            {heading}
          </h3>
          <span className="text-[10px] text-slate-400 shrink-0">{visible.length}</span>
        </div>
        {visible.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-2">{uiText("noResults", lang)}</p>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
            {visible.map((p) => {
              const active = layout.preset?.id === p.id;
              const label = localizedName(p, lang);
              const tooltip = p.note ? `${label} — ${shortNote(p.note)}` : label;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelect(p)}
                  aria-pressed={active}
                  title={tooltip}
                  className={tileClass(active)}
                >
                  <div className={iconBoxClass(active)}>{presetIcon(p)}</div>
                  <div
                    className="text-[11px] font-medium text-slate-700 text-center leading-tight break-words"
                    lang={lang}
                    dir="auto"
                  >
                    {label}
                  </div>
                  <div className="text-[10px] text-slate-400 text-center">
                    {p.sizeMM.w} × {p.sizeMM.h} mm
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
