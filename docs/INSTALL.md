# Installing GIR Calendar Pro

*Français : [INSTALL.fr.md](INSTALL.fr.md)*

## Requirements

- Adobe Photoshop **24.2 (2023) or later**.
- **Windows**: version 1.4.1 has been installed and used successfully in Photoshop on Windows by the maintainer
  (overall workflow; not every option was tested individually).
- **macOS untested**: it should work (UXP is cross-platform) but has not been tried yet. macOS reports are welcome.
- No Internet connection is needed: the plugin works fully offline and sends no data.

## 1. Install the `.ccx` package

1. Download `GIR-Calendar-Pro-1.4.1.ccx` from the project’s **Releases** page.
2. Check the file against the SHA-256 checksum published with the release:

   ```powershell
   Get-FileHash .\GIR-Calendar-Pro-1.4.1.ccx -Algorithm SHA256
   ```

   ```sh
   shasum -a 256 GIR-Calendar-Pro-1.4.1.ccx   # macOS
   ```

3. In Photoshop, close any open dialog box.
4. Double-click the `.ccx` file. Creative Cloud opens and warns that the plugin does not come from the Adobe
   Marketplace (the package is not signed by Adobe). Confirm to install.
5. In Photoshop, open **Plugins › GIR Calendar Pro**. The panel opens:

   <img src="images/en-layout.jpg" alt="GIR Calendar Pro panel, Layout tab" width="420">

## 2. Check the installation

Open **Preferences** (gear icon, top right) and click **Run self-test**. In a temporary document the plugin
creates text, shapes and groups, checks the history and the XMP metadata, then closes the document. Your own
documents are never touched.

<img src="images/en-preferences.jpg" alt="Preferences: interface language, theme, text size, self-test" width="420">

For a complete check (1 to 5 minutes), **Full test bench** runs every generation scenario and lets you save a report.
Please attach that report when you report a problem.

## 3. Choose the interface language

The panel follows Photoshop’s language automatically (French or English; any other language falls back to English).
To force a language: **Preferences › Interface language**. The change is immediate and does not affect the calendar
itself — the month and day names printed on the calendar are chosen in **Layout › Calendar › Language**.

## Update

Install the new `.ccx` the same way: Creative Cloud replaces the previous version. Your settings, favourites and
personal templates are kept.

## Uninstall

Creative Cloud › **Plugins** › **Manage plugins** › GIR Calendar Pro › **Uninstall**.

## Install from source (developers)

Requirements: Node.js **22.18 or later** and Adobe **UXP Developer Tool**.

```sh
npm ci
npm test          # automated tests
npm run build     # builds dist/
```

UXP Developer Tool › **Add Plugin** › select `dist/manifest.json` › **Load**. `npm run watch` rebuilds `dist/` on
every change. `npm run package` runs the type check, the tests and the build, then writes
`release/GIR-Calendar-Pro-<version>.ccx`.

## Troubleshooting

| Symptom | What to do |
|---|---|
| Creative Cloud refuses the file | Update Creative Cloud and Photoshop (24.2 or later). Re-download the file and check its checksum. |
| The panel does not appear | **Plugins › GIR Calendar Pro**. If it is missing, restart Photoshop. |
| “Photoshop is busy” | Close open dialogs and commit any transformation in progress, then try again. |
| Fonts replaced by Arial | The font chosen in the template is not installed. Pick another font in the **Type** tab. |
| Anything else | Run the **Full test bench**, save the report and open an issue (see [CONTRIBUTING](../CONTRIBUTING.md)). |
