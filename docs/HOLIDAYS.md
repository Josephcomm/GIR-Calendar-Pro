# Public holidays — data status

*Français : voir la [section en français](#statut-des-jours-fériés) plus bas.*

GIR Calendar Pro ships a versioned public-holiday dataset (`src/holidays/data.ts`, data version `2026.12b`).
Every country carries a **verification status**, shown in the panel (Events tab) and in the tooltip of each country.

| Status | Meaning |
|---|---|
| **official** | The list was compared with the official legal text itself. |
| **cross-checked** | The legal reference was confirmed in the Official Journal; the list was cross-checked against several concordant secondary sources, but the article itself was not consulted. |
| **not verified** | List compiled by the maintainers. **Check it against an official source before printing.** |

## Status by country

| Code | Country | Status | Legal reference |
|---|---|---|---|
| CD | Democratic Republic of the Congo | ✅ official | Ordonnance n° 23-042 of 30 March 2023 (J.O. RDC 15 May 2023), art. 1–2 |
| CG | Republic of the Congo (Brazzaville) | 🟡 cross-checked | Loi n° 2/94 of 1 March 1994 (cited in J.O. 8 May 2025, arrêté n° 976) |
| CM | Cameroon | ⚠️ **not verified** | Loi n° 73/5 of 7 December 1973, as amended (cited from memory) |
| GA | Gabon | ⚠️ **not verified** | Usual list; official text to be identified |
| CI | Côte d’Ivoire | ⚠️ **not verified** | Usual list; official text to be identified |
| SN | Senegal | ⚠️ **not verified** | Loi n° 74-52 of 4 November 1974, as amended (cited from memory) |
| FR | France | ⚠️ **not verified** | Code du travail, art. L3133-1 |
| BE | Belgium | ⚠️ **not verified** | Arrêté royal of 18 April 1974 |
| CA | Canada (federal) | ⚠️ **not verified** | Canada Labour Code, s. 166 |
| US | United States (federal) | ⚠️ **not verified** | 5 U.S.C. § 6103 |

“Not verified” does not mean “wrong”: the automated tests compare France, Belgium, Canada and the United States with
known reference dates for 2026–2027 (see below). It means nobody has yet compared the list, line by line, with the
current official text.

### What the panel shows

- Each country in **Events › Public holidays** shows its status next to its code; unverified countries are shown in the
  warning colour.
- When at least one ticked country is unverified, a warning line lists them:
  *“⚠ Public holidays not officially verified: … Check these dates before printing.”*
- Hovering over a country shows its legal reference and notes.

### Known limits

- **Islamic holidays** (Eid al-Fitr, Eid al-Adha, Mawlid…) are calculated with the tabular Hijri calendar. They can differ
  from the official date by 1–2 days and are always marked `*` (“to be confirmed”). They are hidden unless
  *Holidays to be confirmed* is ticked.
- **One-off days off** declared by decree or ministerial order (e.g. Congo-Brazzaville, 2 January 2026) are not included:
  add them as custom dates.
- **Canada**: the federal “Sunday → Monday” substitute-day rule is not implemented yet (see [ROADMAP](../ROADMAP.md)).
- **France**: days specific to Alsace-Moselle and overseas territories are not included.
- **Canada / United States**: provincial or state holidays are not included.

## How the engine is tested

`tests/reference-dates.test.ts` and `tests/engine.test.ts` check, among other things:

- every day from 1583 to 2600 against the JavaScript `Date` object (weekday, days in month, leap years, Julian day);
- ISO 8601 week numbers, including the 53-week years 2004, 2009, 2015, 2020, 2026, 2032, 2037;
- Gregorian leap-year rules (1900 and 2100 are not leap years, 2000 is);
- Easter Sunday against published dates, and that it is always a Sunday between 22 March and 25 April (1583–4099);
- US federal holidays 2026–2027, including observed days (e.g. 4 July 2026 → Friday 3 July);
- France 2026 (11 holidays), Belgium 2026 (10), Canada 2026–2027 (Victoria Day);
- for every country, 1900–2100: valid dates, no duplicates;
- the list of unverified countries, so that a status change is always deliberate.

## Help verify a country

Open an issue with the **Holiday data** template: give the official text (title, number, date, link to the official
journal if possible) and the list it defines. A country moves to **official** only when a maintainer has compared the
list with that text.

---

## Statut des jours fériés

Chaque pays porte un **statut de vérification**, affiché dans l’onglet Événements :

- **officiel** : liste comparée au texte officiel lui-même ;
- **recoupé** : référence légale confirmée au Journal officiel, liste recoupée avec plusieurs sources concordantes ;
- **non vérifié** : liste établie par l’équipe — **à contrôler avant impression**.

État actuel : **RDC officiel**, **Congo-Brazzaville recoupé** ; Cameroun, Gabon, Côte d’Ivoire, Sénégal, France, Belgique,
Canada et États-Unis **non vérifiés**. Le panneau affiche ces pays en couleur d’alerte et rappelle, quand l’un d’eux est
coché, de contrôler les dates avant impression. Les fêtes musulmanes sont calculées (±1 à 2 jours) et toujours marquées
« à confirmer » (`*`). Pour faire vérifier un pays, ouvrez un ticket avec le modèle **Holiday data** en citant le texte
officiel.
