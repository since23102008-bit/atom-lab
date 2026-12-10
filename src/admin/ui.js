/**
 * ATOM LAB — admin panel.
 *
 * There is no server here, so authentication is a real GitHub token, checked
 * against the GitHub API before anything unlocks. Nothing is compared locally:
 * the panel calls /user with the token and only accepts the repository owner.
 * The token lives in sessionStorage for this tab only, is never written to the
 * page, and is cleared on disconnect or when the tab closes.
 */

import { SITE } from '../core/config.js';

const REPO = 'since23102008-bit/atom-lab';
const OWNER = 'since23102008-bit';
const TOKEN_KEY = `${SITE.storagePrefix}:admin-token`;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function api(pathname, { token, method = 'GET', body } = {}) {
  const response = await fetch(`https://api.github.com${pathname}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.message || `GitHub returned ${response.status}`;
    throw new Error(message);
  }
  return data;
}

/** Verify the token and that it can write to this repository. */
export async function verifyToken(token) {
  const user = await api('/user', { token });
  if (!user || user.login !== OWNER) {
    throw new Error(`This token belongs to ${user?.login || 'an unknown account'}, not the repository owner.`);
  }
  const repo = await api(`/repos/${REPO}`, { token });
  if (!repo.permissions || !repo.permissions.push) {
    throw new Error('This token cannot write to the repository.');
  }
  return { login: user.login, repo: repo.full_name };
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
  const label = el('label', 'admin__label', 'GitHub token');
  const input = document.createElement('input');
  input.type = 'password';
  input.className = 'admin__input';
  input.autocomplete = 'off';
  input.placeholder = 'ghp_…';
  input.required = true;
  label.append(input);

  const connect = el('button', 'btn btn--primary', 'Connect');
  connect.type = 'submit';

  const note = el(
    'p',
    'admin__note',
    'The token is checked against GitHub and kept in this tab only. Use a fine-grained token limited to this repository with contents write permission, and revoke it when you are done.'
  );

  form.append(label, connect);

  const panel = el('section', 'admin__panel');

  root.replaceChildren(
    el('h2', 'admin__title', 'Sign in to edit'),
    note,
    form,
    status,
    panel
  );

  async function unlock(token) {
    status.textContent = 'Checking with GitHub…';
    try {
      const who = await verifyToken(token);
      sessionStorage.setItem(TOKEN_KEY, token);
      status.textContent = `Signed in as ${who.login} · ${who.repo}`;
      form.hidden = true;
      await renderEditor(panel, token, status);
    } catch (error) {
      sessionStorage.removeItem(TOKEN_KEY);
      status.textContent = `Not signed in: ${error.message}`;
      status.classList.add('is-error');
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const token = input.value.trim();
    if (!token) return;
    input.value = '';
    unlock(token);
  });

  const saved = sessionStorage.getItem(TOKEN_KEY);
  if (saved) unlock(saved);
}

async function renderEditor(panel, token, status) {
  panel.replaceChildren(el('p', 'admin__note', 'Loading the question bank…'));

  let questions;
  let sha;
  try {
    const file = await readFile(token, 'data/questions.json');
    sha = file.sha;
    questions = JSON.parse(file.text);
  } catch (error) {
    panel.replaceChildren(el('p', 'admin__status is-error', `Could not load the question bank: ${error.message}`));
    return;
  }

  const list = el('div', 'admin__list');
  const counter = el('p', 'admin__count', `${questions.length} questions · ${questions.filter((q) => q.reviewed).length} reviewed`);

  questions.forEach((question, index) => {
    const row = el('article', 'admin__row');
    row.append(el('h3', 'admin__question', question.prompt.ar));

    const meta = el('p', 'admin__meta', `${question.id} · ${question.category} · reviewed: ${question.reviewed}`);
    row.append(meta);

    const toggle = el('button', 'btn btn--ghost', question.reviewed ? 'Mark unreviewed' : 'Mark reviewed');
    toggle.type = 'button';
    toggle.addEventListener('click', () => {
      questions[index] = { ...question, reviewed: !question.reviewed };
      counter.textContent = `${questions.length} questions · ${questions.filter((q) => q.reviewed).length} reviewed`;
      toggle.textContent = questions[index].reviewed ? 'Mark unreviewed' : 'Mark reviewed';
      meta.textContent = `${question.id} · ${question.category} · reviewed: ${questions[index].reviewed}`;
    });
    row.append(toggle);
    list.append(row);
  });

  const save = el('button', 'btn btn--primary', 'Save to the repository');
  save.type = 'button';
  save.addEventListener('click', async () => {
    save.disabled = true;
    status.classList.remove('is-error');
    status.textContent = 'Saving…';
    try {
      const result = await writeFile(
        token,
        'data/questions.json',
        `${JSON.stringify(questions, null, 2)}\n`,
        sha,
        'Admin: update question review state'
      );
      sha = result.content.sha;
      status.textContent = `Saved as commit ${result.commit.sha.slice(0, 7)}.`;
    } catch (error) {
      status.textContent = `Save failed: ${error.message}`;
      status.classList.add('is-error');
    } finally {
      save.disabled = false;
    }
  });

  panel.replaceChildren(counter, list, save);
}
