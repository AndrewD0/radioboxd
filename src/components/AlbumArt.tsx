import { useState } from 'react';

/**
 * Cover art with a graceful fallback.
 *
 * Cover Art Archive (the MusicBrainz option) 404s or times out fairly often,
 * so a broken <img> is an expected state, not an edge case — we swap in an
 * initials tile instead of showing a torn-image glyph.
 */

interface Props {
  src: string | null;
  title: string;
  className?: string;
  emptyClassName?: string;
}

const initials = (title: string) =>
  title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || '?';

export function AlbumArt({ src, title, className = '', emptyClassName = '' }: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`${className} ${emptyClassName}`} aria-label={title}>
        {initials(title)}
      </div>
    );
  }

  return (
    <img
      className={className}
      src={src}
      alt={`${title} cover art`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
