/**
 * ATOM LAB — DataService.
 *
 * The single seam between the UI and where content lives. Today that is static
 * JSON under /data; from stage 5 the same public methods are backed by
 * Supabase. No page ever fetches content on its own.
 *
 * Contract (stable across both backends):
 *   list(collection) -> Promise<Item[]>
 *   has(collection)  -> Promise<boolean>
 *   settings()       -> Promise<object>
 *
 * Rules: never invent content. A missing file, a network error or a malformed
 * body yields an empty list so the UI shows its honest empty state. Records
 * flagged is_sample are development seeds and never reach production pages.
 */

import { path } from './config.js';

class JsonDataService {
  constructor() {
    this.cache = new Map();
    this.settingsCache = null;
  }

  async list(collection) {
    if (this.cache.has(collection)) return this.cache.get(collection);

    let items = [];
    try {
      const response = await fetch(path(`data/${collection}.json`), {
        cache: 'no-cache'
      });
      if (response.ok) {
        const body = await response.json();
        if (Array.isArray(body)) {
          items = body.filter((item) => item && item.is_sample !== true);
        }
      }
    } catch {
      items = [];
    }

    this.cache.set(collection, items);
    return items;
  }

  async has(collection) {
    return (await this.list(collection)).length > 0;
  }

  async settings() {
    if (this.settingsCache) return this.settingsCache;
    let value = {};
    try {
      const response = await fetch(path('data/settings.json'), { cache: 'no-cache' });
      if (response.ok) value = await response.json();
    } catch {
      value = {};
    }
    this.settingsCache = value;
    return value;
  }

  videos() {
    return this.list('videos');
  }

  shorts() {
    return this.list('shorts');
  }

  experiments() {
    return this.list('experiments');
  }

  games() {
    return this.list('games');
  }

  articles() {
    return this.list('articles');
  }

  questions() {
    return this.list('questions');
  }
}

export const dataService = new JsonDataService();
