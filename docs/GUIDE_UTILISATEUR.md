# GIR Calendar Pro — Guide utilisateur

*English: [USAGE.md](USAGE.md) · Installation : [INSTALL.fr.md](INSTALL.fr.md) · Jours fériés : [HOLIDAYS.md](HOLIDAYS.md)*

Le panneau se compose de trois zones :

- **Aperçu** (en haut) : rendu fidèle de la composition. Pointillés bleus = format fini. Flèches ‹ › : pages suivantes. Menu de zoom : *Ajuster*, 25 %, 50 %, 100 % (taille réelle à l'écran), 200 %. Sous l'aperçu : format, taille en pixels, nombre de documents, nombre approximatif de calques.
- **Sections** (au centre), décrites ci-dessous.
- **Génération** (en bas) : bouton *Générer le calendrier*, barre de progression, bouton *Annuler*, messages.

Tous les réglages sont mémorisés automatiquement.

## 1. Configuration

- **Année**, **Mois de départ**, **Durée** (1, 2, 3, 4, 6, 12, 18, 24 mois) ou **Nombre exact** (jusqu'à 120 mois, sur plusieurs années).
- **Langue** : français, anglais, portugais, espagnol, allemand, italien.
- **Premier jour** de la semaine.
- **Noms des jours** : Lundi… / Lun… / Lu… / L…
- **Affichage** : année, noms des mois, noms des jours, numéros de semaine ISO, jours des mois voisins, week-ends, année dans les titres.
- **Noms personnalisés** : 12 mois ou 7 jours séparés par des virgules (jours en commençant par dimanche).

Les années bissextiles (1900 non bissextile, 2000 bissextile…) et les semaines ISO 8601 sont calculées automatiquement.

## 2. Disposition

- **Type** : *Grille mensuelle*, *Liste / agenda* (un jour par ligne, avec lignes d'écriture), *Linéaire* (une ligne de 31 jours par mois).
- **Colonnes × lignes** : boutons 1×12, 12×1, 2×6, 6×2, 3×4, 4×3 ou valeurs libres. **Ordre de lecture** par lignes ou par colonnes.
- **Espacements** en mm : entre mois, entre cases, entre semaines, marges intérieures.
- **Alignement des chiffres** (horizontal et vertical), position et alignement du titre, position de l'année, hauteurs relatives.
- **Toujours 6 semaines** : tous les mois ont la même hauteur.
- **Zone de notes** sous chaque mois (hauteur et nombre de lignes).

## 3. Typographie

Choisir l'**élément** (année, noms des mois, noms des jours, dates, samedis, dimanches, fériés, numéros de semaine, jours voisins, noms des événements), puis : police (recherche parmi les polices installées), taille, opacité, taille automatique, couleur, interlettrage, interligne, alignement, casse.

L'alignement des dates utilise l'alignement de paragraphe de Photoshop : un « 1 » et un « 28 » alignés à droite partagent exactement le même bord droit, même avec une police à chiffres proportionnels.

## 4. Couleurs

Palettes rapides, puis chaque élément graphique s'active indépendamment : fonds (page, mois, cases, week-ends, semaines alternées, bandes de titre et de jours), filets, contours de cases, séparateurs, coins arrondis, marqueurs autour des fériés et des dates importantes (cercle ou encadré, plein ou contour), lignes de notes.

Couleurs : `#rrggbb` ou `cmyk(c,m,y,k)` (0–100). En document CMJN, préférez `cmyk()` pour des valeurs exactes.

## 5. Styles et modèles

37 modèles en 15 catégories. *Appliquer* remplace la composition ; l'option *Conserver l'année, la langue et les jours fériés actuels* garde ces réglages.
**Mes modèles** : *Enregistrer* le réglage courant, *Importer* un fichier `.json` (dont ceux du dossier `templates/`), *Exporter*, *Supprimer*.

## 6. Jours fériés

Chaque pays affiche son statut de vérification (*officiel*, *recoupé*, *non vérifié*). Les pays non vérifiés apparaissent en couleur d’alerte et, s’ils sont cochés, un message rappelle de contrôler les dates avant impression. Détail : [HOLIDAYS.md](HOLIDAYS.md).

- Cochez un ou plusieurs pays. Survolez un pays pour voir la source des données.
- *Fêtes à confirmer* : fêtes musulmanes calculées (calendrier hégirien tabulaire, ±1 à 2 jours) et dates instituées récemment. Elles portent un astérisque dans les noms d'événements.
- *Fêtes religieuses non chômées* : Pâques, Pentecôte, Rameaux, Cendres.
- **Phases lunaires** avec fuseau horaire (Brazzaville, Kinshasa, Libreville, Douala : +1 ; Abidjan, Dakar : 0).
- **Dates personnalisées** : `AAAA-MM-JJ` (une fois) ou `--MM-JJ` (chaque année). Import CSV (`date;nom;type;couleur`) ou JSON (`[{"date":…,"name":…}]`), export CSV.

**Vérifiez toujours la liste officielle de l'année avant impression.**

## 7. Production et exportation

- **Format** A6 à A0 ou personnalisé, orientation, unité (mm, cm, px, pouces), résolution (300 ppp par défaut), mode RVB ou CMJN.
- **Imprimerie** : fond perdu, zone de sécurité, traits de coupe, repères, marges.
- **Mois par document** : tous, un par document (12 PSD), 2, 3, 4 ou 6.
- **Chevalet recto-verso** : chaque mois produit un recto et un verso identiques ; le verso peut être tête-bêche.
- **Générer dans** :
  - *Nouveau document* ;
  - *Document actif* : centré, à l'échelle ;
  - *Sélection active* : tracez d'abord une sélection rectangulaire.
  *Conserver les proportions* : décoché, la mise en page est recalculée pour remplir exactement la zone.
- **Mode de calques** : *Rapide* (une colonne de texte par jour de la semaine), *Standard* (groupes ordinaires / samedis / dimanches / fériés), *Détaillé* (un calque par date).
- **Exportation en série** (nouveaux documents) : cochez PSD, PNG, JPEG, PDF, choisissez le dossier. Les fichiers existants ne sont jamais écrasés.

### Calendriers du document actif

*Actualiser la liste* affiche les calendriers générés dans le document ouvert. Vous pouvez :
- **Remplacer l'année** : le calendrier est reconstruit avec le même design, au même endroit ;
- **Appliquer les couleurs et la typographie actuelles**.

Seul le groupe du calendrier est remplacé. Les retouches manuelles faites *à l'intérieur* de ce groupe sont perdues ; les autres calques ne sont jamais touchés.

## 8. Préférences

<img src="images/fr-preferences.jpg" alt="Préférences" width="420">

**Langue de l’interface** (automatique d’après Photoshop, français, anglais — changement immédiat), taille du texte du panneau, thème (suivre Photoshop, clair, sombre), export / restauration de tous les réglages et modèles, réinitialisation, **autodiagnostic**.

## Annuler

- Pendant la génération : bouton **Annuler** du panneau ou de la fenêtre de progression de Photoshop. Tout ce qui a été créé est retiré.
- Après la génération : **Ctrl/Cmd + Z** annule la génération entière en une étape d'historique.
