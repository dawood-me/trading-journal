const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// Data continuity across the v1.1.0 rename: Electron derives the userData
// folder from the app/product name, so renaming to "DCT Trade Journal"
// would silently move journal-data.json to a fresh, empty folder. Pin
// userData to the previous TradePulse folder (the name v1.0.x shipped
// under) so existing desktop data carries over untouched. Do not remove
// without shipping a migration from that folder.
app.setName('DCT Trade Journal');
app.setPath('userData', path.join(app.getPath('appData'), 'TradePulse'));

const DATA_FILE = () => path.join(app.getPath('userData'), 'journal-data.json');

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: '#0b1220',
    title: 'DCT Trade Journal by DevServices',
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,   // fixed from prototype (was false)
      nodeIntegration: false,   // fixed from prototype (was true)
      sandbox: true,
    },
  });
  win.loadFile(path.join(__dirname, '..', 'app.html'));
  // External links open in the system browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

ipcMain.handle('journal:load', () => {
  try {
    if (fs.existsSync(DATA_FILE())) return JSON.parse(fs.readFileSync(DATA_FILE(), 'utf8'));
  } catch { /* corrupted file -> app starts clean */ }
  return null;
});

ipcMain.handle('journal:save', (_event, data) => {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE()), { recursive: true }); // pinned userData may not exist on a fresh install
    const tmp = DATA_FILE() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, DATA_FILE()); // atomic-ish: never leave a half-written file
    return true;
  } catch {
    return false;
  }
});
