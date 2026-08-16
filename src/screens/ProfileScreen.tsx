import { useMemo } from 'react';
import { StarRating } from '../components/StarRating';
import { AlbumArt } from '../components/AlbumArt';
import { DiscIcon } from '../components/Icons';
import type { RatedAlbum } from '../platform/types';

interface Props {
  displayName: string;
  albums: RatedAlbum[];
  onRename: () => void;
  onOpen: (album: RatedAlbum) => void;
  onAdd: () => void;
}

export function ProfileScreen({ displayName, albums, onRename, onOpen, onAdd }: Props) {
  const stats = useMemo(() => {
    const count = albums.length;
    const avg = count ? albums.reduce((s, a) => s + a.rating, 0) / count : 0;
    const fives = albums.filter((a) => a.rating === 5).length;
    return { count, avg, fives };
  }, [albums]);

  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || '?';

  return (
    <div className="screen">
      <div className="profile-head">
        <div className="avatar" aria-hidden="true">
          {initials}
        </div>
        <button className="profile-name-btn" onClick={onRename} title="Change your name">
          <div className="profile-name">{displayName}</div>
          <div className="profile-sub">
            {stats.count === 0 ? (
              'No albums rated yet'
            ) : (
              <>
                <b>{stats.count}</b> {stats.count === 1 ? 'album' : 'albums'} rated
              </>
            )}
          </div>
        </button>
      </div>

      {stats.count > 0 && (
        <div className="stats">
          <div className="stat">
            <div className="stat-value">{stats.count}</div>
            <div className="stat-label">Rated</div>
          </div>
          <div className="stat">
            <div className="stat-value">{stats.avg.toFixed(1)}</div>
            <div className="stat-label">Average</div>
          </div>
          <div className="stat">
            <div className="stat-value">{stats.fives}</div>
            <div className="stat-label">Five star</div>
          </div>
        </div>
      )}

      <div className="section-head">
        <div className="section-title">Shelf</div>
        {stats.count > 0 && (
          <button className="section-action" onClick={onAdd}>
            + Add
          </button>
        )}
      </div>

      {stats.count === 0 ? (
        <div className="empty">
          <div className="empty-mark">
            <DiscIcon />
          </div>
          <h3>Your shelf is empty</h3>
          <p>
            Tap the <b>+</b> button below to search for an album and give it a rating.
          </p>
        </div>
      ) : (
        <div className="shelf">
          {albums.map((album, i) => (
            <button
              key={album.id}
              className="album"
              style={{ animationDelay: `${Math.min(i * 22, 300)}ms` }}
              onClick={() => onOpen(album)}
            >
              <div className="album-art">
                <AlbumArt
                  src={album.artwork}
                  title={album.title}
                  className="album-art-img"
                  emptyClassName="album-art--empty"
                />
              </div>
              <StarRating value={album.rating} />
              <div>
                <div className="album-title">{album.title}</div>
                <div className="album-artist">{album.artist}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
