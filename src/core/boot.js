/**
 * ATOM LAB — page boot.
 *
 * Order matters: dictionary first (so shell markup can be translated on the way
 * in), then the shell, then one translation pass over the whole document.
 */

import { initI18n, setLang, currentLang, apply } from './i18n.js';
import { renderShell } from '../ui/shell.js';
import { renderSocialLists } from '../ui/social.js';
import { markActiveNav } from './nav.js';

function wireLanguageSwitch() {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-lang]');
    if (!button) return;
    const next = button.dataset.lang;
    if (next && next !== currentLang()) setLang(next);
  });

  document.addEventListener('atomlab:langchange', () => {
    renderSocialLists();
    document.querySelectorAll('[data-lang]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.lang === currentLang()));
    });
  });
}

export async function boot() {
  const page = document.body.dataset.page || 'home';

  await initI18n();
  renderShell();
  markActiveNav(page);
  apply(document);
  renderSocialLists();
  wireLanguageSwitch();

  document.querySelectorAll('[data-lang]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === currentLang()));
  });

  document.dispatchEvent(new CustomEvent('atomlab:ready', { detail: { page } }));
  return page;
}
