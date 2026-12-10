/**
 * ATOM LAB — scientific library.
 *
 * Three articles, each with the sources its claims rest on. The list and the
 * article view are the same page: a card opens the article in place and the URL
 * hash keeps it linkable. Nothing is generated at runtime, nothing is invented:
 * if data/articles.json is missing or empty the page says so.
 */

import { SITE, path } from '../core/config.js';
import { t, currentLang } from '../core/i18n.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatDate(iso, lang) {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC'
  }).format(date);
}

function pick(value, lang) {
  if (!value) return '';
  return typeof value === 'string' ? value : value[lang] || value.ar || '';
}

export async function initLibrary(root) {
  if (!root) return;

  let articles = [];
  try {
    const response = await fetch(path('data/articles.json'), { cache: 'no-store' });
    if (response.ok) articles = await response.json();
  } catch {
    articles = [];
  }

  if (!Array.isArray(articles) || !articles.length) {
    root.replaceChildren(el('p', 'notice', t('library.empty')));
    return;
  }

  const lang = currentLang();

  function route() {
    const slug = window.location.hash.replace(/^#/, '');
    if (slug) {
      const article = articles.find((item) => item.slug === slug);
      if (article) {
        renderArticle(article, lang);
        return;
      }
    }
    renderList(articles, lang);
  }

  // The card links are plain hashes, so the page is not reloaded: the route has
  // to follow the hash change itself.
  window.addEventListener('hashchange', route);
  route();

  function renderList(list, language) {
    const grid = el('div', 'library__grid');
    list.forEach((article) => {
      const card = el('article', 'library__card');

      const topic = el('p', 'library__topic', pick(article.topic, language));
      const title = el('h2', 'library__title');
      const link = el('a', '', pick(article.title, language));
      link.href = `#${article.slug}`;
      title.append(link);

      const dek = el('p', 'library__dek', pick(article.dek, language));

      const meta = el('p', 'library__meta');
      meta.textContent = `${t('library.sources')}: ${article.sources.length} · ${formatDate(article.date, language)}`;

      card.append(topic, title, dek, meta);
      grid.append(card);
    });

    const intro = el('p', 'library__intro', t('library.intro'));
    root.replaceChildren(intro, grid);
  }

  function renderArticle(article, language) {
    const wrap = el('article', 'article');
    wrap.lang = language;
    wrap.dir = language === 'ar' ? 'rtl' : 'ltr';

    const back = el('a', 'article__back', t('library.back'));
    back.href = window.location.pathname + window.location.search;

    const topic = el('p', 'library__topic', pick(article.topic, language));
    const title = el('h1', 'article__title', pick(article.title, language));
    const dek = el('p', 'article__dek', pick(article.dek, language));
    const meta = el('p', 'library__meta', `${t('library.published')}: ${formatDate(article.date, language)}`);

    const body = el('div', 'article__body');
    pick(article.body, language).forEach((section) => {
      body.append(el('h2', 'article__heading', section.h));
      body.append(el('p', 'article__para', section.p));
    });

    const sourcesTitle = el('h2', 'article__heading', t('library.sources'));
    const sources = el('ul', 'article__sources');
    article.sources.forEach((source) => {
      const item = el('li');
      const link = el('a', '', source.label);
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer nofollow';
      item.append(link);
      sources.append(item);
    });

    wrap.append(back, topic, title, dek, meta, body, sourcesTitle, sources);
    root.replaceChildren(wrap);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}
