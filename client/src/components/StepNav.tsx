"use strict";

import { useApp } from "../store";
import { ArrowLeft, ArrowRight, CheckCircle, Heart } from "lucide-react";

const STEPS: { id: string; label: string }[] = [
  { id: "import", label: "Import" },
  { id: "edit", label: "Edit" },
  { id: "layout", label: "Layout" },
  { id: "preview", label: "Preview" },
  { id: "print", label: "Print" },
];

export function StepNav({ hideBack }: { hideBack?: boolean }) {
  const { step, actions, layout } = useApp();
  const idx = STEPS.findIndex((s) => s.id === step);
  const isLast = idx === STEPS.length - 1;
  const isFirst = idx === 0;
  const canNext = idx < STEPS.length - 1;
  const hasSides = layout.sides.length > 0;

  return (
    <div className="no-print border-t border-slate-200 bg-white px-6 py-4 flex items-center justify-between">
      {!hideBack && !isFirst && (
        <button
          onClick={() => actions.prevStep()}
          disabled={isFirst}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
      )}
      <div className="flex-1 flex items-center justify-center min-w-0 px-2">
        <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-slate-400 whitespace-nowrap">
          Made with
          <Heart className="w-3 h-3 text-rose-500 fill-current" aria-hidden="true" />
          <span className="sr-only">love</span>
          by Sarath KCM, with OpenCode and deepseek-v4.1 flash.
        </span>
      </div>
      <button
        onClick={() => actions.nextStep()}
        disabled={!canNext || (step === "import" && !hasSides)}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
          !canNext || (step === "import" && !hasSides)
            ? "bg-slate-200 text-slate-400 disabled:cursor-not-allowed"
            : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
        }`}
      >
        {isLast ? (
          <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4" /> Print</span>
        ) : (
          <span className="flex items-center gap-2">Next <ArrowRight className="w-4 h-4" /></span>
        )}
      </button>
    </div>
  );
}
