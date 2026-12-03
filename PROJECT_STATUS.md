# État du projet — GIR Calendar Pro

Mis à jour le 2026-12-03 · version 1.4.1 (open source MIT, interface français/anglais)

## Fait

- Moteur de calendrier pur TypeScript : grilles, semaines ISO, bissextiles, Pâques, n-ième jour, périodes de 1 à 120 mois.
- Interface du panneau en français et en anglais (détection automatique, sélecteur), système de traduction extensible (`src/i18n/`).
- Calendrier imprimé en 6 langues avec 4 formats de jours, noms personnalisés.
- Jours fériés de 10 pays (moteur de règles fixes, mobiles, hégiriennes, reports US), observances chrétiennes, phases lunaires (Meeus), événements personnalisés avec import/export CSV et JSON.
- Mise en page : grille, liste/agenda, linéaire ; colonnes × lignes libres ; espacements, marges, alignements, titres, notes, 6 semaines uniformes, cases carrées.
- Graphisme : fonds, bandes, filets, contours, séparateurs, coins arrondis, semaines alternées, marqueurs, transparence.
- 37 modèles en 15 catégories ; modèles personnels.
- Rendu Photoshop par `batchPlay` groupé, une étape d'historique, annulation, progression, polices de repli, repères.
- Cibles : nouveau document, document actif, sélection ; proportions conservées ou remplissage.
- Imprimerie : A6–A0, personnalisé, 4 unités, ppp, RVB/CMJN, fonds perdus, traits de coupe, zone de sécurité, 1 document par mois, chevalet recto-verso.
- Export en série PSD/PNG/JPEG/PDF, nommage automatique, sans écrasement.
- Mémorisation XMP ; remplacement de l'année et mise à jour des styles d'un calendrier existant.
- Panneau : 8 sections, aperçu zoomable et paginé, thème Photoshop/clair/sombre, préférences persistantes, sauvegarde/restauration, autodiagnostic.
- 85 tests automatisés (dont émulateur de Photoshop, dates de référence 1583–2600, traductions), package `.ccx`, documentation, CI GitHub Actions.

## À faire en priorité

1. Validation réelle sous Windows : **faite** pour la 1.4.1 (fonctionnement général, par le mainteneur). Étendre aux options peu utilisées et aux autres versions de Photoshop avec le banc d’essai intégré.
2. Mesurer les temps de génération réels (annuel, 12 documents, 120 mois détaillé).
3. Recouper les jours fériés avec les textes officiels (8 pays non vérifiés, voir [docs/HOLIDAYS.md](docs/HOLIDAYS.md)).
4. Essai sur macOS.

## Pistes d'amélioration

- Mesure réelle des polices (via un calque témoin) pour la taille automatique.
- Traits de coupe en couleur de repérage.
- Quartiers de lune en demi-disque exact (tracé vectoriel).
- Langues supplémentaires (lingala, kikongo, swahili…) : ajouter une entrée dans `src/engine/locales.ts`.
- Signature du package via Adobe Developer Distribution.
