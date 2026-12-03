/**
 * English translation of the GIR Calendar Pro panel.
 * Key = French source text used in the code; value = English text.
 * Keep `{0}`, `{1}`… placeholders and leading/trailing spaces exactly as in the key.
 * Check completeness with `node scripts/i18n-keys.mjs en` (also enforced by `npm test`).
 */
export const EN: Readonly<Record<string, string>> = {
  // ---------------------------------------------------------------- Events import
  "Ligne {0} ignorée : « {1} »": "Line {0} skipped: “{1}”",
  "JSON invalide : {0}": "Invalid JSON: {0}",
  "Le fichier doit contenir un tableau d’événements.": "The file must contain an array of events.",

  // ---------------------------------------------------------------- Holiday data
  "officiel": "official",
  "recoupé": "cross-checked",
  "non vérifié": "not verified",
  "République du Congo (Brazzaville)": "Republic of the Congo (Brazzaville)",
  "République démocratique du Congo": "Democratic Republic of the Congo",
  "Cameroun": "Cameroon",
  "Gabon": "Gabon",
  "Côte d'Ivoire": "Côte d’Ivoire",
  "Sénégal": "Senegal",
  "France": "France",
  "Belgique": "Belgium",
  "Canada (jours fériés fédéraux)": "Canada (federal holidays)",
  "États-Unis (jours fériés fédéraux)": "United States (federal holidays)",

  // ---------------------------------------------------------------- Start-up
  "GIR Calendar Pro n’a pas pu démarrer : {0}": "GIR Calendar Pro could not start: {0}",

  // ---------------------------------------------------------------- Template categories
  "Minimaliste": "Minimalist",
  "Corporate": "Corporate",
  "Institutionnel": "Institutional",
  "Élégant": "Elegant",
  "Moderne": "Modern",
  "Classique": "Classic",
  "Monochrome": "Monochrome",
  "Publicitaire": "Promotional",
  "Compact": "Compact",
  "Avec cases": "Boxed",
  "Sans bordures": "Borderless",
  "Linéaire": "Linear",
  "Week-ends colorés": "Coloured weekends",
  "Avec notes": "With notes",
  "Annuel": "Yearly",
  "Modèle importé": "Imported template",

  // ---------------------------------------------------------------- Misc
  "oui": "yes",
  "NON": "NO",
  "Autodiagnostic": "Self-test",
  "C": "C",
  "M": "M",
  "J": "Y",
  "N": "K",
  "Lun": "Mon",
  "Dim": "Sun",
  "Sam": "Sat",
  "Lu": "Mo",
  "L": "M",
  "Lignes": "Rows",
  "Mois": "Months",
  "Jours": "Days",
  "Lu Ma Me": "Mo Tu We",
  "S1 S2 S53": "W1 W2 W53",
  "RVB": "RGB",
  "CMJN": "CMYK",
  "MAJUSCULES": "UPPERCASE",
  "minuscules": "lowercase",
  "po": "in",
  "ppp": "ppi",
  "⚠ Jours fériés non vérifiés officiellement : {0}. Contrôlez ces dates avant impression.": "⚠ Public holidays not officially verified: {0}. Check these dates before printing.",
  "pas à pas (REPLI)": "step by step (FALLBACK)",
  "pas à pas (repli)": "step by step (fallback)",
  "{0} fermé(s) !": "{0} closed!",
  " · {0} ligne(s) ignorée(s) : {1}": " · {0} line(s) skipped: {1}",

  // ---------------------------------------------------------------- Panel, messages
  "9 jours fériés selon la loi n° 2/94 (liste recoupée : CongoPaie, Mokili, Les Échos du Congo ; texte de l’article 1er non consulté). Le 28 novembre (Proclamation de la République) n’y figure pas : il est classé « journée non chômée ». Des jours supplémentaires peuvent être déclarés chômés par arrêté du ministre du Travail (ex. 2 mai 2025, 2 janvier 2026) : à ajouter en dates personnalisées. Pas de report légal d’un férié tombant un dimanche.":
    "9 public holidays under law no. 2/94 (list cross-checked with CongoPaie, Mokili and Les Échos du Congo; text of article 1 not consulted). 28 November (Proclamation of the Republic) is not included: it is a commemorative working day. Additional days off may be declared by order of the Minister of Labour (e.g. 2 May 2025, 2 January 2026): add them as custom dates. No legal substitute day when a holiday falls on a Sunday.",
  "Art. 2 : un jour férié qui coïncide avec un dimanche est pris le jour précédent (samedi). Le 2 août (Genocost) est une journée nationale de commémoration, non fériée selon l’ordonnance.":
    "Art. 2: a holiday falling on a Sunday is observed on the previous day (Saturday). 2 August (Genocost) is a national day of remembrance, not a public holiday under the ordinance.",
  "La Journée de la Libération (30 août) a été instituée en 2024 ; confirmer chaque année.":
    "Liberation Day (30 August) was established in 2024; confirm every year.",
  "Hors jours spécifiques Alsace-Moselle (Vendredi saint, 26 décembre) et outre-mer.":
    "Excludes days specific to Alsace-Moselle (Good Friday, 26 December) and overseas territories.",
  "Les jours fériés provinciaux (ex. Fête nationale du Québec) varient : les ajouter en dates personnalisées.":
    "Provincial holidays (e.g. Quebec’s Fête nationale) vary: add them as custom dates.",
  "La zone utile est nulle : les marges (et le bloc année) occupent toute la page.":
    "No usable area: the margins (and the year block) take up the whole page.",
  "Cases de dimension nulle ou négative : réduisez les espacements entre cases, entre semaines ou entre mois, ou le nombre de mois par page.":
    "Cells have zero or negative size: reduce the gaps between cells, weeks or months, or the number of months per page.",
  "Les dates (« 28 ») sont plus larges que les cases ({0} px pour {1} px) : elles se chevaucheront.":
    "Dates (“28”) are wider than the cells ({0} px for {1} px): they will overlap.",
  "Les dates sont plus hautes que les cases : réduisez la taille des dates ou activez la taille automatique.":
    "Dates are taller than the cells: reduce the date size or turn on auto size.",
  "Texte de {0} pt (« {1} ») : illisible une fois imprimé.":
    "{0} pt text (“{1}”): unreadable once printed.",
  "Plus petit texte : {0} pt (« {1} ») — à vérifier sur épreuve.":
    "Smallest text: {0} pt (“{1}”) — check on a proof.",
  "{0} texte(s) dépassent du format fini (ex. « {1} »).":
    "{0} text(s) extend beyond the trim size (e.g. “{1}”).",
  "{0} texte(s) entrent dans la marge de sécurité de {1} mm (risque de coupe).":
    "{0} text(s) enter the {1} mm safety margin (may be trimmed).",
  "Document de {0} × {1} px : Photoshop est limité à {2} px par côté. Réduisez le format ou la résolution.":
    "{0} × {1} px document: Photoshop is limited to {2} px per side. Reduce the size or the resolution.",
  "Document de {0} × {1} px : au-delà de 30 000 px, l'enregistrement se fera en PSB (grand format), pas en PSD.":
    "{0} × {1} px document: above 30,000 px it will be saved as PSB (large document format), not PSD.",
  "Document de {0} mégapixels : génération et enregistrement très lourds en mémoire.":
    "{0}-megapixel document: generating and saving will use a lot of memory.",
  "Résolution de {0} ppp : faible pour l’impression offset (300 ppp recommandés ; acceptable seulement pour un grand format vu de loin).":
    "{0} ppi resolution: low for offset printing (300 ppi recommended; only acceptable for large formats viewed from a distance).",
  "Les marges sont plus grandes que la page.":
    "The margins are larger than the page.",
  "Les marges occupent plus de 60 % de la page.":
    "The margins take up more than 60% of the page.",
  "Traits de coupe sans fond perdu : prévoyez au moins 2 à 3 mm de fond perdu.":
    "Crop marks without bleed: allow at least 2 to 3 mm of bleed.",
  "Les espacements entre mois occupent plus de la moitié de la zone utile.":
    "The gaps between months take up more than half of the usable area.",
  "Mise en page impossible : {0}":
    "Layout failed: {0}",
  "Air":
    "Air",
  "Grille 3×4 très aérée, chiffres fins alignés à gauche, aucun filet.":
    "Very airy 3×4 grid, thin left-aligned numbers, no rules.",
  "Point":
    "Dot",
  "Paysage 4×3, fériés marqués d’un disque plein, initiales des jours.":
    "4×3 landscape, holidays marked with a solid dot, day initials.",
  "Suisse":
    "Swiss",
  "Typographie suisse : titres à gauche, numéros de semaine, filets horizontaux fins.":
    "Swiss typography: left-aligned titles, week numbers, thin horizontal rules.",
  "Bandeau entreprise":
    "Corporate banner",
  "Bandeau de titre coloré par mois, cases fines, week-ends grisés.":
    "Coloured title band per month, fine cells, grey weekends.",
  "Espace logo":
    "Logo space",
  "Grand espace réservé en haut pour le logo et le slogan, calendrier 4×3 en bas.":
    "Large space at the top for a logo and tagline, 4×3 calendar below.",
  "Bicolore":
    "Two-tone",
  "Jours de semaine sur bande grise, dimanches en couleur d’accent, chiffres à droite.":
    "Weekdays on a grey band, Sundays in the accent colour, right-aligned numbers.",
  "République":
    "Republic",
  "Sobre et lisible : cases encadrées, fériés en gras, numéros de semaine, noms d’événements.":
    "Plain and legible: boxed cells, bold holidays, week numbers, event names.",
  "Administration":
    "Administration",
  "Paysage 6×2, titres en bas de mois, filets verticaux, langue de l’administration.":
    "6×2 landscape, titles below each month, vertical rules, administrative style.",
  "Sérif élégant":
    "Elegant serif",
  "Didone et italique, grands interlettrages, chiffres centrés sans cadre.":
    "Didone and italic, wide tracking, centred numbers without frames.",
  "Or et noir":
    "Gold and black",
  "Fond noir, filets or, mois en capitales espacées.":
    "Black background, gold rules, months in spaced capitals.",
  "Faire-part":
    "Announcement",
  "Carré, un mois par page, cercles fins autour des dates importantes.":
    "Square, one month per page, thin circles around important dates.",
  "Gras moderne":
    "Modern bold",
  "Chiffres très gras alignés en haut à gauche, cases arrondies colorées.":
    "Extra-bold numbers at the top left, coloured rounded cells.",
  "Code":
    "Code",
  "Police à chasse fixe, semaine commençant dimanche, numéros de semaine.":
    "Monospaced font, weeks starting on Sunday, week numbers.",
  "Colonnes":
    "Columns",
  "6×2 paysage, titre à gauche en bandeau vertical, cases carrées.":
    "6×2 landscape, title on a vertical band at the left, square cells.",
  "Grille classique":
    "Classic grid",
  "Grille complète, jours adjacents grisés, semaines de 6 lignes.":
    "Full grid, greyed adjacent days, 6-row weeks.",
  "Almanach":
    "Almanac",
  "Agenda en liste : un mois par colonne, noms des jours, fêtes en toutes lettres.":
    "List agenda: one month per column, day names, holidays written out.",
  "Encre":
    "Ink",
  "Noir pur, contrastes par la graisse uniquement (impression 1 couleur).":
    "Pure black, contrast through weight only (1-colour printing).",
  "Négatif":
    "Negative",
  "Blanc sur noir, 2×6, grands mois.":
    "White on black, 2×6, large months.",
  "Affiche publicitaire":
    "Promotional poster",
  "A3 portrait, moitié haute libre pour le visuel, calendrier 6×2 compact en bas.":
    "A3 portrait, top half free for artwork, compact 6×2 calendar below.",
  "Bande promo":
    "Promo strip",
  "Format bannière horizontale 12×1, idéal pour bas de flyer.":
    "12×1 horizontal banner, ideal for the bottom of a flyer.",
  "Calendrier de poche":
    "Pocket calendar",
  "Format carte 85×55 mm, année complète 4×3, recto publicitaire libre.":
    "85×55 mm card, full year 4×3, front free for advertising.",
  "Compact A5":
    "Compact A5",
  "A5, 3×4 serré, jours en initiales, sans espaces.":
    "A5, tight 3×4, day initials, no gaps.",
  "Trimestriel":
    "Quarterly",
  "Trois mois par page (1×3), quatre pages, notes à droite.":
    "Three months per page (1×3), four pages, notes on the right.",
  "Planning à cases":
    "Box planner",
  "Un mois par page, grandes cases encadrées pour écrire, chiffre en haut à gauche.":
    "One month per page, large boxed cells to write in, number at the top left.",
  "Cases arrondies":
    "Rounded cells",
  "Cases arrondies espacées, fond pastel, chiffres centrés.":
    "Spaced rounded cells, pastel background, centred numbers.",
  "Flottant":
    "Floating",
  "Sans aucun filet ni fond, titres en bas, alignement à droite.":
    "No rules or backgrounds, titles below, right-aligned.",
  "Transparent":
    "Transparent",
  "Fond transparent, pour superposition sur une photo (texte blanc).":
    "Transparent background, to overlay on a photo (white text).",
  "Année linéaire":
    "Linear year",
  "Douze lignes de 31 jours, A3 paysage, initiales au-dessus des dates.":
    "Twelve rows of 31 days, A3 landscape, initials above the dates.",
  "Planning mural":
    "Wall planner",
  "A1 paysage, lignes de mois avec cases encadrées pour planning d’équipe.":
    "A1 landscape, month rows with boxed cells for team planning.",
  "Colonnes week-end":
    "Weekend columns",
  "Colonnes du samedi et du dimanche entièrement colorées.":
    "Saturday and Sunday columns fully coloured.",
  "Dimanche d’abord":
    "Sunday first",
  "Semaine commençant le dimanche (usage nord-américain), anglais, week-ends bleus.":
    "Weeks starting on Sunday (North American style), English, blue weekends.",
  "Notes lignées":
    "Lined notes",
  "2×6 avec quatre lignes de notes sous chaque mois.":
    "2×6 with four note lines under each month.",
  "Sous-main":
    "Desk pad",
  "A3 paysage un mois par page, grande zone de notes à côté du mois.":
    "A3 landscape, one month per page, large notes area beside the month.",
  "Chevalet de bureau":
    "Desk easel",
  "Chevalet 210×100 mm recto-verso, un mois par feuillet, phases de lune.":
    "210×100 mm double-sided easel, one month per leaf, moon phases.",
  "Annuel compact":
    "Compact year",
  "Année complète sur A4 paysage 6×2, très dense.":
    "Full year on A4 landscape 6×2, very dense.",
  "Deux ans":
    "Two years",
  "24 mois en 6×4 sur A3, année dans chaque titre.":
    "24 months in 6×4 on A3, year in every title.",
  "Année scolaire":
    "School year",
  "Septembre à août (12 mois), 4×3, numéros de semaine.":
    "September to August (12 months), 4×3, week numbers.",
  "Aperçu ↔ Photoshop : calque « {0} » introuvable":
    "Preview ↔ Photoshop: layer “{0}” not found",
  "Aperçu ↔ Photoshop « {0} » : écart horizontal {1} px (tolérance {2} px)":
    "Preview ↔ Photoshop “{0}”: horizontal offset {1} px (tolerance {2} px)",
  "Aperçu ↔ Photoshop « {0} » : écart vertical {1} px (tolérance {2} px)":
    "Preview ↔ Photoshop “{0}”: vertical offset {1} px (tolerance {2} px)",
  "Typographie « {0} » : {1} pt obtenu, {2} pt attendu":
    "Typography “{0}”: {1} pt obtained, {2} pt expected",
  "Police « {0} » : {1} (demandée : {2})":
    "Font “{0}”: {1} (requested: {2})",
  "Typographie « {0} » illisible : {1}":
    "Typography “{0}” unreadable: {1}",
  "Photoshop {0} · UXP {1} · {2} document(s) ouvert(s) par l’utilisateur":
    "Photoshop {0} · UXP {1} · {2} document(s) opened by the user",
  "Thème de l’interface Photoshop : {0}":
    "Photoshop interface theme: {0}",
  "Génération {0} mois (A4, standard)":
    "Generating {0} month(s) (A4, standard)",
  "{0} calques en {1} ({2} calques/s) · méthode {3}":
    "{0} layers in {1} ({2} layers/s) · method {3}",
  "Structure : {0} groupe(s) de mois sur {1} attendu(s)":
    "Structure: {0} month group(s) out of {1} expected",
  "Annulation de la génération : {0} document fermé":
    "Undo generation: {0} document closed",
  "Mode {0} 12 mois":
    "{0} mode, 12 months",
  "{0} calques en {1} ({2} calques/s)":
    "{0} layers in {1} ({2} layers/s)",
  "CMJN + recto-verso + exports PSD/JPEG/PNG/PDF":
    "CMYK + double-sided + PSD/JPEG/PNG/PDF exports",
  "{0} documents (2 mois × recto/verso) en {1}":
    "{0} documents (2 months × front/back) in {1}",
  "{0} fichiers exportés sur 16 attendus":
    "{0} files exported out of 16 expected",
  "Fichiers non vides : {0}/{1}":
    "Non-empty files: {0}/{1}",
  "Documents fermés après export, historique clôturé sans erreur":
    "Documents closed after export, history closed without error",
  "Annulation pendant une génération de 12 documents":
    "Cancelling during a 12-document generation",
  "Génération terminée avant l’annulation ({0}) : test non concluant, documents refermés.":
    "Generation finished before cancellation ({0}): inconclusive test, documents closed.",
  "Interrompue : {0}":
    "Interrupted: {0}",
  "Documents restants après annulation : {0}":
    "Documents left after cancellation: {0}",
  "Mise à jour d’un calendrier (changement d’année)":
    "Updating a calendar (change of year)",
  "Banc d’essai — activation":
    "Test bench — activation",
  "calendrier non mémorisé dans le document (XMP)":
    "calendar not stored in the document (XMP)",
  "Ancienne version conservée et masquée : {0}":
    "Previous version kept and hidden: {0}",
  "Nouvelle version générée en {0}":
    "New version generated in {0}",
  "Banc d’essai — fermeture":
    "Test bench — closing",
  "Annulation avec document modifié après génération":
    "Undo with a document modified after generation",
  "Banc d’essai — retouche":
    "Test bench — edit",
  "Document modifié laissé ouvert : {0}":
    "Modified document left open: {0}",
  "Insertion dans un document existant + annulation":
    "Insert into an existing document + undo",
  "Banc d’essai — document témoin":
    "Test bench — control document",
  "Calendrier retiré : {0} · calque témoin intact : {1}":
    "Calendar removed: {0} · control layer intact: {1}",
  "Documents de l’utilisateur intacts : {0}":
    "User documents intact: {0}",
  "Documents temporaires restants : {0}":
    "Temporary documents left: {0}",
  "Banc d’essai terminé en {0} : {1} réussi(s), {2} échec(s).":
    "Test bench finished in {0}: {1} passed, {2} failed.",
  "Photoshop a refusé le préréglage PDF « {0} » : aucun PDF n'a été enregistré. Indiquez le nom exact d'un préréglage existant (Édition › Paramètres prédéfinis Adobe PDF) ou laissez le champ vide pour utiliser les réglages par défaut de Photoshop.":
    "Photoshop rejected the PDF preset “{0}”: no PDF was saved. Enter the exact name of an existing preset (Edit › Adobe PDF Presets) or leave the field empty to use Photoshop’s default settings.",
  "Enregistrement {0} de « {1} » impossible : {2}":
    "Could not save {0} “{1}”: {2}",
  "GIR Calendar Pro — {0} %":
    "GIR Calendar Pro — {0}%",
  "Le calendrier est généré mais n’a pas pu être mémorisé dans le document : la mise à jour automatique (année, styles) ne sera pas disponible pour celui-ci.":
    "The calendar was generated but could not be stored in the document: automatic updates (year, styles) will not be available for it.",
  "GIR Calendar Pro — génération":
    "GIR Calendar Pro — generation",
  "GIR Calendar Pro — {0}":
    "GIR Calendar Pro — {0}",
  "Aucun document ouvert : ouvrez un document ou choisissez « Nouveau document ».":
    "No open document: open a document or choose “New document”.",
  "Aucune sélection active : tracez une sélection rectangulaire dans le document, puis relancez.":
    "No active selection: draw a rectangular selection in the document, then try again.",
  "GIR Calendar Pro — insertion":
    "GIR Calendar Pro — insert",
  "{0} calendriers ont été insérés ; seul le premier est visible (les autres sont masqués dans le panneau Calques).":
    "{0} calendars were inserted; only the first one is visible (the others are hidden in the Layers panel).",
  "GIR Calendar Pro — fermeture des documents exportés":
    "GIR Calendar Pro — closing exported documents",
  "Un document exporté n’a pas pu être fermé.":
    "An exported document could not be closed.",
  "La méthode rapide a été abandonnée pour cette version de Photoshop : génération pas à pas (plus lente). Merci de le signaler.":
    "The fast method was dropped for this Photoshop version: step-by-step generation (slower). Please report it.",
  "Polices introuvables, remplacées par Arial : {0}.":
    "Fonts not found, replaced with Arial: {0}.",
  "GIR Calendar Pro — annulation de la génération":
    "GIR Calendar Pro — undo generation",
  "document {0}":
    "document {0}",
  "GIR Calendar Pro — annulation":
    "GIR Calendar Pro — undo",
  "GIR Calendar Pro — mise à jour":
    "GIR Calendar Pro — update",
  "Aucun document ouvert.":
    "No open document.",
  "Ce calendrier n’est pas reconnu (métadonnées absentes).":
    "This calendar is not recognised (metadata missing).",
  "Les dimensions de page ont changé : le calendrier a été mis à l’échelle dans le document existant.":
    "The page size has changed: the calendar was scaled into the existing document.",
  "{0} — version précédente (masquée)":
    "{0} — previous version (hidden)",
  "Le calendrier mis à jour a été placé en haut de la pile des calques.":
    "The updated calendar was placed at the top of the layer stack.",
  "L’ancienne version est conservée, masquée, sous le nom « {0} » : vos retouches manuelles y sont intactes. Supprimez-la quand vous n’en avez plus besoin.":
    "The previous version is kept, hidden, as “{0}”: your manual edits are intact there. Delete it when you no longer need it.",
  "Photoshop {0} — UXP {1}":
    "Photoshop {0} — UXP {1}",
  "✔ {0} éléments créés en {1} ms · {2} appels · méthode {3}":
    "✔ {0} items created in {1} ms · {2} calls · method {3}",
  "{0} Taille du texte : attendu {1} pt, obtenu {2} pt":
    "{0} Text size: expected {1} pt, obtained {2} pt",
  "✖ Calque « Année » introuvable":
    "✖ Layer “Année” (year) not found",
  "{0} Historique en une seule étape ({1} états)":
    "{0} History in a single step ({1} states)",
  "✔ Écriture des métadonnées XMP":
    "✔ XMP metadata written",
  "GIR Calendar Pro — autodiagnostic":
    "GIR Calendar Pro — self-test",
  "Écriture des métadonnées impossible : {0}":
    "Could not write metadata: {0}",
  "{0} : nom « {1} »":
    "{0}: name “{1}”",
  "{0} : {1} éléments au lieu de {2}":
    "{0}: {1} items instead of {2}",
  "Génération annulée par l’utilisateur.":
    "Generation cancelled by the user.",
  "Photoshop a refusé l’opération « {0} »{1} (code {2}).":
    "Photoshop rejected the operation “{0}”{1} (code {2}).",
  "Impossible de créer le groupe « {0} ».":
    "Could not create the group “{0}”.",
  "Impossible de créer le groupe du calendrier.":
    "Could not create the calendar group.",
  "les nouveaux calques ne se rangent pas dans le groupe sélectionné":
    "new layers are not placed inside the selected group",
  "Création des calques":
    "Creating layers",
  "groupe racine introuvable":
    "root group not found",
  "{0} introuvable":
    "{0} not found",
  "Vérification":
    "Checking",
  "structure inattendue ({0})":
    "unexpected structure ({0})",
  "erreur Photoshop ({0})":
    "Photoshop error ({0})",
  "Choisir une couleur":
    "Choose a colour",
  "Hexadécimal (RVB)":
    "Hexadecimal (RGB)",
  "CMJN (valeurs exactes en document CMJN)":
    "CMYK (exact values in CMYK documents)",
  "Nuancier":
    "Swatches",
  "Récentes":
    "Recent",
  "Choisir la police":
    "Choose a font",
  "non installée":
    "not installed",
  "Rechercher parmi {0} polices…":
    "Search {0} fonts…",
  "Nom PostScript (ex. ArialMT)":
    "PostScript name (e.g. ArialMT)",
  "Aucune police trouvée.":
    "No font found.",
  "Liste des polices indisponible : saisissez le nom PostScript puis Entrée.":
    "Font list unavailable: type the PostScript name, then press Enter.",
  "Année":
    "Year",
  "Période":
    "Period",
  "Orientation":
    "Orientation",
  "Format":
    "Size",
  "Imprimerie":
    "Print",
  "Calendrier":
    "Calendar",
  "Disposition":
    "Layout",
  "Événements":
    "Events",
  "Affichage":
    "Display",
  "Couleurs":
    "Colours",
  "Export":
    "Export",
  "année":
    "year",
  "mois":
    "months",
  "jours":
    "days",
  "dates":
    "dates",
  "samedis":
    "Saturdays",
  "dimanches":
    "Sundays",
  "fériés":
    "holidays",
  "semaines":
    "weeks",
  "voisins":
    "adjacent days",
  "événements":
    "events",
  "Typographie · {0}":
    "Typography · {0}",
  "Modification":
    "Change",
  "Annulé : {0}":
    "Undone: {0}",
  "Rétabli : {0}":
    "Redone: {0}",
  "État précédent restauré.":
    "Previous state restored.",
  "Annuler : {0} (Ctrl/Cmd + Z)":
    "Undo: {0} (Ctrl/Cmd + Z)",
  "Rien à annuler":
    "Nothing to undo",
  "Rétablir : {0} (Ctrl/Cmd + Maj + Z)":
    "Redo: {0} (Ctrl/Cmd + Shift + Z)",
  "Rien à rétablir":
    "Nothing to redo",
  "il y a {0} s":
    "{0} s ago",
  "il y a {0} min":
    "{0} min ago",
  "il y a {0} h":
    "{0} h ago",
  " État actuel":
    " Current state",
  "Revenir à l’état avant cette modification":
    "Go back to the state before this change",
  "Aucune modification depuis l’ouverture du panneau.":
    "No changes since the panel was opened.",
  "Historique des réglages — cliquez sur une étape pour revenir juste avant":
    "Settings history — click a step to go back to just before it",
  "{0} étape(s) annulée(s) : Rétablir (Ctrl/Cmd + Maj + Z) pour les retrouver.":
    "{0} step(s) undone: Redo (Ctrl/Cmd + Shift + Z) to get them back.",
  "nouveau document":
    "new document",
  "document actif":
    "active document",
  "sélection active":
    "active selection",
  "Prêt · {0}":
    "Ready · {0}",
  "Génération annulée : aucune modification n’a été conservée.":
    "Generation cancelled: no changes were kept.",
  "Photoshop est occupé (une boîte de dialogue ou un outil est actif). Terminez l’action en cours puis réessayez.":
    "Photoshop is busy (a dialog or tool is active). Finish the current action, then try again.",
  "{0} Photoshop a refusé une commande dans ce contexte : fermez les boîtes de dialogue, validez la transformation en cours, puis réessayez.":
    "{0} Photoshop rejected a command in this context: close any dialogs, commit the current transformation, then try again.",
  "≈ {0} calques":
    "≈ {0} layers",
  "Perso":
    "Custom",
  "{0} ppp":
    "{0} ppi",
  "{0} doc.":
    "{0} doc.",
  "rapide":
    "fast",
  "standard":
    "standard",
  "détaillé":
    "detailed",
  "Aperçu impossible : {0}":
    "Preview failed: {0}",
  "Disposition personnalisée":
    "Custom layout",
  "{0} colonne(s) × {1} ligne(s)":
    "{0} column(s) × {1} row(s)",
  "Disposition {0}×{1}":
    "Layout {0}×{1}",
  "Ordre de lecture":
    "Reading order",
  "Gauche → droite, puis ligne suivante":
    "Left → right, then next row",
  "Haut → bas, puis colonne suivante":
    "Top → bottom, then next column",
  "Structure":
    "Structure",
  "Grille":
    "Grid",
  "Un mois en grille de semaines":
    "One month as a grid of weeks",
  "Agenda":
    "Agenda",
  "Un jour par ligne, avec lignes d’écriture":
    "One day per line, with writing lines",
  "Une ligne de 31 jours par mois":
    "One row of 31 days per month",
  "Mois sur la page":
    "Months on the page",
  "Langue":
    "Language",
  "Début":
    "Start",
  "Premier mois du calendrier":
    "First month of the calendar",
  "Semaine":
    "Week",
  "La semaine commence le lundi (ISO)":
    "Weeks start on Monday (ISO)",
  "La semaine commence le dimanche":
    "Weeks start on Sunday",
  "La semaine commence le samedi":
    "Weeks start on Saturday",
  "Noms des jours":
    "Day names",
  "Lundi":
    "Monday",
  "Espacements":
    "Spacing",
  "Mois ↔":
    "Months ↔",
  "Espace horizontal entre les mois":
    "Horizontal space between months",
  "Mois ↕":
    "Months ↕",
  "Espace vertical entre les mois":
    "Vertical space between months",
  "Cases ↔":
    "Cells ↔",
  "Espace horizontal entre les cases":
    "Horizontal space between cells",
  "Cases ↕":
    "Cells ↕",
  "Espace vertical entre les cases":
    "Vertical space between cells",
  "Chiffres":
    "Numbers",
  "Alignement":
    "Alignment",
  "Aligner à gauche":
    "Align left",
  "Centrer":
    "Centre",
  "Aligner à droite":
    "Align right",
  "En haut de la case":
    "Top of the cell",
  "Au milieu":
    "Middle",
  "En bas":
    "Bottom",
  "Toujours 6 semaines":
    "Always 6 weeks",
  "Tous les mois ont la même hauteur":
    "All months have the same height",
  "Cases carrées":
    "Square cells",
  "Numéros de semaine ISO":
    "ISO week numbers",
  "Jours des mois voisins":
    "Days of adjacent months",
  "Week-ends mis en évidence":
    "Highlight weekends",
  "Titres et année":
    "Titles and year",
  "Afficher l’année":
    "Show the year",
  "Afficher les noms des mois":
    "Show month names",
  "Afficher les noms des jours":
    "Show day names",
  "Année dans le titre des mois":
    "Year in month titles",
  "Titre des mois":
    "Month title",
  "Haut":
    "Top",
  "Bas":
    "Bottom",
  "Gauche":
    "Left",
  "Bandeau":
    "Band",
  "Alignement titre":
    "Title alignment",
  "Masquée":
    "Hidden",
  "Alignement année":
    "Year alignment",
  "Hauteur titre":
    "Title height",
  "Hauteur jours":
    "Day names height",
  "Hauteur année":
    "Year height",
  "Préfixe sem.":
    "Week prefix",
  "Texte devant les numéros de semaine (ex. S, W, KW)":
    "Text before week numbers (e.g. W, S, KW)",
  "Notes et marges":
    "Notes and margins",
  "Zone de notes":
    "Notes area",
  "Nombre de lignes":
    "Number of lines",
  "Marge mois":
    "Month padding",
  "Marge case":
    "Cell padding",
  "Entre semaines":
    "Between weeks",
  "Noms personnalisés":
    "Custom names",
  "12 noms séparés par des virgules (vide = langue choisie)":
    "12 comma-separated names (empty = chosen language)",
  "7 noms, en commençant par dimanche (vide = langue choisie)":
    "7 names, starting with Sunday (empty = chosen language)",
  "Il faut exactement 12 noms de mois ({0} saisis).":
    "Exactly 12 month names are required ({0} entered).",
  "Il faut exactement 7 noms de jours ({0} saisis).":
    "Exactly 7 day names are required ({0} entered).",
  "Dates":
    "Dates",
  "Samedis":
    "Saturdays",
  "Dimanches":
    "Sundays",
  "Fériés":
    "Holidays",
  "Semaines":
    "Weeks",
  "Voisins":
    "Adjacent",
  "Janvier":
    "January",
  "Fête nationale":
    "National Day",
  "{0} pt":
    "{0} pt",
  "Élément":
    "Element",
  "Taille du texte":
    "Text size",
  "Interlettrage (millièmes de cadratin, comme Photoshop)":
    "Tracking (thousandths of an em, as in Photoshop)",
  "Interligne en % de la taille (0 = automatique)":
    "Leading as % of the size (0 = auto)",
  "Taille automatique":
    "Auto size",
  "Réduit le texte si la zone disponible est trop petite (la taille saisie est un maximum)":
    "Shrinks the text if the available area is too small (the size entered is a maximum)",
  "Casse":
    "Case",
  "Telle quelle":
    "As typed",
  "Initiales en capitale":
    "Title Case",
  "Centre":
    "Centre",
  "Droite":
    "Right",
  "Pour les dates, l’alignement se règle dans Disposition › Chiffres":
    "For dates, alignment is set in Layout › Numbers",
  "Couleur":
    "Colour",
  "Opacité":
    "Opacity",
  "Police sur toutes les dates":
    "Font on all dates",
  "Police appliquée aux dates, samedis, dimanches, fériés et jours voisins.":
    "Font applied to dates, Saturdays, Sundays, holidays and adjacent days.",
  "Copie la police de l’élément sélectionné sur toutes les dates":
    "Copies the selected element’s font to all dates",
  "Taille sur toutes les dates":
    "Size on all dates",
  "Taille appliquée à toutes les dates.":
    "Size applied to all dates.",
  "Les dates sont ancrées par l’alignement de paragraphe de Photoshop : l’alignement reste exact même avec des chiffres proportionnels.":
    "Dates are anchored with Photoshop paragraph alignment: alignment stays exact even with proportional figures.",
  "Rouge Congo":
    "Congo red",
  "Vert forêt":
    "Forest green",
  "Bleu institution":
    "Institutional blue",
  "Or":
    "Gold",
  "Orange":
    "Orange",
  "Violet":
    "Purple",
  "Gris pur":
    "Neutral grey",
  "Palette « {0} »":
    "Palette “{0}”",
  "Palette « {0} » appliquée.":
    "Palette “{0}” applied.",
  "Épaisseur":
    "Weight",
  "Palettes":
    "Palettes",
  "Fonds":
    "Backgrounds",
  "Page":
    "Page",
  "Cases":
    "Cells",
  "Week-ends":
    "Weekends",
  "Semaines alternées":
    "Alternate weeks",
  "Bande de titre":
    "Title band",
  "Bande des jours":
    "Day names band",
  "Document à fond transparent":
    "Transparent background document",
  "Nouveau document sans calque d’arrière-plan blanc":
    "New document without a white background layer",
  "Filets et bordures":
    "Rules and borders",
  "Filets horizontaux":
    "Horizontal rules",
  "Filets verticaux":
    "Vertical rules",
  "Contour des cases":
    "Cell outline",
  "Séparateurs de mois":
    "Month separators",
  "Lignes de notes":
    "Note lines",
  "Coins arrondis":
    "Rounded corners",
  "Mise en évidence":
    "Highlighting",
  "Jours fériés":
    "Public holidays",
  "Cercle ou encadré autour des jours fériés":
    "Circle or box around public holidays",
  "Forme":
    "Shape",
  "Cercle":
    "Circle",
  "Encadré":
    "Box",
  "Contour":
    "Outline",
  "Plein":
    "Filled",
  "Dates importantes":
    "Important dates",
  "Marqueur des dates personnalisées":
    "Marker for custom dates",
  "Couleurs en #RRGGBB ou en CMJN exact (saisie C, M, J, N dans le sélecteur). En document CMJN, préférez les valeurs CMJN.":
    "Colours as #RRGGBB or exact CMYK (enter C, M, Y, K in the picker). In CMYK documents, prefer CMYK values.",
  "Rechercher parmi {0} modèles…":
    "Search {0} templates…",
  "Tous":
    "All",
  "Favoris":
    "Favourites",
  "Mes modèles":
    "My templates",
  "Aucun favori : cliquez sur l’étoile d’un modèle.":
    "No favourites: click a template’s star.",
  "Aucun modèle.":
    "No templates.",
  "Retirer des favoris":
    "Remove from favourites",
  "Ajouter aux favoris":
    "Add to favourites",
  "Exporter ce modèle":
    "Export this template",
  "Supprimer ce modèle":
    "Delete this template",
  "Modèle « {0} » supprimé.":
    "Template “{0}” deleted.",
  "Catégorie…":
    "Category…",
  "Filtrer par catégorie":
    "Filter by category",
  "Conserver année, langue et fériés":
    "Keep year, language and holidays",
  "Appliquer un modèle ne change ni la période, ni la langue, ni les pays sélectionnés":
    "Applying a template changes neither the period, the language nor the selected countries",
  "Enregistrer le réglage actuel":
    "Save current settings",
  "Importer…":
    "Import…",
  "Importer un modèle .json":
    "Import a .json template",
  "Modèle « {0} »":
    "Template “{0}”",
  "Modèle « {0} » appliqué.":
    "Template “{0}” applied.",
  "Modèle exporté : {0}":
    "Template exported: {0}",
  "Export impossible : {0}":
    "Export failed: {0}",
  "Importé":
    "Imported",
  "Modèle « {0} » importé.":
    "Template “{0}” imported.",
  "Import impossible : {0}":
    "Import failed: {0}",
  "Modèle personnel":
    "Personal template",
  "Modèle « {0} » enregistré dans Mes modèles.":
    "Template “{0}” saved to My templates.",
  "Anniversaire":
    "Birthday",
  "Entreprise":
    "Company",
  "Religieux":
    "Religious",
  "Férié":
    "Holiday",
  "Lune":
    "Moon",
  "Vérification : {0}\nSource : {1}{2}":
    "Verification: {0}\nSource: {1}{2}",
  " · à vérifier":
    " · not verified",
  " · officiel":
    " · official",
  " · recoupé":
    " · cross-checked",
  "Aucune date personnalisée.":
    "No custom dates.",
  "Supprimer":
    "Delete",
  "AAAA-MM-JJ ou --MM-JJ":
    "YYYY-MM-DD or --MM-DD",
  "AAAA-MM-JJ : une seule fois · --MM-JJ : chaque année":
    "YYYY-MM-DD: once · --MM-DD: every year",
  "Nom de l’événement":
    "Event name",
  "Date invalide : utilisez AAAA-MM-JJ (ex. 2027-03-14) ou --MM-JJ pour une date annuelle, et un nom.":
    "Invalid date: use YYYY-MM-DD (e.g. 2027-03-14) or --MM-DD for a yearly date, and a name.",
  "« {0} » ajouté.":
    "“{0}” added.",
  "Afficher les jours fériés":
    "Show public holidays",
  "Fêtes à confirmer (calendrier lunaire)":
    "Holidays to be confirmed (lunar calendar)",
  "Fêtes musulmanes calculées (±1 à 2 jours) et dates récentes ; marquées * dans les noms":
    "Calculated Islamic holidays (±1 to 2 days) and recent dates; marked * in names",
  "Fêtes et journées non chômées":
    "Observances and working commemorations",
  "Pâques, Pentecôte, Rameaux, Cendres, et journées commémoratives non chômées (ex. 28 novembre au Congo, Genocost en RDC)":
    "Easter, Pentecost, Palm Sunday, Ash Wednesday, and commemorative working days (e.g. 28 November in the Congo, Genocost in the DRC)",
  "Noms dans les cases":
    "Names in cells",
  "Écrit le nom des fêtes et événements sous la date":
    "Writes holiday and event names below the date",
  "Données v{0}. RDC : comparée au texte officiel. Congo-Brazzaville : référence légale confirmée, liste recoupée. Autres pays : à vérifier. Les jours chômés ajoutés par arrêté ponctuel ne sont pas inclus. Survolez un pays pour voir la source.":
    "Data v{0}. DRC: compared with the official text. Congo-Brazzaville: legal reference confirmed, list cross-checked. Other countries: not verified. Days off added by one-off orders are not included. Hover over a country to see the source.",
  "Phases de la Lune":
    "Moon phases",
  "Méthode de J. Meeus (Astronomical Algorithms, chap. 49)":
    "J. Meeus method (Astronomical Algorithms, ch. 49)",
  "Fuseau horaire":
    "Time zone",
  "h UTC":
    "h UTC",
  "Brazzaville, Kinshasa, Libreville, Douala : +1 · Abidjan, Dakar : 0":
    "Brazzaville, Kinshasa, Libreville, Douala: +1 · Abidjan, Dakar: 0",
  "Dates personnalisées":
    "Custom dates",
  "Ajouter":
    "Add",
  "Importer CSV / JSON":
    "Import CSV / JSON",
  "{0} événement(s) importé(s){1}":
    "{0} event(s) imported{1}",
  "Exporter CSV":
    "Export CSV",
  "Exporté : {0}":
    "Exported: {0}",
  "CSV : une ligne par date, « date;nom;type;couleur » (type et couleur facultatifs).":
    "CSV: one line per date, “date;name;type;colour” (type and colour optional).",
  "Aucun dossier choisi":
    "No folder chosen",
  "Dossier…":
    "Folder…",
  "Qualité JPEG":
    "JPEG quality",
  "Préréglage PDF":
    "PDF preset",
  "Réglages par défaut":
    "Default settings",
  "Nom exact d’un préréglage Adobe PDF de Photoshop. Vide = réglages par défaut de Photoshop. Un nom inconnu arrête l’export avec un message (aucun repli silencieux).":
    "Exact name of a Photoshop Adobe PDF preset. Empty = Photoshop default settings. An unknown name stops the export with a message (no silent fallback).",
  "Préréglage Adobe PDF":
    "Adobe PDF preset",
  "Fermer les documents après export":
    "Close documents after export",
  "Les fichiers existants ne sont jamais écrasés : un suffixe (2), (3)… est ajouté. Nom automatique : GIR_Calendrier_ANNÉE_MM_Mois.":
    "Existing files are never overwritten: a suffix (2), (3)… is added. Automatic name: GIR_Calendrier_YEAR_MM_Month.",
  "Destination":
    "Destination",
  "Nouveau":
    "New",
  "Créer un ou plusieurs nouveaux documents":
    "Create one or more new documents",
  "Document":
    "Document",
  "Insérer dans le document actif, centré et à l’échelle":
    "Insert into the active document, centred and scaled",
  "Sélection":
    "Selection",
  "Insérer dans la sélection rectangulaire active":
    "Insert into the active rectangular selection",
  "Conserver les proportions":
    "Keep proportions",
  "Désactivé : la mise en page est recalculée pour remplir exactement la zone":
    "Off: the layout is recalculated to fill the area exactly",
  "Calques":
    "Layers",
  "Rapide":
    "Fast",
  "Une colonne de texte par jour de la semaine : très peu de calques":
    "One text column per weekday: very few layers",
  "Standard":
    "Standard",
  "Groupes ordinaires / samedis / dimanches / fériés":
    "Groups for weekdays / Saturdays / Sundays / holidays",
  "Détaillé":
    "Detailed",
  "Un calque par date":
    "One layer per date",
  "Largeur":
    "Width",
  "Hauteur":
    "Height",
  "Unité":
    "Unit",
  "Résolution":
    "Resolution",
  "Fond perdu":
    "Bleed",
  "Sécurité":
    "Safety",
  "Zone de sécurité (repère)":
    "Safe area (guide)",
  "Traits de coupe":
    "Crop marks",
  "Repères (coupe, fond perdu, sécurité)":
    "Guides (trim, bleed, safe area)",
  "Marges de la page":
    "Page margins",
  "Organisation":
    "Organisation",
  "Mois par document":
    "Months per document",
  "1 = un fichier par mois (calendrier mural, chevalet…)":
    "1 = one file per month (wall calendar, desk easel…)",
  "Chevalet recto-verso":
    "Double-sided desk easel",
  "Chaque mois est produit deux fois : recto et verso identiques":
    "Each month is produced twice: identical front and back",
  "Verso tête-bêche (180°)":
    "Back rotated 180°",
  "Exportation en série":
    "Batch export",
  "Calendriers du document actif":
    "Calendars in the active document",
  "Aucun calendrier GIR dans le document actif (cliquez sur Actualiser).":
    "No GIR calendar in the active document (click Refresh).",
  "Lecture impossible : {0}":
    "Could not read: {0}",
  "Sélectionnez d’abord un calendrier (Actualiser).":
    "Select a calendar first (Refresh).",
  "{0} terminé en {1} s.{2}":
    "{0} finished in {1} s.{2}",
  "Actualiser":
    "Refresh",
  "Nouvelle année":
    "New year",
  "Remplacer l’année":
    "Replace the year",
  "Changement d’année":
    "Change of year",
  "Appliquer les styles actuels":
    "Apply current styles",
  "Mise à jour des styles":
    "Style update",
  "Couleurs, typographie et graphisme du panneau":
    "Colours, typography and graphics from the panel",
  "Seul le groupe du calendrier est reconstruit, au même endroit. Les retouches faites à la main dans ce groupe sont remplacées ; les autres calques ne sont jamais modifiés.":
    "Only the calendar group is rebuilt, in the same place. Manual edits inside this group are replaced; other layers are never modified.",
  "Vérifie dans un document temporaire la création de textes, de formes, de groupes, l’historique et les métadonnées.":
    "Checks text, shape and group creation, history and metadata in a temporary document.",
  "Retour":
    "Back",
  "Préférences":
    "Preferences",
  "Apparence":
    "Appearance",
  "Langue de l’interface":
    "Interface language",
  "Automatique (langue du système)":
    "Automatic (system language)",
  "Langue des menus et des messages. Les noms des mois et des jours du calendrier se règlent dans Disposition › Calendrier.":
    "Language of menus and messages. Month and day names printed on the calendar are set in Layout › Calendar.",
  "Thème":
    "Theme",
  "Sombre":
    "Dark",
  "Clair":
    "Light",
  "Normale":
    "Normal",
  "Grande":
    "Large",
  "Très grande":
    "Extra large",
  "Réglages":
    "Settings",
  "Exporter les réglages…":
    "Export settings…",
  "Restaurer…":
    "Restore…",
  "Réinitialiser":
    "Reset",
  "Réinitialisation":
    "Reset",
  "Réglages réinitialisés. Annulable avec Ctrl/Cmd + Z.":
    "Settings reset. Undo with Ctrl/Cmd + Z.",
  "Diagnostic":
    "Diagnostics",
  "Lancer l’autodiagnostic":
    "Run self-test",
  "Diagnostic en cours…":
    "Running diagnostics…",
  "Banc d’essai complet":
    "Full test bench",
  "Exécute dans Photoshop les scénarios de validation : 1, 3, 6 et 12 mois, modes rapide et détaillé, CMJN, recto-verso, exports PSD/JPEG/PNG/PDF, annulation, mise à jour, insertion. Compare l’aperçu au résultat et mesure les temps. Utilise uniquement des documents temporaires (vos documents ne sont pas touchés). Durée : 1 à 5 minutes.":
    "Runs the validation scenarios in Photoshop: 1, 3, 6 and 12 months, fast and detailed modes, CMYK, double-sided, PSD/JPEG/PNG/PDF exports, undo, update, insert. Compares the preview with the result and measures timings. Uses temporary documents only (your documents are not touched). Takes 1 to 5 minutes.",
  "Raccourcis":
    "Shortcuts",
  "Ctrl/Cmd + Z : annuler un réglage · Ctrl/Cmd + Maj + Z : rétablir · Ctrl/Cmd + Entrée : générer · ↑/↓ dans un champ : ±1 pas (Maj : ±10) · glisser sur l’icône ou l’unité d’un champ : modifier la valeur · Échap : fermer une fenêtre.":
    "Ctrl/Cmd + Z: undo a setting · Ctrl/Cmd + Shift + Z: redo · Ctrl/Cmd + Enter: generate · ↑/↓ in a field: ±1 step (Shift: ±10) · drag a field’s icon or unit: change the value · Esc: close a pop-up.",
  "GIR Calendar Pro {0} — GIR COMMUNICATION. Fonctionne entièrement hors ligne.":
    "GIR Calendar Pro {0} — GIR COMMUNICATION. Works fully offline.",
  "Aucun banc d’essai lancé.":
    "No test bench run yet.",
  "Enregistrer le rapport…":
    "Save report…",
  "Rapport enregistré : {0}":
    "Report saved: {0}",
  "Lancer le banc d’essai":
    "Run test bench",
  "Le banc d’essai crée puis ferme des documents temporaires pendant 1 à 5 minutes. Cliquez de nouveau pour lancer.":
    "The test bench creates and closes temporary documents for 1 to 5 minutes. Click again to start.",
  "GIR Calendar Pro {0} — banc d’essai du {1}\n":
    "GIR Calendar Pro {0} — test bench of {1}\n",
  "Banc d’essai : {0} réussi(s), {1} échec(s).":
    "Test bench: {0} passed, {1} failed.",
  "✖ Interrompu : {0}\n":
    "✖ Interrupted: {0}\n",
  "Réglages exportés : {0}":
    "Settings exported: {0}",
  "Ce fichier ne contient pas de réglages GIR Calendar Pro.":
    "This file does not contain GIR Calendar Pro settings.",
  "Restauration des réglages":
    "Settings restore",
  "Réglages restaurés.":
    "Settings restored.",
  "Restauration impossible : {0}":
    "Restore failed: {0}",
  "Annuler la génération":
    "Undo generation",
  "fermer {0} document(s) créé(s) (sauf ceux modifiés depuis)":
    "close {0} created document(s) (except those modified since)",
  "retirer {0} calendrier(s) inséré(s)":
    "remove {0} inserted calendar(s)",
  " et ":
    " and ",
  "Confirmer : {0}":
    "Confirm: {0}",
  " {0} document(s) modifié(s) depuis la génération laissé(s) ouvert(s) pour ne rien perdre : {1}.":
    " {0} document(s) modified since generation left open so nothing is lost: {1}.",
  "Génération annulée : {0} document(s) fermé(s), {1} calendrier(s) retiré(s).{2}":
    "Generation undone: {0} document(s) closed, {1} calendar(s) removed.{2}",
  "Contrôle impossible : {0}":
    "Check failed: {0}",
  "{0} erreur(s)":
    "{0} error(s)",
  "{0} alerte(s)":
    "{0} warning(s)",
  "Prépresse OK":
    "Preflight OK",
  "Contrôle prépresse — cliquer pour le détail":
    "Preflight check — click for details",
  "Aucun problème détecté : dimensions, marges, espacements, cases, débordements et lisibilité sont conformes.":
    "No problems found: size, margins, spacing, cells, overflow and legibility are all fine.",
  "Contrôle prépresse":
    "Preflight check",
  "Génération impossible : {0}":
    "Cannot generate: {0}",
  "{0} alerte(s) prépresse. Cliquez de nouveau sur « Générer » pour continuer quand même.":
    "{0} preflight warning(s). Click “Generate” again to continue anyway.",
  "Préparation…":
    "Preparing…",
  "{0} calendrier(s) · {1} calques en {2} s ({3} calques/s)":
    "{0} calendar(s) · {1} layers in {2} s ({3} layers/s)",
  "{0} fichier(s) exporté(s)":
    "{0} file(s) exported",
  "Terminé : {0}.{1}":
    "Done: {0}.{1}",
  "Nom du modèle":
    "Template name",
  "Enregistrer le réglage actuel comme modèle":
    "Save current settings as a template",
  "Enregistrer":
    "Save",
  "Exporter tous les réglages…":
    "Export all settings…",
  "Restaurer des réglages…":
    "Restore settings…",
  "Période personnalisée":
    "Custom period",
  "Nombre de mois":
    "Number of months",
  "1 à 120 mois, sur plusieurs années":
    "1 to 120 months, across several years",
  "Exemples : année scolaire = septembre, 12 mois · 18 mois = juillet à décembre de l’année suivante.":
    "Examples: school year = September, 12 months · 18 months = July to December of the following year.",
  "Typo":
    "Type",
  "Modèles":
    "Templates",
  "Changement de langue possible après la génération en cours.":
    "The language can be changed once the current generation has finished.",
  "Enregistrer les réglages (modèle, export)":
    "Save settings (template, export)",
  "Annuler (Ctrl/Cmd + Z)":
    "Undo (Ctrl/Cmd + Z)",
  "Rétablir (Ctrl/Cmd + Maj + Z)":
    "Redo (Ctrl/Cmd + Shift + Z)",
  "Historique des réglages":
    "Settings history",
  "Taille du texte du panneau (Normale / Grande / Très grande)":
    "Panel text size (Normal / Large / Extra large)",
  "Taille du texte : {0}.":
    "Text size: {0}.",
  "normale":
    "normal",
  "grande":
    "large",
  "très grande":
    "extra large",
  "Année précédente":
    "Previous year",
  "Année suivante":
    "Next year",
  "{0} mois":
    "{0} months",
  "{0} mois à partir de janvier":
    "{0} months from January",
  "Période personnalisée : mois de départ et nombre de mois":
    "Custom period: start month and number of months",
  "Période : {0}, {1} mois":
    "Period: {0}, {1} months",
  "Portrait":
    "Portrait",
  "Paysage":
    "Landscape",
  "Carré":
    "Square",
  "ANNÉE":
    "YEAR",
  "MOIS":
    "MONTHS",
  "ORIENTATION":
    "ORIENTATION",
  "Page précédente":
    "Previous page",
  "Page suivante":
    "Next page",
  "Cliquer pour ajuster à la zone":
    "Click to fit",
  "Aperçu agrandi":
    "Enlarged preview",
  "Réduire l’aperçu":
    "Shrink preview",
  "Zoom arrière":
    "Zoom out",
  "Zoom avant":
    "Zoom in",
  "Ajuster à la zone":
    "Fit",
  "Générer le calendrier":
    "Generate calendar",
  "Ctrl/Cmd + Entrée":
    "Ctrl/Cmd + Enter",
  "Annuler":
    "Cancel",
  "Annulation demandée…":
    "Cancelling…",
  "Arrête la génération et retire tout ce qui a été créé":
    "Stops the generation and removes everything created",
  "Enregistrer les réglages":
    "Save settings",
  "Retire ce que la dernière génération a créé : documents du plugin fermés sans enregistrer, calendriers insérés supprimés":
    "Removes what the last generation created: plugin documents closed without saving, inserted calendars deleted",
  "Ajusté à la zone":
    "Fitted",
};
