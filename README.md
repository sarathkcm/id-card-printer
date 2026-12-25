# ID Card Printer

[![CI](https://github.com/sarathkcm/id-card-printer/actions/workflows/ci.yml/badge.svg)](https://github.com/sarathkcm/id-card-printer/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/sarathkcm/id-card-printer)](https://github.com/sarathkcm/id-card-printer/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Print paper copies of scanned ID cards and documents at their exact physical size, on your own computer. Nothing is uploaded.

[Website](https://sarathkcm.github.io/id-card-printer/) · [Download](https://sarathkcm.github.io/id-card-printer/#download) · [Releases](https://github.com/sarathkcm/id-card-printer/releases/latest)

![ID Card Printer layout editor](docs/screenshots/layout.jpg)

## Why I built this

A scanned ID card is just an image. Printing it the usual way scales it to fit the page, so the copy comes out the wrong size.

The tools I found for this were random browser-based tools, and I did not want to open my ID card in one of those. So I built something that runs on my own computer instead. It measures in millimetres, prints at 100%, and never sends anything off the machine. There is no account, and it works offline.

## What it does

- Prints at exact size. Positions and card footprints are calculated in millimetres, so a card that is 85.60 mm wide prints 85.60 mm wide.
- Opens JPG and PNG images and multi-page PDFs. Password-protected PDFs, such as e-Aadhaar and e-PAN downloads, ask for their password inside the app. The password is used to open the file and is never saved.
- Crops to the card edges with corner handles, rotates, flips, de-skews, and adjusts brightness and contrast.
- Knows 262<!-- count:documents --> documents from 106<!-- count:countries --> countries and regions, with document names in 24<!-- count:languages --> languages. The app asks for your country or region when you first open it, and the document picker has a region dropdown to switch it. You can also type your own size and save it as a template.
- Arranges front and back on A4, US Letter or A3. Drag sides to exact positions, auto-arrange them, spread them over several pages, and switch on cut guides that stay out of the printout.
- Prints at 100%, or exports a PDF at the same exact dimensions.
- Works offline and ships without a bundled browser. The desktop app uses the system webview (WKWebView, WebView2 or WebKitGTK), so the download is about 13 MB.
- Has a **Help & about** panel behind the Help button in the header: a recap of the steps, the 100% print tip, privacy facts, the version and licence. A small "Made with ♥ by Sarath KCM, with OpenCode and deepseek-v4.1 flash." sits in the footer bar.

## Screenshots

Screenshots use a fictional specimen card.

### Import

Import images or multi-page PDFs by drag and drop or the file picker.

![Import screen](docs/screenshots/import.jpg)

### Edit

Crop to the card edges, correct rotation and skew, and adjust the scan.

![Edit screen](docs/screenshots/edit.jpg)

### Layout

Choose the document size and the sheet, set the document orientation, then drag sides to exact positions. Cut guides are layout aids only and are not printed.

![Layout screen](docs/screenshots/layout.jpg)

### Password-protected PDFs

When a PDF is locked, the app asks for the password and says so when it was wrong.

![Password prompt](docs/screenshots/password.jpg)

### Preview and print

Check the exact sheet, then print or export a PDF at 100% scale.

![Print preview](docs/screenshots/preview.jpg)

## Workflow

1. Import: add the front and back of the card.
2. Edit: crop each side tightly to the card edges and fix the scan.
3. Layout: pick the document size, paper size and orientation, then arrange the sides.
4. Preview: check the exact footprint and print settings.
5. Print: use 100% / Actual size, or export a PDF.

The step dots in the header can be clicked to revisit any step already reached. **Start over** clears the current document and returns to Import.

## Supported sizes

| Document | Default size (mm) | Sides |
|---|---|---:|
| Aadhaar Card | 85.60 × 53.98 | 2 |
| PAN Card | 85.60 × 53.98 | 2 |
| Voter ID / EPIC Card | 53.98 × 85.60 (portrait) | 2 |
| Driving Licence (Smart Card) | 85.60 × 53.98 | 2 |
| Passport (Details Page) | 88 × 125 | 1 |
| Ayushman Bharat / ABHA | 85.60 × 53.98 | 2 |
| Ration Card (NFSA) | 105 × 148 | 2 |
| Pensioner / Senior Citizen | 85.60 × 53.98 | 2 |
| School / College / Employee ID | 85.60 × 53.98 | 2 |
| Generic Credit Card (CR80) | 85.60 × 53.98 | 2 |
| Full Page Document | 210 × 297 | 1 |

Any preset can be switched between portrait and landscape. That swaps the **document** width and height only; the paper size and paper orientation stay as chosen. Custom dimensions also swap when the orientation changes.

### Document catalogue

The picker also covers identity documents from 106<!-- count:countries --> countries and regions, 262<!-- count:documents --> entries in all: national ID cards, driving licences, passport details pages, and other cards people copy. Most card-format IDs use the credit-card size (85.60 × 53.98 mm, ISO/IEC 7810 ID-1); a few countries use their own measurements, such as Argentina's DNI at 86 × 54 mm or the United States passport page at 88.9 × 127 mm.

The picker can be filtered by country or region and searched in any of its languages; a language menu switches the displayed document and country names. Names that have not been translated fall back to English.

On first launch the Import page asks which country or region you are in. That choice is remembered on the device: the picker lists that region's documents (plus the international credit card and full-page sizes) and starts on the region's main card. The region dropdown above the document list changes the same setting; set it to **All countries or regions** to see the whole catalogue. Changing the dropdown later only changes what is listed, not the document you are working on.

### Custom sizes and templates

Choose **Custom size**, type a width and height in millimetres, and optionally give it a name. **Save as template** keeps it in the picker under *My templates* on this device. Templates are selected like any other size; the × on a tile deletes it. Saving under an existing name updates that template. Names are limited to 40 characters, sizes to 1–2000 mm, and up to 30 templates can be kept.

### Editing the catalogue

All catalogue data is plain JSON in `client/src/config/`:

- `languages.json`: the languages offered in the picker.
- `document-kinds.json`: document types (national ID card, driving licence, …) with translations and the default number of sides.
- `countries.json`: country and region names with translations.
- `documents.json`: the entries. Each has an `id`, `country` (ISO 3166-1 alpha-2, or `null` for international), `kind`, English `name`, optional `nativeName`, `sizeMM: { w, h }`, `sides`, and optional `note`. `featured: true` with a `rank` keeps an entry at the top of the picker and lets it carry its own translated `names`.
- `ui-strings.json`: picker labels.

To add a size, append an entry to `documents.json`, add its country to `countries.json` if it is new, and run `npm run validate:catalogue` and `npm run sync:copy`. The second command refreshes the counts in this README and on the website (they are written as a number followed by an invisible `<!-- count:… -->` comment, which is how the script finds them again). Adding a language means adding it to `languages.json` and filling in its translations; the validator lists anything missing. CI runs both checks on every push.

## Install

### Desktop app

Download the installer for your system from the [website](https://sarathkcm.github.io/id-card-printer/#download) or the [latest release](https://github.com/sarathkcm/id-card-printer/releases/latest):

| System | Download | Also available |
|---|---|---|
| macOS 14+ (Apple silicon and Intel) | `ID-Card-Printer-macOS-universal.dmg` | |
| Windows 10/11, 64-bit | `ID-Card-Printer-Windows-x64-setup.exe` | `ID-Card-Printer-Windows-x64.msi`, `ID-Card-Printer-Windows-x64-portable.exe` |
| Linux, x86_64 | `ID-Card-Printer-Linux-x86_64.AppImage` | `ID-Card-Printer-Linux-x86_64.deb` |

The builds are not signed with a developer certificate yet:

- macOS: on macOS 14, right-click the app and choose **Open**. On macOS 15 or later, open **System Settings → Privacy & Security** and click **Open Anyway**.
- Windows: SmartScreen may warn about an unrecognised app. Click **More info**, then **Run anyway**. The portable `.exe` needs no installation: run it from any folder. It needs the WebView2 runtime, which is part of Windows 11 and current Windows 10; saved settings stay on that PC.
- Linux: make the AppImage executable (`chmod +x`) before running it. The app needs WebKitGTK 4.1; on Ubuntu 24.04 the AppImage also needs `libfuse2`, which the .deb package avoids.

Each release includes `SHA256SUMS-*.txt` files next to the installers.

### Web app (self-hosted)

The same app builds as an offline-capable PWA. `npm run build` writes `dist/`; serve that folder from a static host at a domain root and open it once. The service worker caches the app for offline use. The project does not host a web version.

## Printing at exact size

- In the print dialog, set **Scale to 100%** (or **Actual size**) and turn off **Fit to page**.
- Select the same paper size used in the app (A4, US Letter or A3).
- The app renders hidden, print-only sheets with `@page` sizing; the editor UI is never printed.
- On the desktop build, the print buttons call the native webview print operation because WKWebView and WebKitGTK ignore `window.print()`.
- Cut guides shown in Layout are editor aids only. They are not included in the printed output or PDF.

## Privacy

Everything happens on the device: opening files, cropping, layout, PDF export and printing. The app has no server, makes no network requests, and ships no analytics or trackers. The desktop shell asks only for a save dialog and permission to write the exported PDF.

A password entered for a locked PDF is kept in memory for the duration of the import and is never stored. Saved size templates, the picker language preference and the chosen country or region are kept in `localStorage`; they contain no document data.

## Run locally

Requires Node 20+.

```bash
npm install
npm run dev               # web app at http://localhost:5173
npm run build             # typecheck + production build in dist/
npm run preview           # serve the production build
npm run validate:catalogue
npm run sync:copy         # refresh the counts in README.md and docs/index.html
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

### CI and releases

- `.github/workflows/ci.yml` runs the catalogue check, the typecheck and the production build on pushes to `main` and on pull requests.
- `.github/workflows/build-desktop.yml` builds the desktop apps on a `v*` tag or from **Actions → Build desktop apps → Run workflow**. On a tag it also publishes a GitHub Release. `scripts/collect-installers.mjs` renames the installers so they carry no version (`ID-Card-Printer-macOS-universal.dmg` and so on) and writes `SHA256SUMS-<platform>.txt`. On Windows it also publishes the plain release executable as the portable build, `ID-Card-Printer-Windows-x64-portable.exe`. The website's `releases/latest/download/...` links rely on those names; keep both in sync.

### Website

The product website lives in `docs/` and is published with GitHub Pages (Settings → Pages → **Deploy from a branch**, branch `main`, folder `/docs`). It is plain HTML, CSS and JavaScript with no build step and no third-party requests. To preview it locally, serve the repository root with any static server and open `/docs/`.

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
  components/     editor, layout composer, preview, print sheets, dialogs, document picker
  config/         document catalogue and translations (JSON)
  lib/            canvas processing, pdf import/export, print, save-file, size templates
  pages/          Import → Edit → Layout → Preview → Print
  catalogue.ts    loads and localises the catalogue, search
  presets.ts      page sizes, document presets, default layout
  store.tsx       workflow state and auto-arrange
docs/             GitHub Pages website and screenshots
scripts/          catalogue validator, installer collector for releases
src-tauri/        Tauri desktop shell, permissions and icons
.github/          CI and cross-platform desktop build workflow
```

## Notes

- All processing happens on the device. There is no server and no telemetry.
- Local desktop builds are unsigned. For distribution, sign and notarize the app.
- The web build registers a service worker. The desktop app does not, and uses native save and print dialogs instead.

## License

[MIT](LICENSE) © Sarath KCM

## Credits

Made with ♥ by Sarath KCM, with OpenCode and deepseek-v4.1 flash.
