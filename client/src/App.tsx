import { useEffect } from "react";
import { AppProvider, useApp, PAGE_SIZE_DEFS } from "./store";
import { StepHeader } from "./components/StepHeader";
import { ImportPage } from "./pages/ImportPage";
import { EditPage } from "./pages/EditPage";
import { LayoutPage } from "./pages/LayoutPage";
import { PreviewPage } from "./pages/PreviewPage";
import { PrintPage } from "./pages/PrintPage";
import { PrintSheets } from "./components/PrintSheets";
import { AutoProcessSides } from "./components/AutoProcessSides";
import { DialogHost } from "./components/Dialogs";
import { registerSW } from "./lib/sw-register";

function PrintStyleInjector() {
  const { layout } = useApp();
  useEffect(() => {
    let el = document.getElementById("print-mm-style") as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement("style");
      el.id = "print-mm-style";
      el.media = "print";
      document.head.appendChild(el);
    }
    const def = PAGE_SIZE_DEFS[layout.pageSize];
    const isLandscape = layout.pageOrientation === "landscape";
    const w = isLandscape ? def.heightMM : def.widthMM;
    const h = isLandscape ? def.widthMM : def.heightMM;
    el.textContent = `
      @page { size: ${w}mm ${h}mm; margin: 0; }
      @media print {
        html, body, #root { height: auto !important; overflow: visible !important; }
        html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
        body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        .no-print, .app-shell { display: none !important; }
        .print-root { display: block !important; }
        .print-sheet {
          position: relative;
          overflow: hidden;
          background: #fff;
          page-break-after: always;
          break-after: page;
        }
        .print-sheet:last-child { page-break-after: auto; break-after: auto; }
      }
    `;
  }, [layout.pageSize, layout.pageOrientation]);
  return null;
}

function Pages() {
  const { step } = useApp();
  switch (step) {
    case "import":
      return <ImportPage />;
    case "edit":
      return <EditPage />;
    case "layout":
      return <LayoutPage />;
    case "preview":
      return <PreviewPage />;
    case "print":
      return <PrintPage />;
    default:
      return <ImportPage />;
  }
}

export default function App() {
  useEffect(() => {
    registerSW();
  }, []);

  return (
    <AppProvider>
      <div className="app-shell flex flex-col h-[100dvh] overflow-hidden bg-slate-50">
        <StepHeader />
        <PrintStyleInjector />
        <main className="flex-1 overflow-hidden min-h-0">
          <Pages />
        </main>
      </div>
      <PrintSheets />
      <AutoProcessSides />
      <DialogHost />
    </AppProvider>
  );
}
