# Roadmap

*Français : voir la [feuille de route en français](#feuille-de-route) plus bas.*

This roadmap is indicative. Priorities depend on feedback from designers and print shops — open an issue or vote with a
👍 on existing ones. Items marked **help wanted** are good places to start contributing.

## Released — 1.4.1 (December 2026)

- Open-source release under the MIT licence; English and French documentation; continuous integration.
- **Panel available in French and English**, with automatic detection of Photoshop’s language and a language selector
  (Preferences). Translation system without dependencies: adding a language is one dictionary file (see
  [CONTRIBUTING](CONTRIBUTING.md#translating-the-panel)).
- Engine reliability tests: every day from 1583 to 2600, ISO weeks, leap years, Easter, holiday reference dates.
- Unverified public-holiday data clearly flagged in the panel and in [docs/HOLIDAYS.md](docs/HOLIDAYS.md).
- Installed and used successfully in Photoshop on Windows by the maintainer (overall workflow). macOS untested.

## Next — 1.5 (stability and trust)

- **Wider real-world validation**: Windows is validated for the overall workflow; run the built-in test bench on
  **macOS** and on Photoshop 2023, 2024, 2025 and 2026, and publish the reports. **help wanted** (macOS testers)
- **Holiday data verification** against official texts for Cameroon, Gabon, Côte d’Ivoire, Senegal, France, Belgium,
  Canada and the United States. **help wanted**
- Canada: federal “Sunday → Monday” substitute-day rule.
- Signed distribution through Adobe Developer Distribution or the Adobe Marketplace (removes the installation warning).
- Automated release workflow: tagged builds publish the `.ccx` with its SHA-256 checksum.

## Later — 1.6 (international)

- **More panel languages**: Portuguese, Spanish, German, Italian, Arabic (right-to-left layout to be studied),
  Swahili, Lingala. **help wanted** (translators)
- **Photoshop layer and group names in the interface language** (today they stay in French, e.g. `Année`, `Jours fériés`,
  so that existing calendars can still be updated; needs a migration that recognises both names).
- More countries’ public holidays, contributed with their official source.
- Regional holidays (Canadian provinces, US states, Alsace-Moselle) as optional sets.

## Ideas (not scheduled)

- Template gallery shared by the community (import from a file or a URL chosen by the user — no built-in network access).
- ICS import for custom events.
- InDesign / Illustrator versions sharing the same pure TypeScript engine.
- Accessibility review of the panel (keyboard navigation, contrast, screen readers within UXP limits).

## Out of scope

- Telemetry, accounts or any online service: the plugin stays fully offline.
- Bundling commercial fonts or images.

---

## Feuille de route

Feuille de route indicative ; les priorités dépendent des retours des graphistes et des imprimeurs.

- **Publié — 1.4.1** : projet open source (MIT), panneau en **français et anglais** avec détection automatique de la
  langue de Photoshop et sélecteur, tests de fiabilité du moteur (1583–2600, semaines ISO, bissextiles, Pâques, fériés),
  signalement clair des jours fériés non vérifiés ; installé et utilisé avec succès sous Windows (macOS non testé).
- **Prochaine — 1.5 (stabilité, confiance)** : validation réelle étendue (Windows validé pour le fonctionnement général ; **macOS** et
  autres versions de Photoshop, rapports du banc d’essai publiés), vérification des jours fériés sur textes officiels (Cameroun, Gabon, Côte d’Ivoire, Sénégal,
  France, Belgique, Canada, États-Unis), règle canadienne de report dimanche → lundi, distribution signée, publication
  automatique des versions avec empreinte SHA-256.
- **Ensuite — 1.6 (international)** : nouvelles langues du panneau (portugais, espagnol, allemand, italien, arabe, swahili,
  lingala), noms de calques Photoshop dans la langue de l’interface (aujourd’hui en français pour rester compatibles
  avec la mise à jour des calendriers existants), nouveaux pays, jours fériés régionaux optionnels.
- **Idées** : galerie de modèles communautaire, import ICS, versions InDesign / Illustrator, accessibilité.
- **Hors périmètre** : télémétrie, comptes ou service en ligne ; polices ou images commerciales.
