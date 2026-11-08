// Dev-only: the first hour played end to end, New Game to as far as Day 2 is built, without a checkpoint jump between beats, and a
// monitor on every frame for the seams no single beat's gate sees (HQ's first review, 2026-10-29): black frames, cards, clock jumps,
// prompts (when they show and when they clear), dead time, saves, the music and the ambience at each place, a fight against its tutorial.
// The beats are driven the way dev/scenarios/{prologue,club-beats,story-end,day2-beats}.js drive them, but chained: one beat's end is the
// next one's start. Every wait is an awaited step, so the co-op runner (dev/playthrough-coop.mjs) can step the guest between them.
//   solo: node dev/tools/run.mjs dev/scenarios/playthrough.js --size 1280x720 [--arg hero=vee|clyde]
//   co-op: node dev/playthrough-coop.mjs [--hero vee]
// The report is the returned object (window.__pt): the timeline of events (game seconds since New Game), the waits, the fights, the saves.
'use strict';

const PT = window.__pt = { t: 0, ev: [], waits: [], fights: [], saves: [], shots: [], places: [], doing: '', stalls: [] };
const ev = (k, v, extra) => { PT.ev.push({ t: +PT.t.toFixed(2), clock: Game.mode === 'campaign' ? Campaign.clockText() : '', k, v, ...extra }); if (window.__ptTrace) console.log('PT', PT.t.toFixed(1), k, String(v).slice(0, 120)); }; // (window.__ptTrace: every event live on the console, for a run that never returns)

// ── what is on screen, every frame; a change is an event ──
const txt = (sel) => { const e = document.querySelector(sel); return e && !e.hidden && e.offsetParent !== null ? (e.textContent || '').trim().slice(0, 140) : ''; };
const FIELDS = {
  state: () => `${Game.mode}/${Game.state}`,
  place: () => (Game.mode === 'campaign' ? `${Campaign.place}:${Campaign.stage}` : ''),
  memory: () => (typeof Prologue !== 'undefined' && Prologue.live ? (Prologue.M ? Prologue.M.def.id : 'between') : ''),
  scene: () => [typeof Chapter4 !== 'undefined' && Chapter4.scene && 'works:' + Chapter4.scene.f.ph, typeof OldStrip !== 'undefined' && OldStrip.scene && 'strip:' + OldStrip.scene.f.ph, typeof Club !== 'undefined' && Club.scene && Club.scene.phase, typeof Club !== 'undefined' && Club.scene && Club.scene.sp && Club.scene.sp.ph, typeof Story !== 'undefined' && Story.scene && Story.scene.f && Story.scene.f.phase, typeof Day2 !== 'undefined' && Day2.scene && Day2.scene.f && Day2.scene.f.ph].filter(Boolean).join(' '),
  line: () => (Dialogue.cur ? `${Dialogue.cur.lines[Dialogue.cur.i].who || ''}: ${Dialogue.cur.lines[Dialogue.cur.i].text}`.slice(0, 140) : ''),
  aside: () => Dialogue.asides.map((a) => (a.who ? a.who + ': ' : '') + a.text).join(' | ').slice(0, 180),
  offer: () => (Dialogue.offerOn ? Dialogue.offerOn.label : ''),
  act: () => (Dialogue.act ? Dialogue.act.rows.join(' / ').slice(0, 120) : ''),
  prompt: () => (Prompt.cur ? String(Prompt.cur.text || Prompt.cur.label || Prompt.cur.id || JSON.stringify(Prompt.cur)).slice(0, 100) : ''),
  action: () => (Game.mode === 'campaign' && Game.state === 'play' ? Campaign.action() : ''),
  objective: () => txt('#campaign-hud .cp-objective'),
  cpline: () => txt('#campaign-hud .cp-line'),
  banner: () => (Game.banner && Game.banner.t < 4 ? `${Game.banner.over || ''} · ${Game.banner.text || ''}` : ''),
  pro: () => [txt('.pu-prompt'), txt('.pu-wait'), txt('.pu-skip')].filter(Boolean).join(' | '),
  music: () => [Music.playing || '', FightMusic.playing ? 'fight:' + FightMusic.phase : '', Sound.Ambience ? 'amb:' + Sound.Ambience.cur : ''].filter(Boolean).join(' '),
  enemies: () => String(Enemies.list.filter((e) => e.alive).length),
  under: () => (Game.mode === 'campaign' && Player.y < -3 ? `below the street: y ${Math.round(Player.y)} at (${Math.round(Player.x)}, ${Math.round(Player.z)}), ground here ${World.groundAt(Player.x, Player.z, Player.y + 0.1).toFixed(1)}` : ''), // (every place's floor is at 0: a body well under it fell through)
  hud: () => { const h = document.getElementById('hud'); return h && h.style.visibility === 'hidden' ? 'hidden' : ''; },
};
const last = {};
// how dark the frame is: the GL canvas and the HUD canvas
const lc = document.createElement('canvas'); lc.width = 32; lc.height = 18; const lg = lc.getContext('2d', { willReadFrequently: true });
const lum = () => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'); lg.fillStyle = '#000'; lg.fillRect(0, 0, 32, 18); lg.drawImage(gl, 0, 0, 32, 18); if (hud && hud.style.visibility !== 'hidden') lg.drawImage(hud, 0, 0, 32, 18); const d = lg.getImageData(0, 0, 32, 18).data; let s = 0, mx = 0; for (let i = 0; i < d.length; i += 4) { const v = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += v; if (v > mx) mx = v; } return [s / (d.length / 4), mx]; };
let blackFrom = null, frames = 0, lastClock = null, still = 0;
PT.monitor = (dt) => {
  PT.t += dt; frames++;
  if (PT.every && PT.t >= nextEvery && R.render !== window.__noRender) { nextEvery = PT.t + PT.every; const n = 't' + String(Math.round(PT.t)).padStart(4, '0'); __shot(`${PT.tag}_${n}`); PT.shots.push({ n, t: +PT.t.toFixed(1) }); }
  for (const k in FIELDS) { let v = ''; try { v = FIELDS[k](); } catch (e) { v = 'ERR ' + e.message; } if (v !== last[k]) { if (k !== 'enemies' || v === '0' || last[k] === '0' || last[k] === undefined) ev(k, v); last[k] = v; } }
  if (Game.mode === 'campaign') { const c = Campaign.clock; for (const [k, at] of [['18:18', 152280], ['21:45', 164700]]) if (c >= at && !(PT.at = PT.at || {})[k]) PT.at[k] = +PT.t.toFixed(1); if (lastClock != null && Math.abs(c - lastClock) > 30) ev('clockJump', `${Campaign.clockText(lastClock)} → ${Campaign.clockText(c)}`, { by: Math.round(c - lastClock) }); lastClock = c; }
  if (frames % 6 === 0 && R.render !== window.__noRender) {
    // (the canvases only: a DOM veil's CSS transition runs on the wall clock, not the stepped game's, so it is timed by its calls below)
    const [m, mx] = lum(), black = mx < 8 && m < 2;
    if (black && blackFrom == null) blackFrom = { t: PT.t, why: 'frame' };
    if (!black && blackFrom != null) { const d = PT.t - blackFrom.t; if (d >= 0.3) ev('black', `${d.toFixed(2)} s (${blackFrom.why})`, { dur: +d.toFixed(2) }); blackFrom = null; }
  }
};
// (the first-hour QA lane, 2026-11-07) each frame's work in ms (the game's own update and draw, on the wall clock; in the stepped harness a cost,
// not a frame rate the user sees), per place: p50, p95, worst and the frames over 16.7 ms, for the seams and the club's height
// (HQ, 2026-11-07: "Pin it to its beat and the first-use cause (shader compile, texture upload, a build)") a frame over 100 ms is kept with
// its play time, place, the last story events, the time inside three's renderer.render, and the programs, textures and geometries it added
let drawMs = 0, inf0 = null;
{ const rr = R.renderer, r0 = rr.render.bind(rr); rr.render = function (a, b) { const d0 = performance.now(); try { return r0(a, b); } finally { drawMs += performance.now() - d0; } }; }
const infNow = () => { const i = R.renderer.info; return { prog: (i.programs || []).length, tex: i.memory.textures, geo: i.memory.geometries }; };
const work = (ms) => { const k = Game.mode === 'campaign' ? Campaign.place : Game.mode; ((PT.work = PT.work || {})[k] = PT.work[k] || []).push(+ms.toFixed(2)); const n = infNow();
  if (ms > 100 && inf0) (PT.spikes = PT.spikes || []).push({ t: +PT.t.toFixed(2), place: k, ms: +ms.toFixed(1), drawMs: +drawMs.toFixed(1), prog: n.prog - inf0.prog, tex: n.tex - inf0.tex, geo: n.geo - inf0.geo, programs: n.prog, ev: (PT.ev || []).slice(-3).map((e) => e.k + ':' + String(e.v).slice(0, 60)) });
  inf0 = n; drawMs = 0; };
export const workSum = () => Object.fromEntries(Object.entries(PT.work || {}).map(([k, a]) => { const b = [...a].sort((x, y) => x - y), q = (f) => b[Math.min(b.length - 1, Math.floor(b.length * f))]; return [k, { frames: b.length, p50: q(0.5), p95: q(0.95), worst: b[b.length - 1], over16: b.filter((x) => x > 16.7).length }]; }));
// (--arg every=N: a frame every N seconds of play, named by the time, for the route's contact sheet beside the references)
let nextEvery = 0;
// the wave's rings this machine plays (each machine its own since 61d40e43: 11, not 22)
{ const s0 = Sound.say; Sound.say = function (n, o) { if (n === 'wave_scream' && !(o && o.bed)) PT.rings = (PT.rings || 0) + 1; return s0.apply(this, arguments); }; }
// every save the game makes, with what it holds (restored afterwards by the runner)
{ const s0 = Campaign.save; Campaign.save = function () { const r = s0.call(this); if (!this.explore) { const d = this.data(); const key = JSON.stringify([d.place, d.stage, Math.round(d.clock / 60)]); if (!PT.saves.some((q) => q.key === key)) { PT.saves.push({ key, t: +PT.t.toFixed(1), data: d }); ev('save', `${d.place}:${d.stage} ${Campaign.clockText(d.clock)}`); } } return r; }; }
// the story's own veil (prologue.js ProUI: the fade to black or paper, 0.9 s on the wall clock) and the long blackouts, by their calls
if (typeof ProUI !== 'undefined') { const fd = ProUI.fade.bind(ProUI), sh = ProUI.show ? ProUI.show.bind(ProUI) : null; let at = null; ProUI.fade = function (k) { const on = +k >= 0.99, ui = (() => { const e = document.getElementById('pro-ui'); return e && getComputedStyle(e).display !== 'none'; })(); if (on && at == null) at = PT.t; if (!on && at != null) { ev('veil', `${(PT.t - at).toFixed(2)} s held (+0.9 s of fade each way)`, { dur: +(PT.t - at).toFixed(2), shown: ui }); at = null; } return fd(k); }; if (sh) ProUI.show = function (v) { if (!v && at != null) { ev('veil', `${(PT.t - at).toFixed(2)} s held, closed by hiding the layer`, { dur: +(PT.t - at).toFixed(2) }); at = null; } return sh(v); }; }
{ const b0 = FX.blackout.bind(FX); FX.blackout = function (d, ...a) { if (d >= 1) ev('blackout', `${d} s`); return b0(d, ...a); }; }
{ const f0 = Game.frame.bind(Game); let lt = null; Game.frame = function (t) { if (!inf0) inf0 = infNow(); drawMs = 0; const w0 = performance.now(), r = f0(t); work(performance.now() - w0); const dt = lt == null ? 1 / 60 : Math.min(0.1, (t - lt) / 1000); lt = t; try { PT.monitor(dt); } catch (e) { PT.monitorErr = String(e.stack || e).slice(0, 300); } return r; }; }

// ── the driver's verbs; S(sec) steps the game (solo: __run; co-op: hands the step to the runner, which steps both machines) ──
export function driver(S, opts = {}) {
  const hero = opts.hero || 'vee', shotTag = opts.tag || 'pt_' + hero;
  const U = async (fn, max = 20, label = '') => { const t0 = PT.t; let ok = false; for (let g = 0; g < max * 10; g++) { try { ok = !!fn(); } catch (e) { ok = false; } if (ok) break; await S(0.1); } const w = +(PT.t - t0).toFixed(1); if (label) PT.waits.push({ label, t: +t0.toFixed(1), waited: w, ok, control: Game.state === 'play', clock: Game.mode === 'campaign' ? Campaign.clockText() : '' }); if (!ok && label) { const at = (h) => h && [+h.x.toFixed(1), +h.y.toFixed(1), +h.z.toFixed(1), h.state, h.hero], snap = { me: at(Player), partner: Net.connected && Partner.here ? at(Partner) : null, offer: Dialogue.offerOn ? Dialogue.offerOn.label : '', action: Game.mode === 'campaign' ? Campaign.action() : '', state: Game.state }; PT.stalls.push({ label, t: +PT.t.toFixed(1), ...snap }); ev('stall', label, snap); } return ok; }; // (a stall keeps where both stood, for the cause: the co-op first hour's roof, 2026-11-02)
  // (the first-hour QA lane, 2026-11-07: co-op runs skip drawing for speed, so their shots were the HUD alone; one real frame first)
  const shot = async (n) => { if (opts.shots === false) return; if (window.__realRender && R.render === window.__noRender) window.__realRender(); await __shot(`${shotTag}_${n}`); PT.shots.push({ n, t: +PT.t.toFixed(1) }); };
  const holdF = async (s = 0.5) => { hold('KeyF', true); await S(s); hold('KeyF', false); await S(0.1); };
  const talk = async (label, max = 30) => { let n = 0; const t0 = PT.t; for (let g = 0; g < 30 && !Dialogue.cur; g++) await S(0.1); while (Dialogue.cur && n < max) { await holdF(0.5); await S(0.9); n++; } PT.waits.push({ label: 'talk ' + label, t: +t0.toFixed(1), waited: +(PT.t - t0).toFixed(1), ok: !Dialogue.cur, lines: n, control: true }); };
  const steer = (x, z) => { const f = new V3().subVectors(Cam.look, Cam.pos); f.y = 0; f.normalize(); const r = new V3(-f.z, 0, f.x), dx = x - Player.x, dz = z - Player.z, d = Math.hypot(dx, dz) || 1; Input.touchStick = [(dx * r.x + dz * r.z) / d, (dx * f.x + dz * f.z) / d]; return d; };
  // (a straight line, with a sidestep and a hop when it stops making ground: the script's own pathing, not the game's; a teleport after max)
  // what fills the frame (QA 2026-11-05, a grey figure at Chapter 7's turn): rays from the camera through the centre and the lower middle;
  // each first hit named by its owners up to the scene (name, class, the figure it belongs to), with the camera's own state
  const seen = (label) => { const cam = R.camera, ray = new THREE.Raycaster(), out = []; for (const [u, v] of [[0, 0], [0, -0.5], [0.3, -0.3]]) { ray.setFromCamera(new THREE.Vector2(u, v), cam); const h = ray.intersectObjects(R.scene.children, true).find((q) => q.object.visible !== false); if (!h) { out.push(`(${u},${v}) nothing`); continue; } const names = []; for (let o = h.object; o && o !== R.scene && names.length < 6; o = o.parent) names.push(`${o.name || '-'}:${o.constructor.name}${o.userData && Object.keys(o.userData).length ? '{' + Object.keys(o.userData).slice(0, 3).join(',') + '}' : ''}`); out.push(`(${u},${v}) ${h.distance.toFixed(2)} m ${names.join(' < ')}`); }
    const figs = Enemies.list.filter((e) => e.alive && e.fig && Math.hypot(e.x - cam.position.x, e.z - cam.position.z) < 4).map((e) => `${e.type || e.kind || '?'} ${e.fig.constructor.name} body ${!!e.fig.body} ${Math.hypot(e.x - cam.position.x, e.z - cam.position.z).toFixed(1)} m`); let vs = ''; try { vs = localStorage.getItem('cs3_variants') || ''; } catch (e) { vs = '(blocked)'; }
    ev('seen', `${label}: cast ${typeof Variant !== 'undefined' ? Variant.get('cast') : '?'} (stored ${vs.slice(0, 160)}); near the camera: ${figs.join(', ') || 'none'}; cam (${cam.position.x.toFixed(1)}, ${cam.position.y.toFixed(1)}, ${cam.position.z.toFixed(1)}) cine ${Cam.cine ? (Cam.cine.cut || 'on') : 'off'}; game ${Game.state}; me ${Player.hero} (${Player.x.toFixed(1)}, ${Player.z.toFixed(1)}) visible ${Player.visible}; ${out.join(' | ')}`); };
  const walkTo = async (x, z, label, max = 40, near = 1.2, stop = null) => { const t0 = PT.t, s0 = Game.mode === 'campaign' ? Campaign.serial : -1; let ok = false, best = 1e9, since = 0, side = 1; for (let g = 0; g < max * 10; g++) { if ((Game.mode === 'campaign' && Campaign.serial !== s0) || (stop && stop())) { ok = true; break; } const d = steer(x, z); if (d < near) { ok = true; break; } if (d < best - 0.3) { best = d; since = 0; } else if (++since > 15) { since = 0; side = -side; const ts = Input.touchStick; Input.touchStick = [side, 0.2]; tap('Space'); await S(0.8); Input.touchStick = ts; } await S(0.1); } Input.touchStick = [0, 0]; const w = +(PT.t - t0).toFixed(1); PT.waits.push({ label: 'walk ' + label, t: +t0.toFixed(1), waited: w, ok, walk: true, control: true }); if (!ok) { const nE = Enemies.list.filter((e) => e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 4).map((e) => `${e.type || e.kind || '?'} ${Math.hypot(e.x - Player.x, e.z - Player.z).toFixed(1)}m`).join(', '), q = typeof Partner !== 'undefined' && Net.connected ? `; the partner (${Partner.x.toFixed(1)}, ${Partner.z.toFixed(1)}) here ${!!Partner.here}` : ''; ev('stuck', `walking to ${label} (${x}, ${z}) from (${Player.x.toFixed(1)}, ${Player.y.toFixed(2)}, ${Player.z.toFixed(1)}) ${Player.state}, best ${best.toFixed(1)} m; ground here ${World.groundAt(Player.x, Player.z).toFixed(2)}, 1 m on ${World.groundAt(Player.x + (x - Player.x) / Math.max(0.01, Math.hypot(x - Player.x, z - Player.z)), Player.z + (z - Player.z) / Math.max(0.01, Math.hypot(x - Player.x, z - Player.z))).toFixed(2)}; enemies within 4 m: ${nE || 'none'}${q}; game ${Game.state}`); await shot('stuck_' + String(label).replace(/[^a-z0-9]+/gi, '_').slice(0, 24)); Player.x = x; Player.z = z; Player.y = World.groundAt(x, z); await S(0.2); } return ok; };
  // a fight played by a fair reader: faces and cuts the nearest enemy, parries 70% of the blows that reach (seeded), heals when low if it
  // can; the time to clear, the health lost and the deaths against the fight's tutorial. After max seconds what's left is cut down.
  let pn = 0; { const st0 = Combat.strike; Combat.strike = function (q) { if (PT.fighting && Player.state !== 'gather') { pn = (pn * 16807 + 7) % 2147483647; if (pn % 10 < 7) { Player.caught = false; Player.rust = 0; Player.parryWin = PARRY_WINDOW; } } return st0.call(this, q); }; }
  const fight = async (label, max = 90, done = () => !Enemies.list.some((e) => e.alive) && !(Campaign.queue && Campaign.queue.length), cut = true) => {
    const t0 = PT.t, hp0 = Player.hp, p0 = Combat.stats.parries, k0 = Combat.stats.kills || 0; let lost = 0, deaths = 0, lastHp = Player.hp, n = 0, downAt = 0; PT.fighting = true;
    while (!done() && PT.t - t0 < max) {
      const al0 = Enemies.list.filter((e) => e.alive), up = al0.filter((q) => Math.abs(q.y - Player.y) < 3), al = up.length ? up : al0; const e = al.sort((a, b) => Math.hypot(a.x - Player.x, a.z - Player.z) - Math.hypot(b.x - Player.x, b.z - Player.z))[0]; // (on its own level first: on the roof it stood over a ronin in the room below for 240 s, 2026-11-01)
      if (e) { const dx = e.x - Player.x, dz = e.z - Player.z; Cam.yaw = Math.atan2(-dx, -dz); const d = steer(e.x, e.z), gun = Player.hero === 'clyde'; if (d < (gun ? 6 : 2.6)) Input.touchStick = [0, 0]; Player.yaw = Math.atan2(dx, dz); if (n % (gun ? 6 : 4) === 0 && d < (gun ? 18 : 4)) tap('Mouse0'); if (gun && Player.gun && Player.gun.ammo === 0 && n % 20 === 0) tap('KeyR'); }
      // the gap jump (HQ, 2026-11-01: "that's the route a player takes"): the ground 1.4 m ahead toward a target beyond falls away more than 2 m, or the
      // target stands a step up and out of reach: a jump at the lip, as a player crosses from roof to roof. A step up is jumped only close (within
      // 4 m), the lip from wherever it is; and the second jump at the top, as a player does: Noor's depot at 00:17 is 3.1 m over the gap and 1.5 m
      // up, past a parapet a single jump hits, so the bot stood 150 s on the home roof under her (2026-11-02; a double jump clears it by 5 cm)
      if (e && Player.onGround && n % 3 === 0) { const dx = e.x - Player.x, dz = e.z - Player.z, L = Math.hypot(dx, dz) || 1, ax = Player.x + dx / L * 1.4, az = Player.z + dz / L * 1.4; if (L > 2.2 && (World.groundAt(ax, az, Player.y + 0.5) < Player.y - 2 || (e.y > Player.y + 0.9 && L < 4))) { tap('Space'); PT.jumps = (PT.jumps || 0) + 1; PT.second = PT.t; } }
      if (PT.second && !Player.onGround && Player.vy < 1) { tap('Space'); PT.second = false; } else if (PT.second && Player.onGround && PT.t - PT.second > 0.4) PT.second = false;
      if (Player.hp < lastHp) lost += lastHp - Player.hp; lastHp = Player.hp;
      if (Player.hp < Player.maxHp * 0.35 && n % 10 === 0 && Player.state !== 'dead') { tap('KeyQ'); PT.heals = (PT.heals || 0) + 1; } // (low, it heals as the HUD's Q · HEAL says; the game's cost decides whether it takes)
      // (co-op: down is not out, the game stays in play and the partner revives you; at the roof's clip it is the story's, Vee out cold for Clyde's
      // oath. The bot lay there no longer than it took to press Retry, so the roof replayed from its checkpoint three times a run, 2026-11-02)
      if (Net.connected && Player.state === 'dead' && Game.state === 'play') { if (!downAt) { downAt = PT.t; ev('down', label); } Input.touchStick = [0, 0]; n++; await S(0.1); continue; }
      if (downAt) { ev('up', `${label}: after ${(PT.t - downAt).toFixed(1)} s down`); downAt = 0; lastHp = Player.hp; }
      if (Player.state === 'dead' || Game.state === 'dead') { deaths++; ev('death', label); if (deaths > 3) break; Game.retry ? Game.retry() : null; await S(1); lastHp = Player.hp; }
      // a fight that stands (20 s in, then every 10 s): every live enemy's own plain fields and the player's, for the cause (the club's parry lesson, 2026-10-29)
      if (PT.t - t0 > 20 && n % 100 === 0) { const flat = (o) => Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== null && ['number', 'string', 'boolean'].includes(typeof v)).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(2) : v])); (PT.snaps = PT.snaps || []).push({ label, t: +PT.t.toFixed(1), d: e ? +Math.hypot(e.x - Player.x, e.z - Player.z).toFixed(2) : null, player: flat(Player), combat: flat(Combat), enemies: Enemies.list.filter((q) => q.alive).map(flat), stick: Input.touchStick, story: Club.scene && Club.scene.sp ? flat(Club.scene.sp) : null, tut: Club.scene && Club.scene.sp && Club.scene.sp.tut ? Object.fromEntries(Object.entries(Club.scene.sp.tut).map(([k, v]) => [k, { i: v.i, lone: v.lone, wait: v.wait, list: (v.list || []).map((q) => [q.netId, q.alive]) }])) : null, partner: typeof Partner !== 'undefined' ? { here: !!Partner.here, x: Partner.x, y: Partner.y, z: Partner.z } : null }); }
      n++; await S(0.1);
    }
    Input.touchStick = [0, 0]; PT.fighting = !!PT.guard;
    const cleared = done(), left = Enemies.list.filter((e) => e.alive).length;
    PT.fights.push({ label, t: +t0.toFixed(1), secs: +(PT.t - t0).toFixed(1), cleared, left, hpLost: Math.round(lost), hpStart: Math.round(hp0), maxHp: Player.maxHp, deaths, parries: Combat.stats.parries - p0, kills: (Combat.stats.kills || 0) - k0, types: [...new Set(Enemies.list.map((q) => q.type))] });
    if (!cleared && cut) { for (let g = 0; g < 60 && !done(); g++) { for (const q of Enemies.list) if (q.alive) q.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); await S(0.5); } }
  };
  const use = async (label) => { const a = Campaign.action(); ev('use', `${label}: ${a || '(no action)'}`); Campaign.use(); await S(1.2); };
  // an exit is walked through, never pressed (FB-1170): standing in it carries you (both of you in co-op) to the next place; the time to walk it
  // grows with the distance (2026-11-02, the PC's first hour: the Long Streets are 500 m, a walk about 7 m/s, so 60 s ended at z -95 and teleported)
  // a place left by a seam (docs/SEAMLESS.md: the Long Streets into the club's vestibule) has no exit to press: the place changes when one
  // of you walks past its landmark with both of you inside (Campaign.seamPass). The host walks the connector's own way to its end; the
  // guest is sent inside, a step behind the landmark, as a partner who keeps up stands. The old exit's spot is only the vestibule's mouth
  // (0.8 m along), where a co-op run stood forever and a solo one waited out its timeout (the QA lane's drawn co-op run, 2026-11-08)
  const throughSeam = async (label) => { const c = TownArt.seamA, n0 = Campaign.serial, L = Campaign.along(c, ...c.landmark), pl = Campaign.place;
    let acc = 0, gAt = null; for (let k = 0; k + 1 < c.path.length; k++) { const [ax, az] = c.path[k], [bx, bz] = c.path[k + 1], d = Math.hypot(bx - ax, bz - az), want = Math.max(2, L - 1.5); if (!gAt && acc + d >= want) { const t = (want - acc) / d; gAt = [ax + (bx - ax) * t, az + (bz - az) * t, pl]; } acc += d; }
    // (the street first, at a walk's time for its length: a 30 s limit gave up 300 m short and walkTo's rescue put the host at the mouth;
    // the guest goes in only once the host is there, or its own along ran the street's clock to 00:15 while the host was still walking)
    const [px, pz] = c.path[0]; await walkTo(px, pz, `${label}: to the seam`, Math.hypot(px - Player.x, pz - Player.z) / 5 + 20, 1.2);
    PT.guestAt = Net.connected ? gAt : null; for (const [x, z] of c.path.slice(1)) { if (Campaign.serial !== n0) break; await walkTo(x, z, `${label}: the seam's way`, 20, 0.9); }
    await U(() => Campaign.serial !== n0, 12, 'walked through the seam of ' + label); PT.guestAt = null; ev('seamWalked', `${label}: ${Campaign.place} (the airlock: ${Campaign.waitText || 'open'})`); };
  const toExit = async (label) => { if (Campaign.seamOn && Campaign.seamOn()) return throughSeam(label); const ex = Campaign.def.exit, n0 = Campaign.serial; await walkTo(ex[0], ex[1] - 0.8, 'exit of ' + label, Math.max(60, Math.hypot(ex[0] - Player.x, ex[1] - Player.z) / 5 + 20), 1.2); PT.exitWith = true; await S(0.6); const p0 = Campaign.place; if (Net.connected) { const e = Campaign.def.exit, q = Partner; ev('exitPress', `${label}: the partner as the link last put it (${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}), ${Math.hypot(q.x - e[0], q.z - e[1]).toFixed(2)} m from the exit, here ${!!q.here}, on it ${Campaign.nearExit(q)}`); } await U(() => Campaign.serial !== n0, 8, 'walked through the exit of ' + label); ev('exitWalked', `${label}: ${Campaign.place} (no press)`); PT.exitWith = false; }; // (co-op: the guest steps onto the exit with you; the host sees it a beat later, so the press is tried again)
  return { U, S, shot, holdF, talk, steer, walkTo, seen, fight, use, toExit, hero };
}

export async function play(S0, opts = {}) {
  // a death anywhere is logged and retried as a player would (the death menu's Retry, from the last checkpoint)
  const S = async (s) => { await S0(s); if (Game.mode === 'campaign' && (Game.state === 'dead' || Game.state === 'deadmenu')) { ev('death', `${Campaign.place}:${Campaign.stage} ${FIELDS.scene()}`); PT.deaths = (PT.deaths || 0) + 1; await S0(2); if (Game.state === 'dead' || Game.state === 'deadmenu') { Game.retry(); await S0(1); ev('retry', `${Campaign.place}:${Campaign.stage} ${FIELDS.scene()}`); } } };
  const D = driver(S, opts), { U, shot, holdF, talk, steer, walkTo, seen, fight, use, toExit, hero } = D;
  const placeIs = (p) => Game.mode === 'campaign' && Campaign.place === p;
  const mark = async (p) => { const m = { place: p, t: +PT.t.toFixed(1), clock: Game.mode === 'campaign' ? Campaign.clockText() : '' }; PT.places.push(m); if (opts.upto && p.startsWith(opts.upto)) throw new Error('upto ' + p); if (opts.time) { const gl = R.renderer.getContext(), ms = []; for (let r = 0; r < 5; r++) { const t0 = performance.now(); __run(4 / 60); gl.finish(); ms.push((performance.now() - t0) / 4); } ms.sort((a, b) => a - b); m.ms = +ms[2].toFixed(2); m.calls = R.renderer.info.render.calls; m.tris = R.renderer.info.render.triangles; } };
  // ── Day 3 (HQ, 2026-10-30: the first hour to the works): the barricade, the wait, 00:17 the roof (the fight, the hang, the clip, Noor down),
  // down the stair into their room, the 00:50 flight on the cycle (the chapel square, the quarantine line), the works at 01:40 ──
  const day3 = async () => {
    const d2 = () => Day2.scene && Day2.scene.f, R = () => Rooftop.scene && Rooftop.scene.f;
    await walkTo(1.5, 22.6, 'the door to barricade', 30, 1.5); await U(() => Dialogue.offerOn && Dialogue.offerOn.id === 'barricade', 6, 'BARRICADE THE DOOR offered'); await shot('43_barricade'); await holdF(0.6);
    await U(() => d2() && d2().ph === 'wait', 6, 'the wait'); await S(2); await shot('44_wait');
    for (let g = 0; g < 600 && !placeIs('roof'); g++) { if (Dialogue.cur) await holdF(0.5); await S(0.3); } // (the wait's lines are held talks: F, as a player reads them)
    await U(() => placeIs('roof'), 10, 'the wait to 00:17: the roof'); await mark('roof ' + Campaign.clockText()); await S(0.8); await shot('45_roof');
    for (let g = 0; g < 200 && !(R() && R().ph === 'fight'); g++) { if (Dialogue.cur) await holdF(0.5); await S(0.3); }
    await U(() => R() && R().ph === 'fight', 10, 'the roof: the fight'); await S(1.5); await shot('46_roof_fight');
    // the fight to Noor down; a hang (the other at the edge) hauled with F; the clip's frame when it comes; past 240 s the scene's own call
    // (a death mid-fight retries from the roof's 00:17 save inside S: the scene is gone for a frame, so the loop waits it out, never ends on it;
    // past four deaths the roof is reported as a wall and Noor put down, so the rest is still played)
    const t0 = PT.t, d0 = PT.deaths || 0; let hung = false, clipped = false, forced = 0;
    while (!(R() && R().ph === 'done') && PT.t - t0 < 240 && (PT.deaths || 0) - d0 <= 4) {
      const r = R(); if (!r || Game.state !== 'play') { await S(0.3); continue; }
      if (r.hang && r.hang.who !== Player) { if (!hung) { hung = true; await shot('47_hang'); } await walkTo(r.hang.x + 0.4, r.hang.z + 1.3, 'the hang', 10, 0.8); await holdF(0.8); await S(0.3); continue; }
      // the forced beat (HQ, 2026-11-01): no bot brings Noor under 45% across her gap, so after 60 s of the roof without the clip her pair is cut down
      // (phase 1 needs it: the phases go in order) and she is set to 44%,
      // labelled in the timeline and the sheet; the clip and the oath that follow are the game's own
      if (!r.clipped && !forced && !r.hang && r.noor && r.noor.alive && PT.t - t0 > 60) { forced = 1; const N = r.noor, ph = N.boss ? N.boss.ph : -1, mine = Enemies.list.filter((q) => q.alive && q.type === 'drone' && q.owner === N).length;
        // (phase 0: her pair, 4 m over the depot, cut down; phase 2 already with no clip: nothing forced, the drones she has left logged, the clip needs one to dive)
        if (ph === 0) { for (const q of N.pair || []) if (q.alive) q.die({ dir: [0, 1], power: 1, kind: 'slash' }); await S(0.5); ev('forced', `the roof: Noor's pair cut down (her drones 4 m over the depot, out of the bot's reach); her phase ${N.boss && N.boss.ph}`); }
        else ev('wall', `the roof: Noor in phase ${ph} after ${(PT.t - t0).toFixed(0)} s with no clip; her live drones ${mine}, her health ${(N.hp / N.maxHp * 100).toFixed(0)}%`); continue; }
      if (forced === 1 && !r.clipped && r.gave && !r.hang && r.noor && r.noor.alive && r.noor.boss && r.noor.boss.ph < 2) { forced = 2; const N = r.noor; N.hp = Math.min(N.hp, N.maxHp * 0.44); await S(0.5); ev('forced', `the roof: Noor's health set to 44% (no bot reaches her across the gap); her phase ${N.boss && N.boss.ph}`); continue; }
      if (r.clipped && !clipped) { clipped = true; await S(0.4); await shot('48_clip'); }
      await fight('the roof', 30, () => !R() || R().ph === 'done' || !!(R().hang && R().hang.who !== Player) || (!!R().clipped && !clipped), false); // (never cut down: a story fight's beats hold Noor up, so 9999s ran 30 s of kills a round and played nothing)
    }
    if ((PT.deaths || 0) - d0 > 4) ev('wall', `the roof: ${(PT.deaths || 0) - d0} deaths in ${(PT.t - t0).toFixed(0)} s`);
    await U(() => R() && Game.state === 'play', 10, 'the roof: back up');
    if (R() && R().ph !== 'done') { ev('script', `the roof: Noor down by the scene's call after ${(PT.t - t0).toFixed(0)} s`); Rooftop.noorDown(Rooftop.scene); }
    await S(1.5); await shot('49_noor_down'); await U(() => R() && Rooftop.scene.T - R().endT > 4.2, 12, 'the roof: after Noor'); await shot('50_onward');
    // down the stair through the torn corner into their room (FB-1170: no key between places)
    await walkTo(-7, 0.6, 'the roof: the stair', 30, 0.8); if (!Cycle.trip) await walkTo(-7, 12, 'the roof: into their room', 20, 0.8); Input.touchStick = [0, 0]; // (no walking on once the cut has put them on the bike)
    await U(() => placeIs('approach') && Player.state === 'ride', 20, 'the flight: on the bike'); await mark('flight ' + Campaign.clockText()); await S(1); await shot('51_flight_square');
    // the ride: W held, A/D toward the line ahead (the stand-in's own look-ahead as the thumb), F if thrown; a frame into each leg
    hold('KeyW', true); const r0 = PT.t; let leg = Campaign.place, legT = PT.t, n = 0;
    while (!placeIs('works') && PT.t - r0 < 150) {
      if (Player.state !== 'ride' && Cycle.trip) { await holdF(0.3); continue; }
      const B = Cycle.bike, w = Cycle.story && Cycle.story.way; let dy = 0; // (the thumb keeps to the leg's own line 15 m ahead, as a player keeps to the road; the stand-in's botInput swerved off the Long Streets' clear lane, 2026-11-01)
      if (B && w) { const L = Math.hypot(w[2] - w[0], w[3] - w[1]) || 1, ux = (w[2] - w[0]) / L, uz = (w[3] - w[1]) / L, a = Math.min(L, (B.x - w[0]) * ux + (B.z - w[1]) * uz + 15), tx = w[0] + ux * a - B.x, tz = w[1] + uz * a - B.z; dy = Math.atan2(tx, tz) - B.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); }
      hold('KeyA', dy > 0.08); hold('KeyD', dy < -0.08);
      if (Campaign.place !== leg) { leg = Campaign.place; legT = PT.t; if (Game.mode === 'campaign' && leg !== 'works') await mark('flight: ' + leg + ' ' + Campaign.clockText()); }
      if (PT.t - legT > 4 && PT.t - legT < 4.11 && !placeIs('works')) await shot('52_flight_' + leg);
      if (n % 20 === 0) { const B = Cycle.bike, st = Cycle.story; ev('bike', B ? `${Campaign.place} (${B.x.toFixed(1)}, ${B.z.toFixed(1)}) v ${B.v.toFixed(1)} u ${st ? (st.u || 0).toFixed(2) : '-'} ${Player.state}` : `no bike, ${Player.state}`); }
      await S(0.1); n++;
    }
    for (const k of ['KeyW', 'KeyA', 'KeyD']) hold(k, false);
    await U(() => placeIs('works'), 20, 'the flight: the works'); await mark('works ' + Campaign.clockText()); await S(0.6); await shot('53_works_card'); await S(3); await shot('54_works');
    // the works (chapter4.js): talked through and walked as far as it goes. The scorch is Clyde's to touch and the seam Vee's: in co-op the
    // one that isn't yours is the guest's, sent to it (PT.guestAt) while you stand by (the co-op runs never got either offer, 2026-11-02)
    if (typeof CH4 !== 'undefined') for (const [k, at, who] of [['scorch', CH4.SCORCH, 'clyde'], ['seam', CH4.SEAM, 'vee']]) { const mine = !Net.connected || Player.hero === who; PT.guestAt = mine ? null : [at.x + 1, at.z]; await walkTo(at.x + (mine ? 1 : 2.4), at.z, 'the works: the ' + k, 40, 1.4); await U(() => Dialogue.offerOn || Dialogue.cur, 10, 'the works: the ' + k + (mine ? ' offered' : ' taken by the partner')); PT.guestAt = null; await shot('55_works_' + k); if (Dialogue.offerOn) await holdF(0.6); await talk('the works: ' + k); }
    await S(2); await shot('56_works_end');
    // ── on to 08:00 (HQ, 2026-11-02: "extend the Day 3 co-op route past the works through 03:00, 05:30 and 06:17, to the '08:00' card ... the
    // whole route as a player plays it"): the works' far exit walked into; the strip at 03:00, out of the mouth to the sign (the glance), down the
    // strip beside the pylons to its far exit (the night passes: 05:30); up the north stair, the jump over its gap onto the bridge (the mesh,
    // the clock), down into the tunnel's mouth together (06:17), the wave waited out inside, and the morning's card. The taken the walk wakes are fought.
    if (typeof OldStrip === 'undefined') return;
    const St = () => OldStrip.scene && OldStrip.scene.f, woken = () => Enemies.list.some((e) => e.alive && !e.still);
    const goOn = async (x, z, label, max) => { await walkTo(x, z, label, max, 1.5); if (woken()) await fight(label + ': the woken', 90, () => !woken()); };
    await U(() => Chapter4.scene && Chapter4.scene.f.ph === 'on', 20, 'the works: the far exit open'); await toExit('the works');
    await U(() => placeIs('strip'), 10, 'the strip'); await mark('strip ' + Campaign.clockText()); await S(0.8); await shot('57_strip_card');
    await S(2.2); await walkTo(Strip.at.sign[0], Strip.at.sign[2], 'the strip: the sign', 10, 0.8); Input.touchStick = [0, 0]; await U(() => St() && St().ph !== 'out', 6, 'the strip: the glance'); await S(1.2); await shot('58_glance');
    await U(() => St() && St().ph === 'free', 12, 'the strip: free');
    await goOn(-3, 60, 'the strip: down beside the pylons', 30); await goOn(-3, -70, 'the strip: to the far end', 50);
    const n0 = Campaign.serial; await toExit('the strip'); await U(() => Campaign.serial !== n0 && Campaign.clock >= CH4.BCAST, 10, 'the strip: the night passes, 05:30'); await mark('strip ' + Campaign.clockText()); await S(0.8); await shot('59_bcast_card');
    // up the north stair (x 15, its foot at z 84, its head 8.4 m up at z 68.5) and the running double jump over the gap to the bridge (z 62)
    await goOn(15, 85, 'the strip: the stair foot', 20); await walkTo(15, 70, 'the strip: up the stair', 15, 0.8);
    { let j = 0, dj = 0; for (let g = 0; g < 240 && !(Player.onGround && Player.z < 62.5 && Player.y > 7); g++) { steer(14, 58); if (!j && Player.z < 69) { j = 1; tap('Space'); } else if (j && !dj && !Player.onGround && Player.vy < 1) { dj = 1; tap('Space'); } await S(1 / 60); } Input.touchStick = [0, 0]; }
    ev('gap', `the stair's gap: (${Player.x.toFixed(1)}, ${Player.y.toFixed(1)}, ${Player.z.toFixed(1)})`); if (Player.y < 7) await walkTo(15, 70, 'the strip: up the stair again', 15, 0.8);
    if (Player.y > 7) await walkTo(2, 60, 'the strip: along the bridge', 10, 0.8); await U(() => St() && St().ph !== 'climb', 6, 'the bridge: the mesh'); await S(2); await shot('60_mesh');
    await U(() => St() && St().clk, 40, 'the bridge: the clock'); await S(1); await shot('61_clock'); await U(() => St() && St().ph === 'back', 15, 'the bridge: the talk done');
    // down off the bridge's north edge and into the mouth, the guest with you (both inside carries the clock on)
    await walkTo(8, 66, 'the strip: off the bridge', 10, 1.2); PT.guestAt = Net.connected ? [1, 89] : null; await walkTo(-1, 89, 'the strip: into the mouth', 25, 0.8); Input.touchStick = [0, 0];
    await U(() => Campaign.clock >= CH4.WAVE, 10, 'the mouth: 06:17'); await mark('strip ' + Campaign.clockText()); await S(0.8); await shot('62_wave_card');
    await U(() => OldStrip.scene && OldStrip.scene.T > 20, 25, 'the wave: halfway'); await shot('63_wave_passer');
    await U(() => Campaign.clock >= CH4.LOG, 40, 'the wave: past, the morning'); await mark('strip ' + Campaign.clockText()); await S(0.8); await shot('64_morning_card');
    ev('rings', `the wave's rings heard here: ${PT.rings || 0}`);
    // 08:00, the log (HQ, 2026-11-02: "so the guest's THE LOG is tested on purpose"): Clyde's to ask anywhere in the mouth, Vee's beside him. In
    // co-op the guest is Clyde and asks on his own machine (held there while it shows); solo, Vee walks to his stand-in and asks for THE MODULE
    if (Net.connected && Player.hero !== 'clyde') await U(() => St() && St().ph !== 'morning', 10, '08:00: THE LOG, asked on his machine');
    else { const m = OldStrip.scene && OldStrip.scene.mate; if (m && Player.hero !== 'clyde') await walkTo(m.x + 0.6, m.z - 0.6, '08:00: beside him', 8, 0.9); await U(() => Dialogue.offerOn && Dialogue.offerOn.id === 'log', 6, '08:00: ' + (Player.hero === 'clyde' ? 'THE LOG' : 'THE MODULE') + ' offered'); await holdF(0.6); }
    PT.guestAt = null; await U(() => St() && St().lens, 20, '08:00: the log on his lens'); await S(1); await shot('65_lens');
    await U(() => St() && St().ph === 'onward', 40, '08:00: the log read, saved'); await S(1); await shot('66_onward');
    // the far exit, the way to the port, the guest stepping onto it with you: where the story stops for now (86df3712: DAY 3 · 10:30 · TO BE
    // CONTINUED), or on to the port once it's built (the story lane's next beat: the passage wants you both at the door)
    await goOn(-3, 60, 'the strip: back down beside the pylons', 30); await goOn(OldStrip.FAR[0], OldStrip.FAR[2], 'the strip: to the far end', 50);
    const n1 = Campaign.serial; await walkTo(OldStrip.FAR[0], OldStrip.FAR[2] + 0.5, 'the strip: onto the far exit', 15, 0.8); Input.touchStick = [0, 0]; PT.exitWith = true;
    await U(() => (St() && St().cont) || Campaign.serial !== n1, 12, 'the strip: the far exit (the 10:30 card, or on)'); PT.exitWith = false; await S(0.6); await shot('67_far_exit');
    if (Campaign.serial !== n1) await mark(Campaign.place + ' ' + Campaign.clockText());
    await port();
  };
  // 10:30 the port (HQ, 2026-11-03: Day 3 through Chapter 5's road to the 18:17 card): up to Rafe on his seat (12:14), the talk as asides,
  // 12:16, 12:17 his eyes, the fight, the tickets (Vee's, HOLD F; the guest's Vee in co-op), the four lines; the gates, 13:00, the plan; the
  // two of you at the gates: the line, 15:00
  const port = async () => {
    if (!placeIs('port') || !Port.scene) { ev('end', `the route's end for now: ${Campaign.place} ${Campaign.clockText()} ${Game.banner ? Game.banner.over + ' · ' + Game.banner.text : '(no card)'}`); return; }
    const f = () => Port.scene.f; await S(1); await shot('68_port');
    await walkTo(PORT.SEAT[0] + 1.2, PORT.SEAT[2] + 2.4, 'the port: up to Rafe', 40, 1); Input.touchStick = [0, 0];
    await U(() => f().ph !== 'find', 6, 'the port: found (12:14)'); await shot('69_rafe');
    await U(() => f().ph === 'fight' || f().ph === 'down' || f().ph === 'after', 60, 'the port: the talk, 12:17'); await shot('70_turn');
    if (f().ph === 'fight') await fight('the port: Rafe', 60, () => f().ph !== 'fight');
    await U(() => f().ph === 'after', 15, 'the port: Rafe down');
    // the tickets: Vee's to take; in co-op with the host Clyde, the guest's Vee is sent to them
    const tx = () => f().tix[0].position;
    if (Player.hero === 'vee') { await walkTo(tx().x, tx().z, 'the port: the tickets', 10, 0.9); Input.touchStick = [0, 0]; await U(() => Dialogue.offerOn && Dialogue.offerOn.id === 'tix', 6, 'the port: THE TICKETS offered'); await holdF(0.6); }
    else if (Net.connected) PT.guestAt = [tx().x + 0.4, tx().z, 'port'];
    else await walkTo(tx().x + 1.5, tx().z, 'the port: by the tickets (she takes them)', 10, 1);
    await U(() => f().took, 15, 'the port: the tickets taken'); PT.guestAt = null; await shot('71_tickets');
    await U(() => f().ph === 'end', 30, 'the port: the four lines, saved');
    await walkTo(PORT.GATES[0], PORT.GATES[2] + 7, 'the port: toward the gates', 40, 1.5); await U(() => f().ph === 'plan' || f().ph === 'gone', 6, 'the port: 13:00, the plan'); await shot('72_plan');
    await U(() => f().ph === 'gone', 40, 'the port: the plan heard'); await mark('port ' + Campaign.clockText());
    const n0 = Campaign.serial; PT.guestAt = Net.connected ? [PORT.GATES[0] + 1, PORT.GATES[2], 'port'] : null; await walkTo(PORT.GATES[0], PORT.GATES[2], 'the port: through the gates, together', 20, 1);
    Input.touchStick = [0, 0]; await U(() => Campaign.serial !== n0, 10, 'the port: on to the line (15:00)'); PT.guestAt = null; await S(1);
    await road();
  };
  // 15:00 the road to the hub, Chapter 5: down the quarantine line through its legs' checkpoints (16:30, 18:10) past their customers standing still
  // (one come within 1.2 m wakes, and is fought), out onto the floor: the turn, the fight, the Day 4 00:16 card
  const road = async () => {
    if (!placeIs('line') || !Road.scene) { ev('end', `the route's end for now: ${Campaign.place} ${Campaign.clockText()} ${Game.banner ? Game.banner.over + ' · ' + Game.banner.text : '(no card)'}`); return; }
    await mark('line ' + Campaign.clockText()); await shot('73_road');
    const L = TownArt.LINE, legs = [[L.cards['16:30'][1] - 2, '16:30'], [L.cards['18:10'][1] - 2, '18:10']];
    for (const [z, k] of legs) {
      for (let tries = 0; tries < 4; tries++) { await walkTo(0, z, 'the line: to ' + k, 60, 1.5); if (Enemies.list.some((e) => e.alive)) await fight('the line: the woken (' + k + ')', 60); else break; }
      Input.touchStick = [0, 0]; await S(0.6); await mark('line ' + Campaign.clockText()); await shot('74_' + k.replace(':', ''));
    }
    // 18:17 (37d3f981): out onto the fight floor, the whole crowd turns, the fight (44 down solo, 60 in co-op), the end at Day 4 00:16 and its
    // card at their seats; on a tree from before it, the 18:17 card where the street opens
    const f = () => Road.scene.f, turns = typeof CH5 !== 'undefined' && CH5.END;
    let at = [0, L.cards['18:10'][1] - 6], k = '18:17';
    if (turns) {
      await walkTo(0, L.floor[3] - 4, 'the line: out onto the floor', 20, 1.5); Input.touchStick = [0, 0];
      await U(() => f().ph !== 'road', 6, 'the line: 18:17, the turn'); await mark('line ' + Campaign.clockText()); await S(1.5); await shot('75_turn');
      await U(() => f().ph !== 'turn', 15, 'the line: the turn rolled'); await fight('the line: the turn', 300, () => f().ph === 'done'); await U(() => f().ph === 'done', 30, 'the line: the end (00:16)');
      await mark('line ' + Campaign.clockText()); const q = L.seats[0]; at = [q[0] + 0.6, q[1] + 1.2]; k = '00:16';
    }
    // the card is each machine's own, shown to the player who comes up to it: the guest is sent beside you, as a partner walks up
    PT.guestAt = Net.connected ? [at[0] + 1.2, at[1], 'line'] : null;
    // 00:16 with Chapter 6 on main (QA, 2026-11-04): no card; the sit begins when either player comes up to the seats (the guest, sent beside
    // you, often first: the host's walk then ran inside the cutscene and stuck), and its talk waits on F like any talk; then the handoff
    if (k === '00:16' && typeof Chapter6 !== 'undefined' && typeof Road.handoff === 'function') {
      const f = () => Road.scene.f; if (f().ph === 'done') await walkTo(at[0], at[1], 'the line: to the seats (00:16)', 40, 1, () => f().ph !== 'done'); Input.touchStick = [0, 0];
      await U(() => f().ph !== 'done', 8, 'the sit begins'); await S(2); await shot('76_sit'); await talk('the sit'); PT.guestAt = null;
      await U(() => f().ph === 'quiet' || f().ph === 'slept', 10, 'the sit: quiet'); await S(3); await shot('76_quiet');
      await U(() => Chapter6.scene, 20, 'the sit: on to 00:17'); return chapter6();
    }
    await walkTo(at[0], at[1], 'the line: to the ' + k + ' card', 40, 1); Input.touchStick = [0, 0];
    await U(() => Game.banner && Game.banner.strip, 8, 'the line: the ' + k + ' card'); await S(2); PT.guestAt = null; await shot('76_card'); PT.ended = !!(Game.banner && Game.banner.strip);
    ev('end', `the route's end for now: ${Campaign.place} ${Campaign.clockText()} ${Game.banner ? Game.banner.over + ' · ' + Game.banner.text : '(no card)'}; ${Road.scene.crowd.filter((w) => w.gone).length} of ${Road.scene.crowd.length} woken`);
  };
  // 00:17, Chapter 6 (2026-11-03): the slash; the beg (HOLD F beside him, walking in while held, till three hugs); the chorus fought as any
  // fight (70% of his blows parried, the chapter counting); the glance; the last hug and the cut, her attack in his one second
  const chapter6 = async () => {
    await U(() => Chapter6.scene, 10, '00:17: the last dance'); const f = () => (Chapter6.scene && Chapter6.scene.f) || {}, B = () => (Chapter6.scene && Chapter6.scene.boss) || Enemies.list.find((q) => q.alive && q.bossId === 'clyde');
    if (Player.hero !== 'vee') { ev('end', `00:17 is Vee's to play; this machine is ${Player.hero}`); return; }
    await mark('line ' + Campaign.clockText()); await S(2.4); await shot('77_slash');
    const hug = async (label) => { for (let i = 0; i < 80; i++) { const e = B(); if (!e) return false; const d = steer(e.x, e.z); Cam.yaw = Math.atan2(-(e.x - Player.x), -(e.z - Player.z)); if (d < 1.6) Input.touchStick = [0, 0]; if (Dialogue.offerOn && Dialogue.offerOn.id === 'ch6hug') break; await S(0.05); }
      hold('KeyF', true); for (let i = 0; i < 12 && !f().hug; i++) { const e = B(); if (e) steer(e.x, e.z); await S(0.05); } hold('KeyF', false); Input.touchStick = [0, 0]; const ok = !!f().hug; ev('hug', `${label}: ${ok ? 'held' : 'his blow first'}`); return ok; };
    // (402caf6f, 2026-11-05: Chapter 6 opens with his rise, the slash, before the beg; on the beg's first frame, not before it)
    await U(() => f().ph !== 'slash', 12, '00:17: his rise, then the beg');
    for (let tries = 0; tries < 3 && f().ph !== 'after'; tries++) { if (tries) ev('retry', `00:17 again: down in the ${f().ph}, the retry at the beg`); // (a death is the retry's: from the 00:17 checkpoint)
    for (let n = 0; n < 10 && f().ph === 'beg'; n++) { await hug('the beg ' + (n + 1)); await S(1.6); }
    await U(() => f().ph !== 'beg', 30, '00:17: the chorus'); await shot('78_chorus');
    await fight('00:17: the chorus', 150, () => !['chorus', 'glance'].includes(f().ph), false); await U(() => f().ph === 'last', 8, '00:17: the glance, the last hug offered');
    for (let n = 0; n < 10 && f().ph === 'last'; n++) { if (await hug('the last ' + (n + 1))) { await U(() => f().hug && f().hug.t > 0.3, 2); await shot('79_melt'); tap('Mouse0'); await S(0.3); } await S(1.4); } }
    await U(() => f().ph === 'after' || Campaign.place !== 'line', 4, '00:21: the cut'); ev('after', `Vee at (${Player.x.toFixed(1)}, ${Player.z.toFixed(1)}), the line's far end z ${typeof CH7 !== 'undefined' ? CH7.LINE_OUT : '?'}; ${Campaign.place} ${Campaign.clockText()}`); await mark('line ' + Campaign.clockText());
    // (QA 2026-11-05: a chorus that ends past the line's far end starts Chapter 7 in the same frame, no lowering and no card: say so and go on)
    if (Campaign.place !== 'line') { ev('skipped', `00:21 skipped: Chapter 7 began with the cut (${Campaign.place} ${Campaign.clockText()})`); await shot('80_skipped'); return typeof Chapter7 !== 'undefined' ? chapter7() : undefined; }
    // (402caf6f: she lowers him, and only her walking away lets the held shot and the card go: the stick let go, then pushed, Chapter6.stood)
    await U(() => f().body, 20, '00:21: him lowered'); await S(2); await shot('80_lowered'); Input.touchStick = [0, 0]; await S(0.3); Input.touchStick = [0, 1];
    await U(() => !f().low || f().low.stood, 4, '00:21: she stands'); await S(1); Input.touchStick = [0, 0];
    await U(() => Game.banner && Game.banner.strip, 8, 'the line: the 00:21 card'); await shot('80_card'); PT.ended = !!(Game.banner && Game.banner.strip);
    if (typeof Chapter7 !== 'undefined') { PT.ended = false; tap('Space'); await S(0.6); return chapter7(); }
    ev('end', `the route's end for now: ${Campaign.place} ${Campaign.clockText()} ${Game.banner ? Game.banner.over + ' · ' + Game.banner.text : '(no card)'}`);
  };
  // 00:21 on, Chapter 7 (2026-11-03): up the line to its far end (the centre of town), the chapel square at 00:58, up the aisle, the stance held
  // (the release key) through the priest's lines and his turn, the oath fought beside his body, the silence, the 01:02 card
  const chapter7 = async () => {
    if (Player.hero !== 'vee') { ev('end', `00:21 on is Vee's to play; this machine is ${Player.hero}`); return; }
    if (Campaign.place === 'line') { const n0 = Campaign.serial; await walkTo(0, CH7.LINE_OUT - 3, 'the line: on to the centre of town', 60, 2); Input.touchStick = [0, 0]; await U(() => Campaign.serial !== n0 && Chapter7.scene, 8, '00:58: the chapel square'); } else await U(() => Chapter7.scene, 8, '00:58: the chapel square');
    const f = () => Chapter7.scene.f, C = TownArt.CHAPEL; await mark('chapel ' + Campaign.clockText()); await S(1); await shot('81_square');
    // (round to its front: from the square's start a straight line meets the chapel's east wall)
    await walkTo(Player.x, C.door[1] + 6, 'the square: out in front', 15, 1.2); await walkTo(C.door[0], C.door[1] + 6, 'the square: before the chapel', 30, 1.2); await walkTo(C.door[0], C.door[1] + 2, 'the square: to the chapel door', 15, 1); await walkTo(C.aisle, C.altar[1] + 9, 'the aisle', 25, 1); Input.touchStick = [0, 0];
    await U(() => f().ph !== 'walk', 6, 'the priest: his first lines'); await U(() => !Dialogue.asides.length, 15, 'the priest: done'); await shot('82_priest');
    hold('KeyE', true); await U(() => f().ph === 'turn', 25, 'the stance: his turn'); await shot('83_turn'); seen('83_turn'); await U(() => f().ph === 'oath', 12, 'the dark: his body'); hold('KeyE', false); await shot('84_oath');
    await fight('the oath', 100, () => f().ph !== 'oath', false); await U(() => f().ph === 'silence', 6, 'the silence'); await S(5); await shot('85_silence');
    await U(() => Game.banner && Game.banner.strip, 10, 'the chapel: the 01:02 card'); await shot('86_card'); PT.ended = !!(Game.banner && Game.banner.strip);
    ev('end', `the route's end for now: ${Campaign.place} ${Campaign.clockText()} ${Game.banner ? Game.banner.over + ' · ' + Game.banner.text : '(no card)'}; ${f().oc0 !== undefined ? Oath.count - f().oc0 : 0} parried by the oath`);
  };
  // --arg from=sit (2026-11-03, HQ: "run the 00:16 → 00:17 seam on both machines (the sit's lean, straight into the slash)"): the 00:16 save, to the
  // seats, the sit and its talk, the handoff (Road.handoff → Chapter6.start), frames at the moment and the slash, then Chapter 6 on
  if (opts.from === 'sit') { Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH5.END, explore: false, serial: 0 }); await S(1); await mark('from 00:16 (a save)'); const q = TownArt.LINE.seats[0];
    PT.guestAt = Net.connected ? [q[0] + 1.9, q[1] + 1.2, 'line'] : null; Player.x = q[0] + 0.6; Player.z = q[1] + 6; Player.y = World.groundAt(Player.x, Player.z, 1); ev('teleport', 'beside the seats (the load starts at the 18:10 card, behind the turned crowd)'); await walkTo(q[0] + 0.6, q[1] + 1.2, 'the line: to the seats', 8, 1, () => Road.scene.f.ph !== 'done'); Input.touchStick = [0, 0];
    await U(() => Road.scene.f.ph !== 'done', 10, '00:16: the sit'); PT.guestAt = null; Input.touchStick = [0, 0]; await shot('87_sit'); await talk('the sit', 20); await U(() => Road.scene.f.ph === 'quiet', 20, '00:16: the talk, quiet'); await shot('88_quiet');
    await U(() => Chapter6.scene, 15, 'the handoff: 00:17'); await shot('89_handoff'); await S(0.4); await shot('90_slash'); await chapter6(); await shot('37_last'); return PT; }
  if (opts.from === 'ch7') { Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); await S(0.5); await mark('from 00:58 (a save)'); const C = TownArt.CHAPEL; Player.x = C.door[0]; Player.z = C.door[1] + 3; await S(0.3);
    const f = () => Chapter7.scene.f; await walkTo(C.aisle, C.altar[1] + 9, 'the aisle', 25, 1); Input.touchStick = [0, 0]; await U(() => f().ph !== 'walk', 6, 'the priest: his first lines'); await U(() => !Dialogue.asides.length, 15, 'the priest: done');
    hold('KeyE', true); await U(() => f().ph === 'turn', 25, 'the stance: his turn'); await shot('83_turn'); seen('83_turn'); await U(() => f().ph === 'oath', 12, 'the dark: his body'); hold('KeyE', false); await shot('84_oath');
    await fight('the oath', 100, () => f().ph !== 'oath', false); await U(() => f().ph === 'silence', 6, 'the silence'); await S(5); await U(() => Game.banner && Game.banner.strip, 10, 'the chapel: the 01:02 card'); await shot('86_card');
    ev('end', `the route's end for now: ${Campaign.place} ${Campaign.clockText()} ${Game.banner ? Game.banner.over + ' · ' + Game.banner.text : '(no card)'}`); await shot('37_last'); return PT; } // (--arg from=ch7: Chapter 7 alone)
  if (opts.from === 'ch6') { Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 }); await S(0.5); await mark('from 00:17 (a save)'); await chapter6(); await shot('37_last'); return PT; } // (--arg from=ch6: Chapter 6 alone)
  if (opts.from === 'port') { Campaign.start({ v: 1, place: 'port', stage: 5, clock: PORT.ARRIVE, explore: false, serial: 0 }); await S(1.5); await mark('from 10:30 (a save)'); await port(); await shot('37_last'); return PT; } // (--arg from=port: the port and the road alone)
  if (opts.from === 'day3') { Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.PLUGGED, explore: false, serial: 0 }); await S(1.5); await mark('from 21:45 (a save)'); await day3(); await shot('37_last'); return PT; } // (--arg from=day3: Day 3 alone, from the 21:45 save)
  // ── New Game: the descent (localhost), the windows, the montage ──
  ev('newGame', hero); await mark('newGame');
  if (typeof Descent !== 'undefined' && Descent.on()) setTimeout(() => Campaign.start(), 30); else Campaign.start();
  await S(0.6); await shot('00_start');
  await U(() => Prologue.live, 10, 'prologue starts');
  // the windows: lean to your hero's side, then jump (the prologue scenario's way); tried each second until a hero is picked
  // the choice is read only once it shows (.pu-pick on); the stick's lean picks the side, a jump confirms it
  const side = hero === 'clyde' ? 'KeyA' : 'KeyD';
  await U(() => { const p = document.querySelector('.pu-pick'); return p && p.classList.contains('on'); }, 40, 'the windows: the choice shows');
  hold(side, true); await S(0.3); hold(side, false); await S(0.2); tap('Space'); await U(() => Prologue.hero, 5, 'the windows: a hero picked'); ev('picked', Prologue.hero);
  await shot('01_windows'); await mark('montage');
  await U(() => !Prologue.live || (Game.mode === 'campaign' && Game.state === 'play'), 150, 'the montage to its end');
  await S(1.5); await shot('02_chapel'); await mark('chapel');
  // ── Chapel Square → the Long Streets → the club ──
  if (placeIs('chapel')) { await toExit('chapel'); }
  await U(() => placeIs('approach'), 6, 'the Long Streets'); await mark('approach'); await shot('03_approach');
  if (placeIs('approach')) { await toExit('approach'); }
  await U(() => placeIs('club'), 6, 'the club'); await mark('club'); await S(1); await shot('04_club_door');
  // ── the club (club-beats.js's beats, in order, nothing skipped by the script) ──
  if (placeIs('club')) {
    // (arrived through the seam, you stand in the vestibule: its way round the coat check first, then the floor; a straight W hold walked into
    // the coat check's wall at z 46.6 and every dance beat timed out, the QA lane's drawn co-op run, 2026-11-08)
    { const v = TownArt.seamB; if (v && v.path) { const me = Campaign.along(v, Player.x, Player.z); if (me >= 0) for (const [x, z] of v.path) if (Campaign.along(v, x, z) > me + 0.5) await walkTo(x, z, 'the club: through the vestibule', 12, 0.8); } }
    hold('KeyW', true); await U(() => Club.onFloor() && Player.z < 6, 12, 'onto the dance floor'); hold('KeyW', false); await S(0.6);
    await U(() => Dialogue.offerOn, 4, 'the floor offer'); await shot('05_floor_offer'); await holdF(0.5); await S(1.5); await shot('06_dance');
    // the cup thrown into the dance: parried as it reaches
    { const p0 = Combat.stats.parries; await U(() => { const cup = Threats.projs.find((p) => p.kind === 'cup' && !p.dead && !p.reflected); if (cup && Math.hypot(cup.x - Player.x, cup.z - Player.z) < 2.2) { Input.press('parry'); return true; } return Club.scene.phase === 'wrong'; }, 60, 'the dance: a cup comes'); await S(0.6); ev('cup', Combat.stats.parries > p0 ? 'parried' : 'not parried'); }
    await U(() => Club.scene.phase === 'wrong', 60, 'the dance to "something is wrong"'); await shot('07_wrong');
    await U(() => Club.scene.sw && Club.scene.sw.t > 0.25, 30, 'the swing\'s glint'); await U(() => Club.scene.sw && Club.scene.sw.fired, 3); await S(1 / 60); Input.press('parry'); await S(0.6);
    await U(() => Club.scene.sickSaid, 12, 'the sick line'); await S(1);
    await walkTo(0, -21, 'the bar', 20, 2.5); await S(0.5); await U(() => Dialogue.offerOn, 4, 'the bar offer'); await shot('08_bar'); await holdF(0.5); await S(1.2);
    await U(() => Club.scene.mid, 40, 'waiting at the bar for 00:17'); await shot('09_midnight');
    await U(() => Campaign.stage >= 1, 20, 'the dark and the flicker to the separation');
    // separation (beat 4): hold the other's arm, pulled apart, your half's tutorial
    // (co-op: the other is the partner, wherever the dark left them, and the arm is offered within 4 m; the beat tears by itself 7 s in, so the
    // bot runs to them as a player would: the co-op first hour, 2026-11-02, had them 30 m apart and waited for solo's stand-in)
    if (Net.connected && Partner.here) { await U(() => Club.scene.sp, 4); await walkTo(Partner.x, Partner.z, 'the lights back: to the partner', 6, 3); }
    await U(() => Club.scene.sp && (Club.scene.sp.mate || Net.connected) && Dialogue.offerOn, Net.connected ? 4 : 12, 'the lights back: HOLD THE ARM'); await shot('10_lights');
    PT.guard = PT.fighting = true; // (from here to the breakout the fair reader parries whatever reaches it, walking or fighting)
    hold('KeyF', true); hold('KeyW', true); await U(() => Club.scene.sp.ph === 'torn', 10, 'torn apart'); hold('KeyW', false); hold('KeyF', false); await S(1); await shot('11_torn');
    // (the first-hour QA lane's route ends here, HQ 2026-11-06: "the club through the cut"; 20 s of the separation's fight, then stop)
    if (opts.upto === 'firsthour') { await fight('the club: your half, the first 20 s', 20, () => false, false); await shot('12_fight'); await mark('firsthour'); }
    await fight('the club: your half (the tutorial)', 90, () => (Club.scene.sp && ['find', 'met', 'down'].includes(Club.scene.sp.ph)) || Campaign.stage >= 3);
    // reunion (beat 5): find the other, the words, HEAL, the other down, REVIVE
    const A = Club.scene.sp, other = () => (Net.connected && Partner.here ? Partner : A && A.mate); if (A && other() && A.ph === 'find') { await fight('the club: the floor on the way to the other', 60, () => A.ph !== 'find' || !Enemies.list.some((e) => e.alive)); } if (A && other() && A.ph === 'find') { const m = other(); await walkTo(m.x, m.z, 'the other', 40, 2.2); if (!(await U(() => A.ph === 'met', 6, 'met'))) ev('notMet', `you (${Player.x.toFixed(1)}, ${Player.y.toFixed(2)}, ${Player.z.toFixed(1)}) ${Player.state}; the other (${m.x.toFixed(1)}, ${(m.y || 0).toFixed(2)}, ${m.z.toFixed(1)}); ${Math.hypot(m.x - Player.x, m.z - Player.z).toFixed(2)} m; enemies ${Enemies.list.filter((e) => e.alive).length}; game ${Game.state}`); await S(1); await shot('12_met'); }
    await U(() => A.healSaid, 10, 'HEAL said'); { Player.hp = Math.min(Player.hp, Player.maxHp * 0.5); let n = 0; while (!A.healed && n++ < 10) { tap('KeyQ'); await S(0.5); } ev('heal', A.healed ? `healed in ${n} taps` : 'not healed'); }
    await fight('the club: the floor while the other is up', 60, () => A.ph === 'down' || Campaign.stage >= 3);
    if (A.ph === 'down' && other()) { const m = other(); await walkTo(m.x + 1.2, m.z + 0.6, 'the other, down', 20, 0.8); await shot('13_down'); for (let i = 0; i < 300 && Campaign.stage < 3 && A.ph === 'down'; i++) { Player.x = m.x + 1.2; Player.z = m.z + 0.6; await S(1 / 60 * 6); } }
    await U(() => Campaign.stage >= 3, 15, 'the revive to the police wave');
    // the police (beat 6): their eyes turn, the Counters offered as the Weight allows, the Flame Dance, the wall, Pod Row
    await shot('14_police'); await fight('the club: the police wave', 120, () => Campaign.stage >= 4);
    await U(() => Campaign.stage >= 4, 10, 'the breakout offered'); await shot('15_breakout'); PT.guard = PT.fighting = false;
    // the wall: charge into it at the other's side
    await walkTo(-0.4, -31.6, 'the wall', 30, 0.8); Player.yaw = Math.PI; Cam.yaw = 0; await S(0.6); hold('Mouse0', true); Input.mouse.b[0] = true; await S(0.9); Input.mouse.b[0] = false; hold('Mouse0', false); await S(0.8);
    ev('wall', Club.wallOpen && Club.wallOpen() ? 'open' : 'still shut'); await shot('16_wall');
    if (!(Club.wallOpen && Club.wallOpen())) { await U(() => Club.wallOpen && Club.wallOpen(), 10, 'the wall opens (by itself)'); }
    hold('KeyW', true); await S(1.5); hold('KeyW', false); await toExit('the club');
  }
  // ── Pod Row: Rafe at the corner, act normal, walk home ──
  await U(() => placeIs('podrow'), 8, 'Pod Row'); await mark('podrow'); await S(1); await shot('17_podrow');
  if (placeIs('podrow')) {
    hold('KeyW', true); await U(() => Story.scene && Story.scene.f.phase !== 'out', 30, 'Pod Row: up to Rafe'); await U(() => Dialogue.offerOn, 10, 'SAY HELLO offered'); hold('KeyW', false); await shot('18_rafe'); await holdF(0.5); await S(0.6); await talk('Rafe');
    await S(2); await toExit('Pod Row');
  }
  // ── home, the night: hold each other, the talk, the bench, the oath ──
  await U(() => placeIs('home'), 8, 'home'); await mark('home night'); await S(1); await shot('19_home');
  if (placeIs('home') && Story.night()) {
    const o = Story.other(); if (o) await walkTo(o.x - 0.9, o.z, 'the other at home', 20, 1); await U(() => Dialogue.offerOn, 6, 'HOLD offered'); await holdF(0.5); await S(1.4); await shot('20_hold'); await talk('home');
    await S(1.2); await U(() => Dialogue.offerOn || Dialogue.act, 8, 'the bench'); await shot('21_bench'); hold('KeyF', true); await U(() => Story.oathDone || Campaign.clock > 100000 || (Dialogue.act && Dialogue.act.prog >= 1), 12, 'the bench: the oath built (held)'); await S(0.5); hold('KeyF', false); await S(0.8); await shot('22_armed'); // (held until it arms: in co-op both holds must overlap 4.2 s across the link)
    await U(() => Campaign.clock > 100000, 20, 'the night to Day 2'); await S(2); await shot('23_morning'); await mark('day2 morning');
  }
  // ── Day 2 (day2-beats.js's beats, chained): the morning, the yard, the garage, the priest, the walk ──
  const ph = () => Day2.scene && Day2.scene.f && Day2.scene.f.ph;
  if (placeIs('home') && Campaign.clock > 100000) {
    await U(() => ph() === 'talk', 12, 'morning: the talk starts'); await talk('morning 1'); await U(() => ph() === 'news', 6, 'morning: the news'); await S(2); await shot('24_news');
    await U(() => ph() === 'talk2', 8, 'morning: talk 2'); await talk('morning 2'); await U(() => ph() === 'eyes', 6, 'morning: the eyes'); hold('KeyF', true); await U(() => Day2.scene.f.read, 8, 'the eyes read'); hold('KeyF', false); await shot('25_eyes');
    // (free when the morning's end has placed them: 06:12 saved and the place restarted, so a new scene's f, never placed; the Playground's
    // objective says it. The priest's leave sets f.out, never ph 'out'. The story lane's reading of the PC's run, 2026-11-02)
    await U(() => ph() === 'talk3', 6, 'morning: talk 3'); await talk('morning 3'); await U(() => (Day2.scene && Day2.scene.f.placed) || (Campaign.clock >= DAY2.AFTER && Game.state === 'play' && /Playground/.test(Campaign.objective() || '')), 8, 'morning: free'); await S(1.5); await shot('26_free');
    await toExit('home, the morning');
  }
  await S(1); await mark('after morning: ' + (Game.mode === 'campaign' ? Campaign.place : Game.mode)); await shot('27_out');
  // the yard (06:40)
  if (Day2.scene && Day2.beat && /yard/.test(String(Day2.beat()))) {
    const f = () => Day2.scene.f; const vee = Player.hero === 'vee';
    if (vee) { await walkTo(f().mark.x, f().mark.z, 'the mark', 20, 0.5); Player.yaw = 0; Cam.yaw = Math.PI; await U(() => f().pipe, 15, 'the pipe'); await U(() => !f().pipe || f().pipe.pressed, 4); }
    else { await walkTo(f().post.x, f().post.z, 'the post', 20, 0.5); await U(() => Dialogue.offerOn, 8, 'the throw offered'); await holdF(0.5); await U(() => !f().pipe, 4); }
    await talk('the watchdog'); await U(() => f().ph === 'back', 6, 'the throw back');
    if (vee) { await U(() => Dialogue.offerOn, 6, 'throw it back offered'); await holdF(0.5); } await U(() => !f().pipe, 4); await U(() => f().done, 6, 'the yard done'); await S(5); await shot('28_spar');
    await toExit('the yard');
  }
  await S(1); await mark('after yard: ' + Campaign.place + ' ' + Campaign.clockText()); await shot('29_next');
  // the garage (09:30): each customer served
  if (Day2.scene && /garage/.test(String(Day2.beat()))) {
    const f = () => Day2.scene.f;
    for (const id of ['tobias', 'hal', 'noor']) {
      if (!(await U(() => f().cur && f().cur.id === id && f().cur.ph === 'wait', 40, 'the garage: ' + id + ' comes in'))) break;
      await walkTo(5.4, 5.6, 'the counter', 15, 0.6); await holdF(0.5); for (let i = 0; i < 8 && f().cur.ph === 'talk'; i++) { await holdF(0.5); await S(0.9); }
      await U(() => f().cur.ph === 'job', 5, id + ': the job'); hold('KeyF', true); await U(() => f().cur.jobDone, 8, id + ': the job held'); hold('KeyF', false); await S(0.5);
      await U(() => f().cur && f().cur.ph === 'after', 4); for (let i = 0; i < 14 && f().cur && f().cur.ph === 'after'; i++) { await holdF(0.5); await S(0.9); }
    }
    await shot('30_garage'); await U(() => Campaign.clock >= DAY2.PRIEST || /priest/.test(String(Day2.beat())), 30, 'the garage to the priest');
  }
  // the priest (11:10)
  if (Day2.scene && /priest/.test(String(Day2.beat()))) {
    const f = () => Day2.scene.f; await U(() => f() && f().ph === 'talk', 40, 'the priest at the door'); await shot('31_priest'); await talk('the priest', 25);
    await U(() => /walk/.test(String(Day2.beat())) || f().out || f().done, 20, 'the priest to the walk'); await S(1);
    if (placeIs('home')) await toExit('home, after the priest');
  }
  await S(1); await mark('walk: ' + Campaign.place + ' ' + Campaign.clockText()); await shot('32_walk');
  // the walk (12:17): the square's fight, the man down, his eyes, the talk, the roofs, the slide
  if (Day2.scene && /walk/.test(String(Day2.beat()))) {
    // the square's fight is two townsmen the player watches, no enemies (the story lane, 2026-10-31): walk up to it, and stand by the man down
    const f = () => Day2.scene.f, sq = f().sq; await walkTo(sq.x + 2, sq.z + 7, 'the walk: up to the square', 40, 1.5); await U(() => f().dropped || f().ph !== 'fight', 20, 'the walk: the square starts');
    await U(() => f().ph === 'down' || f().ph === 'drift' || f().ph === 'stir', 20, 'the man down'); const A0 = f().A; if (A0) await walkTo(A0.x + 1.2, A0.z + 1.6, 'the man', 15, 1); // (within 4.5 m of him for "he stirs")
    await U(() => f().ph === 'stir', 8, 'he stirs'); await S(1.8); await shot('33_eyes');
    for (let i = 0; i < 14 && f().ph === 'stir'; i++) { if (Dialogue.cur) { await holdF(0.5); await S(0.8); } else if (f().cur && f().cur.ph === 'job') { hold('KeyF', true); await S(1.2); hold('KeyF', false); } else { if (Dialogue.offerOn) await holdF(0.5); await S(0.8); } }
    await talk('the man', 20); await U(() => f().ph === 'look', 15, 'the look'); await U(() => f().ph === 'roofs', 10, 'the roofs'); await shot('34_roofs');
    Player.x = 13.6; Player.z = 70.6; Player.y = 4.3; Player.vy = 0; Player.yaw = Math.PI; Cam.yaw = 0; ev('teleport', 'onto the roof (the scenario\'s spot; the climb itself not scripted)'); hold('KeyW', true); await U(() => f().fell, 6, 'the roof gives'); tap('KeyC'); await S(2); hold('KeyW', false); await shot('35_slide');
    await toExit('the walk');
  }
  await S(2); await mark('end: ' + Campaign.place + ' ' + Campaign.clockText()); await shot('36_end');
  // the street (18:00, the Lower Ring): the groceries, the hook onto the bridge, the stop, 18:17, Hal, the fight to his console, his fall, the module
  if (Day2.scene && /street/.test(String(Day2.beat()))) {
    const f = () => Day2.scene.f; await shot('38_street'); await walkTo(0, 51, 'the street: under the bridge', 30, 1.5); await U(() => f().gave, 16, 'the hook given');
    // (a second press if the first doesn't carry her up, as a player presses again; each press's state logged: in the co-op first hour,
    // 2026-11-02, the press counted and she stayed on the street, which a probe of the same steps didn't repeat)
    // (and what the press reached: fireHook and missHook wrapped for the step, each call's aim and the line it left; it showed the aim on
    // Clyde 2 m behind her, not the bridge: movement.js's updateAim, fixed 2026-11-02)
    const flat = (o) => o ? Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && ['number', 'string', 'boolean'].includes(typeof v)).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(3) : v])) : null;
    const f0 = Player.fireHook, m0 = Player.missHook, calls = []; Player.fireHook = function () { const a = this.aim; calls.push({ fire: true, aim: a ? flat(a) : null, hook0: !!this.hook, state: this.state }); const r = f0.apply(this, arguments); calls[calls.length - 1].hook1 = !!this.hook; return r; }; Player.missHook = function (a) { calls.push({ miss: true, aim: a ? flat(a) : null, charges: this.grappleCharge }); return m0.apply(this, arguments); };
    if (hero === 'vee') for (let k = 0; k < 2; k++) { Input.touchStick = [0, 0]; Player.yaw = Math.PI; Cam.yaw = 0; let aimed = false; for (let p = 0; p >= -0.9 && !aimed; p -= 0.03) { Cam.pitch = p; await S(1 / 60); Player.updateAim(); aimed = !!(Player.aim && Player.aim.ok && Player.aim.y > 7); } ev('aim', aimed ? 'the bridge bitten at pitch ' + Cam.pitch.toFixed(2) : 'no aim on the bridge');
      hold('KeyX', true); await S(0.2); const st = `${Player.state} aiming ${!!Player.aiming} aim ${!!(Player.aim && Player.aim.ok)} hook ${Player.hook ? 'out' : 'none'} charges ${Player.grappleCharge} onGround ${!!Player.onGround}`; hold('KeyX', false); await S(0.3); ev('hook', `press ${k + 1}: held ${st}; let go ${Player.state} grapple ${!!Player.grapple} at (${Player.x.toFixed(1)}, ${Player.y.toFixed(1)}, ${Player.z.toFixed(1)})`);
      if (await U(() => Player.onGround && Player.y > 6, 4, k ? 'the hook: on the bridge' : '')) { hold('KeyA', true); await S(1.2); hold('KeyA', false); Cam.pitch = 0.05; await shot('39_bridge'); break; } }
    Player.fireHook = f0; Player.missHook = m0; ev('hookcalls', JSON.stringify(calls));
    // (across the bridge and down: the scenario's spot, as day2-beats.js's street; the crossing itself not scripted)
    Player.x = 0; Player.z = 31; Player.y = 0; Player.vy = 0; Player.yaw = Math.PI; Cam.yaw = 0; ev('teleport', 'across the bridge (the scenario\'s spot)'); await walkTo(0, 8, 'the street: to the stop', 30, 1.5);
    await U(() => f().ph !== 'walk', 100, 'the stop (18:16)'); await U(() => f().ph === 'fight', 25, 'the street turns: the fight');
    await fight('Day 2: the street (Hal)', 120, () => ['down', 'talk', 'take', 'home'].includes(f().ph)); await U(() => ['talk', 'take', 'home'].includes(f().ph), 20, 'Hal falls');
    const B = f().halB; if (B) await walkTo(B.x + 1.8, B.z + 1.2, 'Hal', 15, 1); await talk('Hal', 20);
    // (the module is Clyde's to take, HOLD F within 2.2 m of Hal: in co-op as Vee it's the guest's, sent there as at the works' scorch)
    if (Net.connected && hero !== 'clyde' && B) PT.guestAt = [B.x + 1.2, B.z];
    for (let i = 0; i < 20 && f().ph !== 'home'; i++) { if (Dialogue.cur) { await holdF(0.5); await S(0.8); } else if (Dialogue.offerOn) await holdF(0.5); else if (f().mod) { await walkTo(f().mod.position.x, f().mod.position.z, 'the module', 6, 0.8); await holdF(0.5); } else await S(0.8); }
    await U(() => f().ph === 'home', 10, 'the module taken'); PT.guestAt = null; await shot('40_module'); await toExit('the street');
  }
  await S(1); await mark('street: ' + Campaign.place + ' ' + Campaign.clockText());
  // 20:40, the clock (home): the module on Clyde's bench, the talk, 20:41, the plug-in held, the traffic, 21:30, the alert, the reply, the house theirs
  if (placeIs('home') && Day2.scene && /clock/.test(String(Day2.beat()))) {
    const f = () => Day2.scene.f; await S(1); await shot('41_clock');
    for (let i = 0; i < 120 && f().ph !== 'free'; i++) { if (f().ph === 'plug' && !f().plugged) { hold('KeyF', true); await U(() => f().plugged, 10, 'the plug-in held'); hold('KeyF', false); await S(0.3); } else if (Dialogue.cur) { await holdF(0.5); await S(0.7); } else if (Dialogue.offerOn) await holdF(0.5); else await S(0.5); }
    await U(() => f().ph === 'free', 10, 'the clock: the house theirs'); await S(1); await shot('42_free');
  }
  await mark('clock: ' + Campaign.place + ' ' + Campaign.clockText());
  if (Game.mode === 'campaign' && Campaign.clock >= DAY2.PLUGGED && (opts.to === 'day2' || !placeIs('home') || !Day2.scene || Day2.scene.f.ph !== 'free')) { await shot('37_last'); return PT; } // (--arg to=day2: the first hour as HQ set it on 2026-10-29, New Game to 21:45; upto=day2 would stop at the 'day2 morning' mark, a prefix)
  await day3();
  if (PT.ended) { await shot('37_last'); return PT; } // (the route ended at the story's card: nothing after it to look for, 2026-11-03)
  // as far as it is built: whatever comes next, talked through and walked to its exit, until nothing moves for 40 s
  for (let k = 0; k < 4; k++) { const p0 = Campaign.place + Campaign.clock; await U(() => Dialogue.cur || Dialogue.offerOn || Enemies.list.some((e) => e.alive), 20, 'after the walk: anything (' + k + ')'); if (Dialogue.offerOn) await holdF(0.5); await talk('after ' + k); if (Enemies.list.some((e) => e.alive)) await fight('after the walk ' + k, 60); if (Campaign.action()) await use('after ' + k); else await toExit('after ' + k); await S(2); await mark('beyond ' + k + ': ' + Campaign.place + ' ' + Campaign.clockText()); if (p0 === Campaign.place + Campaign.clock) break; }
  await shot('37_last');
  return PT;
}

// every save the run made, restored as a reload would (a fresh Campaign.start from what the store held): where it lands, what it says,
// what the player can do, any error
export async function restores(S, opts = {}) {
  const out = [];
  for (const sv of PT.saves) {
    const e0 = __errs.length; Campaign.start(JSON.parse(JSON.stringify(sv.data)));
    const look = () => ({ place: Campaign.place, stage: Campaign.stage, clock: Campaign.clockText(), state: Game.state, objective: (document.querySelector('#campaign-hud .cp-objective') || {}).textContent || '', action: Campaign.action(), offer: Dialogue.offerOn && Dialogue.offerOn.label, line: Dialogue.cur ? Dialogue.cur.lines[Dialogue.cur.i].text : '', aside: FIELDS.aside(), scene: FIELDS.scene(), enemies: Enemies.list.filter((e) => e.alive).length, queue: (Campaign.queue || []).length, other: !!((typeof Club !== 'undefined' && Club.scene && Club.scene.sp && Club.scene.sp.mate) || (typeof Story !== 'undefined' && Story.other && Story.other()) || (typeof Day2 !== 'undefined' && Day2.scene && Day2.scene.mate)) });
    await S(3); const at3 = look(); await S(12); const at15 = look();
    out.push({ save: sv.key, at: sv.t, at3, at15, errs: __errs.slice(e0, e0 + 2) });
    if (opts.shots !== false) await __shot(`${opts.tag || 'pt'}_restore_${out.length}_${sv.data.place}`);
  }
  return out;
}
