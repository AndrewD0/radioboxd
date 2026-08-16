/**
 * The platform seam.
 *
 * Everything in src/ that touches storage or the network goes through this
 * interface. Desktop (Electron) and mobile (Capacitor) each supply an
 * implementation; no screen or component imports Electron, Capacitor, or
 * fetch directly. Porting to mobile means writing one new adapter file.
 */

export interface RatedAlbum {
  /** Stable local id: `${source}:${sourceId}` when known, else a uuid. */
  id: string;
  title: string;
  artist: string;
  year: number | null;
  /** Remote cover-art URL, or null if the provider had none. */
  artwork: string | null;
  /** 0.5 – 5 in half-star steps. */
  rating: number;
  note: string;
  source: string | null;
  sourceId: string | null;
  /** ISO-8601 timestamp. */
  ratedAt: string;
}

/** A search hit that has not been rated yet. */
export type AlbumResult = Omit<RatedAlbum, 'rating' | 'note' | 'ratedAt'>;

export interface AppSettings {
  displayName: string;
  provider: string;
  /** Optional — the default provider needs no key. */
  apiKey: string;
  apiKeySecret: string;
}

export interface HttpResult<T = unknown> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

export interface PlatformAdapter {
  readonly name: 'electron' | 'web';
  listRatings(): Promise<RatedAlbum[]>;
  saveRating(album: RatedAlbum): Promise<RatedAlbum>;
  deleteRating(id: string): Promise<void>;
  getSettings(): Promise<Partial<AppSettings>>;
  setSettings(patch: Partial<AppSettings>): Promise<Partial<AppSettings>>;
  httpGetJson<T = unknown>(url: string, headers?: Record<string, string>): Promise<HttpResult<T>>;
}
