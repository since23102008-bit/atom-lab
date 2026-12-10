/**
 * ATOM LAB — video and shorts chooser.
 *
 * The site never hosts or embeds video. Each page offers the two real channels
 * and sends the visitor to the platform, where the actual videos live. Nothing
 * here invents an entry, a count or a thumbnail: if there is no catalogue yet,
 * the page says so and the channels are the only route.
 */

import { SITE, path } from '../core/config.js';
import { t } from '../core/i18n.js';
import { ICONS } from '../ui/social.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Where on each platform this kind of video lives. */
function targetFor(name, kind) {
  const account = SITE.social[name];
  if (!account) return null;
  if (kind === 'shorts') {
    if (name === 'youtube') return `${account.url.replace(/\/$/, '')}/shorts`;
    if (name === 'instagram') return `${account.url.replace(/\/$/, '')}/reels/`;
  }
  return account.url;
}

/** Read the generated video list. A missing or broken file yields an empty list. */
async function loadVideos() {
  try {
    const response = await fetch(path('data/videos.json'), { cache: 'no-store' });
    if (!response.ok) return null;
    const data = await response.json();
    return Array.isArray(data.videos) ? data : null;
  } catch {
    return null;
  }
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  const lang = document.documentElement.lang === 'en' ? 'en-GB' : 'ar-EG';
  return new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

function videoList(videos, kind) {
  const list = el('ol', 'videolist');
  videos.forEach((video) => {
    const item = el('li', 'videolist__item');

    const link = el('a', 'videolist__link');
    link.href = video.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    // The channel puts "#Shorts" in the title; it is a platform tag, not part of
    // the title, and it also breaks the reading order in Arabic. Show it as a badge.
    const isShort = /#shorts/i.test(video.title);
    const title = el('span', 'videolist__title', video.title.replace(/#shorts/gi, '').trim());
    title.dir = 'auto';
    const label = el('span', 'videolist__labels');
    label.append(title);
    if (isShort) label.append(el('span', 'videolist__badge', t('videos.shortBadge')));
    link.append(label);

    const date = el('time', 'videolist__date', formatDate(video.published));
    date.dateTime = video.published;
    link.append(date);

    item.append(link);
    list.append(item);
  });
  return list;
}

export async function initVideoChooser(root, { kind = 'videos' } = {}) {
  if (!root) return;

  const heading = el('h2', 'chooser__title', t(`videos.${kind}.chooseTitle`));
  const lead = el('p', 'chooser__lead', t(`videos.${kind}.chooseLead`));

  const grid = el('div', 'chooser__grid');
  Object.keys(SITE.social).forEach((name) => {
    const url = targetFor(name, kind);
    if (!url) return;

    const card = el('a', 'chooser__card');
    card.href = url;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';

    const icon = el('span', 'chooser__icon');
    icon.innerHTML = ICONS[name] || '';

    const text = el('span', 'chooser__text');
    const handle = el('span', 'chooser__handle', SITE.social[name].handle);
    handle.dir = 'ltr';
    text.append(el('span', 'chooser__name', t(`videos.platform.${name}`)), handle);

    const action = el('span', 'chooser__action', t('videos.open'));
    card.append(icon, text, action);
    grid.append(card);
  });

  const note = el('p', 'chooser__note', t('videos.noEmbed'));
  root.replaceChildren(heading, lead, grid);

  const data = await loadVideos();
  const all = data ? data.videos : [];
  // The videos page lists everything the channel published; the shorts page
  // narrows to the entries the channel itself marks as shorts.
  const videos = kind === 'shorts' ? all.filter((video) => /#shorts/i.test(video.title)) : all;

  if (videos.length) {
    const listKey = kind === 'shorts' ? 'videos.shorts.listTitle' : 'videos.listTitle';
    root.append(el('h2', 'chooser__title', t(listKey)), videoList(videos, kind));
  } else {
    root.append(el('p', 'chooser__empty', t(`videos.${kind}.empty`)));
  }

  if (kind === 'shorts') {
    root.append(el('p', 'chooser__note', t('videos.instagramNote')));
  }

  root.append(note);
}
