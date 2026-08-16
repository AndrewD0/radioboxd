import type { PlatformAdapter, RatedAlbum, AppSettings, HttpResult } from './types';

/**
 * Adapter selection happens once, here.
 *
 * TO ADD MOBILE: create `storage.capacitor.ts` implementing PlatformAdapter
 * (Capacitor's Preferences/SQLite + CapacitorHttp), then add a branch below
 * for `Capacitor.isNativePlatform()`. Nothing else in src/ changes.
 */

declare global {
  interface Window {
    radioboxd?: {
      platform: 'electron';
      listRatings(): Promise<RatedAlbum[]>;
      saveRating(a: RatedAlbum): Promise<RatedAlbum>;
      deleteRating(id: string): Promise<void>;
      getSettings(): Promise<Partial<AppSettings>>;
      setSettings(p: Partial<AppSettings>): Promise<Partial<AppSettings>>;
      httpGetJson<T>(url: string, headers?: Record<string, string>): Promise<HttpResult<T>>;
    };
  }
}

/** Desktop: proxies to the Electron main process over IPC. */
const electronAdapter = (): PlatformAdapter => {
  const api = window.radioboxd!;
  return {
    name: 'electron',
    listRatings: () => api.listRatings(),
    saveRating: (a) => api.saveRating(a),
    deleteRating: (id) => api.deleteRating(id),
    getSettings: () => api.getSettings(),
    setSettings: (p) => api.setSettings(p),
    httpGetJson: (url, headers) => api.httpGetJson(url, headers),
  };
};

/**
 * Browser fallback: localStorage + plain fetch. Keeps `npm run dev:vite`
 * usable in a normal browser, and is the base the Capacitor adapter builds on.
 */
const webAdapter = (): PlatformAdapter => {
  const RATINGS = 'radioboxd.ratings';
  const SETTINGS = 'radioboxd.settings';
  const read = <T,>(k: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(k);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  };

  return {
    name: 'web',
    async listRatings() {
      return read<RatedAlbum[]>(RATINGS, []).sort((a, b) => b.ratedAt.localeCompare(a.ratedAt));
    },
    async saveRating(album) {
      const all = read<RatedAlbum[]>(RATINGS, []).filter((a) => a.id !== album.id);
      all.push(album);
      localStorage.setItem(RATINGS, JSON.stringify(all));
      return album;
    },
    async deleteRating(id) {
      const all = read<RatedAlbum[]>(RATINGS, []).filter((a) => a.id !== id);
      localStorage.setItem(RATINGS, JSON.stringify(all));
    },
    async getSettings() {
      return read<Partial<AppSettings>>(SETTINGS, {});
    },
    async setSettings(patch) {
      const next = { ...read<Partial<AppSettings>>(SETTINGS, {}), ...patch };
      localStorage.setItem(SETTINGS, JSON.stringify(next));
      return next;
    },
    async httpGetJson<T>(url: string, headers?: Record<string, string>): Promise<HttpResult<T>> {
      try {
        const res = await fetch(url, { headers });
        if (!res.ok) return { ok: false, status: res.status, error: `HTTP ${res.status}` };
        return { ok: true, status: res.status, data: (await res.json()) as T };
      } catch (e) {
        return { ok: false, status: 0, error: (e as Error).message };
      }
    },
  };
};

export const platform: PlatformAdapter =
  typeof window !== 'undefined' && window.radioboxd ? electronAdapter() : webAdapter();

export type { PlatformAdapter, RatedAlbum, AppSettings } from './types';
