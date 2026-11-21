'use strict';
// Proof 1 in Electron 44 (Chromium 152): the scene on Chromium's own WebGPU in a normal window, the path the game takes today.
// Arguments: --run=measure|play --seconds=30 --hz=120 --autoquit --uncapped
const { app, BrowserWindow } = require('electron');
const path = require('node:path');

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : (process.argv.includes(`--${k}`) ? true : d); };
const port = +(process.env.PORT || 8790);

// the same switches the game's shell sets, each a thing a browser does to save a tab's power that a game doesn't want
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
// --uncapped: no vsync and no frame limit, to see how many frames the page can make (its real cost per frame)
if (arg('uncapped')) { app.commandLine.appendSwitch('disable-gpu-vsync'); app.commandLine.appendSwitch('disable-frame-rate-limit'); }

app.whenReady().then(async () => {
  const { serve } = await import('../serve.mjs');
  await serve();
  // the window's drawable is 1920x1080 pixels on every host; Electron sizes windows in DIPs
  const { screen } = require('electron');
  const dpr = screen.getPrimaryDisplay().scaleFactor;
  const w = Math.round(1920 / dpr), h = Math.round(1080 / dpr);
  // --page picks what the window shows: three.js's renderer (the default) or our core as WebAssembly (hosts/core-web/index.html)
  const page = arg('page', 'hosts/browser/index.html');
  const web = page.includes('core-web');
  const q = new URLSearchParams({ mode: arg('run', 'measure'), seconds: arg('seconds', '30'), hz: arg('hz', '120'), tag: (web ? 'core-web' : 'chromium') + (arg('uncapped') ? '-uncapped' : '') });
  if (arg('autoquit')) q.set('autoquit', '1');
  if (arg('uncapped')) q.set('name', (web ? 'OUR CORE AS WASM IN ELECTRON ' : 'CHROMIUM (ELECTRON ') + process.versions.electron + (web ? '' : ')') + ' UNCAPPED');
  const win = new BrowserWindow({
    width: w, height: h, useContentSize: true, backgroundColor: '#000000', title: 'Proof 1 · Chromium', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  win.webContents.on('console-message', (e) => { const m = e.message ?? e; if (/^RESULT|error|Error/.test(String(m))) console.log('[page]', String(m).slice(0, 600)); });
  win.webContents.on('render-process-gone', (e, d) => console.log('renderer gone', d));
  await win.loadURL(`http://localhost:${port}/${page}?${q}`);
});
app.on('window-all-closed', () => app.quit());
