# Installer GIR Calendar Pro

*English: [INSTALL.md](INSTALL.md)*

## Configuration requise

- Adobe Photoshop **24.2 (2023) ou plus récent**.
- **Windows** : la version 1.4.1 a été installée et utilisée avec succès dans Photoshop sous Windows par le mainteneur
  (fonctionnement général ; toutes les options n’ont pas été testées une à une).
- **macOS non testé** : il devrait fonctionner (UXP est multiplateforme) mais n’a pas encore été essayé. Vos retours sont bienvenus.
- Aucune connexion Internet : le plugin fonctionne entièrement hors ligne et n’envoie aucune donnée.

## 1. Installer le paquet `.ccx`

1. Téléchargez `GIR-Calendar-Pro-1.4.1.ccx` depuis la page **Releases** du projet.
2. Vérifiez l’empreinte SHA-256 publiée avec la version :

   ```powershell
   Get-FileHash .\GIR-Calendar-Pro-1.4.1.ccx -Algorithm SHA256
   ```

3. Dans Photoshop, fermez toute boîte de dialogue ouverte.
4. Double-cliquez sur le fichier `.ccx`. Creative Cloud s’ouvre et signale que le plugin ne provient pas de la
   Marketplace Adobe (le paquet n’est pas signé par Adobe). Confirmez l’installation.
5. Dans Photoshop : **Plugins › GIR Calendar Pro**.

## 2. Vérifier l’installation

Ouvrez les **Préférences** (roue dentée en haut à droite) puis **Lancer l’autodiagnostic**. Le plugin travaille dans un
document temporaire ; vos documents ne sont jamais modifiés.

<img src="images/fr-preferences.jpg" alt="Préférences : langue de l’interface, thème, taille du texte, autodiagnostic" width="420">

Pour un contrôle complet (1 à 5 minutes), le **Banc d’essai complet** exécute tous les scénarios et produit un rapport
à joindre à vos signalements.

## 3. Choisir la langue de l’interface

Le panneau suit automatiquement la langue de Photoshop (français ou anglais ; toute autre langue bascule en anglais).
Pour imposer une langue : **Préférences › Langue de l’interface**. Le changement est immédiat et ne modifie pas le
calendrier : les noms des mois et des jours imprimés se choisissent dans **Disposition › Calendrier › Langue**.

## Mise à jour et désinstallation

- Mise à jour : installez le nouveau `.ccx` de la même façon. Réglages, favoris et modèles personnels sont conservés.
- Désinstallation : Creative Cloud › **Plugins** › **Gérer les plugins** › GIR Calendar Pro › **Désinstaller**.

## Installation depuis les sources (développeurs)

Node.js **22.18 ou plus récent** et **UXP Developer Tool** :

```sh
npm ci
npm test
npm run build
```

UXP Developer Tool › **Add Plugin** › `dist/manifest.json` › **Load**.

## En cas de problème

| Symptôme | Que faire |
|---|---|
| Creative Cloud refuse le fichier | Mettez à jour Creative Cloud et Photoshop (24.2 ou plus). Retéléchargez le fichier et vérifiez l’empreinte. |
| Le panneau n’apparaît pas | **Plugins › GIR Calendar Pro** ; sinon redémarrez Photoshop. |
| « Photoshop est occupé » | Fermez les boîtes de dialogue, validez la transformation en cours, puis réessayez. |
| Polices remplacées par Arial | La police du modèle n’est pas installée : choisissez-en une autre dans l’onglet **Typo**. |
| Autre | Lancez le **Banc d’essai complet**, enregistrez le rapport et ouvrez un ticket (voir [CONTRIBUTING](../CONTRIBUTING.md)). |
