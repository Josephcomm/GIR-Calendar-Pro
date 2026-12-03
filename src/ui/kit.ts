/**
 * Boîte à outils d'interface du panneau.
 * Contraintes UXP respectées : flexbox uniquement (pas de CSS Grid), pas de pseudo-éléments,
 * pas d'ombres portées, icônes en <img> SVG (une variante par couleur).
 */
import { h } from './dom.ts';
import { decimal, locale, t } from '../i18n/i18n.ts';

/* ------------------------------------------------------------------ */
/* Thème et icônes                                                     */
/* ------------------------------------------------------------------ */

export type Tone = 'm' | 'strong' | 'a' | 'w';
let dark = true;
const icons = new Set<HTMLImageElement>();

export function isDark(): boolean {
  return dark;
}

function srcFor(name: string, tone: Tone): string {
  const k = tone === 'strong' ? (dark ? 'd' : 'l') : tone;
  return `icons/ui/${name}-${k}.svg`;
}

export function icon(name: string, tone: Tone = 'm', size = 14): HTMLImageElement {
  const img = h('img', { class: 'ic', alt: '', width: size, height: size });
  img.dataset.name = name;
  img.dataset.tone = tone;
  img.style.width = `${size}px`;
  img.style.height = `${size}px`;
  img.src = srcFor(name, tone);
  icons.add(img);
  return img;
}

export function setTone(img: HTMLImageElement, tone: Tone): void {
  if (img.dataset.tone === tone) return;
  img.dataset.tone = tone;
  img.src = srcFor(img.dataset.name ?? '', tone);
}

export function setIcon(img: HTMLImageElement, name: string): void {
  img.dataset.name = name;
  img.src = srcFor(name, (img.dataset.tone as Tone) ?? 'm');
}

/** Applique le thème (sombre/clair) au document et aux icônes. */
export function applyThemeMode(isDarkMode: boolean): void {
  dark = isDarkMode;
  document.body.classList.toggle('dark', dark);
  document.body.classList.toggle('light', !dark);
  icons.forEach((img) => {
    if (!img.isConnected && !document.body.contains(img)) {
      icons.delete(img);
      return;
    }
    img.src = srcFor(img.dataset.name ?? '', (img.dataset.tone as Tone) ?? 'm');
  });
}

/** Thème courant de Photoshop (API UXP `document.theme`), sinon sombre. */
export function hostThemeIsDark(): boolean {
  try {
    const tpl = (document as unknown as { theme?: { getCurrent?: () => string } }).theme?.getCurrent?.();
    if (tpl) return !/light/i.test(tpl);
  } catch {
    /* API absente : thème sombre par défaut */
  }
  return true;
}

export function onHostThemeChange(cb: () => void): void {
  try {
    (document as unknown as { theme?: { onUpdated?: { addListener?: (f: () => void) => void } } }).theme?.onUpdated?.addListener?.(cb);
  } catch {
    /* non disponible */
  }
}

/* ------------------------------------------------------------------ */
/* Liaison des contrôles                                               */
/* ------------------------------------------------------------------ */

/** Registre des fonctions de rafraîchissement (contrôles → état courant). */
export class Refresh {
  private readonly fns = new Set<() => void>();
  add(f: () => void): () => void {
    this.fns.add(f);
    f();
    return f;
  }
  remove(f: () => void): void {
    this.fns.delete(f);
  }
  /** Oublie tous les contrôles (reconstruction du panneau). */
  clear(): void {
    this.fns.clear();
  }
  run(): void {
    this.fns.forEach((f) => {
      try {
        f();
      } catch (e) {
        console.error('[GIR Calendar] Rafraîchissement', e);
      }
    });
  }
}

export interface Bind<T> {
  get: () => T;
  set: (v: T) => void;
}

/* ------------------------------------------------------------------ */
/* Contrôles                                                           */
/* ------------------------------------------------------------------ */

export function tip(el: HTMLElement, text?: string): HTMLElement {
  if (text) el.setAttribute('title', text);
  return el;
}

/** Ligne libellé + contrôle (le libellé peut servir de poignée de glissement). */
export function row(label: string, control: HTMLElement, hint?: string): HTMLElement {
  return tip(h('div', { class: 'row' }, h('span', { class: 'row-l', text: label }), h('div', { class: 'row-c' }, control)), hint);
}

export function sectionTitle(text: string, right?: HTMLElement): HTMLElement {
  // Majuscules en JS : text-transform n'est pas fiable dans UXP.
  return h('div', { class: 'sh' }, h('span', { text: text.toLocaleUpperCase(locale()) }), right ?? null);
}

/**
 * Champ numérique compact avec unité.
 * ↑/↓ : ±pas, Maj+↑/↓ : ±10 pas, Entrée : valider, Échap : annuler.
 * Glisser horizontalement sur l'étiquette ou l'unité modifie la valeur (comme dans Photoshop).
 */
export function num(r: Refresh, b: Bind<number>, o: { min?: number; max?: number; step?: number | (() => number); unit?: string | (() => string); label?: string; iconName?: string; hint?: string; decimals?: number; width?: number } = {}): HTMLElement {
  const stepOf = (): number => (typeof o.step === 'function' ? o.step() : o.step ?? 1);
  const decOf = (): number => o.decimals ?? (stepOf() < 1 ? (String(stepOf()).split('.')[1]?.length ?? 2) : 0);
  const clamp = (v: number): number => Math.min(o.max ?? Infinity, Math.max(o.min ?? -Infinity, v));
  const fmt = (v: number): string => (Number.isFinite(v) ? decimal(Math.round(v * 10 ** decOf()) / 10 ** decOf()) : '');
  // Valeur affichée dans un élément dessiné par le plugin : le champ natif d'UXP (fond noir, non
  // stylable) n'apparaît que pendant la saisie, en variante « discrète ».
  const val = h('span', { class: 'num-v', tabindex: 0, role: 'spinbutton' });
  const input = h('input', { type: 'text', class: 'num-in' });
  input.style.display = 'none';
  let editing = false;
  const show = (): void => {
    val.textContent = fmt(b.get());
    val.setAttribute('aria-valuenow', String(b.get()));
  };
  const stepBy = (dir: number, big: boolean): void => {
    b.set(clamp(Math.round((b.get() + dir * stepOf() * (big ? 10 : 1)) * 1e6) / 1e6));
    show();
    if (editing) input.value = fmt(b.get());
  };
  const parse = (): number => {
    const raw = input.value.trim().replace(/,/g, '.').replace(/[^\d.\-+*/]/g, '');
    let v = Number(raw);
    // Petites opérations : « 210/2 », « 12+3 », « 4*1,5 ».
    const op = /^(-?[\d.]+)\s*([+\-*/])\s*(-?[\d.]+)$/.exec(raw);
    if ((!raw || !Number.isFinite(v)) && op) {
      const a = Number(op[1]);
      const c = Number(op[3]);
      v = op[2] === '+' ? a + c : op[2] === '-' ? a - c : op[2] === '*' ? a * c : c !== 0 ? a / c : NaN;
    }
    return raw ? v : NaN;
  };
  const stop = (apply: boolean): void => {
    if (!editing) return;
    editing = false;
    if (apply) {
      const v = parse();
      if (Number.isFinite(v)) b.set(clamp(v));
    }
    input.style.display = 'none';
    val.style.display = '';
    show();
  };
  const edit = (initial?: string): void => {
    if (editing) return;
    editing = true;
    input.value = initial ?? fmt(b.get());
    val.style.display = 'none';
    input.style.display = '';
    try {
      input.focus();
      if (initial === undefined) input.select();
    } catch {
      /* focus indisponible */
    }
  };
  val.addEventListener('click', () => edit());
  val.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      stepBy(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey);
    } else if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      edit();
    } else if (/^[0-9,.\-]$/.test(e.key)) {
      e.preventDefault();
      edit(e.key);
    }
  });
  input.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const v = parse();
      if (Number.isFinite(v)) b.set(clamp(v));
      stepBy(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      stop(true);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      stop(false);
    }
  });
  input.addEventListener('blur', () => stop(true));
  r.add(() => {
    if (!editing) show();
  });
  const box = tip(h('div', { class: 'num' }), o.hint);
  if (o.width) box.style.width = `${o.width}px`;
  const grip = o.iconName ? icon(o.iconName, 'm', 13) : o.label ? h('span', { class: 'num-l', text: o.label }) : null;
  if (grip) {
    grip.classList.add('scrub');
    box.appendChild(grip);
  }
  box.appendChild(val);
  box.appendChild(input);
  if (o.unit) {
    const unit = o.unit;
    const u = h('span', { class: 'num-u scrub' });
    box.appendChild(u);
    r.add(() => {
      u.textContent = typeof unit === 'function' ? unit() : unit;
    });
  }
  // Glisser pour modifier (sur l'icône, l'étiquette ou l'unité), comme dans Photoshop.
  const scrubbers = Array.from(box.querySelectorAll('.scrub')) as HTMLElement[];
  for (const sEl of scrubbers) {
    sEl.addEventListener('mousedown', (e: MouseEvent) => {
      e.preventDefault();
      stop(true);
      const x0 = e.clientX;
      const v0 = b.get();
      const move = (ev: MouseEvent): void => {
        const dx = ev.clientX - x0;
        const v = clamp(Math.round((v0 + Math.round(dx / 3) * stepOf() * (ev.shiftKey ? 10 : 1)) * 1e6) / 1e6);
        if (v !== b.get()) {
          b.set(v);
          show();
        }
      };
      const up = (): void => {
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', up);
      };
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', up);
    });
  }
  return box;
}

export interface SegOption<T> {
  value: T;
  label?: string;
  iconName?: string;
  hint?: string;
}

/** Bouton segmenté (choix exclusif). `fill` : occupe toute la largeur. */
export function seg<T>(r: Refresh, b: Bind<T>, options: SegOption<T>[], o: { fill?: boolean; compact?: boolean } = {}): HTMLElement {
  const box = h('div', { class: `seg${o.fill ? ' fill' : ''}${o.compact ? ' compact' : ''}`, role: 'radiogroup' });
  const items = options.map((opt) => {
    const it = h('div', { class: 'seg-i', tabindex: 0, role: 'radio' });
    tip(it, opt.hint ?? (opt.iconName && opt.label ? undefined : opt.hint));
    let img: HTMLImageElement | null = null;
    if (opt.iconName) {
      img = icon(opt.iconName, 'm', 13);
      it.appendChild(img);
    }
    if (opt.label) it.appendChild(h('span', { text: opt.label }));
    const pick = (): void => b.set(opt.value);
    it.addEventListener('click', pick);
    it.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pick();
      }
    });
    box.appendChild(it);
    return { it, img, opt };
  });
  r.add(() => {
    const cur = b.get();
    for (const { it, img, opt } of items) {
      const on = opt.value === cur;
      it.classList.toggle('on', on);
      it.setAttribute('aria-checked', String(on));
      if (img) setTone(img, on ? 'strong' : 'm');
    }
  });
  return box;
}

/** Interrupteur (option binaire). Espace / Entrée basculent. */
export function toggle(r: Refresh, b: Bind<boolean>, hint?: string): HTMLElement {
  const knob = h('div', { class: 'sw-k' });
  const sw = tip(h('div', { class: 'sw', tabindex: 0, role: 'switch' }, knob), hint);
  const flip = (): void => b.set(!b.get());
  sw.addEventListener('click', flip);
  sw.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      flip();
    }
  });
  r.add(() => {
    const on = Boolean(b.get());
    sw.classList.toggle('on', on);
    sw.setAttribute('aria-checked', String(on));
  });
  return sw;
}

export function toggleRow(r: Refresh, label: string, b: Bind<boolean>, hint?: string): HTMLElement {
  const sw = toggle(r, b);
  const el = h('div', { class: 'row trow' }, h('span', { class: 'row-l grow', text: label }), sw);
  el.addEventListener('click', (e: MouseEvent) => {
    if (e.target !== sw && !sw.contains(e.target as Node)) b.set(!b.get());
  });
  return tip(el, hint);
}

/** Liste déroulante native (style harmonisé). */
export function select<T extends string | number>(r: Refresh, b: Bind<T>, options: [T, string][], hint?: string): HTMLElement {
  const sel = h('select', { class: 'sel' });
  options.forEach(([v, l]) => sel.appendChild(h('option', { value: String(v), text: l })));
  sel.addEventListener('change', () => {
    const o = options[sel.selectedIndex];
    if (o) b.set(o[0]);
  });
  r.add(() => {
    sel.selectedIndex = options.findIndex(([v]) => v === b.get());
  });
  return tip(sel, hint);
}

export function textInput(r: Refresh, b: Bind<string>, placeholder = '', hint?: string): HTMLInputElement {
  const input = h('input', { type: 'text', class: 'txt', placeholder });
  input.addEventListener('change', () => b.set(input.value));
  input.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') input.blur();
  });
  r.add(() => {
    if (document.activeElement !== input) input.value = b.get();
  });
  if (hint) input.setAttribute('title', hint);
  return input;
}

export function button(label: string, onClick: () => void, o: { kind?: 'primary' | 'quiet' | 'danger' | 'default'; iconName?: string; hint?: string; small?: boolean } = {}): HTMLElement {
  const kind = o.kind ?? 'default';
  const btn = h('div', { class: `btn ${kind}${o.small ? ' small' : ''}`, tabindex: 0, role: 'button' });
  if (o.iconName) btn.appendChild(icon(o.iconName, kind === 'primary' ? 'w' : 'm', 13));
  if (label) btn.appendChild(h('span', { text: label }));
  btn.addEventListener('click', () => {
    if (!btn.classList.contains('disabled')) onClick();
  });
  btn.addEventListener('keydown', (e: KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && !btn.classList.contains('disabled')) {
      e.preventDefault();
      onClick();
    }
  });
  return tip(btn, o.hint);
}

export function iconButton(name: string, hint: string, onClick: () => void, cls = ''): HTMLElement {
  const btn = h('div', { class: `ib ${cls}`, tabindex: 0, role: 'button', title: hint });
  btn.appendChild(icon(name, 'm', 14));
  btn.addEventListener('click', onClick);
  btn.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  });
  return btn;
}

export function setDisabled(el: HTMLElement, disabled: boolean): void {
  el.classList.toggle('disabled', disabled);
}

/** Bloc repliable (réglages avancés). */
export function disclosure(title: string, build: () => HTMLElement[], open = false, onToggle?: (open: boolean) => void): HTMLElement {
  const chev = icon('right', 'm', 11);
  const head = h('div', { class: 'disc-h', tabindex: 0, role: 'button' }, chev, h('span', { text: title }));
  const body = h('div', { class: 'disc-b' });
  const box = h('div', { class: 'disc' }, head, body);
  let built = false;
  const set = (v: boolean): void => {
    if (v && !built) {
      build().forEach((e) => body.appendChild(e));
      built = true;
    }
    box.classList.toggle('open', v);
    setIcon(chev, v ? 'down' : 'right');
  };
  const flip = (): void => {
    const v = !box.classList.contains('open');
    set(v);
    onToggle?.(v);
  };
  head.addEventListener('click', flip);
  head.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      flip();
    }
  });
  set(open);
  return box;
}

/** Puces (filtres, éléments typographiques…). */
export function chips<T>(r: Refresh, b: Bind<T>, options: { value: T; label: string }[], o: { scroll?: boolean } = {}): HTMLElement {
  const box = h('div', { class: `chips${o.scroll ? ' scroll' : ''}` });
  const items = options.map((opt) => {
    const c = h('div', { class: 'chip', tabindex: 0, role: 'radio', text: opt.label });
    c.addEventListener('click', () => b.set(opt.value));
    c.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        b.set(opt.value);
      }
    });
    box.appendChild(c);
    return { c, opt };
  });
  r.add(() => items.forEach(({ c, opt }) => c.classList.toggle('on', opt.value === b.get())));
  return box;
}

/* ------------------------------------------------------------------ */
/* Fenêtres flottantes (couleur, police, enregistrement…)              */
/* ------------------------------------------------------------------ */

let openPop: { el: HTMLElement; close: () => void } | null = null;
let popHost: HTMLElement | null = null;

export function setPopoverHost(el: HTMLElement): void {
  popHost = el;
  document.addEventListener('mousedown', (e: MouseEvent) => {
    if (!openPop) return;
    const tpl = e.target as Node;
    if (!openPop.el.contains(tpl)) closePopover();
  });
  document.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') closePopover();
  });
}

export function closePopover(): void {
  if (!openPop) return;
  const p = openPop;
  openPop = null;
  p.close();
}

/** Ouvre `content` sous (ou au-dessus de) `anchor`, contenu dans le panneau. */
export function popover(anchor: HTMLElement, content: HTMLElement, o: { width?: number; above?: boolean } = {}): void {
  closePopover();
  if (!popHost) return;
  const host = popHost;
  const pop = h('div', { class: 'pop' }, content);
  const hr = host.getBoundingClientRect();
  const ar = anchor.getBoundingClientRect();
  const w = Math.min(o.width ?? 260, hr.width - 16);
  pop.style.width = `${w}px`;
  let left = ar.left - hr.left;
  if (left + w > hr.width - 8) left = hr.width - 8 - w;
  pop.style.left = `${Math.max(8, left)}px`;
  host.appendChild(pop);
  const ph = pop.getBoundingClientRect().height;
  const below = ar.bottom - hr.top + 4;
  const above = ar.top - hr.top - ph - 4;
  pop.style.top = `${o.above || below + ph > hr.height - 8 ? Math.max(8, above) : below}px`;
  openPop = { el: pop, close: () => pop.remove() };
}

/* ------------------------------------------------------------------ */
/* Couleur                                                             */
/* ------------------------------------------------------------------ */

export const SWATCHES = [
  '#000000', '#1a1a1a', '#3a3a3a', '#6b6b6b', '#9b9b9b', '#c8c8c8', '#ececec', '#ffffff',
  '#c0392b', '#e26a1b', '#e0b341', '#b8953f', '#1e7d4f', '#127475', '#0b4f8a', '#2c6fbb',
  '#6c3fa0', '#a5766c', '#ce1126', '#002654', '#16324f', '#f6e7e5', '#e2ecf6', '#fdebd0',
];

export function hexToCmyk(hex: string): [number, number, number, number] {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return [0, 0, 0, 100];
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => parseInt(x, 16) / 255);
  const k = 1 - Math.max(r, g, b);
  if (k >= 1) return [0, 0, 0, 100];
  const c = (1 - r - k) / (1 - k), mg = (1 - g - k) / (1 - k), y = (1 - b - k) / (1 - k);
  return [c, mg, y, k].map((v) => Math.round(v * 100)) as [number, number, number, number];
}

export function parseCmyk(s: string): [number, number, number, number] | null {
  const m = /^cmyk\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)$/i.exec(s);
  return m ? [+m[1], +m[2], +m[3], +m[4]] : null;
}

/** Libellé court d'une couleur : « #1A1A1A » ou « C0 M100 J100 N10 ». */
export function colorLabel(c: string): string {
  const k = parseCmyk(c);
  return k ? `C${k[0]} M${k[1]} J${k[2]} N${k[3]}` : c.toUpperCase();
}

/** Champ couleur : pastille + valeur ; clic → nuancier, hexadécimal et CMJN. */
export function colorField(r: Refresh, b: Bind<string>, toCss: (c: string) => string, recent: () => string[], pushRecent: (c: string) => void): HTMLElement {
  const sw = h('div', { class: 'cf-sw' });
  const lab = h('span', { class: 'cf-l' });
  const field = h('div', { class: 'cf', tabindex: 0, role: 'button', title: t('Choisir une couleur') }, sw, lab);
  r.add(() => {
    const c = b.get();
    sw.style.backgroundColor = toCss(c);
    lab.textContent = colorLabel(c);
  });
  const open = (): void => {
    const apply = (c: string): void => {
      b.set(c);
      pushRecent(c);
      refreshPop();
    };
    const hexIn = h('input', { type: 'text', class: 'txt mono' });
    const cm = [0, 0, 0, 0].map(() => h('input', { type: 'text', class: 'txt mono cmyk' }));
    const cur = h('div', { class: 'cf-cur' });
    const refreshPop = (): void => {
      const c = b.get();
      cur.style.backgroundColor = toCss(c);
      const k = parseCmyk(c) ?? hexToCmyk(c);
      if (document.activeElement !== hexIn) hexIn.value = parseCmyk(c) ? '' : c.toUpperCase();
      cm.forEach((inp, i) => {
        if (document.activeElement !== inp) inp.value = String(k[i]);
      });
    };
    hexIn.setAttribute('placeholder', '#RRGGBB');
    hexIn.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter') hexIn.blur();
    });
    hexIn.addEventListener('change', () => {
      let v = hexIn.value.trim();
      if (/^[0-9a-f]{6}$/i.test(v)) v = `#${v}`;
      if (/^#[0-9a-f]{6}$/i.test(v)) apply(v.toLowerCase());
      else refreshPop();
    });
    cm.forEach((inp) => {
      inp.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Enter') inp.blur();
      });
      inp.addEventListener('change', () => {
        const vals = cm.map((x) => Math.max(0, Math.min(100, Math.round(Number(x.value.replace(',', '.')) || 0))));
        apply(`cmyk(${vals.join(',')})`);
      });
    });
    const grid = h('div', { class: 'swg' });
    const addSw = (c: string, parent: HTMLElement): void => {
      const s = h('div', { class: 'swg-i', title: colorLabel(c), tabindex: 0 });
      s.style.backgroundColor = toCss(c);
      s.addEventListener('click', () => apply(c));
      parent.appendChild(s);
    };
    SWATCHES.forEach((c) => addSw(c, grid));
    const rec = recent();
    const recRow = h('div', { class: 'swg' });
    rec.forEach((c) => addSw(c, recRow));
    const cmLabels = [t('C'), t('M'), t('J'), t('N')];
    const content = h('div', { class: 'cpk' },
      h('div', { class: 'cpk-top' }, cur, h('div', { class: 'cpk-hex' }, h('span', { class: 'cap', text: t('Hexadécimal (RVB)') }), hexIn)),
      h('div', { class: 'cap', text: t('CMJN (valeurs exactes en document CMJN)') }),
      h('div', { class: 'cpk-cmyk' }, ...cm.map((inp, i) => h('div', { class: 'cpk-c' }, h('span', { class: 'cap', text: cmLabels[i] }), inp))),
      h('div', { class: 'cap', text: t('Nuancier') }),
      grid,
      rec.length ? h('div', { class: 'cap', text: t('Récentes') }) : null,
      rec.length ? recRow : null,
    );
    refreshPop();
    popover(field, content, { width: 248 });
  };
  field.addEventListener('click', open);
  field.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  });
  return field;
}

/* ------------------------------------------------------------------ */
/* Police                                                              */
/* ------------------------------------------------------------------ */

export interface FontEntry {
  postScriptName: string;
  family: string;
  style: string;
}

export function fontField(r: Refresh, b: Bind<string>, fonts: FontEntry[]): HTMLElement {
  const aa = h('span', { class: 'ff-aa', text: 'Aa' });
  const fam = h('span', { class: 'ff-f' });
  const sty = h('span', { class: 'ff-s' });
  const field = h('div', { class: 'ff', tabindex: 0, role: 'button', title: t('Choisir la police') }, aa, fam, sty, icon('down', 'm', 11));
  const byPs = new Map(fonts.map((f) => [f.postScriptName, f]));
  r.add(() => {
    const ps = b.get();
    const f = byPs.get(ps);
    fam.textContent = f ? f.family : ps;
    sty.textContent = f ? f.style : fonts.length ? t('non installée') : '';
    field.classList.toggle('missing', fonts.length > 0 && !f);
    aa.style.fontFamily = f ? `"${f.family}"` : '';
  });
  const open = (): void => {
    const search = h('input', { type: 'text', class: 'txt', placeholder: fonts.length ? t('Rechercher parmi {0} polices…', { 0: fonts.length }) : t('Nom PostScript (ex. ArialMT)') });
    const list = h('div', { class: 'fl' });
    let shown: FontEntry[] = [];
    let sel = 0;
    const pick = (f: FontEntry | string): void => {
      b.set(typeof f === 'string' ? f : f.postScriptName);
      closePopover();
    };
    const draw = (): void => {
      while (list.firstChild) list.removeChild(list.firstChild);
      const q = search.value.trim().toLowerCase();
      const cur = b.get();
      const curFam = byPs.get(cur)?.family;
      shown = (q ? fonts.filter((f) => `${f.family} ${f.style} ${f.postScriptName}`.toLowerCase().includes(q)) : fonts.filter((f) => f.family === curFam)).slice(0, 60);
      if (!q && !shown.length) shown = fonts.slice(0, 60);
      sel = Math.max(0, shown.findIndex((f) => f.postScriptName === cur));
      shown.forEach((f, i) => {
        const it = h('div', { class: `fl-i${i === sel ? ' on' : ''}` }, h('span', { class: 'fl-f', text: f.family }), h('span', { class: 'fl-s', text: f.style }));
        it.querySelector('.fl-f')?.setAttribute('style', `font-family:"${f.family}"`);
        it.addEventListener('click', () => pick(f));
        list.appendChild(it);
      });
      if (!shown.length) list.appendChild(h('div', { class: 'empty', text: fonts.length ? t('Aucune police trouvée.') : t('Liste des polices indisponible : saisissez le nom PostScript puis Entrée.') }));
    };
    search.addEventListener('input', draw);
    search.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        sel = Math.max(0, Math.min(shown.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1)));
        Array.from(list.children).forEach((c, i) => (c as HTMLElement).classList.toggle('on', i === sel));
      } else if (e.key === 'Enter') {
        if (shown[sel]) pick(shown[sel]);
        else if (!fonts.length && search.value.trim()) pick(search.value.trim());
      }
    });
    draw();
    popover(field, h('div', { class: 'fpk' }, search, list), { width: 280 });
    search.focus();
  };
  field.addEventListener('click', open);
  field.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  });
  return field;
}
