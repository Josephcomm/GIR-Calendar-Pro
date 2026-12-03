# Using GIR Calendar Pro

*Full user guide in French: [GUIDE_UTILISATEUR.md](GUIDE_UTILISATEUR.md). Installation: [INSTALL.md](INSTALL.md).*

GIR Calendar Pro builds a calendar from **real, editable Photoshop layers** (text layers and shapes in named groups).
Everything you see in the preview is sent to Photoshop with the same geometry.

## The panel at a glance

<img src="images/en-layout.jpg" alt="Panel overview" width="420">

| Area | Use |
|---|---|
| **Header** | Undo / redo a setting (`Ctrl/Cmd + Z`, `Ctrl/Cmd + Shift + Z`), settings history, panel text size, save settings, Preferences. |
| **Year · Months · Orientation** | The essentials: year, period length (1–120 months, `+` for a custom start month), portrait / landscape / square. |
| **Preview** | Live preview of the page; zoom, fit, enlarge. Arrows appear when the calendar spans several pages. |
| **Info bar** | Size, resolution, colour mode and number of documents that will be created. |
| **Tabs** | Layout, Type, Colours, Templates, Events, Export (see below). |
| **Footer** | Preflight indicator, status, estimated layer count and **Generate calendar** (`Ctrl/Cmd + Enter`). |

## Quick start (5 steps)

1. Choose the **year** and the **number of months**.
2. Open **Templates** and click a template (37 built-in templates in 15 categories). *Keep year, language and holidays*
   keeps your period, language and countries.
3. In **Events**, tick the countries whose public holidays you want.
4. In **Export**, choose the size (A6–A0 or custom), resolution, RGB/CMYK, bleed and crop marks.
5. Click **Generate calendar**. One history step is created per generation.

## Tabs

### Layout
Structure (grid, agenda, linear year), months per page (1×12 … 12×1 or custom), calendar language, first month, first
day of the week, number alignment, ISO week numbers, adjacent-month days, titles, notes area and spacing.

### Type
Font, size, tracking, leading, case and colour for each element (year, months, day names, dates, Saturdays, Sundays,
holidays, week numbers, adjacent days, events). *Auto size* shrinks text that does not fit.

### Colours
Palettes, backgrounds (page, cells, weekends, alternate weeks, title and day bands), rules and borders, rounded corners,
holiday and important-date markers. Colours can be entered as `#RRGGBB` or as exact CMYK values.

### Templates

<img src="images/en-templates.jpg" alt="Templates tab" width="420">

Search, filter by category, mark favourites (star), save the current settings as a personal template, import or
export templates as `.json` files.

### Events

<img src="images/en-events-holidays.jpg" alt="Events tab with the unverified-holidays warning" width="420">

- **Public holidays** for 10 countries. Each country shows its verification status: *official*, *cross-checked* or
  *not verified* (warning colour). When a ticked country is not verified, a warning reminds you to check the dates
  before printing. Details: [HOLIDAYS.md](HOLIDAYS.md).
- *Holidays to be confirmed*: Islamic holidays calculated from the tabular Hijri calendar (±1–2 days), marked `*`.
- Moon phases (J. Meeus method) with a time-zone setting.
- **Custom dates**: `YYYY-MM-DD` (once) or `--MM-DD` (every year); import/export CSV (`date;name;type;colour`) or JSON.

### Export

<img src="images/en-export.jpg" alt="Export tab" width="420">

- **Destination**: new document(s), the active document (centred and scaled) or the active rectangular selection.
- **Layers**: *Fast* (one text column per weekday, very few layers), *Standard*, *Detailed* (one layer per date).
- **Size and print**: A6–A0 or custom, mm / cm / px / in, resolution, RGB / CMYK, bleed, safe area, crop marks, guides,
  margins.
- **Organisation**: months per document (1 = one file per month), double-sided desk calendar (back rotated 180°).
- **Batch export** to PSD / JPEG / PNG / PDF (existing files are never overwritten).
- **Calendars in the active document**: change the year or re-apply the current styles to a calendar already
  generated. The previous version is kept, hidden, so your manual edits are never lost.

## Preflight

Before generating, the plugin checks size, margins, spacing, cell size, overflow, minimum text size and Photoshop
limits. Errors block generation; warnings ask you to click **Generate** a second time. Click the indicator for details.

## Undo a generation

After a generation, **Cancel / Undo generation** closes the documents created by the plugin (except those you have
modified since) and removes inserted calendars.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + Z` | Undo a setting |
| `Ctrl/Cmd + Shift + Z` | Redo |
| `Ctrl/Cmd + Enter` | Generate |
| `↑` / `↓` in a number field | ±1 step (`Shift`: ±10) |
| Drag a field’s icon or unit | Change the value |
| `Esc` | Close a pop-up |
