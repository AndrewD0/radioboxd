import { useCallback, useEffect, useState } from 'react';
import { platform } from './platform';
import { ProfileScreen } from './screens/ProfileScreen';
import { SearchScreen } from './screens/SearchScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { RatingSheet } from './components/RatingSheet';
import { ShelfIcon, PlusIcon, GearIcon } from './components/Icons';
import { DEFAULT_PROVIDER } from './services/musicApi';
import type { AlbumResult, AppSettings, RatedAlbum } from './platform/types';

type Tab = 'shelf' | 'search' | 'settings';

export default function App() {
  const [tab, setTab] = useState<Tab>('shelf');
  const [albums, setAlbums] = useState<RatedAlbum[]>([]);
  const [settings, setSettings] = useState<Partial<AppSettings>>({});
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  /** The album currently open in the rating sheet, if any. */
  const [editing, setEditing] = useState<AlbumResult | null>(null);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  }, []);

  useEffect(() => {
    (async () => {
      const [savedAlbums, savedSettings] = await Promise.all([
        platform.listRatings(),
        platform.getSettings(),
      ]);
      setAlbums(savedAlbums);
      setSettings({
        displayName: 'Listener',
        provider: DEFAULT_PROVIDER,
        ...savedSettings,
      });
      setReady(true);
    })();
  }, []);

  const saveRating = async (album: RatedAlbum) => {
    const isNew = !albums.some((a) => a.id === album.id);
    await platform.saveRating(album);
    setAlbums(await platform.listRatings());
    setEditing(null);
    setTab('shelf');
    flash(isNew ? 'Added to your shelf' : 'Rating updated');
  };

  const deleteRating = async (id: string) => {
    await platform.deleteRating(id);
    setAlbums(await platform.listRatings());
    setEditing(null);
    flash('Removed from shelf');
  };

  const saveSettings = async (patch: Partial<AppSettings>) => {
    const next = await platform.setSettings(patch);
    setSettings((s) => ({ ...s, ...next }));
  };

  const renameUser = () => {
    const next = window.prompt('Display name', settings.displayName ?? '');
    if (next && next.trim()) saveSettings({ displayName: next.trim() });
  };

  // The sheet needs the existing rating (if any) to prefill and offer delete.
  const existing = editing ? (albums.find((a) => a.id === editing.id) ?? null) : null;

  if (!ready) {
    return (
      <div className="app">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="app">
      {tab === 'shelf' && (
        <ProfileScreen
          displayName={settings.displayName ?? 'Listener'}
          albums={albums}
          onRename={renameUser}
          onAdd={() => setTab('search')}
          onOpen={(a) => setEditing(a)}
        />
      )}

      {tab === 'search' && (
        <SearchScreen settings={settings} rated={albums} onPick={(a) => setEditing(a)} />
      )}

      {tab === 'settings' && (
        <SettingsScreen settings={settings} albumCount={albums.length} onSave={saveSettings} />
      )}

      {editing && (
        <RatingSheet
          album={editing}
          existing={existing}
          onSave={saveRating}
          onDelete={deleteRating}
          onClose={() => setEditing(null)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}

      <nav className="nav">
        <button
          className="nav-btn"
          aria-current={tab === 'shelf'}
          onClick={() => setTab('shelf')}
        >
          <ShelfIcon />
          Shelf
        </button>

        <button className="fab" onClick={() => setTab('search')} aria-label="Add a rating">
          <PlusIcon />
        </button>

        <button
          className="nav-btn"
          aria-current={tab === 'settings'}
          onClick={() => setTab('settings')}
        >
          <GearIcon />
          Settings
        </button>
      </nav>
    </div>
  );
}
