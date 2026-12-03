# Third-party notices

The distributed plugin (`dist/`, `.ccx`) contains **only original GIR Calendar Pro code**. No third-party library is bundled (verified: the esbuild bundle has no `node_modules` input).

## Build-time tools (not redistributed)

| Package | Version | License | Use |
|---|---|---|---|
| esbuild (+ `@esbuild/<platform>`) | 0.25.12 | MIT | Bundling `src/` into `dist/main.js` |
| typescript | 5.9.3 | Apache-2.0 | Type checking only (`tsc --noEmit`) |

They are installed by `npm install` from the npm registry under their own licenses.

## Algorithms and data

- **Moon phases**: implementation of the published algorithm by Jean Meeus, *Astronomical Algorithms* (2nd ed., Willmann-Bell, 1998), chapter 49. Original code; no text or code copied from the book.
- **Easter date**: anonymous Gregorian algorithm (Meeus/Jones/Butcher), public domain.
- **Islamic dates**: tabular (arithmetical) Hijri calendar, public-domain method.
- **Public holidays**: facts taken from public legislation of each country (e.g. DRC ordinance n° 23-042, Republic of the Congo law n° 2/94). Facts are not copyrightable; the data files are original.

## Fonts

No font is bundled. Built-in templates reference fonts by PostScript name (`ArialMT`, `Arial-BoldMT`, `TimesNewRomanPSMT`, `CourierNewPSMT`…) that must already be installed on the user's system. Missing fonts fall back to `ArialMT`.

## Icons

All icons (`plugin/icons/`, generated `icons/ui/`) are original, drawn in `src/ui/icon-defs.ts` and `scripts/make-icons.mjs`.

## Trademarks

Adobe and Photoshop are trademarks of Adobe Inc. This project is independent and is not affiliated with, endorsed or sponsored by Adobe.
