import { useEffect, useState } from 'react';
import { StarRatingInput } from './StarRating';
import { AlbumArt } from './AlbumArt';
import type { AlbumResult, RatedAlbum } from '../platform/types';

/**
 * Bottom sheet for setting a rating. Deliberately a sheet rather than a
 * modal dialog — it is the pattern that will feel native once this is a
 * phone app.
 */

interface Props {
  album: AlbumResult;
  existing?: RatedAlbum | null;
  onSave: (album: RatedAlbum) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

const WORDS: Record<string, string> = {
  '0.5': 'Actively unpleasant',
  '1': 'Bad',
  '1.5': 'Weak',
  '2': 'Not for me',
  '2.5': 'Fine',
  '3': 'Good',
  '3.5': 'Really good',
  '4': 'Great',
  '4.5': 'Near perfect',
  '5': 'All-timer',
};

export function RatingSheet({ album, existing, onSave, onDelete, onClose }: Props) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [note, setNote] = useState(existing?.note ?? '');

  // Escape closes the sheet — cheap on desktop, harmless on mobile.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = () => {
    if (rating <= 0) return;
    onSave({
      ...album,
      rating,
      note: note.trim(),
      // Re-rating an album moves it back to the front of the shelf.
      ratedAt: new Date().toISOString(),
    });
  };

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`Rate ${album.title}`}>
        <div className="sheet-grip" />

        <div className="sheet-album">
          <AlbumArt
            src={album.artwork}
            title={album.title}
            className="sheet-art"
            emptyClassName="album-art--empty"
          />
          <div style={{ minWidth: 0 }}>
            <div className="sheet-title">{album.title}</div>
            <div className="sheet-artist">{album.artist}</div>
            {album.year && <div className="sheet-year">{album.year}</div>}
          </div>
        </div>

        <div className="rating-row">
          <StarRatingInput value={rating} onChange={setRating} />
          <div className="rating-value">
            {rating > 0 ? `${rating} — ${WORDS[String(rating)] ?? ''}` : 'Tap to rate'}
          </div>
        </div>

        <div className="field">
          <label className="label" htmlFor="note">
            Note <span style={{ opacity: 0.6, textTransform: 'none' }}>(optional)</span>
          </label>
          <textarea
            id="note"
            className="textarea"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What did you think?"
          />
        </div>

        <div className="sheet-actions">
          <button className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn--primary" onClick={save} disabled={rating <= 0}>
            {existing ? 'Update' : 'Add to shelf'}
          </button>
        </div>

        {existing && onDelete && (
          <button
            className="btn btn--danger"
            style={{ marginTop: 10 }}
            onClick={() => onDelete(existing.id)}
          >
            Remove from shelf
          </button>
        )}
      </div>
    </>
  );
}
