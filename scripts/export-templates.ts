// Écrit chaque modèle intégré dans templates/<id>.gircal.json (importable depuis le panneau).
import { writeFileSync, mkdirSync } from 'node:fs';
import { TEMPLATES } from '../src/model/templates.ts';
mkdirSync('templates', { recursive: true });
for (const t of TEMPLATES) writeFileSync(`templates/${t.id}.gircal.json`, JSON.stringify({ format: 'gir-calendar-pro/template', version: 1, template: t }, null, 2));
console.log(`${TEMPLATES.length} modèles exportés.`);
