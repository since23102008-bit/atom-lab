/**
 * ATOM LAB — video and shorts chooser.
 *
 * The site never hosts or embeds video. Each page offers the two real channels
 * and sends the visitor to the platform, where the actual videos live. Nothing
 * here invents an entry, a count or a thumbnail: if there is no catalogue yet,
 * the page says so and the channels are the only route.
 */

import { SITE } from '../core/config.js';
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

export function initVideoChooser(root, { kind = 'videos' } = {}) {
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

  const empty = el('p', 'chooser__empty', t(`videos.${kind}.empty`));
  const note = el('p', 'chooser__note', t('videos.noEmbed'));

  root.replaceChildren(heading, lead, grid, empty, note);
}
