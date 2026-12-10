/**
 * ATOM LAB — homepage wiring.
 *
 * Stage 1 ships the structure. Each section renders real content when its data
 * exists and its honest empty state when it does not; nothing is faked.
 */

import { dataService } from '../core/dataService.js';
import { currentLang, t } from '../core/i18n.js';
import { path } from '../core/config.js';

const SECTIONS = [
  { name: 'videos', collection: 'videos', kind: 'video' },
  { name: 'shorts', collection: 'shorts', kind: 'short' },
  { name: 'experiments', collection: 'experiments', kind: 'experiment' },
  { name: 'games', collection: 'games', kind: 'game' }
];

/** Today's question: the same one all day, picked from the real bank by date. */
function questionOfTheDay(questions) {
  if (!questions.length) return null;
  const now = new Date();
  const dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  return questions[dayNumber % questions.length];
}

function pick(value, locale) {
  if (value && typeof value === 'object') return value[locale] || value.ar || value.en || '';
  return value || '';
}

function itemHref(kind, item) {
  if (kind === 'video' && item.youtubeId) {
    return `https://www.youtube.com/watch?v=${encodeURIComponent(item.youtubeId)}`;
  }
  if (kind === 'experiment') return path('pages/lab.html');
  if (kind === 'game') return path('pages/games.html');
  return item.url || '';
}

/** The channel puts "#Shorts" in the title; it is a platform tag, not the title. */
function cleanTitle(value) {
  return String(value || '').replace(/\s*#shorts?\b/gi, '').trim();
}

function renderCard(kind, item, locale) {
  const href = itemHref(kind, item);
  const title = cleanTitle(pick(item.title, locale));
  const text = pick(item.description, locale);
  const external = href.startsWith('http');

  const card = document.createElement('article');
  card.className = 'card';

  const heading = document.createElement('h3');
  heading.className = 'card__title';
  if (href) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = title;
    if (external) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    heading.append(link);
  } else {
    heading.textContent = title;
  }
  card.append(heading);

  if (text) {
    const paragraph = document.createElement('p');
    paragraph.className = 'card__text';
    paragraph.textContent = text;
    card.append(paragraph);
  }

  return card;
}

async function fillChallenge() {
  const section = document.querySelector('[data-section="challenge"]');
  if (!section) return;
  const list = section.querySelector('[data-list]');
  const empty = section.querySelector('.empty');
  if (!list || !empty) return;

  const questions = (await dataService.questions()).filter((q) => q.status !== 'archived');
  const question = questionOfTheDay(questions);
  if (!question) {
    empty.hidden = false;
    list.hidden = true;
    return;
  }

  const locale = currentLang();
  const card = document.createElement('article');
  card.className = 'card';
  const heading = document.createElement('h3');
  heading.className = 'card__title';
  heading.textContent = pick(question.prompt, locale);
  card.append(heading);

  const options = Array.isArray(question.options) ? question.options : [];
  if (options.length) {
    const paragraph = document.createElement('p');
    paragraph.className = 'card__text';
    paragraph.textContent = options.map((option) => pick(option, locale)).join(' · ');
    card.append(paragraph);
  }

  const link = document.createElement('a');
  link.className = 'btn btn--secondary';
  link.href = path('pages/games.html');
  link.textContent = t('home.challenge.play');
  card.append(link);

  list.replaceChildren(card);
  list.hidden = false;
  empty.hidden = true;
}

async function fillSection({ name, collection, kind }) {
  const section = document.querySelector(`[data-section="${name}"]`);
  if (!section) return;

  const items = await dataService.list(collection);
  const list = section.querySelector('[data-list]');
  const empty = section.querySelector('.empty');
  if (!list || !empty) return;

  if (!items.length) {
    empty.hidden = false;
    list.hidden = true;
    return;
  }

  const locale = currentLang();
  list.replaceChildren(...items.slice(0, 6).map((item) => renderCard(kind, item, locale)));
  list.hidden = false;
  empty.hidden = true;
}

function renderAll() {
  return Promise.all([...SECTIONS.map(fillSection), fillChallenge()]);
}

export async function initHome() {
  await renderAll();
  // The cards are built by JS, so the i18n pass over the document cannot touch
  // them: re-render them when the visitor switches language.
  let listening = false;
  document.addEventListener('atomlab:langchange', () => {
    if (listening) return;
    listening = true;
    renderAll().finally(() => {
      listening = false;
    });
  });
}
