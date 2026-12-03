# Limitations techniques connues

## Validation dans Photoshop

**Windows : validé en conditions réelles avec la version 1.4.1.** Le mainteneur a installé le `.ccx` 1.4.1 dans Photoshop sous Windows et l’a utilisé avec succès. Cette validation porte sur le fonctionnement général ; chaque fonction et chaque option n’ont pas été testées individuellement. **macOS non testé.** Historique des essais : [RAPPORT_VALIDATION.md](RAPPORT_VALIDATION.md).

Points à surveiller lors de nouveaux essais (autres versions de Photoshop, macOS, options peu utilisées) :

| Point | Risque | Contrôle prévu |
|---|---|---|
| Taille des textes en documents ≠ 72 ppp (`pointsUnit` en batchPlay) | Textes trop grands ou trop petits | Autodiagnostic : compare la taille obtenue à la taille attendue |
| Placement des calques créés dans le groupe sélectionné | Calques hors de leur groupe | Inspection du panneau Calques après une génération |
| Lignes vides en tête d'un texte multi-lignes (mode rapide/standard) | Décalage vertical d'une colonne | Comparer avec le mode détaillé |
| Écriture XMP (`XMPMetadataAsUTF8`) | Mise à jour d'un calendrier indisponible | Autodiagnostic |
| Nom du préréglage PDF | Préréglage refusé | Export arrêté avec un message (aucun repli silencieux) ; champ vide = réglages par défaut de Photoshop |
| Déplacement du groupe mis à jour à son ancien niveau | Groupe replacé en haut de la pile | Message d'avertissement affiché |

## API et Photoshop

- **Annulation pendant la génération** : vérifiée entre deux lots `batchPlay` (≤ 60 éléments). Un lot en cours se termine avant l'arrêt ; toutes les modifications sont ensuite retirées.
- **Mise à jour d'un calendrier** (année, styles) : une nouvelle version est générée ; l'ancienne est conservée, masquée et renommée « version précédente » (retouches préservées). À supprimer manuellement quand elle n'est plus utile.
- **Plusieurs pages dans un document existant** : toutes les pages sont insérées dans la même zone ; seule la première est visible.
- **Traits de coupe** : calques de forme noirs (pas la couleur de repérage). Pour des traits de coupe normés, l'export PDF via InDesign ou Acrobat reste préférable.
- **CMJN** : les couleurs `#rrggbb` sont converties par la gestion des couleurs de Photoshop. Utiliser `cmyk(c,m,y,k)` pour des valeurs exactes. Le PNG n'existe qu'en RVB : une copie RVB temporaire est exportée.
- **Polices absentes** : remplacées par ArialMT, avec un message listant les polices manquantes.
- **Package `.ccx` non signé** : Creative Cloud affiche un avertissement à l'installation. Une distribution signée passe par Adobe Developer Distribution ou le Marketplace.
- **macOS** : code identique, non testé.
- **Langue des calques** : l’interface est disponible en français et en anglais, mais les noms des calques et groupes créés dans Photoshop restent en français (`Année`, `Jours fériés`…) pour que la mise à jour des calendriers existants continue de fonctionner. Voir [ROADMAP.md](../ROADMAP.md).

## Calculs et données

- **Jours fériés** : RDC comparée au texte officiel (ordonnance n° 23-042) ; Congo-Brazzaville recoupé (loi n° 2/94, article 1er non consulté) ; autres pays non vérifiés. Les jours ajoutés par arrêté ponctuel ne sont pas inclus. Vérifier chaque année.
- **Fêtes musulmanes** : calendrier hégirien tabulaire, ±1 à 2 jours par rapport à l'observation officielle. Toujours marquées « à confirmer ».
- **Fêtes provinciales** (Canada), **régionales** (Alsace-Moselle) et **ponts** : non inclus, à ajouter en dates personnalisées.
- **Phases lunaires** : algorithme de Meeus (précision de l'ordre de la minute). Les quartiers sont dessinés avec une forme approchée (ellipse), pas un demi-disque exact.
- **Taille automatique** : basée sur une estimation de la largeur des caractères (pas de mesure de police dans UXP). Elle peut laisser une marge un peu plus grande ou plus petite que nécessaire.
- **Aperçu** : utilise les polices système du panneau ; l'approche, la ligne de base et les crénages peuvent différer légèrement du rendu Photoshop.
