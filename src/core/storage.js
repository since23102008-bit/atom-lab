/**
 * ATOM LAB — localStorage wrapper.
 *
 * Namespaced, JSON-safe and failure-tolerant: private browsing or a full quota
 * must never break the page. Progress data here is anonymous by design.
 */

import { SITE } from './config.js';

function key(name) {
  return `${SITE.storagePrefix}:${name}`;
}

export const storage = {
  get(name, fallback = null) {
    try {
      const raw = localStorage.getItem(key(name));
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  set(name, value) {
    try {
      localStorage.setItem(key(name), JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  remove(name) {
    try {
      localStorage.removeItem(key(name));
    } catch {
      /* nothing to do */
    }
  }
};
