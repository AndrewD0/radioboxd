import { useState } from 'react';

/**
 * Stars in two modes:
 *  - display: read-only, fills fractionally so 3.5 renders as a half star
 *  - input:   half-star selection via two hit zones per star (works with
 *             both mouse and touch, which a drag-slider would not)
 */

const GLYPH = '★';

interface DisplayProps {
  value: number;
  size?: number;
}

export function StarRating({ value, size = 11 }: DisplayProps) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));

  return (
    <span
      className="stars"
      style={{ fontSize: size }}
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      <span className="star" style={{ position: 'relative' }}>
        {GLYPH.repeat(5)}
        <span className="star-fill" style={{ width: `${pct}%` }} aria-hidden="true">
          {GLYPH.repeat(5)}
        </span>
      </span>
    </span>
  );
}

interface InputProps {
  value: number;
  onChange: (v: number) => void;
  size?: number;
}

export function StarRatingInput({ value, onChange, size = 34 }: InputProps) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;

  return (
    <div
      className="stars stars--input"
      style={{ fontSize: size }}
      onMouseLeave={() => setHover(null)}
      role="group"
      aria-label="Set rating"
    >
      {[1, 2, 3, 4, 5].map((i) => {
        // Fraction of THIS star that should be filled at the shown value.
        const fill = Math.max(0, Math.min(1, shown - (i - 1))) * 100;

        return (
          <span key={i} className="star" style={{ position: 'relative' }}>
            {GLYPH}
            <span className="star-fill" style={{ width: `${fill}%` }} aria-hidden="true">
              {GLYPH}
            </span>

            <button
              type="button"
              className="star-hit star-hit--l"
              aria-label={`${i - 0.5} stars`}
              onMouseEnter={() => setHover(i - 0.5)}
              onClick={() => onChange(i - 0.5)}
            />
            <button
              type="button"
              className="star-hit star-hit--r"
              aria-label={`${i} stars`}
              onMouseEnter={() => setHover(i)}
              onClick={() => onChange(i)}
            />
          </span>
        );
      })}
    </div>
  );
}
