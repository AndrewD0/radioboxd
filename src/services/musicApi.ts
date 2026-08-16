import { platform } from '../platform';
import type { AlbumResult } from '../platform/types';

/**
 * Album search providers.
 *
 * Pure logic — URL building + response normalisation. All I/O goes through
 * `platform.httpGetJson`, so this file runs unchanged on desktop and mobile.
 *
 * Adding a provider = one entry in PROVIDERS. Anything with
 * `requiresKey: true` reads the key the user saves on the Settings screen.
 */

export interface ProviderMeta {
  id: string;
  label: string;
  requiresKey: boolean;
  /** Shown on the Settings screen. */
  blurb: string;
  keyLabel?: string;
  secretLabel?: string;
  signupUrl?: string;
}

export const PROVIDERS: ProviderMeta[] = [
  {
    id: 'itunes',
    label: 'Apple iTunes Search',
    requiresKey: false,
    blurb:
      'No API key needed. Fast (~100ms) and near-complete cover art, including obscure releases. This is the default.',
  },
  {
    id: 'musicbrainz',
    label: 'MusicBrainz + Cover Art Archive',
    requiresKey: false,
    blurb:
      'No API key needed. The best open, canonical music database — but cover art comes from the separate Cover Art Archive, which is slow and has gaps. Rate limited to 1 request/sec.',
  },
  {
    id: 'discogs',
    label: 'Discogs',
    requiresKey: true,
    keyLabel: 'Personal access token',
    signupUrl: 'https://www.discogs.com/settings/developers',
    blurb:
      'Excellent for pressings, reissues and vinyl variants. Needs a free personal access token.',
  },
  {
    id: 'lastfm',
    label: 'Last.fm',
    requiresKey: true,
    keyLabel: 'API key',
    signupUrl: 'https://www.last.fm/api/account/create',
    blurb: 'Good for scrobble-adjacent data. Needs a free API key. Album art coverage is patchy.',
  },
  {
    id: 'spotify',
    label: 'Spotify',
    requiresKey: true,
    keyLabel: 'Client ID',
    secretLabel: 'Client secret',
    signupUrl: 'https://developer.spotify.com/dashboard',
    blurb:
      'Great search quality and artwork. Needs a free app registration (client ID + secret).',
  },
];

export const DEFAULT_PROVIDER = 'itunes';

export interface SearchOptions {
  provider?: string;
  apiKey?: string;
  apiKeySecret?: string;
  signal?: never;
}

export interface SearchOutcome {
  results: AlbumResult[];
  error?: string;
}

/* -------------------------------- iTunes -------------------------------- */

interface ITunesItem {
  collectionId: number;
  collectionName: string;
  artistName: string;
  releaseDate?: string;
  artworkUrl100?: string;
}

/** iTunes serves art at whatever size you ask for in the path segment. */
const upscaleArtwork = (url?: string, size = 600): string | null =>
  url ? url.replace(/\/\d+x\d+bb\.(jpg|png)$/, `/${size}x${size}bb.$1`) : null;

async function searchItunes(query: string): Promise<SearchOutcome> {
  const url =
    'https://itunes.apple.com/search?' +
    new URLSearchParams({ term: query, entity: 'album', limit: '25' });

  const res = await platform.httpGetJson<{ results: ITunesItem[] }>(url);
  if (!res.ok) return { results: [], error: res.error ?? 'Search failed' };

  const seen = new Set<string>();
  const results: AlbumResult[] = [];

  for (const item of res.data?.results ?? []) {
    // iTunes returns the same album across storefront variants; collapse them.
    const dedupeKey = `${item.collectionName}|${item.artistName}`.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    results.push({
      id: `itunes:${item.collectionId}`,
      title: item.collectionName,
      artist: item.artistName,
      year: item.releaseDate ? new Date(item.releaseDate).getUTCFullYear() : null,
      artwork: upscaleArtwork(item.artworkUrl100),
      source: 'itunes',
      sourceId: String(item.collectionId),
    });
  }

  return { results };
}

/* ----------------------------- MusicBrainz ------------------------------ */

interface MbReleaseGroup {
  id: string;
  title: string;
  'first-release-date'?: string;
  'artist-credit'?: { name: string }[];
}

async function searchMusicBrainz(query: string): Promise<SearchOutcome> {
  const url =
    'https://musicbrainz.org/ws/2/release-group?' +
    new URLSearchParams({ query, fmt: 'json', limit: '25' });

  const res = await platform.httpGetJson<{ 'release-groups': MbReleaseGroup[] }>(url);
  if (!res.ok) return { results: [], error: res.error ?? 'Search failed' };

  const results: AlbumResult[] = (res.data?.['release-groups'] ?? []).map((rg) => ({
    id: `musicbrainz:${rg.id}`,
    title: rg.title,
    artist: rg['artist-credit']?.map((a) => a.name).join(', ') || 'Unknown artist',
    year: rg['first-release-date'] ? Number(rg['first-release-date'].slice(0, 4)) || null : null,
    // Cover Art Archive redirects and is often very slow, so we point the
    // <img> straight at it and let the shelf's own fallback handle misses
    // rather than blocking search on a second round-trip per album.
    artwork: `https://coverartarchive.org/release-group/${rg.id}/front-500`,
    source: 'musicbrainz',
    sourceId: rg.id,
  }));

  return { results };
}

/* -------------------------------- router -------------------------------- */

export async function searchAlbums(
  query: string,
  opts: SearchOptions = {}
): Promise<SearchOutcome> {
  const q = query.trim();
  if (!q) return { results: [] };

  const provider = opts.provider || DEFAULT_PROVIDER;

  switch (provider) {
    case 'itunes':
      return searchItunes(q);
    case 'musicbrainz':
      return searchMusicBrainz(q);
    default: {
      const meta = PROVIDERS.find((p) => p.id === provider);
      return {
        results: [],
        error: `${meta?.label ?? provider} isn't wired up yet — falling back to iTunes.`,
      };
    }
  }
}
