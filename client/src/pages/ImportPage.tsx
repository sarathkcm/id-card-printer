import { useCallback, useRef, useState } from "react";
import { useApp } from "../store";
import { pdfToImages, PdfOpenError } from "../lib/pdf-import";
import type { PasswordRequester } from "../lib/pdf-import";
import { promptPassword } from "../components/Dialogs";
import { Upload, Image as ImageIcon, AlertTriangle, Loader2, Trash2, Globe } from "lucide-react";
import { StepNav } from "../components/StepNav";
import { COUNTRY_OPTIONS, countryName, loadLanguagePreference, uiText } from "../catalogue";

/** Password rules of the PDFs people most often import, matched by file name. */
function passwordHintFor(fileName: string): string | undefined {
  const name = fileName.toLowerCase();
  if (name.includes("aadhaar") || name.includes("adhar")) {
    return "For an e-Aadhaar PDF, the password is the first four letters of the name in capitals, followed by the year of birth.";
  }
  if (/\bpan\b|pan[\s_-]?card/.test(name)) {
    return "For an e-PAN PDF, the password is the date of birth in DDMMYYYY format.";
  }
  return undefined;
}

export function ImportPage() {
  const { actions, layout, region } = useApp();
  const [processing, setProcessing] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Region names follow the language picked in the document picker, if any.
  const lang = loadLanguagePreference();

  const requestPassword = useCallback<PasswordRequester>(
    ({ fileName, verify }) =>
      promptPassword({
        title: "Password required",
        body: `${fileName} is password-protected. Enter its password to open it. It is used on this device only and is never saved.`,
        hint: passwordHintFor(fileName),
        verify,
      }),
    []
  );

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      setErrors([]);
      setProcessing(true);
      try {
        for (const file of Array.from(files)) {
          if (file.type.startsWith("image/")) {
            const url = URL.createObjectURL(file);
            actions.addSide({
              label: file.name.replace(/\.[^/.]+$/, ""),
              file,
              fileUrl: url,
              pageIndex: 0,
              xMM: 0,
              yMM: 0,
              rotated: false,
              processedUrl: undefined,
              edit: {
                crop: null,
                rotate: 0,
                flipH: false,
                flipV: false,
                brightness: 1,
                contrast: 1,
                deskew: 0,
              },
            });
          } else if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
            try {
              const pages = await pdfToImages(file, { requestPassword });
              pages.forEach((p, i) => {
                actions.addSide({
                  label: `${file.name.replace(/\.[^/.]+$/, "")} p${i + 1}`,
                  file,
                  fileUrl: p.dataUrl,
                  pageIndex: i,
                  xMM: 0,
                  yMM: 0,
                  rotated: false,
                  processedUrl: undefined,
                  edit: {
                    crop: null,
                    rotate: 0,
                    flipH: false,
                    flipV: false,
                    brightness: 1,
                    contrast: 1,
                    deskew: 0,
                  },
                });
              });
            } catch (err) {
              // Cancelling the password prompt just skips that file.
              if (err instanceof PdfOpenError && err.reason === "cancelled") continue;
              console.error("Could not read PDF", file.name, err);
              setErrors((prev) => [...prev, `Could not read PDF: ${file.name}`]);
            }
          } else {
            setErrors((prev) => [...prev, `Unsupported file type: ${file.name}`]);
          }
        }
      } finally {
        setProcessing(false);
      }
    },
    [actions, requestPassword]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files?.length) handleFiles(e.target.files);
      e.target.value = "";
    },
    [handleFiles]
  );

  return (
    <div className="flex flex-col h-full bg-white min-h-0">
      <div className="flex-1 bg-slate-50 p-4 sm:p-8 relative overflow-y-auto min-h-0 flex flex-col">
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(#cbd5e1 1px, transparent 1px), linear-gradient(90deg, #cbd5e1 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div className="relative z-10 max-w-3xl mx-auto w-full text-center flex-1 flex flex-col">
          {region === null && (
            <div className="mb-6 text-left bg-white border border-indigo-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <Globe className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <label htmlFor="import-region" className="block text-sm font-semibold text-slate-900">
                    Which country or region are you in?
                  </label>
                  <p className="text-xs text-slate-500 mt-0.5 mb-2">
                    We'll show that region's ID cards, driving licences and passports in the document list. You can
                    change it at any time.
                  </p>
                  <select
                    id="import-region"
                    value=""
                    onChange={(e) => e.target.value && actions.setRegion(e.target.value)}
                    className="w-full h-9 text-sm border border-slate-300 rounded-lg bg-white px-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="" disabled>
                      Choose a country or region…
                    </option>
                    {COUNTRY_OPTIONS.map((c) => (
                      <option key={c.code} value={c.code} lang={lang}>
                        {countryName(c.code, lang)}
                      </option>
                    ))}
                    <option value="all" lang={lang}>
                      {uiText("allCountries", lang)}
                    </option>
                  </select>
                </div>
              </div>
            </div>
          )}
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-indigo-600" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">ID Card Printer</h1>
          </div>
          <p className="text-slate-600 mb-6">
            Import photos, scans or PDFs of your ID documents, then print them at{" "}
            <strong>exact physical dimensions</strong>.
          </p>

          {region !== null && (
            <div className="mb-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
              <Globe className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              <label htmlFor="import-region" className="font-medium text-slate-600">
                Country or region
              </label>
              <select
                id="import-region"
                value={region}
                onChange={(e) => actions.setRegion(e.target.value)}
                className="h-7 text-xs border border-slate-300 rounded-lg bg-white px-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all" lang={lang}>
                  {uiText("allCountries", lang)}
                </option>
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code} lang={lang}>
                    {countryName(c.code, lang)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragEnter={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setDragging(false);
            }}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-10 transition cursor-pointer relative flex flex-col items-center justify-center min-h-[240px] ${
              dragging
                ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200"
                : "border-slate-300 hover:bg-indigo-50 hover:border-indigo-400"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              hidden
              multiple
              accept="image/*,.pdf,application/pdf"
              onChange={handleInputChange}
            />
            {processing ? (
              <div className="flex flex-col items-center gap-3 text-slate-600">
                <Loader2 className="w-9 h-9 animate-spin text-indigo-600" />
                <span className="text-sm font-medium">Reading files…</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <Upload className="w-9 h-9 text-slate-400" />
                <span className="text-sm font-medium text-slate-700">
                  Click to select images or PDFs
                </span>
                <span className="text-xs text-slate-500">JPG, PNG or PDF. Password-protected PDFs are supported.</span>
              </div>
            )}
          </div>

          {errors.length > 0 && (
            <div className="mt-4 text-left bg-red-50 border border-red-200 rounded-lg p-3 space-y-1">
              {errors.map((err, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-red-700">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  {err}
                </div>
              ))}
            </div>
          )}

          {layout.sides.length > 0 && (
            <div className="mt-8 text-left">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Imported ({layout.sides.length})
                </h2>
                <button
                  onClick={() => actions.clearSides()}
                  className="flex items-center gap-1 px-2 py-1 rounded border border-slate-300 text-xs text-slate-600 hover:bg-slate-100"
                >
                  <Trash2 className="w-3 h-3" /> Clear all
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {layout.sides.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200 min-w-0"
                  >
                    <img
                      src={s.processedUrl || s.fileUrl}
                      alt=""
                      className="w-12 h-12 rounded object-cover border border-slate-200 bg-slate-100 shrink-0"
                    />
                    <span className="text-xs text-slate-700 truncate">{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <StepNav hideBack />
    </div>
  );
}
