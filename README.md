# ID Card Printer

Print scanned ID cards and documents at their **exact physical dimensions** — no fit-to-page scaling, no cloud, no account.

ID Card Printer is an offline app available as a PWA and as a lightweight Tauri desktop app for macOS, Windows and Linux. It turns photos, scans and PDFs of ID cards into print-ready sheets at 100% scale.

![ID Card Printer layout editor](docs/screenshots/layout.jpg)

## Why

A scanned Aadhaar, PAN, voter or credit card is just an image. Printing that image normally scales it to the paper, so the printed card comes out the wrong size. ID Card Printer lets you crop to the card edges, choose the card's real physical size, place front and back on a sheet, and print with scaling disabled.

## Features

- **Exact physical sizes** — positions and card footprints are calculated in millimetres, not screen pixels.
- **Import images and PDFs** — JPG, PNG and multi-page PDFs are rendered locally with pdf.js.
- **Card editor** — crop with corner handles, rotate, flip, zoom, pan, adjust brightness/contrast, and auto de-skew.
- **Document presets** — Aadhaar, PAN, Voter ID, Driving Licence, Passport, ABHA, Ration Card, Pensioner, School/Employee ID, generic CR80 credit card, full-page documents, and custom sizes.
- **Portrait or landscape** — swap the document footprint without changing the paper sheet.
- **Exact-mm layout** — drag sides on an A4, US Letter or A3 sheet, auto-arrange, and use multiple pages when needed.
- **Print-ready output** — dedicated print-only pages, cut guides in the layout editor, and a native print dialog on desktop.
- **PDF export** — generates a PDF at the same exact millimetre dimensions.
- **Offline by default** — no backend and no uploads. The web build installs as a PWA; the desktop build runs entirely locally.
- **Small desktop footprint** — Tauri uses the OS webview (WKWebView / WebView2 / WebKitGTK), so the app is about 13 MB instead of shipping Chromium.

## Screenshots

Screenshots use a fictional specimen card.

### Import

Import images or multi-page PDFs by drag-and-drop or file picker.

![Import screen](docs/screenshots/import.jpg)

### Edit

Crop to the card edges, correct rotation and skew, and adjust the scan.

![Edit screen](docs/screenshots/edit.jpg)

### Layout

Choose the card size and sheet, set the document orientation, then drag sides to exact positions. Cut guides are layout aids only and are not printed.

![Layout screen](docs/screenshots/layout.jpg)

### Preview and print

Preview the exact sheet, then print or export a PDF at 100% scale.

![Print preview](docs/screenshots/preview.jpg)

## Workflow

1. **Import** — add the front and back of the card.
2. **Edit** — crop each side tightly to the card edges and fix the scan.
3. **Layout** — pick the document size, paper size and orientation; arrange the sides.
4. **Preview** — check the exact footprint and print settings.
5. **Print** — use 100% / Actual size, or export a PDF.

The step dots in the header can be clicked to revisit any step already reached. **Start over** clears the current document and returns to Import.

## Supported sizes

| Document | Default size (mm) | Sides |
|---|---|---:|
| Aadhaar Card | 85.6 × 53.98 | 2 |
| PAN Card | 85.6 × 53.98 | 2 |
| Voter ID / EPIC Card | 53.98 × 85.6 (portrait) | 2 |
| Driving Licence (Smart Card) | 85.6 × 53.98 | 2 |
| Passport (Details Page) | 88 × 125 | 1 |
| Ayushman Bharat / ABHA | 85.6 × 53.98 | 2 |
| Ration Card (NFSA) | 105 × 148 | 2 |
| Pensioner / Senior Citizen | 85.6 × 53.98 | 2 |
| School / College / Employee ID | 85.6 × 53.98 | 2 |
| Generic Credit Card (CR80) | 85.6 × 53.98 | 2 |
| Full Page Document | 210 × 297 | 1 |
| Custom Size | User-defined | — |

Any preset can be switched between portrait and landscape. That swaps the **document** width/height only; the paper size and paper orientation stay as chosen. Custom dimensions also swap when the orientation changes.

## Printing at exact size

- In the print dialog, set **Scale to 100%** (or **Actual size**) and disable **Fit to page**.
- Select the same paper size used in the app (A4, US Letter or A3).
- The app renders hidden, print-only sheets with `@page` sizing; the editor UI is never printed.
- On the desktop build, print buttons call the native webview print operation because WKWebView and WebKitGTK ignore `window.print()`.
- Cut guides shown in Layout are editor aids only. They are not included in the printed output or PDF.

## Run locally

Requires Node 20+.

```bash
npm install
npm run dev        # web app at http://localhost:5173
npm run build      # typecheck + production build in dist/
npm run preview    # serve the production build
```

### Desktop (Tauri 2)

Additional requirements: Rust (stable) and, on macOS, Xcode command-line tools.

```bash
npm run desktop:dev     # Tauri window with Vite HMR
npm run desktop:build   # native bundles in src-tauri/target/release/bundle/
```

macOS output:

```text
src-tauri/target/release/bundle/macos/ID Card Printer.app
src-tauri/target/release/bundle/dmg/ID Card Printer_1.0.0_aarch64.dmg
```

The macOS build targets **macOS 14+**, which provides the WebKit features used by pdf.js and the canvas editor.

### CI builds

`.github/workflows/build-desktop.yml` builds installers on GitHub Actions:

- macOS universal DMG (`aarch64` + `x86_64`)
- Windows MSI and NSIS installer
- Linux `.deb` and `.AppImage`

Run it from **Actions → Build desktop apps → Run workflow**, or push a `v*` tag. Builds are uploaded as workflow artifacts.

## Tech stack

| Layer | Technology |
|---|---|
| UI | React 18, TypeScript, Vite, Tailwind CSS |
| Image processing | HTML5 Canvas |
| PDF import | pdf.js (worker bundled with the app) |
| PDF export | jsPDF |
| Desktop shell | Tauri 2 (Rust + system webview) |
| Offline web | Service worker + PWA manifest |

## Project structure

```text
client/src/
  components/     editor, layout composer, preview, print sheets
  pages/          Import → Edit → Layout → Preview → Print
  lib/            canvas processing, pdf import/export, print, save-file
  store.tsx       workflow state and auto-arrange
  presets.ts      document and paper sizes
src-tauri/        Tauri desktop shell, permissions and icons
.github/          cross-platform build workflow
```

## Notes

- All processing happens on the device. There is no server and no telemetry.
- Local desktop builds are unsigned. On first launch, use right-click → **Open** if Gatekeeper warns; for distribution, sign and notarize the app.
- The desktop app disables the service worker and uses native save/print dialogs.
