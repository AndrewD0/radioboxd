const { contextBridge, ipcRenderer } = require('electron');

/**
 * The only bridge between the React app and Node. Everything is an
 * explicit, narrow channel — the renderer never gets Node or ipcRenderer
 * directly.
 *
 * src/platform/index.ts detects `window.radioboxd` to select the desktop
 * adapter. On mobile that global is absent and the Capacitor/web adapter
 * is used instead.
 */
contextBridge.exposeInMainWorld('radioboxd', {
  platform: 'electron',

  listRatings: () => ipcRenderer.invoke('ratings:list'),
  saveRating: (album) => ipcRenderer.invoke('ratings:save', album),
  deleteRating: (id) => ipcRenderer.invoke('ratings:delete', id),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch),

  httpGetJson: (url, headers) => ipcRenderer.invoke('http:getJson', { url, headers }),
});
