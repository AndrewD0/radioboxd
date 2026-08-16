import { app, BrowserWindow, ipcMain, shell } from 'electron';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as db from './db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const isDev = process.env.NODE_ENV === 'development';

// Phone-sized window so the desktop MVP previews as the mobile app it will become.
const PHONE = { width: 420, height: 880 };

function createWindow() {
  const win = new BrowserWindow({
    width: PHONE.width,
    height: PHONE.height,
    minWidth: 360,
    minHeight: 640,
    backgroundColor: '#0d0a14',
    title: 'radioboxd',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(join(__dirname, '..', 'dist', 'index.html'));
  }

  // Any external link opens in the real browser, never in-app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

/* ------------------------------------------------------------------ *
 * IPC: the desktop implementation of the platform seam.
 * Mirrors src/platform/types.ts. A mobile build swaps these for
 * Capacitor equivalents; the React app is unchanged.
 * ------------------------------------------------------------------ */

ipcMain.handle('ratings:list', () => db.listRatings());
ipcMain.handle('ratings:save', (_e, album) => db.upsertRating(album));
ipcMain.handle('ratings:delete', (_e, id) => db.deleteRating(id));
ipcMain.handle('settings:get', () => db.getSettings());
ipcMain.handle('settings:set', (_e, patch) => db.setSettings(patch));

/**
 * HTTP transport primitive. Music-provider logic lives in shared TS
 * (src/services/musicApi.ts); only the transport is platform-specific.
 * Doing the fetch here also sidesteps browser CORS and keeps any API
 * keys out of the renderer process.
 */
ipcMain.handle('http:getJson', async (_e, { url, headers }) => {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'radioboxd/0.1.0 ( local MVP )',
        Accept: 'application/json',
        ...(headers || {}),
      },
    });
    if (!res.ok) {
      return { ok: false, status: res.status, error: `HTTP ${res.status} ${res.statusText}` };
    }
    return { ok: true, status: res.status, data: await res.json() };
  } catch (err) {
    return { ok: false, status: 0, error: err?.message ?? 'Network request failed' };
  }
});

app.whenReady().then(() => {
  db.initDb(app.getPath('userData'));
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
