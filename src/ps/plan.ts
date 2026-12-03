/**
 * Plan de création rapide : transforme une arborescence de scène en une SEULE liste de descripteurs
 * batchPlay, exécutable en quelques gros lots (au lieu d'un aller-retour par groupe).
 *
 * Principe (Photoshop) :
 * - un nouvel élément est créé juste au-dessus du calque actif, dans le même groupe ;
 * - si le calque actif est un groupe, l'élément est créé à l'intérieur de ce groupe.
 * On crée donc les enfants du bas vers le haut. Quand il faut revenir à un groupe parent (après
 * avoir rempli un sous-groupe), on le resélectionne par un NOM TEMPORAIRE UNIQUE (pas besoin
 * d'attendre son identifiant). Les noms définitifs sont rétablis à la fin.
 *
 * Fonction pure : testée hors de Photoshop.
 */
import type { SceneGroup, SceneNode } from '../layout/scene.ts';
import { makeGroupDesc, type Descriptor } from './descriptors.ts';
import { t } from '../i18n/i18n.ts';

const DONT = { dialogOptions: 'dontDisplay' };

export function selectByNameDesc(name: string): Descriptor {
  return { _obj: 'select', _target: [{ _ref: 'layer', _name: name }], makeVisible: false, _options: DONT };
}

export function renameByNameDesc(from: string, to: string): Descriptor {
  return { _obj: 'set', _target: [{ _ref: 'layer', _name: from }], to: { _obj: 'layer', name: to }, _options: DONT };
}

export interface BuildPlan {
  /** Descripteurs de création, dans l'ordre d'exécution. */
  descs: Descriptor[];
  /** Renommages finaux (noms temporaires → noms définitifs). */
  renames: Descriptor[];
  /** Nombre d'éléments (groupes + calques) créés par le plan. */
  items: number;
}

/**
 * @param root     groupe déjà créé dans Photoshop (le calque actif au début du plan)
 * @param rootSel  descripteur qui resélectionne `root` (par identifiant)
 * @param leaf     descripteurs de création d'un calque (texte ou forme) + réglages
 * @param tag      suffixe unique pour les noms temporaires
 */
export function buildPlan(root: SceneGroup, rootSel: Descriptor, leaf: (n: Exclude<SceneNode, SceneGroup>) => Descriptor[], tag: string): BuildPlan {
  const descs: Descriptor[] = [];
  const renames: Descriptor[] = [];
  let items = 0;
  let seq = 0;

  const emit = (g: SceneGroup, gSel: Descriptor): void => {
    // Au départ, le groupe `g` est le calque actif.
    let needReselect = false;
    for (let i = g.children.length - 1; i >= 0; i--) {
      const c = g.children[i];
      if (needReselect) descs.push(gSel);
      needReselect = false;
      if (c.kind === 'group') {
        const hasSubgroups = c.children.some((x) => x.kind === 'group');
        const name = hasSubgroups ? `${c.name} ⟦${tag}-${seq++}⟧` : c.name;
        descs.push(makeGroupDesc(name));
        items++;
        if (hasSubgroups) renames.push(renameByNameDesc(name, c.name));
        emit(c, selectByNameDesc(name));
        needReselect = true; // le calque actif est maintenant dans le sous-groupe
      } else {
        descs.push(...leaf(c));
        items++;
      }
    }
  };
  emit(root, rootSel);
  return { descs, renames, items };
}

/** Signature de structure (noms des groupes et nombre d'éléments), pour vérifier le résultat. */
export interface StructNode {
  name: string;
  children?: StructNode[];
}

export function sceneStructure(g: SceneGroup, depth: number): StructNode {
  return {
    name: g.name,
    children: depth > 0 ? g.children.map((c) => (c.kind === 'group' ? sceneStructure(c, depth - 1) : { name: c.name })) : undefined,
  };
}

/** Compare deux structures ; renvoie la première différence (ou null). */
export function diffStructure(expected: StructNode, actual: StructNode, path = ''): string | null {
  const here = `${path}/${expected.name}`;
  if (expected.name !== actual.name) return t('{0} : nom « {1} »', { 0: here, 1: actual.name });
  if (!expected.children) return null;
  const a = actual.children ?? [];
  if (a.length !== expected.children.length) return t('{0} : {1} éléments au lieu de {2}', { 0: here, 1: a.length, 2: expected.children.length });
  for (let i = 0; i < a.length; i++) {
    const d = diffStructure(expected.children[i], a[i], here);
    if (d) return d;
  }
  return null;
}
