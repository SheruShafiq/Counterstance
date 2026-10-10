'use strict';
// Tells the page it runs in our desktop shell (CS-204). The game doesn't depend on it: the same build runs in any browser.
const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('CounterstanceShell', Object.freeze({ kind: 'desktop', platform: process.platform, chrome: process.versions.chrome, electron: process.versions.electron }));
