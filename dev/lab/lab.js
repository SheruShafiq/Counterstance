// Dev-only: the Lab (not shipped). The game, with a panel of creative tools on it.
//   python3 dev/serve.py 8767   then open   http://localhost:8767/lab
// Tabs: Sound (hear any sound alone, see it, build new ones from layers), Particles (fire and tune any effect),
// Cloth (the scarf, hair and tails live, and a cape prototype), Motion (pause, step, slow, and the blade's path and
// speed on any attack), Music (your own tracks and stems, mixed by the fight's heat, cuts on the bar).
// ` (backquote) hides the panel. The research behind each tab is in docs/archive/TOOLING.md §5.
// Everything here works on the running game from outside: it wraps, it never edits the game's files.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
while (typeof Game === 'undefined' || typeof R === 'undefined' || !R.renderer || typeof Menu === 'undefined') await sleep(50);
await sleep(100);

const Lab = window.Lab = {
  paused: false, step: 0, timeScale: 1, open: true, tabs: [], frameHooks: [], drawHooks: [],
  onFrame(fn) { this.frameHooks.push(fn); }, // fn(dtReal) after each game frame
  onDraw(fn) { this.drawHooks.push(fn); }, // fn(ctx, W, H) on the overlay canvas, every frame
};

// ── styles ────────────────────────────────────────────────────────────────────────────────────────────────────
const css = document.createElement('style');
css.textContent = `
#lab { position: fixed; top: 0; right: 0; width: 400px; height: 100vh; background: rgba(9,8,12,0.94); color: #e8e0d8; font: 12px/1.45 "Chivo Mono", Consolas, monospace;
  z-index: 9999; display: flex; flex-direction: column; border-left: 1px solid #2a2430; box-sizing: border-box; }
#lab.hid { display: none; }
#lab .tabs { display: flex; flex-wrap: wrap; gap: 2px; padding: 6px; border-bottom: 1px solid #2a2430; }
#lab .tabs button { flex: 1; background: #16131b; color: #b8aeb8; border: 1px solid #2a2430; padding: 5px 2px; font: inherit; cursor: pointer; }
#lab .tabs button.on { background: #ff8a3a; color: #0b0a0e; border-color: #ff8a3a; }
#lab .body { flex: 1; overflow-y: auto; padding: 8px 10px 40px; }
#lab h3 { margin: 12px 0 6px; font-size: 12px; color: #ffd27a; text-transform: uppercase; letter-spacing: .06em; }
#lab .row { display: flex; align-items: center; gap: 6px; margin: 3px 0; }
#lab .row label { width: 120px; color: #b8aeb8; flex-shrink: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#lab .row input[type=range] { flex: 1; min-width: 0; }
#lab .row .v { width: 52px; text-align: right; color: #ffd27a; }
#lab button.b { background: #1d1922; color: #e8e0d8; border: 1px solid #3a3240; padding: 4px 8px; font: inherit; cursor: pointer; margin: 2px 2px 2px 0; }
#lab button.b:hover { border-color: #ff8a3a; }
#lab button.b.hot { background: #ff8a3a; color: #0b0a0e; }
#lab select, #lab input[type=text], #lab input[type=number], #lab textarea { background: #16131b; color: #e8e0d8; border: 1px solid #3a3240; font: inherit; padding: 3px; min-width: 0; }
#lab textarea { width: 100%; box-sizing: border-box; height: 90px; }
#lab .note { color: #8a8090; margin: 4px 0; }
#lab .out { white-space: pre-wrap; color: #cfe; background: #0e0d12; padding: 6px; border: 1px solid #221e28; margin: 6px 0; }
#lab canvas.view { width: 100%; background: #050407; border: 1px solid #221e28; display: block; margin: 6px 0; }
#lab .list { max-height: 220px; overflow-y: auto; border: 1px solid #221e28; margin: 4px 0; }
#lab .list div { padding: 2px 6px; cursor: pointer; } #lab .list div:hover { background: #221e28; } #lab .list div.on { background: #3a2a20; color: #ffd27a; }
#lab-time { position: fixed; left: 10px; bottom: 10px; z-index: 9999; font: 12px Consolas, monospace; color: #ffd27a; background: rgba(9,8,12,0.8); padding: 4px 8px; pointer-events: none; }
#lab-ov { position: fixed; left: 0; top: 0; pointer-events: none; z-index: 50; }
`;
document.head.appendChild(css);

// ── the panel ─────────────────────────────────────────────────────────────────────────────────────────────────
const panel = document.createElement('div'); panel.id = 'lab';
panel.innerHTML = '<div class="tabs"></div><div class="body"></div>';
document.body.appendChild(panel);
// the game listens on window: keys typed and clicks made in the panel stay in the panel
for (const ev of ['keydown', 'keyup', 'mousedown', 'mouseup', 'wheel', 'contextmenu', 'pointerdown']) panel.addEventListener(ev, (e) => { if (!(ev === 'keydown' && e.code === 'Backquote')) e.stopPropagation(); });
const timeEl = document.createElement('div'); timeEl.id = 'lab-time'; document.body.appendChild(timeEl);
const ov = document.createElement('canvas'); ov.id = 'lab-ov'; document.body.appendChild(ov);
const octx = ov.getContext('2d');
addEventListener('keydown', (e) => {
  if (e.code === 'Backquote') { Lab.open = !Lab.open; panel.classList.toggle('hid', !Lab.open); }
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.code === 'KeyP' && e.shiftKey) Lab.setPaused(!Lab.paused); // Shift+P pause, Shift+. step: usable with the mouse captured
  if (e.code === 'Period' && e.shiftKey) { Lab.setPaused(true); Lab.step++; }
});

// ── UI helpers (shared by the tabs) ───────────────────────────────────────────────────────────────────────────
const h = (tag, attrs = {}, parent = null) => { const el = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'text') el.textContent = v; else if (k === 'html') el.innerHTML = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v); } if (parent) parent.appendChild(el); return el; };
const fmt = (v, step) => (step >= 1 ? String(Math.round(v)) : step >= 0.1 ? v.toFixed(1) : step >= 0.01 ? v.toFixed(2) : v.toFixed(3));
const ui = Lab.ui = {
  h,
  title: (p, t) => h('h3', { text: t }, p),
  note: (p, t) => h('div', { class: 'note', html: t }, p),
  out: (p, t = '') => h('div', { class: 'out', text: t }, p),
  row: (p, label) => { const r = h('div', { class: 'row' }, p); if (label !== undefined) h('label', { text: label, title: label }, r); return r; },
  button: (p, label, fn, cls = 'b') => h('button', { class: cls, text: label, onclick: fn }, p),
  slider(p, label, min, max, step, value, fn) {
    const r = ui.row(p, label), s = h('input', { type: 'range', min, max, step, value }, r), v = h('span', { class: 'v', text: fmt(+value, step) }, r);
    s.addEventListener('input', () => { v.textContent = fmt(+s.value, step); fn(+s.value); });
    return { el: s, set(x) { s.value = x; v.textContent = fmt(+x, step); }, get value() { return +s.value; } };
  },
  select(p, label, options, value, fn) {
    const r = ui.row(p, label), s = h('select', {}, r);
    for (const o of options) { const [val, text] = Array.isArray(o) ? o : [o, o]; h('option', { value: val, text }, s); }
    if (value !== undefined) s.value = value; s.addEventListener('change', () => fn(s.value)); return s;
  },
  check(p, label, value, fn) { const r = ui.row(p, label), c = h('input', { type: 'checkbox' }, r); c.checked = !!value; c.addEventListener('change', () => fn(c.checked)); return c; },
  canvas(p, w, hgt) { const c = h('canvas', { class: 'view', width: w, height: hgt }, p); return c; },
  list(p, items, fn) { // items: [[key, label]]; returns { el, select(key) }
    const L = h('div', { class: 'list' }, p); let cur = null;
    const sel = (k) => { cur = k; for (const d of L.children) d.classList.toggle('on', d.dataset.k === k); fn(k); };
    for (const [k, label] of items) { const d = h('div', { text: label }, L); d.dataset.k = k; d.addEventListener('click', () => sel(k)); }
    return { el: L, select: sel, get value() { return cur; } };
  },
  copy: (text) => { navigator.clipboard?.writeText(text).catch(() => {}); console.log(text); },
  store: { get(k, d) { try { const v = localStorage.getItem('lab_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('lab_' + k, JSON.stringify(v)); } catch (e) { /* fine */ } } },
};

// ── the clock: pause, step one frame, slow the view (the Lab only: the game itself never slows a parry, AGENTS rule 2) ──
const tick = Game.tick.bind(Game);
Lab.rawTick = tick; // the game's own tick, for tools that step it themselves (the Motion tab's measurement)
Game.tick = function (dt) {
  if (Lab.paused) { if (Lab.step > 0) { Lab.step--; tick(1 / 60); } else { Cam.update(1 / 60, Input.look(dt)); } return; } // paused: only the camera moves (the Lab's fixed cameras still switch)
  tick(dt * Lab.timeScale);
};
Lab.setPaused = (on) => { Lab.paused = on; Lab.step = 0; };
// the Lab keeps the game running when the mouse leaves it (losing the pointer lock or the window's focus would pause it)
Game.pause = function () {};
const draw = Game.draw.bind(Game);
Game.draw = function (dt) {
  draw(dt);
  for (const f of Lab.frameHooks) { try { f(dt); } catch (e) { console.error('lab frame', e); } }
  const W = innerWidth, H = innerHeight;
  if (ov.width !== W || ov.height !== H) { ov.width = W; ov.height = H; }
  octx.clearRect(0, 0, W, H);
  for (const f of Lab.drawHooks) { try { f(octx, W, H); } catch (e) { console.error('lab draw', e); } }
  timeEl.textContent = `${Lab.paused ? 'PAUSED (Shift+. steps)' : Lab.timeScale < 1 ? `VIEW ×${Lab.timeScale}` : ''}  ${Player.state} ${Player.stateT.toFixed(2)} s`;
};
// screen position of a world point, in CSS pixels (the overlay canvas's space)
Lab.toPx = (x, y, z) => { const p = R.toScreen(x, y, z); const k = innerWidth / R.w; return [p[0] * k, p[1] * k, p[2]]; };

// ── tabs ──────────────────────────────────────────────────────────────────────────────────────────────────────
const tabBar = panel.querySelector('.tabs'), body = panel.querySelector('.body');
const TABS = ['sound', 'fx', 'cloth', 'motion', 'music'];
const mods = {};
for (const t of TABS) { try { mods[t] = (await import(`/dev/lab/${t}.js?v=${Date.now()}`)).default; } catch (e) { console.error('lab tab', t, e); } }
const panes = {};
Lab.show = (id) => {
  for (const b of tabBar.children) b.classList.toggle('on', b.dataset.id === id);
  for (const [k, p] of Object.entries(panes)) p.style.display = k === id ? '' : 'none';
  ui.store.set('tab', id); mods[id]?.shown?.();
};
for (const t of TABS) {
  const m = mods[t]; if (!m) continue;
  const b = h('button', { text: m.title }, tabBar); b.dataset.id = t; b.addEventListener('click', () => Lab.show(t));
  const pane = h('div', {}, body); panes[t] = pane;
  try { m.mount(pane, Lab); } catch (e) { console.error('lab mount', t, e); ui.out(pane, 'This tab failed to load: ' + e.message); }
}

// the dojo, where every tab has something to work on
if (Game.state === 'title' || Game.mode !== 'playground') { Menu.closeAll?.(); Game.startPlayground(9); }
Lab.show(ui.store.get('tab', 'sound'));
console.log('Lab ready: ` hides the panel · Shift+P pause · Shift+. step one frame');
export default Lab;
