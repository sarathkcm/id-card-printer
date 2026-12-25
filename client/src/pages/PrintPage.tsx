import { useState } from "react";
import { useApp, PAGE_SIZE_DEFS, resolveDocSize } from "../store";
import { ArrowLeft, Printer, CheckCircle, FileText } from "lucide-react";
import { StepNav } from "../components/StepNav";
import { messageDialog } from "../components/Dialogs";
import { printDocument } from "../lib/print";

export function PrintPage() {
  const { layout, actions } = useApp();
  const [exporting, setExporting] = useState(false);

  const pageDef = PAGE_SIZE_DEFS[layout.pageSize];
  const isLandscape = layout.pageOrientation === "landscape";
  const effW = isLandscape ? pageDef.heightMM : pageDef.widthMM;
  const effH = isLandscape ? pageDef.widthMM : pageDef.heightMM;
  const def = resolveDocSize(layout);

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const { exportPDF } = await import("../lib/pdf-export");
      await exportPDF(layout, "document-print.pdf");
    } catch (err) {
      console.error("PDF export failed", err);
      await messageDialog({ title: "Could not export the PDF", body: "Please try again." });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white min-h-0">
      <div className="border-b border-slate-200 bg-white px-4 sm:px-6 py-2.5 flex items-center justify-between shrink-0">
        <button
          onClick={() => actions.prevStep()}
          className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 shrink-0"
        >
          <ArrowLeft className="w-3 h-3" /> Back
        </button>
        <div className="text-xs font-medium text-slate-600 uppercase tracking-wider shrink-0">Print</div>
      </div>
      <div className="flex-1 p-4 sm:p-8 bg-slate-50 flex flex-col items-center justify-center min-h-0 overflow-y-auto">
        <div className="text-center w-full max-w-md">
          <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-indigo-600" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Ready to print</h2>
          <p className="text-slate-600 mb-5 text-sm">
            Set the printer scale to <strong>100%</strong> (or "Actual size") and turn off{" "}
            <strong>Fit to page</strong>.
          </p>
          <div className="bg-white border border-slate-200 rounded-lg p-4 text-xs text-slate-500 mb-5 text-left">
            <div className="flex justify-between mb-1"><span>Paper:</span> <span className="font-mono">{pageDef.label}</span></div>
            <div className="flex justify-between mb-1"><span>Orientation:</span> <span className="font-mono">{layout.pageOrientation}</span></div>
            <div className="flex justify-between mb-1"><span>Sheet:</span> <span className="font-mono">{effW} × {effH} mm</span></div>
            <div className="flex justify-between mb-1"><span>Card:</span> <span className="font-mono">{def.w} × {def.h} mm</span></div>
            <div className="flex justify-between"><span>Sides:</span> <span className="font-mono">{layout.sides.length}</span></div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleExportPDF}
              disabled={exporting}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border border-slate-300 text-slate-700 hover:bg-white disabled:opacity-50"
            >
              <FileText className="w-4 h-4" /> {exporting ? "Exporting…" : "Export PDF"}
            </button>
            <button
              onClick={() => void printDocument()}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
            >
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>
        </div>
      </div>
      <StepNav hideBack />
    </div>
  );
}
