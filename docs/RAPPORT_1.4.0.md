# GIR Calendar Pro 1.4.0 — rapport de corrections et de tests

Date : 2026-12-02 · Base : audit indépendant de la version 1.3.0.
Principe : aucune nouvelle fonctionnalité. Seuls deux outils de contrôle ont été ajoutés, le contrôle prépresse et le banc d'essai, demandés par l'audit (points 4 et 9).

## Ce qui a été réellement testé

| Moyen | Ce qu'il prouve | Ce qu'il ne prouve pas |
|---|---|---|
| 65 tests automatisés (`npm test`, Node 26) | Moteur, normalisation, prépresse, plan de rendu, logique de génération / annulation / mise à jour | Le comportement réel de Photoshop |
| **Émulateur de Photoshop** (`tests/ps-mock.ts`) | Enchaînement exact des appels `batchPlay`, rangement des calques, repli, nettoyage, fermeture de documents | Le rendu du texte, les polices, les exports réels, l'interface UXP |
| Navigateur intégré (panneau réel) | Interface, contrôle prépresse, annuler / rétablir, absence de débordement à 280 px | Le moteur de rendu UXP de Photoshop |
| Photoshop réel | — | **Non exécuté par moi** : voir « Banc d'essai » |

Je n'ai pas accès à votre Photoshop. Pour cette raison, la v1.4.0 intègre un **banc d'essai** (Préférences › Banc d'essai complet) qui exécute le point 9 de l'audit dans votre Photoshop et produit un rapport enregistrable. **Aucun test réel dans Photoshop n'est revendiqué dans ce document.**

## Corrections, point par point

### 1. Mise à jour d'un calendrier : retouches manuelles préservées
- **Avant :** l'ancien groupe était supprimé ; toute retouche faite à l'intérieur était perdue.
- **Maintenant :** l'ancien groupe n'est plus jamais supprimé. Il est masqué, renommé « … — version précédente (masquée) » et placé juste sous la nouvelle version, au même niveau de la pile (y compris s'il a été déplacé dans un groupe). Un message l'indique.
- **Test :** émulateur, `tests/generate.test.ts` (« mise à jour ») : retouche conservée, ancienne version masquée, liste des calendriers à jour.

### 2. Annulation de génération : jamais de document modifié fermé
- Une empreinte de l'historique de chaque document est relevée juste après la génération.
- « Annuler la génération » ne ferme un document que s'il est inchangé depuis, ou sans modification non enregistrée. Sinon, il reste ouvert et il est cité dans le message.
- Calendriers insérés dans un document existant : supprimés en une étape d'historique, annulable par Ctrl/Cmd + Z.
- **Tests :** émulateur. Le document retouché reste ouvert, le document intact est fermé ; dans le document du client, le calque « Logo client » reste intact.

### 3. Validation des fichiers JSON importés
- **Cause :** la fusion acceptait `null` et tout type. `{ period: null }` remplaçait l'objet, d'où « Cannot read properties of null ». Cette erreur a été **reproduite sur la v1.3.0** avant la correction.
- **Correction :** la fusion est typée. Une valeur n'est retenue que si son type est celui de la valeur par défaut ; les clés inconnues, `null` et les types incohérents sont ignorés. Toutes les valeurs à choix fermé sont contrôlées (18 réglages + alignement et casse des 10 styles). Les événements importés sont filtrés (date, nom, type, couleur).
- **Tests :** `tests/robustness.test.ts`.
  - Un poison injecté à **chacun des 150+ emplacements** de la configuration, avec 10 valeurs piégées (`null`, texte, ±∞, NaN, tableaux, objets…) : plus de 1 500 cas.
  - 500 configurations aléatoires.
  - Les cas de l'audit.

  Aucune exception.

### 4. Contrôle prépresse avant génération
Nouveau module `src/model/preflight.ts`, calculé sur la mise en page réelle de **toutes** les pages :

| Contrôle | Niveau |
|---|---|
| Côté > 300 000 px (limite Photoshop) | Erreur |
| Côté > 30 000 px (PSB obligatoire) | Alerte |
| Plus de 1 000 mégapixels | Alerte |
| Marges ≥ page | Erreur |
| Marges > 60 % | Alerte |
| Espacements entre mois > 50 % | Alerte |
| Cases nulles ou négatives | Erreur |
| Zone utile nulle | Erreur |
| Dates plus larges ou plus hautes que les cases | Alerte |
| Texte < 3 pt (illisible) ou < 5 pt (à vérifier) | Alerte |
| Texte hors format fini, ou dans la marge de sécurité | Alerte |
| Résolution < 200 ppp en impression | Alerte |
| Traits de coupe sans fond perdu | Alerte |

- Indicateur permanent dans le pied du panneau (OK / alertes / erreurs), avec le détail au clic.
- Une **erreur bloque** la génération. Des **alertes** demandent un second clic pour confirmer.
- **Tests :** `tests/preflight.test.ts` (7 tests). La configuration par défaut ne produit aucune alerte ; aucun des 37 modèles n'est bloqué.
- Navigateur : un espacement de 50 mm bloque bien la génération.

### 5. Jours fériés vérifiés aux sources
- **RDC — vérifié sur le texte officiel :** ordonnance n° 23-042 du 30 mars 2023 (J.O. du 15 mai 2023), texte extrait du PDF publié par droitcongolais.info.
  - **Erreurs corrigées :** le 2 août (Genocost) **n'est pas férié** (journée de commémoration, désormais classée « non chômée ») ; le 17 mai s'appelle « Journée des Forces armées » ; tous les noms reprennent ceux de l'article 1er.
  - **Ajout :** la règle de l'article 2 (un férié tombant un dimanche est pris **la veille**).
  - Testé sur 2027 et 2030.
- **Congo-Brazzaville — référence confirmée, liste recoupée :** la loi n° 2/94 du 1er mars 1994 « fixant les jours fériés, chômés et payés » est citée dans le Journal officiel du 8 mai 2025 (arrêté n° 976, lu). Le texte de son article 1er n'a pas pu être consulté. La liste de 9 jours est recoupée par plusieurs sources secondaires concordantes.
  - **Correction :** le **28 novembre n'y figure pas** : il est classé « non chômé » (affiché seulement si l'utilisateur le demande).
  - Les jours ajoutés ponctuellement par arrêté (ex. 2 mai 2025, 2 janvier 2026) sont signalés dans les notes.
- **Autres pays :** marqués « à vérifier » dans l'interface. Non recoupés dans cette version.

### 6. Export PDF : plus de repli silencieux
- Si le préréglage PDF indiqué est refusé, l'export s'arrête avec un message nommant le préréglage. Aucun PDF n'est produit avec d'autres réglages.
- Le fichier vide laissé par un enregistrement échoué est supprimé (tous formats).
- Préréglage vide par défaut : les réglages par défaut de Photoshop sont appliqués, par choix explicite. L'ancienne valeur « High Quality Print » est migrée.

### 7. Fermeture des documents après export
- **Défaut :** les documents étaient fermés à l'intérieur de l'opération dont l'historique était encore suspendu ; la clôture de l'historique échouait ensuite sur un document fermé.
- **Correction :** la fermeture a lieu dans une seconde opération, après la clôture de l'historique. Le bouton « Annuler la génération » ne propose plus de documents déjà fermés.
- **Test :** émulateur (« fermeture après export »).

### 8. Repli du rendu sur exception
- **Avant :** le repli « pas à pas » ne se déclenchait que sur une structure incorrecte.
- **Maintenant :**
  - Toute exception de `batchPlay` pendant la méthode rapide déclenche le repli. Une annulation par l'utilisateur reste une annulation.
  - Une **sonde** vérifie la règle de rangement des calques avant l'envoi des lots.
  - En cas de repli, **tout** ce que la méthode rapide a créé est supprimé, y compris un éventuel élément créé à côté du groupe. Les calques présents avant ne sont jamais touchés.
- **Défaut trouvé grâce à l'émulateur et corrigé :** avec une règle de rangement différente, 92 éléments restaient dans le document après le repli.
- **Tests :** `tests/render.test.ts`, exception simulée aux appels 2 à 6, règle de rangement inversée, annulation, document contenant un groupe utilisateur sélectionné.

### 9. Tests réels dans Photoshop
Le **banc d'essai** intégré exécute dans votre Photoshop :
- génération de 1, 3, 6 et 12 mois ;
- comparaison aperçu ↔ résultat (position horizontale et verticale des textes « Année » et « Nom du mois ») ;
- précision typographique (taille en pt obtenue / attendue, police) ;
- modes rapide et détaillé (calques/s) ;
- CMJN + recto-verso + exports PSD/JPEG/PNG/PDF (fichiers non vides), fermeture après export ;
- annulation pendant la génération ;
- mise à jour d'un calendrier ;
- annulation avec document modifié ;
- insertion dans un document existant ;
- thème de l'interface ;
- contrôle final que vos documents sont intacts.

Le banc a été exécuté de bout en bout dans l'émulateur (`tests/bench.test.ts`). Il n'a pas encore tourné dans Photoshop.

**À faire :** Préférences › Banc d'essai complet › Lancer (double clic), puis « Enregistrer le rapport… » et me transmettre le fichier.

## Limites restantes
- Interface : les thèmes clair et sombre et le rendu UXP ne sont contrôlés que par vos captures (versions 1.1 à 1.3).
- Jours fériés : Cameroun, Gabon, Côte d'Ivoire, Sénégal, France, Belgique, Canada et États-Unis restent à vérifier. Fêtes musulmanes : ±1 à 2 jours.
- Mise à jour : l'ancienne version reste dans le document tant que vous ne la supprimez pas.
