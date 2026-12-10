/**
 * ATOM LAB — admin panel.
 *
 * There is no server here, so authentication is a real GitHub token, checked
 * against the GitHub API before anything unlocks. Nothing is compared locally:
 * the panel calls /user with the token and only accepts the repository owner,
 * then checks that the token can push to this repository.
 *
 * The token is kept in this browser's localStorage so he does not paste it every
 * time, and the panel has a visible sign-out button that removes it. It is never
 * written into the page, never logged and never committed anywhere.
 */

import { SITE } from '../core/config.js';
import { t } from '../core/i18n.js';

const REPO = 'since23102008-bit/atom-lab';
const OWNER = 'since23102008-bit';
const TOKEN_KEY = `${SITE.storagePrefix}:admin-token`;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

class AdminError extends Error {
  constructor(code, detail) {
    super(detail || code);
    this.code = code;
    this.detail = detail;
  }
}

async function api(pathname, { token, method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`https://api.github.com${pathname}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new AdminError('network');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) throw new AdminError('badCredentials');
    if (response.status === 403) throw new AdminError('forbidden');
    if (response.status === 404) throw new AdminError('notFound');
    throw new AdminError('github', data.message);
  }
  return data;
}

/** Verify the token and that it can write to this repository. */
export async function verifyToken(token) {
  const user = await api('/user', { token });
  if (!user || user.login !== OWNER) {
    throw new AdminError('wrongAccount', user?.login || '');
  }
  const repo = await api(`/repos/${REPO}`, { token });
  if (!repo.permissions || !repo.permissions.push) {
    throw new AdminError('noWrite');
  }
  return { login: user.login, repo: repo.full_name };
}

function messageFor(error) {
  switch (error.code) {
    case 'badCredentials':
      return t('admin.error.badCredentials');
    case 'wrongAccount':
      return t('admin.error.wrongAccount', { login: error.detail });
    case 'noWrite':
      return t('admin.error.noWrite');
    case 'forbidden':
      return t('admin.error.forbidden');
    case 'notFound':
      return t('admin.error.notFound');
    case 'network':
      return t('admin.error.network');
    default:
      return t('admin.error.github');
  }
}

async function readFile(token, path) {
  const data = await api(`/repos/${REPO}/contents/${path}`, { token });
  const text = decodeURIComponent(escape(atob(data.content.replace(/\n/g, ''))));
  return { sha: data.sha, text };
}

async function writeFile(token, path, text, sha, message) {
  return api(`/repos/${REPO}/contents/${path}`, {
    token,
    method: 'PUT',
    body: {
      message,
      content: btoa(unescape(encodeURIComponent(text))),
      sha,
      branch: 'main'
    }
  });
}

export function initAdmin(root) {
  if (!root) return;

  const status = el('p', 'admin__status');
  status.setAttribute('role', 'status');

  const form = el('form', 'admin__form');
  const label = el('label', 'admin__label', t('admin.tokenLabel'));
  const input = document.createElement('input');
  input.type = 'password';
  input.className = 'admin__input';
  input.autocomplete = 'off';
  input.dir = 'ltr';
  input.required = true;
  label.append(input);

  const connect = el('button', 'btn btn--primary', t('admin.connect'));
  connect.type = 'submit';
  form.append(label, connect);

  const note = el('p', 'admin__note', t('admin.tokenNote'));
  const storageNote = el('p', 'admin__note', t('admin.storageNote'));

  const panel = el('section', 'admin__panel');

  const signOut = el('button', 'btn btn--ghost', t('admin.logout'));
  signOut.type = 'button';
  signOut.hidden = true;
  signOut.addEventListener('click', () => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    form.hidden = false;
    signOut.hidden = true;
    panel.replaceChildren();
    status.classList.remove('is-error');
    status.textContent = t('admin.signedOut');
  });

  root.replaceChildren(
    el('h2', 'admin__title', t('admin.signInTitle')),
    note,
    storageNote,
    form,
    signOut,
    status,
    panel
  );

  async function unlock(token, { quiet = false } = {}) {
    if (!quiet) status.textContent = t('admin.checking');
    try {
      const who = await verifyToken(token);
      localStorage.setItem(TOKEN_KEY, token);
      status.classList.remove('is-error');
      status.textContent = t('admin.signedIn', { login: who.login });
      form.hidden = true;
      signOut.hidden = false;
      await renderEditor(panel, token, status);
    } catch (error) {
      localStorage.removeItem(TOKEN_KEY);
      status.classList.add('is-error');
      status.textContent = t('admin.notSignedIn', { reason: messageFor(error) });
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const token = input.value.trim();
    if (!token) return;
    input.value = '';
    unlock(token);
  });

  const saved = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  if (saved) unlock(saved, { quiet: true });
}

async function renderEditor(panel, token, status) {
  panel.replaceChildren(el('p', 'admin__note', t('admin.loading')));

  let questions;
  let sha;
  try {
    const file = await readFile(token, 'data/questions.json');
    sha = file.sha;
    questions = JSON.parse(file.text);
  } catch (error) {
    panel.replaceChildren(el('p', 'admin__status is-error', t('admin.loadFailed', { reason: messageFor(error) })));
    return;
  }

  const countText = () =>
    t('admin.counts', {
      total: questions.length,
      reviewed: questions.filter((question) => question.reviewed).length
    });

  const counter = el('p', 'admin__count', countText());
  const list = el('div', 'admin__list');

  questions.forEach((question, index) => {
    const row = el('article', 'admin__row');
    row.append(el('h3', 'admin__question', question.prompt.ar));

    const meta = el('p', 'admin__meta');
    const metaText = () =>
      `${question.id} · ${question.category} · ${t('admin.reviewedState')}: ${question.reviewed ? t('admin.yes') : t('admin.no')}`;
    meta.textContent = metaText();
    row.append(meta);

    const toggle = el('button', 'btn btn--ghost', question.reviewed ? t('admin.markUnreviewed') : t('admin.markReviewed'));
    toggle.type = 'button';
    toggle.addEventListener('click', () => {
      questions[index] = { ...questions[index], reviewed: !questions[index].reviewed };
      counter.textContent = countText();
      toggle.textContent = questions[index].reviewed ? t('admin.markUnreviewed') : t('admin.markReviewed');
      meta.textContent = metaText();
    });
    row.append(toggle);
    list.append(row);
  });

  const save = el('button', 'btn btn--primary', t('admin.save'));
  save.type = 'button';
  save.addEventListener('click', async () => {
    save.disabled = true;
    status.classList.remove('is-error');
    status.textContent = t('admin.saving');
    try {
      const result = await writeFile(
        token,
        'data/questions.json',
        `${JSON.stringify(questions, null, 2)}\n`,
        sha,
        'Admin: update question review state'
      );
      sha = result.content.sha;
      status.textContent = t('admin.saved', { sha: result.commit.sha.slice(0, 7) });
    } catch (error) {
      status.classList.add('is-error');
      status.textContent = t('admin.saveFailed', { reason: messageFor(error) });
    } finally {
      save.disabled = false;
    }
  });

  panel.replaceChildren(counter, list, save);
}
