/**
 * Exportation en série (PSD, PNG, JPEG, PDF) avec nommage automatique et sans écrasement.
 */
import { saveDesc, type SaveFormat } from './descriptors.ts';
import { bp } from './render.ts';
import { t } from '../i18n/i18n.ts';

const uxp = (): any => require('uxp'); // eslint-disable-line @typescript-eslint/no-explicit-any
const ps = (): any => require('photoshop'); // eslint-disable-line @typescript-eslint/no-explicit-any

export const EXT: Record<SaveFormat, string> = { psd: 'psd', png: 'png', jpg: 'jpg', pdf: 'pdf' };

/** Nom libre dans un dossier : "nom.ext", puis "nom (2).ext", "nom (3).ext"… (fonction pure, testée). */
export function nextFreeName(base: string, ext: string, existing: Set<string>): string {
  const lower = new Set([...existing].map((s) => s.toLowerCase()));
  let name = `${base}.${ext}`;
  for (let i = 2; lower.has(name.toLowerCase()); i++) name = `${base} (${i}).${ext}`;
  return name;
}

export async function pickFolder(): Promise<any | null> { // eslint-disable-line @typescript-eslint/no-explicit-any
  return uxp().storage.localFileSystem.getFolder();
}

async function folderNames(folder: any): Promise<Set<string>> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const entries = await folder.getEntries();
  return new Set(entries.map((e: { name: string }) => e.name));
}

/**
 * Enregistre une copie du document actif. À appeler dans executeAsModal, `doc` étant actif.
 * Retourne les noms des fichiers créés.
 */
export async function exportDocument(doc: any, folder: any, base: string, formats: SaveFormat[], opts: { jpegQuality?: number; pdfPreset?: string } = {}): Promise<string[]> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const fs = uxp().storage.localFileSystem;
  const { app, constants } = ps();
  const created: string[] = [];
  for (const fmt of formats) {
    const names = await folderNames(folder);
    const name = nextFreeName(base, EXT[fmt], names);
    const file = await folder.createFile(name, { overwrite: false });
    const token = fs.createSessionToken(file);
    const isCmyk = String(doc.mode).toLowerCase().includes('cmyk');
    if ((fmt === 'png') && isCmyk) {
      // Le PNG n'existe qu'en RVB : on exporte une copie convertie, l'original reste en CMJN.
      const dup = await doc.duplicate(`${base}_rvb`);
      try {
        await dup.changeMode(constants.ChangeMode.RGB);
        await bp([saveDesc(fmt, token, opts)]);
      } finally {
        await dup.closeWithoutSaving();
        app.activeDocument = doc;
      }
    } else {
      app.activeDocument = doc;
      try {
        await bp([saveDesc(fmt, token, opts)]);
      } catch (e) {
        // Jamais de repli silencieux : le fichier vide est supprimé et l'erreur est expliquée.
        try {
          await file.delete();
        } catch {
          /* déjà absent */
        }
        if (fmt === 'pdf' && opts.pdfPreset) {
          throw new Error(t('Photoshop a refusé le préréglage PDF « {0} » : aucun PDF n\'a été enregistré. Indiquez le nom exact d\'un préréglage existant (Édition › Paramètres prédéfinis Adobe PDF) ou laissez le champ vide pour utiliser les réglages par défaut de Photoshop.', { 0: opts.pdfPreset }));
        }
        throw new Error(t('Enregistrement {0} de « {1} » impossible : {2}', { 0: EXT[fmt].toUpperCase(), 1: name, 2: e instanceof Error ? e.message : String(e) }));
      }
    }
    created.push(name);
  }
  return created;
}
