import { useRef, useState } from 'react';
import { searchAlbums, PROVIDERS } from '../services/musicApi';
import { AlbumArt } from '../components/AlbumArt';
import { SearchIcon } from '../components/Icons';
import type { AlbumResult, AppSettings, RatedAlbum } from '../platform/types';

interface Props {
  settings: Partial<AppSettings>;
  rated: RatedAlbum[];
  onPick: (album: AlbumResult) => void;
}

export function SearchScreen({ settings, rated, onPick }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AlbumResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Guards against an earlier slow search overwriting a later fast one.
  const seq = useRef(0);

  const providerLabel =
    PROVIDERS.find((p) => p.id === (settings.provider || 'itunes'))?.label ?? 'iTunes';

  const run = async () => {
    const q = query.trim();
    if (!q) return;

    const mine = ++seq.current;
    setLoading(true);
    setError(null);

    const { results: found, error: err } = await searchAlbums(q, {
      provider: settings.provider,
      apiKey: settings.apiKey,
      apiKeySecret: settings.apiKeySecret,
    });

    if (mine !== seq.current) return; // a newer search superseded this one

    setLoading(false);
    if (err) setError(err);
    setResults(found);
  };

  const ratingFor = (id: string) => rated.find((r) => r.id === id)?.rating;

  return (
    <div className="screen">
      <div className="screen-title">Add a rating</div>
      <div className="screen-sub">Searching {providerLabel}</div>

      <div className="search-bar">
        <input
          className="input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && run()}
          placeholder="Album or artist…"
          autoFocus
          // Keeps mobile keyboards from "helping" with proper nouns
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
        />
        <button className="btn btn--primary" onClick={run} disabled={!query.trim() || loading}>
          <SearchIcon />
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {loading && <div className="spinner" />}

      {!loading && results && results.length === 0 && (
        <div className="empty">
          <h3>No albums found</h3>
          <p>Try the artist name as well as the album title.</p>
        </div>
      )}

      {!loading && results && results.length > 0 && (
        <div className="results">
          {results.map((album) => {
            const existing = ratingFor(album.id);
            return (
              <button key={album.id} className="result" onClick={() => onPick(album)}>
                <AlbumArt
                  src={album.artwork}
                  title={album.title}
                  className="result-art"
                  emptyClassName="result-art--empty"
                />
                <div className="result-meta">
                  <div className="result-title">{album.title}</div>
                  <div className="result-artist">
                    {album.artist}
                    {album.year ? ` · ${album.year}` : ''}
                  </div>
                </div>
                {existing !== undefined && <span className="result-rated">★ {existing}</span>}
              </button>
            );
          })}
        </div>
      )}

      {!results && !loading && (
        <div className="empty">
          <div className="empty-mark">
            <SearchIcon size={28} />
          </div>
          <h3>Find something to rate</h3>
          <p>Search by album title, artist, or both.</p>
        </div>
      )}
    </div>
  );
}
