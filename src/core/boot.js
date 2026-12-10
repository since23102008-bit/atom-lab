/**
 * ATOM LAB — page boot.
 *
 * Order matters: dictionary first (so shell markup can be translated on the way
 * in), then the shell, then one translation pass over the whole document.
 */

import { SITE } from './config.js';
import { initI18n, setLang, currentLang, apply } from './i18n.js';
import { renderShell } from '../ui/shell.js';
import { renderSocialLists } from '../ui/social.js';
import { markActiveNav } from './nav.js';

/**
 * Analytics stays off until a provider URL is set in config. Loaded async and
 * only once, so it never delays first paint.
 */
function loadAnalytics() {
  const { scriptUrl, siteUrl } = SITE.analytics;
  if (!scriptUrl || document.querySelector('script[data-atomlab-analytics]')) return;
  const script = document.createElement('script');
  script.defer = true;
  script.src = scriptUrl;
  script.dataset.atomlabAnalytics = 'true';
  if (siteUrl) script.dataset.goatcounter = siteUrl;
  document.head.append(script);
}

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
  loadAnalytics();

  document.querySelectorAll('[data-lang]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === currentLang()));
  });

  document.dispatchEvent(new CustomEvent('atomlab:ready', { detail: { page } }));
  return page;
}
