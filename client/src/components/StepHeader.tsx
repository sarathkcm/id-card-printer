import { useApp } from "../store";
import type { AppState } from "../types";
import { HelpCircle, RotateCcw } from "lucide-react";
import { confirmDialog } from "./Dialogs";
import { openHelpDialog } from "./HelpAbout";

const STEPS: { id: AppState["step"]; label: string }[] = [
  { id: "import", label: "Import" },
  { id: "edit", label: "Edit" },
  { id: "layout", label: "Layout" },
  { id: "preview", label: "Preview" },
  { id: "print", label: "Print" },
];

export function StepHeader() {
  const { step, furthestStepIndex, layout, actions } = useApp();
  const idx = STEPS.findIndex((s) => s.id === step);
  const hasSides = layout.sides.length > 0;

  const startFresh = async () => {
    if (hasSides) {
      const confirmed = await confirmDialog({
        title: "Start a new document?",
        body: "Imported sides and the current layout will be cleared.",
        confirmLabel: "Start over",
        danger: true,
      });
      if (!confirmed) return;
    }
    actions.resetAll();
  };

  return (
    <div className="no-print flex items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-1.5">
          {STEPS.map((s, i) => {
            const active = i === idx;
            const done = i < idx;
            const reached = i <= furthestStepIndex;
            const needsDocument = i > 0 && !hasSides;
            const canVisit = reached && !needsDocument && !active;

            const circle = active
              ? "bg-indigo-600 border-indigo-600 text-white ring-2 ring-indigo-200"
              : done
                ? "bg-green-600 border-green-600 text-white"
                : reached
                  ? "bg-green-50 border-green-400 text-green-700"
                  : "bg-white border-slate-300 text-slate-400";

            return (
              <div key={s.id} className="flex items-center">
                {i > 0 && (
                  <div
                    className={`h-0.5 w-4 sm:w-6 ${
                      i <= furthestStepIndex ? "bg-indigo-500" : "bg-slate-200"
                    }`}
                  />
                )}
                <button
                  type="button"
                  onClick={() => canVisit && actions.setStep(s.id)}
                  disabled={!canVisit}
                  aria-current={active ? "step" : undefined}
                  title={
                    active
                      ? `Current step: ${s.label}`
                      : needsDocument
                        ? "Import a document to continue"
                        : reached
                          ? `Go to ${s.label}`
                          : `${s.label} (not reached yet)`
                  }
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-medium shrink-0 transition ${circle} ${
                    canVisit ? "cursor-pointer hover:scale-110 hover:shadow-sm" : "cursor-default"
                  }`}
                >
                  {done ? (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M20 6L9 17l-5-5" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </button>
              </div>
            );
          })}
        </div>
        <div className="ml-1 min-w-0">
          <div className="text-sm font-semibold text-slate-700 truncate">
            {STEPS.find((s) => s.id === step)?.label}
          </div>
          <div className="text-[11px] text-slate-500">
            Step {idx + 1} of {STEPS.length}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <span className="hidden sm:flex items-center gap-1.5 text-[10px] text-slate-500">
          <span className="w-2 h-2 rounded-full bg-indigo-500" />
          {layout.pageSize.replace("_", " ")} • {layout.pageOrientation}
        </span>
        <button
          type="button"
          onClick={() => void openHelpDialog()}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:border-slate-400 transition"
          title="Help and about"
          aria-label="Help and about"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Help</span>
        </button>
        <button
          type="button"
          onClick={startFresh}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:border-slate-400 transition"
          title="Clear everything and start a new document"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Start over</span>
        </button>
      </div>
    </div>
  );
}
