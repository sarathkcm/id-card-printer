import type { ReactNode } from "react";
import { Heart } from "lucide-react";
import { infoDialog } from "./Dialogs";

const STEPS: [string, string][] = [
  ["Import", "Add the front and back of the card as photos, scans or a PDF."],
  ["Edit", "Crop each side to the card edges, straighten the scan, and adjust brightness and contrast."],
  ["Layout", "Pick the region and the document size, the paper, and where the sides go on the sheet."],
  ["Print", "Print at 100% or export a PDF. Cut guides are an on-screen aid and are not printed."],
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">{title}</h3>
      {children}
    </section>
  );
}

function HelpContent() {
  return (
    <div className="space-y-5">
      <p>
        ID Card Printer prints paper copies of ID cards and documents at their exact physical size.
        Everything happens on this computer.
      </p>

      <Section title="How it works">
        <ol className="space-y-1.5">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-2">
              <span className="mt-0.5 w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                {i + 1}
              </span>
              <span>
                <strong className="font-semibold text-slate-800">{title}.</strong> {text}
              </span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Printing at exact size">
        <p>
          In the print dialog, set <strong>Scale</strong> to 100% (or <strong>Actual size</strong>) and turn off{" "}
          <strong>Fit to page</strong>. Use the same paper size that is set in the app.
        </p>
      </Section>

      <Section title="Password-protected PDFs">
        <p>
          Locked PDFs such as e-Aadhaar and e-PAN ask for their password inside the app. The password is
          used once to open the file and is never saved.
        </p>
      </Section>

      <Section title="Your documents stay here">
        <p>
          Nothing is uploaded. There is no account, no ads and no tracking, and the app works with the
          network switched off.
        </p>
      </Section>

      <section className="border-t border-slate-200 pt-4">
        <p className="text-slate-700">
          Made with{" "}
          <Heart className="inline-block w-3.5 h-3.5 align-[-0.2em] text-rose-500 fill-current" aria-hidden="true" />
          <span className="sr-only">love</span> by <strong className="font-semibold">Sarath KCM</strong>, with OpenCode
          and deepseek-v4.1 flash.
        </p>
        <p className="text-xs text-slate-500 mt-1">Version {__APP_VERSION__} · MIT License</p>
        <p className="text-xs text-slate-500 mt-0.5">
          Source code, releases and bug reports: github.com/sarathkcm/id-card-printer
        </p>
      </section>
    </div>
  );
}

/** Opens the Help & about dialog. */
export function openHelpDialog(): Promise<void> {
  return infoDialog({
    title: "Help & about",
    content: <HelpContent />,
    confirmLabel: "Done",
    wide: true,
  });
}
