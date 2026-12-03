# Historique des versions

## 1.4.1 — 2026-12-03 — Open source et internationalisation

### Ajouté
- **Interface en français et en anglais** : système de traduction sans dépendance (`src/i18n/`), texte source français
  servant de clé, un dictionnaire par langue (672 textes traduits). Détection automatique de la langue de Photoshop
  (repli : anglais), sélecteur « Langue de l’interface » dans les Préférences, changement immédiat sans redémarrage,
  séparateur décimal selon la langue. Paramètre `?lang=` pour l’aperçu hors Photoshop.
- **Jours fériés non vérifiés signalés** : statut affiché en couleur d’alerte pour chaque pays non vérifié, et message
  rappelant de contrôler les dates avant impression lorsqu’un de ces pays est coché. Tableau d’état :
  [docs/HOLIDAYS.md](docs/HOLIDAYS.md).
- Documentation illustrée : [docs/INSTALL.md](docs/INSTALL.md), [docs/INSTALL.fr.md](docs/INSTALL.fr.md),
  [docs/USAGE.md](docs/USAGE.md) ; feuille de route publique [ROADMAP.md](ROADMAP.md).
- Projet open source : licence MIT, README anglais/français, guide de contribution (dont la traduction du panneau),
  politique de sécurité, notices tierces, modèles d’issues et de pull request, intégration continue GitHub Actions.
- Tests : fiabilité du moteur comparée jour par jour à l’objet `Date` de 1583 à 2600 (jour de la semaine, semaines ISO,
  bissextiles, jours juliens), Pâques 1583–4099, dates de référence des jours fériés (États-Unis, France, Belgique,
  Canada), cohérence de tous les pays 1900–2100 ; traductions complètes, paramètres conservés, aucun texte français
  affiché sans traduction. 85 tests automatisés.

### Corrigé
- Import de modèles et restauration des réglages : modèles personnels validés (entrées sans configuration ignorées,
  champs texte contrôlés) ; préférences d’interface importées seulement si c’est un objet.

### Retiré
- Fichiers de capture dépendant d’un serveur local (`docs/*/planche.html`) et fonctions de formulaire v1 inutilisées.

### Validation
- Installée et utilisée avec succès par le mainteneur dans Photoshop sous Windows (fonctionnement général ; toutes
  les options n’ont pas été testées une à une). macOS non testé.

### Inchangé (volontairement)
- Noms des calques et groupes Photoshop en français, pour que les calendriers existants restent reconnus et
  modifiables (voir [ROADMAP.md](ROADMAP.md)).

## 1.4.0 — 2026-12-02 — Stabilité (audit de la 1.3.0)

Détail complet et tests : [docs/RAPPORT_1.4.0.md](docs/RAPPORT_1.4.0.md).

### Corrigé
- Mise à jour d'un calendrier : l'ancienne version est conservée (masquée, renommée) au lieu d'être supprimée ; les retouches manuelles sont préservées.
- Annuler la génération : un document modifié depuis la génération n'est jamais fermé.
- Import JSON : `period: null`, `styles: null` et tout type incohérent sont ignorés (fusion typée, contrôle des choix fermés et des événements).
- Export PDF : plus de repli silencieux sur d'autres réglages ; fichier vide supprimé en cas d'échec.
- Fermeture après export : effectuée après la clôture de l'historique.
- Rendu : repli pas à pas aussi sur exception batchPlay ; sonde de rangement ; nettoyage complet de tout élément créé par la méthode rapide.
- Jours fériés RDC alignés sur l'ordonnance n° 23-042 (2 août non férié, report du dimanche à la veille, noms officiels) ; Congo-Brazzaville : 28 novembre classé non chômé (loi n° 2/94) ; statut de vérification affiché par pays.

### Ajouté (contrôle qualité)
- Contrôle prépresse avant génération (erreurs bloquantes, alertes à confirmer), indicateur permanent.
- Banc d'essai Photoshop intégré (Préférences) avec rapport enregistrable.
- Émulateur de Photoshop pour les tests ; 65 tests automatisés.

## 1.3.0 — 2026-12-02

### Lisibilité
- Textes et contrôles agrandis par défaut (texte de base 12 px au lieu de 11 px, champs plus hauts).
- Nouveau réglage « Taille du texte » : Normale, Grande, Très grande (bouton Aa dans l'en-tête ou Préférences). Toutes les combinaisons testées de 280 à 600 px sans débordement.

### Revenir en arrière
- Historique des réglages du panneau : Annuler / Rétablir (boutons de l'en-tête, Ctrl/Cmd + Z, Ctrl/Cmd + Maj + Z ou Ctrl/Cmd + Y), jusqu'à 100 étapes.
- Liste de l'historique (icône horloge) : chaque modification est nommée (« Disposition 6×2 », « Typographie · fériés », « Modèle « Almanach » »…) ; un clic revient juste avant cette étape, les étapes suivantes restent disponibles via Rétablir.
- Les modifications continues d'un même réglage (glisser, flèches) forment une seule étape ; un changement composé (disposition, durée) aussi.
- « Annuler la génération » (sous le bouton Générer) : ferme sans enregistrer les documents créés par la dernière génération ou supprime les calendriers qu'elle a insérés — rien d'autre. Confirmation par un second clic.

## 1.2.1 — 2026-12-02

### Corrigé (constaté dans Photoshop)
- Cases noires dans les champs : le champ de saisie natif d'UXP ignore le fond défini en CSS. Les valeurs numériques sont désormais affichées par le plugin ; le champ natif n'apparaît que pendant la saisie, en variante discrète (`uxp-quiet`). Tous les champs texte passent aussi en variante discrète.
- Champ numérique : clic ou chiffre tapé pour saisir, Entrée / Tab pour valider, Échap pour annuler, ↑/↓ (Maj : ×10) même sans saisie.

## 1.2.0 — 2026-12-02

### Vitesse de génération
- Nouvelle méthode de création : tout le calendrier est préparé à l'avance puis envoyé à Photoshop en lots de 400 opérations. Les groupes parents sont resélectionnés par un nom temporaire unique au lieu d'attendre leur identifiant.
  Appels batchPlay pour un calendrier annuel A4 : standard 348 → 7, rapide 198 → 7, détaillé 372 → 8.
- Le groupe du calendrier reste masqué pendant la construction (pas de recomposition de l'image à chaque calque), puis il est réaffiché.
- Contrôle automatique de la structure obtenue ; en cas d'écart, le calendrier est effacé et refait pas à pas (repli sûr), avec un avertissement.
- Fin de génération : nombre de calques, durée et vitesse (calques/s) affichés. L'autodiagnostic indique la méthode utilisée.
- Tests : émulateur des règles de placement de Photoshop, structure vérifiée pour les 3 modes, les 3 dispositions et les 37 modèles.

## 1.1.1 — 2026-12-02

### Corrigé (constaté dans Photoshop)
- Icônes affichées en carrés noirs : le moteur SVG d'UXP ne fait pas hériter `fill`/`stroke` depuis la balise `<svg>`. Les attributs sont désormais posés sur chaque forme.
- Champ Année tronqué (« 202 ») : champ élargi.
- Aperçu ouvert à 25 % (zoom hérité de la v1.0) : l'aperçu s'ouvre toujours en mode « ajuster ».
- Titres de section en majuscules calculées en JavaScript (`text-transform` non fiable dans UXP).

## 1.1.0 — 2026-12-02

### Corrigé
- Erreur « La commande Désélectionner les calques n'est pas disponible » (code -128) à la génération dans un document ne contenant que l'arrière-plan. Le groupe racine est désormais créé à partir du calque du haut de la pile.
- Contrôle du rangement : chaque groupe et le premier calque de chaque lot sont vérifiés (`parentLayerID`) et replacés au bon niveau si nécessaire, quel que soit le calque sélectionné au départ.
- Messages d'erreur : la commande refusée par Photoshop est nommée.

### Interface entièrement repensée
- Réglages essentiels toujours visibles : année (flèches, saisie, ↑/↓), nombre de mois, période personnalisée, orientation.
- Aperçu centré, zoom en % (100 % = 1 pixel du document), ajustement, aperçu agrandi, format / dimensions / résolution / mode colorimétrique.
- Six onglets à icônes : Disposition, Typo, Couleurs, Modèles, Événements, Export ; réglages avancés repliables.
- Miniatures cliquables des dispositions 1×12, 12×1, 2×6, 6×2, 3×4, 4×3 et personnalisée.
- Galerie de modèles avec miniatures réelles (rendues par le moteur), recherche, catégories, favoris, modèles personnels.
- Contrôles : champs numériques avec unités (glisser pour modifier, petites opérations « 210/2 »), boutons segmentés, interrupteurs, sélecteur de couleur (nuancier, hexadécimal, CMJN exact, couleurs récentes), sélecteur de police avec recherche.
- Pied fixe : état, progression, annulation, enregistrement rapide des réglages ; raccourci Ctrl/Cmd + Entrée.
- Thème clair / sombre (suit Photoshop), largeurs testées de 280 à 600 px sans débordement.

## 1.0.0 — 2026-12-02

Première version.

### Ajouté
- Moteur de calendrier (grilles, ISO 8601, bissextiles, Pâques, périodes jusqu'à 120 mois).
- Langues : français, anglais, portugais, espagnol, allemand, italien ; noms personnalisés.
- Jours fériés : Congo-Brazzaville, RDC, Cameroun, Gabon, Côte d'Ivoire, Sénégal, France, Belgique, Canada, États-Unis (données v2026.12).
- Phases lunaires (Meeus), événements personnalisés, import/export CSV et JSON.
- Dispositions grille, liste/agenda, linéaire.
- 37 modèles intégrés, modèles personnels.
- Génération Photoshop en modes rapide, standard et détaillé ; une étape d'historique ; annulation.
- Insertion dans un document existant ou une sélection.
- Production : formats A6–A0 et personnalisés, fonds perdus, traits de coupe, RVB/CMJN, chevalet recto-verso, un document par mois.
- Export en série PSD/PNG/JPEG/PDF sans écrasement.
- Mise à jour d'un calendrier existant (année, styles).
- Autodiagnostic.
