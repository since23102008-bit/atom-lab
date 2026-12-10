/**
 * ATOM LAB — social links.
 *
 * Built from SITE.social so a platform with no URL is never rendered: no dead
 * button, no placeholder link. Used on the homepage and the Follow page.
 */

import { SITE } from '../core/config.js';
import { t } from '../core/i18n.js';

export const ICONS = {
  youtube:
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" width="28" height="28"><path fill="currentColor" d="M23 12s0-3.6-.46-5.33a2.78 2.78 0 0 0-1.94-1.96C18.88 4.25 12 4.25 12 4.25s-6.88 0-8.6.46A2.78 2.78 0 0 0 1.46 6.67C1 8.4 1 12 1 12s0 3.6.46 5.33a2.78 2.78 0 0 0 1.94 1.96c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-1.96C23 15.6 23 12 23 12z"/><path fill="#080f22" d="M9.75 15.02V8.98L15.5 12l-5.75 3.02z"/></svg>',
  instagram:
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" width="28" height="28"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.4" cy="6.6" r="1.3" fill="currentColor"/></svg>'
};

export function renderSocialLists() {
  const hosts = document.querySelectorAll('[data-social]');
  if (!hosts.length) return;

  hosts.forEach((host) => {
    host.replaceChildren(
      ...Object.entries(SITE.social).map(([name, account]) => {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.className = 'social-link';
        link.href = account.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';

        const icon = document.createElement('span');
        icon.className = 'social-link__icon';
        icon.style.color = 'var(--cyan)';
        icon.innerHTML = ICONS[name] || '';

        const text = document.createElement('span');
        const label = document.createElement('span');
        label.className = 'social-link__name';
        label.textContent = t(account.labelKey);
        const handle = document.createElement('span');
        handle.className = 'social-link__handle';
        handle.textContent = account.handle;
        text.append(label, handle);

        link.append(icon, text);
        item.append(link);
        return item;
      })
    );
  });
}
