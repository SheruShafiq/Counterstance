// The whole game, run by our native engine core: its page and scripts as they are (index.html, js/), in V8, with the browser stood in
// for (dom.js) and its renderer taken over by the core (engine/live/patch.js, as the browser build does), so it is drawn with the
// core's ray tracing and DLSS. No file of the game changes. What it reaches for that isn't here is listed every few seconds.
//   cs-core.exe engine/game/main.js [--start=club|fight] [--keys=...] [--style] [--q=air=0] [--every=5] [--seconds=N] [--dump=S]
// (from the repository's root). Every few seconds (--every) it says the game's state, the frame rate and what was stood in for.
// --keys=KeyW@5+3,Space@9 holds keys, by the page's codes, at a time after the start (seconds) for a time (default a tenth): play
// without a person. --start=<place> (or <place>:<stage>, the story's own stage there) starts the story at a place once the game is ready (the menus are there for the game but not drawn yet: Enter and
// the keys it listens for still work). --q= adds to the page's address. --hero=clyde plays him (the title's choice, made for you).
import { buildPage, runFrame, ready, missing, setRoot, injected, timing, pointer, workerInfo } from './dom.js';
// --mutations: which of the page's nodes change, and how, each few seconds (what makes the page paint again)
const mutations = new Map();
if (core.args.includes('--mutations')) for (const k of ['pageAttr', 'pageStyle', 'pageText', 'pageInsert', 'pageRemove', 'pageNew']) {
  const f = core[k];
  core[k] = (...a) => { const key = k + ' ' + (k === 'pageText' || k === 'pageNew' ? String(a[1]).slice(0, 24) : k === 'pageInsert' || k === 'pageRemove' ? '' : a[1]); mutations.set(key, (mutations.get(key) || 0) + 1); return f(...a); };
}
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as T from 'three/webgpu';
import { WGPU, start } from '/js/webgpu/boot.js';
import { Light } from '/js/webgpu/light.js';
import { Show } from '/js/webgpu/show.js';
import { LiveRenderer, takeOver } from '/engine/live/patch.js';
import { lightByCore } from '/engine/live/lit.js';
import { DEMO_STYLE } from '/engine/live/adapter.js';

const arg = (k, d) => { const a = core.args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : (core.args.includes(`--${k}`) ? true : d); };
const t0 = core.now();
const ms = () => (core.now() - t0).toFixed(0) + ' ms';
setRoot(String(arg('root', '.')));

// the page: its elements, from the game's own index.html
const html = new TextDecoder().decode(core.readFile('index.html'));
buildPage(html);

// index.html's module boot, done here: r170 where the game looks first, then the WebGPU path (js/webgpu/boot.js), then the core in place of
// its renderer
Object.assign(window, { THREE, EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, OutputPass });
// the page's one switch between its WebGPU game and its old WebGL one (index.html: window.CS_GPU, read by everything that differs, the
// places among them). Unset here, the game built its old places, with the old light, which this core can't show: a black world.
window.CS_GPU = true;
await start();
// The world is drawn by the game's own renderer, three r187, on the core's device: every node material, figure, effect and screen effect
// as the browser has them (the core's renderer, through the bridge, knew only plain colours, and the game's surfaces, suits and effects
// came out flat, 2026-11-24). --core: the core's renderer instead, ray tracing and DLSS, until it lights what three draws.
const THREE_DRAWS = !arg('core');
// --lit: three.js's opaque surfaces lit by the core's light (ray tracing) instead of three.js's (engine/live/lit.js)
if (THREE_DRAWS && arg('lit')) lightByCore(WGPU, { T, TSL: window.TSL, Light, Show, core });
if (!THREE_DRAWS) takeOver(WGPU, {
  Light, Show, style: arg('style') ? DEMO_STYLE : null,
  makeRenderer: (canvas) => new LiveRenderer(canvas, T, core, { start: async () => 'native, ' + core.getInfo().adapter }),
});

// the game's scripts, in the page's order (read from its boot, so a script it adds is run here too), each a classic script as on the page
const list = html.match(/const files = (\[[^\]]*\])/);
if (!list) throw new Error('index.html: the list of scripts was not found (const files = [...])');
const files = JSON.parse(list[1].replace(/'/g, '"'));
// --pre=file.js: a script of one's own run before the game's (a probe: what loading costs, from the first call)
for (const a of core.args.filter((x) => x.startsWith('--pre='))) { const b = core.readFile(a.slice(6)); if (b) core.runScript(new TextDecoder().decode(b), a.slice(6)); }
let failed = 0;
for (const f of files) {
  const buf = core.readFile(`js/${f}.js`);
  if (!buf) { console.error(`[game] js/${f}.js is missing`); failed++; continue; }
  if (!core.runScript(new TextDecoder().decode(buf), `js/${f}.js`)) failed++;
}
console.log(`[game] ${files.length} scripts run (${failed} failed), ${ms()}`);
ready();

// each frame: the page's input and its animation-frame callbacks (the game's loop)
const canvas = document.getElementById('gl');
canvas.__showFrame(); // (the 3D world, through the page)
let frames = 0, lastReport = core.now(), lastFrames = 0, started = false;
const place = arg('start');
const keys = String(arg('keys', '')).split(',').filter(Boolean).map((k) => { const m = k.match(/^(\w+)@([\d.]+)(?:\+([\d.]+))?$/); return m && { code: m[1], at: +m[2] * 1000, len: (m[3] ? +m[3] : 0.1) * 1000 }; }).filter(Boolean);
// --clicks=1290x850@6,500x400@8.5: the mouse moved to a point (the window's pixels) and clicked there, at a time after the start
const clicks = String(arg('clicks', '')).split(',').filter(Boolean).map((c) => { const m = c.match(/^(\d+)x(\d+)@([\d.]+)$/); return m && { x: +m[1], y: +m[2], at: +m[3] * 1000 }; }).filter(Boolean);
// --eval=Menu.open()@6: the game's own script run at a time after the start (each --eval one; the last @ is the time)
const evals = core.args.filter((a) => a.startsWith('--eval=')).map((a) => { const v = a.slice(7), i = v.lastIndexOf('@'); return i > 0 ? { code: v.slice(0, i), at: +v.slice(i + 1) * 1000 } : { code: v, at: 0 }; });
// --shot=out/pause.png@8: the frame saved as a picture (half size) at a time after the start, by the core from its own image (src/shot.rs)
const shots = core.args.filter((a) => a.startsWith('--shot=')).map((a) => { const v = a.slice(7), i = v.lastIndexOf('@'); return { path: i > 0 ? v.slice(0, i) : v, at: i > 0 ? +v.slice(i + 1) * 1000 : 0 }; });
let loudest = 0, silentSink = true;
let startedAt = 0, dumped = false, hero = null, states = new Set(), swings = 0, wasAttacking = false;
core.setFrameCallback((t) => {
  frames++;
  if (clicks.length) {
    const since = core.now() - (startedAt || t0);
    const c = clicks.filter((k) => since >= k.at - 150 && since < k.at + 150).pop();
    if (c) { pointer.x = c.x; pointer.y = c.y; if (since >= c.at && since < c.at + 80) injected.add('Mouse0'); else injected.delete('Mouse0'); }
  }
  if (keys.length) { const since = startedAt ? core.now() - startedAt : -1; const on = new Set(keys.filter((k) => since >= k.at && since < k.at + k.len).map((k) => k.code)); for (const k of keys) if (!on.has(k.code)) injected.delete(k.code); for (const c of on) injected.add(c); }
  runFrame(t, canvas);
  { const l = core.audioLevel(); if (l[0] > loudest) loudest = l[0]; silentSink = l[1] === 1; }
  if (started) { hero = hero || game('Player'); if (hero) { if (hero.attack && !wasAttacking) swings++; wasAttacking = !!hero.attack; states.add(hero.state); } }
  // (once the opening's loading is done, as a player can only start then: a story or fight started under the loader hid the title before
  // its warm-up was through, and the loader sat at its percentage till its cap. --early starts it as soon as the core is ready)
  if ((place || keys.length || evals.length || shots.length) && !started && WGPU.ready && core.now() - t0 > 3000 && (arg('early') || core.now() - t0 > 90000 || (game('Menu') || {}).ready)) {
    started = true; startedAt = core.now();
    if (arg('hero')) { const h = JSON.stringify(String(arg('hero'))); console.log(`[game] playing ${h}`); core.runScript(`Settings.set('hero', ${h}); Player.setHero(${h}, true)`, 'hero'); }
    if (place === 'fight') { console.log('[game] starting a fight (the arcade, wave 1)'); core.runScript('Game.start(1)', 'start'); }
    else if (/:\d+$/.test(place)) { const [at, stage] = String(place).split(':'); console.log(`[game] starting the story at ${at}, stage ${stage}`); core.runScript(`Campaign.start({ v: 1, place: ${JSON.stringify(at)}, stage: ${+stage}, clock: 87360, explore: false, serial: 1 })`, 'start'); }
    else if (place) { console.log(`[game] starting the story at ${place}`); core.runScript(`Campaign.start(null, ${JSON.stringify(String(place))})`, 'start'); }
  }
  const now = core.now();
  for (const sh of shots) if (!sh.done && startedAt && now - startedAt >= sh.at) { sh.done = true; core.shot(sh.path, 2); }
  for (const e of evals) if (!e.done && startedAt && now - startedAt >= e.at) { e.done = true; console.log(`[game] eval ${e.code}`); try { core.runScript(e.code, 'eval'); } catch (err) { console.error(`[game] eval failed: ${err}`); } }
  if (arg('dump') && startedAt && !dumped && now - startedAt > +arg('dump') * 1000) { dumped = true; dump(); }
  // --inspect=#logo@12: an element (looked for in shadow trees too) as the core's page has it: its computed style, its box
  for (const ins of inspects) if (!ins.done && now - t0 > ins.at) { ins.done = true; inspect(ins.sel); }
  if (arg('seconds') && now - t0 > +arg('seconds') * 1000) core.quit();
  if (now - lastReport > +arg('every', 5) * 1000) {
    const s = core.stats(), fps = ((frames - lastFrames) * 1000) / (now - lastReport);
    const Gm = game('Game'), Pl = game('Player');
    console.log(`[game] state ${Gm && Gm.state}, hero ${Pl && Pl.state} at ${Pl ? [Pl.x, Pl.y, Pl.z].map((x) => x.toFixed(1)).join(' ') : '?'}${swings ? `, ${swings} swings` : ''} (states seen: ${[...states].join(' ')}), hp ${Pl && Pl.hp}${injected.size ? '; holding ' + [...injected].join(' ') : ''}`);
    const n = Math.max(1, timing.frames), per = (v) => (v / n).toFixed(2);
    console.log(`[game] ${fps.toFixed(0)} fps, js ${s.jsMs.toFixed(1)} ms (input ${per(timing.input)}, the game ${per(timing.game)}, the page ${per(timing.page)}), native ${s.nativeMs.toFixed(1)} ms, waiting ${s.waitMs.toFixed(1)} ms, gpu ${s.gpuKnown ? s.gpuMs.toFixed(2) + ' ms' : '?'}; core ready ${WGPU.ready}`);
    timing.input = timing.game = timing.page = timing.frames = 0;
    { const W = workerInfo(); if (W.length) console.log(`[game]   workers: ${W.map(([id, kb, o, i]) => `#${id} (${kb} kB) ${o} in, ${i} out`).join('; ')}`); }
    { const J = game('Jobs'); if (J) { console.log(`[game]   jobs: ${J.workers.length} workers${J.shared ? ', shared memory' : ''}${J.on ? '' : ' (off)'}; ${J.stats.run} run, ${J.stats.inline} of them on the main thread, ${J.stats.waitMs.toFixed(1)} ms waited`); J.stats.run = J.stats.inline = J.stats.waitMs = 0; } }
    console.log(`[game]   sound: loudest ${loudest.toFixed(4)} rms${silentSink ? ' (rendered to no device: a scripted run)' : ''}`); loudest = 0;
    if (core.args.includes('--mutations')) { const w = core.pageInfo(); const n = Math.max(1, frames - lastFrames), ms = (v) => (v / n).toFixed(2); console.log(`[game]   page painted ${w[3]} times (changed ${w[0]}, animating ${w[1]}, an inline canvas ${w[2]}); ${w[11] ? `${w[11]} of them a part (${(100 * w[12] / w[11]).toFixed(1)}% of the window each), ` : ''}${w[4]} pieces, ${w[6]} surfaces drawn, ${w[5]} inline canvases; a frame: resolve ${ms(w[7])}, paint ${ms(w[8])}, upload ${ms(w[9])}, canvas drawing ${ms(w[10])} ms`); }
    if (core.args.includes('--mutations')) {
      const NAMES = ['save', 'restore', 'translate', 'rotate', 'scale', 'transform', 'setTransform', 'resetTransform', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'quadTo', 'bezierTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'fill', 'stroke', 'clip', 'fillRect', 'strokeRect', 'clearRect', 'reset'];
      const p = core.canvasProfile(), rows = [], n = Math.max(1, frames - lastFrames);
      for (let i = 0; i < p.length; i += 3) rows.push([p[i] === 100 ? 'fillText' : p[i] === 101 ? 'drawImage' : p[i] === 102 ? 'strokeText' : NAMES[p[i]] || p[i], p[i + 1] / n, p[i + 2] / n]);
      console.log('[game]   canvas a frame: ' + rows.sort((a, b) => b[2] - a[2]).slice(0, 10).map(([k, c, t]) => `${k} ${c.toFixed(0)}x ${t.toFixed(3)} ms`).join(', '));
    }
    if (mutations.size) { console.log('[game]   page changes: ' + [...mutations].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => `${k} x${n}`).join(', ')); mutations.clear(); }
    const m = missing().slice(0, 12).map(([k, n]) => `${k} x${n}`).join(', ');
    if (m) console.log(`[game]   stood in for: ${m}`);
    if (WGPU.missing.size) console.log(`[game]   the game's own list of what's not carried across: ${[...WGPU.missing.entries()].slice(0, 6).map(([w, x]) => w + ': ' + x).join('; ')}`);
    lastReport = now; lastFrames = frames;
  }
});

const inspects = String(arg('inspect', '')).split(',').filter(Boolean).map((x) => { const [sel, at] = x.split('@'); return { sel, at: +at * 1000, done: false }; });
function inspect(sel) {
  const found = [];
  const at = /^(\d+)x(\d+)$/.exec(sel); // (a point, 30x20: what the page has there)
  if (at) { const el = document.elementFromPoint(+at[1], +at[2]); if (el) found.push(el); }
  const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType !== 1) continue; if (c.matches(sel)) found.push(c); walk(c); if (c.shadowRoot) walk(c.shadowRoot); } };
  if (!at) walk(document);
  if (!found.length) { console.log(`[inspect] ${sel}: not on the page`); return; }
  for (const el of found.slice(0, 3)) {
    const props = ['display', 'visibility', 'opacity', 'color', 'font-family', 'font-size', 'position', 'z-index', 'transform', 'animation-name'];
    const cs = props.map((p) => `${p}: ${core.pageComputed(el.__p, p)}`).join('; ');
    const up = []; for (let p = el.parentNode; p && p.nodeType === 1 && up.length < 6; p = p.parentNode) up.push(`${p.localName}${p.id ? '#' + p.id : ''}(${core.pageComputed(p.__p, 'display')}/${core.pageComputed(p.__p, 'visibility')}/${core.pageComputed(p.__p, 'opacity')})`);
    console.log(`[inspect] ${sel}: <${el.localName}${el.id ? ' id=' + el.id : ''}${el.className ? ' class=' + el.className : ''}> sh ${el.__sh || 0}, box ${Array.from(core.pageRect(el.__p) || []).map(Math.round).join(',')}, text "${el.textContent.slice(0, 40)}"; ${cs}; up: ${up.join(' < ')}`);
  }
}

// one of the game's top-level names (its scripts' own, not the window's)
function game(name) { core.runScript(`globalThis.__game = typeof ${name} === 'undefined' ? null : ${name};`, 'game name'); const v = globalThis.__game; delete globalThis.__game; return v; }

// --dump=<s>: what is in the scene near the hero, s seconds after the start (meshes, their materials, whether they're seen), to a file
function dump() {
  const R = game('R'), Player = game('Player'), out = [];
  if (!R || !R.scene) return;
  const P = Player ? { x: Player.x, y: Player.y, z: Player.z } : { x: 0, y: 0, z: 0 }, v = new T.Vector3();
  const fig = Player && (Player.fig && Player.fig.isObject3D ? Player.fig : Player.fig && (Player.fig.root || Player.fig.group || Player.fig.mesh));
  console.log('[game] the hero figure: ' + (Player && Player.fig ? Object.keys(Player.fig).slice(0, 30).join(' ') : 'none'));
  (fig || R.scene).traverse((o) => {
    if (!o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.isSprite && !o.isLine && !o.isPoints) return;
    o.getWorldPosition(v);
    if (!fig && v.distanceTo(new T.Vector3(P.x, P.y, P.z)) > 3) return;
    let seen = o.visible; for (let p = o.parent; p; p = p.parent) seen = seen && p.visible;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    out.push({ name: o.name, isFigure: !!(m && m.isFigure), cb: !!(m && m.onBeforeCompile && m.onBeforeCompile.toString().length > 20), side: m && m.side, color: m && m.color && m.color.getHexString(), emissive: m && m.emissive && m.emissive.getHexString(), frustum: o.frustumCulled, ro: o.renderOrder, type: o.type, seen, layers: o.layers.mask, mat: m && m.type, matName: m && m.name, matVisible: m && m.visible, opacity: m && m.opacity, transparent: m && m.transparent, colorNode: !!(m && m.colorNode), outputNode: !!(m && m.outputNode), fragmentNode: !!(m && m.fragmentNode), positionNode: !!(m && m.positionNode), verts: o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count, skinned: !!o.isSkinnedMesh, core: m && m.userData && m.userData.core ? 1 : 0 });
  });
  const parts = {};
  if (Player && Player.fig) for (const k of ['torso', 'pelvis', 'head', 'uaR', 'faR', 'thR', 'shR', 'handR', 'footR']) {
    const o = Player.fig[k]; if (!o || !o.isObject3D) { parts[k] = String(o && o.constructor && o.constructor.name); continue; }
    const list = []; o.traverse((c) => { if (!c.isMesh) return; const g = c.geometry, sc = new T.Vector3(); c.matrixWorld.decompose(new T.Vector3(), new T.Quaternion(), sc); list.push({ vis: c.visible, attrs: Object.keys(g.attributes).join(','), idx: !!g.index, count: g.attributes.position.count, drawRange: g.drawRange.count, groups: g.groups.length, scale: sc.toArray().map((x) => +x.toFixed(3)), mat: c.material && c.material.type, matArr: Array.isArray(c.material), pos: !!(c.material && c.material.positionNode), layers: c.layers.mask, morph: !!c.morphTargetInfluences }); });
    parts[k] = list;
  }
  // the page's elements that the core's document is animating (CSS animations), and whether they're shown
  const animated = [];
  const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType !== 1) continue; const a = core.pageComputed(c.__p, 'animation-name'); if (a && a !== 'none') animated.push({ el: c.localName + (c.id ? '#' + c.id : '') + (c.className ? '.' + String(c.className).split(' ').join('.') : ''), anim: a, display: core.pageComputed(c.__p, 'display'), visibility: core.pageComputed(c.__p, 'visibility'), opacity: core.pageComputed(c.__p, 'opacity'), rect: Array.from(core.pageRect(c.__p) || []).map((v) => Math.round(v)), hiddenUp: (() => { for (let p = c; p && p.nodeType === 1; p = p.parentNode) if (p.hidden) return p.localName + '#' + p.id; return null; })() }); walk(c); if (c.shadowRoot) walk(c.shadowRoot); } };
  walk(document);
  core.writeFile('engine/game/dump.json', JSON.stringify({ player: P, parts, objects: out, animated }, null, 1));
  console.log(`[game] dumped ${out.length} objects near the hero to engine/game/dump.json`);
}
