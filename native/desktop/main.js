'use strict';
// Counterstance's desktop shell (CS-204): the game in its own pinned Chromium, so every Mac and PC runs it the same way.
// The user, 2026-10-10: "I don't have to worry about safari flags or chrome version, the game comes with it's own browser
// run time and it's perfectly optimised for it"; "I myself get difference performance in chrome vs safari".
// It loads the live site, so a push to main still reaches the app at once and co-op partners in a browser stay on the same
// build (NET_PROTO). `--url=http://localhost:8765/` (npm run dev) points it at the local server instead.
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('node:path');

const arg = process.argv.find((a) => a.startsWith('--url='));
const GAME = new URL(arg ? arg.slice(6) : process.env.CS_URL || 'https://counterstance.vercel.app/');

// Chromium's switches, set before ready. Each one is a thing a browser does to save a tab's power that a game doesn't want.
app.commandLine.appendSwitch('ignore-gpu-blocklist'); // older GPUs and drivers on the blocklist would fall back to software WebGL
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('force_high_performance_gpu'); // laptops with two GPUs pick the fast one, not the battery one
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); // the title's music needs no first click
// the co-op host keeps simulating when its window is covered or behind another (a browser slows a hidden tab to 1 fps)
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

let win = null;
const offline = () => win && win.loadFile(path.join(__dirname, 'offline.html'), { query: { url: GAME.href } });

function create() {
  win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 540, backgroundColor: '#000000', show: false,
    title: 'Counterstance', autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false,
      backgroundThrottling: false, spellcheck: false,
    },
  });
  // fullscreen once shown (set in the constructor with show: false, macOS leaves the window at its windowed size). The Mac's own
  // fullscreen keeps the picture below the notch; when macOS refuses it (an app it doesn't count as frontmost), the simple kind
  win.once('ready-to-show', () => {
    win.show(); app.focus({ steal: true }); win.setFullScreen(true);
    if (process.platform === 'darwin') setTimeout(() => { if (win && !win.isFullScreen()) win.setSimpleFullScreen(true); }, 1500);
  });
  // only the game's own pages open in the window; anything else (a link in the credits) goes to the player's browser
  const ours = (u) => { try { const x = new URL(u); return x.origin === GAME.origin || x.protocol === 'file:'; } catch (e) { return false; } };
  win.webContents.on('will-navigate', (e, u) => { if (!ours(u)) { e.preventDefault(); shell.openExternal(u); } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  // no internet or the site down: a black page that keeps trying, never Chromium's error page
  win.webContents.on('did-fail-load', (e, code, desc, url, main) => { if (main && code !== -3 && ours(url) && !url.startsWith('file:')) offline(); });
  win.webContents.on('render-process-gone', () => setTimeout(() => win && win.loadURL(GAME.href), 500));
  win.on('closed', () => { win = null; });
  win.loadURL(GAME.href);
}

// the key leaves whichever fullscreen the window is in (the simple kind isn't the one the system's toggle knows)
function fullscreen() {
  if (!win) return;
  if (win.isSimpleFullScreen()) win.setSimpleFullScreen(false); else win.setFullScreen(!win.isFullScreen());
}

// a short menu: on a Mac it holds Quit and the fullscreen key; on Windows it stays hidden (Alt shows it)
const menu = [
  ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
  { label: 'View', submenu: [{ label: 'Toggle Full Screen', accelerator: process.platform === 'darwin' ? 'Ctrl+Cmd+F' : 'F11', click: fullscreen }, { role: 'reload' }, { type: 'separator' }, { role: 'toggleDevTools' }] },
];

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => { Menu.setApplicationMenu(Menu.buildFromTemplate(menu)); create(); });
  app.on('activate', () => { if (!win) create(); });
  app.on('window-all-closed', () => app.quit());
}
