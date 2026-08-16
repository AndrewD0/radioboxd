import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';

/**
 * Local SQLite store for ratings + settings.
 *
 * Uses Node 24's built-in node:sqlite, so there is no native module to
 * rebuild for Electron. The shape of the functions below intentionally
 * mirrors the StorageAdapter interface in src/platform/types.ts — when this
 * app is ported to mobile, a Capacitor SQLite adapter implements the same
 * calls and nothing in src/ has to change.
 */

let db;

export function initDb(userDataPath) {
  mkdirSync(userDataPath, { recursive: true });
  const file = join(userDataPath, 'radioboxd.db');
  db = new DatabaseSync(file);

  db.exec(`
    CREATE TABLE IF NOT EXISTS ratings (
      id           TEXT PRIMARY KEY,
      title        TEXT NOT NULL,
      artist       TEXT NOT NULL,
      year         INTEGER,
      artwork      TEXT,
      rating       REAL NOT NULL,
      note         TEXT,
      source       TEXT,
      source_id    TEXT,
      rated_at     TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_ratings_rated_at ON ratings(rated_at DESC);
  `);

  return file;
}

const rowToAlbum = (r) => ({
  id: r.id,
  title: r.title,
  artist: r.artist,
  year: r.year ?? null,
  artwork: r.artwork ?? null,
  rating: r.rating,
  note: r.note ?? '',
  source: r.source ?? null,
  sourceId: r.source_id ?? null,
  ratedAt: r.rated_at,
});

export function listRatings() {
  return db.prepare('SELECT * FROM ratings ORDER BY rated_at DESC').all().map(rowToAlbum);
}

export function upsertRating(album) {
  db.prepare(
    `INSERT INTO ratings (id, title, artist, year, artwork, rating, note, source, source_id, rated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title=excluded.title, artist=excluded.artist, year=excluded.year,
       artwork=excluded.artwork, rating=excluded.rating, note=excluded.note,
       source=excluded.source, source_id=excluded.source_id, rated_at=excluded.rated_at`
  ).run(
    album.id,
    album.title,
    album.artist,
    album.year ?? null,
    album.artwork ?? null,
    album.rating,
    album.note ?? '',
    album.source ?? null,
    album.sourceId ?? null,
    album.ratedAt
  );
  return album;
}

export function deleteRating(id) {
  db.prepare('DELETE FROM ratings WHERE id = ?').run(id);
}

export function getSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export function setSettings(patch) {
  const stmt = db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  );
  for (const [k, v] of Object.entries(patch)) stmt.run(k, v == null ? '' : String(v));
  return getSettings();
}
