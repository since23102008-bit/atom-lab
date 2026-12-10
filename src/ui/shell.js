/**
 * ATOM LAB — page shell (header + footer).
 *
 * One source of truth for navigation, so adding a page never means editing ten
 * files. Markup is built with data-i18n hooks and translated by i18n.apply().
 * A <noscript> block in each page carries the same links for no-JS visitors.
 */

import { SITE, path } from '../core/config.js';
import { t } from '../core/i18n.js';

const NAV_ITEMS = [
  { page: 'home', key: 'nav.home', href: path('') },
  { page: 'games', key: 'nav.games', href: path('pages/games.html') },
  { page: 'lab', key: 'nav.lab', href: path('pages/lab.html') },
  { page: 'videos', key: 'nav.videos', href: path('pages/videos.html') },
  { page: 'social', key: 'nav.social', href: path('pages/social.html') },
  { page: 'library', key: 'nav.library', href: path('pages/library.html') },
  { page: 'about', key: 'nav.about', href: path('pages/about.html') }
];

const ICONS = {
  youtube:
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M23 12s0-3.6-.46-5.33a2.78 2.78 0 0 0-1.94-1.96C18.88 4.25 12 4.25 12 4.25s-6.88 0-8.6.46A2.78 2.78 0 0 0 1.46 6.67C1 8.4 1 12 1 12s0 3.6.46 5.33a2.78 2.78 0 0 0 1.94 1.96c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-1.96C23 15.6 23 12 23 12z"/><path fill="#080f22" d="M9.75 15.02V8.98L15.5 12l-5.75 3.02z"/></svg>',
  instagram:
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.4" cy="6.6" r="1.3" fill="currentColor"/></svg>',
  menu:
    '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 7h16M4 12h16M4 17h16"/></svg>'
};

function navList(className, linkClass) {
  return `<ul class="${className}">${NAV_ITEMS.map(
    (item) =>
      `<li><a class="${linkClass}" href="${item.href}" data-nav="${item.page}" data-i18n="${item.key}"></a></li>`
  ).join('')}</ul>`;
}

function socialLinks() {
  return Object.entries(SITE.social)
    .map(
      ([name, account]) => `
      <li>
        <a class="social-link" href="${account.url}" target="_blank" rel="noopener noreferrer">
          <span class="social-link__icon" style="color:var(--cyan)">${ICONS[name] || ''}</span>
          <span>
            <span class="social-link__name" data-i18n="${account.labelKey}"></span>
            <span class="social-link__handle">${account.handle}</span>
          </span>
        </a>
      </li>`
    )
    .join('');
}

function headerMarkup() {
  return `
  <a class="skip-link" href="#main" data-i18n="a11y.skip"></a>
  <header class="site-header">
    <div class="container site-header__inner">
      <a class="brand" href="${path('')}" data-i18n-attr="aria-label:a11y.homeLink">
        <picture>
          <source srcset="${path('assets/brand/derived/logo-64.webp')}" type="image/webp">
          <img class="brand__mark" src="${path('assets/brand/derived/logo-64.png')}"
               alt="" width="36" height="36" decoding="async">
        </picture>
        <span class="brand__text">
          <span class="brand__name">ATOM LAB</span>
          <span class="brand__tag" data-i18n="brand.tag"></span>
        </span>
      </a>

      <nav class="nav" data-i18n-attr="aria-label:a11y.nav">
        ${navList('nav__list', 'nav__link')}
      </nav>

      <div class="header__actions">
        <div class="lang-switch" role="group" data-i18n-attr="aria-label:lang.group">
          <button type="button" class="lang-switch__btn" data-lang="ar" aria-pressed="false">عربي</button>
          <button type="button" class="lang-switch__btn" data-lang="en" aria-pressed="false">EN</button>
        </div>
        <a class="btn btn--primary" href="${path('pages/games.html')}" data-i18n="hero.ctaPlay"></a>
        <button type="button" class="nav-toggle" id="nav-toggle" aria-expanded="false"
                aria-controls="nav-drawer" data-i18n-attr="aria-label:a11y.openMenu">
          ${ICONS.menu}
        </button>
      </div>
    </div>

    <div class="drawer" id="nav-drawer" data-open="false">
      <nav data-i18n-attr="aria-label:a11y.menu">
        ${navList('drawer__list', 'drawer__link')}
      </nav>
    </div>
  </header>`;
}

function footerMarkup() {
  const year = new Date().getFullYear();
  return `
  <footer class="site-footer">
    <div class="container">
      <div class="footer__grid">
        <div class="footer__brand">
          <a class="brand" href="${path('')}" data-i18n-attr="aria-label:a11y.homeLink">
            <img class="brand__mark" src="${path('assets/brand/derived/logo-64.png')}"
                 alt="" width="36" height="36" loading="lazy" decoding="async">
            <span class="brand__text"><span class="brand__name">ATOM LAB</span></span>
          </a>
          <p data-i18n="footer.aboutText"></p>
        </div>

        <div>
          <h2 class="footer__heading" data-i18n="footer.exploreTitle"></h2>
          <ul class="footer__list">
            <li><a href="${path('pages/games.html')}" data-i18n="nav.games"></a></li>
            <li><a href="${path('pages/lab.html')}" data-i18n="nav.lab"></a></li>
            <li><a href="${path('pages/videos.html')}" data-i18n="nav.videos"></a></li>
            <li><a href="${path('pages/library.html')}" data-i18n="nav.library"></a></li>
          </ul>
        </div>

        <div>
          <h2 class="footer__heading" data-i18n="footer.legalTitle"></h2>
          <ul class="footer__list">
            <li><a href="${path('pages/privacy.html')}" data-i18n="footer.privacy"></a></li>
            <li><a href="${path('pages/contact.html')}" data-i18n="footer.contact"></a></li>
            <li><a href="${path('pages/about.html')}" data-i18n="nav.about"></a></li>
          </ul>
        </div>

        <div>
          <h2 class="footer__heading" data-i18n="home.social.title"></h2>
          <ul class="footer__list">
            ${Object.entries(SITE.social)
              .map(
                ([, account]) =>
                  `<li><a href="${account.url}" target="_blank" rel="noopener noreferrer" dir="ltr">${account.handle}</a></li>`
              )
              .join('')}
          </ul>
        </div>
      </div>

      <div class="footer__bottom">
        <span>© ${year} ATOM LAB — <span data-i18n="footer.rights"></span></span>
        <span data-i18n="footer.stage"></span>
      </div>
    </div>
  </footer>`;
}

function wireDrawer() {
  const toggle = document.getElementById('nav-toggle');
  const drawer = document.getElementById('nav-drawer');
  if (!toggle || !drawer) return;

  const setOpen = (open) => {
    drawer.dataset.open = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', t(open ? 'a11y.closeMenu' : 'a11y.openMenu'));
  };

  toggle.addEventListener('click', () => {
    setOpen(drawer.dataset.open !== 'true');
  });

  drawer.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drawer.dataset.open === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });

  document.addEventListener('atomlab:langchange', () => {
    setOpen(drawer.dataset.open === 'true');
  });
}

export function renderShell() {
  const headerHost = document.getElementById('site-header');
  const footerHost = document.getElementById('site-footer');
  if (headerHost) headerHost.innerHTML = headerMarkup();
  if (footerHost) footerHost.innerHTML = footerMarkup();
  wireDrawer();
}

export { socialLinks };
