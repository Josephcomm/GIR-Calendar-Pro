// Génère les icônes PNG du manifeste (pictogramme calendrier simple), sans dépendance.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';

function png(w, h, pixel) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = pixel(x, y);
      const o = y * (w * 4 + 1) + 1 + x * 4;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** Calendrier : cadre arrondi, barre de titre, grille de points. Anticrénelage par suréchantillonnage 4×. */
function icon(size, [r, g, b], accent) {
  const inside = (u, v) => {
    const m = 0.1, top = 0.16, rad = 0.1;
    if (u < m || u > 1 - m || v < top || v > 1 - m) return 0;
    const cx = Math.min(Math.max(u, m + rad), 1 - m - rad), cy = Math.min(Math.max(v, top + rad), 1 - m - rad);
    if ((u - cx) ** 2 + (v - cy) ** 2 > rad * rad) return 0;
    const stroke = 0.075;
    const edge = u < m + stroke || u > 1 - m - stroke || v > 1 - m - stroke;
    if (v < top + 0.2) return 2; // barre de titre
    if (edge) return 1;
    // points de la grille 3 × 3
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const px = 0.3 + i * 0.2, py = 0.52 + j * 0.13;
      if ((u - px) ** 2 + (v - py) ** 2 < 0.045 ** 2) return i === 2 && j === 2 ? 3 : 1;
    }
    return 0;
  };
  const tab = (u, v) => (v > 0.08 && v < 0.24 && ((u > 0.28 && u < 0.36) || (u > 0.64 && u < 0.72)) ? 1 : 0);
  return png(size, size, (x, y) => {
    let cov = 0, acc = 0;
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
      const u = (x + (sx + 0.5) / 4) / size, v = (y + (sy + 0.5) / 4) / size;
      const k = inside(u, v) || tab(u, v);
      if (k) cov++;
      if (k === 3) acc++;
    }
    const a = Math.round((cov / 16) * 255);
    return acc > 8 ? [...accent, a] : [r, g, b, a];
  });
}

const dir = 'plugin/icons';
const RED = [208, 58, 46];
for (const s of [1, 2]) {
  writeFileSync(`${dir}/panel-dark@${s}x.png`, icon(23 * s, [225, 225, 225], RED));
  writeFileSync(`${dir}/panel-light@${s}x.png`, icon(23 * s, [50, 50, 50], RED));
  writeFileSync(`${dir}/plugin@${s}x.png`, icon(48 * s, [60, 60, 60], RED));
}
console.log('Icônes générées.');
