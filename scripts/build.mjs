// Construit dist/ : bundle JS (esbuild) + fichiers statiques du plugin.
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { ICONS, ICON_COLORS, iconSvg } from '../src/ui/icon-defs.ts';
import { join } from 'node:path';

const watch = process.argv.includes('--watch');
const dist = 'dist';
if (!watch && existsSync(dist)) rmSync(dist, { recursive: true });
mkdirSync(dist, { recursive: true });
cpSync('plugin', dist, { recursive: true });

// Icônes de l'interface : une variante SVG par couleur (UXP ignore currentColor dans <img>).
mkdirSync(join(dist, 'icons', 'ui'), { recursive: true });
for (const name of Object.keys(ICONS)) {
  for (const [k, color] of Object.entries(ICON_COLORS)) writeFileSync(join(dist, 'icons', 'ui', `${name}-${k}.svg`), iconSvg(name, color));
}

const options = {
  entryPoints: ['src/index.ts'],
  bundle: true,
  outfile: join(dist, 'main.js'),
  format: 'iife',
  platform: 'neutral',
  target: ['es2020'],
  external: ['photoshop', 'uxp', 'os', 'fs'],
  sourcemap: watch ? 'inline' : false,
  minify: false,
  legalComments: 'none',
  banner: { js: '/* GIR Calendar Pro — GIR COMMUNICATION */' },
  logLevel: 'info',
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  console.log('Surveillance active (dist/).');
} else {
  await esbuild.build(options);
}
