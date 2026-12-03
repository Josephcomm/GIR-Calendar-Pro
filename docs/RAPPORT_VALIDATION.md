# Rapport de validation

## Version 1.4.1 (2026-12-03) — essai réel sous Windows

Le mainteneur a installé `GIR-Calendar-Pro-1.4.1.ccx` dans Adobe Photoshop sous **Windows** et l’a utilisé avec succès. Cette validation porte sur le fonctionnement général du plugin ; chaque fonction et chaque option n’ont pas été testées individuellement. **macOS non testé.** Pour un essai détaillé, utilisez Préférences › Banc d’essai complet et joignez le rapport à un ticket.

Le reste de ce document est le rapport historique de la v1.0.0, conservé tel quel.

---

## Rapport historique — v1.0.0 (2026-12-02)

## Synthèse

| Domaine | Statut |
|---|---|
| Moteur de calendrier (dates, ISO, Pâques, grilles) | **Validé** par tests automatisés |
| Jours fériés (règles) | **Validé** par tests ; **données non recoupées** avec les sources officielles |
| Phases lunaires | **Validé** contre 4 dates de référence de janvier 2025 |
| Mise en page (scènes) | **Validé** par tests (structure, limites, 37 modèles, configurations extrêmes) |
| Descripteurs batchPlay, XMP, nommage, insertion | **Validé** par tests (fonctions pures) |
| Interface du panneau | **Vérifiée dans un navigateur** (hors Photoshop) |
| Package `.ccx` | **Construit** ; archive vérifiée par 7-Zip ; **installation non testée** |
| Génération réelle dans Photoshop | **NON TESTÉE** |
| Exports PSD / PNG / JPEG / PDF | **NON TESTÉS** |
| Documents CMJN, sélections, documents existants | **NON TESTÉS** |
| macOS | **NON TESTÉ** |

## Tests automatisés

Commande : `npm test` (Node 26.3.1, `node:test`). Résultat : **36 tests, 36 réussis, 0 échec.**

- `tests/engine.test.ts` (16) : années bissextiles dont 1900/2000/2100 ; mois de 28/29/30/31 jours ; jours de la semaine et aller-retour sur 1899–2101 ; semaines ISO aux changements d'année ; Pâques (9 années de référence) ; grilles de 4, 5 et 6 semaines, jours adjacents, changement d'année ; numéros de semaine ; n-ième jour de semaine ; périodes pluriannuelles ; 6 langues et noms personnalisés ; phases lunaires et fuseau horaire ; calendrier hégirien (3 fêtes observées) ; fériés Congo-Brazzaville 2027 ; reports fédéraux US ; fêtes « à confirmer » ; résolution de tous les pays de 1900 à 2100 ; import CSV/JSON.
- `tests/layout.test.ts` (13) : structure des calques ; tout le contenu dans le format fini (grille, liste, linéaire) ; nombre de calques par mode (365 dates en mode détaillé) ; chaque date une seule fois dans la bonne colonne en mode rapide ; ancrage identique des dates alignées à droite ; dispositions 1×12…4×3 et ordre par colonnes ; 1, 18, 24 mois et pagination ; recto-verso ; traits de coupe et fonds perdus ; configurations extrêmes ; normalisation ; 37 modèles de compositions toutes différentes.
- `tests/ps.test.ts` (7) : couleurs RVB/CMJN ; texte multi-lignes (plages de style, interligne, px → pt) ; formes ; formats d'enregistrement ; XMP ; prévention des écrasements ; insertion proportionnelle et en remplissage.

Typage : `tsc --noEmit` sans erreur (mode strict).

## Interface (navigateur intégré, hors Photoshop)

Panneau chargé à 380 px de large :
- aperçu A4 annuel rendu correctement ;
- 8 sections ouvertes, 143 champs construits ;
- les 37 modèles appliqués l'un après l'autre sans aucune erreur JavaScript ;
- contrôle visuel des modèles *Bandeau entreprise*, *Almanach* et *Année linéaire*.

Défauts trouvés et corrigés pendant ce contrôle : débordement horizontal du panneau, champs en deux colonnes coupés en largeur étroite.

## Mesures de performance

**Moteur seul** (Node, hors Photoshop, médiane de 5 passes, `node scripts/bench-engine.ts`) :

| Cas | Temps | Éléments |
|---|---|---|
| Annuel A4, standard | 1,5 ms | 284 |
| Annuel A4, détaillé | 1,1 ms | 555 |
| Annuel A4, rapide | 0,6 ms | 231 |
| 24 mois, 1 mois/document | 2,2 ms | 634 |
| 120 mois, détaillé, tout affiché | 11,3 ms | 9 074 |

**Temps de génération dans Photoshop : non mesurés.** Le panneau affiche la durée réelle à la fin de chaque génération.

## Essai Photoshop tenté

Un script de sonde (`tests/photoshop/probe.psjs`) a été passé en argument à Photoshop (Beta) en cours d'exécution. Aucun document ni fichier de résultat n'a été produit. Cause non déterminée : Photoshop peut avoir affiché une demande de confirmation d'exécution. L'accès à l'écran n'était pas disponible pour le vérifier.

## Procédure de validation à réaliser dans Photoshop

1. Installer `release/GIR-Calendar-Pro-1.0.0.ccx` ; ouvrir **Plugins › GIR Calendar Pro**.
2. **Préférences › Lancer l'autodiagnostic** : les 4 lignes doivent commencer par ✔. Noter la ligne « Taille du texte ».
3. Générer le calendrier par défaut (A4, 2027, standard) : vérifier la structure des calques, l'alignement des dates, les fériés du Congo.
4. Ctrl+Z : la génération entière doit disparaître en une étape.
5. Relancer en mode *Détaillé*, puis *Rapide* : comparer la position des dates avec le mode standard.
6. Lancer une génération de 12 documents et cliquer *Annuler* au milieu : aucun document ne doit rester.
7. Document existant + sélection rectangulaire, cible *Sélection active*.
8. *Calendriers du document actif › Remplacer l'année* sur le calendrier de l'étape 3.
9. Document CMJN ; export PSD + PNG + JPEG + PDF dans un dossier contenant déjà un fichier du même nom.

---

# Mise à jour v1.1.0 (2026-12-02)

## Premier retour réel dans Photoshop (v1.0.0)
Document créé et repères posés correctement, puis échec : « La commande Désélectionner les calques n'est pas disponible » (-128). Cause : `selectNoLayers` est refusé dans un document qui ne contient que l'arrière-plan. Corrigé en 1.1.0 (voir CHANGELOG). **La correction n'a pas encore été vérifiée dans Photoshop.**

## Interface v2 — contrôles effectués (navigateur, hors Photoshop)
- Largeurs 280, 320, 400, 500, 600 px : 6 onglets, blocs repliables ouverts et préférences parcourus automatiquement ; **aucun débordement horizontal**, aucun libellé tronqué après corrections.
- 22 interactions scriptées sans erreur JavaScript : miniatures de disposition, période, orientation, année (flèches, ↑, saisie), couleur (nuancier, CMJN), police, modèle, favoris, événement, format A3, zoom, aperçu agrandi, enregistrement d'un modèle, préférences.
- Thèmes sombre et clair : planche `docs/captures/refonte-v2-planche.png`.
- 36 tests du moteur : réussis. Typage strict : sans erreur.

## Non vérifié
Rendu de l'interface dans le moteur UXP de Photoshop (polices, listes déroulantes natives, défilement), génération après correction, exports.
