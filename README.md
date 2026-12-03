# GIR Calendar Pro

Open-source calendar generator for Adobe Photoshop, initiated by **GIR COMMUNICATION** for graphic designers, agencies and print shops.

[Documentation en français](README.fr.md) · [Install](docs/INSTALL.md) · [User guide](docs/USAGE.md) · [Roadmap](ROADMAP.md) · [License: MIT](LICENSE)

<img src="docs/images/en-layout.jpg" alt="GIR Calendar Pro panel in Photoshop (English interface)" width="360">

> **Status — beta (1.4.1).** Version 1.4.1 has been installed and used successfully by the maintainer in Adobe Photoshop on **Windows**. This is a real-world check of the main workflow, not an individual test of every feature or option. **macOS is untested.** The calendar engine, layout, translations and Photoshop command logic are also covered by 85 automated tests, including a Photoshop emulator. Please report what you observe — see [Contributing](CONTRIBUTING.md).

## What it does

GIR Calendar Pro builds a fully editable calendar — real text layers and shapes organised in groups (year › month › title / weekdays / dates / borders / background) — directly in a Photoshop document.

Implemented in 1.4.1:

- **Panel in English and French**, following Photoshop’s language automatically, with a language selector in Preferences. New languages need only one dictionary file.
- **Periods** of 1 to 120 months starting on any month; ISO week numbers; Monday or Sunday first.
- **Layouts**: grid (any columns × rows: 1×12, 2×6, 3×4, 4×3, 6×2, 12×1…), list/agenda, linear year.
- **Calendar languages** (printed month and day names): French, English, Portuguese, Spanish, German, Italian, plus custom names.
- **Public holidays** for 10 countries (Republic of the Congo, DR Congo, Cameroon, Gabon, Côte d'Ivoire, Senegal, France, Belgium, Canada, United States), Christian observances, moon phases, custom events with CSV / JSON import and export. Each country shows whether its data is *official*, *cross-checked* or *not verified* — see [docs/HOLIDAYS.md](docs/HOLIDAYS.md).
- **37 built-in templates** in 15 categories, plus personal templates (save, import, export).
- **Print production**: A6–A0 and custom sizes, mm / cm / in / px, resolution, RGB / CMYK, bleed, crop marks, safe area, one document per month, double-sided desk calendar.
- **Targets**: new document, active document, or the current selection.
- **Batch export** to PSD / PNG / JPEG / PDF without overwriting existing files.
- Preflight check before generation, one history step per generation, cancel / undo generation, update the year or styles of an existing calendar (stored in XMP).
- Works **fully offline**. No network access, no telemetry.

Known limitations are listed in [docs/LIMITATIONS.md](docs/LIMITATIONS.md) (in French). Holiday data must be checked each year against official sources; Islamic holidays use the tabular Hijri calendar (±1–2 days) and are marked "to be confirmed".

## Installation

Requirements: Adobe Photoshop **24.2 (2023) or later**, Windows (validated with 1.4.1) or macOS (macOS untested). Illustrated guide: [docs/INSTALL.md](docs/INSTALL.md).

### From a release (`.ccx`)

1. Download `GIR-Calendar-Pro-<version>.ccx` from the [Releases](https://github.com/Josephcomm/GIR-Calendar-Pro/releases) page and check its SHA-256 checksum.
2. Close any open dialog in Photoshop, then double-click the `.ccx` file. Creative Cloud warns that the plugin does not come from the Adobe Marketplace (the package is not signed); confirm to install.
3. In Photoshop: **Plugins › GIR Calendar Pro**.
4. Recommended on first launch: **Preferences › Run self-test**.

Uninstall: Creative Cloud › Plugins › Manage plugins › GIR Calendar Pro › Uninstall.

### From source (development)

Requirements: Node.js **22.18 or later** (tests run TypeScript natively) and Adobe **UXP Developer Tool**.

```sh
npm install
npm test            # 85 automated tests
npm run typecheck
npm run build       # builds dist/ (loadable plugin)
npm run package     # typecheck + tests + build + release/GIR-Calendar-Pro-<version>.ccx
```

Load the development build: UXP Developer Tool › *Add Plugin* › `dist/manifest.json` › *Load*. `npm run watch` rebuilds `dist/` on every change.

Other scripts: `node scripts/make-icons.mjs` (PNG icons), `node scripts/export-templates.ts` (exports built-in templates to `templates/`), `node scripts/bench-engine.ts` (layout engine benchmark).

## Architecture

```
src/
  model/      Configuration (types, defaults, normalisation), units, templates   — pure TypeScript
  engine/     Dates, ISO weeks, Easter, locales, moon phases, events              — pure TypeScript
  holidays/   Holiday rules, tabular Hijri calendar, per-country data             — pure TypeScript
  layout/     Layout → geometric "scene" (texts, shapes, groups)                  — pure TypeScript
  ps/         batchPlay descriptors (pure) + rendering, generation, XMP, export  (Photoshop)
  ui/         Panel: forms, preview, storage
  i18n/       Panel translations (French source text = key, one dictionary per language)
plugin/       manifest.json, index.html, styles.css, icons
tests/        Automated tests (node:test) and Photoshop emulator
templates/    Built-in templates in importable format (*.gircal.json)
docs/         Install and user guides (EN/FR), holiday data status, limitations, reports
```

The same scene feeds the panel preview and the Photoshop renderer, so the preview matches the geometry sent to Photoshop (except for font metrics).

## Contributing

Contributions are welcome — especially **Photoshop test reports**, **holiday data with official sources**, **new languages** and **templates**. Read [CONTRIBUTING.md](CONTRIBUTING.md). Never share confidential customer files in issues.

Security issues: see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 GIR COMMUNICATION. Build tools and data sources: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Adobe and Photoshop are trademarks of Adobe Inc. This project is independent and is not affiliated with, endorsed or sponsored by Adobe.
