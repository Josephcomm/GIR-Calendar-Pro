# GIR Calendar Pro

Générateur de calendriers open source pour Adobe Photoshop, projet initié par **GIR COMMUNICATION** pour les graphistes, agences et imprimeries.

[English documentation](README.md) · [Installation](docs/INSTALL.fr.md) · [Guide](docs/GUIDE_UTILISATEUR.md) · [Feuille de route](ROADMAP.md#feuille-de-route) · [Licence MIT](LICENSE)

<img src="docs/images/fr-preferences.jpg" alt="Panneau GIR Calendar Pro (interface en français)" width="360">

> **État — bêta (1.4.1).** La version 1.4.1 a été installée et utilisée avec succès par le mainteneur dans Adobe Photoshop sous **Windows**. Il s’agit d’une vérification en conditions réelles du fonctionnement général, pas d’un test individuel de chaque fonction ou option. **macOS non testé.** Le moteur de calendrier, la mise en page, les traductions et la logique des commandes Photoshop sont en outre couverts par 85 tests automatisés, dont un émulateur de Photoshop. Merci de signaler vos observations — voir [Contribuer](CONTRIBUTING.md).

## Fonctions

GIR Calendar Pro crée dans Photoshop un calendrier entièrement éditable : vrais calques de texte et de forme, rangés en groupes (année › mois › titre / jours / dates / bordures / fond).

Disponible en 1.4.1 :

- **Interface en français et en anglais**, selon la langue de Photoshop, avec sélecteur dans les Préférences. Ajouter une langue ne demande qu’un fichier de traduction.
- **Périodes** de 1 à 120 mois, à partir de n'importe quel mois ; semaines ISO ; semaine commençant le lundi ou le dimanche.
- **Dispositions** : grille (colonnes × lignes libres : 1×12, 2×6, 3×4, 4×3, 6×2, 12×1…), liste/agenda, année linéaire.
- **Langues du calendrier** (noms des mois et des jours imprimés) : français, anglais, portugais, espagnol, allemand, italien, noms personnalisés.
- **Jours fériés** de 10 pays (Congo-Brazzaville, RDC, Cameroun, Gabon, Côte d'Ivoire, Sénégal, France, Belgique, Canada, États-Unis), fêtes chrétiennes, phases lunaires, événements personnels avec import/export CSV et JSON. Chaque pays indique si ses données sont *officielles*, *recoupées* ou *non vérifiées* — voir [docs/HOLIDAYS.md](docs/HOLIDAYS.md#statut-des-jours-fériés).
- **37 modèles** en 15 catégories et modèles personnels (enregistrer, importer, exporter).
- **Imprimerie** : A6–A0 et formats libres, mm / cm / po / px, résolution, RVB / CMJN, fonds perdus, traits de coupe, zone de sécurité, un document par mois, chevalet recto-verso.
- **Cibles** : nouveau document, document actif ou sélection.
- **Export en série** PSD / PNG / JPEG / PDF sans écrasement.
- Contrôle prépresse, une seule étape d'historique, annulation de la génération, mise à jour de l'année ou des styles d'un calendrier existant (mémorisé en XMP).
- Fonctionne **entièrement hors ligne**. Aucun accès réseau, aucun traceur.

Limites connues : [docs/LIMITATIONS.md](docs/LIMITATIONS.md). Les jours fériés sont à vérifier chaque année auprès des sources officielles ; les fêtes musulmanes utilisent le calendrier hégirien tabulaire (±1 à 2 jours) et sont marquées « à confirmer ».

Guide complet : [docs/GUIDE_UTILISATEUR.md](docs/GUIDE_UTILISATEUR.md).

## Installation

Prérequis : Adobe Photoshop **24.2 (2023) ou ultérieur**, Windows (validé avec la 1.4.1) ou macOS (macOS non testé). Guide illustré : [docs/INSTALL.fr.md](docs/INSTALL.fr.md).

1. Télécharger `GIR-Calendar-Pro-<version>.ccx` dans les [Releases](https://github.com/Josephcomm/GIR-Calendar-Pro/releases) et vérifier sa somme SHA-256.
2. Fermer les boîtes de dialogue de Photoshop, puis double-cliquer sur le fichier `.ccx`. Creative Cloud signale que le plugin ne vient pas de l'Adobe Marketplace (package non signé) : confirmer.
3. Dans Photoshop : **Plugins › GIR Calendar Pro**.
4. Conseillé au premier lancement : **Préférences › Lancer l'autodiagnostic**.

Désinstallation : Creative Cloud › Plugins › Gérer les plugins › GIR Calendar Pro › Désinstaller.

## Développement

Prérequis : Node.js **22.18 ou plus récent** et Adobe **UXP Developer Tool**.

```sh
npm install
npm test            # 85 tests automatisés
npm run typecheck
npm run build       # dist/ (plugin chargeable)
npm run package     # typecheck + tests + build + release/*.ccx
```

Charger la version de développement : UXP Developer Tool › *Add Plugin* › `dist/manifest.json` › *Load*.

## Contribuer

Les contributions sont bienvenues, en particulier les **rapports de test dans Photoshop**, les **jours fériés avec source officielle**, les **nouvelles langues** (lingala, kikongo, swahili…) et les **modèles**. Lire [CONTRIBUTING.md](CONTRIBUTING.md). Ne joignez jamais de fichiers clients confidentiels.

## Licence

[MIT](LICENSE) © 2026 GIR COMMUNICATION. Outils et sources : [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Adobe et Photoshop sont des marques d'Adobe Inc. Projet indépendant, non affilié à Adobe.
