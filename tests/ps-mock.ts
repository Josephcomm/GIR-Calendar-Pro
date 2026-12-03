/**
 * Émulateur minimal de Photoshop (module `photoshop` d'UXP) pour tester le rendu hors Photoshop.
 * Couvre : batchPlay (make / select / set / get / hide / show / delete, guides, XMP),
 * app.activeDocument.layers (arborescence, move), documents, constants.
 * Options : `throwOnCall` (exception au N-ième appel batchPlay), `groupInsideSelected` (règle de
 * placement : false = un nouvel élément se place AU-DESSUS du groupe sélectionné au lieu de dedans).
 */
export interface MockLayer {
  id: number;
  name: string;
  group: boolean;
  visible: boolean;
  parent: MockLayer | null;
  kids: MockLayer[];
}

export interface MockOptions {
  throwOnCall?: number;
  groupInsideSelected?: boolean;
}

export class MockPhotoshop {
  calls = 0;
  private next = 1;
  readonly opts: MockOptions;
  docs: MockDoc[] = [];
  active: MockDoc | null = null;

  constructor(opts: MockOptions = {}) {
    this.opts = { groupInsideSelected: true, ...opts };
  }

  private docSeq = 100;
  newDoc(w = 2000, h = 3000, title = 'Sans titre'): MockDoc {
    const d = new MockDoc(this, this.docSeq++, w, h);
    d.title = title;
    this.docs.push(d);
    this.active = d;
    return d;
  }

  allocId(): number {
    return this.next++;
  }

  /** Module `photoshop` à exposer via require(). */
  module(): unknown {
    const self = this;
    return {
      action: {
        batchPlay: async (descs: Record<string, unknown>[]) => {
          self.calls++;
          if (self.opts.throwOnCall && self.calls === self.opts.throwOnCall) throw new Error('Erreur simulée de batchPlay');
          const doc = self.active as MockDoc;
          return descs.map((d) => doc.exec(d));
        },
      },
      app: {
        get activeDocument() {
          return self.active ? self.active.dom() : null;
        },
        set activeDocument(d: { id: number }) {
          self.active = self.docs.find((x) => x.id === d.id) ?? self.active;
        },
        get documents() {
          const list = self.docs.map((d) => d.dom()) as unknown[] & { add?: unknown };
          list.add = async (o: { width: number; height: number; name?: string }) => self.newDoc(o.width, o.height, o.name).dom();
          return list;
        },
        fonts: [],
        version: 'mock',
      },
      constants: { ElementPlacement: { PLACEBEFORE: 'before', PLACEAFTER: 'after', PLACEINSIDE: 'inside' }, NewDocumentMode: { RGB: 'rgb', CMYK: 'cmyk' }, DocumentFill: { WHITE: 'white', TRANSPARENT: 'transparent' } },
      core: { executeAsModal: async (fn: (ctx: unknown) => Promise<unknown>) => fn({ isCancelled: false, hostControl: undefined }) },
    };
  }
}

export class MockDoc {
  readonly ps: MockPhotoshop;
  readonly id: number;
  readonly width: number;
  readonly height: number;
  readonly root: MockLayer;
  activeLayer: MockLayer | null = null;
  xmp = '';
  closed = false;
  title = 'Sans titre';
  /** Nombre d'opérations modifiantes (simule l'historique). */
  history = 1;

  constructor(ps: MockPhotoshop, id: number, w: number, h: number) {
    this.ps = ps;
    this.id = id;
    this.width = w;
    this.height = h;
    this.root = { id: 0, name: '#doc', group: true, visible: true, parent: null, kids: [] };
    // Calque d'arrière-plan
    const bg: MockLayer = { id: ps.allocId(), name: 'Arrière-plan', group: false, visible: true, parent: this.root, kids: [] };
    this.root.kids.push(bg);
    this.activeLayer = bg;
  }

  all(l: MockLayer = this.root, out: MockLayer[] = []): MockLayer[] {
    for (const k of l.kids) {
      out.push(k);
      this.all(k, out);
    }
    return out;
  }

  byId(id: number): MockLayer | undefined {
    return this.all().find((l) => l.id === id);
  }

  byName(n: string): MockLayer | undefined {
    const f = this.all().filter((l) => l.name === n);
    if (f.length !== 1) throw new Error(`select par nom ambigu ou absent : ${n}`);
    return f[0];
  }

  private target(d: Record<string, unknown>, key = '_target'): MockLayer | undefined {
    const t = (d[key] as { _ref: string; _id?: number; _name?: string; _enum?: string }[] | undefined)?.find((x) => x._ref === 'layer');
    if (!t) return undefined;
    if (t._id !== undefined) return this.byId(t._id);
    if (t._name !== undefined) return this.byName(t._name);
    return this.activeLayer ?? undefined;
  }

  insert(l: MockLayer): void {
    const a = this.activeLayer;
    if (!a) {
      l.parent = this.root;
      this.root.kids.unshift(l);
    } else if (a.group && this.ps.opts.groupInsideSelected) {
      l.parent = a;
      a.kids.unshift(l);
    } else {
      const p = a.parent as MockLayer;
      l.parent = p;
      p.kids.splice(p.kids.indexOf(a), 0, l);
    }
    this.activeLayer = l;
  }

  detach(l: MockLayer): void {
    const p = l.parent as MockLayer;
    p.kids.splice(p.kids.indexOf(l), 1);
  }

  exec(d: Record<string, unknown>): Record<string, unknown> {
    const o = d._obj as string;
    if (['make', 'set', 'delete', 'hide', 'show', 'move', 'transform'].includes(o)) this.history++;
    const refs = (d._target as { _ref?: string; _property?: string }[] | undefined) ?? [];
    switch (o) {
      case 'make': {
        if ((refs[0] as { _ref: string })?._ref === 'guide') return {};
        const using = d.using as { _obj: string; name?: string };
        const l: MockLayer = { id: this.ps.allocId(), name: using.name ?? (using._obj === 'layerSection' ? 'Groupe' : 'Calque'), group: using._obj === 'layerSection', visible: true, parent: null, kids: [] };
        this.insert(l);
        return { layerID: l.id };
      }
      case 'select': {
        const l = this.target(d);
        if (!l) throw new Error('select : calque introuvable');
        this.activeLayer = l;
        return {};
      }
      case 'set': {
        if (refs.some((r) => r._property === 'XMPMetadataAsUTF8')) {
          this.xmp = (d.to as { XMPMetadataAsUTF8: string }).XMPMetadataAsUTF8;
          return {};
        }
        const l = this.target(d);
        const to = d.to as { name?: string };
        if (l && to.name !== undefined) l.name = to.name;
        return {};
      }
      case 'get': {
        const prop = refs.find((r) => r._property)?._property;
        if (prop === 'XMPMetadataAsUTF8') return { XMPMetadataAsUTF8: this.xmp };
        if (prop === 'selection') return { _obj: 'error', message: 'pas de sélection' };
        const l = this.target(d) ?? undefined;
        if (prop === 'layerID') return { layerID: l?.id };
        if (prop === 'parentLayerID') return { parentLayerID: l?.parent && l.parent !== this.root ? l.parent.id : -1 };
        return {};
      }
      case 'hide':
      case 'show': {
        const l = this.target(d, 'null');
        if (l) l.visible = o === 'show';
        return {};
      }
      case 'delete': {
        const l = this.target(d);
        if (l) {
          this.detach(l);
          if (this.activeLayer && (this.activeLayer === l || !this.byId(this.activeLayer.id))) this.activeLayer = this.root.kids[0] ?? null;
        }
        return {};
      }
      default:
        return {};
    }
  }

  /** Vue DOM (layers, move, close…). */
  dom(): unknown {
    const doc = this;
    const wrap = (l: MockLayer): unknown => ({
      id: l.id,
      name: l.name,
      visible: l.visible,
      get layers() {
        return l.group ? l.kids.map(wrap) : undefined;
      },
      boundsNoEffects: { left: 0, top: 0, right: doc.width, bottom: doc.height },
      move(rel: { id: number }, where: string) {
        const r = doc.byId(rel.id);
        if (!r) return;
        doc.detach(l);
        if (where === 'inside') {
          l.parent = r;
          r.kids.unshift(l);
        } else {
          const p = r.parent as MockLayer;
          l.parent = p;
          p.kids.splice(p.kids.indexOf(r) + (where === 'after' ? 1 : 0), 0, l);
        }
      },
    });
    return {
      id: doc.id,
      title: doc.title,
      saved: false,
      get historyStates() {
        return new Array(doc.history);
      },
      get activeHistoryState() {
        return { id: doc.history };
      },
      width: doc.width,
      height: doc.height,
      resolution: 300,
      get layers() {
        return doc.root.kids.map(wrap);
      },
      get activeLayers() {
        return doc.activeLayer ? [wrap(doc.activeLayer)] : [];
      },
      closeWithoutSaving: async () => {
        doc.closed = true;
        doc.ps.docs = doc.ps.docs.filter((x) => x !== doc);
        if (doc.ps.active === doc) doc.ps.active = doc.ps.docs[0] ?? null;
      },
    };
  }
}

/** Installe le module simulé : `require('photoshop')` renverra l'émulateur. */
export function installMock(ps: MockPhotoshop): void {
  (globalThis as { require?: (n: string) => unknown }).require = (n: string) => {
    if (n === 'photoshop') return ps.module();
    if (n === 'uxp') {
      const files: { name: string; delete: () => Promise<void>; getMetadata: () => Promise<{ size: number }> }[] = [];
      const folder = {
        getEntries: async () => files.slice(),
        createFile: async (name: string) => {
          const f = { name, delete: async () => void files.splice(files.indexOf(f), 1), getMetadata: async () => ({ size: 1234 }) };
          files.push(f);
          return f;
        },
      };
      return { storage: { localFileSystem: { getTemporaryFolder: async () => folder, createSessionToken: () => 'jeton' } }, versions: { uxp: 'mock' } };
    }
    throw new Error(`module inconnu ${n}`);
  };
}
