// A page's hidden frame, natively (an iframe: the solo partner's game, js/bot.js): the game's page and scripts run again in a realm of their
// own (core.realmOpen, from engine/game/dom.js openFrame), as index.html's boot runs them for its address. For ?bot=1 that is r170's three.js
// with a renderer that draws nothing (js/inert.js), no WebGPU. Its globals came with it: its core (no page, input or storage), console,
// timers, and __frame { search, parent, top }. The page ticks it each frame (globalThis.__tick).
import { buildPage, runFrame, ready, setRoot } from './dom.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { InertRenderer } from '/js/inert.js';

const t0 = performance.now();
setRoot('.');
const html = new TextDecoder().decode(core.readFile('index.html'));
buildPage(html);
Object.assign(window, { THREE, EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, OutputPass });
const bot = /[?&]bot=1/.test(location.search);
window.CS_GPU = false; // (index.html: a frame's game is the WebGL one; the bot's draws nothing)
if (bot) window.THREE = { ...THREE, WebGLRenderer: InertRenderer };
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
