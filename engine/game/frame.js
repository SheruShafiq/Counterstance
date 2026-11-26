// A page's hidden frame, natively (an iframe: the solo partner's game, js/bot.js): the game's page and scripts run again in a realm of their
// own (core.realmOpen, from engine/game/dom.js openFrame), as index.html's boot runs them for its address: three r187 through the game's
// own js/webgpu/boot.js, and for ?bot=1 its inert renderer (WGPU.inert), which draws nothing. Its globals came with it: its core (no page,
// input or storage), console, timers, and __frame { search, parent, top }. The page ticks it each frame (globalThis.__tick).
import { buildPage, runFrame, ready, setRoot } from './dom.js';
import { WGPU, start } from '/js/webgpu/boot.js';

const t0 = performance.now();
setRoot('.');
const html = new TextDecoder().decode(core.readFile('index.html'));
buildPage(html);
window.CS_GPU = true; // (index.html, 2026-11-26: one renderer, three r187's)
WGPU.forceGL = /[?&](gl=1|gpu=0)/.test(location.search);
WGPU.inert = /[?&]bot=1/.test(location.search);
await start();
const list = html.match(/const files = (\[[^\]]*\])/);
const files = list ? JSON.parse(list[1].replace(/'/g, '"')) : [];
let failed = 0;
for (const f of files) {
  const buf = core.readFile(`js/${f}.js`);
  if (!buf || !core.runScript(new TextDecoder().decode(buf), `js/${f}.js`)) failed++;
}
console.log(`[frame] ${location.search}: ${files.length} scripts run (${failed} failed), ${(performance.now() - t0).toFixed(0)} ms`);
ready();
globalThis.__tick = (t) => runFrame(t, null);
