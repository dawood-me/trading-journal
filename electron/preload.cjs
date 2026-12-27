const { contextBridge, ipcRenderer } = require('electron');

// Minimal, safe bridge: the UI can only load/save journal data.
contextBridge.exposeInMainWorld('journalBridge', {
  load: () => ipcRenderer.invoke('journal:load'),
  save: (data) => ipcRenderer.invoke('journal:save', data),
});
