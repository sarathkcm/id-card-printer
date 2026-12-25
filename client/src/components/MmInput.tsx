import { useEffect, useRef, useState } from "react";

/**
 * Millimetre field for custom sizes. The typed text is kept as a draft so a
 * decimal such as "85.6" can be entered key by key (a number input would drop
 * the trailing point). A complete number within range is applied while typing;
 * on blur the value is clamped and the text normalised.
 */
export function MmInput({
  label,
  value,
  onCommit,
  min,
  max,
}: {
  label: string;
  value: number;
  onCommit: (mm: number) => void;
  min: number;
  max: number;
}) {
  const [draft, setDraft] = useState(() => String(value));
  const focused = useRef(false);

  // Follow outside changes (a preset or template was picked) unless the field is in use.
  useEffect(() => {
    if (!focused.current) setDraft(String(value));
  }, [value]);

  const parse = (text: string) => Number(text.replace(",", "."));

  const handleChange = (raw: string) => {
    setDraft(raw);
    const n = parse(raw);
    if (raw.trim() !== "" && Number.isFinite(n) && n >= min && n <= max) onCommit(n);
  };

  const handleBlur = () => {
    focused.current = false;
    const n = parse(draft);
    const next = draft.trim() !== "" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : value;
    onCommit(next);
    setDraft(String(next));
  };

  return (
    <label className="block text-[10px] text-slate-500">
      {label}
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        value={draft}
        onFocus={() => {
          focused.current = true;
        }}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        className="mt-1 w-full h-7 text-[11px] font-mono border border-slate-300 rounded px-1.5 bg-white text-slate-800"
      />
    </label>
  );
}
