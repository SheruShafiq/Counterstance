// ─── Counterstance 3D · the moment: every fight recorded so it can be played again exactly (CS-232) ───
'use strict';
// The user, 2026-10-12: "All of these sound great go for it!" (the "that moment" button: press ` mid-fight, say what happened, and the
// fight so far is saved to be replayed exactly; FB-610). What's recorded is everything the simulation can't make up for itself:
//   - where a fight starts: the mode's entry (Game.startPlayground(3)...), its seed, and what the last fight left behind (the
//     primitives of Player, Cam, Combat, Abilities, Time, Game; the settings, tunes, Try options and bindings);
//   - every frame: the clock (Game.lastT and the frame's timestamp, so dtReal and the fixed steps fall the same), the devices as the
//     frame finds them (keys, mouse buttons and movement, the pad, the touch controls), and what arrived between frames (presses,
//     releases, and commands: a summon, a station, a setting, a pause, anything called from a menu or a key outside the frame);
//   - every second, a hash of the fight (the hero, Weight, every enemy, the simulation's dice), so a replay says where it drifted.
// A replay runs the same entry, then feeds the frames back in, devices and all; the commands it was given replay at their frame and
// any other call of them outside a frame is dropped (a menu's own timer would otherwise run it twice).
// Solo is exact; co-op is recorded but plays back without the partner (the network isn't in the record); touch's own helpers
// (tap to lock) aren't either, so a touch replay can drift: the hashes say where.
// The tools for making the game (the moment and its file, the mixer) are marked data-dev in index.html: util.js DevGate hides them off the
// dev host unless this device was unlocked with the password. The recorder runs everywhere: Watch the last 10 seconds is the players' too
// (the user, 2026-10-13, picking from the list of what the public site hides)
const Replay = {
  rec: null, prev: null, inFrame: false, depth: 0, playing: null, dispatching: false, on: true,
  EVERY: 60, // a hash every 60 frames (a test can ask for every frame)
  MAX: 216000, // 30 min at 120 Hz: past it the fight stops recording (the moment says so)
  // what a menu or a key can call between frames that changes the fight
  CMDS: ['Game.pause', 'Game.resume', 'Game.toStation', 'Game.retry', 'Player.setHero', 'Settings.set', 'Tune.set', 'Tune.reset', 'Variant.set',
    'PG.again', 'PG.ready', 'PG.encounter', 'PG.fire', 'PG.kaguraReady', 'PG.addWeight', 'PG.addParries', 'Dojo.call', 'Dojo.clear', 'Cutscene.play', 'Viewer.open', 'Viewer.close'],
  STARTS: ['Game.startStory', 'Game.start', 'Game.startPlayground', 'Campaign.start'],
  obj(n) { return { Game, Player, Settings, Tune, Variant, PG, Dojo, Campaign, Cutscene, Viewer }[n]; },

  init() {
    const R = this;
    for (const name of this.STARTS) { const [o, f] = name.split('.'), obj = this.obj(o), orig = obj[f]; obj[f] = function (...a) {
      if (R.playing && !R.dispatching && !R.inFrame && !R.depth) return; // a menu's start mid-replay (the replay's own goes through begin())
      const rec = !R.depth && !R.playing && R.start(name, a), s0 = Game.seed; if (rec) Game.seed = R.rec.seed; // the fight's dice, written down
      R.depth++; try { return orig.apply(this, a); } finally { R.depth--; if (rec) Game.seed = s0; }
    }; }
    for (const name of this.CMDS) { const [o, f] = name.split('.'), obj = this.obj(o); if (!obj || typeof obj[f] !== 'function') continue; const orig = obj[f]; obj[f] = function (...a) {
      if (R.playing && !R.dispatching && !R.inFrame && !R.depth) return; // recorded: the replay runs it at its own frame
      if (R.rec && !R.playing && !R.inFrame && !R.depth) { let args = null; try { args = JSON.parse(JSON.stringify(a)); } catch (e) { /* not data: replayed without */ } R.push(['c', name, args]); }
      R.depth++; try { return orig.apply(this, a); } finally { R.depth--; }
    }; }
    const press = Input.press.bind(Input), release = Input.release.bind(Input);
    Input.press = (a) => { if (!this.inFrame && !this.dispatching) { if (this.playing) return; if (this.rec) this.push(['p', a]); } press(a); };
    Input.release = (a) => { if (!this.inFrame && !this.dispatching) { if (this.playing) return; if (this.rec) this.push(['r', a]); } release(a); };
    const frame = this.frame0 = Game.frame;
    Game.frame = function (now) {
      if (R.playing) { requestAnimationFrame((t) => Game.frame(t)); R.live(now); return; }
      if (R.rec && !R.rec.full) R.capture(now);
      R.inFrame = true; try { frame.call(Game, now); } finally { R.inFrame = false; }
      if (R.rec && !R.rec.full) R.after();
    };
    const toTitle = Game.toTitle; Game.toTitle = function (...a) { if (!R.playing) { R.prev = R.rec || R.prev; R.rec = null; } return toTitle.apply(this, a); };
    addEventListener('keydown', (e) => { if (DEV_HOST && (e.code === 'Backquote' || e.key === '`') && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) { e.preventDefault(); this.mark(); } });
  },

  // ── recording ──
  start(entry, args) {
    if (!this.on) return false;
    let a = null; try { a = JSON.parse(JSON.stringify(args)); } catch (e) { /* replayed without */ }
    this.prev = this.rec && this.rec.f.length > 60 ? this.rec : this.prev;
    this.rec = { entry, args: a, seed: this.seedFor(), pre: this.snapshot(), f: [], h: [], ev: null, last: {}, at: new Date().toISOString(), coop: Time.coop };
    return true;
  },
  seedFor() { return Game.seed != null ? Game.seed : (Math.random() * 4294967296) >>> 0; }, // (the harness fixes Game.seed: kept, so its fights don't change)
  push(e) { (this.rec.ev || (this.rec.ev = [])).push(e); },
  // what the last fight left behind, as data (getters are worked out, not kept)
  snapshot() {
    const o = { hero: Player.hero, settings: { ...Settings.v }, tune: { ...(Tune.v || {}) }, variant: { ...(Variant.v || {}) }, binds: JSON.parse(JSON.stringify(Input.binds)) };
    for (const [n, obj] of [['Player', Player], ['Cam', Cam], ['Combat', Combat], ['Abilities', Abilities], ['Time', Time], ['Game', Game]]) {
      const s = o[n] = {}; for (const k of Object.keys(obj)) { const d = Object.getOwnPropertyDescriptor(obj, k); if (!d || !('value' in d) || !d.writable) continue; const v = d.value; if (typeof v === 'string' || typeof v === 'boolean' || v === null || (typeof v === 'number' && isFinite(v))) s[k] = v; else if (v && v.isVector3) s[k] = { v3: [v.x, v.y, v.z] }; }
      s.__keys = Object.keys(obj);
    }
    delete o.Game.seed; return o;
  },
  restore(pre) {
    if (!Settings.v) Settings.load(); if (!Tune.v) Tune.load(); Object.assign(Settings.v, pre.settings); Object.assign(Tune.v, pre.tune); Object.assign(Variant.v, pre.variant);
    Input.binds = JSON.parse(JSON.stringify(pre.binds));
    if (Player.hero !== pre.hero) Player.setHero(pre.hero, true);
    for (const [n, obj] of [['Player', Player], ['Cam', Cam], ['Combat', Combat], ['Abilities', Abilities], ['Time', Time], ['Game', Game]]) {
      const s = pre[n]; if (!s) continue;
      // a field the game makes on first use (Game.acc, the fixed steps' leftover time) didn't exist when the fight began: it mustn't now either
      if (s.__keys) { const had = new Set(s.__keys); for (const k of Object.keys(obj)) { const d = Object.getOwnPropertyDescriptor(obj, k); if (!had.has(k) && d && 'value' in d && d.configurable && (d.value === null || typeof d.value !== 'object' && typeof d.value !== 'function')) delete obj[k]; } }
      for (const k in s) { if (k === '__keys') continue; const v = s[k]; if (v && v.v3) { if (obj[k] && obj[k].isVector3) obj[k].set(...v.v3); } else obj[k] = v; }
    }
  },
  pad() { const ps = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of ps) if (p && p.connected) return p; return null; },
  devices() {
    const I = Input, p = this.pad();
    return { k: [...I.keys].sort().join(','), mb: I.mouse.b.map(Number).join(''), dx: I.mouse.dx, dy: I.mouse.dy,
      pa: p ? [...p.axes].join(',') : '', pb: p ? p.buttons.map((b) => (b.pressed ? 1 : 0)).join('') : '', pid: p ? p.id : '',
      th: [...I.touchHeld].sort().join(','), ts: I.touchStick.join(','), tl: I.touchLook.join(','), u: I.ui ? 1 : 0 }; // (u: a menu has the keys and the pad)
  },
  capture(now) {
    const r = this.rec, d = this.devices(), dd = {}; let any = false;
    for (const k in d) if (d[k] !== r.last[k]) { dd[k] = d[k]; r.last[k] = d[k]; any = true; }
    const row = [now, Game.lastT ?? null]; if (r.ev || any) row.push(r.ev || 0); if (any) row.push(dd);
    r.f.push(row); r.ev = null;
  },
  after() { const r = this.rec; if (r.f.length % this.EVERY === 0) r.h.push([r.f.length, this.hash()]); if (r.f.length >= this.MAX) r.full = true; },
  hash() {
    let h = 0x811c9dc5; const mix = (v) => { const s = String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } };
    const P = Player; mix(P.x); mix(P.y); mix(P.z); mix(P.yaw); mix(P.state); mix(P.hp); mix(Combat.debt); mix(Sim.s); mix(Game.state);
    for (const e of Enemies.list) if (e.alive) { mix(e.hp); mix(e.x); mix(e.z); mix(e.state); }
    return h.toString(36);
  },

  // ── the moment: ` (or Pause → Save this moment) marks it; a line about what happened goes with it (CS-232 items 1 and 4) ──
  mark() {
    if (this.playing || !this.rec) { HUD.notes.push({ text: this.playing ? 'A REPLAY IS PLAYING' : 'NOTHING TO SAVE YET: START A FIGHT', t: 0, color: '#e8e0d8' }); return; }
    const m = { mark: this.rec.f.length, rec: this.rec, prev: this.prev, hero: Player.hero, mode: Game.mode, state: Game.state };
    this.ask(m);
  },
  ask(m) {
    let box = document.getElementById('moment');
    if (!box) {
      box = document.createElement('div'); box.id = 'moment';
      box.innerHTML = '<div class="mo-h">MOMENT MARKED</div><div class="mo-s">What happened? (Enter saves, Esc saves without a note)</div><textarea id="mo-t" rows="3" maxlength="2000" spellcheck="true"></textarea><div class="mo-b"><button type="button" id="mo-ok">Save</button><button type="button" id="mo-x">Cancel</button></div>';
      const st = document.createElement('style'); st.textContent = '#moment{position:fixed;left:50%;bottom:9vh;transform:translateX(-50%);z-index:9999;width:min(560px,calc(100vw - 32px));background:#050505;border:1px solid #3a3a3a;padding:14px 16px;font:13px "JetBrains Mono",monospace;color:#e8e0d8}#moment .mo-h{letter-spacing:.2em;color:#fff;font-weight:600}#moment .mo-s{opacity:.6;margin:4px 0 10px}#moment textarea{width:100%;box-sizing:border-box;background:#000;color:#fff;border:1px solid #2a2a2a;font:inherit;padding:8px;resize:vertical}#moment .mo-b{display:flex;gap:8px;margin-top:10px}#moment button{background:#111;color:#e8e0d8;border:1px solid #333;font:inherit;padding:6px 14px;cursor:pointer}#moment button:first-child{color:#000;background:#e8e0d8}';
      document.head.appendChild(st); document.body.appendChild(box);
      for (const t of ['keydown', 'keyup']) box.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'keydown' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.finish(true); } if (t === 'keydown' && e.key === 'Escape') { e.preventDefault(); this.finish(true, true); } });
      box.querySelector('#mo-ok').onclick = () => this.finish(true); box.querySelector('#mo-x').onclick = () => this.finish(false);
    }
    this.pending = m; box.hidden = false; Input.unlock(); const t = box.querySelector('#mo-t'); t.value = ''; setTimeout(() => t.focus(), 0);
  },
  finish(save, noNote) {
    const box = document.getElementById('moment'), m = this.pending; this.pending = null; if (box) box.hidden = true; if (!m || !save) return;
    m.note = noNote ? '' : box.querySelector('#mo-t').value.trim(); this.save(m);
  },
  pack(m) {
    const segs = []; if (m.prev && m.mark < 900) segs.push(m.prev); segs.push(m.rec); // a fight only seconds old takes the one before with it
    const strip = (s) => ({ entry: s.entry, args: s.args, seed: s.seed, pre: s.pre, f: s.f.slice(0, s === m.rec ? m.mark : s.f.length), h: s.h.filter((x) => s !== m.rec || x[0] <= m.mark), at: s.at, coop: s.coop, full: !!s.full });
    return { kind: 'counterstance-moment', v: 1, saved: new Date().toISOString(), news: (typeof NEWS !== 'undefined' && NEWS.id) || null, build: (typeof NEWS !== 'undefined' && NEWS.build) || null, url: location.href, ua: navigator.userAgent,
      stutter: typeof Stutter !== 'undefined' ? Stutter.log.slice(-200) : null, desync: typeof Desync !== 'undefined' && Desync.log.length ? Desync.log.slice() : null, coop: typeof Net !== 'undefined' && Net.connected ? Net.role : null, screen: [innerWidth, innerHeight, devicePixelRatio], touch: !!(typeof Touch !== 'undefined' && Touch.on), note: m.note, hero: m.hero, mode: m.mode, state: m.state, mark: m.mark, segs: segs.map(strip) };
  },
  async save(m) {
    const data = this.pack(m), json = JSON.stringify(data), d = new Date(), z = (n) => String(n).padStart(2, '0'), stamp = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`, name = `cs-moment-${stamp}-${data.hero}`;
    const say = (text) => HUD.notes.push({ text, t: 0, color: '#e8e0d8' });
    try {
      if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) { const r = await fetch('/moment?name=' + name, { method: 'POST', body: json }); if (r.ok) { this.toast(`Saved: dev/moments/${name}.json`, 'Watch it from Pause → Watch a moment file (it lists them all), or ask Claude to look at it.'); return; } }
    } catch (e) { /* not the dev server: a file instead */ }
    let blob = new Blob([json], { type: 'application/json' }), file = name + '.json';
    if (typeof CompressionStream !== 'undefined') { try { blob = await new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).blob(); file += '.gz'; } catch (e) { /* plain */ } }
    const f = new File([blob], file, { type: blob.type || 'application/gzip' });
    if (Touch.on && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Counterstance moment' }); this.toast('Moment shared', file); return; } catch (e) { /* cancelled: download instead */ } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    this.toast(`Saved: ${file}`, 'In your downloads. Open it here with Pause → Watch a moment file, or send it to Claude.');
  },

  // a saved moment says so, plainly, for a few seconds (2026-10-13, the user: "I tried to save the moment, nothing happened, it just took a note
  // and that's it": a HUD note in the corner was all there was)
  toast(head, sub) {
    let t = document.getElementById('mo-toast'); if (!t) { t = document.createElement('div'); t.id = 'mo-toast'; t.style.cssText = 'position:fixed;left:50%;bottom:9vh;transform:translateX(-50%);z-index:9999;width:min(560px,calc(100vw - 32px));background:#050505;border:1px solid #3a3a3a;padding:12px 16px;font:13px "JetBrains Mono",monospace;color:#e8e0d8;pointer-events:none;transition:opacity .4s'; document.body.appendChild(t); }
    t.innerHTML = `<div style="color:#fff;font-weight:600;letter-spacing:.06em">${head.replace(/</g, '&lt;')}</div><div style="opacity:.6;margin-top:4px">${sub.replace(/</g, '&lt;')}</div>`; t.style.opacity = '1'; clearTimeout(this.toastT); this.toastT = setTimeout(() => { t.style.opacity = '0'; }, 5000);
  },
  // ── playing back: begin(moment) starts the fight as it started; step() plays the next frame. The harness steps it as fast as it
  // can (dev/tools/moment.mjs); live(), from the game's own frames, plays it in time (the replay theatre) ──
  begin(m, segIdx) {
    const s = m.segs[segIdx ?? m.segs.length - 1]; this.playing = { m, s, i: 0, drift: null, checked: 0 };
    this.restore(s.pre); const vo = this.variantOverride; if (vo) { Variant.v[vo.id] = vo.k; const d = Variant.defs[vo.id]; if (d && d.onSet) d.onSet(vo.k); } // (the theatre's blind "next version, again")
    const [o, f] = s.entry.split('.'), s0 = Game.seed; Game.seed = s.seed;
    this.dispatching = true; this.hush(true); try { this.obj(o)[f](...(s.args || [])); } finally { this.dispatching = false; this.hush(false); Game.seed = s0; }
    this.cur = {};
    return this.playing;
  },
  fake: null,
  step(noDraw) {
    const p = this.playing, row = p && p.s.f[p.i]; if (!row) return false;
    const [now, lastT, ev, dd] = row;
    this.hush(true);
    if (ev) { this.dispatching = true; try { for (const e of ev) { if (e[0] === 'p') Input.press(e[1]); else if (e[0] === 'r') Input.release(e[1]); else { const vo = this.variantOverride; if (vo && e[1] === 'Variant.set' && e[2] && e[2][0] === vo.id) continue; const [o, f] = e[1].split('.'), obj = this.obj(o); if (obj && obj[f]) obj[f](...(e[2] || [])); } } } finally { this.dispatching = false; } }
    if (dd) Object.assign(this.cur, dd);
    const c = this.cur, I = Input;
    if (dd) {
      if ('k' in dd) I.keys = new Set(c.k ? c.k.split(',') : []);
      if ('mb' in dd) I.mouse.b = c.mb.split('').map((x) => x === '1');
      if ('th' in dd) I.touchHeld = new Set(c.th ? c.th.split(',') : []);
      if ('ts' in dd) I.touchStick = c.ts.split(',').map(Number);
      if ('pa' in dd || 'pb' in dd) this.fake = c.pb ? { connected: true, id: c.pid || '', axes: (c.pa ? c.pa.split(',') : []).map(Number), buttons: c.pb.split('').map((x) => ({ pressed: x === '1', value: +x })) } : null;
    }
    if ('u' in (dd || {})) I.ui = c.u ? () => true : null;
    I.mouse.dx = c.dx || 0; I.mouse.dy = c.dy || 0; const tl = (c.tl || '0,0').split(','); I.touchLook[0] = +tl[0]; I.touchLook[1] = +tl[1];
    const gp = navigator.getGamepads, raf = window.requestAnimationFrame; navigator.getGamepads = () => (this.fake ? [this.fake] : []); window.requestAnimationFrame = () => 0;
    Game.lastT = lastT ?? undefined; Game.noDraw = !!noDraw; this.inFrame = true;
    try { this.frame0.call(Game, now); } finally { this.inFrame = false; Game.noDraw = false; navigator.getGamepads = gp; window.requestAnimationFrame = raf; this.hush(false); }
    p.i++;
    const want = p.s.h.find((x) => x[0] === p.i); if (want) { p.checked++; const got = this.hash(); if (got !== want[1] && !p.drift) p.drift = { frame: p.i, sec: +(p.i / 60).toFixed(1), want: want[1], got }; }
    return true;
  },
  // what a replayed pause or start would show or grab (the pause menu, the pointer, the loading veil) stays quiet while it plays
  hush(on) {
    const H = this.hushed || (this.hushed = { n: 0, saved: [] });
    if (on) { if (H.n++) return; for (const [o, f] of [[Menu, 'open'], [Menu, 'close'], [Input, 'lock'], [Input, 'unlock'], [PG, 'open']]) { H.saved.push([o, f, o[f]]); o[f] = () => {}; } }
    else if (H.n && !--H.n) { for (const [o, f, fn] of H.saved.reverse()) o[f] = fn; H.saved = []; }
  },
  stop() { this.playing = null; this.fake = null; Input.ui = null; Input.keys.clear(); Input.mouse.b = [false, false, false]; Input.touchHeld.clear(); Input.clear(); },
  live(now) { if (typeof Theatre !== 'undefined') Theatre.tick(now); }, // (the theatre plays it in time: theatre.js)
};
