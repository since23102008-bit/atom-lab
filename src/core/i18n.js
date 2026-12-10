/**
 * ATOM LAB — i18n.
 *
 * Two languages, one markup: Arabic (rtl, default) and English (ltr).
 * Every user-visible string comes from locales/<lang>.json. Nothing is written
 * into the DOM as HTML, so translated content can never inject markup.
 *
 * Markup hooks:
 *   data-i18n="key"             -> textContent (or document.title on <title>)
 *   data-i18n-attr="a:key,b:k"  -> attributes (aria-label, title, placeholder)
 *   data-i18n-content="key"     -> content="" (meta description, og tags)
 */

import { SITE, path } from './config.js';
import { storage } from './storage.js';

const dictionaries = new Map();
let dictionary = {};
let lang = SITE.defaultLocale;

/** Keys missing from the active dictionary. Tests assert this stays empty. */
export const missingKeys = new Set();

export function currentLang() {
  return lang;
}

export function dirFor(locale) {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

function resolve(source, key) {
  return key.split('.').reduce((node, part) => {
    if (node && typeof node === 'object' && part in node) return node[part];
    return undefined;
  }, source);
}

export function t(key, vars) {
  const value = resolve(dictionary, key);
  if (typeof value !== 'string') {
    missingKeys.add(key);
    return key;
  }
  if (!vars) return value;
  return value.replace(/\{(\w+)\}/g, (match, name) =>
    name in vars ? String(vars[name]) : match
  );
}

export function apply(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((element) => {
    const value = t(element.dataset.i18n);
    if (element.tagName === 'TITLE') {
      document.title = value;
    } else {
      element.textContent = value;
    }
  });

  root.querySelectorAll('[data-i18n-attr]').forEach((element) => {
    element.dataset.i18nAttr.split(',').forEach((pair) => {
      const [attribute, key] = pair.split(':').map((part) => part && part.trim());
      if (attribute && key) element.setAttribute(attribute, t(key));
    });
  });

  root.querySelectorAll('[data-i18n-content]').forEach((element) => {
    element.setAttribute('content', t(element.dataset.i18nContent));
  });
}

async function loadDictionary(locale) {
  if (dictionaries.has(locale)) return dictionaries.get(locale);
  const response = await fetch(path(`locales/${locale}.json`), { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Locale ${locale} failed to load: ${response.status}`);
  const body = await response.json();
  dictionaries.set(locale, body);
  return body;
}

export async function setLang(locale, { persist = true } = {}) {
  const next = SITE.locales.includes(locale) ? locale : SITE.defaultLocale;
  dictionary = await loadDictionary(next);
  lang = next;

  const root = document.documentElement;
  root.lang = next;
  root.dir = dirFor(next);
  if (persist) storage.set('lang', next);

  // Keep the address shareable: ?lang=ar / ?lang=en (also what hreflang points at).
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('lang') !== next) {
      url.searchParams.set('lang', next);
      window.history.replaceState(null, '', url);
    }
  } catch {
    /* file:// or a blocked history API — the switch still works */
  }

  apply(document);
  document.dispatchEvent(new CustomEvent('atomlab:langchange', { detail: { lang: next } }));
}

function detectLocale() {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  if (SITE.locales.includes(fromUrl)) return fromUrl;
  const saved = storage.get('lang');
  if (SITE.locales.includes(saved)) return saved;
  // Arabic first: the site is written for an Arabic audience, and English is a
  // choice the visitor makes with the toggle (or by opening ?lang=en). Guessing
  // from the browser language put English content in front of Arabic viewers.
  return 'ar';
}

export async function initI18n() {
  await setLang(detectLocale(), { persist: false });
}
