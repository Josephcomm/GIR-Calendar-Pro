# Contributing

Thank you for helping GIR Calendar Pro. Issues and pull requests are welcome in English or French.

## Reporting a problem

1. Open an issue describing the problem or the proposed improvement.
2. Include the Photoshop version, operating system, plugin version and reproduction steps.
3. Attach the self-test or bench report if possible (Preferences › Self-test / Bench).
4. Use synthetic documents instead of customer artwork.

Holiday corrections must cite an official source (law, decree or government page).

## Submitting code

```sh
npm install
npm run typecheck
npm test
npm run build
```

- Keep changes focused: one feature or fix per pull request.
- Add or update tests in `tests/` (`node:test`). Code in `src/model`, `src/engine`, `src/holidays` and `src/layout` must stay pure TypeScript, without Photoshop or DOM dependencies.
- Code identifiers in English. Panel texts are written in French in the code and wrapped in `t('…')` (or `N_('…')` for
  module-level constants); the English text lives in `src/i18n/en.ts`. Any new text needs its translation — `npm test`
  fails otherwise.
- Explain in the pull request what changed and how it was tested (and whether it was tried in Photoshop).

### Translating the panel

The panel uses a small gettext-style system (`src/i18n/i18n.ts`, no dependency): the French source text is the key, and
each language has one dictionary file.

1. Copy `src/i18n/en.ts` to `src/i18n/<code>.ts` (two-letter code, e.g. `pt`) and rename the constant.
2. Translate every value. Keep `{0}`, `{1}`… placeholders, leading/trailing spaces and line breaks exactly as in the key.
3. Register the dictionary in `DICTIONARIES` and the language in `LANGUAGES` (name written in the language itself).
4. If the language writes decimals with a comma, add its code to `DECIMAL_COMMA`.
5. Check: `node scripts/i18n-keys.mjs <code>` must report 0 missing and 0 extra keys; then `npm test`.

A text missing from a dictionary is shown in French, so a partial translation never breaks the panel — but the test
suite requires complete dictionaries before a language is released. `node scripts/i18n-scan.mjs` lists French texts
that are not wrapped in `t()`.

Photoshop layer and group names (`Année`, `Jours fériés`…) intentionally stay in French for now: existing calendars are
recognised by these names. See [ROADMAP.md](ROADMAP.md).

### Adding a calendar language (month and day names)

The names printed on the calendar are separate from the panel language: add an entry in `src/engine/locales.ts` and a
test in `tests/engine.test.ts`.

### Adding a country's holidays

Add the rules in `src/holidays/data.ts`, with the official reference in `source`, a `verification` status (`officiel`,
`recoupé` or `non vérifié` — see [docs/HOLIDAYS.md](docs/HOLIDAYS.md)), the country name and notes wrapped in `N_()`
with their English translation, and a test for at least one known year in `tests/reference-dates.test.ts`.

## Rules

Do not commit credentials, private assets, proprietary code, unlicensed fonts or images you do not own. Contributions must be yours to license: by submitting a pull request you agree that it is released under the [MIT License](LICENSE).
