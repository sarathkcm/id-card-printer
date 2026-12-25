import { useApp } from "../store";
import { PrintPreview } from "../components/PrintPreview";
import { ArrowLeft } from "lucide-react";
import { StepNav } from "../components/StepNav";
import { messageDialog } from "../components/Dialogs";
import { printDocument } from "../lib/print";

export function PreviewPage() {
  const { actions, layout } = useApp();

  const handlePrint = () => {
    void printDocument();
  };

  const handleExport = async () => {
    try {
      const { exportPDF } = await import("../lib/pdf-export");
      await exportPDF(layout, "document-print.pdf");
    } catch (err) {
      console.error("PDF export failed", err);
      await messageDialog({ title: "Could not export the PDF", body: "Please try again." });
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
        <div className="text-xs font-medium text-slate-600 uppercase tracking-wider shrink-0">
          Print preview • {layout.pageSize.replace("_", " ")}
        </div>
      </div>
      <div className="flex-1 min-h-0 p-3 sm:p-4">
        <PrintPreview onPrint={handlePrint} onExport={handleExport} />
      </div>
      <StepNav />
    </div>
  );
}
