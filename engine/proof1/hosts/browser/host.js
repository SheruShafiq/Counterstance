// The browser host: Chromium's own WebGPU, drawn by three.js's WebGPU renderer, with the page's input. This is what the game has
// today, and the line every other host is measured against. It also runs in a plain Chrome tab (npm run serve, then open the page).
import * as THREE from 'three/webgpu';
import { run } from '../../scene.js';
import { domInput } from '../../lib/dom-input.js';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c');
const input = domInput(canvas);
const resizers = [];
addEventListener('resize', () => resizers.forEach((fn) => fn(innerWidth, innerHeight)));

const ua = navigator.userAgentData?.brands?.find((b) => /Chrom/.test(b.brand));
const electron = /Electron\/([\d.]+)/.exec(navigator.userAgent);
await run({
  name: q.get('name') || (electron ? 'CHROMIUM (ELECTRON ' + electron[1] + ')' : 'CHROMIUM TAB'),
  THREE, canvas,
  width: innerWidth, height: innerHeight, pixelRatio: devicePixelRatio,
  input, now: () => performance.now(),
  info: { js: 'V8 ' + (ua ? 'CHROMIUM ' + ua.version : navigator.userAgent.slice(0, 40)), binding: 'CHROMIUM DAWN (GPU PROCESS)', present: 'CHROMIUM COMPOSITOR' },
  mode: q.get('mode') || 'measure', seconds: +(q.get('seconds') || 30), warmup: +(q.get('warmup') || 3),
  refreshHz: +(q.get('hz') || 0), autoQuit: q.has('autoquit'),
  onResize: (fn) => resizers.push(fn),
  save: (result) => fetch('/save?name=' + encodeURIComponent(q.get('tag') || 'chromium'), { method: 'POST', body: JSON.stringify(result) }),
  quit: () => window.close(),
});
