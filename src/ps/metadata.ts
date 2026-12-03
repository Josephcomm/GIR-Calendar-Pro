/**
 * Mémorisation des calendriers générés dans les métadonnées XMP du document (voyagent avec le PSD).
 * Permet de retrouver un calendrier pour changer son année ou ses styles sans le redessiner à la main.
 * Le bloc XMP utilise un espace de noms propre ; le reste des métadonnées n'est pas modifié.
 */
import type { CalendarConfig } from '../model/types.ts';
import { getDocPropertyDesc, setXmpDesc } from './descriptors.ts';
import { t } from '../i18n/i18n.ts';

export const XMP_NS = 'http://ns.gircommunication.com/calendarpro/1.0/';

export interface StoredCalendar {
  rootId: number;
  name: string;
  config: CalendarConfig;
  /** Index de page (pagination) et placement utilisé. */
  page: number;
  placement: { x: number; y: number; w: number; h: number } | null;
  createdAt: string;
}

export interface StoreData {
  version: 1;
  calendars: StoredCalendar[];
}

const escapeXml = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unescapeXml = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const BLOCK = /<rdf:Description[^>]*xmlns:gircal="[^"]*"[^>]*>[\s\S]*?<\/rdf:Description>/;

/** Extrait nos données d'une chaîne XMP (fonction pure, testée). */
export function readFromXmp(xmp: string): StoreData {
  const m = BLOCK.exec(xmp);
  if (!m) return { version: 1, calendars: [] };
  const d = /<gircal:data>([\s\S]*?)<\/gircal:data>/.exec(m[0]);
  if (!d) return { version: 1, calendars: [] };
  try {
    const parsed = JSON.parse(unescapeXml(d[1])) as StoreData;
    return Array.isArray(parsed.calendars) ? parsed : { version: 1, calendars: [] };
  } catch (e) {
    console.warn('[GIR Calendar] Métadonnées illisibles', e);
    return { version: 1, calendars: [] };
  }
}

/** Écrit nos données dans une chaîne XMP en conservant le reste (fonction pure, testée). */
export function writeToXmp(xmp: string, data: StoreData): string {
  const block = `<rdf:Description rdf:about="" xmlns:gircal="${XMP_NS}"><gircal:data>${escapeXml(JSON.stringify(data))}</gircal:data></rdf:Description>`;
  if (BLOCK.test(xmp)) return xmp.replace(BLOCK, block);
  if (xmp.includes('</rdf:RDF>')) return xmp.replace('</rdf:RDF>', `${block}</rdf:RDF>`);
  return `<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">${block}</rdf:RDF></x:xmpmeta>`;
}

const ps = (): any => require('photoshop'); // eslint-disable-line @typescript-eslint/no-explicit-any

export async function loadStore(docId: number): Promise<StoreData> {
  const [r] = await ps().action.batchPlay([getDocPropertyDesc(docId, 'XMPMetadataAsUTF8')], {});
  return readFromXmp(typeof r?.XMPMetadataAsUTF8 === 'string' ? r.XMPMetadataAsUTF8 : '');
}

/** À appeler dans executeAsModal. */
export async function saveStore(docId: number, data: StoreData): Promise<void> {
  const [r] = await ps().action.batchPlay([getDocPropertyDesc(docId, 'XMPMetadataAsUTF8')], {});
  const xmp = writeToXmp(typeof r?.XMPMetadataAsUTF8 === 'string' ? r.XMPMetadataAsUTF8 : '', data);
  const [res] = await ps().action.batchPlay([setXmpDesc(docId, xmp)], { modalBehavior: 'execute' });
  if (res && res._obj === 'error') throw new Error(t('Écriture des métadonnées impossible : {0}', { 0: res.message ?? '' }));
}

/** Identifiants de tous les calques du document (pour ignorer les calendriers supprimés à la main). */
export function existingLayerIds(doc: any): Set<number> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const ids = new Set<number>();
  const walk = (layers: any[]): void => { // eslint-disable-line @typescript-eslint/no-explicit-any
    for (const l of layers) {
      ids.add(l.id);
      if (l.layers) walk(l.layers);
    }
  };
  walk(doc.layers);
  return ids;
}
