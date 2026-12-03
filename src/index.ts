/* Point d'entrée du panneau GIR Calendar Pro. */
import { mount } from './ui/main.ts';
import { t } from './i18n/i18n.ts';

function start(): void {
  const root = document.getElementById('app');
  if (!root) return;
  try {
    mount(root);
  } catch (e) {
    console.error('[GIR Calendar] Démarrage impossible', e);
    root.textContent = t('GIR Calendar Pro n’a pas pu démarrer : {0}', { 0: e instanceof Error ? e.message : String(e) });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
