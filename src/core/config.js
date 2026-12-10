/**
 * ATOM LAB — site configuration.
 *
 * Everything that changes between environments lives here and nowhere else.
 * No secrets: this file ships to the browser.
 *
 * Every URL that JavaScript builds goes through path(), so a move between
 * "/", "/atom-lab/" and a custom domain needs no code change.
 */

/**
 * The deploy base is derived from this module's own URL, so the same files work
 * at "/" locally and at "/atom-lab/" on a GitHub Pages project site (or on any
 * future custom domain) with no edit and no build step.
 */
const MODULE_PATH = new URL(import.meta.url).pathname;
const DERIVED_BASE = MODULE_PATH.slice(0, MODULE_PATH.indexOf('src/core/config.js'));

export const SITE = {
  name: 'ATOM LAB',
  base: normalizeBase(DERIVED_BASE),
  locales: ['ar', 'en'],
  defaultLocale: 'ar',
  storagePrefix: 'atomlab:v1',

  /** Live accounts. A platform with no URL is not rendered anywhere. */
  social: {
    youtube: {
      labelKey: 'home.social.youtube',
      url: 'https://www.youtube.com/@AtomLab1',
      handle: '@AtomLab1'
    },
    instagram: {
      labelKey: 'home.social.instagram',
      url: 'https://www.instagram.com/atomlabsci/',
      handle: '@atomlabsci'
    }
  },

  /**
   * Privacy-friendly analytics: GoatCounter, on the site's own account.
   * The counter sets no cookies and stores no IP address; it records page,
   * referrer, browser, screen size, country and language as anonymous counts.
   * Set scriptUrl to null to turn it off completely.
   */
  analytics: {
    provider: 'goatcounter',
    scriptUrl: 'https://gc.zgo.at/count.js',
    siteUrl: 'https://atomlab.goatcounter.com/count'
  },

  /**
   * Feature flags. A section whose content is not built yet renders an honest
   * empty state, never invented data. Flip these as stages land.
   */
  features: {
    games: true,
    lab: true,
    videos: true,
    shorts: true,
    library: true,
    social: true
  }
};

function normalizeBase(value) {
  const trimmed = String(value).trim();
  if (!trimmed || trimmed === '/') return '/';
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`;
}

/** Build an absolute-from-site-root URL: path('pages/games.html'). */
export function path(relative = '') {
  return `${SITE.base}${String(relative).replace(/^\/+/, '')}`;
}
