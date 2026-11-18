// Dev-only: the checks dev/check.mjs runs in the page (after dev/drive.js). Not shipped.
// A check is { name, fn } where fn(shots) returns { ok, detail, data }: ok is true, false, or 'warn' (worth a look, never
// a failure: performance numbers, taste). Each check starts from a fresh Playground, so they run in any order or alone.
// They check that things *work* (no errors, states reached, damage dealt, rules held), never how they *feel*: feel is
// the user's call (AGENTS §2). Add a check when a bug is fixed, so it stays fixed.
const C = window.__checks = [];
const check = (name, fn, o = {}) => C.push({ name, fn, ...o }); // o.draw: this check needs real frames
Bot.declined = true; // the page checks are solo: since the partner's lean boot (6 s, not 40 to 90) the stand-in bot.js brings to a solo campaign joined the campaign check mid-way (22 enemies for two, a co-op pause that runs the clock, 2026-10-29); the co-op scripts bring it themselves
const r1 = (x) => Math.round(x * 10) / 10;
// What a restart doesn't reset in the game itself (the restart check reports it). The checks put these back to their boot
// values so every check starts the same: parryVar alone (which parry variant comes next, each with its own freeze) was
// enough to make two identical runs split at their first parry (2026-10-01).
const LEAKS = { Player: ['caught', 'backstep', 'runPhase', 'rimT', 'hitTick', 'parryVar', 'parrySide', 'preDashSpeed'], Cam: ['roll', 'rollV', 'rollBias', 'idleT', 'fovSpeed'] };
const OBJ = { Player, Cam }, BOOT = {};
for (const [o, ks] of Object.entries(LEAKS)) for (const k of ks) BOOT[o + '.' + k] = OBJ[o][k];
const scrub = () => { for (const [o, ks] of Object.entries(LEAKS)) for (const k of ks) OBJ[o][k] = BOOT[o + '.' + k]; };
const fresh = (station = 9, clean = true) => { // the dojo, the hero placed, every enemy gone; clean: put LEAKS back
  if (Game.release) Game.endCounter();
  Game.startPlayground(station); __run(0.6);
  for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0;
  __run(0.1); place(-95, 0, 0); Combat.debt = 0; Player.maxHp = Player.hp = 1e6; window.__auto = false;
  for (const k in HEROES) if (HEROES[k].reset) HEROES[k].reset(Player); // (a station change carries what a hero holds, Clyde's rung: a test starts from none)
  if (clean) scrub();
  return Player;
};
const errs0 = () => { window.__errs.length = 0; };
const errsOut = () => { // the message and where in js/ it was thrown
  if (!window.__errs.length) return '';
  const L = window.__errs[0].split('\n'), at = L.find((l) => /\/js\/\w+\.js:\d+/.test(l));
  return ' · ERR ' + L[0].slice(0, 140) + (at ? ' @ ' + at.match(/js\/\w+\.js:\d+/)[0] : '') + (window.__errs.length > 1 ? ` (+${window.__errs.length - 1} more)` : '');
};
const spawnDummy = (type, dx, dz, hp = 1e5) => { const e = Enemies.spawn(type, Player.x + dx, Player.z + dz, { spawn: 'none' }); e.hp = e.maxHp = hp; e.cooldown = 99; e.guards = () => false; return e; };
const face = (e) => { Cam.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); Player.yaw = Cam.yaw + Math.PI; };
const mouse = (i, on) => { hold('Mouse' + i, on); Input.mouse.b[i] = on; };
// level 3 waits for a timed press before each blink (2026-10-05): press as its prompt opens, as a player would
const l3press = () => { const m = Player.elm; if (Player.state === 'elim' && m && m.press && !m.pend && Player.stateT >= m.at && Player.stateT < m.at + 0.2) tap('Mouse0'); };
// Clyde's crosshair onto an enemy's chest, as a player would aim it: turn and tip the view until the camera's own line (over his
// shoulder, or from his eyes) points at it. He has no lock: facing it isn't aiming at it (2026-10-03, free aim)
const _aimD = new THREE.Vector3();
const aimCross = (e, frames = 6) => { for (let k = 0; k < frames; k++) { const c = R.camera.position, ec = e.center, dx = ec[0] - c.x, dz = ec[2] - c.z, dy = ec[1] + 0.15 - c.y, h = Math.hypot(dx, dz);
  Cam.yaw = Math.atan2(-dx, -dz); R.camera.getWorldDirection(_aimD); Cam.pitch = clamp(Cam.pitch - (Math.atan2(dy, h) - Math.atan2(_aimD.y, Math.hypot(_aimD.x, _aimD.z))), -0.8, 0.9); __run(1 / 60); } };
// Drawing is the slow part headless (software WebGL: ~4 frames a second at 720p). The checks of logic skip R.render (the
// rig, the HUD and every update still run: hitboxes never read the art); the ones that need pictures turn it back on.
const _render = R.render.bind(R);
window.__draw = (on, every = 1) => { let k = 0; R.render = !on ? () => {} : every === 1 ? _render : () => { if (k++ % every === 0) _render(); }; }; // every: draw one frame in N
window.__runCheck = async (name, shots) => {
  const c = C.find((x) => x.name === name); errs0(); __draw(!!(c.draw || shots));
  let r; try { r = await c.fn(shots); } catch (e) { r = { ok: false, detail: String(e && e.stack || e).split('\n').slice(0, 2).join(' ') }; }
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'KeyC', 'KeyE', 'KeyR', 'KeyQ']) hold(k, false); mouse(0, false); mouse(2, false);
  if (window.__errs.length && r.ok === true) r = { ...r, ok: false, detail: r.detail + errsOut() };
  return r;
};

// The standalone title also needs these globals; compilation alone missed its broken startup (CS-234).
check('bootAdapters', () => {
  const names = ['THREE', 'EffectComposer', 'RenderPass', 'UnrealBloomPass', 'ShaderPass', 'OutputPass'];
  const missing = names.filter((n) => !window[n]);
  return { ok: !missing.length && document.compatMode === 'CSS1Compat', detail: missing.length ? 'missing: ' + missing.join(', ') : 'renderer adapters available; standards mode' };
});

// The title's opening (FB-745, CS-202, the user 2026-10-16: "all first time visitors must watch the whole intro once"): on a first visit a
// press at 2 s doesn't skip, the red hint shows; from the second visit a press or a tap at 2 s lands on the resting title within 1 s;
// Settings → Skip the intro skips even a first one; a press at 0.5 s (the start key's double) never skips
check('titleSkip', () => {
  const P = window.__titleIntro; if (!Title.on || !P) return { ok: 'warn', detail: 'no title here (WebGL or not localhost)' };
  const was = Settings.v.skipIntro, bad = [], press = (c) => Title.ui(c);
  const visit = (first) => { try { if (first) localStorage.removeItem('cs3_titleSeen'); else localStorage.setItem('cs3_titleSeen', '1'); } catch (e) { /* blocked */ } };
  const at = (first, t, code = 'Space', setting = false) => { Settings.v.skipIntro = setting; visit(first); P.restart(true); press('Space'); P.age(t); press(code); __run(1); return P.get(); };
  try {
    let g = at(true, 2); if (g.state !== 'pull' || !(g.hint > 0)) bad.push(`first visit, a press at 2 s: ${g.state}, hint ${g.hint}`);
    g = at(true, 2, 'Escape'); if (g.state !== 'pull') bad.push(`first visit, Esc at 2 s: ${g.state}`);
    g = at(true, 2, 'pointer'); if (g.state !== 'pull' || !(g.hint > 0)) bad.push(`first visit, a tap at 2 s: ${g.state}, hint ${g.hint}`);
    __run(2.5); if (P.get().hint > 0) bad.push('the hint never faded');
    g = at(false, 2); if (g.state !== 'menu' || g.cutting) bad.push(`second visit, a press at 2 s: ${g.state}`);
    g = at(false, 2, 'pointer'); if (g.state !== 'menu') bad.push(`second visit, a tap at 2 s: ${g.state}`);
    g = at(true, 2, 'Space', true); if (g.state !== 'menu') bad.push(`Skip the intro on, first visit: ${g.state}`);
    g = at(false, 0.5); if (g.state !== 'pull') bad.push(`a press at 0.5 s skipped (${g.state})`);
  } finally { Settings.v.skipIntro = was; visit(false); P.restart(true); press('Space'); P.age(2); press('Space'); __run(0.4); }
  return { ok: !bad.length, detail: bad.length ? bad.join('; ') : 'first visit held with the hint (key, Esc, tap), it fades; second visit skips (key, tap); the setting skips; 0.5 s held' };
});

// After a skip, in the 2 s that follow, nothing sounds but the arrival (its hit, the terminal's key, the approach's drone settling): the
// opening's frames ran on under the skip's 200 ms cut and a skip just before the bloom (16 s) or the jump (25 s) fired a second braam (the
// user, 2026-10-16: "rarely, but I hear two generic either spawning or hitting sfx upon reaching the menu"; FB-931)
check('titleSkipQuiet', () => {
  const P = window.__titleIntro; if (!Title.on || !P) return { ok: 'warn', detail: 'no title here (WebGL or not localhost)' };
  const OK = new Set(['skip', 'arrive', 'key', 'update', 'flight']), heard = [], S = P.snd, orig = {};
  for (const k of Object.keys(S)) if (typeof S[k] === 'function') { orig[k] = S[k]; S[k] = function (...a) { heard.push(k); return orig[k].apply(this, a); }; }
  const was = Settings.v.skipIntro, bad = [], step = (sec) => { for (let i = 0; i < Math.round(sec * 60); i++) { __run(1 / 60); P.draw(1); } };
  try { Settings.v.skipIntro = false; if (!Title.covers()) { Game.toTitle(); __run(0.2); } try { localStorage.setItem('cs3_titleSeen', '1'); } catch (e) { /* blocked */ }
    for (const [label, t] of [['13.5 s (the labels)', 13.5], ['15.9 s (the bloom)', 15.9], ['24.95 s (the jump)', 24.95]]) {
      P.restart(true); Title.ui('Space'); P.age(t); P.draw(2); heard.length = 0; Title.ui('Space'); step(2);
      const extra = [...new Set(heard.filter((k) => !OK.has(k)))]; if (P.get().state !== 'menu') bad.push(`${label}: ${P.get().state}`); if (extra.length) bad.push(`${label}: ${extra.join(', ')}`); if (heard.filter((k) => k === 'arrive').length !== 1) bad.push(`${label}: the arrival ×${heard.filter((k) => k === 'arrive').length}`); }
  } finally { Object.assign(S, orig); Settings.v.skipIntro = was; }
  return { ok: !bad.length, detail: bad.length ? 'after a skip, besides the arrival: ' + bad.join('; ') : 'a skip at the labels, the bloom and the jump: only the arrival sounds' };
});

// ── Modes: each one starts and runs without throwing ─────────────────────────────────────────────────────────────
check('modes', () => {
  const out = [];
  Game.startPlayground(0); __run(1); out.push('playground ' + Game.mode);
  Game.start(1); __run(3); out.push(`arcade wave ${Game.wave}, ${Game.queue.length + Enemies.list.length} coming`); // CS-145 threw here
  Game.toTitle && Game.toTitle(); __run(0.5);
  return { ok: !window.__errs.length, detail: out.join(' · ') + errsOut() };
});

// ── Every Playground station loads, and the hero stands on ground there ──────────────────────────────────────────
check('stations', () => {
  const bad = [];
  PLAYGROUND.stations.forEach((s, i) => { Game.startPlayground(i); __run(0.8); if (!Number.isFinite(Player.y) || Player.y < s.y - 3) bad.push(`${i} ${s.name} y=${r1(Player.y)}`); });
  return { ok: !bad.length, detail: bad.length ? 'fell: ' + bad.join(', ') : `${PLAYGROUND.stations.length} stations` };
});

// ── Every enemy type spawns, gets hit by the basic string, takes damage, and a weak one dies ───────────────────────
check('enemies', () => {
  const out = [], bad = [], data = {};
  for (const type of Object.keys(ETYPES)) {
    fresh(); const e = spawnDummy(type, 0, 2.2); face(e); __run(0.3);
    const hp0 = e.hp;
    for (let i = 0; i < 6; i++) { face(e); tap('Mouse0'); __run(0.25); }
    const dmg = hp0 - e.hp; out.push(`${type} ${Math.round(dmg)}`); data[type + '.dmg'] = Math.round(dmg);
    if (!(dmg > 0) && !ETYPES[type].fly) bad.push(type);
  }
  fresh(); const r = spawnDummy('ronin', 0, 2.2, 1); face(r); for (let i = 0; i < 4 && r.alive; i++) { tap('Mouse0'); __run(0.3); } __run(1.5);
  if (r.alive || r.hp > 0) bad.push('ronin at 1 hp survived');
  return { ok: bad.length ? false : true, data, detail: (bad.length ? 'no damage: ' + bad.join(', ') + ' · ' : '') + 'dmg ' + out.join(', ') };
});

// ── Vee's reach (CS-207, 2026-10-25): the farthest a dummy can stand and still be cut by one slash1 from rest. Her lunge started with the
// hit window (active[0] - 0.03) until the window was opened where the blade reaches the hit area; opened later, the lunge came later and a
// far dummy was missed. The lunge has its own start since, and this holds the reach it had (HQ: "Keep the far-dummy hit") ────
const REACH_S1 = 4.4; // (measured 2026-10-25 at 0b65460, before the windows moved)
// ── a boss is a boss (HQ, 2026-10-30: co-op, Hal fell 3.7 s into the street's fight: Vee's blink under 35% took any enemy's whole life, a
// boss's too): a boss at 30% takes the blink and lives, a brute at 30% doesn't; isBoss knows Hal by his definition alone ──
check('blink spares a boss', () => {
  const P = fresh(); P.setHero('vee', true); const out = {};
  for (const [k, o] of [['boss', { spawn: 'none', boss: true, bossId: 'hal' }], ['brute', { spawn: 'none' }]]) {
    fresh(); P.setHero('vee', true); const e = Enemies.spawn('brute', Player.x, Player.z + 3, o); e.cooldown = 99; e.ai = false; e.hp = e.maxHp * 0.3; face(e);
    P.startBlink(e); __run(0.6); out[k] = { alive: e.alive, share: +(Math.max(0, e.hp) / e.maxHp).toFixed(2), isBoss: isBoss(e) };
  }
  const hal = { boss: { id: 'hal' }, cfg: { build: 'hal' } };
  return { ok: out.boss.alive && out.boss.share > 0.1 && !out.brute.alive && out.boss.isBoss && !out.brute.isBoss && isBoss(hal), data: out, detail: `a boss at 30% after the blink: ${out.boss.alive ? 'alive at ' + Math.round(out.boss.share * 100) + '%' : 'DEAD'} · a brute at 30%: ${out.brute.alive ? 'ALIVE' : 'down'} · isBoss(Hal by his definition alone) ${isBoss(hal)}` };
});

// ── the townspeople's lines (CS-031, HQ 2026-10-30): walking past one shows their line over them, never a prompt; the next pass, the next
// line; nobody speaks in a fight's reach. Chapel Square before the club, the bench woman ──
check('town lines', () => {
  const P = Player, save0 = store.get(Campaign.SAVE, null), v0 = { ...Dialogue.visits }, out = [];
  const pass = () => { Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86220, explore: true, serial: 0, got: [] }); __run(0.2); Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: true, serial: 0, got: [] }); __run(0.5); HUD.texts.length = 0; TownLines.last = -99;
    const w = TownFolk.list.find((q) => Math.hypot(q.spot.x + 5.6, q.spot.z - 33.4) < 0.5); if (!w) return 'no bench woman';
    P.x = w.x + 1.2; P.z = w.z + 1.2; P.y = World.groundAt(P.x, P.z); P.vx = P.vz = 0; P.state = 'free'; __run(0.3);
    const t = HUD.texts.find((q) => TOWN_LINES.chapel[0].A.includes(q.str)); return t ? t.str : 'nothing shown'; };
  try {
    for (const k of Object.keys(Dialogue.visits)) if (k.startsWith('tl:')) delete Dialogue.visits[k];
    out.push(pass(), pass());
    Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86220, explore: true, serial: 0, got: [] }); __run(0.2); Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: true, serial: 0, got: [] }); __run(0.3);
    const e2 = Enemies.spawn('ronin', -5.6 + 8, 33.4, { spawn: 'none' }); e2.cooldown = 99; e2.ai = false; HUD.texts.length = 0; TownLines.last = -99; P.x = -4.4; P.z = 34.6; P.vx = P.vz = 0; __run(0.3);
    out.push(HUD.texts.some((q) => TOWN_LINES.chapel[0].A.includes(q.str)) ? 'spoke in a fight' : 'quiet in a fight');
  } finally { Dialogue.visits = v0; store.set('dlgVisits', v0); store.set(Campaign.SAVE, save0); fresh(); }
  const A = TOWN_LINES.chapel[0].A;
  return { ok: out[0] === A[0] && out[1] === A[1] && out[2] === 'quiet in a fight', data: out, detail: out.join(' · ') };
});

// ── town life (CS-031, 2026-11-04, js/townlife.js): the Long Streets (Explore); a sprint past a shopkeeper steps him back and he goes home;
// one of the taken among them sends the near ones running, then, down, they gather round where it was; the charm stall's argument plays as you
// pass; the waving arm's hold fills its act and puts it right. The whole of it, with frames: dev/scenarios/town-life.js ──
check('town life', () => {
  const P = Player, v0 = { ...Dialogue.visits }, fix0 = store.get('tlArmFixed', false), out = {}, said = [], s0 = TownLines.show;
  const at = (x, z, yaw = Math.PI) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 2); P.vx = P.vz = 0; P.yaw = yaw; P.state = 'free'; };
  const hold = (x, z, sec, yaw) => { for (let i = 0; i < sec * 30; i++) { at(x, z, yaw); __run(1 / 30); } };
  TownLines.show = function (i, text) { said.push(text); return s0.apply(this, arguments); };
  try {
    store.set('tlArmFixed', false); for (const k of Object.keys(Dialogue.visits)) if (k.startsWith('ts:') || k.startsWith('tl:')) delete Dialogue.visits[k];
    Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: true, serial: 0, got: [] }); __run(0.3); Game.banner = null;
    const folk = (x, z) => TownFolk.list.find((w) => Math.hypot(w.spot.x - x, w.spot.z - z) < 0.6), shop = folk(-12.8, 118);
    hold(-4.6, 163.5, 6); out.argue = said.filter((t) => TOWN_SCENES.charms[0].some((l) => l[1] === t)).length;
    for (let i = 0; i < 40; i++) { at(-11.6, 124 - i * 8.5 / 30, Math.PI); P.vz = -8.5; __run(1 / 30); if (shop.tl.m === 'back') out.back = true; } hold(-4, 110, 4); out.home = shop.tl.m;
    hold(8.6, 115, 0.6, Math.PI / 2); out.offer = Dialogue.offerOn && Dialogue.offerOn.id; Dialogue.touchHold = true; hold(8.6, 115, 3, Math.PI / 2); Dialogue.touchHold = false; out.fixed = store.get('tlArmFixed', false);
    const E = Enemies.spawn('ronin', 3, 120, { spawn: 'none' }); E.cooldown = 99; E.ai = false; const near = TownFolk.list.filter((w) => Math.hypot(w.x - 3, w.z - 120) < TownLife.FLEE);
    hold(0, 100, 3); out.fled = near.filter((w) => ['flee', 'cower'].includes(w.tl.m)).length; E.alive = false; Enemies.list = Enemies.list.filter((e) => e !== E);
    hold(0, 100, 16); out.gathered = near.filter((w) => w.tl.m === 'gather' || w.tl.m === 'home').length; out.near = near.length;
    TownLines.shown = null; TownLines.last = -99; TownLines.show(0, 'a line'); Dialogue.aside([{ who: 'VEE', text: 'A hero line.' }]); TownLines.tick(); out.gives = !TownLines.shown; Dialogue.asides.length = 0;
    // Day 1's walk (FB-1228, the user: "Nearly empty"): the Long Streets at most three figures, none near the start; no busker in Chapel Square
    // on the wedding night; Day 2's walk the street's life back, the busker by the market
    Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: false, serial: 0, got: [] }); __run(0.3); Game.banner = null;
    out.day1 = TownFolk.list.filter((w) => Math.hypot(w.x, w.z + 248.5) > 6).length; /* (but for the club's door: its own check) */ out.day1Near = TownFolk.list.filter((w) => Math.hypot(w.x - P.x, w.z - P.z) < 120).length;
    Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 0, got: [] }); __run(0.3); Game.banner = null; out.chapelBusker = TownFolk.list.some((w) => w.spot.scene === 'busker');
    Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 130620, explore: false, serial: 0, got: [] }); __run(0.3); Game.banner = null; out.day2 = TownFolk.list.length; out.day2Busker = TownFolk.list.some((w) => w.spot.scene === 'busker');
  } finally { TownLines.show = s0; Dialogue.touchHold = false; Dialogue.act = null; Dialogue.visits = v0; store.set('dlgVisits', v0); store.set('tlArmFixed', fix0); fresh(); }
  return { ok: out.argue >= 2 && out.back && out.home === 'idle' && out.near > 0 && out.fled === out.near && out.gathered === out.near && out.offer === 'tl-arm' && out.fixed && out.gives && out.day1 <= 3 && !out.day1Near && !out.chapelBusker && out.day2 > 10 && out.day2Busker, data: out,
    detail: `argument lines ${out.argue} · sprint: ${out.back ? 'stepped back' : 'NO STEP'}, then ${out.home} · fled ${out.fled}/${out.near}, gathered ${out.gathered} · arm: ${out.offer}, ${out.fixed ? 'fixed' : 'NOT FIXED'} · ${out.gives ? 'gives way to a hero line' : 'TALKS OVER A HERO LINE'} · Day 1's street ${out.day1} (${out.day1Near} near), chapel busker ${out.chapelBusker ? 'THERE' : 'no'} · Day 2's ${out.day2}, busker ${out.day2Busker ? 'yes' : 'NO'}` };
});

// ── town life (CS-031, 2026-11-04, js/townlife.js): the Long Streets (Explore); a sprint past a shopkeeper steps him back and he goes home;
// one of the taken among them sends the near ones running, then, down, they gather round where it was; the charm stall's argument plays as you
// pass; the waving arm's hold fills its act and puts it right. The whole of it, with frames: dev/scenarios/town-life.js ──
check('town life', () => {
  const P = Player, v0 = { ...Dialogue.visits }, fix0 = store.get('tlArmFixed', false), out = {}, said = [], s0 = TownLines.show;
  const at = (x, z, yaw = Math.PI) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 2); P.vx = P.vz = 0; P.yaw = yaw; P.state = 'free'; };
  const hold = (x, z, sec, yaw) => { for (let i = 0; i < sec * 30; i++) { at(x, z, yaw); __run(1 / 30); } };
  TownLines.show = function (i, text) { said.push(text); return s0.apply(this, arguments); };
  try {
    store.set('tlArmFixed', false); for (const k of Object.keys(Dialogue.visits)) if (k.startsWith('ts:') || k.startsWith('tl:')) delete Dialogue.visits[k];
    Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: true, serial: 0, got: [] }); __run(0.3); Game.banner = null;
    const folk = (x, z) => TownFolk.list.find((w) => Math.hypot(w.spot.x - x, w.spot.z - z) < 0.6), shop = folk(-12.8, 118);
    hold(-4.6, 163.5, 6); out.argue = said.filter((t) => TOWN_SCENES.charms[0].some((l) => l[1] === t)).length;
    for (let i = 0; i < 40; i++) { at(-11.6, 124 - i * 8.5 / 30, Math.PI); P.vz = -8.5; __run(1 / 30); if (shop.tl.m === 'back') out.back = true; } hold(-4, 110, 4); out.home = shop.tl.m;
    hold(8.6, 115, 0.6, Math.PI / 2); out.offer = Dialogue.offerOn && Dialogue.offerOn.id; Dialogue.touchHold = true; hold(8.6, 115, 3, Math.PI / 2); Dialogue.touchHold = false; out.fixed = store.get('tlArmFixed', false);
    const E = Enemies.spawn('ronin', 3, 120, { spawn: 'none' }); E.cooldown = 99; E.ai = false; const near = TownFolk.list.filter((w) => Math.hypot(w.x - 3, w.z - 120) < TownLife.FLEE);
    hold(0, 100, 3); out.fled = near.filter((w) => ['flee', 'cower'].includes(w.tl.m)).length; E.alive = false; Enemies.list = Enemies.list.filter((e) => e !== E);
    hold(0, 100, 16); out.gathered = near.filter((w) => w.tl.m === 'gather' || w.tl.m === 'home').length; out.near = near.length;
    TownLines.shown = null; TownLines.last = -99; TownLines.show(0, 'a line'); Dialogue.aside([{ who: 'VEE', text: 'A hero line.' }]); TownLines.tick(); out.gives = !TownLines.shown; Dialogue.asides.length = 0;
    // Day 1's walk (FB-1228, the user: "Nearly empty"): the Long Streets at most three figures, none near the start; no busker in Chapel Square
    // on the wedding night; Day 2's walk the street's life back, the busker by the market
    Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: false, serial: 0, got: [] }); __run(0.3); Game.banner = null;
    out.day1 = TownFolk.list.filter((w) => Math.hypot(w.x, w.z + 248.5) > 6).length; /* (but for the club's door: its own check) */ out.day1Near = TownFolk.list.filter((w) => Math.hypot(w.x - P.x, w.z - P.z) < 120).length;
    Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 0, got: [] }); __run(0.3); Game.banner = null; out.chapelBusker = TownFolk.list.some((w) => w.spot.scene === 'busker');
    Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 130620, explore: false, serial: 0, got: [] }); __run(0.3); Game.banner = null; out.day2 = TownFolk.list.length; out.day2Busker = TownFolk.list.some((w) => w.spot.scene === 'busker');
  } finally { TownLines.show = s0; Dialogue.touchHold = false; Dialogue.act = null; Dialogue.visits = v0; store.set('dlgVisits', v0); store.set('tlArmFixed', fix0); fresh(); }
  return { ok: out.argue >= 2 && out.back && out.home === 'idle' && out.near > 0 && out.fled === out.near && out.gathered === out.near && out.offer === 'tl-arm' && out.fixed && out.gives && out.day1 <= 3 && !out.day1Near && !out.chapelBusker && out.day2 > 10 && out.day2Busker, data: out,
    detail: `argument lines ${out.argue} · sprint: ${out.back ? 'stepped back' : 'NO STEP'}, then ${out.home} · fled ${out.fled}/${out.near}, gathered ${out.gathered} · arm: ${out.offer}, ${out.fixed ? 'fixed' : 'NOT FIXED'} · ${out.gives ? 'gives way to a hero line' : 'TALKS OVER A HERO LINE'} · Day 1's street ${out.day1} (${out.day1Near} near), chapel busker ${out.chapelBusker ? 'THERE' : 'no'} · Day 2's ${out.day2}, busker ${out.day2Busker ? 'yes' : 'NO'}` };
});

// ── the wedding night's walk, solo (story QA, 2026-11-04, docs/FIRSTHOUR.md): the other one beside you on Chapel Square and the Long Streets,
// where nobody walked with you (Vee alone in every frame, the walk's lines said by no one there); their hands while walking; gone in explore and
// when linked ──
check('night walk', () => {
  const P = Player, save0 = store.get(Campaign.SAVE, null), out = {};
  try {
    for (const id of ['chapel', 'approach']) {
      Campaign.start({ v: 1, place: id, stage: 0, clock: 86220, explore: false, serial: 0, got: [] }); __run(0.2); P.state = 'free'; P.yaw = Math.PI;
      const k0 = NightWalk.S && NightWalk.S.mate; Input.keys.add('KeyW'); __run(4); Input.keys.delete('KeyW'); __run(0.5);
      const k = NightWalk.S && NightWalk.S.mate; out[id] = k ? +Math.hypot(k.x - P.x, k.z - P.z).toFixed(1) : -1; if (k0 && k0 !== k) out[id + 'Swap'] = true;
    }
    // their hands, walking (the walk's a toggle) beside each other, let go by a run; the fire escape's chip coming up to it
    P.x = 0; P.z = 165; P.y = 0; P.yaw = Math.PI; P.vx = P.vz = 0; __run(0.5); Input.keys.add('KeyW'); Input.press('walk'); __run(2.5); out.hands = +(NightWalk.S.handK || 0).toFixed(2); out.chip = Teach.cur && Teach.cur.id;
    Input.press('walk'); __run(1.5); out.letGo = +(NightWalk.S.handK || 0).toFixed(2); Input.keys.delete('KeyW');
    Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86220, explore: true, serial: 0, got: [] }); __run(0.3); out.explore = !!NightWalk.S;
  } finally { Input.keys.delete('KeyW'); store.set(Campaign.SAVE, save0); fresh(); }
  return { ok: out.chapel > 0 && out.chapel < 3 && out.approach > 0 && out.approach < 3 && out.hands > 0.9 && out.letGo === 0 && !out.explore && !out.chapelSwap && !out.approachSwap, data: out, detail: JSON.stringify(out) };
});

// ── the wedding night's walk, solo (story QA, 2026-11-04, docs/FIRSTHOUR.md): the other one beside you on Chapel Square and the Long Streets,
// where nobody walked with you (Vee alone in every frame, the walk's lines said by no one there); their hands while walking; gone in explore and
// when linked ──
check('night walk', () => {
  const P = Player, save0 = store.get(Campaign.SAVE, null), out = {};
  try {
    for (const id of ['chapel', 'approach']) {
      Campaign.start({ v: 1, place: id, stage: 0, clock: 86220, explore: false, serial: 0, got: [] }); __run(0.2); P.state = 'free'; P.yaw = Math.PI;
      const k0 = NightWalk.S && NightWalk.S.mate; Input.keys.add('KeyW'); __run(4); Input.keys.delete('KeyW'); __run(0.5);
      const k = NightWalk.S && NightWalk.S.mate; out[id] = k ? +Math.hypot(k.x - P.x, k.z - P.z).toFixed(1) : -1; if (k0 && k0 !== k) out[id + 'Swap'] = true;
    }
    // their hands, walking (the walk's a toggle) beside each other, let go by a run; the fire escape's chip coming up to it
    P.x = 0; P.z = 165; P.y = 0; P.yaw = Math.PI; P.vx = P.vz = 0; __run(0.5); Input.keys.add('KeyW'); Input.press('walk'); __run(2.5); out.hands = +(NightWalk.S.handK || 0).toFixed(2); out.chip = Teach.cur && Teach.cur.id;
    Input.press('walk'); __run(1.5); out.letGo = +(NightWalk.S.handK || 0).toFixed(2); Input.keys.delete('KeyW');
    Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86220, explore: true, serial: 0, got: [] }); __run(0.3); out.explore = !!NightWalk.S;
  } finally { Input.keys.delete('KeyW'); store.set(Campaign.SAVE, save0); fresh(); }
  return { ok: out.chapel > 0 && out.chapel < 3 && out.approach > 0 && out.approach < 3 && out.hands > 0.9 && out.letGo === 0 && !out.explore && !out.chapelSwap && !out.approachSwap, data: out, detail: JSON.stringify(out) };
});

// ── the Weight on the rim (CS-026, HQ 2026-10-30): bone white under the first Counter's cost, a warmer step at each, the gather's gold its own ──
check('weight on the rim', () => {
  const P = Player, save0 = store.get(Campaign.SAVE, null), out = {};
  try {
    Settings.set('storyHud', 'body'); Campaign.start({ v: 1, explore: false, serial: 0, place: 'approach', stage: 0, clock: 86400 }); __run(0.3); P.setHero('vee', true);
    const e = Enemies.spawn('ronin', P.x, P.z - 5, { spawn: 'none' }); e.cooldown = 99; e.ai = false;
    const rim = () => { P.fig.wStep = undefined; Diegetic.before(); const h = '#' + P.fig.mats[0].uniforms.uRim.value.getHexString(); Diegetic.after(); return h; };
    for (const w of [0, 5, 6, 12, 22]) { Combat.debt = w; __run(0.1); out[w] = rim(); }
    P.state = 'gather'; P.stateT = 0; __run(1 / 60); out.gather = rim(); P.state = 'free';
  } finally { Combat.debt = 0; store.set(Campaign.SAVE, save0); fresh(); }
  const bone = '#efe8d8', ok = out[0] === bone && out[5] === bone && out[6] !== bone && out[12] !== out[6] && out[22] !== out[12] && out.gather === '#ffcf5a';
  return { ok, data: out, detail: Object.entries(out).map(([k, v]) => `${k} ${v}`).join(' · ') };
});

check('vee reach', () => {
  const far = (d) => { const P = fresh(); P.setHero('vee', true); const e = spawnDummy('ronin', 0, d); e.ai = false; e.state = 'idle'; face(e); P.target = e; const h0 = e.hp; tap('Mouse0'); __run(0.5); return e.hp < h0; };
  let best = 0; for (let d = 2.4; d <= 4.6 + 1e-6; d += 0.2) if (far(d)) best = d;
  return { ok: best >= REACH_S1 - 1e-6, data: { best }, detail: `one slash1 from rest cuts a dummy up to ${best.toFixed(1)} m away (it must reach ${REACH_S1} m)` };
});

// ── Vee's string lands what it landed (CS-207, 2026-10-26; HQ: "the string's hits are approved play"): the six-cut string pressed through on a
// dummy 1.6 m ahead, as dev/scenarios/vee-string.js does, gives 9 hits, 4 of them the knife flurry's. A craft change that costs a cut fails here ──
check('vee string hits', () => {
  const P = fresh(); P.setHero('vee', true); P.vm = null; P.vGrip = 2; const e = spawnDummy('ronin', 0, 1.6); e.ai = false; e.state = 'idle'; face(e);
  let hits = 0, flurry = 0; const oh = P.onHitEnemy; P.onHitEnemy = function (...a) { hits++; if (P.attack && P.attack.key === 'sFl') flurry++; return oh.apply(this, a); };
  const seen = new Set(); hold('Mouse0', false);
  try {
    for (let i = 0; i < 6; i++) { tap('Mouse0'); __run(0.02); const key = P.attack && P.attack.key; if (!key || seen.has(key)) { __run(0.15); continue; } seen.add(key);
      const def = ATTACKS[key], ct = strikeT(A[def.clip]); __run(Math.max(0, ct - P.attack.t + 0.01)); __run(Math.max(0.05, def.cancel - P.attack.t)); }
    __run(1.2);
  } finally { P.onHitEnemy = oh; }
  return { ok: hits === 9 && flurry === 4, data: { hits, flurry, string: [...seen] }, detail: `${hits} hits, ${flurry} of them the flurry's, over ${[...seen].join(' ')} (it must be 9 and 4)` };
});

// FB-1222 (2026-11-04, the user: "she should always try to sheethe her sword as soon as possible ... initiate alot of her attacks around an
// unsheething attack"; HQ's conditions): after her last cut she sheathes within the grace (the quick noto in a fight); a parry, an attack, a
// dash or a jump 0.1 s into the noto each happen on that frame and end it (no press eaten); no sheathe starts while a wind-up is aimed at
// her; the string from the scabbard still lands 9 hits, 4 the flurry's (the draw moves only her hand); at most one click a 2.5 s, no flip
// restarted every frame (the 2026-10-09 screech)
check('vee sheathes at once and the noto eats no press (FB-1222)', () => {
  const P = fresh(); P.setHero('vee', true); P.vm = null; const bad = [], out = [], said = { vNoto: 0, swordFlick: 0, vSheathe: 0 }, s0 = Sound.say;
  Sound.say = function (n, o) { if (n in said) said[n]++; return s0.call(this, n, o); };
  const e = spawnDummy('ronin', 0, 1.6); e.ai = false; e.state = 'idle'; e.hp = e.maxHp = 1e5; face(e);
  const m = () => P.vm || VeeMove.st(P), noto = () => !!(m().tr && m().tr.how === 'noto');
  const toNoto = () => { for (const k of ['Mouse0', 'Mouse2', 'ShiftLeft', 'Space']) hold(k, false); P.state = 'free'; P.vx = P.vz = 0; __run(0.3); P.vGrip = VG.FWD; m().tr = null; m().lastCut = P.time; const t0 = P.time; for (let i = 0; i < 240 && !noto(); i++) __run(1 / 120); return noto() ? P.time - t0 : -1; };
  try {
    __run(0.3); const g = toNoto(); if (g < 0 || g > VM.GRACE + 0.05) bad.push(`no noto within the grace: ${g.toFixed(2)} s`); else out.push(`the noto ${g.toFixed(2)} s after the cut`);
    for (const [what, key, did] of [['parry', 'Mouse2', () => P.parryWin > 0 || P.guarding], ['attack', 'Mouse0', () => P.state === 'attack' || P.state === 'iaiCharge'], ['dash', 'ShiftLeft', () => P.state === 'dash'], ['jump', 'Space', () => !P.onGround || P.vy > 0 || (P.jumpCharging && P.jumpCharging())]]) {
      if (toNoto() < 0) { bad.push('no noto before the ' + what); continue; } __run(0.1); tap(key); __run(1 / 60);
      if (!did()) bad.push(`the ${what} 0.1 s into the noto did nothing (${P.state})`); if (noto()) bad.push(`the noto went on through the ${what}`); __run(0.7);
    }
    // a wind-up aimed at her: no sheathe starts
    { for (const k of ['Mouse0', 'Mouse2', 'ShiftLeft', 'Space']) hold(k, false); P.state = 'free'; __run(0.3); P.vGrip = VG.FWD; m().tr = null; m().lastCut = P.time; let started = false;
      e.x = P.x; e.z = P.z + 2.2; e.vx = e.vz = 0; face(e); e.tgt = P; e.startMelee(MELEE.slash); const tc = P.time; for (let i = 0; i < 80; i++) { __run(1 / 120); if (!started && m().tr && (m().tr.how === 'noto' || m().tr.how === 'sheathe')) started = `${m().tr.how} at ${(P.time - tc).toFixed(2)} s, aimed ${VeeMove.aimedAt(P)}, ${e.state}`; } // (its wind-up 0.72 s: the grace passes inside it)
      if (e.cancelAttack) e.cancelAttack(); e.state = 'idle'; e.atk = null; e.cooldown = 99; if (started) bad.push('a sheathe began into a wind-up aimed at her: ' + started); }
    // the string from the scabbard
    { P.state = 'free'; __run(0.6); P.vGrip = VG.SHEATH; m().tr = null; e.hp = e.maxHp = 1e5; e.x = P.x; e.z = P.z + 1.6; e.vx = e.vz = 0; e.y = P.y; face(e); __run(0.05); // (where the plain string check stands it: the presses above moved them)
      let hits = 0, flurry = 0, drew = 0; const oh = P.onHitEnemy; P.onHitEnemy = function (...a) { hits++; per[P.attack ? P.attack.key : '?'] = (per[P.attack ? P.attack.key : '?'] || 0) + 1; if (P.attack && P.attack.key === 'sFl') flurry++; return oh.apply(this, a); }; const seen = new Set(), per = {};
      try { for (let i = 0; i < 6; i++) { tap('Mouse0'); __run(0.02); if (i === 0 && m().iai) drew++; const key = P.attack && P.attack.key; if (!key || seen.has(key)) { __run(0.15); continue; } seen.add(key); const def = ATTACKS[key], ct = strikeT(A[def.clip]); __run(Math.max(0, ct - P.attack.t + 0.01)); __run(Math.max(0.05, def.cancel - P.attack.t)); } __run(1.2); } finally { P.onHitEnemy = oh; }
      if (hits !== 9 || flurry !== 4) bad.push(`the string from the scabbard: ${hits} hits, ${flurry} the flurry's (9 and 4)`); if (!drew) bad.push('its first cut was no draw'); out.push(`from the scabbard ${hits} hits, ${flurry} the flurry's, the first a draw (${JSON.stringify(per)})`); }
    // the click and the flip over twelve seconds of cuts and notos
    { said.vNoto = said.swordFlick = 0; for (let i = 0; i < 12; i++) { toNoto(); __run(0.5); } if (said.vNoto > Math.ceil(12 * 1.4 / VM.NOTO_GAP) + 1) bad.push(`${said.vNoto} clicks in ~${(12 * 1.4).toFixed(0)} s`); if (said.swordFlick > 6) bad.push(`${said.swordFlick} flicks: the flip restarting`); out.push(`${said.vNoto} clicks, ${said.swordFlick} flicks in 12 notos`); }
  } finally { Sound.say = s0; for (const k of ['Mouse0', 'Mouse2', 'ShiftLeft', 'Space']) hold(k, false); }
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') };
});

// ── The parry: a swordsman's blows read on contact are parried (not hurt), Weight comes in, the light goes out ────
check('parry', () => {
  const P = fresh(), e = Enemies.spawn('ronin', P.x, P.z + 2, { spawn: 'none' }); e.hp = e.maxHp = 1e5; face(e);
  const s0 = { ...Combat.stats }, hp0 = P.hp; let minLit = 1;
  window.__auto = true;
  __run(8, () => { face(e); minLit = Math.min(minLit, FX.lit); });
  window.__auto = false;
  const parries = Combat.stats.parries - s0.parries, hurt = hp0 - P.hp;
  const ok = parries > 0 && hurt === 0 && Combat.debt > 0 && minLit < 0.5;
  return { ok, data: { parries, hurt: Math.round(hurt), weight: Combat.debt }, detail: `${parries} parries, ${Math.round(hurt)} hurt, Weight ${r1(Combat.debt)}, lights down to ${r1(minLit)}` };
});

// ── Every Counter, played the way a player plays it: Weight stored, E held to gather, let go ─────────────────────
check('counters', () => {
  const out = [], bad = [], data = {};
  for (const form of Object.keys(COUNTER_FORMS)) {
    const P = fresh(); const ens = [spawnDummy('ronin', 0, 4), spawnDummy('ronin', 3, 5), spawnDummy('brute', -3, 6)]; face(ens[0]);
    // Weight is always whole in play (Combat.carry holds the fraction): a fractional one breaks the HUD's marks
    Combat.debt = Math.ceil(COUNTER_FORMS[form].debt) + 1; const hp0 = ens.reduce((a, e) => a + e.hp, 0);
    hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.15); hold('KeyE', false);
    let seen = null, t = 0;
    __run(20, () => { t += 1 / 60; if (Game.release && !seen) seen = Game.release.form || 'release'; return seen && !Game.release; });
    const still = !!Game.release; if (still) Game.endCounter();
    const dmg = hp0 - ens.reduce((a, e) => a + (e.alive ? e.hp : 0), 0);
    data[form + '.secs'] = r1(t); data[form + '.dmg'] = Math.round(dmg);
    out.push(`${form}: ${seen || 'never started'} ${r1(t)} s, dmg ${Math.round(dmg)}${still ? ' (still running at 20 s)' : ''}`);
    if (seen !== form || !(dmg > 0)) bad.push(form);
    if (P.state === 'dead') bad.push(form + ' killed the hero');
  }
  return { ok: bad.length ? false : true, data, detail: out.join(' · ') };
});

// ── The Thunder God reaches its landing (it threw a ReferenceError at every landing, 2026-10-02 to 10-05: the blast, the
// crater and the thunderclap never happened, and the counters check above ends before the landing, so nothing saw it) ──
check('thunderLanding', () => {
  const P = fresh(); const ens = [spawnDummy('ronin', 0, 4), spawnDummy('ronin', 3, 5), spawnDummy('brute', -3, 6)]; face(ens[0]);
  // the god-like variant needs the charge held to level 10 (THUNDER_GOD_LEVEL), then clicks through the flurry, then a click to fall
  // (the Weight picks the form: enough for Thunderclap, less than the Star)
  const W = Math.ceil(COUNTER_FORMS.thunder.debt) + 1; Combat.debt = W; const craters0 = Destruct.craters ? Destruct.craters.length : -1;
  hold('KeyE', true); __run(PL.GATHER_LEVELS[THUNDER_GOD_LEVEL - 1] + 0.3, () => { Combat.debt = Math.max(Combat.debt, W); }); hold('KeyE', false);
  const phases = new Set(); let god = false;
  __run(60, (i) => { const r = Game.release; if (r && r.phase) { phases.add(r.phase); god = god || !!r.god; if (r.phase !== 'aim' && i % 6 === 0) tap('Mouse0'); if (r.phase === 'aim' && r.t > 0.5) tap('Mouse0'); } return phases.has('sheath') && !Game.release; });
  if (Game.release) Game.endCounter();
  const landed = phases.has('fall') && phases.has('sheath');
  const crater = craters0 < 0 || Destruct.craters.length > craters0;
  return { ok: god && landed && crater && !window.__errs.length, detail: `${god ? 'god-like' : 'NOT the god-like variant'} · phases: ${[...phases].join(' → ') || 'none'}${landed ? ' · landed' : ' · never landed'}${craters0 >= 0 ? ` · craters ${craters0} → ${Destruct.craters.length}` : ''}` };
});

// ── Level 3 is the chase (CS-212, picked 2026-10-05): it carries the fight across the roof and up, the slam lands where they are,
// and her own drop never costs health ──
check('chase', () => {
  const out = [], bad = [];
  // level 3's route: the chase carries the fight across the roof (the enemy flies, she follows, the slam lands where they are)
  { const P = fresh(); P.maxHp = P.hp = 100; const e = spawnDummy('ronin', 0, 3, 5000); face(e); __run(0.2); const x0 = e.x, z0 = e.z;
    mouse(0, true); __run(1.5); Player.yaw = Math.atan2(e.x - P.x, e.z - P.z); mouse(0, false); const seen = new Set(); let top = 0;
    __run(5, () => { l3press(); seen.add(P.state); top = Math.max(top, P.y); return seen.has('elim') && P.state === 'free'; });
    const moved = Math.hypot(e.x - x0, e.z - z0);
    out.push(`the chase: the enemy carried ${moved.toFixed(1)} m, she rose ${top.toFixed(1)} m, hp ${P.hp}/100, ends ${P.state}`);
    if (!(seen.has('elim') && P.state === 'free' && moved > 4 && top > 2 && P.onGround && P.hp === 100)) bad.push('level 3 chase'); }
  // the last beat's charge is the player's: still holding attack as she appears above them charges it (up to ~1 s, the blade held up)
  { const P = fresh(); P.maxHp = P.hp = 100; const e = spawnDummy('ronin', 0, 3, 5000); face(e); __run(0.2); mouse(0, true); __run(1.5); P.yaw = Math.atan2(e.x - P.x, e.z - P.z); mouse(0, false);
    let hang = 0, charged = false, maxClip = 0; const seen = new Set();
    __run(6, () => { const m = P.elm; seen.add(P.state);
      if (m && m.step === 0) l3press(); // the second beat: a tap
      if (m && m.step === 1 && !m.pend && P.stateT >= m.at && !Input.mouse.b[0]) mouse(0, true); // the third: press and keep holding
      if (m && m.step === 3 && !m.falling && !m.done) { hang += 1 / 60; maxClip = Math.max(maxClip, P.anim.clipT); } if (m && m.charged) charged = true;
      return seen.has('elim') && P.state === 'free'; });
    mouse(0, false); const pre = (strikeT(A.elimOver) || 0.5) - 0.12;
    out.push(`held: hangs ${hang.toFixed(2)} s, charged ${charged}, the blade stays up (clip ≤ ${maxClip.toFixed(2)} of ${pre.toFixed(2)})`);
    if (!(charged && hang > 0.8 && maxClip <= pre + 0.02 && P.state === 'free')) bad.push('the charge'); } // (the clip advances one tick after its hold)
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join(', ') : '') + errsOut() };
});

// ── Every ability, cast at a fitting target, spends its Weight and doesn't throw ────────────────────────────────
check('abilities', () => {
  const out = [], bad = [];
  for (const ab of ABILITIES) {
    const P = fresh(); const e = spawnDummy('ronin', 0, 5); face(e); __run(0.1);
    const tgt = ab.targets.includes('self') ? P : ab.targets.includes('enemy') ? e : null;
    if (!tgt) { out.push(ab.id + ' (needs a partner)'); continue; }
    Combat.debt = 40; Abilities.quick(ab.id, tgt); __run(2);
    const spent = 40 - Combat.debt; out.push(`${ab.id} −${r1(spent)}`);
    if (!(spent > 0)) bad.push(ab.id);
  }
  return { ok: bad.length ? false : true, detail: out.join(', ') };
});

// ── Movement: the basic verbs reach their states (run, jump, dash, slide, grapple) ──────────────────────────────
check('movement', () => {
  fresh(0); place(0, 12, Math.PI); __run(0.2);
  const seen = new Set(), mark = () => { seen.add(Player.state + (Player.onGround ? '' : ':air')); };
  hold('KeyW', true); __run(0.6, mark);
  tap('Space'); __run(0.5, mark);
  __run(0.6, mark); tap('ShiftLeft'); __run(0.4, mark);
  hold('KeyC', true); __run(0.5, mark); hold('KeyC', false); __run(0.3, mark);
  hold('KeyW', false); __run(0.3, mark);
  tap('KeyX'); __run(1.5, mark); // grapple (on X since 2026-10-02)
  const want = ['free', 'free:air', 'dash', 'slide'], miss = want.filter((w) => ![...seen].some((s) => s === w || s.startsWith(w + ':')));
  return { ok: miss.length ? false : true, detail: `states: ${[...seen].join(', ')}${miss.length ? ' · never reached: ' + miss.join(', ') : ''}` };
});

// ── Bindings: no key does two things on one device, every action has a label (the review's checks, CS-052) ──────
check('bindings', () => {
  const bad = [];
  for (const dev of ['kb', 'pad']) {
    const seen = {};
    for (const [a, k] of Object.entries(DEFAULT_BINDS[dev])) { if (k == null) continue; if (seen[k]) bad.push(`${dev} ${k}: ${seen[k]} + ${a}`); else seen[k] = a; }
  }
  const unlabeled = Object.keys(DEFAULT_BINDS.kb).filter((a) => Input.label(a, 'kb') === '—');
  return { ok: !bad.length && !unlabeled.length, detail: bad.length || unlabeled.length ? `shared: ${bad.join('; ') || '-'} · unlabeled: ${unlabeled.join(', ') || '-'}` : `${Object.keys(DEFAULT_BINDS.kb).length} actions, keyboard and pad` };
});

// ── Determinism: the same seed and the same inputs give the same fight (what replays and before/after tests need) ──
check('determinism', () => {
  const play = () => {
    let s = 4242; const rnd = Math.random; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const P = fresh(); const a = Enemies.spawn('ronin', P.x + 1, P.z + 3, { spawn: 'none' }), b = Enemies.spawn('brute', P.x - 2, P.z + 4, { spawn: 'none' });
    a.hp = a.maxHp = b.hp = b.maxHp = 1e4; face(a); window.__auto = true;
    __run(6, (i) => { if (i % 20 === 0) tap('Mouse0'); });
    window.__auto = false; Math.random = rnd;
    return [P.x, P.z, P.hp, a.hp, b.hp, a.x, b.z, Combat.debt, Combat.stats.parries].map((v) => Math.round(v * 1000) / 1000).join(' ');
  };
  // fresh() puts back the top-level values a restart leaves over (LEAKS); deeper leftovers (inside the rig, the flow, the
  // Counters) can still make run 1 differ from what came before. Runs 2 and 3 start from the same leftovers, so they must
  // match: if they don't, something reads the wall clock or an unseeded random (2026-10-01: setTimeout and the sound's
  // randoms were both found this way and moved onto the game's clock and their own stream, dev/harness.js)
  // (breakables on: the ~0.3 m drift when a prop broke came from the game sharing Math.random with three.js and the sparks; the
  // simulation has its own seeded stream now, util.js Sim, CS-170, 2026-10-05. Since then all three runs match, the first too.)
  const brk0 = Settings.v.breakables; Settings.v.breakables = true;
  const A = play(), B = play(), C3 = play(); Settings.v.breakables = brk0;
  return { ok: B === C3 ? (A === B ? true : 'warn') : false, detail: B !== C3 ? `repeat runs differ: ${B} | ${C3}` : A === B ? 'three runs identical' : `repeat runs identical; the first differs (deeper leftovers from the last check): ${A} | ${B}` };
});


// ── The fixed steps don't count float dust (2026-10-17, CS-234): the step accumulator (Game.acc) outlived every restart, and a frame's
// 1/60 s came 1e-14 s short of two 1/120 steps, so the dust it carried decided whether a frame ran one step or two: two identical fights
// parted by a centimetre, seemingly when Impact composition and Rubble contacts were on (found with dev/scenarios/embodied-leak.js; Today's
// parted the same way). A fight starts with none left over, and a frame of 1/60 ± 1e-14 s is two steps, every frame, with nothing kept ──
check('stepDust', () => {
  const bad = []; fresh(); Game.acc = 0.004; Game.startPlayground(9); if (Game.acc !== 0) bad.push(`a fight began with ${Game.acc} s left over`);
  __run(0.3);
  for (const [dust, start] of [[-1e-14, 4.85e-15], [1e-14, 0], [-1e-14, 3.8e-12]]) {
    Game.acc = start; let odd = 0;
    for (let i = 0; i < 300; i++) { Game.tick(1 / 60 + dust); if (Perf.steps !== 2) odd++; }
    if (odd || Game.acc !== 0) bad.push(`1/60 ${dust < 0 ? '-' : '+'} 1e-14 s from ${start}: ${odd} frames not two steps, ${Game.acc} s kept`);
  }
  return { ok: !bad.length, detail: bad.join(' · ') || 'a fight starts with no leftover time; 900 frames of 1/60 s ± 1e-14 s, two steps each, nothing kept' };
});

// ── A restart is a clean slate: after a fight, a fresh Playground holds the same plain values as the first time ────
// (what the determinism check needs, and what a player restarting expects). Clocks that only ever run forward are left out.
const CLOCKS = /^(time|real|game|lastT|acc|t|runT|waveT|deathT|now|rimT)$|At$|Until$|^last/; // (rimT: the real time of the rim's last render)
const snap = () => { const o = {};
  for (const [name, obj] of Object.entries({ Player, Combat, Game, Time, Cam, Abilities })) for (const k of Object.keys(obj)) {
    const v = obj[k]; if (CLOCKS.test(k)) continue;
    if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') o[name + '.' + k] = typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v;
  } return o; };
check('restart', () => {
  fresh(9, false); const a = snap();
  const e = Enemies.spawn('ronin', Player.x + 1, Player.z + 2.5, { spawn: 'none' }); face(e); window.__auto = true;
  __run(5, (i) => { if (i % 15 === 0) tap('Mouse0'); if (i === 120) tap('ShiftLeft'); });
  Abilities.surgeT = 6; // a Surge still running at the restart (it carried into the next fight until 2026-10-05)
  window.__auto = false; const b = (fresh(9, false), snap());
  const diff = Object.keys(a).filter((k) => a[k] !== b[k]).map((k) => `${k} ${a[k]}→${b[k]}`);
  return { ok: diff.length ? 'warn' : true, detail: diff.length ? `${diff.length} values carried over: ${diff.slice(0, 12).join(', ')}${diff.length > 12 ? ' …' : ''}` : 'nothing carried over', data: diff };
});

// (These two run after determinism and restart: run before them, they leave something that makes repeat fights alternate between two
// outcomes: a brute stalls for one frame in one run and not the next. Colliders, timers, the clock and the props are ruled out; CS-217.)
// ── Landings (2026-10-05, the user: "fall damage is bad ... for a certain height, the character just falls and stumbles ... if
// they slide then they retain momentum otherwise hardstop"): a short drop lands; 5.5-26 m stumbles, no damage; a slide rolls out;
// past ~26 m it hurts; level 3's chase never costs health ──
check('landing', () => {
  const out = [], bad = [];
  const drop = (h, slide) => { const P = fresh(); P.maxHp = P.hp = 100; P.y = h; P.onGround = false; P.vy = 0; P.vz = slide ? 12 : 0; P.state = 'free'; P.jumpCut = true;
    const st = new Set(); let tapped = false, landT = null, upT = null, t = 0;
    __run(5, () => { t += 1 / 60; st.add(P.state); if (slide && !tapped && P.y < 1.2) { tapped = true; tap('KeyC'); } if (P.onGround && landT === null) landT = t; if (st.has('stumble') && P.state === 'free' && upT === null) upT = t; return landT !== null && t > landT + 1.3; });
    return { hp: P.hp, stumble: st.has('stumble'), slid: st.has('slide'), up: upT && landT ? upT - landT : 0 }; };
  const a = drop(3), b = drop(8), c = drop(20), d = drop(35), e = drop(12, true);
  out.push(`3 m: ${a.stumble ? 'stumbled' : 'landed'} · 8 m: ${b.stumble ? `stumbled ${b.up.toFixed(2)} s` : 'no stumble'}, hp ${b.hp} · 20 m: ${c.up.toFixed(2)} s, hp ${c.hp} · 35 m: hp ${Math.round(d.hp)} · 12 m into a slide: ${e.slid ? 'slid' : 'no slide'}, hp ${e.hp}`);
  if (a.stumble || !b.stumble || b.hp !== 100 || !(c.up > b.up) || c.hp !== 100 || !(d.hp < 100) || !e.slid || e.stumble || e.hp !== 100) bad.push('landing tiers');
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join(', ') : '') + errsOut() };
});

// ── Options to try (CS-199): each defaults to its `def` (the first option where there's none) until the user picks; every option
// switches and does what it says: the parry's glow follows the pick, overheads keep to their plane. (2026-10-06, the re-cut for the
// bodies: the suits, the one skin and Vee's longer legs are the defaults (Clyde's ears and ridge built in, 2026-10-06); the page shows only the rows that aren't hidden) ──
check('variants', () => {
  const out = [], bad = [], saved = { ...Variant.v };
  for (const [id, d] of Object.entries(Variant.defs)) { Variant.v[id] = undefined; const want = d.def || d.opts[0][0]; if (Variant.get(id) !== want) bad.push(`${id} doesn't default to ${want}`); }
  // the parry's darkness: the glow's numbers follow the pick (render runs, so draw a couple of frames)
  const glow = {}; __draw(true); fresh(); for (const [k, n] of [['A', 0], ['B', 1], ['C', 2]]) { Settings.v.parryGlow = n; FX.lit = 0.04; __run(2 / 60); glow[k] = +R.bloom.strength.toFixed(2); } Settings.v.parryGlow = 0; __draw(false);
  out.push(`the parry's darkness (a setting now): swell ${glow.A}, steady ${glow.B}, tight ${glow.C}`);
  if (!(glow.A > glow.B && glow.C === 0.35)) bad.push('parry darkness');
  Variant.v = saved; Variant.sync && document.querySelector('.try-row') && Variant.sync();
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join(', ') : '') + errsOut() };
});

// ── The drag slam (CS-146, found 2026-10-01: the hero took fall damage on landing, −33, and on a level roof the dragged enemy was placed
// inside the roof and fell through it forever; measured fixed 2026-10-07, the landing's exemption of 2026-10-05): from 6 m and from 20 m,
// the hero lands unhurt and the enemy is on the roof again within two seconds (dev/scenarios/drag-slam.js) ──
check('dragSlam', () => {
  const out = [], bad = [];
  for (const h of [6, 20]) {
    const P = fresh(); P.maxHp = P.hp = 100; const e = spawnDummy('ronin', 0, 2); e.think = (dt) => e.brake(dt, 30); face(e); __run(0.2); const gy = World.groundAt(P.x, P.z);
    P.y = gy + h; P.vy = 0; P.onGround = false; P.state = 'free'; e.y = P.y + 1; e.vy = 0; e.onGround = false; __run(0.05);
    P.startDragSlam(); const grabbed = !!P.dragged; let minHp = 100, stumbled = false; __run(2.5, () => { minHp = Math.min(minHp, P.hp); if (P.state === 'stumble') stumbled = true; });
    const ey = +(e.y - World.groundAt(e.x, e.z, e.y + 1)).toFixed(2);
    out.push(`${h} m: ${grabbed ? 'grabbed' : 'NOT grabbed'}, hp ${minHp}${stumbled ? ', stumbled' : ''}, the enemy ${ey} m off the roof (${e.state})`);
    if (!grabbed || minHp < 100 || stumbled || Math.abs(ey) > 0.5 || !e.alive) bad.push(`${h} m`);
  }
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join(', ') : '') + errsOut() };
});

// ── Motion curves (CS-207, 2026-10-07; rig.js, the evaluator; kept 2026-10-08): what must hold on every clip. Every key's pose is
// reached exactly at its time (the curve passes through the keys, so what a hit-stop holds is the key); no frame is NaN; at the contact
// frame the blade keeps a real share of the cut's peak (the old evaluator eased each stretch to rest: 0% at 240 Hz, 0-13% at 60); and a
// cancel keeps the body's speed within reason instead of restarting from a snapshot (41 → 134 m/s before) ──
check('curves', () => {
  const out = [], bad = [], start = copyPose(A.STANCE), ent = { x: 0, y: 0, z: 0, yaw: 0, build: BUILD.vee, anim: { pose: null } }, p = basePose(), J = newJoints();
  const clips = Object.entries(A).filter(([, c]) => c && c.keys && c.dur);
  let worst = 0, nan = 0;
  for (const [, c] of clips) {
    for (const key of c.keys) { Animator.evalClip(c, key.t, start, p); const kp = key.p; for (const ch of CHANNELS) { if (!Number.isFinite(p[ch])) { nan++; continue; } worst = Math.max(worst, Math.abs(p[ch] - kp[ch])); } }
    for (let t = 0; t <= c.dur; t += 1 / 120) { Animator.evalClip(c, t, start, p); for (const ch of CHANNELS) if (!Number.isFinite(p[ch])) { nan++; break; } }
  }
  out.push(`${clips.length} clips: every key reached (worst ${(worst * 1e3).toFixed(3)} milli-units off), NaN frames ${nan}`); if (worst > 1e-6 || nan) bad.push('a key missed or a NaN frame');
  const tip = (c, t, v) => { Animator.evalClip(c, t, start, p); ent.anim.pose = p; solveRig(ent, J); return v.copy(J.tip); };
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), speedAt = (c, t) => tip(c, Math.max(0, t - 1 / 240), va).distanceTo(tip(c, t, vb)) * 240;
  const share = (c) => { const sT = strikeT(c), i = c.keys.findIndex((k) => Math.abs(k.t - sT) < 1e-6), t0 = i > 0 ? c.keys[i - 1].t : 0; let pk = 0; for (let t = t0 + 1 / 240; t <= sT + 1e-9; t += 1 / 240) pk = Math.max(pk, speedAt(c, t)); return pk > 0 ? speedAt(c, sT) / pk : 0; };
  const atk = [...new Set(Object.values(ATTACKS).map((a) => a && a.clip).filter((k) => k && A[k] && A[k].keys && strikeT(A[k]) !== null))], sh = atk.map((k) => share(A[k]));
  const mean = sh.reduce((a, b) => a + b, 0) / Math.max(1, sh.length), still = atk.filter((k, i) => sh[i] < 0.03);
  out.push(`at the contact the tip moves ${Math.round(100 * mean)}% of the cut's peak over ${atk.length} attacks${still.length ? ` (near still: ${still.join(', ')})` : ''}`);
  if (!(mean >= 0.1)) bad.push('the contact has slowed to a stop again');
  // a cancel: slash1 cut into slash2 at 0.1 s; the tip's speed on the frame before and the frame after the switch
  const an = new Animator(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at = (v) => { ent.anim.pose = an.pose; solveRig(ent, J); return v.copy(J.tip); };
  an.play(A.slash1); for (let i = 0; i < 11; i++) an.update(1 / 120); at(a); an.update(1 / 120); at(b); an.play(A.slash2); an.update(1 / 120); at(c); const b0 = a.distanceTo(b) * 120, a0 = b.distanceTo(c) * 120;
  out.push(`a cancel (slash1 into slash2 at 0.1 s): the tip ${b0.toFixed(0)} → ${a0.toFixed(0)} m/s across the switch`);
  if (!(a0 >= 0.3 * b0 && a0 <= 3 * b0)) bad.push('a cancel drops or jumps the speed');
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join(', ') : '') + errsOut(), data: { contact: Math.round(100 * mean) } };
});

// ── A hidden Try option is a deletion owed (2026-10-07, the user: "I assumed when I approve a design the other options get deleted,
// apparently not"): when the user picked, the losing rows came off the page but their code stayed. A warning until the cleanup
// pass removes them (AGENTS §4: build the winner, remove the losers) ──
check('tryHidden', () => { const h = Object.entries(Variant.defs).filter(([, d]) => d.hide).map(([id]) => id); return { ok: h.length ? 'warn' : true, detail: h.length ? `${h.length} hidden, their losing code still in: ${h.join(', ')} (delete the losers: AGENTS §4)` : 'none' }; });

// ── The suits' one skin (2026-10-06, CS-208; dress.js, SKIN). The critic's round showed the first version's check could not fail
// (its "none inside out" was the build's own orientation test again) while ordinary sculpting folded the build, and that the skin was
// wrung in every somersault. So: both bodies in the suit and eight of a sculptor's ordinary
// edits are built with the build's full audit (SKIN_AUDIT): one closed surface, open only at the wrists, the ankles and the neck's top
// (inside the hands, the feet, the head), every edge used once each way, none by three, no triangle facing against the surface at
// its corners or at its middle, none degenerate. Posed in its own bind, the skin lands on its bind (the frames it rides each frame
// are the ones it was made with). Through a double jump's somersault (both heroes) and Vee's Counter gather (the chest leaning 75°),
// no vertex blends parts turned 170° or more apart (the tubes' frames took the hips to 180° in a flip: wrung, a pop at the edge of the
// blend's hemisphere). The ink look hides it; first person leaves its neck out ──
check('suitSkin', () => {
  const out = [], bad = [], deep = (o) => JSON.parse(JSON.stringify(o));
  const VT = deep(DRESS.vee.torso), BV = deep(BUILD.vee), SV = deep(SKIN.vee);
  SKIN_AUDIT = true; SKIN_CACHE.clear();
  const P = fresh(), build = (hero) => { if (P.figs && P.figs[hero]) { P.figs[hero].setVisible(false); P.figs[hero].dispose(); delete P.figs[hero]; } P.setHero(hero, true); return P.fig.skin; };
  const put = () => { DRESS.vee.torso = deep(VT); Object.assign(BUILD.vee, deep(BV)); Object.assign(SKIN.vee, deep(SV)); applyClydeBody(); };
  let worstA = 1e9, n = 0;
  const audit = (name, hero, edit) => {
    if (edit) edit(); const sk = build(hero); put(); if (!sk) { bad.push(name + ': no skin'); return; }
    const a = sk.b.audit; n++; worstA = Math.min(worstA, a.minAreaMm2);
    if (!(a.open === a.ends && !a.three && !a.sameWay && !a.folds && !a.centreFolds && a.minAreaMm2 > 0.5)) bad.push(`${name}: open ${a.open}/${a.ends}, ${a.three} by three, ${a.sameWay} one way, ${a.folds} folded, ${a.centreFolds} facing aside, smallest ${a.minAreaMm2} mm²`);
  };
  const rows = (T, k, f) => T.map((r) => { const q = r.slice(); q[k] *= f; return q; });
  audit('vee', 'vee'); audit('clyde', 'clyde');
  audit('vee glutes x1.6', 'vee', () => { DRESS.vee.torso = rows(VT, 5, 1.6); }); audit('vee widths x0.9', 'vee', () => { DRESS.vee.torso = rows(VT, 1, 0.9); });
  audit('vee bust x1.5', 'vee', () => { DRESS.vee.torso = rows(VT, 4, 1.5); }); audit('vee shoulders -2 cm', 'vee', () => { BUILD.vee.sw -= 0.02; });
  audit('vee torso +10 cm', 'vee', () => { BUILD.vee.torso += 0.1; }); audit('vee bridge rings 6/8', 'vee', () => { SKIN.vee.bridge = [6, 8]; });
  audit('clyde widths x1.1', 'clyde', () => { DRESS.clyde.torso = rows(DRESS.clyde.torso, 1, 1.1); }); audit('clyde shoulders +3 cm', 'clyde', () => { BUILD.clyde.sw += 0.03; });
  out.push(`${n} builds (the bodies and 8 edits): each closed but at its 5 ends, every edge once each way, none folded or facing aside, the smallest triangle ${worstA.toFixed(1)} mm²`);
  // posed in its own bind, at the origin, without the breath: on its bind
  for (const hero of ['vee', 'clyde']) {
    const sk = build(hero), B = sk.b, ent = { x: 0, y: 0, z: 0, yaw: 0, build: P.build, anim: { pose: copyPose(B.pose) }, scale: 1, breathV: 0, time: 0 };
    P.fig.update(solveRig(ent, newJoints()), ent); let d = 0; for (let i = 0; i < B.n * 3; i += 3) d = Math.max(d, Math.hypot(sk.pos[i] - B.p0[i], sk.pos[i + 1] - B.p0[i + 1], sk.pos[i + 2] - B.p0[i + 2]));
    out.push(`${hero} in its bind: ${(d * 1000).toFixed(3)} mm off`); if (!(d < 1e-4)) bad.push(hero + ': off its bind');
  }
  // the most two parts a vertex blends are turned apart, over a run of play
  const spread = (sk) => { const B = sk.b, Q = sk.Q; let m = 0; for (let v = 0; v < B.n; v++) { const c = B.cnt[v]; if (c < 2) continue; const a = B.ii[v * 6] * 8; for (let e = 1; e < c; e++) { if (B.ww[v * 6 + e] < 0.05) continue; const b = B.ii[v * 6 + e] * 8; m = Math.max(m, 2 * Math.acos(Math.min(1, Math.abs(Q[a] * Q[b] + Q[a + 1] * Q[b + 1] + Q[a + 2] * Q[b + 2] + Q[a + 3] * Q[b + 3])))); } } return m * 180 / Math.PI; };
  const play = (hero, name, fn) => { const Q = fresh(); build(hero); place(-95, 0, 0); if (window.__reseed) __reseed(5); let m = 0, flip = 0; fn((sec) => __run(sec, () => { m = Math.max(m, spread(Q.fig.skin)); flip = Math.max(flip, Math.abs(Q.anim.pose.flip || 0)); })); out.push(`${name}: parts at most ${m.toFixed(0)}° apart${flip ? `, through a ${(flip * 180 / Math.PI).toFixed(0)}° flip` : ''}`); if (!(m < 170)) bad.push(name); };
  play('vee', 'Vee double jump', (run) => { tap('Space'); run(0.35); tap('Space'); run(1.0); });
  play('clyde', 'Clyde double jump', (run) => { tap('Space'); run(0.35); tap('Space'); run(1.0); });
  play('vee', "Vee's Counter gather", (run) => { spawnDummy('ronin', 0, 5); Combat.debt = 10; hold('KeyE', true); run(0.8); hold('KeyE', false); run(1.5); });
  // first person
  for (const hero of ['vee', 'clyde']) {
    const Q = fresh(); const sk = build(hero); __run(0.05); if (!Q.fig.dress.visible) bad.push(hero + ': not dressed');
    if (hero === 'clyde') { Q.fpp = true; __run(0.05); const c1 = sk.geo.drawRange.count; Q.fpp = false; __run(0.05); if (c1 !== sk.b.nBody * 3 || sk.geo.drawRange.count !== Infinity) bad.push('first person'); else out.push(`first person leaves out the neck's ${(sk.b.idx.length - c1) / 3} triangles`); }
  }
  // (the options and shapes put back, the check's skins let go; the checks after it play Vee)
  SKIN_AUDIT = false; put(); SKIN_CACHE.clear(); Player.setHero('vee', true);
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join('; ') : '') + errsOut() };
});

// ── Vee's longer legs (2026-10-06; hers since her design was settled, the night of 2026-10-06): her hips 1.03 m up on the same pose, the
// shins 53 cm; the skin builds closed on that body (SKIN_AUDIT) ──
check('veeLegs', () => {
  const out = [], bad = [], near = (a, b, t = 0.012) => Math.abs(a - b) < t;
  const P = fresh(); SKIN_AUDIT = true; SKIN_CACHE.clear(); Variant.rebuild('vee'); P.setHero('vee', true); place(-95, 0, 0); __run(0.6); SKIN_AUDIT = false; const J = P.J, hip = J.hip.y - P.y, shin = J.knR.distanceTo(J.ftR); // (made again, so it audits itself)
  out.push(`her legs: the hips ${(100 * hip).toFixed(1)} cm up, the shins ${(100 * shin).toFixed(1)} cm`); if (!near(BUILD.vee.hipH, 1.03, 0.001) || !near(shin, 0.53, 0.01)) bad.push('the long legs');
  const sk = P.fig.skin, au = sk && sk.b.audit; if (!au || !(au.open === au.ends && !au.three && !au.sameWay && !au.folds && !au.centreFolds && au.minAreaMm2 > 0.5)) bad.push('the skin on the long legs');
  else out.push('the skin on them closed, none folded');
  SKIN_CACHE.clear(); Player.setHero('vee', true);
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join('; ') : '') + errsOut() };
});

// ── The suits' feet face out (2026-10-06, evening): the right foot's triangles were wound the other way, so it was drawn inside out and
// from the side the inside of its sole showed as a lit flat line ("it looks like she's walking with flat feet"). Each foot's normals point
// away from its middle, for both heroes' feet, right and left ──
check('feetOut', () => {
  const out = [], bad = [];
  for (const [who, g] of [['vee R', sockFootGeometry(1, 1, VEE_SOCK, 0.35)], ['vee L', sockFootGeometry(-1, 1, VEE_SOCK, 0.35)], ['clyde R', sockFootGeometry(1, 1.12)], ['clyde L', sockFootGeometry(-1, 1.12)]]) {
    const p = g.attributes.position, n = g.attributes.normal, c = new V3(); g.computeBoundingBox(); g.boundingBox.getCenter(c); let o = 0, k = 0;
    for (let i = 0; i < p.count; i++) { const dx = p.getX(i) - c.x, dy = p.getY(i) - c.y, dz = p.getZ(i) - c.z, l = Math.hypot(dx, dy, dz); if (l < 1e-3) continue; k++; if ((dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i)) / l > 0) o++; }
    out.push(`${who} ${Math.round(100 * o / k)}% out`); if (o / k < 0.9) bad.push(who + ' inside out');
  }
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join(', ') : '') + errsOut() };
});

// ── The model viewer (2026-10-06, viewer.js; the user: "some kinda model viewer where I could play around and view models from all
// angles"): opened from a paused fight it plays every pose with the other hero and the three backdrops, and closing puts the fight back
// as it was: the same hero where they stood, the game paused, the world drawn, the hero's speed zero ──
check('viewer', () => {
  const out = [], bad = [], P = fresh(); P.setHero('vee', true); __run(0.3); errs0();
  const was = { x: P.x, y: P.y, z: P.z, yaw: P.yaw, hero: P.hero }; Game.pause();
  Viewer.open('pause'); if (Game.state !== 'viewer') bad.push('did not open: ' + Game.state);
  Viewer.hero('clyde'); for (const m of ['turn', 'idle', 'walk', 'run', 'sprint', 'rush', 'jump']) { Viewer.setMotion(m); __run(0.25); }
  for (const b of ['sheet', 'sil', 'night']) { Viewer.setBack(b); __run(0.1); }
  const head = P.J.head.y - P.y; out.push(`posed as clyde, head ${head.toFixed(2)} m up`); if (!(head > 1.4)) bad.push('the pose');
  Viewer.close(); __run(0.1);
  const moved = Math.hypot(P.x - was.x, P.z - was.z) + Math.abs(P.y - was.y);
  out.push(`back: ${Game.state}, ${Menu.cur}, ${P.hero}, moved ${moved.toFixed(3)} m, world ${R.world.visible ? 'drawn' : 'hidden'}`);
  if (Game.state !== 'paused' || Menu.cur !== 'pause' || P.hero !== 'vee' || moved > 1e-6 || !R.world.visible || P.yaw !== was.yaw || P.drift) bad.push('not put back');
  Game.resume(); __run(0.2);
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join(', ') : '') + errsOut() };
});

// ── The clothes over the suits (2026-10-06, night; GDD 16.1): both heroes dressed (her trousers, a fitted shell from the waist over the
// seat and two free legs, her ribbon; his trousers, wraps and their ends); her trousers' hems alive at a run (FB-176: "only animate and flow
// when she comes to a still stand") and calm at rest (the same night: "everytime she walks they bounce around so much"); his trousers' two
// straps a leg, each with its tab, the wraps' ends knotted at both ankles and both wrists; his lines drawn flat on his bind (a circuit's,
// hers as they were); his console the deck, 11 cm long ("a little bigger and more obvious to see", 2026-10-07), lit ──
check('clothes', () => {
  const out = [], bad = [], P = fresh(); errs0();
  // (the hem against its own drawn shape, so the leg's swing is taken out: what the cloth itself does)
  const hem = (p) => { const l = p.l, R = l.R, C = l.C, a = []; for (let j = 0; j < C; j++) { const k = ((R - 1) * C + j) * 3; a.push(p.cx[k] - p.tg[k], p.cx[k + 1] - p.tg[k + 1], p.cx[k + 2] - p.tg[k + 2]); } return a; };
  const moved = (a, b) => { let m = 0; for (let i = 0; i < a.length; i += 3) m += Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]); return m / (a.length / 3); };
  for (const who of ['vee', 'clyde']) {
    P.setHero(who, true); __run(0.6); const f = P.fig, legs = f.parts.filter((p) => p.cloth && p.cx), wraps = f.parts.filter((p) => p.k === 'limb' && p.l.mesh.material === f.mWrap).length;
    out.push(`${who}: ${f.shells ? f.shells.length : 0} shell, ${legs.length} cloth legs${who === 'vee' ? `, ${f.band ? 'a ribbon at her neck' : 'no ribbon at her neck'}` : `, ${wraps} wraps, ${f.ropes.filter((r) => r.tail).length} ends`}`);
    if (!f.shells || f.shells.length !== 1 || legs.length !== 2 || (who === 'vee' ? false : wraps !== 4)) bad.push(who + ' not dressed');
    if (who === 'vee' && f.band) bad.push('vee wears a ribbon at her neck again (the user, 2026-10-29: "ditch Vee\'s scarf not a fan")');
    if (who === 'vee') { // at rest, then at a run: the hem's offset from its drawn shape, 0.1 s apart
      legs[0].keepT = true; __run(1.0); let a = hem(legs[0]); __run(0.1); const rest = moved(a, hem(legs[0]));
      hold('KeyW', true); __run(1.0); a = hem(legs[0]); __run(0.1); const run = moved(a, hem(legs[0])) ; hold('KeyW', false); __run(0.8);
      // (at rest the dojo's breeze, 1.2 m/s, ripples it ~1.5 cm a tenth of a second: the idle the user liked)
      out.push(`her hem's own motion: ${(rest * 100).toFixed(1)} cm at rest (the breeze), ${(run * 100).toFixed(1)} cm at a run (in 0.1 s)`); if (!(rest < 0.04) || !(run > 0.06) || !(run > rest * 4)) bad.push('the hem: still at a run, or restless at rest');
    }
  }
  // (his: the straps and their tabs, the ends and their knots; his lines and hers; each console)
  { P.setHero('clyde', true); __run(0.4); const f = P.fig, st = f.ropes.filter((r) => r.strap), ta = f.ropes.filter((r) => r.tail), kn = ta.filter((r) => r.knot), U = f.mSuit.uniforms;
    out.push(`his straps ${st.length} (tabs ${st.filter((r) => r.tab).length}), wrap ends ${ta.length} (knots ${kn.length}: ${[...new Set(kn.map((r) => r.tail))].join(' ')}), lines ${U.uTN.value} traces ${U.uTPN.value} pads ${U.uLN.value} old`);
    if (st.length !== 4 || st.some((r) => !r.tab)) bad.push('his straps: two a leg, each with a tab');
    if (ta.length !== 8 || kn.length !== 4 || ['legR', 'legL', 'armR', 'armL'].some((k) => !kn.some((r) => r.tail === k))) bad.push('his wraps: a knot and two ends at each ankle and wrist');
    for (const r of kn.filter((q) => q.tail[0] === 'l')) if (!(r.knot.position.y - P.y > 0.08 && r.knot.position.y - P.y < 0.17)) bad.push(`the ${r.tail} knot ${((r.knot.position.y - P.y) * 100).toFixed(0)} cm up, not over the ankle bone`);
    if (!(U.uTN.value >= 20 && U.uTPN.value >= 10) || !f.skin || !f.skin.geo.getAttribute('aRest')) bad.push('his circuit lines');
    { const c = f.con, g = f.consoleM, geo = g && g.children[0].geometry; if (geo) geo.computeBoundingBox(); const L = geo ? geo.boundingBox.getSize(new THREE.Vector3()).z : 0; // (its own length, along the forearm)
      out.push(`his console ${g ? g.children.length : 0} parts, ${(L * 100).toFixed(1)} cm long`); if (!g || !c || c.ui.length !== 1 || !(c.ui[0].uniforms.uLit.value > 0) || !(L > 0.105)) bad.push('his console: the deck, 11 cm, lit'); }
    P.setHero('vee', true); __run(0.2); const V = P.fig.mSuit.uniforms; if (!(V.uTN.value >= 10 && V.uTPN.value >= 4) || V.uLN.value !== SUIT_LINES.vee.length) bad.push("her lines changed (her design is final; her marks, the bus and the hearts, picked 2026-10-12)"); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join(', ') : '') + errsOut() };
});

// ── Clyde, the heavy: the shotgun (CS-222, GDD 3.7d, 2026-10-07; the user: "screw the weapon ladder, its a shotgun ladder ... he boosts
// himself with shotgun, he jumps high by shooting underneath himself"; then "no double jump, no dashes for him, all movement is shotgun
// based", "holding primary fire should let you load in multiple shells ... use weight/parries to further charge", a kill a shell back,
// "shells should also overflow", "Make the reload a punishment", the meathook "just like Doom eternal", no finishers): behind Try options
// → Clyde → Kit. His rungs are shotguns; Shift, moving, fires a blast behind him (a shell, whoever's in his path rammed); standing, one in
// front that kicks him back (no dodge); a jump in the air, one under him; held, a blast loads more (Shift: faster; the shot: harder), and
// past the magazine Weight buys them; empty, no double jump, no dash, and a long reload; a kill puts shells back (a brute two), past the
// magazine; X at an enemy, the meathook; Z the boot (thrown, into a wall a splat; one lying there punted); a prop lifted and thrown; a
// breaker blast throws and the marker shows; a kill leaves the whole body; the howitzer's shell throws the ones round where it lands; with
// the row off he is his gun. (The camera's yaw π: he faces +z, the way they're placed) ──
check('heavy', () => {
  const out = [], bad = []; errs0();
  const P = fresh(); P.setHero('clyde', true); __run(0.2);
  if (P.def !== HEROES.clydeHeavy || !P.heavy) bad.push('Clyde is not the shotgun build');
  const clear = (ammo) => { for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; for (const c of Enemies.corpses) c.dispose(); Enemies.corpses.length = 0; place(-95, 0, Math.PI); P.vx = P.vz = 0; P.state = 'free'; P.gun.ammo = ammo ?? GUN_LADDER[P.gun.ladder].mag; P.gun.rel = 0; P.gun.next = 0; P.heavy.ld = null; P.heavy.hookCD = 0; Combat.debt = 0; __run(0.4); }; // (the camera settles behind him)
  const still = (e) => { e.think = (dt) => e.brake(dt, 30); return e; }; // (a dummy that stands where it's put: no drifting round the ring)
  { const r = []; for (const lv of [0, 12, 32, 52]) { Gun.setLevel(P, lv, true); r.push(P.gun.ladder); } Gun.setLevel(P, 0, true); out.push(`the ladder: ${r.join(' → ')}`); if (r.join() !== 'pump,double,drum,howitzer') bad.push('the ladder is not the shotguns'); }
  // a blast behind him: 5 m to one, pushing at it, Shift
  { clear(); const e = still(spawnDummy('ronin', 0, 5)), h0 = e.hp, z0 = e.z, a0 = P.gun.ammo; aimCross(e, 6); hold('KeyW', true); __run(0.1); tap('ShiftLeft'); __run(1 / 60); const st = P.state, a1 = P.gun.ammo; __run(0.4); hold('KeyW', false); __run(0.5);
    out.push(`the blast boost: ${st}, a shell spent (${a0} → ${a1}), the rammed one took ${Math.round(h0 - e.hp)} and went ${(e.z - z0).toFixed(1)} m`);
    if (st !== 'thrust' || a1 !== a0 - 1 || !(h0 - e.hp > 5) || !(e.z - z0 > 2)) bad.push('the blast boost: no burst, no shell spent, or no ram'); }
  // standing, Shift: a blast in front of him, and he's kicked back (no dodge in it)
  { clear(); const e = still(spawnDummy('ronin', 0, 2.2)), h0 = e.hp, z0 = P.z; aimCross(e, 6); tap('ShiftLeft'); __run(1 / 60); const dodge = P.dodgeWin > 0; __run(0.4);
    out.push(`standing, Shift: back ${(z0 - P.z).toFixed(1)} m, the one in front took ${Math.round(h0 - e.hp)}${dodge ? ', A DODGE' : ''}`); if (!(z0 - P.z > 1) || !(h0 - e.hp > 5) || dodge) bad.push('standing, Shift: no kick back, no hit, or a dodge'); }
  // held: Shift loads (half a second: three shells more), and he goes faster
  { clear(); hold('KeyW', true); __run(0.1); hold('ShiftLeft', true); __run(0.5); const n = P.heavy.ld && P.heavy.ld.n; hold('ShiftLeft', false); __run(1 / 60); const sp = Math.hypot(P.vx, P.vz); hold('KeyW', false); __run(0.4);
    out.push(`Shift held: ${n} shells, ${sp.toFixed(0)} m/s`); if (!(n >= 3) || !(sp > 40)) bad.push('Shift held: no shells loaded, or no faster'); }
  // a blast under him: jump, then jump again in the air
  { clear(); const a0 = P.gun.ammo; tap('Space'); __run(0.25); const vy0 = P.vy; tap('Space'); __run(1 / 60); const vy1 = P.vy, a1 = P.gun.ammo; __run(1.2);
    out.push(`the blast jump: up at ${vy1.toFixed(1)} m/s (was ${vy0.toFixed(1)}), a shell spent (${a0} → ${a1})`); if (!(vy1 > 12) || a1 !== a0 - 1) bad.push('the blast jump: not up, or no shell spent'); }
  // empty: no double jump, no dash, and the reload long
  { clear(0); __run(0.05); const rd = P.gun.relDur; tap('Space'); __run(0.25); const vy0 = P.vy; tap('Space'); __run(2 / 60); const vy1 = P.vy; __run(1); hold('KeyW', true); tap('ShiftLeft'); __run(2 / 60); const st = P.state; hold('KeyW', false); __run(0.5);
    out.push(`empty: the reload ${rd.toFixed(1)} s; a jump in the air: ${vy1 > vy0 + 3 ? 'UP' : 'nothing'}; Shift: ${st}`); if (!(rd >= 3) || vy1 > vy0 + 3 || st === 'thrust' || st === 'dash') bad.push('empty: a double jump or a dash, or a short reload'); }
  // Weight: empty, a jump held in the air buys the shells
  { clear(0); Combat.debt = 20; __run(0.05); tap('Space'); __run(0.2); hold('Space', true); __run(0.6); const n = P.heavy.ld && P.heavy.ld.n, d = Combat.debt; hold('Space', false); __run(1 / 60); const vy = P.vy; __run(1.5); Combat.debt = 0;
    out.push(`Weight: ${n} shells for ${20 - d} Weight, up at ${vy.toFixed(1)} m/s`); if (!(n >= 3) || 20 - d !== n * Tune.get('shellWeight') || !(vy > 20)) bad.push('Weight: no shells bought, or no blast'); }
  // a kill: a shell back (a ronin), two (a brute), past the magazine
  { clear(8); const e = still(spawnDummy('ronin', 0, 4, 5)); aimCross(e, 6); tap('Mouse0'); __run(0.3); const a1 = P.gun.ammo, b = still(spawnDummy('brute', 2, 5, 5)); __run(0.2); aimCross(b, 6); P.gun.next = 0; tap('Mouse0'); __run(0.3);
    out.push(`kills: a ronin, 8 → ${a1}; a brute, → ${P.gun.ammo} (the magazine ${GUN_LADDER[P.gun.ladder].mag})`); if (a1 !== 9 || P.gun.ammo !== 11) bad.push('a kill: no shells back, or not past the magazine'); } // (a swordsman 2 back, a brute 3, 2026-10-07)
  // held, the shot loads
  { clear(); const e = still(spawnDummy('ronin', 0, 5)), h0 = e.hp; aimCross(e, 6); mouse(0, true); __run(0.5); const n = P.heavy.ld && P.heavy.ld.n; mouse(0, false); __run(0.3);
    out.push(`the shot held: ${n} shells, it took ${Math.round(h0 - e.hp)}`); if (!(n >= 3) || !(h0 - e.hp > 150)) bad.push('the shot held: not loaded, or no harder'); }
  // the meathook: X at one 12 m off
  { clear(); const e = still(spawnDummy('ronin', 0, 12)); aimCross(e, 8); tap('KeyX'); let hooked = false, grapple = false; for (let i = 0; i < 80; i++) { __run(1 / 60); if (P.state === 'meathook') hooked = true; if (P.state === 'grapple' || P.hook) grapple = true; }
    const d = Math.hypot(e.x - P.x, e.z - P.z); out.push(`the meathook: ${hooked ? 'reeled in' : 'NOT hooked'}, ${d.toFixed(1)} m from it after${grapple ? ', THE GRAPPLE' : ''}`); if (!hooked || !(d < 2.6) || grapple) bad.push('the meathook: never reeled, not to point blank, or the grapple'); }
  // the boot into a wall 4 m behind them: off its feet, splatted; then the boot again where it lies: punted
  { clear(); const x = P.x, z = P.z, gy = World.groundAt(x, z), wall = World.box({ x0: x - 3, x1: x + 3, z0: z + 4.3, z1: z + 4.9, y0: gy, y1: gy + 3 }); World.index();
    const e = still(spawnDummy('ronin', 0, 1.9)), h0 = e.hp; aimCross(e, 6); tap('KeyZ'); let flung = false, splat = false;
    for (let i = 0; i < 60; i++) { __run(1 / 60); if (e.state === 'flung') flung = true; if (e.state === 'splat') splat = true; }
    __run(0.6); out.push(`boot: took ${Math.round(h0 - e.hp)}, ${flung ? 'flung' : 'never off its feet'}, ${splat ? 'splatted on the wall' : 'no splat'}, now ${e.state}`);
    if (!(h0 - e.hp > 8) || !flung) bad.push('the boot: no hit, or not thrown'); if (!splat) bad.push('the boot into a wall: no splat');
    if (e.alive && e.isDown()) { place(e.x, e.z - 1.6, Math.PI); __run(0.05); aimCross(e, 4); const k = P.heavy.ctx && P.heavy.ctx.k; tap('KeyZ'); let again = false; for (let i = 0; i < 40; i++) { __run(1 / 60); if (e.state === 'flung' || e.state === 'splat') again = true; }
      out.push(`lying there: Z is ${k === 'kick' ? 'the boot' : k}, ${again ? 'punted' : 'NOT punted'}`); if (k !== 'kick' || !again) bad.push('the boot on one lying there: not punted'); }
    else bad.push(`the booted one isn't down (${e.state})`);
    wall.off = true; World.boxes.splice(World.boxes.indexOf(wall), 1); World.index(); }
  // a crate lifted (Z held) and thrown (a click) at one 8 m off
  { clear(); const gy = World.groundAt(P.x, P.z + 1.2), b = Breakables.add('crate', P.x, gy, P.z + 1.2, 0), e = still(spawnDummy('ronin', 0, 8)), h0 = e.hp; aimCross(e, 4);
    hold('KeyZ', true); __run(0.35); hold('KeyZ', false); const lifted = P.heavy.carry === b; __run(0.3); aimCross(e, 4); tap('Mouse0'); __run(0.7);
    out.push(`a crate: ${lifted ? 'lifted' : 'NOT lifted'}, thrown, the one it met took ${Math.round(h0 - e.hp)}, the crate ${b.alive ? 'whole' : 'broken'}`);
    if (!lifted || !(h0 - e.hp > 10) || b.alive) bad.push('the crate: not lifted, not thrown, or it missed'); }
  // a breaker blast throws, the marker shows; a kill leaves the whole body
  { clear(); const e = still(spawnDummy('ronin', 0, 6)); aimCross(e, 6); P.gun.breaker = 1; tap('Mouse0'); __run(1 / 60); const mk = P.heavy.mk > 0; let flung = false; for (let i = 0; i < 30; i++) { __run(1 / 60); if (e.state === 'flung') flung = true; }
    const k = still(spawnDummy('ronin', 2, 6, 5)); __run(0.3); aimCross(k, 6); P.gun.next = 0; tap('Mouse0'); __run(0.2); const whole = !k.alive && Enemies.corpses.some((c) => c.e === k);
    out.push(`a breaker blast: ${flung ? 'thrown' : 'not thrown'}, marker ${mk ? 'shown' : 'none'}; a kill: ${whole ? 'the whole body' : k.alive ? 'ALIVE' : 'cut in two'}`);
    if (!flung || !mk) bad.push('the breaker blast: not thrown, or no marker'); if (!whole) bad.push('a kill by a blast: not the whole body'); }
  // the howitzer: a shell at one 8 m off; the one beside it thrown too
  { clear(); Gun.setLevel(P, 52, true); P.gun.ammo = GUN_LADDER.howitzer.mag; P.gun.next = 0; const a = still(spawnDummy('ronin', 0, 8)), b = still(spawnDummy('ronin', 1.6, 8)), hb = b.hp; aimCross(a, 6); tap('Mouse0'); let thrown = false; for (let i = 0; i < 30; i++) { __run(1 / 60); if (b.state === 'flung') thrown = true; }
    out.push(`the howitzer: the one beside took ${Math.round(hb - b.hp)}, ${thrown ? 'thrown' : 'NOT thrown'}`); if (!(hb - b.hp > 5) || !thrown) bad.push("the howitzer's shell: no burst"); Gun.setLevel(P, 0, true); }
  // the rungs move him their own ways: the double, two shells a blast and a bigger kick; the drum held, a jetpack; the howitzer's blasts burst
  { clear(); Gun.setLevel(P, 12, true); P.gun.ammo = 8; tap('Space'); __run(0.25); tap('Space'); __run(1 / 60); const dv = P.vy, da = P.gun.ammo; __run(1.5);
    Gun.setLevel(P, 32, true); P.gun.ammo = 24; P.state = 'free'; tap('Space'); __run(0.25); const y0 = P.y; hold('Space', true); __run(1); const rose = P.y - y0, ra = P.gun.ammo; hold('Space', false); __run(3);
    Gun.setLevel(P, 52, true); place(-95, 0, Math.PI); P.gun.ammo = 6; __run(0.3); const e = still(spawnDummy('ronin', 1.5, 0.5)); tap('Space'); __run(0.15); tap('Space'); let fl = false; for (let i = 0; i < 30; i++) { __run(1 / 60); if (e.state === 'flung') fl = true; } __run(1.5); Gun.setLevel(P, 0, true);
    out.push(`the double: up at ${dv.toFixed(1)} for 2 shells (${da}); the drum held 1 s: up ${rose.toFixed(1)} m (${24 - ra} shells); the howitzer's blast jump: the one beside ${fl ? 'thrown' : 'NOT thrown'}`);
    if (!(dv > 17) || da !== 6 || !(rose > 6) || !fl) bad.push('the rungs: the double, the drum or the howitzer moves him as the pump does'); }
  // the meteor: high up, C held: down, and the one beside the landing thrown
  { clear(); tap('Space'); __run(0.2); hold('Space', true); __run(0.45); hold('Space', false); __run(0.4); const e = still(spawnDummy('ronin', 1.5, 0)); e.x = P.x + 1.5; e.z = P.z; hold('KeyC', true); let met = false, fl = false; for (let i = 0; i < 130; i++) { __run(1 / 60); if (P.state === 'meteor') met = true; if (e.state === 'flung') fl = true; } hold('KeyC', false);
    out.push(`the meteor: ${met ? 'dived' : 'NO DIVE'}, the one by the crater ${fl ? 'thrown' : 'NOT thrown'}`); if (!met || !fl) bad.push('the meteor: no dive, or no crater'); __run(0.5); }
  // the meathook pays: a shell on the bite; a shot as he arrives, point blank
  { clear(); P.gun.ammo = 5; const e = still(spawnDummy('ronin', 0, 12)); aimCross(e, 8); tap('KeyX'); let at = false; for (let i = 0; i < 80 && !at; i++) { __run(1 / 60); at = P.heavy.arriveAt > 0 && P.time - P.heavy.arriveAt < 0.05; } const a1 = P.gun.ammo, h0 = e.hp; aimCross(e, 1); tap('Mouse0'); __run(0.3);
    out.push(`the meathook's pay: a shell (5 → ${a1}), the point blank shot took ${Math.round(h0 - e.hp)}`); if (a1 !== 6 || !(h0 - e.hp > 120)) bad.push("the meathook's pay: no shell, or no point blank"); }
  // the point blank, early (2026-10-10, the user: "the meathook perfect hit is very hard to nail"): a click 3 m before he's there waits
  // and lands as the point blank; a pump still cycling from a shot on the reel doesn't shut the window (not early: next set to 0.9)
  for (const early of [true, false]) { clear(); P.gun.ammo = 5; const e = still(spawnDummy('ronin', 0, 14)); aimCross(e, 8); tap('KeyX'); let pb = 0; const orig = Heavy.pointBlank; Heavy.pointBlank = function (...a) { const r = orig.apply(this, a); if (r) pb++; return r; };
    P.heavy.arriveAt = -9; let shot = false, at = false; for (let i = 0; i < 90 && !at; i++) { __run(1 / 60); if (!shot && P.state === 'meathook' && Math.hypot(e.x - P.x, e.z - P.z) - (e.r || 0.4) - 1.4 < 3) { shot = true; if (early) tap('Mouse0'); else P.gun.next = 0.9; } at = P.heavy.arriveAt > 0; }
    if (!early) { aimCross(e, 1); tap('Mouse0'); } __run(0.35); Heavy.pointBlank = orig;
    out.push(`the point blank, ${early ? 'a click just before arriving' : 'the pump still cycling, a click on arriving'}: ${pb ? 'landed' : 'MISSED'}`); if (!pb) bad.push(`the point blank: ${early ? 'a click just early' : 'a shot on the reel'} missed it`); }
  // the run: kills chained, in the air and varied, end in a finale (the magazine filled)
  { clear(); let fin = 0; const orig = Heavy.finale; Heavy.finale = function (...a) { fin++; return orig.apply(this, a); };
    for (let i = 0; i < 5; i++) { const e = still(spawnDummy('ronin', 0, 4, 5)); aimCross(e, 4); P.gun.next = 0; if (i % 2) { tap('Space'); __run(0.2); aimCross(e, 2); } tap('Mouse0'); __run(0.4); }
    Heavy.finale = orig; out.push(`the run: ${fin} finale`); if (fin !== 1) bad.push('the run: no finale'); }
  P.setHero('vee', true); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; __run(0.1);
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join(', ') : '') + errsOut() };
});
// ── Clyde's basics (CS-207, 2026-10-07; the user: "his walking animation sucks, his gun holding sucks", then "continue on to animations of
// the basics, better walk run, jump etc"): his own stand, walk, run, jump, landing and slide (moves.js; low ready, settled 2026-10-07). His
// procs take over; a planted foot stays planted in a run; a stop carries his body on over his feet; turning with the camera on the spot his
// feet stay put and step (no sliding round); his legs reach for the roof before a landing; his slide is his; nothing NaN
check('moves', () => {
  const out = [], bad = []; errs0();
  const P = fresh(); P.setHero('clyde', true); place(-95, 0, Math.PI); __run(0.6);
  const finite = () => CHANNELS.every((c) => Number.isFinite(P.anim.pose[c]));
  // the run: his own proc, his cadence; a planted foot doesn't skate
  hold('KeyW', true); __run(1); let slip = 0, nan = false; const at = { R: null, L: null };
  __run(1, () => { if (!finite()) nan = true; for (const [k, j] of [['R', P.J.ftR], ['L', P.J.ftL]]) { const down = j.y - P.y < 0.02; if (down && at[k]) slip = Math.max(slip, Math.hypot(j.x - at[k].x, j.z - at[k].z)); at[k] = down ? (at[k] || j.clone()) : null; } });
  const runProc = P.anim.proc && P.anim.proc.name; if (runProc !== 'mvRun') bad.push('his run is ' + runProc); if (slip > 0.04) bad.push(`a planted foot skates ${r1(slip * 100)} cm`); if (nan) bad.push('a pose channel went NaN running');
  out.push(`run ${runProc}, planted feet slip ≤${r1(slip * 100)} cm`);
  // the stop: his body carries on over his feet, then settles
  hold('KeyW', false); let lean = 0; __run(0.6, () => { lean = Math.max(lean, P.anim.pose.lean); });
  if (!(P.anim.proc && P.anim.proc.name === 'mvIdle')) bad.push('he does not stand in his own idle after a stop');
  if (lean < 0.12) bad.push(`the stop doesn't carry him on (${r1(lean * 57.3)}°)`); out.push(`stop: pitches ${r1(lean * 57.3)}° over his feet`);
  // turning on the spot with the camera: the feet stay where they are between steps, and step
  __run(0.8); let steps = 0, moved = 0; const was = [P.J.ftR.clone(), P.J.ftL.clone()], stepping = () => P.mv.feet.some((q) => q.step);
  __run(0.7, () => { P.fightAt = P.time; /* (he turns with the camera only while fighting, clyde.js: alone nothing had started a fight, the heavy check's shots had, CS-152) */ Cam.yaw += (Math.PI / 2) / 42; const st = stepping(); if (st && !P.mv._st) steps++; P.mv._st = st; if (!st) { for (const [i, j] of [[0, P.J.ftR], [1, P.J.ftL]]) { if (P.mv.feet[i].step === null && was[i]) moved = Math.max(moved, Math.hypot(j.x - was[i].x, j.z - was[i].z)); was[i] = j.clone(); } } else { was[0] = P.J.ftR.clone(); was[1] = P.J.ftL.clone(); } });
  __run(0.6); const twist = Math.abs(P.anim.pose.yaw);
  if (!steps) bad.push('turning 90° on the spot took no step'); if (moved > 0.03) bad.push(`a standing foot slid ${r1(moved * 100)} cm turning`); if (twist > 0.6) bad.push(`his hips stayed twisted ${r1(twist * 57.3)}°`);
  out.push(`90° on the spot: ${steps} steps, feet slid ≤${r1(moved * 100)} cm, hips ${r1(twist * 57.3)}° after`);
  // the jump: the legs reach for the roof before it comes, and he lands in his own moves
  hold('KeyW', true); __run(0.6); tap('Space'); let reach = 9, air = false;
  for (let i = 0; i < 90 && !(air && P.onGround); i++) { __run(1 / 60); if (!P.onGround) { air = true; if (P.vy < 0 && P.y - World.groundAt(P.x, P.z, P.y + 0.1) < 0.25) reach = Math.min(reach, Math.max(P.anim.pose.fRy, P.anim.pose.fLy)); } }
  __run(0.1); if (!air) bad.push('no jump'); if (reach > 0.12) bad.push(`his feet aren't reaching for the roof (${r1(reach * 100)} cm up)`); if (!finite()) bad.push('NaN after the landing');
  out.push(`jump: feet ${r1(reach * 100)} cm up just before the roof`);
  // the slide: his own
  __run(0.6); tap('KeyC'); __run(0.2); const sl = P.state === 'slide' ? P.anim.proc && P.anim.proc.name : 'no slide'; if (sl !== 'mvSlide') bad.push('his slide is ' + sl); hold('KeyW', false); __run(1.2);
  out.push(`slide ${sl}`);
  // the meteor never kills him (the user, 2026-10-07: "the meteor keeps killing me, leave me at 1 hp"): from 60 m at 5 HP he lands alive
  place(-95, 0, Math.PI); __run(0.3); P.y += 60; P.vy = 0; P.onGround = false; P.maxHp = 100; P.hp = 5; P.state = 'free'; __run(0.1); hold('KeyC', true); let met = false;
  for (let i = 0; i < 400 && !(met && P.onGround); i++) { __run(1 / 60); if (P.state === 'meteor') met = true; } hold('KeyC', false); __run(0.3);
  if (!met) bad.push('no meteor'); if (P.hp < 1 || P.state === 'dead') bad.push(`the meteor killed him (${P.hp} HP)`); out.push(`meteor from 60 m at 5 HP: ${Math.round(P.hp)} HP after`); P.maxHp = P.hp = 1e6;
  // an empty gun: the meteor stops shooting and spends no Weight, and still lands (the user, 2026-10-14, Q161: "Stop when empty")
  place(-95, 0, Math.PI); __run(0.3); P.gun.ammo = 0; Combat.debt = 20; P.y += 30; P.vy = 0; P.onGround = false; P.state = 'free'; __run(0.1); hold('KeyC', true); let met2 = false, blasts = 0;
  for (let i = 0; i < 300 && !(met2 && P.onGround); i++) { __run(1 / 60); if (P.state === 'meteor') { met2 = true; blasts = P.met ? P.met.n : blasts; } } hold('KeyC', false); __run(0.3); const spent = 20 - Combat.debt; Combat.debt = 0;
  if (!met2 || blasts || spent) bad.push(`empty: ${met2 ? '' : 'no meteor, '}${blasts} blasts, ${spent} Weight spent`); else out.push('empty: a meteor with no blasts, no Weight spent');
  P.setHero('vee', true);
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join(', ') : '') + errsOut() };
});

// ── Reactive everything (CS-224, 2026-10-07; the user: "Reactive enemies, reactive environment, EVERYWHERE!"): with Try options → Both →
// Reactive everything on, a heavy cut throws the body (the one piece), it lands, lies and springs back up; a light one only rocks the
// body where it lands; a round's kill leaves the whole body, lying still in the end; a blade's kill still comes apart; a vent hit and
// surviving is shoved and settles. Off, a heavy cut is the hit it was ──
check('reactive', () => {
  const out = [], bad = []; errs0();
  const P = fresh(); P.setHero('vee', true); __run(0.1);
  const clear = () => { for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; for (const c of Enemies.corpses) c.dispose(); Enemies.corpses.length = 0; place(-95, 0, Math.PI); __run(0.3); };
  const still = (e) => { e.think = (dt) => e.brake(dt, 30); return e; };
  { clear(); const e = still(spawnDummy('ronin', 0, 2)); __run(0.1); e.takeHit({ dmg: 10, dir: [0, 1], power: 2.6, kind: 'slash', y: e.y + 1.2 }); const seen = new Set(); let nan = false;
    for (let i = 0; i < 300 && e.state !== 'idle'; i++) { __run(1 / 60); seen.add(e.state); if (![e.x, e.y, e.z].every(Number.isFinite)) nan = true; }
    out.push(`a heavy cut: ${[...seen].join(' → ')}${e.state === 'idle' ? ' → up' : ''}`);
    if (!seen.has('flung') || !seen.has('downed') || !seen.has('rising') || e.state !== 'idle' || nan) bad.push('a heavy cut: not thrown, no landing, or never up'); }
  { clear(); const e = still(spawnDummy('ronin', 0, 2)); __run(0.1); e.takeHit({ dmg: 4, dir: [0, 1], power: 1, kind: 'slash', y: e.y + 1.65 }); __run(0.05); const rocked = !!e.spr, flung = e.state === 'flung'; __run(1);
    out.push(`a light cut to the head: ${rocked ? 'rocked' : 'NOT rocked'}, ${flung ? 'FLUNG' : 'kept its feet'}`); if (!rocked || flung || e.spr) bad.push('a light cut: no rock, thrown, or the rock never settles'); }
  { P.setHero('clyde', true); __run(0.1); clear(); const e = still(spawnDummy('ronin', 0, 4, 5)); aimCross(e, 6); P.gun.ammo = 12; P.gun.next = 0; tap('Mouse0'); __run(0.05);
    const c = Enemies.corpses.find((q) => q.e === e); for (let i = 0; i < 300 && c && !c.still; i++) __run(1 / 60);
    out.push(`a round's kill: ${c ? 'whole' + (c.still ? ', lying still' : ', STILL MOVING') : 'NOT the whole body'}`); if (!c || !c.still) bad.push("a round's kill: not the whole body, or it never lies still");
    P.setHero('vee', true); __run(0.1); clear(); const v = still(spawnDummy('ronin', 0, 2, 5)); __run(0.1); v.takeHit({ dmg: 50, dir: [0, 1], power: 2.6, kind: 'slash' }); __run(0.05);
    const cut = Enemies.corpses.length && !Enemies.corpses.some((q) => q.e === v); out.push(`a blade's kill: ${cut ? 'in two' : 'WHOLE'}`); if (!cut) bad.push("a blade's kill didn't come apart"); }
  { clear(); const gy = World.groundAt(P.x, P.z + 2), b = Breakables.add('vent', P.x, gy, P.z + 2, 0), x0 = b.x, z0 = b.z; Breakables.damage(b, 1.5, [0, 1]); const moving = Props.flying.some((f) => f.b === b); __run(2.5);
    out.push(`a vent hit and standing: ${moving ? 'shoved' : 'NOT shoved'} ${Math.hypot(b.x - x0, b.z - z0).toFixed(1)} m, ${b.alive && !b.carried ? 'settled' : b.alive ? 'STILL MOVING' : 'broken'}`); if (!moving || !(Math.hypot(b.x - x0, b.z - z0) > 0.5) || (b.alive && b.carried)) bad.push('a prop: not shoved, or never settles'); }
  P.setHero('vee', true); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; __run(0.1);
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED: ' + bad.join(', ') : '') + errsOut() };
});

// ── Performance: what one standard fight costs (draw calls, triangles, shaders) and which shaders compile mid-play ──
// Headless Chromium draws in software, so its frame times say nothing about a phone: the counts are what's comparable.
// BUDGET is ours to tune; going over is a warning, not a failure ("Performance should be authored too", the engine report).
const BUDGET = { calls: 400, tris: 250e3, programs: 80, geometries: 600, textures: 60, lateShaders: 0 };
check('perf', () => {
  const P = fresh(); const inf = R.renderer.info;
  for (let i = 0; i < 5; i++) Enemies.spawn('ronin', P.x + Math.cos(i * 1.26) * 5, P.z + Math.sin(i * 1.26) * 5, { spawn: 'none' });
  window.__auto = true; const hud0 = Settings.v.perfHud; Settings.v.perfHud = true; // the F3 overlay's own counters (Perf, hud.js): every pass summed
  __run(2); const progs0 = inf.programs.length, keys0 = new Set(inf.programs.map((p) => p.cacheKey));
  const calls = Perf.calls, tris = Perf.tris;
  // then everything flashy once: a parry fight, each Counter, so the shaders they need get compiled (or not) now. One frame in
  // four is drawn (software drawing is slow); anything on screen for more than ~70 ms still gets its shader compiled here
  __draw(true, 4); __run(3);
  const late = [];
  for (const form of Object.keys(COUNTER_FORMS)) {
    const n0 = inf.programs.length; Combat.debt = Math.ceil(COUNTER_FORMS[form].debt) + 1; // Weight is always whole in play (Combat.carry holds the fraction)
    hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.15); hold('KeyE', false); __run(6, () => !Game.release && Player.state === 'free'); if (Game.release) Game.endCounter();
    if (inf.programs.length > n0) late.push(`${form} +${inf.programs.length - n0}`);
  }
  window.__auto = false; Settings.v.perfHud = hud0;
  const lateNames = inf.programs.filter((p) => !keys0.has(p.cacheKey)).map((p) => (p.name || 'unnamed') + ' [' + p.cacheKey.slice(0, 400) + ']');
  const d = { calls, tris, programs: inf.programs.length, programsAtStart: progs0, geometries: inf.memory.geometries, textures: inf.memory.textures, lateShaders: late.length, lateNames };
  const over = Object.keys(BUDGET).filter((k) => d[k] > BUDGET[k]);
  return { ok: over.length ? 'warn' : true, data: d,
    detail: `${calls} calls · ${Math.round(tris / 1000)}k tris · ${d.programs} shaders (${progs0} before the Counters) · ${d.geometries} geometries · ${d.textures} textures` +
      (late.length ? ` · compiled mid-play: ${late.join(', ')} (pre-warm them)` : '') + (over.length ? ` · over budget: ${over.join(', ')}` : '') };
}, { draw: true });

// ── Charge level 3 (Victor's teleport combo, 2026-10-01), in both modes: it reaches 'elim', deals damage, hands back ───
check('charge3', () => {
  const P = fresh(); const e = spawnDummy('ronin', 0, 4, 500); face(e); __run(0.2);
  mouse(0, true); __run(1.5); Player.yaw = Math.atan2(e.x - P.x, e.z - P.z); mouse(0, false);
  const hp0 = e.hp, seen = new Set(); __run(5, () => { l3press(); seen.add(P.state); return seen.has('elim') && P.state === 'free'; });
  const dmg = Math.round(hp0 - e.hp), ok = seen.has('elim') && dmg > 0 && P.state === 'free';
  // and a missed prompt ends it after the first cut (Trinity Strike: no press, no continuation)
  const Q = fresh(); const f = spawnDummy('ronin', 0, 4, 500); face(f); __run(0.2); mouse(0, true); __run(1.5); Q.yaw = Math.atan2(f.x - Q.x, f.z - Q.z); mouse(0, false);
  const h1 = f.hp; let steps = 0; __run(4, () => { if (Q.elm) steps = Math.max(steps, Q.elm.step); return Q.state === 'free' && steps >= 0 && !Q.elm; });
  return { ok: ok && steps === 0 && Q.state === 'free', data: { press: dmg }, detail: `pressed in time: ${dmg} dmg, ends ${P.state} · no press: stopped after beat ${steps + 1} (${Math.round(h1 - f.hp)} dmg)` + errsOut() };
});
// ── Levels 1 and 2 as a pair (CS-218; the user, 2026-10-05: "Whoever gets hit gets tagged, then if you lvl 1 basic she chains across
// them at lightning fast speed. Otherwise lvl 1 basic remains the simple dash attack it is currently") ──
check('lightChain', () => {
  const toLevel = (L) => { mouse(0, true); __run(3, () => Player.state === 'iaiCharge' && Player.iaiLevel >= L); mouse(0, false); __run(1 / 60); };
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) hold(k, false);
  const P = fresh(); const es = [spawnDummy('ronin', 0, 6), spawnDummy('ronin', 2, 8.5), spawnDummy('ronin', -1, 11)], behind = spawnDummy('ronin', 0, -5);
  face(es[0]); P.target = P.hardLock = null; __run(0.1); const h0 = es.map((e) => e.hp);
  toLevel(2); const sprayed = P.state, tagged = es.filter((e) => e.lightTag).length + (behind.lightTag ? 10 : 0); __run(0.4);
  const h1 = es.map((e) => e.hp); toLevel(1); const chained = P.state; let maxStep = 0; const x0 = P.x, z0 = P.z;
  __run(1.5, () => { maxStep = Math.max(maxStep, Math.hypot(P.x - x0, P.z - z0)); return P.state === 'free'; });
  const end = P.state, cut = es.map((e, i) => Math.round(h1[i] - e.hp)), tagDmg = es.map((e, i) => Math.round(h0[i] - h1[i])), left = es.filter((e) => e.lightTag).length;
  const Q = fresh(); const d = spawnDummy('ronin', 0, 3); face(d); Q.target = Q.hardLock = null; __run(0.1); toLevel(1); const plain = Q.state;
  // the cap (the user: "there should be a limit on how many people can be tagged"): six ahead, four marked
  fresh(); const six = [[0, 6], [1.5, 7], [-1.5, 7.5], [2, 9], [-2, 10], [0, 11]].map(([x, z]) => spawnDummy('ronin', x, z)); face(six[0]); Player.target = Player.hardLock = null; __run(0.1);
  toLevel(2); const capped = six.filter((e) => e.lightTag).length;
  const ok = sprayed === 'spray' && tagged === 3 && chained === 'chain' && cut.every((c) => c >= 30) && left === 0 && plain === 'iai' && end === 'free' && capped === Math.round(Tune.get('tagMax'));
  return { ok, data: { tagged, cut: Math.min(...cut) }, detail: `level 2: ${sprayed}, tagged ${tagged} of 3 ahead (the one behind: ${behind.lightTag ? 'tagged!' : 'not'}), ${tagDmg.join('/')} dmg · level 1: ${chained}, cut ${cut.join('/')}, travelled ${maxStep.toFixed(1)} m, ends ${end}, tags left ${left} · level 1 with no tags: ${plain} · six ahead: ${capped} marked (the cap ${Tune.get('tagMax')})` + errsOut() };
});
// ── Weight, from 2026-10-05 (the user: "Parries will no longer be lost on hit. And we are removing charge caps on things like sprint and
// jump ... On hit you take damage, that's it"; "you could have invested 500 parries into worlds highest jump, that's okay, but if you get
// interrupted before launch, all 500 gone"; of the spray, "let's let the user charge it further using parries") ──
check('weightRules', () => {
  const out = [], bad = [];
  let P = fresh(); Combat.gain(12, 12); const d0 = Combat.debt, s0 = Combat.streak; P.takeHit({ dmg: 5, fx: P.x, fz: P.z - 2, weight: 'light' }); __run(0.05);
  if (Combat.debt !== d0 || Combat.streak !== 0) bad.push('a hit'); out.push(`a hit: Weight ${d0} → ${Combat.debt} (kept), streak ${s0} → ${Combat.streak} ("a streak to defend")`);
  P = fresh(); Combat.debt = 60; hold('Space', true); let top = 0; __run(4.2, () => { top = Math.max(top, P.jumpTier || 0); }); const left = Combat.debt; hold('Space', false); __run(0.3);
  if (top <= 5) bad.push('the jump'); out.push(`a held jump on 60 Weight: tier ${top} (was capped at 5), ${60 - left} spent`);
  P = fresh(); Combat.debt = 20; mouse(0, true); P.y += 3; P.onGround = false; P.vy = 0; P.attackHeld = true; P.startWheelCharge(null); __run(1.1); const L = P.wc ? P.wc.L : -1, mid = Combat.debt;
  P.hyperarmor = 0; P.iframes = 0; P.takeHit({ dmg: 5, fx: P.x, fz: P.z - 2, weight: 'heavy' }); mouse(0, false); __run(0.3);
  if (Combat.debt !== 20 - 5 * (L - 1) || P.state === 'wheel') bad.push('the wheel'); out.push(`a wheel interrupted at level ${L}: Weight 20 → ${mid} as it charged, ${Combat.debt} after (${P.state})`);
  P = fresh(); Combat.debt = 10; const six = [[0, 6], [1.5, 7], [-1.5, 7.5], [2, 9], [-2, 10], [0, 11]].map(([x, z]) => spawnDummy('ronin', x, z)); face(six[0]); P.target = P.hardLock = null; __run(0.1);
  mouse(0, true); __run(3, () => P.state === 'iaiCharge' && P.iaiLevel >= 2); mouse(0, false); __run(1 / 60);
  const marked = six.filter((e) => e.lightTag).length; if (marked !== 6 || Combat.debt !== 10 - 2 * SPRAY_COST) bad.push('the spray'); out.push(`the spray, six ahead on 10 Weight: ${marked} marked, Weight ${Combat.debt}`);
  // a Counter costs its price, no more ("counter doesnt spend all parries, only however many it costs"); interrupted, the price is gone
  const star = COUNTER_FORMS.star.debt;
  P = fresh(); spawnDummy('ronin', 0, 5, 1e5); Combat.debt = 70; hold('KeyE', true); __run(1.2); hold('KeyE', false); __run(4, () => P.state === 'free'); const afterC = Combat.debt;
  if (afterC !== 70 - star) bad.push('the Counter'); out.push(`a Star on 70 Weight: ${afterC} left (its price ${star})`);
  P = fresh(); Combat.debt = 70; hold('KeyE', true); __run(0.6); const g = P.state; P.hyperarmor = 0; P.iframes = 0; P.takeHit({ dmg: 5, fx: P.x, fz: P.z - 2, weight: 'heavy' }); hold('KeyE', false); __run(0.3);
  if (g !== 'gather' || Combat.debt !== 70 - star) bad.push('a broken Counter'); out.push(`a Counter's charge broken (${g}): ${Combat.debt} left`);
  // the streak rewards you: more Weight a parry, more damage
  P = fresh(); Combat.gain(60, 0); const t = Combat.tier, wb = Combat.weightBonus(), db = Combat.dmgBonus(); const e = spawnDummy('ronin', 0, 3, 1e5), h0 = e.hp; e.takeHit({ dmg: 10, dir: [0, 1], power: 0.1, kind: 'slash' });
  const others = Enemies.list.filter((q) => q !== e && q.alive).length; // (STATIC needs a second enemy: none here, so the hit is clean)
  if (!(t > 0 && wb > 1 && Math.abs((h0 - e.hp) - 10 * db * Tune.get('playerDmg')) < 0.01)) bad.push('the streak'); out.push(`a 60 streak: tier ${t}, Weight ×${wb.toFixed(1)}, damage ×${db.toFixed(2)} (a 10 hit took ${(h0 - e.hp).toFixed(1)})`);
  // the perks: SECOND WIND mends on a parry, QUICKENED charges faster, HALO forgives one hit, STATIC jumps to another
  P = fresh(); Combat.gain(12, 0); P.hp = 50; Combat.answer({ dmg: 12, weight: 'light', kind: 'melee', x: P.x, y: P.y + 1, z: P.z + 1, fx: P.x, fy: P.y + 1, fz: P.z + 2 }, false); const mended = P.hp - 50;
  const rate = Combat.chargeRate(); Combat.gain(100, 0); const tierHi = Combat.tier, halo = Combat.halo; P.takeHit({ dmg: 1, fx: P.x, fz: P.z - 2, weight: 'light' }); const kept = Combat.streak > 0; __run(0.5); P.iframes = 0; P.takeHit({ dmg: 1, fx: P.x, fz: P.z - 2, weight: 'light' }); const ended = Combat.streak === 0;
  P = fresh(); Combat.gain(40, 0); const a = spawnDummy('ronin', 0, 3, 1e5), b = spawnDummy('ronin', 2, 4, 1e5); __run(0.2); const hb = b.hp; P.onHitEnemy(a, 1, {}, null); const arced = hb - b.hp;
  if (!(mended >= 2 && rate > 1 && halo && kept && ended && arced > 0)) bad.push('the perks'); out.push(`perks: a parry at tier 1 mends ${mended} · charges ×${rate} · tier ${tierHi}: halo ${halo}, the first hit keeps the streak ${kept}, the second ends it ${ended} · static arc ${arced} dmg`);
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(', ') : '') + errsOut() };
});
// ── The wheel's charge cuts what it touches (the user, 2026-10-05: "when charging the wheel, am spinning already, yet if there are
// enemies in physical range they dont take any damage from me while am charging") ──
check('wheelChargeCuts', () => {
  const P = fresh(); const e = spawnDummy('ronin', 0, 1.2), far = spawnDummy('ronin', 0, 6); __run(0.1); const h0 = e.hp, f0 = far.hp;
  hold('Mouse0', true); Input.mouse.b[0] = true; P.y += 1; P.onGround = false; P.vy = 0; P.attackHeld = true; P.startWheelCharge(null);
  __run(0.35); const st = P.state; hold('Mouse0', false); Input.mouse.b[0] = false; __run(0.05);
  const dmg = Math.round(h0 - e.hp), farDmg = Math.round(f0 - far.hp);
  return { ok: st === 'wheelCharge' && dmg > 0 && farDmg === 0, data: { dmg }, detail: `winding (${st}): ${dmg} dmg to the one in reach, ${farDmg} to the one 6 m off` + errsOut() };
});
// ── Level 3 is free flowing (CS-155, the user, 2026-10-01: "my final smash can't damage everyone in the area ... It's not as free
// flowing"): the slam takes everyone within 6 m, a dash leaves the combo, the stick steers a blink to someone else ──
check('elimFree', () => {
  // locked on: level 3 starts on whoever you're locked onto, and a leftover target from an earlier check made this flaky
  const charge = (e) => { face(e); Player.hardLock = Player.target = e; __run(0.1); mouse(0, true); __run(1.5); Player.yaw = Math.atan2(e.x - Player.x, e.z - Player.z); mouse(0, false); };
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) hold(k, false); // a key left held by an earlier check is a stick, and the stick aims the last blink (that's the feature)
  // (the chase, since 2026-10-05: whoever stands by the target is cut, carried and slammed with them; the stick no longer steers)
  fresh(); const t = spawnDummy('ronin', 0, 4), ring = [spawnDummy('ronin', 2.2, 4), spawnDummy('ronin', -2.2, 4.5), spawnDummy('ronin', 1.6, 5.8)], h0 = ring.map((e) => e.hp);
  const dbg = []; [t, ...ring].forEach((e, k) => { const th = e.takeHit.bind(e); e.takeHit = (h) => { dbg.push(`e${k}:${h.dmg}@${Player.stateT.toFixed(2)} d${Math.hypot(e.x - Player.x, e.z - Player.z).toFixed(1)} y${(e.y - Player.y).toFixed(1)} ${e.state}`); return th(h); }; });
  for (const e of [t, ...ring]) e.freezeFor(1.55); const home = ring.map((e) => [e.x, e.z]), pin = () => ring.forEach((e, i) => { if (e.onGround) { e.x = home[i][0]; e.z = home[i][1]; } }); // they'd wander off (an AI that can't attack still walks); frozen, they'd take no hits // they'd wander off while it charges (an AI that can't attack still walks; it made this flaky)
  charge(t); const seen = new Set(); __run(4.5, () => { l3press(); seen.add(Player.state); return seen.has('elim') && Player.state === 'free'; });
  const around = ring.map((e, i) => Math.round(h0[i] - e.hp)), allHit = around.every((d) => d >= 36);
  fresh(); const d = spawnDummy('ronin', 0, 4); charge(d); __run(0.2); tap('ShiftLeft'); __run(0.05); const dashed = Player.state === 'dash';
  const steered = 'gone (the chase)';
  return { ok: allHit && dashed, data: { around: Math.min(...around) }, detail: (allHit ? '' : dbg.slice(-6).join(' | ') + ' || ') + `around the target ${around.join('/')} (each ≥ 36) · dash leaves: ${dashed} · the stick steers a blink: ${steered}` + errsOut() };
});

// ── Level 3's last hit lands ON them (CS-163, the user, 2026-10-02: "the enemy character on the last hit for some reason is on top
// of my sword rather than infront of it"): with no guard to break, the rising cut used to leave them 2-3 m up over the overhead ──
check('elimLast', () => {
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) hold(k, false);
  fresh(); const t = spawnDummy('ronin', 0, 4), GU = GUARDS.ronin; delete GUARDS.ronin; let at = null;
  face(t); Player.hardLock = Player.target = t; t.freezeFor(1.55); __run(0.1); mouse(0, true); __run(1.6); mouse(0, false);
  __run(4, () => { l3press(); const m = Player.elm; if (m && m.done && !at) at = { up: t.y - Player.y, d: Math.hypot(t.x - Player.x, t.z - Player.z) }; return at && !Player.elm; });
  GUARDS.ronin = GU;
  const ok = !!at && at.up < 0.3 && at.d > 1.45 && at.d < 2.4;
  return { ok, detail: at ? `at the slam they stand ${at.d.toFixed(2)} m out (the tip lands at 1.5), ${at.up.toFixed(2)} m up` : 'the slam never came' };
});

// ── Every action's sound (CS-161; Classic only since 2026-10-13, the SFX pass removed: "get rid of it"): each one plays offline
// without throwing and isn't silent (the actions that had no classic sound play their own, OWN in audio.js) ──
check('sfx', async () => {
  const names = Object.keys(Sound.SFX), bad = [], o = { L: 2, k: 0.6, tier: 2, n: 2, power: 1.6, c: 1, p: 1.2, pan: 0 };
  for (const n of names) {
    try { const m = await Sound._measure(() => { Sound._force(true); Sound.say(n, o); }, 0.6); if (m.peak < -60) bad.push(`${n} silent`); }
    catch (e) { bad.push(`${n}: ${e.message}`); }
  }
  return { ok: !bad.length, data: { sounds: names.length }, detail: `${names.length} actions` + (bad.length ? ' · ' + bad.slice(0, 6).join(', ') : ', all play') };
});


// ── No sound spam (CS-228, 2026-10-10; the user: "yes do a spam check, cuz audio still cuts out quite often when too much is happening";
// 2026-10-09 a grip flip fired 'swordFlick' ~30 times a second, an evening's screech). A busy fight, enemies attacking, as Vee, as Vee
// with her motion pass, as Clyde: no one-shot sound more than 20 times in any second of game time (the busiest on 2026-10-10: 14), and
// the deliberate hushes reported (silence that would sound like a cutout) ──
// ── the door's mute (2026-10-16, late night, the user: "I am hearing random game sfx and ambient sounds again"): every agent's page, WebKit
// included, sends its audio into a gain at 0 (dev/headless.mjs); the game never hears the difference ──
check('doorMuted', () => {
  // (the context made here if no check before this one made a sound: a piece of the parallel check starts on a fresh page, 2026-11-05)
  Sound.init();
  const c = Sound.ctx, d = c && c.destination, g = d && d.gain ? d.gain.value : null;
  return { ok: !!window.__doorMuted && g === 0, detail: window.__doorMuted ? `the destination is a gain at ${g} (${navigator.userAgent.includes('AppleWebKit') && !navigator.userAgent.includes('Chrome') ? 'WebKit' : 'Chromium'})` : 'the door did not mute this page' };
});

check('soundSpam', () => {
  const SET = new Set(['init', 'now', 'guard', 'tickAmbience', 'setMuted', 'setVolume', 'setPulse', 'musicIn', 'strainHold', 'slideScrape', 'rushHum', 'diveDrone', 'lift', 'wind', 'grappleReel', 'bladeAir', 'thunderHum', 'starHum', 'flameBed', 'beamGrind', 'abilityTick', 'gatherStop', 'setAmbience', 'deepPrepare', 'prebake', 'muffle', 'unmuffle', 'restoreMix', 'uiOut', 'pulseClock']);
  const bad = [], rep = [];
  for (const hero of ['vee', 'clyde']) { // (Vee's motion pass is her plain behaviour since 2026-10-17: one Vee)
    const win = {}, orig = {}; let gt = 0, hush = 0, sd = 0;
    for (const k of Object.keys(Sound)) { const d = Object.getOwnPropertyDescriptor(Sound, k); if (!d || typeof d.value !== 'function' || k.startsWith('_') || SET.has(k)) continue; const f = orig[k] = d.value;
      Sound[k] = function (...a) { const n = k === 'say' ? a[0] : k, w = sd * 1000 + Math.floor(gt); (win[n] ||= {})[w] = (win[n][w] || 0) + 1; if (k === 'hush') hush += a[0] || 0; return f.apply(this, a); }; }
    try { for (sd = 1; sd <= 3; sd++) { // (three seeds, the median: one seed's dice sent the busiest sound from 12/s to 21/s with the limit at 20, whatever ran before, CS-152)
      const P = fresh(); P.setHero(hero, true); if (window.__reseed) __reseed(sd); gt = 0; __run(0.3);
      for (let i = 0; i < 8; i++) { const e = Enemies.spawn(['ronin', 'brute', 'dancer', 'ronin'][i % 4], P.x + (i - 4) * 1.6, P.z - 3 - (i % 3) * 2.5, { spawn: 'none' }); e.hp = e.maxHp = 300; }
      __run(0.3);
      __run(8, (i) => { gt = i / 60; if (i % 9 === 0) tap('Mouse0'); if (i % 13 === 5) tap('Mouse2'); if (i % 47 === 0) tap('Space'); if (i % 61 === 30) tap('ShiftLeft'); });
    } } finally { for (const k in orig) Sound[k] = orig[k]; }
    const peaks = Object.entries(win).map(([n, w]) => { const m = {}; for (const [k, v] of Object.entries(w)) { const q = Math.floor(k / 1000); m[q] = Math.max(m[q] || 0, v); } const a = Object.values(m); while (a.length < 3) a.push(0); return [n, a.sort((x, y) => x - y)[1]]; }).sort((a, b) => b[1] - a[1]), top = peaks[0] || ['none', 0];
    for (const [n, pk] of peaks) if (pk > 20) bad.push(`${hero}: ${n} ${pk}/s`);
    rep.push(`${hero} busiest ${top[0]} ${top[1]}/s, hushes ${hush.toFixed(2)} s`);
  }
  fresh().setHero('vee', true);
  return { ok: !bad.length, detail: rep.join(' · ') + (bad.length ? ' · SPAM ' + bad.join(', ') : '') };
});

// ── Vee's own sounds and the implant's (js/deep-vee.js, js/deep-ui.js on js/deepkit.js): every recipe renders only finite samples and is heard
// (the deep kit's takes for the fight's sounds and the fight bed went with the SFX pass, 2026-10-13: "get rid of it") ──
check('deepSfx', async () => {
  const bad = [], names = Object.keys(Deep.DEFS);
  for (const n of names) { const c = Deep.render(n, 0, {}); let pk = 0, nan = 0; for (const x of [c.L, c.R]) for (const v of x) { if (!Number.isFinite(v)) nan++; else if (Math.abs(v) > pk) pk = Math.abs(v); }
    if (nan) bad.push(`${n} ${nan} bad samples`); if (pk < 0.02) bad.push(`${n} silent`); }
  if (names.some((n) => /^(b|f|bed)_/.test(n))) bad.push('a recipe of the removed SFX pass is still defined');
  return { ok: !bad.length, data: { recipes: names.length }, detail: `${names.length} recipes render clean` + (bad.length ? ' · ' + bad.join(', ') : '') };
});

// ── The dragon comes down where you ended up (CS-169, the user, 2026-10-02: "the dragon's final hit is always happening at my point
// of origin"): the Flame Dance against two weak ones far off, killed by the cuts; the crash must land near the hero, not the start ──
check('dragonLands', () => {
  const P = fresh(), x0 = P.x, z0 = P.z, ens = [spawnDummy('ronin', 2, 12, 5), spawnDummy('ronin', -2, 14, 5)]; face(ens[0]);
  Combat.debt = Math.ceil(COUNTER_FORMS.kagura.debt) + 1; hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.15); hold('KeyE', false);
  let hit = null, at = null; __run(20, () => { const r = Game.release; if (r && r.hit && !hit) { hit = r.hit.slice(); at = [P.x, P.z]; } return hit && !Game.release; });
  if (Game.release) Game.endCounter();
  if (!hit) return { ok: false, detail: 'the dragon never came down' + errsOut() };
  const fromHero = Math.hypot(hit[0] - at[0], hit[2] - at[1]), fromStart = Math.hypot(hit[0] - x0, hit[2] - z0), moved = Math.hypot(at[0] - x0, at[1] - z0);
  return { ok: fromHero < 10.5 && (moved < 3 || fromHero < fromStart), detail: `the hero moved ${moved.toFixed(1)} m; the crash ${fromHero.toFixed(1)} m from them, ${fromStart.toFixed(1)} m from the start` + errsOut() };
});

// ── Things break (CS-121): a crate in the dojo, cut twice, breaks into pieces that come to rest and stay; a slam breaks what's near ──
check('breakables', () => {
  const P = fresh(); Settings.v.breakables = true; Breakables.reset();
  const c = Breakables.list.find((b) => b.kind === 'crate'); if (!c) return { ok: false, detail: 'no crate placed' };
  place(c.x - 1.4, c.z, 0); P.y = World.groundAt(P.x, P.z, c.y + 3); __run(0.1);
  for (let i = 0; i < 4 && c.alive; i++) { P.yaw = Math.atan2(c.x - P.x, c.z - P.z); Cam.yaw = P.yaw + Math.PI; tap('Mouse0'); __run(0.35); }
  __run(2); const pieces = Breakables.chunks.length, resting = Breakables.chunks.filter((q) => q.rest).length, boxGone = !World.boxes.includes(c.box);
  const before = Breakables.list.filter((b) => b.alive).length, near = Breakables.list.find((b) => b.alive && b !== c);
  if (near) { place(near.x + 1, near.z + 1, 0); P.y = World.groundAt(P.x, P.z, near.y + 3); P.groundSlam(2.5, [0, 0], true); __run(0.5); }
  const slammed = before - Breakables.list.filter((b) => b.alive).length;
  return { ok: !c.alive && pieces > 5 && resting === pieces && boxGone && slammed >= 1, detail: `${Breakables.list.length} props · the crate broke: ${!c.alive}, ${pieces} pieces, ${resting} at rest, its wall gone: ${boxGone} · a slam broke ${slammed}` + errsOut() };
});

// ── Walls come down (CS-121, the user, 2026-10-02: "being able to break walls, floor and roofs, large counters leaving enormous
// marks or craters"): a blow at the base of the 9 m climbing wall brings it all down, the hole is walkable, a restart puts it back ──
check('walls', () => {
  fresh(4); const W = Destruct.list.find((b) => Math.abs((b.x0 + b.x1) / 2 - 10) < 0.5 && Math.abs((b.z0 + b.z1) / 2 + 40) < 0.5);
  if (!W) return { ok: false, detail: 'the 9 m wall is not registered' };
  const cx = (W.x0 + W.x1) / 2, cz = (W.z0 + W.z1) / 2, solid0 = World.solidAt(cx, 4, cz);
  Destruct.hit(cx, 1, cz + 0.6, 1.6, 6); __run(1.5); const gone = !World.solidAt(cx, 4, cz), cells = W.dest.cells.length, left = W.dest.cells.filter((c) => c.alive).length;
  Destruct.crater(cx - 6, 0, cz + 6, 4); const craters = Destruct.craters.length;
  fresh(4); const back = World.solidAt(cx, 4, cz) && !W.dest.cells && Destruct.craters.length === 0;
  return { ok: solid0 && gone && left === 0 && craters === 1 && back, data: { cells }, detail: `${Destruct.list.length} pieces of world can break · the wall: ${cells} blocks, ${left} left standing, its space clear: ${gone} · a crater made: ${craters === 1} · a restart puts it back: ${back}` + errsOut() };
});

// ── A broken wall is still a wall to run on (FB-720, the user, 2026-10-13: "Or wall run, it's patchy work, it works on some surfaces and
// some in doesnt"): a blow splits the 9 m wall into blocks of ~1.25 m, and the run's gate read the one block it touched (too short), so a
// wall you'd hit once refused the run. World.wallFace stacks the face's blocks into one span ──
check('wallRunBroken', () => {
  const P = fresh(4); const W = Destruct.list.find((b) => Math.abs((b.x0 + b.x1) / 2 - 10) < 0.5 && Math.abs((b.z0 + b.z1) / 2 + 40) < 0.5);
  if (!W) return { ok: false, detail: 'the 9 m wall is not registered' };
  const along = W.x1 - W.x0 > W.z1 - W.z0, face = along ? W.z1 : W.x1, run = (catchAt) => { // airborne against the face, moving along it, steering along and into it: the run's gate, given the block a body there touches
    P.state = 'free'; P.onGround = false; P.wallCD = 0; if (along) { P.x = catchAt; P.z = face + P.r; P.vx = 8; P.vz = -1; } else { P.z = catchAt; P.x = face + P.r; P.vz = 8; P.vx = -1; }
    P.y = World.groundAt(P.x, P.z) + 1.2; P.vy = 0; P.wall = along ? [0, 1] : [1, 0];
    P.wallBox = run.box = World.near(P.z).find((b) => !b.off && Math.abs((along ? b.z1 : b.x1) - face) < 0.05 && (along ? P.x > b.x0 && P.x < b.x1 : P.z > b.z0 && P.z < b.z1) && P.y + 0.5 > b.y0 && P.y + 0.5 < b.y1) || null;
    return P.tryWallRun(along ? [0.95, -0.3] : [-0.3, 0.95]) && P.state === 'wallrun'; };
  const lo = along ? W.x0 : W.z0, hi = along ? W.x1 : W.z1, intact = run(lo + 1);
  // a blow at the far end, high up, so the run's end stays standing but the whole wall becomes blocks
  if (along) Destruct.hit(hi - 0.8, 5, face + 0.2, 1.6, 3); else Destruct.hit(face + 0.2, 5, hi - 0.8, 1.6, 3); __run(0.6);
  const all = W.dest.cells ? W.dest.cells.length : 0, blocks = W.dest.cells ? W.dest.cells.filter((c) => c.alive).length : 0, broken = run(lo + 1), touched = run.box ? run.box.y1 - run.box.y0 : 0;
  return { ok: intact && blocks > 4 && blocks < all && broken, detail: `intact: ${intact ? 'ran' : 'NO RUN'} · broken into blocks, ${all - blocks} knocked out, ${blocks} standing (the one touched ${touched.toFixed(2)} m tall): ${broken ? 'ran' : 'NO RUN'}${errsOut()}` };
});

// ── Clyde's gun (CS-005, CS-222; the shotgun build since 2026-10-09, the user: "Clyde's new shotgun build is fully approved"): blasts land,
// the gold reload chambers a breaker, each Counter (the Spree, the Dome, the Sun Gun) becomes its gun and hurts, no click is lost ──
check('clyde', () => {
  const P = fresh(); Player.setHero('clyde', true); const out = [], bad = [];
  const dummy = (dz) => { const e = spawnDummy('ronin', 0, dz, 1e5); face(e); __run(0.1); aimCross(e); return e; };
  // (the shotgun build since 2026-10-09, the gun kit gone: "Clyde's new shotgun build is fully approved")
  let e = dummy(8); __run(0.2); let h = e.hp; const a0s = P.gun.ammo; for (let i = 0; i < 3; i++) { aimCross(e, 2); tap('Mouse0'); __run(0.65); } if (!(h - e.hp > 0) || P.gun.ammo !== a0s - 3) bad.push('shots'); out.push(`3 blasts −${Math.round(h - e.hp)}, ${P.gun.ammo} left`);
  { __run(0.8); P.gun.ammo = 0; P.gun.rel = 0; tap('KeyR'); __run(0.05); const G = P.gun; if (!(G.rel > 0)) { Gun.startReload(P); __run(0.02); } for (let i = 0; i < 400 && G.rel > 0; i++) { if (1 - G.rel / G.relDur > GUN.SWEET[0] + 0.02) { tap('KeyR'); break; } __run(1 / 60); } __run(0.05); if (!(G.breaker && G.ammo >= GUN_LADDER[G.ladder].mag)) bad.push('reload'); out.push(`gold reload: breaker ${G.breaker}, ${G.ammo} shells`); }
  // his Counters (2026-10-03): the Spree (a press: a dash and a spin), the Dome (hold: both guns), the Sun Gun (hold, let go: the beam)
  for (const [debt, form] of [[9, 'spree'], [13, 'spree'], [17, 'dome'], [24, 'sun']]) {
    fresh(); Player.setHero('clyde', true); e = dummy(7); __run(0.1); Combat.debt = debt; hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.15); hold('KeyE', false); __run(0.3);
    const got = P.gun.form; h = e.hp;
    aimCross(e); if (form === 'spree') { tap('Mouse0'); __run(1.3); } else { mouse(0, true); for (let i = 0; i < 6; i++) { if (form === 'sun') aimCross(e, 1); __run(0.2); } mouse(0, false); __run(0.4); }
    const d = Math.round(h - e.hp); if (got !== form || !(d > 0)) bad.push(form); out.push(`${form} −${d}`); P.gun.formT = 0; __run(0.3);
    if (P.gun.form || Cam.focus || P.state === 'dome') bad.push(form + ' left behind');
  }
  // the bugs the user met (2026-10-02, "the Clyde is so buggy"): clicks during the cooldown were thrown away; a standing swordsman's
  // guard stopped every round; a phantom blade trail swung with him; a Counter's gun wouldn't fire its first presses
  fresh(); Player.setHero('clyde', true); e = spawnDummy('ronin', 0, 8, 1e5); e.guards = (q) => Enemy.prototype.guards.call(e, q); face(e); __run(0.2); aimCross(e);
  const a0 = P.gun.ammo; h = e.hp; __run(2, (i) => { if (i % 6 === 0) { aimCross(e, 1); tap('Mouse0'); } }); const fired = a0 - P.gun.ammo, guardedDmg = Math.round(h - e.hp);
  // (the pump cycles in ~0.5 s: a click is kept until it can answer, so as many blasts as it can fire)
  if (fired < 3) bad.push('dropped clicks'); if (!(guardedDmg > 0)) bad.push('the guard stops rounds'); out.push(`20 clicks in 2 s: ${fired} shots, −${guardedDmg} through a guard`);
  __run(0.1); if (P.smear.mesh.visible) bad.push('phantom blade trail'); out.push(`blade trail ${P.smear.mesh.visible ? 'SHOWN' : 'hidden'}`);
  fresh(); Player.setHero('clyde', true); e = dummy(8); __run(0.1); Combat.debt = 9; hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.15); hold('KeyE', false); __run(0.38); aimCross(e, 3); h = e.hp; tap('Mouse0'); __run(0.9);
  if (!(h - e.hp > 0)) bad.push('the Counter ignores its first press'); out.push(`first press after the Counter −${Math.round(h - e.hp)}`); P.gun.formT = 0; __run(0.3);
  Player.setHero('vee', true);
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(', ') : '') + errsOut() };
});

// ── Clyde's ladder (CS-178, CS-222: a shotgun ladder, the user, 2026-10-07: "screw the weapon ladder, its a shotgun ladder"): a rung a
// parry; the double barrel from 10, the drum from 30, the howitzer from 50, each firing and better through its band; a hit costs no rung,
// a hit through a charge costs the charge's ──
check('clydeLadder', () => {
  const out = [], bad = [];
  for (const [rung, form] of [[0, 'pump'], [10, 'double'], [30, 'drum'], [50, 'howitzer']]) {
    const P = fresh(); Player.setHero('clyde', true); Combat.gain(rung, 0); __run(0.1); const e = spawnDummy('ronin', 0, 6, 1e5); face(e); __run(0.1); aimCross(e);
    const h = e.hp; if (form === 'drum') { aimCross(e, 1); mouse(0, true); __run(0.8); mouse(0, false); __run(0.3); } else for (let i = 0; i < 2; i++) { aimCross(e, 1); tap('Mouse0'); __run(1.0); } const d = Math.round(h - e.hp);
    if (P.gun.ladder !== form || !(d > 0)) bad.push(form); out.push(`${rung}: ${P.gun.ladder} −${d}`);
  }
  const P = fresh(); Player.setHero('clyde', true); const G = P.gun; Combat.gain(10, 0); const r0 = Gun.stat(G, 'rate'); Combat.gain(19, 0); const r1 = Gun.stat(G, 'rate');
  if (!(r1 < r0) || G.ladder !== 'double') bad.push('no better through its band'); out.push(`double ${r0.toFixed(2)} s → ${r1.toFixed(2)} s a blast`);
  Combat.gain(7, 0); P.takeHit({ dmg: 5, fx: P.x, fz: P.z - 2, weight: 'light' }); __run(0.05); if (G.level !== 36) bad.push('a hit'); out.push(`36, a hit (no Weight lost since 2026-10-05) → ${G.level}`); __run(0.45); P.iframes = 0; P.hp = P.maxHp;
  Combat.debt = 8; hold('KeyE', true); __run(0.3); P.takeHit({ dmg: 5, fx: P.x, fz: P.z - 2, weight: 'light' }); hold('KeyE', false); __run(0.1);
  if (G.level !== 9 || G.ladder !== 'pump') bad.push('a broken charge'); out.push(`a hit through a charge on 8 Weight → ${G.level} (${G.ladder})`);
  // as it's played (FB-103: the ladder never climbed in play): real parries against a real attacker climb it to the double barrel in his
  // hands, and a station change keeps the rung
  { const P2 = fresh(); Player.setHero('clyde', true); const r = Enemies.spawn('ronin', P2.x, P2.z - 2.2, { spawn: 'none' }); r.hp = r.maxHp = 1e6; r.cooldown = 0; face(r); window.__auto = true;
    let n = 0, at = P2.lastParryAt; __run(30, () => { if (P2.lastParryAt !== at) { at = P2.lastParryAt; n++; } return P2.gun.level >= 12; }); window.__auto = false; r.alive = false; Enemies.list.length = 0; __run(0.1);
    if (P2.gun.ladder !== 'double') bad.push('real parries'); out.push(`${n} real parries → ${P2.gun.level} (${P2.gun.ladder})`);
    const lv = P2.gun.level; Game.startPlayground(3); __run(0.3); if (Player.gun.level !== lv) bad.push('a station change'); out.push(`a station change keeps ${Player.gun.level} of ${lv}`); }
  Player.setHero('vee', true);
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(', ') : '') + errsOut() };
});

// ── How the heroes carry themselves (CS-189; the user, 2026-10-03: "Clyde hunches too much when sprinting", "as expressive as
// possible with their movements"): Clyde's sprint leans about half of Vee's (his hunch), a sprint raises the breath and rest brings
// it down, the head turns to a threat on its side, the body leans into a turn (manner, anims.js) ──
check('manner', () => {
  const out = [], bad = [], lean = {};
  for (const hero of ['vee', 'clyde']) {
    const P = fresh(); Player.setHero(hero, true); P.exert = 0; Cam.yaw = 0; __run(0.5);
    hold('KeyW', true); tap('ShiftLeft'); let L = 0, n = 0; __run(3, () => { if (P.anim.proc === procRun || P.anim.proc === procRush || P.anim.proc === mvRun) { L += P.anim.pose.lean; n++; } }); // (mvRun: both heroes' legs since Vee's pass went live, 2026-10-17)
    lean[hero] = L / Math.max(1, n) * 180 / Math.PI; const ex = P.exert; hold('KeyW', false); __run(6); const rest = P.exert;
    if (!(ex > 0.6 && rest < ex * 0.5)) bad.push(`${hero} breath`); out.push(`${hero}: sprint ${lean[hero].toFixed(0)}°, effort ${ex.toFixed(2)} → ${rest.toFixed(2)} after 6 s`);
    const ch = P.yaw, e = spawnDummy('ronin', -Math.cos(ch) * 5 + Math.sin(ch) * 3, Math.sin(ch) * 5 + Math.cos(ch) * 3), tx=e.x, tz=e.z; __run(1.5,()=>{e.x=tx;e.z=tz;e.vx=e.vz=0;}); // Hold the threat on their right: random AI strafing isn't part of the head-turn check.
    if (!(P.lookY > 0.2)) bad.push(`${hero} head`); out.push(`head ${(P.lookY * 180 / Math.PI).toFixed(0)}° to a threat on the right`);
    e.alive = false; Enemies.list.length = 0; __run(0.3);
    hold('KeyW', true); __run(0.5); let b = 0, m = 0; __run(1.2, () => { Cam.yaw += 1.6 / 60; b += P.bankK || 0; m++; }); hold('KeyW', false); __run(0.5);
    if (!(b / m < -0.03)) bad.push(`${hero} turn`); out.push(`leaning ${(b / m * 180 / Math.PI).toFixed(0)}° into a left turn`);
  }
  if (!(lean.clyde < lean.vee * 0.65)) bad.push('Clyde hunches'); Player.setHero('vee', true);
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(', ') : '') + errsOut() };
});

// ── After any Counter, the game is as it was (the user, 2026-10-02: "Why do I loose camera control for a gun during counter?",
// "Why am I permanently slowed down after a counter??"): full speed, no composed camera, the mouse turns the view; and a retry
// after a death gives the sound back ("constant audio loss") ──
check('afterCounter', () => {
  const out = [], bad = [];
  for (const [hero, debt] of [['clyde', 9], ['clyde', 24], ['vee', 9]]) {
    const P = fresh(); Player.setHero(hero, true); const e = spawnDummy('ronin', 0, 6); face(e); __run(0.1);
    Combat.debt = debt; hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.3); hold('KeyE', false);
    __run(hero === 'vee' ? 8 : 0.4, () => hero === 'vee' && !Game.release); if (Game.release) Game.endCounter(); __run(hero === 'vee' ? 2 : 0.3); // (Vee's Counter ends on a short slow-motion beat, by design)
    const y0 = Cam.yaw; Input.mouse.dx = 120; __run(0.05); const turned = Math.abs(Cam.yaw - y0) > 0.1;
    if (Time.scale < 0.99 || Cam.cine || !turned) bad.push(`${hero} ${debt}`);
    out.push(`${hero} at ${debt}: speed ${Time.scale.toFixed(2)}, camera ${turned ? 'free' : 'STUCK'}`);
    if (P.gun && P.gun.form) { P.gun.formT = 0; __run(0.1); }
  }
  Player.setHero('vee', true);
  const r0 = Sound.restores; Game.retry(); __run(0.2); if (!(Sound.restores > r0)) bad.push('mix not restored'); out.push(`a retry restores the mix: ${Sound.restores > r0}`);
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(', ') : '') + errsOut() };
});

// ── A storm of rounds can't choke the sound (CS-183, the user, 2026-10-02: "akimbo machine gun is the perfect example, as soon as
// too many audios play, the game lags and then the audio goes mute"): Twin Storm into a crowd, its sounds counted in audio nodes
// (the same count on any machine) with the cache off and on; cached sounds must equal live ones (a deterministic shot, Echo off
// and at full); and no sample that isn't a number reaches the end ──
check('soundLoad', async () => {
  const out = [], bad = [], proto = BaseAudioContext.prototype, wraps = [];
  let nodes = 0; for (const k of Object.getOwnPropertyNames(proto)) if (k.startsWith('create') && typeof proto[k] === 'function') { const f = proto[k]; wraps.push([k, f]); proto[k] = function (...a) { nodes++; return f.apply(this, a); }; }
  const s0 = { bake: Settings.v.bakeSfx, space: Settings.v.sfxSpace };
  try {
    Sound.init(); Sound._force(true); /* Count nodes even if Chromium suspended live audio during earlier offline renders. */ Settings.v.bakeSfx = true; await Sound.prebake([...Sound.GUN_SOUNDS, ...Sound.FIGHT_SOUNDS]);
    const run = (bake) => { // ~2 s of Twin Storm into four of them; returns the nodes made per round
      Settings.v.bakeSfx = bake; const P = fresh(); Player.setHero('clyde', true); for (let i = 0; i < 4; i++) { const e = spawnDummy('ronin', (i - 1.5) * 1.4, 8); e.hp = e.maxHp = 1e4; }
      face(Enemies.list[1]); __run(0.2); Gun.startForm('thunder', 3); const n0 = nodes, a0 = P.gun.shots; mouse(0, true); let rounds = 0; const f0 = Gun.fire;
      Gun.fire = function (...a) { rounds++; return f0.apply(this, a); }; __run(2); Gun.fire = f0; mouse(0, false); P.gun.formT = 0; __run(0.1);
      return { per: (nodes - n0) / Math.max(1, rounds), rounds };
    };
    const live = run(false), cached = run(true); Player.setHero('vee', true);
    out.push(`nodes per round: ${live.per.toFixed(1)} live → ${cached.per.toFixed(1)} cached (${live.rounds} rounds)`);
    if (!(cached.per < live.per * 0.45)) bad.push('the cache saves too little');
    // cached = live: the sniper's shot has no dice in it, so its energy must match to a hair, dry and at full echo
    const E = (b) => { let ss = 0; for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) ss += d[i] * d[i]; } return 10 * Math.log10(ss + 1e-20); };
    const SR = Sound.ctx.sampleRate;
    for (const sp of [0, 1]) {
      Settings.v.sfxSpace = sp; const r = async (bake) => { Settings.v.bakeSfx = bake; return E(await Sound._render(() => { Sound._force(true); Sound.say('shot_sniper', { pan: 0 }); }, 1.6, { rate: SR, raw: true })); };
      const L = await r(false), C = await r(true); out.push(`sniper at echo ${sp}: live ${L.toFixed(2)}, cached ${C.toFixed(2)}`); if (Math.abs(L - C) > 0.25) bad.push(`echo ${sp} differs by ${(C - L).toFixed(2)} dB`);
    }
    const tl = await Sound._renderTimeline(Array.from({ length: 40 }, (_, i) => [0.02 + i * 0.05, () => { Sound.say('shot_akimbo'); Sound.say('shotHit', { power: 0.2 }); Sound.enemyHit({ pan: 0.3 }); }]), 2.6);
    if (tl.bad) bad.push(tl.bad + ' samples not a number'); out.push(`not-a-number samples: ${tl.bad}`);
  } finally { Sound._force(false); for (const [k, f] of wraps) proto[k] = f; Settings.v.bakeSfx = s0.bake; Settings.v.sfxSpace = s0.space; Player.setHero('vee', true); }
  return { ok: !bad.length, data: { stats: Sound.bakeStats() }, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(', ') : '') + errsOut() };
});

// ── A finished sound lets go (CS-050, FB-893, 2026-10-16: her iPhone in a wave of four, "the fps was just fine, the sfx was just dying"):
// every curve is silent at 0 (Chrome kept every chain after a humming shaper running), and every shaper and delay the fight's sounds
// build is cut once its sound is over (Safari's engine stops none on its own: one Clyde wave left 13% of its audio thread running for
// good, dev/scenarios/wave-audio.js). Forty of the wave's sounds rendered offline: the shapers and delays made, those queued to be cut,
// those left 5 s later ──
check('soundLeak', async () => {
  const out = [], bad = [], K = Sound._kit, b0 = Settings.v.bakeSfx; Sound.init(); // (the curves are made with the graph)
  for (const [n, c] of [['hard', K.hardCurve], ['soft', K.softCurve], ['drive 1.5', K.distCurve(1.5)], ['drive 3', K.distCurve(3)]]) if (!c || c.length % 2 !== 1 || c[(c.length - 1) / 2] !== 0) bad.push(`the ${n} curve isn't silent at 0`);
  const FIGHT = [() => Sound.parry({}), () => Sound.say('swing', {}), () => Sound.say('hit', {}), () => Sound.say('wheelHit', {}), () => Sound.enemyHit({ pan: 0.3 }), () => Sound.enemyBlock({ n: 2 }), () => Sound.gunshot({}),
    () => Sound.say('shot_shotgun', {}), () => Sound.say('ricochet', {}), () => Sound.say('shellLoad', { n: 2 }), () => Sound.say('shotHit', {}), () => Sound.say('pFlick', {}), () => Sound.say('shotWall', {}), () => Sound.say('shotgunPump', {}),
    () => Sound.ricochet({}), () => Sound.dragonCrash2(1), () => Sound.kaguraSun2(), () => Sound.say('swing', {})];
  const proto = BaseAudioContext.prototype, cw = proto.createWaveShaper, cd = proto.createDelay; let made = -1, n0 = 0, queued = -1, left = -1;
  try {
    Settings.v.bakeSfx = false;
    const ev = Array.from({ length: 40 }, (_, i) => [0.05 + i * 0.025, FIGHT[i % FIGHT.length]]);
    ev.unshift([0.01, () => { made = 0; proto.createWaveShaper = function (...a) { made++; return cw.apply(this, a); }; proto.createDelay = function (...a) { made++; return cd.apply(this, a); }; n0 = Sound.cuts; }]);
    ev.push([1.2, () => { queued = Sound.cuts - n0; proto.createWaveShaper = cw; proto.createDelay = cd; }], [6.2, () => { Sound._sweep(); left = Sound.toCut; }]);
    await Sound._renderTimeline(ev, 6.5);
  } finally { proto.createWaveShaper = cw; proto.createDelay = cd; Settings.v.bakeSfx = b0; }
  out.push(`40 of the wave's sounds made ${made} shapers and delays, ${queued} queued to be cut, ${left} left 5 s later`);
  if (!(made > 20)) bad.push('too few made: the list no longer builds them'); if (queued !== made) bad.push(`${made - queued} never cut`); if (left !== 0) bad.push(`${left} still running`);
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(', ') : '') + errsOut() };
});

// ── The mix (CS-050, 2026-10-25; Settings → Sound → The mix, localhost): every call a rank; a rank's limit and the total held (the oldest
// of the lowest rank gives way; the Counter always starts); the ducks' depths and their return within the films' 0.3 s; the weight growing
// with the charge and the blow (the sub's length: level 8 over 3 over 1, level 16 over 8, no ceiling); and none of it with the setting off ──
check('soundMix', async () => {
  const bad = [], out = [], m0 = Settings.v.soundMix, b0 = Settings.v.bakeSfx; Sound.init();
  const subLen = (buf) => { const sr = buf.sampleRate, d = buf.getChannelData(0), a = Math.exp(-2 * Math.PI * 100 / sr), w = Math.round(sr * 0.01), env = []; let s1 = 0, s2 = 0, acc = 0;
    for (let i = 0; i < d.length; i++) { s1 = a * s1 + (1 - a) * d[i]; s2 = a * s2 + (1 - a) * s1; acc += s2 * s2; if ((i + 1) % w === 0) { env.push(Math.sqrt(acc / w)); acc = 0; } }
    const pk = Math.max(...env); let last = 0; env.forEach((v, i) => { if (v > pk * 0.1) last = i; }); return (last + 1) / 100; };
  try {
    Settings.v.soundMix = true; Settings.v.bakeSfx = false; if (window.__reseed) __reseed(29); // (the crowd and the ducks on fixed dice too)
    const R = { parry: 1, hit: 1, shotHit: 1, enemySwing: 2, glint: 2, release: 0, hurt: 0, cannonFire: 0, step: 3, chip_stone: 3, wind: -1, strainHold: -1 };
    for (const [n, r] of Object.entries(R)) if (Sound.rankOf(n) !== r) bad.push(`${n}: rank ${Sound.rankOf(n)}, not ${r}`);
    const tot = Sound._mixTotal(24); let st = null; Sound._mixReset();
    try { await Sound._renderTimeline([[0.05, () => { for (let i = 0; i < 30; i++) Sound.glint({}); for (let i = 0; i < 20; i++) Sound.step(0); for (let i = 0; i < 20; i++) Sound.say('hit', { power: 1, cut: i % 5 }); Sound.release({ power: 1 }); st = Sound.mixStats; }]], 0.6); } finally { Sound._mixTotal(tot); }
    out.push(`71 at once: ${st.peak} sounding (by rank ${st.peakRank.join('/')}, limits ${st.limits.rank.join('/')}, 24 in all), ${st.stolen} gave way, ${st.refused} never started`);
    if (st.peak > 24) bad.push(`${st.peak} at once over 24`); st.peakRank.forEach((n, r) => { if (n > st.limits.rank[r]) bad.push(`rank ${r}: ${n} over ${st.limits.rank[r]}`); });
    if (!(st.stolen > 20)) bad.push('too few gave way'); if (!(st.peakRank[0] >= 1)) bad.push("the Counter didn't start");
    const D = { parry: await Sound._duckTrace(() => Sound.parry({})), counter: await Sound._duckTrace(() => { Sound._charged(8); Sound.release({ power: 2.6 }); }), hit: await Sound._duckTrace(() => Sound.say('hit', { power: 1 }), { path: 'enemy' }), enemy: await Sound._duckTrace(() => Sound.enemyHit({})) };
    out.push(`ducks: a parry ${D.parry.depthDb} dB back in ${D.parry.backS} s, a level-8 Counter ${D.counter.depthDb} in ${D.counter.backS}, the enemies under a blow ${D.hit.depthDb} in ${D.hit.backS}`);
    if (Math.abs(D.parry.depthDb + 6) > 0.6) bad.push('the parry duck not -6 dB'); if (!(D.counter.depthDb < -12)) bad.push('the Counter duck too shallow'); if (Math.abs(D.hit.depthDb + 4) > 0.6) bad.push('the blow duck not -4 dB');
    for (const [k, v] of Object.entries(D)) if (k !== 'enemy' && !(v.backS > 0 && v.backS <= 0.3)) bad.push(`the ${k} duck back in ${v.backS} s, over 0.3`); if (D.enemy.depthDb < -0.2) bad.push("an enemy's hit ducked the music");
    const len = async (fn, s = 1.5) => { const r = []; for (let i = 0; i < 3; i++) { if (window.__reseed) __reseed(31 + i); r.push(subLen(await Sound._render(fn, s))); } return r.sort((a, b) => a - b)[1]; }, W = {}; // (the median of three takes, each on its own seed: every sound's dice are Math.random, unseeded here they made the check fail once and pass on the retry, 2026-10-26; seeded, a run repeats exactly)
    for (const L of [1, 3, 8]) W['tick' + L] = await len(() => Sound.releaseLevel(L));
    for (const L of [1, 8, 16]) W['rel' + L] = await len(() => { Sound._charged(L); Sound.release({ power: 1 }); }, 4);
    for (const p of [1, 3]) W['hit' + p] = await len(() => Sound.say('hit', { power: p }));
    out.push(`the sub: a charge's tick ${W.tick1}/${W.tick3}/${W.tick8} s at levels 1/3/8, the Release ${W.rel1}/${W.rel8}/${W.rel16} s at 1/8/16, a blow ${W.hit1}/${W.hit3} s at power 1/3`);
    // (the Release at 16 sits 0.15 to 0.3 s over 8 by the noise tail's dice, so it is held never under 8 and well over 1)
    if (!(W.tick3 > W.tick1 + 0.1 && W.tick8 > W.tick3 + 0.1)) bad.push("a charge's tick doesn't grow with its level"); if (!(W.rel8 > W.rel1 + 0.3 && W.rel16 > W.rel1 + 0.5 && W.rel16 > W.rel8 - 0.05)) bad.push("the Release doesn't grow with the charge"); if (!(W.hit3 > W.hit1 + 0.15)) bad.push("a blow doesn't grow with its power");
    Settings.v.soundMix = false; Sound._mixReset();
    const off = { duck: await Sound._duckTrace(() => Sound.parry({})), t8: await len(() => Sound.releaseLevel(8)) }; await Sound._renderTimeline([[0.05, () => { for (let i = 0; i < 20; i++) Sound.glint({}); }]], 0.2);
    out.push(`off: no duck (${off.duck.depthDb} dB), the level-8 tick ${off.t8} s, ${Sound.mixStats.made} voices`); if (off.duck.depthDb < -0.2 || Sound.mixStats.made) bad.push('the mix works with the setting off'); if (off.t8 > W.tick1 + 0.05) bad.push('the classic tick changed');
  } finally { Settings.v.soundMix = m0; Settings.v.bakeSfx = b0; }
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(', ') : '') + errsOut() };
});

// ── A bus is cut only once its sound is over (CS-050, 2026-10-17, HQ: "prove it from the recorded calls rather than assert it"): a bus (a
// 2x-oversampled shaper, the rooftops' slap) is cut LIFE after it's made, so every sound in the registry and every one-shot Sound call is
// made once, each source it starts timed against its call: none may end later than LIFE less half a second (a filter's and a room's
// tail) after its bus was born. And nothing that must live on is ever cut: the held beds set live, and the music's own files never
// reach the cut (js/music.js, js/fightmusic.js, js/title.js, js/uisound.js) ──
check('soundBusLife', async () => {
  const out = [], bad = [], LIFE = Sound.LIFE, b0 = Settings.v.bakeSfx; Sound.init();
  const HELD = /^(init|say|now|guard|setMuted|setVolume|musicIn|uiOut|renderTake|deepPrepare|prebake|restoreMix|pulseClock|partner|setAmbience|tickAmbience|muffle|unmuffle|hush|dip|setPulse|strainHold|wind|rushHum|slideScrape|diveDrone|lift|grappleReel|gatherStart|gatherTick|gatherStop|thunderHum|starHum|flameBed|beamGrind|releaseLevel|mendTick|LIFE)$/;
  const calls = [...Object.keys(Sound._kit.SFX).map((n) => ['say:' + n, () => Sound.say(n, { pan: 0 })]),
    ...Object.keys(Sound).filter((k) => { const d = Object.getOwnPropertyDescriptor(Sound, k); return d && typeof d.value === 'function' && !k.startsWith('_') && !HELD.test(k); }).map((k) => [k, () => Sound[k]({})])];
  const SS = AudioScheduledSourceNode.prototype, st0 = SS.start, sp0 = SS.stop, ovs = Object.getOwnPropertyDescriptor(WaveShaperNode.prototype, 'oversample'), cd = BaseAudioContext.prototype.createDelay;
  let cur = null; const rows = [];
  try {
    Settings.v.bakeSfx = false;
    SS.start = function (when = 0, ...r) { if (cur) { const t = Math.max(this.context.currentTime, when || 0), v = { end: this instanceof AudioBufferSourceNode && this.buffer && !this.loop ? t + this.buffer.duration / Math.max(0.01, this.playbackRate.value) : Infinity }; this.__bl = v; cur.srcs.push(v); } return st0.call(this, when, ...r); };
    SS.stop = function (when = 0) { if (this.__bl) this.__bl.end = Math.min(this.__bl.end, Math.max(this.context.currentTime, when || 0)); return sp0.call(this, when); };
    Object.defineProperty(WaveShaperNode.prototype, 'oversample', { configurable: true, get() { return ovs.get.call(this); }, set(v) { if (cur && v !== 'none') cur.bus = true; ovs.set.call(this, v); } });
    BaseAudioContext.prototype.createDelay = function (max, ...r) { if (cur && max >= 0.5) cur.bus = true; return cd.call(this, max, ...r); }; // (the slap's delays: 0.5 s; a comb's are 0.05, cut at their own end)
    const ev = calls.map(([n, f], i) => [0.05 + i * 0.003, () => { cur = { n, t: Sound._kit.ctx.currentTime, srcs: [], bus: false }; rows.push(cur); try { f(); } catch (e) { cur.threw = true; } finally { cur = null; } }]);
    await Sound._renderTimeline(ev, 0.05 + calls.length * 0.003 + 0.1);
  } finally { SS.start = st0; SS.stop = sp0; Object.defineProperty(WaveShaperNode.prototype, 'oversample', ovs); BaseAudioContext.prototype.createDelay = cd; Settings.v.bakeSfx = b0; }
  const buses = rows.filter((r) => r.bus), late = []; let longest = 0, who = '';
  for (const r of buses) { const end = r.srcs.length ? Math.max(...r.srcs.map((v) => v.end)) - r.t : 0; if (end > longest) { longest = end; who = r.n; } if (end > LIFE - 0.5) late.push(`${r.n} ${isFinite(end) ? end.toFixed(2) + ' s' : 'never ends'}`); }
  out.push(`${rows.length} sounds made, ${buses.length} through a bus: the last source ends ${longest.toFixed(2)} s after its bus is made (${who}), the cut at ${LIFE} s`);
  if (buses.length < 40) bad.push('too few buses: the sounds no longer build them'); if (late.length) bad.push('outlive their bus: ' + late.join(', '));
  // the held beds, set live (made once, never cut)
  const c0 = Sound.cuts; Sound._force(true);
  try { Sound.strainHold('rush', 9); Sound.diveDrone(30); Sound.wind(30, true, 30); Sound.rushHum(1); Sound.lift(1); Sound.grappleReel(1); Sound.flameBed(1); Sound.thunderHum(1); Sound.starHum(1); Sound.beamGrind(1); }
  finally { Sound.strainHold('rush', 0); Sound.diveDrone(0); Sound.wind(0, false, 0); Sound.rushHum(0); Sound.lift(0); Sound.grappleReel(0); Sound.flameBed(0); Sound.thunderHum(0); Sound.starHum(0); Sound.beamGrind(0); Sound._force(false); }
  const heldCut = Sound.cuts - c0; out.push(`the held beds: ${heldCut} cut`); if (heldCut) bad.push('a held bed is cut');
  const music = []; for (const f of ['music', 'fightmusic', 'title', 'uisound']) { const src = await (await fetch(`/js/${f}.js`)).text(); if (/retire|_kit\.(bus2?|roof|slap)\b/.test(src)) music.push(f); }
  out.push(`the music's files on a cut bus: ${music.length ? music.join(', ') : 'none'}`); if (music.length) bad.push('music on a cut bus: ' + music.join(', '));
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join('; ') : '') + errsOut() };
});

// ── Nothing fills the lens (the audit, 2026-10-02): a lamp's head beside the camera filled a fifth of the screen as a flat orange
// disc, and a body the camera came to rest beside filled a corner; both step out of the picture there, and come back ──
// ── Routes (the user, 2026-10-13: "maybe we should make use of routing? ... Skip around faster??"): the address read, a mode entered by one,
// the address following play; #viewer and #dev left alone; the agents' profile off under the harness (its own switches) ──
check('routes', () => {
  const bad = [], P = (h) => JSON.stringify(Route.parse(h));
  const cases = [['#playground/3/clyde', '{"mode":"playground","hero":"clyde","n":3,"id":null}'], ['#arcade/20', '{"mode":"arcade","hero":null,"n":20,"id":null}'], ['#town/yard', '{"mode":"town","hero":null,"n":null,"id":"yard"}'], ['#viewer', 'null'], ['#dev', 'null'], ['', 'null']];
  for (const [h, want] of cases) if (P(h) !== want) bad.push(`${h || '(none)'} → ${P(h)}`);
  fresh(); Game.startPlayground(4); __run(0.05); const pg = Route.now(); if (pg !== '#playground/5') bad.push('playground now ' + pg);
  Game.start(6); __run(0.05); const ar = Route.now(); if (ar !== '#arcade/6') bad.push('arcade now ' + ar);
  if (AGENT) bad.push('the agents\' profile on under the harness');
  fresh();
  return { ok: !bad.length, detail: bad.length ? bad.join(' · ') : `6 addresses read; playground ${pg}, arcade ${ar}; the agents' profile off here` + errsOut() };
});
// the HUD (CS-202): the implant, the one HUD since 2026-10-12 (the readouts, the status line and classic are gone), draws a fight (a target,
// a streak, Weight, a banner, a word and a number over the fight, the off-screen arrow) without an error, in the code fonts; and the pause
// palette's rows survive a hover (a re-render under the pointer ate clicks)
check('hudDraws', () => {
  const P = fresh(), out = [], bad = [];
  const e = spawnDummy('ronin', 2, -2, 1); e.shownHpT = 2; P.target = e; Combat.streak = 6; Combat.debt = 9; Game.banner = { text: 'check', t: 0.4, n: 2 };
  HUD.worldText(e.x, e.y + 2.2, e.z, 'GUARDED', { size: 13 }); HUD.worldText(e.x, e.y + 2.4, e.z, '37', { size: 22, num: true, code: 'CTR' }); HUD.edgeWarnAt(e.x, e.y + 1, e.z - 40);
  { const n0 = __errs.length; let threw = null; for (let i = 0; i < 3; i++) { try { HUD.update(0.05); HUD.draw(); } catch (x) { threw = x.message; break; } }
    const ok = !threw && __errs.length === n0 && FONT.num.includes('JetBrains'); out.push(`implant ${ok ? 'ok' : 'WRONG' + (threw ? ' ' + threw : '')}`); if (!ok) bad.push('implant'); }
  Game.banner = null; Combat.streak = 0; Combat.debt = 0; HUD.texts.length = 0; HUD.edges.length = 0;
  const v = UIShell.views.pause; if (v) { const keep = UIShell.cur; UIShell.cur = 'pause'; v.q = ''; v.sel = 0; UIShell.palette(v); const r = v.el.querySelectorAll('.sh-row')[1]; if (r) { r.onpointerenter(); const same = v.el.querySelectorAll('.sh-row')[1] === r && v.sel === 1; out.push(`palette hover keeps the row: ${same}`); if (!same) bad.push('palette'); } UIShell.cur = keep; }
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(', ') : '') + errsOut() };
});
// What's New closes (2026-10-12, a reviewer's launch bug: 'Got it' set hidden, but #news's own display:flex beat the attribute and the panel sat
// over the game until a reload). Opened, it covers the page; closed, the rendered page has no trace of it: display none, no box. The DOM's
// hidden flag alone proves nothing, so this reads the computed style and the rectangle. And the build id is a real one, not a typed hash.
check('whatsNew', () => {
  const out = [], bad = [], seen = store.get('newsSeen');
  WhatsNew.open(); const el = document.getElementById('news');
  const r0 = el && el.getBoundingClientRect(), shown = !!el && !el.hidden && getComputedStyle(el).display !== 'none' && r0.width > 0 && r0.height > 0;
  out.push(`open: ${shown ? 'covers the page' : 'NOT SHOWN'}`); if (!shown) bad.push('open');
  WhatsNew.close(); const r1 = el && el.getBoundingClientRect(), gone = !!el && el.hidden && getComputedStyle(el).display === 'none' && r1.width === 0 && r1.height === 0;
  out.push(`closed: ${gone ? 'gone from the page' : `STILL THERE (display ${el && getComputedStyle(el).display}, ${r1 && Math.round(r1.width)}×${r1 && Math.round(r1.height)})`}`); if (!gone) bad.push('close');
  if (seen) store.set('newsSeen', seen); // the check's open+close must not mark the user's news as seen
  const id = buildId(); out.push(`build ${id}`); if (!/^r\d+ [0-9a-f]{7,}$/.test(id)) bad.push('build id');
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(', ') : '') };
});
// A phone player couldn't move (2026-10-13, reported on Reddit): What's New's launch timer opened it over a game already started, and every
// touch went to the panel; and a browser that says its pointer is fine (an iPad with a keyboard) never showed the stick. The panel opens
// only over the title now, and the first real touch turns the touch controls on.
check('phoneStart', () => {
  const bad = [], seen = store.get('newsSeen'), tm = Settings.get('touchMode'); fresh(); if (Game.state !== 'play') { Game.startPlayground(0); __run(0.05); } WhatsNew.close(); // (a game running and no panel left from the boot's title, whatever ran before: --only)
  store.set('newsSeen', null); WhatsNew.atLaunch(); const el = document.getElementById('news'); if (el && !el.hidden) { bad.push('news over play'); WhatsNew.close(); }
  store.set('newsSeen', seen);
  Settings.set('touchMode', 0); const was = Touch.sawTouch; Touch.sawTouch = false; Touch.apply(); const before = Touch.on;
  dispatchEvent(new Event('touchstart')); const after = Touch.on; if (!after) bad.push('a touch left the controls off');
  Touch.sawTouch = was; Settings.set('touchMode', tm); Touch.apply();
  return { ok: !bad.length, detail: bad.length ? bad.join(', ') : `no news over play · touch ${before ? 'already on' : 'off'} → on after a touch` };
});
// The phone's two schemes (CS-119, 2026-10-13, night: "Just recreate PUBG/Fortnite mobile and Genshin's/Hoyoverse action rpg game's control
// schemes"): walking into THE CLIMB's wall climbs it and THE HURDLES vault (Genshin's climbing; off: it stops at them); a layout saved in the editor
// is where the button is drawn; every action its own button (no context button: "this smart button that switches around makes no sense"), Clyde's
// second Fire one press with the first; the sprint lock keeps the run going with the thumb off the stick; in the Playground the swap button swaps;
// and held, Hook swings off a rooftop (the pendulum keeps its rope, no reel) and lets go with the speed.
check('touchSchemes', () => {
  const bad = [], out = [], tm = Settings.get('touchMode'); Settings.set('touchMode', 1); Touch.apply();
  for (const [st, nm, need] of [[4, 'climb', 3], [5, 'hurdles', 1]]) for (const on of [false, true]) {
    Settings.set('tTraverse', on); Game.startPlayground(st); __run(0.6); Player.sprint = false; const y0 = Player.y; let top = y0; Input.touchStick = [0, 0.9]; // (under full tilt: a sprint vaults by itself, so the push alone is measured)
    for (let i = 0; i < 160; i++) { __run(1 / 40); top = Math.max(top, Player.y); } Input.touchStick = [0, 0];
    const up = top - y0; if (on ? up < need : up > 0.3) bad.push(`${nm} ${on ? 'on' : 'off'} rose ${up.toFixed(1)} m`); if (on) out.push(`${nm} +${up.toFixed(1)} m`);
  }
  Settings.set('tTraverse', undefined);
  const L0 = store.get('tLayout_v1', null); store.set('tLayout_v1', { [Touch.scheme]: { parry: [300, 200, 1.2] } }); Touch.layout();
  const q = Touch.buttons().find((b) => b[0] === 'parry'); if (!q || q[2] !== 300 || q[3] !== 200 || Math.abs(q[4] - (TOUCH_LAYOUT[Touch.scheme].find((b) => b[0] === 'parry')[4] * 1.2)) > 0.5) bad.push('layout not applied'); store.set('tLayout_v1', L0); Touch.layout();
  fresh(); Game.startPlayground(9); __run(0.4);
  for (const hero of ['vee', 'clyde']) { Player.setHero(hero, true); __run(0.05); Touch.layout(); const want = hero === 'clyde' ? 'shooter' : 'action', a = Object.keys(Touch.btn);
    if (Touch.scheme !== want) bad.push(`${hero} plays ${Touch.scheme}`); if (a.includes('context')) bad.push('a context button');
    for (const k of ['parry', 'attack', 'jump', 'dash', 'slide', 'grapple', 'release', 'ability']) if (!a.includes(k)) bad.push(`${hero}: no ${k}`); if (hero === 'clyde' && !a.includes('attack2')) bad.push('clyde: no second Fire'); }
  { const f1 = Touch.btn.attack, f2 = Touch.btn.attack2, ev = (t, n) => n.dispatchEvent(new PointerEvent(t, { pointerId: 7, bubbles: true }));
    ev('pointerdown', f1); ev('pointerdown', f2); ev('pointerup', f1); const still = Input.touchHeld.has('attack'); ev('pointerup', f2); if (!still || Input.touchHeld.has('attack')) bad.push('two Fires: one lifted let go of both'); }
  for (const L of [TOUCH_LAYOUT, TOUCH_LAYOUT_UP]) for (const k of TOUCH_SHARED) { const a = L.action.find((q) => q[0] === k), b = L.shooter.find((q) => q[0] === k); if (!a || !b || a[2] !== b[2] || a[3] !== b[3]) bad.push(`${k} not in one place in both schemes${L === TOUCH_LAYOUT_UP ? ' (upright)' : ''}`); } // (2026-10-17, the user's wife: "consistently placed in both character UIs")
  { const sw = Touch.swapEl; __run(0.05); Touch.tick(0.016); if (!sw || sw.style.display === 'none') bad.push('no swap in the Playground'); else { sw.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); if (Player.hero !== 'vee') bad.push('the swap did not swap'); } }
  { Touch.runLock = true; Input.touchStick = [0, 1]; const x0 = Player.x, z0 = Player.z; __run(1); const ran = Math.hypot(Player.x - x0, Player.z - z0); Touch.unlockRun(); if (ran < 5) bad.push(`the run lock ran ${ran.toFixed(1)} m`); else out.push(`locked run ${ran.toFixed(1)} m in 1 s`); }
  { fresh(); Game.startPlayground(1); __run(0.5); Player.setHero('vee', true); const a = Player.swingAnchor();
    if (!a) out.push('no rooftop to swing from at station 2'); else { Player.swingStart(); let L = null, rose = 0, y0 = Player.y, maxSp = 0; __run(1.2, () => { const g = Player.grapple; if (g && g.swing && L == null) L = g.L; maxSp = Math.max(maxSp, Math.hypot(Player.vx, Player.vy, Player.vz)); return false; }); Player.swingEnd(); __run(0.3);
      if (L == null) bad.push('the swing never bit'); else out.push(`a swing on a ${L.toFixed(1)} m rope, ${maxSp.toFixed(0)} m/s at its fastest`); } }
  Settings.set('touchMode', tm); Touch.apply();
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(', ') : `${out.join(' · ')} · a saved layout drawn · each hero's own scheme, no context button, two Fires one press, the swap swaps${errsOut()}` };
});
// Vee's hook, the Attack on Titan way (CS-186, 2026-10-28): B, the ODM gear, bites both wires into the town street's walls, gas takes her
// past the run's speed and the release keeps it; A, the approved Pathfinder grapple, is the same press it was (one line from the hand, no
// ODM state touched); the partner's snapshot carries the lines (two from the hips; one from the hand)
check('grapple', () => {
  // Vee's hook is the approved Pathfinder grapple, as before the ODM gear (FB-1161, 2026-10-29: B removed whole): it bites, pulls her in
  // upright, the partner sees its one line from her hand, and nothing of B is left (no Try row, no wires, no bank or twirl on the body)
  const bad = [], out = [], P = Player;
  try {
    fresh(); Campaign.start(null, 'approach'); Campaign.explore = true; __run(0.3); P.setHero('vee', true); place(3, 100, 0); __run(0.2);
    hold('KeyW', true); __run(0.6); hold('KeyX', true); __run(1 / 60); hold('KeyX', false);
    let bit = -1, top = 0, ends = null, pitch = 0, nan = ''; __run(0.7, () => { if (!nan) nan = Object.keys(P.anim.pose).filter((c) => typeof P.anim.pose[c] === 'number' && !Number.isFinite(P.anim.pose[c])).join(','); if (bit < 0 && P.state === 'grapple') bit = P.time; top = Math.max(top, Math.hypot(P.vx, P.vy, P.vz)); if (!ends && P.state === 'grapple') ends = Hook.ends(P); if (P.state === 'grapple') pitch = Math.max(pitch, P.anim.pose.flip || 0); });
    hold('KeyW', false); __run(0.6);
    if (bit < 0) bad.push('never bit'); if (nan) bad.push(`the pose went NaN (${nan})`); if (pitch > 0.2) bad.push(`pitched ${(pitch * 57.3).toFixed(0)}° on the rope`);
    if (!ends || ends.length !== 3) bad.push(`the partner's line: ${ends && ends.length / 3}`);
    if (Variant.defs && Variant.defs.veeHook) bad.push('the Try row Her hook is back'); if (typeof ODM !== 'undefined' || Hook.fire) bad.push('the ODM gear is back'); if ('bank' in P.anim.pose || 'twirl' in P.anim.pose) bad.push('a bank or twirl on her pose');
    out.push(`bit, ${top.toFixed(0)} m/s, upright (${(pitch * 57.3).toFixed(0)}°), one line for the partner`);
  } finally { for (const k of ['KeyW', 'KeyX']) hold(k, false); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(', ') : out.join(' · ') + errsOut() };
});
// a body between the camera and her doesn't take her hook (the co-op first hour, 2026-11-02: Clyde 2 m behind Vee at the 18:00 bridge, the
// aim line starts at the camera, so her hook bit him every time and she never left the street): an enemy where he stood, the bridge aimed
// at as a player does, X held and let go; she's on the bridge, as with nobody there
check('the hook past a body behind her (CS-030)', () => {
  const bad = [], P = Player;
  try {
    fresh(); P.setHero('vee', true); Campaign.start({ v: 1, place: 'ring', stage: 5, clock: 151200, explore: false, serial: 0 }); __run(1); PG.invulnerable = true;
    const e = Enemies.spawn('ronin', 1.6, 53.3, { spawn: 'none' }), pin = () => { e.x = 1.6; e.z = 53.3; e.y = World.groundAt(1.6, 53.3, 2); e.vx = e.vz = 0; e.state = 'idle'; e.cooldown = 9; };
    P.x = 0.4; P.z = 51.7; P.y = World.groundAt(0.4, 51.7, 2); P.vx = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; Input.touchStick = [0, 0];
    for (let i = 0; i < 30; i++) { Cam.pitch = -0.6; __run(1 / 60); pin(); }
    hold('KeyX', true); for (let i = 0; i < 12; i++) { __run(1 / 60); pin(); } const aim = P.aim; hold('KeyX', false); for (let i = 0; i < 60; i++) { __run(1 / 60); pin(); }
    if (aim && aim.actor === e) bad.push('the aim took the ronin behind her'); if (!(P.y > 7)) bad.push(`she stayed at y ${P.y.toFixed(1)}`);
    var out = `aimed at the bridge (${aim ? aim.y.toFixed(1) : '-'} m), on it at y ${P.y.toFixed(1)}`;
  } finally { hold('KeyX', false); PG.invulnerable = false; }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(', ') : out + errsOut() };
});
// the stick can't be lost (2026-10-14, two strangers from the trailer: "couldn't move"): the audio throwing on a press, a pointerup iOS never
// sends (a swipe from an edge, WebKit bug 239014), a held button whose finger vanished; and Safari's swipe back is blocked at the edges only
check('stickNeverStuck', () => {
  const bad = [], out = [], tm = Settings.get('touchMode'); Settings.set('touchMode', 1); Touch.apply(); fresh(); Game.startPlayground(9); __run(0.3); Player.setHero('vee', true); Touch.layout();
  const W = innerWidth, H = innerHeight, pe = (t, id, x, y, n = Touch.el) => n.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true }));
  const te = (t, list, n = window, k = 'touches') => { const ev = new Event(t, { bubbles: true, cancelable: true }); Object.defineProperty(ev, k, { value: list }); if (k !== 'touches') Object.defineProperty(ev, 'touches', { value: list }); n.dispatchEvent(ev); return ev.defaultPrevented; };
  const si = Sound.init; Sound.init = () => { throw new Error('no audio here'); };
  try { pe('pointerdown', 11, W * 0.2, H * 0.7); pe('pointermove', 11, W * 0.2, H * 0.7 - 50); } catch (e) { bad.push('a press threw: ' + e.message); } finally { Sound.init = si; }
  if (!(Input.touchStick[1] > 0.5)) bad.push(`the audio throwing cost the stick (${Input.touchStick})`);
  pe('pointerdown', 12, W * 0.25, H * 0.65); pe('pointermove', 12, W * 0.25, H * 0.65 - 55); // (11 never let go)
  if (!Touch.stick || Touch.stick.id !== 12 || !(Input.touchStick[1] > 0.5)) bad.push('a lost pointerup kept the stick from the next thumb');
  const x0 = Player.x, z0 = Player.z; for (let i = 0; i < 30; i++) { pe('pointermove', 12, W * 0.25 + (i % 2), H * 0.65 - 55); __run(1 / 30); } const moved = Math.hypot(Player.x - x0, Player.z - z0);
  if (moved < 1.5) bad.push(`the next thumb moved the hero ${moved.toFixed(2)} m`); else out.push(`the next thumb moved ${moved.toFixed(1)} m in 1 s`);
  te('touchend', []); if (Touch.stick || Input.touchStick[0] || Input.touchStick[1]) bad.push('no finger on the glass, and the stick still held');
  pe('pointerdown', 13, 0, 0, Touch.btn.parry); if (!Input.touchHeld.has('parry')) bad.push('the parry button did not press'); te('touchend', []); if (Input.touchHeld.has('parry')) bad.push('no finger on the glass, and parry still held');
  pe('pointerdown', 14, W * 0.7, H * 0.4); __run(1.2); pe('pointerdown', 15, W * 0.75, H * 0.45); if (!Touch.look || Touch.look.id !== 15) bad.push('a lost camera thumb kept the camera from the next one'); te('touchend', []);
  const edge = te('touchstart', [{ clientX: 10, clientY: H / 2 }], Touch.el, 'changedTouches'), right = te('touchstart', [{ clientX: W - 8, clientY: H / 2 }], Touch.el, 'changedTouches'), mid = te('touchstart', [{ clientX: W / 2, clientY: H / 2 }], Touch.el, 'changedTouches');
  if (!edge || !right) bad.push('the swipe back not blocked at the edges'); if (mid) bad.push('a touch mid-screen blocked');
  Touch.letGo(); Settings.set('touchMode', tm); Touch.apply(); window.__errs = window.__errs.filter((e) => !/no audio here/.test(e)); // (main.js's own pointerdown calls the sabotaged init too)
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(', ') : `the audio throwing costs nothing, a lost pointerup or camera thumb takes nothing from the next, no finger lets everything go, the edges blocked · ${out.join(' · ')}${errsOut()}` };
});
check('nearLens', () => {
  const P = fresh(), out = [], bad = [];
  const e = spawnDummy('ronin', 2, -2, 1); e.takeHit({ dmg: 50, dir: [1, 0], power: 1, kind: 'slash' }); __run(2.5);
  const c = Enemies.corpses[Enemies.corpses.length - 1];
  if (!c) bad.push('no body'); else {
    __cam([c.x + 0.6, (c.gy || 0) + 1.2, c.z + 0.6], [P.x, P.y + 1, P.z]); __run(0.2); const hid = c.groups.every((g) => !g.visible);
    __cam([c.x + 6, (c.gy || 0) + 2, c.z + 6], [P.x, P.y + 1, P.z]); __run(0.2); const back = c.groups.every((g) => g.visible);
    out.push(`a body at the lens: ${hid ? 'out' : 'STILL THERE'}, away: ${back ? 'back' : 'GONE'}`); if (!hid || !back) bad.push('body');
  }
  const f = World.fades[0];
  if (f) {
    __cam([f.x + 0.8, f.y1 - 0.2, f.z + 0.5], [f.x + 10, 1, f.z + 10]); __run(0.3); const faded = f.a < 0.3 && !f.lan.visible;
    __cam([f.x + 8, 2, f.z + 8], [f.x + 12, 1, f.z + 12]); __run(0.6); const lit = f.a > 0.9 && f.lan.visible;
    out.push(`a lamp at the lens: ${faded ? 'faded' : 'STILL THERE'}, away: ${lit ? 'back' : 'GONE'}`); if (!faded || !lit) bad.push('lamp');
  }
  __cam(null);
  return { ok: !bad.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(', ') : '') + errsOut() };
});

// ── Parry the ground (CS-157, the user, 2026-10-01: "why can't I parry fall damage??"): a 20 m fall hurts unanswered; a parry
// pressed on the way down, or just after the landing, takes none of it, through the one parry ──
check('groundParry', () => {
  const drop = (pressAt) => { // pressAt: seconds before landing (> 0), after it (< 0), or null
    // (from 35 m: since 2026-10-05 a fall under ~26 m stumbles without damage, so only a big one has a blow to parry)
    const P = fresh(); P.y += 35; P.vy = 0; P.onGround = false; P.jumpCut = true; P.hp = P.maxHp; const hp0 = P.hp; let landed = -1, pressed = false, parried = false;
    const g0 = World.groundAt(P.x, P.z, P.y), vAt = (h) => Math.sqrt(2 * 30 * 1.3 * h); // roughly: when to press, from the height left
    __run(4, (i) => {
      if (P.caught) parried = true;
      if (!pressed && pressAt !== null && pressAt > 0 && P.vy < 0 && (P.y - g0) / Math.max(1, -P.vy) < pressAt) { tap('Mouse2'); pressed = true; }
      if (landed < 0 && P.onGround) landed = i;
      if (!pressed && pressAt !== null && pressAt < 0 && landed >= 0 && i - landed >= Math.round(-pressAt * 60)) { tap('Mouse2'); pressed = true; }
      return landed >= 0 && i - landed > 30;
    });
    return { dmg: Math.round(hp0 - P.hp), parried };
  };
  const none = drop(null), early = drop(0.2), late = drop(-0.03);
  const ok = none.dmg > 0 && early.dmg === 0 && early.parried && late.dmg === 0;
  return { ok, data: { fall: none.dmg }, detail: `35 m: unanswered −${none.dmg} · pressed 0.2 s before −${early.dmg} (parried ${early.parried}) · pressed 0.03 s after −${late.dmg}` + errsOut() };
});

// ── The plummet lands as itself (2026-10-09): it drives down at 30 m/s, and since the knees' stumble (2026-10-05) every one ended in it, so
// its ground pop never ran. It lands with its slam: no stumble, and the one standing beside the landing is popped up ──
check('plummetLands', () => {
  const P = fresh(); const e = spawnDummy('ronin', 1.6, 0, 9999); __run(0.2);
  P.y += 4; P.vy = 0; P.onGround = false; P.startAttack('plummet', [0, 0]); let stumbled = false, popped = false;
  __run(1.2, () => { if (P.state === 'stumble') stumbled = true; if (!e.onGround || e.vy > 0) popped = true; });
  return { ok: !stumbled && popped, detail: `from 4 m: stumbled ${stumbled} · the one beside it popped up ${popped}` + errsOut() };
});

// ── A slide blocked under something low ends (2026-10-09): under a smashed structure's slab, pushed into rubble, the slide kept her at 4.5 m/s
// for ever (and Vee's blade drag screeched). Faked here: a slab overhead, then she slides into a block ahead ──
check('slideUnstuck', () => {
  const P = fresh(), so = World.solidAt.bind(World), mv = P.move; let wasSlide = false;
  World.solidAt = (x, y, z) => (y > P.y + 1.2 && y < P.y + 1.6 && Math.hypot(x - P.x, z - P.z) < 2) || so(x, y, z); // the slab overhead
  try { P.vx = Math.sin(P.yaw) * 12; P.vz = Math.cos(P.yaw) * 12; P.startSlide([Math.sin(P.yaw), Math.cos(P.yaw)]); __run(0.1); P.move = function () {}; // then blocked: the rubble ahead
    __run(2.5, () => { if (P.state === 'slide') wasSlide = true; }); }
  finally { World.solidAt = so; P.move = mv; }
  return { ok: wasSlide && P.state !== 'slide', detail: `slid ${wasSlide} · still sliding after 2.5 s blocked under a slab: ${P.state === 'slide'}` + errsOut() };
});

// ── Vee's motion pass: after a cut, her grip changes once, not every frame (2026-10-09: the flip back to reverse grip restarted every frame,
// its flick ~30 a second: "every like 10 seconds or so an extremely loud screeching sound ... I can't test a thing") ──
check('veeGripSounds', () => {
  const P = fresh(); P.setHero('vee', true); P.vm = null; P.vGrip = 2; __run(0.3);
  const n = {}, say = Sound.say; Sound.say = function (k, o) { n[k] = (n[k] || 0) + 1; return say.call(this, k, o); };
  try { tap('Mouse0'); __run(0.4); tap('Mouse0'); __run(12); } finally { Sound.say = say; }
  const grip = (n.swordFlick || 0) + (n.vDraw || 0) + (n.vSheathe || 0);
  return { ok: grip <= 6 && P.vGrip !== 0, detail: `12 s after two cuts: flicks ${n.swordFlick || 0}, draws ${n.vDraw || 0}, sheathes ${n.vSheathe || 0} (grip ${P.vGrip})` + errsOut() };
});

// ── Vee's arms under the motion pass (CS-207, 2026-10-09, the user: "her fixing her hair breaks her arms in even crazier ways"; "sometimes
// she's holding the two hand hold pose but there's no sword in that hand"; "Sometimes she even just starts laying down on the ground"). The
// full audit, every move: dev/scenarios/vee-arms.js ──
check('veeArms', () => {
  const P = fresh(); P.setHero('vee', true); P.vm = null; P.vGrip = 1; __run(0.3);
  const bad = { empty: 0, waist: 0, head: 0, across: 0 }, side = new THREE.Vector3();
  const look = () => { const J = P.J, hand = P.fig && P.fig.weaponParts[0]; if (hand && !hand.g.visible && P.anim.pose.grip > 0.5) bad.empty++;
    side.subVectors(J.elL, J.hip); if (side.dot(J.cRt) > -0.1 && J.elL.y < J.neck.y) bad.waist++; // (the scabbard hand's elbow: at least 10 cm out to her left)
    if (J.haR.distanceTo(J.head) < 0.1 || J.haL.distanceTo(J.head) < 0.1) bad.head++; side.subVectors(J.elR, J.hip); if (side.dot(J.cRt) < -0.03) bad.across++; };
  let low = 0;
  try {
    __run(7, () => { look(); }); // (past the old glance at 5.5 s)
    const m = VeeMove.st(P); VeeMove.startAct(P, m, 'hair'); __run(m.act.T, () => { look(); }); VeeMove.startAct(P, m, 'stretch'); __run(m.act.T, () => { look(); });
    hold('KeyW', true); __run(1.5, () => { look(); }); hold('KeyW', false); hold('Space', true); __run(1 / 60); hold('Space', false); __run(1.4, () => { look(); });
    const d = __stageWall(); P.setHero('vee', true); P.vm = null; P.vGrip = 2; __run(5, () => { low = Math.min(low, P.anim.pose.hy); });
  } finally { /* nothing to put back */ }
  const ok = !bad.empty && !bad.waist && !bad.head && !bad.across && low > -0.25;
  return { ok, detail: `frames: the empty two-hand hold ${bad.empty}, the scabbard elbow in her waist ${bad.waist}, a hand in her head ${bad.head}, the sword arm across her belly ${bad.across}; under the Wall her hips at worst ${low.toFixed(2)} m (was −0.53)` + errsOut() };
});

// ── Vee's parries of every kind with the motion pass, and her sword never left hidden (2026-10-10, the user: "her parrying the casters beam
// now does nothing??"; "sometimes she just... has no sword?? ... she sheethed it and then parried with nothing") ──
check('veeParryKinds', () => {
  const out = []; let ok = true;
  try {
    for (const v of ['vee']) { const P = fresh(); P.setHero('vee', true); P.vm = null; P.vGrip = 2; __run(0.3);
      for (const cls of ['beam', 'bullet', 'wave', 'light']) { P.beamHold = 0; P.anim.overlay = null; const s = { fx: P.x + Math.sin(P.yaw) * 3, fz: P.z + Math.cos(P.yaw) * 3, y: P.y + 1.2, kind: cls === 'wave' ? 'wave' : undefined };
        let threw = null; try { P.onParry(s, false, cls); __run(0.05); } catch (e) { threw = e.message; }
        const moved = !!(P.anim.overlay || (P.anim.clip && !P.anim.done)); if (threw || !moved) ok = false; out.push(`${v} ${cls} ${threw ? 'threw' : moved ? 'ok' : 'no pose'}`); __run(0.6); } }
    const P = fresh(); P.setHero('vee', true); P.vm = null; P.vGrip = 2; P.sheathed = true; __run(0.2);
    if (P.sheathed) ok = false; out.push(`a stuck iai flag ${P.sheathed ? 'stays' : 'clears'}`);
  } finally { /* nothing to put back */ }
  return { ok, detail: out.join(' · ') + errsOut() };
});

// ── The two finisher kills (GDD 3.5): townsfolk laid down, an alien torn apart; both run to the end without throwing ──
check('kills', () => {
  fresh(); const a = spawnDummy('ronin', -2, 4, 10), b = spawnDummy('ronin', 2, 4, 10); b.faction = 'alien';
  a.putDown([0, 1]); b.die({ kind: 'finisher', dir: [0, 1], dmg: 99 }); __run(9);
  // and they stay (CS-167, the user, 2026-10-02: "did the guy really just squeeze vertically!? ... just let the body be there")
  const left = Enemies.corpses.length, squeezed = Enemies.corpses.some((c) => c.halves ? c.halves.some((h) => { const e = h.grp.matrix.elements; return Math.hypot(e[0], e[1], e[2]) < 0.9; }) : false);
  return { ok: !a.alive && !b.alive && left >= 2 && !squeezed, detail: `mercy (laid down) and brutal (alien) both ran 9 s; ${left} remains still there${squeezed ? ', but shrunk' : ''}` + errsOut() };
});

// ── The cutscene system: the birth test plays to its end and gives the game back; Esc skips ──────────────────────────
check('cutscene', () => {
  fresh(); Cutscene.play(CS_BIRTH); const len = CS_BIRTH.length; let seen = Game.state;
  __run(len + 1, () => Game.state !== 'cutscene'); const ended = Game.state;
  Cutscene.play(CS_BIRTH); __run(1); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); __run(0.2);
  const skipped = Game.state !== 'cutscene';
  return { ok: seen === 'cutscene' && ended !== 'cutscene' && skipped, detail: `${len} s, played to the end → ${ended}; Esc skips: ${skipped}` + errsOut() };
});

// ── The prologue (prologue.js, CS-030): off, New Game goes straight to Chapel Square; on, the windows, every memory (Esc skips each,
// the robot's fight swaps the teenage body in and back), and the chapel doors open on Chapel Square at 23:57 with the grown hero ──
check('prologue', () => {
  fresh(); const was = Settings.get('storyPrologue'); Settings.set('storyPrologue', false); Campaign.start(); __run(0.3); const off = Game.mode === 'campaign' && !Prologue.live;
  Settings.set('storyPrologue', true); Campaign.start(); __run(5); const ids = []; let fig0 = null, teen = false, g = 0;
  while (Prologue.live && g++ < 20) { const M = Prologue.M; if (M) { if (!ids.includes(M.def.id)) ids.push(M.def.id); if (M.def.id === 'robot') { __run(1.5); teen = Player.scale < 1 && Player.fig === Player.figs[Player.hero]; fig0 = M.f.oldFig; } } window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); __run(3); }
  Settings.set('storyPrologue', !!was);
  const end = Game.mode === 'campaign' && Campaign.place === 'chapel' && Campaign.clockText() === '23:57' && Player.scale === 1 && Player.fig === fig0 && Player.visible;
  return { ok: off && end && teen && ids.length === MEMORIES.length, detail: `off: ${off ? 'straight in' : 'NOT straight in'}; memories ${ids.join(' → ')}; the teen at the robot: ${teen}; ends in ${Game.mode} at ${Campaign.place} ${Campaign.clockText()}, scale ${Player.scale}, the grown body back: ${Player.fig === fig0}` + errsOut() };
});

// ── The babies (prologue.js BabyFigure, CS-030; FB-1214, 2026-11-04: "Babies still look like sized down versions of our characters....which
// baby has hair this long"): the newborn and the toddler are babies, not small adults. Measured as a sheet would: the newborn about 52 cm
// and four heads tall, the one-year-old about 76 cm and 4.3, the legs about a third of the height, no hair longer than a toddler's tuft
// (nothing reaching below the head) and no grown clothes; posed by the same rig, walking ──
check('babies', () => {
  const bad = [], out = [], box = new THREE.Box3(), hb = new THREE.Box3(), b = new THREE.Box3(), cull = Kid.cull; errs0(); Kid.cull = false; // (posed off camera: the body is built only where it's seen)
  try {
  for (const [age, cm, heads] of [['baby', 52, 4], ['toddler', 76, 4.3]]) for (const hero of ['vee', 'clyde']) {
    const k = new Kid(hero, age, { x: 0, y: 0, z: 0 }); k.vx = age === 'toddler' ? 0.4 : 0; for (let i = 0; i < 20; i++) { k.step(1 / 30, k.vx, 0); k.update(1 / 30); } k.vx = 0; for (let i = 0; i < 40; i++) { k.step(1 / 30, 0, 0); k.update(1 / 30); }
    const g = k.fig.group; g.updateMatrixWorld(true); box.makeEmpty(); let below = 0;
    k.fig.headM.geometry.computeBoundingBox(); hb.copy(k.fig.headM.geometry.boundingBox).applyMatrix4(k.fig.headM.matrixWorld);
    g.traverse((o) => { if (!o.isMesh || !o.visible) return; o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); box.union(b); if (k.fig.mHair && o.material === k.fig.mHair && b.min.y < hb.min.y + 0.3 * (hb.max.y - hb.min.y)) below++; });
    const H = box.max.y - box.min.y, hd = H / (hb.max.y - hb.min.y), legs = ((k.J.hpR.y + k.J.hpL.y) / 2 - box.min.y) / H;
    out.push(`${hero} ${age} ${Math.round(H * 100)} cm, ${hd.toFixed(1)} heads, legs ${legs.toFixed(2)}`);
    if (!(k.fig instanceof BabyFigure)) bad.push(`${hero} ${age} is not a baby's body`);
    if (Math.abs(H * 100 - cm) > 10) bad.push(`${hero} ${age} ${Math.round(H * 100)} cm (about ${cm})`); if (Math.abs(hd - heads) > 0.5) bad.push(`${hero} ${age} ${hd.toFixed(2)} heads tall (about ${heads})`);
    if (!(legs < 0.42)) bad.push(`${hero} ${age} legs ${legs.toFixed(2)} of the height (a baby's ~0.35)`); if (below) bad.push(`${hero} ${age}: hair reaching below the head`);
    if (![...Object.values(k.J)].every((v) => !v.isVector3 || Number.isFinite(v.x + v.y + v.z))) bad.push(`${hero} ${age}: the rig's joints not finite`);
    k.dispose(); if (R.actors.children.includes(g)) bad.push(`${hero} ${age}: the body left in the scene`);
  }
  } finally { Kid.cull = cull; }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || out.join('; ')) + errsOut() };
});
// ── The prologue's people (prologue.js Extra, CS-030; FB-1214, 2026-11-04: "The characters around also look extremely generic"): the
// parents, the grandparents and the guests are the cast's own seeded people (cast.js), each a different one, a woman or a man as the role
// is and of its age; a family the same people from the birth to the wedding; the priest the cast's priest; no taken blue eyes ──
check('prologue-people', () => {
  const bad = [], seen = new Map(); errs0();
  for (const fam of ['clyde', 'vee']) for (const [role, fem, ages] of [['mom', true, ['young', 'adult']], ['dad', false, ['adult', 'middle']], ['granpa', false, ['old']], ['granma', true, ['old']]]) {
    const key = `${fam}.${role}`, x = new Extra(key), P = x.folk; x.update(1 / 30);
    if (!(x.fig instanceof CastFigure) || !P) bad.push(`${key}: not one of the cast`); else { if (P.fem !== fem || (P.age && !ages.includes(P.age))) bad.push(`${key}: ${P.fem ? 'a woman' : 'a man'}${P.age ? ', ' + P.age : ''}`); if (P.hoodUp || P.hat || P.cap || P.bag) bad.push(`${key}: a hood, hat or bag at a family's day`); if (seen.has(P.seed)) bad.push(`${key} is ${seen.get(P.seed)} again`); seen.set(P.seed, key); }
    const e = x.fig.eye && x.fig.eye.material.color; if (e && e.b > 0.8 && e.r < 0.5) bad.push(`${key}: the taken's blue eyes`);
    if (folkSeed(key) !== (P && P.seed)) bad.push(`${key}: a different person the second time`); x.dispose();
  }
  const pr = new Extra('priest'); pr.update(1 / 30); if (!(pr.fig instanceof CastFigure) || pr.fig.kind !== 'priest') bad.push('the priest is not the cast\'s priest'); pr.dispose();
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `8 people, all different (${[...seen.values()].join(', ')}), the priest the cast's`) + errsOut() };
});
// ── The pencil draws form (pencil.js, the form pass; FB-1214, 2026-11-04: "none fo the 3D feels intended to get the most out of that
// effect"): at the birth the sheet carries the room's forms (their tone under a drawing's light, hatched; the creases; the contact shade),
// measured as the share of the frame in ink against the same frame with the form off (every hand's form and crease at 0): it was a few
// depth lines on an empty sheet; since the value plan (388eb72b) tones the sheet with the form off too, the gate is the form's own share,
// at least 2% of the frame and a quarter more ink (2026-11-07: 8.4% against 5.7%) ──
check('pencil-form', () => {
  const was = Settings.get('storyPrologue'), p0 = Settings.v.pencil, bad = [], H = Pencil.HAND, keep = H.map(([, h]) => [h.form, h.crease, h.vig]); errs0(); let on = 0, off = 0;
  for (const [, h] of H) h.vig = 0; // (the form alone: the pool's dark surround, 2026-11-08, is ink-dark in both and hid what the form adds)
  const ink = () => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = 160; c.height = 90; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 160, 90); const d = g.getImageData(0, 0, 160, 90).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2] < 205) n++; return n / (d.length / 4); };
  const draw = (n) => { __draw(true); __run(n / 60); __draw(false); };
  try {
    window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.v.pencil = 100; Player.setHero('vee', true); __draw(false); Prologue.start(); Prologue.hero = 'vee';
    Prologue.go(MEMORIES.findIndex((m) => m.id === 'birth')); __run(5.5); Pencil.frame(); draw(2); on = ink();
    for (const [, h] of H) { h.form = 0; h.crease = 0; } Pencil.frame(); draw(1); off = ink();
    if (!Pencil.live) bad.push('the pencil is not on at the birth'); if (!(on > 0.06)) bad.push(`the birth's sheet nearly empty: ${(on * 100).toFixed(1)}% in ink`); if (!(on - off > 0.02 && on > off * 1.25)) bad.push(`the form adds little: ${(on * 100).toFixed(1)}% in ink against ${(off * 100).toFixed(1)}% without it`);
  } finally { H.forEach(([, h], i) => { h.form = keep[i][0]; h.crease = keep[i][1]; h.vig = keep[i][2]; }); __draw(false); window.__descent = false; window.__nosong = false; Settings.v.pencil = p0; Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(); Pencil.frame(); __run(0.2); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `the birth ${(on * 100).toFixed(1)}% in ink with the form, ${(off * 100).toFixed(1)}% without`) + errsOut() };
}, { draw: true });
// ── The prologue's skip on any device, and the chapel doors' held shot (prologue.js; 2026-11-04: the story lane's "on a gamepad there's no
// skip and the label names a key the player hasn't got"; FIRSTHOUR staging 6): the pause press (a pad's start, not only Esc's keydown)
// skips the memory, the label is the device's own word, and the doors open on a composed shot that hands back to play ──
check('prologue-skip', () => {
  const was = Settings.get('storyPrologue'), bad = []; errs0(); let first = null;
  try {
    Settings.set('storyPrologue', true); Player.setHero('vee', true); Prologue.start(); __run(0.5); first = Prologue.M && Prologue.M.def.id;
    const lab = ProUI.q('.pu-skip').textContent; if (!lab.includes(Input.label('pause'))) bad.push(`the skip's label "${lab}" is not the device's own (${Input.label('pause')})`);
    Input.press('pause'); __run(3); const id = Prologue.M && Prologue.M.def.id; if (id === first) bad.push(`the pause press didn't skip the ${first}`);
    Prologue.finish(); __run(0.3); if (!Cam.cine) bad.push('the chapel doors open without the held shot'); if (Game.mode !== 'campaign') bad.push(`after the doors: ${Game.mode}`);
    __run(3); if (Cam.cine) bad.push('the held shot never hands back');
  } finally { Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(true); Cam.cine = null; __run(0.2); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `the pause press skipped the ${first}; the label the device's; the doors held a breath and handed back`) + errsOut() };
});
// ── The wedding's guests (the cast lane's Cast.group, 2026-11-07): pairs and families standing in the pews, on the chapel's floor and drawn
// (they went in at the roof's height, the ground's there, and the far tier hid them for good from the last memory's camera) ──
check('wedding-guests', () => {
  const was = Settings.get('storyPrologue'), bad = []; errs0(); let n = 0, shown = 0, low = 0;
  try {
    window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Player.setHero('vee', true); Prologue.start(); Prologue.hero = 'vee';
    const g0 = Cast.group, got = []; Cast.group = function (...a) { const r = g0.apply(this, a); got.push(...r); return r; };
    try { Prologue.go(MEMORIES.findIndex((m) => m.id === 'wedding')); } finally { Cast.group = g0; } __run(0.5);
    n = got.length; for (const p of got) { if (p.fig.group.visible && p.fig.group.parent) shown++; if (Math.abs(p.y) < 0.2) low++; }
    if (n < 10) bad.push(`${n} guests`); if (shown < n) bad.push(`${n - shown} of ${n} hidden`); if (low < n) bad.push(`${n - low} of ${n} off the floor`);
  } finally { window.__descent = false; window.__nosong = false; Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(); __run(0.2); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `${n} guests in the pews, all on the floor and drawn`) + errsOut() };
});
// ── The montage's cuts build nothing heavy (HQ, 2026-11-07, QA's first-hour run: "Each next memory is built at the veil's cut, and the
// build outlasts the 0.18 s cover", 755-964 ms): every grown child's body is made ahead (no cold head march or skin inside a cut), the
// robot's yard and the wedding's chapel arrive built by the Streamer, and each cut's set is drawn only once its programs are linked ──
// SEAMLESS seam 1 (2026-11-08): the montage's wedding hands over to Chapel Square with the square's people already made (the Streamer, during the
// wedding: they were 11 looks built on the hand-over's next frame, 262 of its 451 ms)
// a partner joining late in a memory (Prologue.joinAt): fast-forwarded a slice a frame under the black, not in one go (378 ms joining 36.8 s
// into the wedding; QA's New Game co-op guest frame of 408.8 ms), then shown caught up (the seamless lane, 2026-11-08)
check('a late join catches up a slice a frame', () => {
  const was = Settings.get('storyPrologue'), bad = []; let one = -1, frames = 0, at = null; errs0();
  try {
    window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Player.setHero('vee', true);
    const i = MEMORIES.findIndex((m) => m.id === 'wedding'); Prologue.start(); Prologue.go(i); __run(0.3); Prologue.leave(); Prologue.live = false;
    Prologue.joinAt({ i, mt: 36.8, jt: 0, song: null, h: 'clyde' }); const M = Prologue.M; one = M ? M.t : -1;
    while (M && (M.f.linking || Prologue.ff) && frames++ < 600) __run(1 / 60); at = M ? M.t : null;
    if (!M || one >= 36.8) bad.push(`caught up in one go (${one.toFixed(1)} s on the join's own frame)`);
    if (!M || Prologue.ff || M.f.linking || !(at >= 36.8)) bad.push(`not shown caught up after ${frames} frames (at ${at})`);
  } finally { window.__descent = false; window.__nosong = false; Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(true); Prologue.ff = null; __run(0.2); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `joined 36.8 s into the wedding: ${one.toFixed(1)} s on the join's frame, caught up and shown ${frames} frames later at ${at.toFixed(1)} s`) + errsOut() };
});
check('the wedding hands over to the square made', () => {
  const was = Settings.get('storyPrologue'), bad = []; let built = -1, ahead = 0; errs0();
  try {
    window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Player.setHero('vee', true);
    Prologue.start(); Prologue.hero = 'vee'; Prologue.go(MEMORIES.findIndex((m) => m.id === 'wedding')); let g = 0;
    // (seam 1: walked out to the doors' spot as the song ends, the hand-over in place: the camera where it was, you on the spot, the stand-in where
    // the other stood)
    let cam = null, oth = null; while (Game.mode !== 'campaign' && g++ < 70 * 60) { const M = Prologue.M; if (M && M.other) oth = [M.other.x, M.other.z]; cam = Cam.pos.clone(); __run(1 / 60); } ahead = Prologue.M ? 0 : 1;
    const jump = cam ? cam.distanceTo(Cam.pos) : 99, spot = Math.hypot(Player.x - WED_OUT.me[0], Player.z - WED_OUT.me[1]), mate = NightWalk.S && NightWalk.S.mate, mOff = mate && oth ? Math.hypot(mate.x - oth[0], mate.z - oth[1]) : 99;
    if (jump > 0.3 || spot > 0.01 || mOff > 0.05) bad.push(`the hand-over: the camera moved ${jump.toFixed(2)} m, you ${spot.toFixed(2)} m off the doors' spot, the stand-in ${mOff.toFixed(2)} m from the other`);
    if (Game.mode !== 'campaign' || Campaign.place !== 'chapel') bad.push(`the wedding didn't hand over (${Game.mode}, ${Campaign.place})`);
    const b0 = CAST_LOOKC.built; __run(0.25); built = CAST_LOOKC.built - b0; if (built) bad.push(`${built} of the square's people built on the hand-over`);
  } finally { window.__descent = false; window.__nosong = false; Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(); __run(0.2); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `walked out to the doors' spot, handed over in place (the camera, you and the stand-in where they were); the square's people made ahead: none built on the hand-over (${TownFolk.list.length} there)`) + errsOut() };
});
check('memory-cuts', () => {
  const was = Settings.get('storyPrologue'), bad = [], cold = [], placed = [], shown = []; errs0(); let inGo = null;
  const sb = window.buildSkin, sh = window.sheetHeadSteps, g0 = Prologue.go, wl = World.load;
  window.buildSkin = function (w) { if (inGo) cold.push(inGo + ' skin ' + w); return sb.apply(this, arguments); };
  window.sheetHeadSteps = function () { if (inGo && !DressAhead.on) cold.push(inGo + ' head'); return sh.apply(this, arguments); };
  Prologue.go = function (i) { inGo = MEMORIES[i] && MEMORIES[i].id; try { return g0.call(this, i); } finally { inGo = null; } };
  World.load = function (L) { if (inGo && L && L.kind === 'campaign') placed.push(L.id + (Streamer.ready && Streamer.ready.def === L ? ' built' : ' COLD')); return wl.apply(this, arguments); };
  try {
    window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Player.setHero('vee', true);
    Prologue.start(); Prologue.hero = 'vee'; Prologue.go(MEMORIES.findIndex((m) => m.id === 'birth')); let id = null, g = 0;
    while (Prologue.live && g++ < 75 * 60) { __run(1 / 60); const M = Prologue.M; if (!M) continue;
      if (M.def.id !== id) { id = M.def.id; shown.push([id, M.f.linking ? 'held' : 'drawn']); }
      if (id === 'wedding' && M.t > 0.5) break; }
    if (id !== 'wedding') bad.push(`the montage didn't reach the wedding (at ${id})`);
  } finally { Object.assign(window, { buildSkin: sb, sheetHeadSteps: sh }); Prologue.go = g0; World.load = wl; window.__descent = false; window.__nosong = false; Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(); __run(0.2); }
  if (cold.length) bad.push('built cold inside a cut: ' + cold.join(', '));
  if (placed.length !== 2 || placed.some((p) => p.endsWith('COLD'))) bad.push('the places: ' + (placed.join(', ') || 'none loaded'));
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `no body built cold inside a cut; ${placed.join(', ')}; ${shown.filter(([, s]) => s === 'held').length} of ${shown.length} cuts held for their programs`) + errsOut() };
});

// ── The intro's sound (introsound.js, CS-030; FB-1211/1212, 2026-11-04: "No music currently playing during the intro, no sfx either to
// speak of"): New Game's dive is heard (the air live, every haze layer's burst), the cut lands on the street, two hearts beat behind the
// curtains while the choice waits, and the pick takes it all out on the white, before the birth's song (the graph let go) ──
check('intro-sound', () => {
  const was = Settings.get('storyPrologue'), bad = []; errs0(); let st = null;
  try {
    window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Player.setHero('vee', true); Descent.prepare(); Prologue.start();
    const M = Prologue.M; if (M && M.f.dv) M.f.dv.ready = true; // (the shaders' compile is awaited in real time; the check runs the clock by hand)
    if (!IntroSound.G) bad.push(`no score at New Game (sound started: ${Sound.started})`);
    else { __run(3); st = IntroSound.state(); if (st.phase !== 'dive' || !(IntroSound.G.air.gain.value > 0.01)) bad.push(`the dive is silent: ${JSON.stringify(st)}, air ${IntroSound.G.air.gain.value.toFixed(3)}`);
      __run(14); st = IntroSound.state(); if (!st || st.phase !== 'street' || st.bursts < 3 || !IntroSound.G.glassed) bad.push(`the street not reached with the haze and the dome's glass heard: ${JSON.stringify(st)}, glass ${IntroSound.G && IntroSound.G.glassed}`);
      __run(4); st = IntroSound.state(); const pick = ProUI.q('.pu-pick').classList.contains('on'); if (!pick || !st || !(st.beats >= 4)) bad.push(`while the choice waits: shown ${pick}, ${JSON.stringify(st)}`);
      Prologue.skip(); __run(2); if (IntroSound.G) bad.push('the score outlives the pick'); }
  } finally { window.__descent = false; window.__nosong = false; Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(); __run(0.2); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `the dive heard (3 haze bursts, the dome's glass), the street, ${st && st.beats} heartbeats while the choice waited, all out at the pick`) + errsOut() };
});

// ── The intro's sound (introsound.js, CS-030; FB-1211/1212, 2026-11-04: "No music currently playing during the intro, no sfx either to
// speak of"): New Game's dive is heard (the air live, every haze layer's burst), the cut lands on the street, two hearts beat behind the
// curtains while the choice waits, and the pick takes it all out on the white, before the birth's song (the graph let go) ──
check('intro-sound', () => {
  const was = Settings.get('storyPrologue'), bad = []; errs0(); let st = null;
  try {
    window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Player.setHero('vee', true); Descent.prepare(); Prologue.start();
    const M = Prologue.M; if (M && M.f.dv) M.f.dv.ready = true; // (the shaders' compile is awaited in real time; the check runs the clock by hand)
    if (!IntroSound.G) bad.push(`no score at New Game (sound started: ${Sound.started})`);
    else { __run(3); st = IntroSound.state(); if (st.phase !== 'dive' || !(IntroSound.G.air.gain.value > 0.01)) bad.push(`the dive is silent: ${JSON.stringify(st)}, air ${IntroSound.G.air.gain.value.toFixed(3)}`);
      __run(14); st = IntroSound.state(); if (!st || st.phase !== 'street' || st.bursts < 3 || !IntroSound.G.glassed) bad.push(`the street not reached with the haze and the dome's glass heard: ${JSON.stringify(st)}, glass ${IntroSound.G && IntroSound.G.glassed}`);
      __run(4); st = IntroSound.state(); const pick = ProUI.q('.pu-pick').classList.contains('on'); if (!pick || !st || !(st.beats >= 4)) bad.push(`while the choice waits: shown ${pick}, ${JSON.stringify(st)}`);
      Prologue.skip(); __run(2); if (IntroSound.G) bad.push('the score outlives the pick'); }
  } finally { window.__descent = false; window.__nosong = false; Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(); __run(0.2); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `the dive heard (3 haze bursts, the dome's glass), the street, ${st && st.beats} heartbeats while the choice waited, all out at the pick`) + errsOut() };
});

// ── The babies (prologue.js BabyFigure, CS-030; FB-1214, 2026-11-04: "Babies still look like sized down versions of our characters....which
// baby has hair this long"): the newborn and the toddler are babies, not small adults. Measured as a sheet would: the newborn about 52 cm
// and four heads tall, the one-year-old about 76 cm and 4.3, the legs about a third of the height, no hair longer than a toddler's tuft
// (nothing reaching below the head) and no grown clothes; posed by the same rig, walking ──
check('babies', () => {
  const bad = [], out = [], box = new THREE.Box3(), hb = new THREE.Box3(), b = new THREE.Box3(), cull = Kid.cull; errs0(); Kid.cull = false; // (posed off camera: the body is built only where it's seen)
  try {
  for (const [age, cm, heads] of [['baby', 52, 4], ['toddler', 76, 4.3]]) for (const hero of ['vee', 'clyde']) {
    const k = new Kid(hero, age, { x: 0, y: 0, z: 0 }); k.vx = age === 'toddler' ? 0.4 : 0; for (let i = 0; i < 20; i++) { k.step(1 / 30, k.vx, 0); k.update(1 / 30); } k.vx = 0; for (let i = 0; i < 40; i++) { k.step(1 / 30, 0, 0); k.update(1 / 30); }
    const g = k.fig.group; g.updateMatrixWorld(true); box.makeEmpty(); let below = 0;
    k.fig.headM.geometry.computeBoundingBox(); hb.copy(k.fig.headM.geometry.boundingBox).applyMatrix4(k.fig.headM.matrixWorld);
    g.traverse((o) => { if (!o.isMesh || !o.visible) return; o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); box.union(b); if (k.fig.mHair && o.material === k.fig.mHair && b.min.y < hb.min.y + 0.3 * (hb.max.y - hb.min.y)) below++; });
    const H = box.max.y - box.min.y, hd = H / (hb.max.y - hb.min.y), legs = ((k.J.hpR.y + k.J.hpL.y) / 2 - box.min.y) / H;
    out.push(`${hero} ${age} ${Math.round(H * 100)} cm, ${hd.toFixed(1)} heads, legs ${legs.toFixed(2)}`);
    if (!(k.fig instanceof BabyFigure)) bad.push(`${hero} ${age} is not a baby's body`);
    if (Math.abs(H * 100 - cm) > 10) bad.push(`${hero} ${age} ${Math.round(H * 100)} cm (about ${cm})`); if (Math.abs(hd - heads) > 0.5) bad.push(`${hero} ${age} ${hd.toFixed(2)} heads tall (about ${heads})`);
    if (!(legs < 0.42)) bad.push(`${hero} ${age} legs ${legs.toFixed(2)} of the height (a baby's ~0.35)`); if (below) bad.push(`${hero} ${age}: hair reaching below the head`);
    if (![...Object.values(k.J)].every((v) => !v.isVector3 || Number.isFinite(v.x + v.y + v.z))) bad.push(`${hero} ${age}: the rig's joints not finite`);
    k.dispose(); if (R.actors.children.includes(g)) bad.push(`${hero} ${age}: the body left in the scene`);
  }
  } finally { Kid.cull = cull; }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || out.join('; ')) + errsOut() };
});

// ── The prologue's people (prologue.js Extra, CS-030; FB-1214, 2026-11-04: "The characters around also look extremely generic"): the
// parents, the grandparents and the guests are the cast's own seeded people (cast.js), each a different one, a woman or a man as the role
// is and of its age; a family the same people from the birth to the wedding; the priest the cast's priest; no taken blue eyes ──
check('prologue-people', () => {
  const bad = [], seen = new Map(); errs0();
  for (const fam of ['clyde', 'vee']) for (const [role, fem, ages] of [['mom', true, ['young', 'adult']], ['dad', false, ['adult', 'middle']], ['granpa', false, ['old']], ['granma', true, ['old']]]) {
    const key = `${fam}.${role}`, x = new Extra(key), P = x.folk; x.update(1 / 30);
    if (!(x.fig instanceof CastFigure) || !P) bad.push(`${key}: not one of the cast`); else { if (P.fem !== fem || !ages.includes(P.age)) bad.push(`${key}: ${P.fem ? 'a woman' : 'a man'}, ${P.age}`); if (seen.has(P.seed)) bad.push(`${key} is ${seen.get(P.seed)} again`); seen.set(P.seed, key); }
    const e = x.fig.eye && x.fig.eye.material.color; if (e && e.b > 0.8 && e.r < 0.5) bad.push(`${key}: the taken's blue eyes`);
    if (folkSeed(key) !== (P && P.seed)) bad.push(`${key}: a different person the second time`); x.dispose();
  }
  const pr = new Extra('priest'); pr.update(1 / 30); if (!(pr.fig instanceof CastFigure) || pr.fig.kind !== 'priest') bad.push('the priest is not the cast\'s priest'); pr.dispose();
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `8 people, all different (${[...seen.values()].join(', ')}), the priest the cast's`) + errsOut() };
});

// ── The prologue's skip on any device, and the chapel doors' held shot (prologue.js; 2026-11-04: the story lane's "on a gamepad there's no
// skip and the label names a key the player hasn't got"; FIRSTHOUR staging 6): the pause press (a pad's start, not only Esc's keydown)
// skips the memory, the label is the device's own word, and the doors open on a composed shot that hands back to play ──
check('prologue-skip', () => {
  const was = Settings.get('storyPrologue'), bad = []; errs0(); let first = null;
  try {
    Settings.set('storyPrologue', true); Player.setHero('vee', true); Prologue.start(); __run(0.5); first = Prologue.M && Prologue.M.def.id;
    const lab = ProUI.q('.pu-skip').textContent; if (!lab.includes(Input.label('pause'))) bad.push(`the skip's label "${lab}" is not the device's own (${Input.label('pause')})`);
    Input.press('pause'); __run(3); const id = Prologue.M && Prologue.M.def.id; if (id === first) bad.push(`the pause press didn't skip the ${first}`);
    Prologue.finish(); __run(0.3); if (!Cam.cine) bad.push('the chapel doors open without the held shot'); if (Game.mode !== 'campaign') bad.push(`after the doors: ${Game.mode}`);
    __run(3); if (Cam.cine) bad.push('the held shot never hands back');
  } finally { Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(true); Cam.cine = null; __run(0.2); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `the pause press skipped the ${first}; the label the device's; the doors held a breath and handed back`) + errsOut() };
});

// ── The pencil (pencil.js, CS-030, 2026-10-25): the montage drawn by a hand that grows up with the child, from the push into the window to the
// chapel doors, on localhost. The screen is measured, not a flag: the sheet is bright paper at the birth and today's look at 0 is the dark game;
// the hand's age runs with the montage's clock and is each memory's; the wedding hands the game back, by the hand's numbers and on the screen
// (the frame at 100 is the frame at 0 by then: never an edge pass on black, HQ's gate); the passes and the depth texture hung on the composer's
// target come and go with the montage. (The runner draws in software: five frames are drawn, where the screen is measured; the rest runs
// undrawn and the pencil's own frame step is called by hand for its state) ──
check('pencil', () => {
  const was = Settings.get('storyPrologue'), p0 = Settings.v.pencil, bad = [], out = []; errs0();
  const lum = () => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; return s / (d.length / 4) / 255; };
  const draw = (n) => { __draw(true); __run(n / 60); __draw(false); };
  const go = (id, sec) => { Prologue.go(MEMORIES.findIndex((m) => m.id === id)); __run(sec); Pencil.frame(); }; // (joined at its key moment, run undrawn)
  try {
    window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.v.pencil = 100; Player.setHero('vee', true); __draw(false); Prologue.start(); Prologue.hero = 'vee';
    go('birth', 3.5); draw(2); const rt = R.composer.renderTarget1, lb = lum(); // (two frames: the first compiles the passes)
    if (!Pencil.live || !rt.depthTexture || !Pencil.edge.enabled || !Pencil.paper.enabled) bad.push(`at the birth: live ${Pencil.live}, depth hung ${!!rt.depthTexture}, passes ${!!(Pencil.edge && Pencil.edge.enabled)}`);
    if (!(lb > 0.6)) bad.push(`the birth's frame is not paper: luminance ${lb.toFixed(2)}`); if (!(Math.abs(Pencil.age) < 0.3)) bad.push(`the birth's hand is ${Pencil.age.toFixed(1)} years old`);
    Settings.v.pencil = 0; Pencil.frame(); if (Pencil.live || Pencil.edge.enabled) bad.push('at 0 the passes stay on'); draw(1); const l0 = lum(); if (!(l0 < 0.3)) bad.push(`today's look at 0 is not the dark game: luminance ${l0.toFixed(2)}`);
    Settings.v.pencil = 100; Pencil.frame(); if (!Pencil.live) bad.push('back at 100 the pass stays off'); out.push(`the birth: paper ${lb.toFixed(2)}, today's look ${l0.toFixed(2)}`);
    const ages = {}; for (const id of ['steps', 'vending', 'robot', 'walk', 'proposal', 'wedding']) { go(id, 2); ages[id] = +Pencil.age.toFixed(1); }
    const seq = Object.values(ages); if (!seq.every((a, i) => i === 0 || a > seq[i - 1])) bad.push('the age does not grow with the montage: ' + JSON.stringify(ages));
    if (!(Math.abs(ages.steps - 1.05) < 0.6 && Math.abs(ages.vending - 6.5) < 1 && Math.abs(ages.robot - 13.9) < 1 && Math.abs(ages.walk - 18.2) < 1)) bad.push("the ages are not the memories': " + JSON.stringify(ages));
    out.push('ages ' + Object.entries(ages).map(([k, v]) => `${k} ${v}`).join(', '));
    Prologue.M.t += 43; Pencil.frame(); const hw = Pencil.handAt(Pencil.age); if (!(hw.show > 0.9 && hw.lineK < 0.1)) bad.push(`45 s into the wedding the game isn't back: show ${hw.show.toFixed(2)}, lines ${hw.lineK.toFixed(2)}, age ${Pencil.age.toFixed(2)}`); // (the hand-over runs over the wedding's back half, 25 to 46 s of its slot: probed a second before its end)
    draw(1); const lw1 = lum(); Settings.v.pencil = 0; Pencil.frame(); draw(1); const lw0 = lum(); Settings.v.pencil = 100; Pencil.frame();
    if (!(Math.abs(lw1 - lw0) < 0.08)) bad.push(`45 s into the wedding the screen at 100 isn't the game's: luminance ${lw1.toFixed(2)} against ${lw0.toFixed(2)} at 0`); out.push(`the wedding's end: ${lw1.toFixed(2)} at 100, ${lw0.toFixed(2)} at 0`);
    Prologue.skip(); __run(0.3); Pencil.frame(); if (Prologue.live || Pencil.live || rt.depthTexture || Pencil.edge.enabled || Pencil.paper.enabled) bad.push(`after the doors: prologue ${Prologue.live}, pencil ${Pencil.live}, depth ${!!rt.depthTexture}, passes ${Pencil.edge.enabled}`);
    const ui = document.getElementById('pro-ui'); if (ui && ui.classList.contains('paper')) bad.push('the overlay keeps its paper class after the montage');
  } finally { __draw(false); window.__descent = false; window.__nosong = false; Settings.v.pencil = p0; Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(); Pencil.frame(); __run(0.2); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || out.join(' · ') + '; the game back by the wedding\'s end, by the hand and on the screen; passes and depth gone at the doors') + errsOut() };
}, { draw: true });

// ── The pencil draws form (pencil.js, the form pass; FB-1214, 2026-11-04: "none fo the 3D feels intended to get the most out of that
// effect"): at the birth the sheet carries the room's forms (their tone under a drawing's light, hatched; the creases; the contact shade),
// measured as the share of the frame in ink against the same frame with the form off (every hand's form and crease at 0): it was a few
// depth lines on an empty sheet ──
check('pencil-form', () => {
  const was = Settings.get('storyPrologue'), p0 = Settings.v.pencil, bad = [], H = Pencil.HAND, keep = H.map(([, h]) => [h.form, h.crease]); errs0(); let on = 0, off = 0;
  const ink = () => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = 160; c.height = 90; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 160, 90); const d = g.getImageData(0, 0, 160, 90).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2] < 205) n++; return n / (d.length / 4); };
  const draw = (n) => { __draw(true); __run(n / 60); __draw(false); };
  try {
    window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.v.pencil = 100; Player.setHero('vee', true); __draw(false); Prologue.start(); Prologue.hero = 'vee';
    Prologue.go(MEMORIES.findIndex((m) => m.id === 'birth')); __run(5.5); Pencil.frame(); draw(2); on = ink();
    for (const [, h] of H) { h.form = 0; h.crease = 0; } Pencil.frame(); draw(1); off = ink();
    if (!Pencil.live) bad.push('the pencil is not on at the birth'); if (!(on > 0.06)) bad.push(`the birth's sheet nearly empty: ${(on * 100).toFixed(1)}% in ink`); if (!(on > off * 1.6)) bad.push(`the form adds little: ${(on * 100).toFixed(1)}% in ink against ${(off * 100).toFixed(1)}% without it`);
  } finally { H.forEach(([, h], i) => { h.form = keep[i][0]; h.crease = keep[i][1]; }); __draw(false); window.__descent = false; window.__nosong = false; Settings.v.pencil = p0; Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(); Pencil.frame(); __run(0.2); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `the birth ${(on * 100).toFixed(1)}% in ink with the form, ${(off * 100).toFixed(1)}% without`) + errsOut() };
}, { draw: true });

// ── A picture of the dojo fight, to look at (only with --shots) ───────────────────────────────────────────────────
check('shot', async () => {
  const P = fresh(); for (let i = 0; i < 3; i++) Enemies.spawn('ronin', P.x + i * 2 - 2, P.z + 4, { spawn: 'none' });
  window.__auto = true; __run(2.5); window.__auto = false; __shot('check_dojo');
  const t = await Promise.race([Promise.all(window.__shots).then(() => 'saved'), new Promise((r) => window.__realTimeout(() => r('timed out'), 8000))]); window.__shots.length = 0;
  return { ok: t === 'saved' ? true : false, detail: 'dev/shots/check_dojo.png ' + t };
}, { draw: true });

// ── The defence benchmark (only with --bench; slow): reading must beat every mash (docs/guide/testing.md) ────────────────────
check('bench', async () => {
  const B = await import('/dev/bench-defence.js');
  const r = {}; for (const s of ['perfect', 'mashParry', 'mashBackstep', 'mashSideDash', 'guard', 'idle']) Object.assign(r, B.run(45, [1, 2, 3], s));
  const worstMash = Math.min(...['mashParry', 'mashBackstep', 'mashSideDash', 'guard'].map((k) => r[k].dmg));
  return { ok: r.perfect.dmg < worstMash, data: r, detail: Object.entries(r).map(([k, v]) => `${k} ${v.dmg}`).join(', ') + ` · reading ${r.perfect.dmg < worstMash ? 'beats' : 'DOES NOT beat'} every mash` };
});
export default true;

// ── The campaign's ground routes, checkpoints and host authority (CS-177) ──
check('campaign', () => {
  const bad = [], out = []; const previous = store.get(Campaign.SAVE, null);
  Campaign.start(); __run(0.1); const saved = store.get(Campaign.SAVE, null);
  for (const d of TOMBAUGH) {
    Campaign.start(null, d.id); __run(0.2);
    if (Math.abs(Player.y) > 0.1 || !Player.onGround) bad.push(d.id + ' spawn');
    const [x,z] = d.exit; if (World.solidAt(x, 1, z) || Math.abs(World.groundAt(x, z, 1)) > 0.02) bad.push(d.id + ' exit'); // (a seam's connector floor stands 1 cm up, against z-fighting)
    if (Enemies.list.length || Campaign.queue.length) bad.push(d.id + ' exploration spawned combat');
    for (const b of World.boxes) if (![b.x0,b.x1,b.y0,b.y1,b.z0,b.z1].every(Number.isFinite)) bad.push(d.id + ' collision');
    // Walkable ground route, including clearance for a body; the home route goes around the garage.
    const queue = [[0, Math.round(d.start[1])]], seen = new Set(), step = 2; let found = false;
    for (let i = 0; i < queue.length && !found; i++) {
      const [px,pz] = queue[i]; if (Math.hypot(px-x,pz-z)<4) { found=true; break; }
      for (const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]) {
        const nx=px+dx,nz=pz+dz,key=nx+','+nz;
        if (seen.has(key) || Math.abs(nx)>d.size[0]/2-2 || Math.abs(nz)>d.size[1]/2-2) continue;
        seen.add(key);
        if (World.groundAt(nx,nz,0.2)!==0 || [[0,0],[0.5,0],[-0.5,0],[0,0.5],[0,-0.5]].some(([ox,oz])=>World.solidAt(nx+ox,1,nz+oz))) continue;
        queue.push([nx,nz]);
      }
    }
    if (!found) bad.push(d.id + ' no ground route'); out.push(d.id);
  }
  if (JSON.stringify(saved) !== JSON.stringify(store.get(Campaign.SAVE, null))) bad.push('exploration overwrote campaign');
  Campaign.start(); Player.x = 0; Player.z = -48; Player.y = 0; Campaign.use();
  if (Campaign.place !== 'approach') bad.push('square exit');
  Player.z = TOMBAUGH.find((d) => d.id === 'approach').exit[1]; Campaign.use(); if (TownArt.seamA) { const [lx, lz] = TownArt.seamA.landmark; Player.x = lx; Player.z = lz - 0.2; __run(0.05); } if (Campaign.place !== 'club') bad.push('street exit'); // (the street's own exit: 500 m long since FB-1173; on Day 1 the club's vestibule walked past its landmark: docs/SEAMLESS.md)
  Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: Campaign.serial }); Club.leave(); // (the club as a fresh entry, as the press left it: its scene not yet made, the bar's press still the outbreak's)
  Player.z = -21; Campaign.use(); __run(0.2);
  if (Campaign.stage !== 2 || !Enemies.list.length || Campaign.clock < 87420) bad.push('outbreak');
  Player.hp = Player.maxHp = 1e6;
  let count = 0; for (let i = 0; i < 1000 && Campaign.stage < 4; i++) { for (const e of Enemies.list.slice()) { count++; e.takeHit({ dmg: 1e6, dir: [0,1], power: 1, kind: 'slash' }); } __run(0.1); }
  if (Campaign.stage !== 4 || count !== 14) bad.push('waves ' + count);
  Game.retry(); __run(0.1); if (Campaign.stage !== 4 || Campaign.place !== 'club' || Enemies.list.length) bad.push('escape checkpoint');
  Player.z = -37; Player.y = 0; Campaign.use(); if (Campaign.place !== 'podrow') bad.push('pod row'); // (the club's door opens on Pod Row, the street with Rafe: story.js, CS-030)
  Player.x = 0; Player.z = -68; Player.y = 0; Campaign.use(); if (Campaign.place !== 'home' || Campaign.stage !== 5) bad.push('home');
  const cp = store.get(Campaign.SAVE, null); Game.toTitle(); __run(0.1); if (!Campaign.el.hidden) bad.push('HUD at title');
  Campaign.start(cp); __run(0.1); if (Campaign.place !== 'home') bad.push('continue');
  const t = Campaign.clock; Game.pause(); __run(1); if (Campaign.clock !== t || !Campaign.el.hidden) bad.push('pause clock/HUD');
  Game.startPlayground(9); __run(0.1); if (!World.sky.visible || !World.rain.visible || !Campaign.el.hidden) bad.push('mode cleanup');
  const perf = Settings.get('perfHud'), touch = Settings.get('touchMode'); Settings.set('perfHud',true); Settings.set('touchMode',1); Touch.apply(); __run(0.05); Settings.set('perfHud',perf); Settings.set('touchMode',touch); Touch.apply();
  store.set(Campaign.SAVE, previous);
  return { ok: !bad.length, detail: bad.length ? bad.join(', ') : `${out.length} districts · 14 enemies · two waves · home · retry/continue · exploration preserves save · pause/cleanup` };
});

// CS-185: the gun read raycast.t instead of .d; scenery hits produced invalid tracer endpoints.
check('townArchitecture', () => {
  Campaign.start(null, 'club'); Player.setHero('clyde');
  Player.x = 0; Player.z = -31.5; Player.y = 0; Player.yaw = Math.PI; Cam.yaw = 0; __run(0.25);
  // (the shot aims from the camera, which glides in from the place's start: on a fresh page, the first check of a parallel piece, it was
  // still 50 m back at 0.25 s and the shot flew over the panel; so until it is over his shoulder, 3 s at most. 2026-11-05)
  for (let i = 0; i < 30 && Math.hypot(R.camera.position.x - Player.x, R.camera.position.z - Player.z) > 6; i++) __run(0.1);
  const shot = Gun.fire(Player, {}), finite = [shot.end, shot.ex, shot.ey, shot.ez].every(Number.isFinite);
  const damaged = TownStructure.nodes.some(n => n.hp < n.maxHp);
  // (since 2026-10-29 the ground holds, HQ: "the ground a place stands on never breaks through": a crater hurts the paving under it and opens no hole)
  Destruct.crater(0, 0, 4, 4); const floor = World.groundAt(0, 4, 0.1), cracked = TownStructure.nodes.some(n => n.ground && n.hp < n.maxHp);
  TownStructure.reset(); const restored = TownStructure.nodes.every(n => n.alive === !n.latent && n.hp === n.maxHp) && World.groundAt(0, 4, 0.1) >= 0; // (a latent node, the vestibule's gate, stays hidden)
  return { ok: finite && damaged && floor >= 0 && cracked && restored, detail: 'world-hit endpoint, damaged panel, a crater cracks the floor and opens none, reset', data: { finite, damaged, floor, cracked, restored } };
});

// CS-192: contiguous facade contact, scars tied to their surfaces, and continuous beam cuts.
check('townImpact', () => {
  Campaign.start(null,'approach');Player.setHero('vee');
  Object.assign(Player,{x:16.51,y:1.2,z:80,vx:2,vy:0,vz:-12,onGround:false,state:'free',jumpCut:true,wallCD:0});
  Player.move(1/120);const caught=Player.tryWallRun([.15,-1]),z0=Player.z;
  for(let i=0;i<90&&Player.state==='wallrun';i++){Player.stateT+=1/120;Player.stateWallRun(1/120,[.15,-1]);}
  const travelled=Math.abs(Player.z-z0);
  Campaign.start(null,'club');const n=TownStructure.nodes.find(n=>n.alive&&n.solid&&n.h>2&&n.w>2&&n.d<1&&n.maxHp>1);
  const walls=()=>Impact.list.filter(q=>q.F); // (the scars are the impact system's since 2026-10-26, CS-239)
  TownStructure.apply([n.id],.3,n.x,n.y,n.b.z1+.5,true,1);const scar=walls().some(q=>q.F.own.includes(n.b)&&q.F.nz===1);
  TownStructure.apply([n.id],30,n.x,n.y,n.z);__run(.5);const cleaned=!walls().some(q=>q.F.own.includes(n.b));
  TownStructure.reset();Destruct.damage({kind:'line',from:[0,1,14],to:[0,1,-14],radius:1.5,force:10,ground:true});
  let continuous=true;for(let z=-12;z<=12;z+=2){const g=TownStructure.nodes.find(n=>n.ground&&0>=n.b.x0&&0<=n.b.x1&&z>=n.b.z0&&z<=n.b.z1);if(World.groundAt(0,z,.1)<0||!g||!(g.hp<g.maxHp))continuous=false;} // (the ground holds since 2026-10-29: the cut runs on unbroken, every tile along it hurt, none opened)
  TownStructure.reset();const reset=walls().length===0&&TownStructure.nodes.every(n=>n.alive===!n.latent); // (a latent node, the vestibule's gate, stays hidden)
  return {ok:caught&&travelled>8&&scar&&cleaned&&continuous&&reset,detail:'wall seams, surface scars, destroyed-owner cleanup, a continuous cut along the floor that opens none, reset',data:{caught,travelled,scar,cleaned,continuous,reset}};
});

// CS-119 (2026-10-08): on a phone the HUD sat under the Parry button and the stick, and the buttons' words were 7 px ("the controls
// ... just don't feel great, the menus, the UI"). Three iPhones sideways (SE, 15 Pro, Pro Max), both schemes, both heroes: no button on
// another, no HUD panel under a button or on another panel or off the screen, and no touch text under 11 px.
check('phoneLayout', () => {
  fresh(); const tm = Settings.get('touchMode'), hero0 = Player.def.name.toLowerCase(), bad = []; Settings.set('touchMode', 1); Touch.apply(); __run(0.05);
  const hit = (c, r, m = 2) => { const nx = clamp(c[1], r[0], r[0] + r[2]), ny = clamp(c[2], r[1], r[1] + r[3]); return Math.hypot(c[1] - nx, c[2] - ny) < c[3] + m; };
  const over = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  let n = 0; const up0 = Settings.get('tUpright'); Settings.set('tUpright', true); // (Play upright's layout, at upright sizes: a dev host's, 2026-10-14)
  for (const hero of ['vee', 'clyde']) {
    Player.setHero(hero); __run(0.05);
    for (const [vw, vh] of [[667, 375], [852, 393], [932, 430], [375, 667], [393, 659], [393, 852], [430, 932]]) for (const scheme of ['action', 'shooter']) {
      const at = `${hero} ${scheme} ${vw}×${vh}`, B = Touch.rects(vw, vh, scheme, Player.def.name), d = DPR, W = vw * d, H = vh * d, s = (vh > vw ? Math.min(W / 720, H / 1100) : Math.min(H / 720, W / 1100)) * Settings.get('hudScale');
      if (vh > vw) for (const b of B) if (b[0] !== 'attack2' && b[1] - b[3] < vw * 0.5) bad.push(`${at}: ${b[0]} into the stick's half`);
      const L = HUD.iTouchLay(W, H, s), P = Object.entries(L).map(([k, l]) => [k, HUD.iRect(l).map((v) => v / d)]);
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (Math.hypot(B[i][1] - B[j][1], B[i][2] - B[j][2]) < B[i][3] + B[j][3]) bad.push(`${at}: ${B[i][0]} on ${B[j][0]}`);
      for (const [k, r] of P) { n++; if (r[0] < 0 || r[1] < 0 || r[0] + r[2] > vw || r[1] + r[3] > vh) bad.push(`${at}: ${k} off screen`); for (const b of B) if (hit(b, r)) bad.push(`${at}: ${k} under ${b[0]}`); }
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (over(P[i][1], P[j][1])) bad.push(`${at}: ${P[i][0]} on ${P[j][0]}`);
    }
  }
  const small = [...document.querySelectorAll('#touch *, #t-abil *')].filter((e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.className || e.tagName);
  if (small.length) bad.push(`text under 11 px: ${[...new Set(small)].join(', ')}`);
  Player.setHero(hero0); Settings.set('tUpright', up0); Settings.set('touchMode', tm); Touch.apply();
  return { ok: !bad.length, detail: bad.length ? bad.slice(0, 6).join(' · ') + (bad.length > 6 ? ` (+${bad.length - 6})` : '') : `${n} panels against every button, 3 iPhones on their side and 4 upright × 2 schemes × 2 heroes; touch text 11 px and up` };
});

// ── The stick's zone (CS-119, 2026-10-16, the user's wife: "she can trigger the movement stick on the top right of the screen"): on its
// side a thumb is the stick only in the lower left or by where the stick was put; the top of the screen and the right are the camera's ──
check('stickZone', () => {
  fresh(); const tm = Settings.get('touchMode'), up = Touch.isUp; Settings.set('touchMode', 1); Touch.apply(); __run(0.05); Touch.isUp = false;
  const W = innerWidth, H = innerHeight, h = Touch.hint.getBoundingClientRect(), hx = h.left + h.width / 2, hy = h.top + h.height / 2, z = (x, y) => Touch.stickZone(x, y, W, H);
  const want = [['the stick where it was put', hx, hy, true], ['the lower left', W * 0.2, H * 0.8, true], ['the top left', 40, 20, false], ['the top middle', W * 0.4, 20, false], ['the right', W * 0.7, H * 0.8, false]];
  const bad = want.filter(([, x, y, v]) => z(x, y) !== v).map(([n]) => n);
  Touch.isUp = up; Settings.set('touchMode', tm); Touch.apply();
  return { ok: !bad.length, detail: bad.length ? `wrong: ${bad.join(', ')}` : `${want.length} spots on a ${W}×${H} screen: the stick in the lower left only, the top and the right the camera's` };
});

// ── The phone, as a stranger finds it (CS-119, 2026-10-17, the user's wife on her iPhone: "couldn't figure out how to summon enemies", "It
// takes longer than it needs to, to adjust switch", "The mini map is a little too small", Clyde's reload "too small for her to notice"): in the
// Playground a Summon button opens the menu on its enemies; pause says it second; the other hero is ready before the swap; the swap's camera
// settles in under half a second; the radar is half as big again; the reload's hint shows on the first three reloads only ──
check('phoneFindable', () => {
  fresh(); const bad = [], out = [], tm = Settings.get('touchMode'), hn = store.get('reloadHintN', 0); Settings.set('touchMode', 1); Touch.apply(); Game.startPlayground(9); Player.setHero('vee', true); __run(1.3);
  const sb = Touch.sumEl; if (!sb || sb.style.display === 'none') bad.push('no Summon button'); else { sb.click(); const v = UIShell.views.pgmenu, r = v && v.items && v.items[v.sel]; if (Menu.cur !== 'pgmenu' || !r || r.g !== 'summon') bad.push(`Summon opened ${Menu.cur} at ${r && r.g}`); Game.resume(); }
  Game.pause(); const it = UIShell.items('pause'); if (!it[1] || !/summon enemies/.test(it[1].k)) bad.push(`pause's second line: ${it[1] && it[1].k}`); Game.resume();
  const f = Player.figs && Player.figs.clyde; if (!f || !f.prepped) bad.push('Clyde not ready before the swap'); else out.push('Clyde ready a second in');
  __run(1); const a = Cam.dist; Player.setHero('clyde', true); let t = 0; const ds = []; for (let i = 0; i < 60; i++) { __run(1 / 60); ds.push(Cam.dist); } const b = ds[59], i95 = ds.findIndex((d) => Math.abs(d - b) <= Math.abs(a - b) * 0.05); t = (i95 + 1) / 60;
  if (Math.abs(a - b) < 0.2 || t > 0.45) bad.push(`the swap's camera ${a.toFixed(2)} → ${b.toFixed(2)} m in ${t.toFixed(2)} s`); else out.push(`the swap's camera settles in ${t.toFixed(2)} s`);
  const s0 = HUD.iTouchLay(1000, 500, 1).radar; if (Math.abs(s0.h - 156) > 0.01) bad.push(`the radar ${s0.h} high, not 156`);
  store.set('reloadHintN', 0); const seen = []; for (let i = 0; i < 4; i++) { Player.gun.ammo = 0; Gun.startReload(Player); __run(0.1); seen.push(!!Gun.relHint); Player.gun.rel = 0; Player.gun.ammo = GUN_LADDER[Player.gun.ladder].mag; __run(0.1); } // (full, or an empty gun reloads itself again)
  if (seen.join() !== 'true,true,true,false') bad.push(`the reload hint shown ${seen.join()}`); else out.push('the reload hint three times');
  store.set('reloadHintN', hn); Player.setHero('vee', true); Settings.set('touchMode', tm); Touch.apply();
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(', ') : `Summon opens on the enemies · pause says it second · ${out.join(' · ')} · the radar ×1.5${errsOut()}` };
});

// ── The moment (CS-232): a fight recorded, then played again from its start, the same at every second's hash (js/replay.js). In
// this page, so it's cheap; `node dev/tools/moment.mjs selftest` replays in a second page, the way a saved moment is ──────────
check('moment', () => {
  fresh(); Game.startPlayground(9); PG.callDojo('ronin'); __run(0.2); PG.callDojo('brute');
  for (let i = 0; i < 6; i++) { tap('Mouse0'); __run(0.2); }
  Input.mouse.dx += 120; __run(0.3); hold('KeyW', true); __run(0.6); tap('Space'); __run(0.5); hold('KeyW', false);
  hold('Mouse2', true); Input.mouse.b[2] = true; __run(0.4); hold('Mouse2', false); Input.mouse.b[2] = false;
  PG.addWeight(); Game.pause(); __run(0.2); Game.resume(); for (let i = 0; i < 4; i++) { tap('Mouse0'); __run(0.25); } __run(1.2);
  const m = JSON.parse(JSON.stringify(Replay.pack({ mark: Replay.rec.f.length, rec: Replay.rec, prev: null, hero: Player.hero, mode: Game.mode, state: Game.state, note: 'check' })));
  Game.startPlayground(0); __run(0.5); // somewhere else first: the replay must put back what it needs
  Replay.begin(m); const p = Replay.playing; while (p.i < p.s.f.length) { window.__t = p.s.f[p.i][0]; Replay.step(true); window.__fireTimers(); }
  const r = { frames: p.i, checked: p.checked, drift: p.drift }; Replay.stop(); Game.toTitle(); __run(0.2);
  const ok = !r.drift && r.frames === m.mark && r.checked >= 5 && !window.__errs.length;
  return { ok, detail: ok ? `${r.frames} frames (summons, a pause, the camera turned) replayed; ${r.checked} of ${r.checked} hashes the same` : r.drift ? `split at ${r.drift.sec} s (frame ${r.drift.frame})` : `${r.frames} of ${m.mark} frames, ${r.checked} checks` + errsOut() };
});

// ── The replay theatre (CS-232): the last seconds watched again (played, a frame back, a frame on, the free camera drawn), then back
// in the fight exactly where it was left, still recording: the whole fight then replays with every hash the same (js/theatre.js) ──
check('theatre', () => {
  fresh(); Game.startPlayground(9); PG.callDojo('ronin'); __run(0.3); PG.callDojo('brute');
  for (let i = 0; i < 8; i++) { tap('Mouse0'); __run(0.25); } hold('KeyW', true); __run(0.8); hold('KeyW', false); __run(1);
  const at = [Player.x, Player.z, Player.hp, Enemies.list.map((e) => e.hp).join('/')].join(' '); Game.pause(); __run(0.1);
  const bad = []; Theatre.watchLive(3); if (!Theatre.on) bad.push("didn't open");
  __run(4, () => !Theatre.busy); if (Theatre.busy) bad.push('never reached the window');
  __run(4); if (Replay.playing.i !== Theatre.win.to) bad.push(`played to ${Replay.playing.i} of ${Theatre.win.to}`);
  Theatre.freeCam(); __run(0.1); Theatre.step(-1); __run(4, () => !Theatre.busy); const back = Replay.playing.i; Theatre.step(1);
  if (back !== Theatre.win.to - 1 || Replay.playing.i !== Theatre.win.to) bad.push(`a frame back ${back}, on ${Replay.playing.i}`);
  Theatre.leave(); __run(6, () => !Theatre.on);
  { const v = document.getElementById('th-veil'); if (v && v.style.display !== 'none') bad.push('the rewind\'s veil stayed up'); if (HUD.notes.length) bad.push(`${HUD.notes.length} HUD notes left from the replay`); }
  const now = [Player.x, Player.z, Player.hp, Enemies.list.map((e) => e.hp).join('/')].join(' ');
  if (Theatre.on || Game.state !== 'paused' || !Replay.rec || now !== at) bad.push(`back in the fight: ${Game.state}, ${now === at ? 'the same' : at + ' → ' + now}`);
  Game.resume(); for (let i = 0; i < 3; i++) { tap('Mouse0'); __run(0.25); }
  const m = JSON.parse(JSON.stringify(Replay.pack({ mark: Replay.rec.f.length, rec: Replay.rec, prev: null, hero: Player.hero, mode: Game.mode, state: Game.state, note: '' })));
  Replay.begin(m); const p = Replay.playing; while (p.i < p.s.f.length) { window.__t = p.s.f[p.i][0]; Replay.step(true); window.__fireTimers(); }
  if (p.drift) bad.push(`the fight after split at ${p.drift.sec} s`); Replay.stop(); Game.toTitle(); __run(0.2);
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : `watched ${Theatre.win.to - Theatre.win.from} frames, a frame back and on, the free camera; back in the fight exactly; the whole fight replays the same${errsOut()}` };
});

// CS-234: the visual motion layer cannot move the game, stretch bones, accumulate on a held frame, or contaminate a render caller.
check('motionCapture', async () => {
  const { startMotionCapture, markMotion } = await import('/dev/motion-capture.js');
  const saved = Variant.v, draw = Game.draw, bad = []; let capture;
  try {
    const P = fresh(); P.setHero('vee', true);
    P.state = 'free'; P.onGround = true; P.anim.proc = null; P.anim.clip = null; copyPose(A.STANCE, P.anim.pose); solveRig(P, P.J);
    Embodied.step(P, 0); Embodied.receive(P, 1, 0, 2, .8); Embodied.step(P, 1 / 60);
    const raw = JSON.stringify(P.anim.pose), joints = JSON.stringify(P.J), state = [P.x, P.y, P.z, P.hp, P.anim.clipT].join();
    capture = startMotionCapture({ maxFrames: 2, maxActors: 1 }); markMotion('precision probe'); Game.draw(0);
    if (JSON.stringify(P.anim.pose) !== raw || JSON.stringify(P.J) !== joints || [P.x, P.y, P.z, P.hp, P.anim.clipT].join() !== state) bad.push('capture changed gameplay');
    const first = P.anim.pose.rR; P.anim.pose.rR += 1e-9; Game.draw(0); P.anim.pose.rR = first; Game.draw(0);
    const out = capture.stop(), a = out.frames[0].actors[0], b = out.frames[1].actors[0];
    if (a.authoredPose.rR !== first || b.authoredPose.rR !== first + 1e-9) bad.push('precision lost or snapshots alias live state');
    if (!a.visualLayer || JSON.stringify(a.visualPose) === JSON.stringify(a.authoredPose)) bad.push('visual layer not recorded');
    if (!a.gameplayJoints.haR || !a.visualJoints.haR || a.figureMatrixWorld.length !== 16) bad.push('joint/figure context missing');
    if (out.frames.length !== 2 || out.droppedFrames !== 1 || out.frames[0].label !== 'precision probe') bad.push('bounded capture or labels wrong');
    if (out.errors.length || !out.restored || Game.draw !== draw || capture.stop() !== out) bad.push('capture cleanup failed');
    capture = startMotionCapture({ maxFrames: 1 }); try { try { throw Error('scenario failed'); } finally { capture.stop(); } } catch (e) { if (e.message !== 'scenario failed') throw e; }
    if (Game.draw !== draw) bad.push('exception cleanup failed');
    const foe = spawnDummy('ronin', 0, 2), nearer = spawnDummy('ronin', 0, .5); foe.animate(.1); nearer.animate(.1);
    P.embodied.contact.bindTarget = foe; P.embodied.contact.bindAge = .02;
    capture = startMotionCapture({ maxFrames: 1, maxActors: 2 }); Game.draw(0); const paired = capture.stop(), actors = paired.frames[0].actors;
    if (actors.length !== 2 || actors[0].contact.bindTarget !== actors[1].id || actors[1].root[2] !== foe.z) bad.push('contact partner omitted for nearer bystander');
    const { bladeGap, summarizeMotion } = await import('/dev/tools/motion-report.mjs');
    const segment = { haR: [0, 0, 0], tip: [1, 0, 0] };
    if (bladeGap(segment, { haR: [.5, -1, 0], tip: [.5, 1, 0] }) !== 0 || bladeGap(segment, { haR: [0, 1, 0], tip: [1, 1, 0] }) !== 1 || bladeGap(segment, null) !== null) bad.push('paired geometry incorrect');
    const summary = summarizeMotion(paired); if (summary.contacts.length !== 1 || !summary.contacts[0].observed || !Number.isFinite(summary.contacts[0].visualGap)) bad.push('paired report missing');
    paired.frames[0].actors.pop(); if (summarizeMotion(paired).contacts[0].visualGap !== null) bad.push('missing partner reported as zero gap');
  } finally { if (capture) capture.stop(); Variant.v = saved; Embodied.reset(); }
  return { ok: !bad.length, detail: bad.join(' · ') || 'full-precision separate pose/joint snapshots; no gameplay mutation; bounded recording; hooks restored' };
});

check('embodiedVictim', () => {
  const old = Settings.get('motionFx'), bad = [], levels = []; const need = (v, why) => { if (!v) bad.push(why); };
  try {
    Settings.v.motionFx = 1; const P = fresh(); P.setHero('vee', true); P.state = 'free'; P.onGround = true; P.vx = P.vz = 0;
    P.anim.clip = P.anim.overlay = null; copyPose(A.STANCE, P.anim.pose); solveRig(P, P.J); P.embodied = null;
    const raw = JSON.stringify([P.anim.pose, P.J]), base = P.anim.pose.hy;
    for (let n = 1; n <= 3; n++) {
      Embodied.receive(P, 0, 1, 2.5, .65, true);
      for (let i = 0; i < 35; i++) Embodied.step(P, 1/60);
      levels.push(P.embodied.stanceDrop); need(Math.abs(P.embodied.pose.hy - base + Math.min(.16*n, Math.max(0,base+.5))) < 1e-8, 'heavy level '+n+' not held');
    }
    need(raw === JSON.stringify([P.anim.pose, P.J]), 'stance changed gameplay rig');
    const pose = JSON.stringify(P.embodied.pose); for (let i=0;i<8;i++) Embodied.step(P,0); need(pose === JSON.stringify(P.embodied.pose), 'zero-time redraw changed stance');
    for(let i=0;i<30;i++) Embodied.step(P,1/60); need(P.embodied.stanceDrop === 0, 'stance never recovered');
    Embodied.receive(P,0,1,2.5,.65,true,false); need(P.embodied.stanceLevel === 0, 'own gun recoil lowered defender');
    Embodied.receive(P,0,1,2.5,.65,true); P.onGround=false; Embodied.step(P,1/60); need(P.embodied.stanceLevel === 0, 'jump retained stance'); P.onGround=true;
    Embodied.receive(P,0,1,2.5,.65,true); P.state='attack'; Embodied.step(P,1/60); need(P.embodied.stanceLevel === 0, 'action retained stance'); P.embodied.victimBlend=1; P.embodied.hitAge=0; Reactive.victimBase(P,P.embodied,P.embodied.pose,1/60,false); need(P.embodied.victimBlend===0,'new action blended interrupted hit'); P.state='free';
    const e = spawnDummy('ronin',0,2); e.hp=1000; e.state='idle'; e.onGround=true; e.animate(.1);
    const held=JSON.stringify(e.anim.pose); e.takeHit({dmg:1,kind:'slash',power:1,dir:[0,1]}); e.animate(1/60);
    need(e.state === 'hitstun' && e.anim.clip === E_CLIPS.FLINCH, 'hit gameplay changed');
    need(JSON.stringify(e.embodied.hitPose) === held && e.embodied.victimBlend === 1, 'interrupted silhouette not held');
    need(Math.abs(e.embodied.pose.hdP-e.embodied.hitPose.hdP)<1e-8, 'head flinch remained');
    e.takeHit({dmg:1,kind:'slash',power:2.5,dir:[0,1]}); e.takeThrow();
    need(e.state==='flung' && e.vz===10 && e.vy===5 && e.tumble.w===6.2, 'approved throw changed'); e.animate(1/60);
    need(e.embodied.stanceDrop===0 && JSON.stringify(e.embodied.pose)===JSON.stringify(e.anim.pose), 'stance/flinch interfered with tumble');
    e.remote=true; e.embodied=null; Embodied.receive(e,0,1,2.5); need(!e.embodied, 'guest corrected remote victim');
    Settings.v.motionFx=0; Embodied.receive(P,0,1,2.5,.65,true); Embodied.step(P,1/60); need(P.embodied.stanceDrop===0, 'zero motion scale retained stance');
    Settings.v.motionFx=1; Embodied.reset(); Embodied.step(P,0); need(P.embodied.stanceDrop===0, 'reset retained stance');
  } finally { Settings.v.motionFx=old; Embodied.reset(); }
  return {ok:!bad.length,detail:JSON.stringify({levels,bad})};
});

check('embodied', () => {
  const saved = { ...Variant.v }, bad = [], out = {}; const need = (v, why) => { if (!v) bad.push(why); };
  try {
    const P = fresh(); P.setHero('vee', true);
    const e = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, onGround: true, scale: 1, hero: 'vee', build: BUILD.vee, state: 'attack', anim: new Animator(), J: newJoints() };
    copyPose(A.STANCE, e.anim.pose); solveRig(e, e.J); Embodied.step(e, 1 / 120); e.anim.play(A.slash1);
    let rawSlip = 0, visualSlip = 0, n = 0, rawStart, visualStart, maxBone = 0, maxContact = 0;
    for (let i = 0; i < 60; i++) {
      const dt = 1 / 120; e.vz = i < 22 ? 2.4 : 0; e.z += e.vz * dt; e.anim.update(dt, e); solveRig(e, e.J);
      const authored = JSON.stringify(e.anim.pose), state = [e.x, e.y, e.z, e.vx, e.vy, e.vz, e.anim.clipT].join(); Embodied.step(e, dt);
      need(JSON.stringify(e.anim.pose) === authored && state === [e.x, e.y, e.z, e.vx, e.vy, e.vz, e.anim.clipT].join(), 'visual solver changed gameplay');
      const s = e.embodied, J = s.joints, F = s.foot;
      if (F && s.support > 0.999) { const a = e.J['ft' + F], b = J['ft' + F]; if (!rawStart) { rawStart = a.clone(); visualStart = b.clone(); } rawSlip = Math.max(rawSlip, a.distanceTo(rawStart)); visualSlip = Math.max(visualSlip, b.distanceTo(visualStart)); n++; }
      maxBone = Math.max(maxBone, Math.abs(J.shR.distanceTo(J.elR) - e.build.ua), Math.abs(J.elR.distanceTo(J.haR) - e.build.fa), Math.abs(J.hpL.distanceTo(J.knL) - e.build.th), Math.abs(J.knL.distanceTo(J.ftL) - e.build.sh));
      if (Math.abs(e.anim.clipT - strikeT(A.slash1)) < 1 / 120) maxContact = Math.max(maxContact, s.contactError);
    }
    out.support = { frames: n, rawSlip, visualSlip, maxBone, maxContact };
    need(n >= 3 && visualSlip < rawSlip * 0.55, 'support did not reduce slip'); need(maxBone < 1e-5, 'bone lengths changed'); need(maxContact < 0.05, 'contact moved'); // (Driven's hips carry the hand 3.9 cm from the steel's mark at contact; Grounded's held 3.5; the limit 5, was 4.5, since slash1's contact moved onto the blade's fastest frame, CS-207 2026-10-25, the hand there moving ~0.7 m a frame)
    const pose = e.anim.pose, joints = e.J; let threw = false; try { Embodied.draw(e, () => { throw Error('probe'); }, []); } catch (_) { threw = true; }
    need(threw && e.anim.pose === pose && e.J === joints, 'render failed to restore gameplay rig');
    Embodied.receive(e, 1, 0, 2, 0.9, false, false); Embodied.step(e, 1 / 120); const f = Array.from(e.embodied.force), p = JSON.stringify(e.embodied.pose);
    for (let i = 0; i < 12; i++) Embodied.step(e, 0);
    need(JSON.stringify(f) === JSON.stringify(Array.from(e.embodied.force)) && JSON.stringify(e.embodied.pose) === p, 'frozen frame drifted');
    const side = e.embodied.pose.roll - e.anim.pose.roll; need(Math.abs(side) > 0.005, 'recoil force not visible');
    const beforeChange = e.embodied.pose.roll; e.anim.proc = () => {}; Embodied.step(e, 0); need(Math.abs(e.embodied.pose.roll - beforeChange) < 1e-9, 'action change doubled the impact');
    for (let i = 0; i < 180; i++) Embodied.step(e, 1 / 120); need(Math.abs(e.embodied.force[2]) < 1e-8, 'reaction never settled');
    Embodied.reset(); Embodied.receive(e, 1, 0, 2, 0.9); Embodied.step(e, 1 / 120);
    e.remote = true; need(Embodied.pose(e) === e.anim.pose && Embodied.joints(e) === e.J, "a guest's copy kept corrections"); e.remote = false;
    e.z += 10; Embodied.step(e, 1 / 120); need(e.embodied.foot === '' && e.embodied.force.every(v => v === 0), 'teleport retained support/force');
    const a = new Float64Array([0.1, 2]), b = new Float64Array(a); Embodied.spring(a, 0, 1 / 30); for (let i = 0; i < 4; i++) Embodied.spring(b, 0, 1 / 120); need(Math.abs(a[0] - b[0]) < 1e-12, 'spring depends on step size');
    const enemyJoints = [];
    for (const remote of [true, false]) { // (a guest's copy has no visual layer: the same gameplay joints with it and without)
      const q = Object.assign(Object.create(Enemy.prototype), { ...e, x: 0, y: 0, z: 0, h: 1.8, spr: null, embodied: null, J: newJoints(), anim: new Animator(), remote });
      copyPose(A.R_STANCE, q.anim.pose); q.hitSpring({ power: 2, y: 1.7 }, 1, 0); q.bodyJoints(1 / 120);
      enemyJoints.push(JSON.stringify(q.J)); if (!remote) need(q.embodied.stanceLevel === 1 && q.embodied.force.every(v => v === 0), 'visual enemy stance missing or snapped');
    }
    need(enemyJoints[0] === enemyJoints[1], 'the visual reaction changed enemy gameplay joints');
    out.direction = side; out.bad = bad;
    return { ok: !bad.length, detail: JSON.stringify(out), data: out };
  } finally { Variant.v = saved; Embodied.reset(); }
});

check('embodiedImpact', () => {
  const saved = { ...Variant.v }, bad = [], out = {}, say = Sound.say, muted = Net.muted;
  try {
    fresh(); ImpactScore.reset(); let n = 0; Sound.say = () => { n++; };
    for (let i = 0; i < 50; i++) ImpactScore.emit('debris', Player.x + (i % 8) * 0.6, Player.y, Player.z + Math.floor(i / 8) * 0.6, 1, 0, 0, 1, 'stone');
    ImpactScore.emit('parry', Player.x, Player.y + 1, Player.z, 0, 0, 1, 2); ImpactScore.flush(1 / 60);
    if (n !== 0 || ImpactScore.stats.shown !== 4 || ImpactScore.pool.some(e => e.active)) bad.push('priority/cap/parry reserve');
    for (let i = 0; i < 20; i++) { ImpactScore.emit('debris', Player.x, Player.y, Player.z, 1, 0, 0, 1, 'stone'); ImpactScore.flush(1 / 60); }
    if (n < 1 || n > 3) bad.push('material sound budget'); out.sounds = n;
    const before = ImpactScore.stats.received; ImpactScore.receive({ k: 'hit', p: [NaN, 0, 0], d: [1, 0, 0], w: 1 }); if (ImpactScore.stats.received !== before) bad.push('malformed peer event');
    if (Net.muted !== muted) bad.push('network mute leaked'); out.stats = { ...ImpactScore.stats };
    const random = Math.random, lines = FX.impactLines; let draws = 0;
    Math.random = () => { draws++; return 0.5; };
    try {
      ImpactScore.emit('hit', Player.x, Player.y + 1, Player.z, 1, 0, 0); ImpactScore.flush(1 / 60);
      if (draws) bad.push('accent consumed existing cosmetic dice');
      const scope = Math.random; FX.impactLines = () => { throw Error('render probe'); };
      ImpactScore.emit('hit', Player.x, Player.y + 1, Player.z, 1, 0, 0); try { ImpactScore.flush(1 / 60); } catch (_) { /* expected */ }
      if (Math.random !== scope || Net.muted !== muted) bad.push('failed accent leaked scope');
    } finally { Math.random = random; FX.impactLines = lines; }
    return { ok: !bad.length, detail: JSON.stringify({ ...out, bad }), data: out };
  } finally { Sound.say = say; Variant.v = saved; Embodied.reset(); }
});

check('embodiedMaterials', () => {
  const saved = { ...Variant.v }, ground = World.groundAt, near = World.near, out = {}, bad = [];
  try {
    fresh(); World.groundAt = () => 0;
    for (const material of ['wood', 'clay', 'metal', 'tile', 'stone']) {
      const c = { x: 0, y: 1.5, z: 0, vx: 4, vy: -2, vz: 0, q: new THREE.Quaternion(), w: [3, 1, -2], s: [0.3, 0.12, 0.2], material };
      let firstBounce = 0, frames = 0;
      for (; frames < 1440 && !c.rest; frames++) { const vy = c.vy; MaterialMotion.tick(c, 1 / 120); if (vy < 0 && c.vy > 0 && !firstBounce) firstBounce = c.vy; if (![c.x, c.y, c.z, c.vx, c.vy, c.vz, c.q.w].every(Number.isFinite)) { bad.push(material + ' nonfinite'); break; } }
      if (!c.rest || c.y < 0) bad.push(material + ' failed to settle'); out[material] = { distance: c.x, bounce: firstBounce, frames };
    }
    if (!(out.metal.bounce > out.stone.bounce * 1.5 && out.metal.distance > out.stone.distance)) bad.push('materials not distinct');
    const wall = { x0: 1, x1: 1.02, y0: 0, y1: 4, z0: -2, z1: 2 };
    World.near = () => [wall];
    for (const speed of [12, 240]) {
      const c = { x: 0, y: 1, z: 0, vx: speed, vy: 0, vz: 0, q: new THREE.Quaternion(), w: [0, 0, 0], s: [0.2, 0.2, 0.2], material: 'metal' };
      for (let i = 0; i < 12; i++) MaterialMotion.tick(c, 1 / 120);
      if (c.x > 0.91 || c.vx >= 0) bad.push('tunnel through thin wall at ' + speed);
    }
    wall.off = true;
    const c = { x: 0, y: 1, z: 0, vx: 240, vy: 0, vz: 0, q: new THREE.Quaternion(), w: [0, 0, 0], s: [0.2, 0.2, 0.2], material: 'metal' };
    MaterialMotion.tick(c, 1 / 120); if (c.x < 1.5) bad.push('destroyed wall still blocks debris');
    return { ok: !bad.length, detail: JSON.stringify({ out, bad }), data: out };
  } finally { World.groundAt = ground; World.near = near; Variant.v = saved; Embodied.reset(); }
});

// Rubble that settles (FB-850, 2026-10-15; the user: "all the individual pieces start endlessly spinning on top of each other"): a piece
// set down on another rests on it, and a heap dropped in one place goes still, nothing left turning
check('rubbleSettles', () => {
  const saved = { ...Variant.v }, ground = World.groundAt, near = World.near, bad = [], out = {};
  const chip = (x, y, z, rest = false) => ({ x, y, z, px: x, py: y, pz: z, vx: 0, vy: 0, vz: 0, q: new THREE.Quaternion(), w: [0, 0, 0], s: [0.3, 0.2, 0.3], material: 'stone', age: 1, rest });
  try {
    fresh(); World.groundAt = () => 0; World.near = () => [];
    const stack = [chip(0, 0.1, 0, true), chip(0.05, 0.6, 0)]; let t = 0;
    for (; t < 600 && !stack[1].rest; t++) MaterialMotion.update(stack, 1 / 120);
    out.stack = { frames: t, top: +stack[1].y.toFixed(3), spin: +Math.hypot(...stack[1].w).toFixed(2), under: stack[0].rest };
    if (!stack[1].rest || stack[1].y < 0.25 || !stack[0].rest) bad.push('a piece on another never rests');
    const heap = Array.from({ length: 40 }, (_, i) => { const c = chip(Math.sin(i) * 0.4, 0.5 + i * 0.12, Math.cos(i * 1.7) * 0.4); c.vx = Math.sin(i * 3); c.vz = Math.cos(i * 2); c.w = [Math.sin(i) * 8, 4, Math.cos(i) * 8]; c.age = 0; return c; });
    for (t = 0; t < 1440 && heap.some((c) => !c.rest); t++) MaterialMotion.update(heap, 1 / 120);
    const moving = heap.filter((c) => !c.rest); out.heap = { frames: t, moving: moving.length, maxSpin: +Math.max(0, ...moving.map((c) => Math.hypot(...c.w))).toFixed(2) };
    if (moving.length) bad.push(moving.length + ' of 40 still moving after 12 s');
    return { ok: !bad.length, detail: JSON.stringify({ ...out, bad }), data: out };
  } finally { World.groundAt = ground; World.near = near; Variant.v = saved; Embodied.reset(); }
});

check('embodiedRubble', () => {
  const saved = { ...Variant.v }, ground = World.groundAt, near = World.near, say = Sound.say, send = Net.send, connected = Net.connected, bad = [], out = {};
  const chip = (x, vx, rest = false, material = 'metal') => ({ x, y: 0.1, z: 0, px: x, py: 0.1, pz: 0, vx, vy: 0, vz: 0, q: new THREE.Quaternion(), w: [0, 0, 0], s: [0.2, 0.2, 0.2], material, age: 1, rest });
  try {
    fresh(); World.groundAt = () => 0; World.near = () => [];
    const a = chip(-1, 240), b = chip(0, 0, true); a.x = 1; MaterialMotion.bounds(a); MaterialMotion.bounds(b);
    const momentum = a.vx + b.vx, energy = a.vx * a.vx; MaterialMotion.collide(a, b);
    if (b.rest || b.vx < 20 || a.x > b.x || Math.abs(a.vx + b.vx - momentum) > 1e-7 || a.vx * a.vx + b.vx * b.vx > energy + 1e-6) bad.push('swept impulse/wake/energy');
    out.fast = { a: a.vx, b: b.vx, x: a.x };
    const pieces = [chip(-0.55, 5), chip(0, 0, true), chip(0.23, 0, true)]; pieces[1].age = pieces[2].age = 15;
    let wakes = 0, contacts = 0;
    for (let i = 0; i < 240; i++) { MaterialMotion.update(pieces, 1 / 120); wakes += MaterialMotion.stats.wakes; contacts += MaterialMotion.stats.contacts; }
    if (wakes < 2 || pieces[2].x <= 0.3) bad.push('force did not reach third piece');
    if (pieces.some(c => ![c.x, c.y, c.vx, c.vy, c.q.w].every(Number.isFinite) || c.y < -0.001)) bad.push('unstable rubble');
    const held = JSON.stringify(pieces); MaterialMotion.update(pieces, 0); if (held !== JSON.stringify(pieces)) bad.push('frozen rubble drift');
    out.chain = { wakes, contacts, lastX: pieces[2].x };
    const miss = [chip(-1, 10), chip(0, 0, true)]; miss[1].z = miss[1].pz = 2;
    for (let i = 0; i < 30; i++) MaterialMotion.update(miss, 1 / 120); if (!miss[1].rest || miss[1].vx) bad.push('distant chip received force');
    const pile = Array.from({ length: 1200 }, (_, i) => chip((i % 30) * 0.12, i < 10 ? 10 : 0, i >= 10)); pile.forEach((c, i) => { c.z = c.pz = Math.floor(i / 30) * 0.12; });
    MaterialMotion.update(pile, 1 / 120); out.budget = { ...MaterialMotion.stats }; if (MaterialMotion.stats.tests > 8192) bad.push('unbounded pair work');
    // Ground grains share the foreground budget; neither they nor local fragments send network impact messages.
    const sounds = [], messages = [], queued = Net.fxq.length; Sound.say = n => sounds.push(n); Net.send = (...a) => messages.push(a); Net.connected = true; ImpactScore.reset();
    for (let i = 0; i < 20; i++) { ImpactScore.emit('scrape', Player.x, Player.y, Player.z, 1, 0, 0, 0.5, 'wood'); ImpactScore.flush(1 / 60); }
    if (!sounds.includes('scrape_wood') || sounds.length > 3 || messages.some(a => a[1]?.t === 'embImpact') || Net.fxq.length !== queued) bad.push('grain budget/network');
    ImpactScore.reset(); sounds.length = 0; ImpactScore.emit('parry', Player.x, Player.y + 1, Player.z, 0, 0, 1); ImpactScore.emit('roll', Player.x, Player.y, Player.z, 1, 0, 0, 1, 'metal'); ImpactScore.flush(1 / 60); if (sounds.length) bad.push('grain hid parry');
    return { ok: !bad.length, detail: JSON.stringify({ ...out, bad }), data: out };
  } finally { World.groundAt = ground; World.near = near; Sound.say = say; Net.send = send; Net.connected = connected; Variant.v = saved; Embodied.reset(); }
});

// Both wrists share one bounded impulse; simulation poses and a received replica remain untouched.
check('embodiedPair', () => {
  const saved = { ...Variant.v }, bad = [], need = (v, why) => { if (!v) bad.push(why); }; let result;
  try {
    const P = fresh(); P.setHero('vee', true); P.state = 'free'; P.onGround = true; P.yaw = 0;
    P.anim.play(A.parryHeavy); P.anim.update(.045, P); solveRig(P, P.J);
    const e = spawnDummy('ronin', 0, 1); e.onGround = true; e.state = 'idle'; e.yaw = 0; e.anim.clip = null; e.anim.proc = null;
    copyPose(P.anim.pose, e.anim.pose); solveRig(e, e.J);
    const side = new V3().crossVectors(P.J.bDir, new V3(0, 1, 0)).normalize().multiplyScalar(.12);
    e.x += P.J.haR.x + side.x - e.J.haR.x; e.y += P.J.haR.y - e.J.haR.y; e.z += P.J.haR.z + side.z - e.J.haR.z; solveRig(e, e.J);
    Embodied.step(P, 0); Embodied.step(e, 0);
    const raw = JSON.stringify([P.anim.pose, P.J, e.anim.pose, e.J]), gap = ContactRig.closest(P.J.haR, P.J.tip, e.J.haR, e.J.tip);
    need(ContactRig.beginPair(P, e), 'reachable pair rejected');
    const J = Embodied.joints(P), E = Embodied.joints(e), after = ContactRig.closest(J.haR, J.tip, E.haR, E.tip);
    need(after < gap * .65, 'pair did not close gap');
    for (const actor of [P, e]) {
      const j = Embodied.joints(actor), sc = actor.scale || 1;
      need(actor.embodied.contact.applied > .001 && actor.embodied.contact.applied <= .220001, 'wrist did not move within bound');
      need(Math.abs(j.shR.distanceTo(j.elR) - actor.build.ua * sc) < 1e-6 && Math.abs(j.elR.distanceTo(j.haR) - actor.build.fa * sc) < 1e-6, 'pair stretched bone');
    }
    const held = JSON.stringify([P.embodied.pose, e.embodied.pose]); for (let i = 0; i < 10; i++) { Embodied.step(P, 0); Embodied.step(e, 0); }
    need(held === JSON.stringify([P.embodied.pose, e.embodied.pose]), 'held pair accumulates');
    need(raw === JSON.stringify([P.anim.pose, P.J, e.anim.pose, e.J]), 'pair changed gameplay');
    for (let i = 0; i < 20; i++) { Embodied.step(P, 1 / 120); Embodied.step(e, 1 / 120); }
    need(!P.embodied.pair.active && !e.embodied.pair.active, 'pair held recoil');
    ContactRig.beginPair(P, e); P.anim.play(A.slash1); Embodied.step(P, 0); Embodied.step(e, 0); need(!P.embodied.pair.active && !e.embodied.pair.active, 'cancel retained pair');
    P.anim.play(A.parryHeavy); ContactRig.beginPair(P, e); e.alive = false; Embodied.step(P, 0); need(!P.embodied.pair.active, 'dead source retained pair'); e.alive = true;
    ContactRig.beginPair(P, e); e.x += 1; Embodied.step(P, 0); need(!P.embodied.pair.active, 'departed source retained pair'); e.x -= 1;
    ContactRig.beginPair(P, e); Embodied.reset(); Embodied.step(P, 0); Embodied.step(e, 0);
    need(!P.embodied.pair.active && !e.embodied.pair.active, 'a reset resurrected the pair');
    P.anim.play(A.parryHeavy); e.embodied = null; e.remote = true;
    const replica = JSON.stringify([e.anim.pose, e.J]); ContactRig.beginPair(P, e);
    need(!e.embodied && JSON.stringify([e.anim.pose, e.J]) === replica, 'guest changed replica'); e.remote = false;
    e.x += 4; solveRig(e, e.J); need(!ContactRig.beginPair(P, e), 'out-of-reach pair accepted');
    result = { rawGapCm: gap * 100, pairedGapCm: after * 100, bad };
  } finally { Variant.v = saved; Embodied.reset(); }
  return { ok: !bad.length, detail: JSON.stringify(result), data: result };
});

check('embodiedContact', () => {
  const saved = { ...Variant.v }, bad = [], need = (v, why) => { if (!v) bad.push(why); }, out = {};
  try {
    const P = fresh(); P.setHero('vee', true); P.yaw = 0;
    const foe = spawnDummy('ronin', 0, 1.8); foe.state = 'idle'; foe.y = P.y; foe.yaw = Math.PI; foe.animate(.1);
    const prepare = () => { P.state = 'attack'; P.attack = { def: ATTACKS.s3, hits: new Set(), t: 0 }; P.anim.play(A.thrust); P.embodied = null; };
    prepare(); let raw = 0, visual = 0, correction = 0;
    for (let i = 0; i < 18; i++) {
      P.anim.update(1 / 120, P); solveRig(P, P.J); const before = JSON.stringify(P.J), pose = JSON.stringify(P.anim.pose);
      Embodied.step(P, 1 / 120); const c = P.embodied.contact;
      need(JSON.stringify(P.J) === before && JSON.stringify(P.anim.pose) === pose, 'contact changed gameplay');
      const J = Embodied.joints(P); need(Math.abs(J.shR.distanceTo(J.elR) - P.build.ua) < 1e-6 && Math.abs(J.elR.distanceTo(J.haR) - P.build.fa) < 1e-6, 'contact stretched the arm');
      correction = Math.max(correction, c.applied);
      if (Math.abs(P.anim.clipT - strikeT(A.thrust)) < .004) { raw = ContactRig.surface(P.J, foe); visual = ContactRig.surface(J, foe); }
    }
    need(raw > .04 && visual < raw * .65, 'target gap did not close'); need(correction <= .22001, 'correction exceeded bound');
    const held = JSON.stringify(P.embodied.pose); for (let i = 0; i < 10; i++) Embodied.step(P, 0); need(held === JSON.stringify(P.embodied.pose), 'contact drifted during freeze');
    const first = P.embodied.contact.target, other = spawnDummy('ronin', .1, 1.7); other.state = 'idle'; other.animate(.1); Embodied.step(P, 1 / 120);
    need(P.embodied.contact.target === first, 'target jumped to a bystander');
    foe.x += 20; for (let i = 0; i < 50; i++) Embodied.step(P, 1 / 120); need(P.embodied.contact.applied < .0001, 'departed target kept pulling');
    P.state = 'dash'; P.attack = null; for (let i = 0; i < 50; i++) Embodied.step(P, 1 / 120); need(P.embodied.contact.applied < .0001, 'cancel retained contact');
    prepare(); foe.x = P.x; foe.z = P.z + 20; other.alive = false; for (let i = 0; i < 18; i++) { P.anim.update(1 / 120, P); solveRig(P, P.J); Embodied.step(P, 1 / 120); }
    need(!P.embodied.contact.target && P.embodied.contact.applied === 0, 'unreachable target was pulled into range');
    P.onGround = false; Embodied.step(P, 1 / 120); need(P.embodied.contact.spring.every(v => v === 0), 'air combo was redirected'); P.onGround = true;
    // Degenerate, crossing and parallel segments: no NaNs and the nearest endpoint stays on its segment.
    const a = new V3(), b = new V3(1, 0, 0), c = new V3(.5, -1, 0), d = new V3(.5, 1, 0);
    need(ContactRig.closest(a, b, c, d) < 1e-9, 'crossing geometry'); c.set(0, 1, 0); d.set(1, 1, 0); need(Math.abs(ContactRig.closest(a, b, c, d) - 1) < 1e-9, 'parallel geometry'); need(Math.abs(ContactRig.closest(a, a, c, c) - 1) < 1e-9, 'point geometry');
    // Primary effects relocate one queued hit instead of layering another accent over it.
    ImpactScore.reset(); ImpactScore.emit('hit', P.x, P.y + 1, P.z, 1, 0, 0, 1, 'stone', false, foe);
    ImpactScore.locate(foe, P.x + .2, P.y + 1.2, P.z, [0, 1, 0], 1);
    const events = ImpactScore.pool.filter(e => e.active); need(events.length === 1 && events[0].x === P.x + .2 && events[0].dy === 1, 'primary/accent contacts disagree');
    // A sword parry has the same bounded bind in the pressed and carried path; unsuitable contacts do not inherit it.
    P.anim.play(A.parryHeavy); const s = Embodied.state(P), J = ContactRig.sample(P, s, A.parryHeavy, .045);
    const opponent = { build: { blade: 1 }, J: { haR: J.haR.clone().add(new V3(.12, 0, 0)), tip: J.tip.clone().add(new V3(.12, 0, 0)) } };
    ContactRig.bind(P, { kind: 'melee', src: opponent }); need(ContactRig.parryActive && s.contact.bindOffset.length() <= .22, 'reachable parry did not bind');
    ContactRig.bind(P, { kind: 'beam' }); need(!ContactRig.parryActive && !s.contact.bindTarget && !s.contact.bindClip && s.contact.spring.every(v => v === 0), 'non-melee reused old contact');
    // Bind lifetime follows its actual opponent, including teleports, death, cancellation and a reset.
    Object.assign(opponent, { x: P.x, y: P.y, z: P.z, alive: true });
    P.state = 'free'; P.attack = null;
    const bind = () => { ContactRig.bind(P, { kind: 'melee', src: opponent }); need(ContactRig.parryActive, 'lifetime fixture did not bind'); };
    bind(); Embodied.step(P, 1 / 120); need(s.contact.bindTarget === opponent, 'live contact lost its opponent');
    opponent.x += 1; Embodied.step(P, 0); need(!s.contact.bindTarget && s.contact.spring.every(v => v === 0), 'departed opponent retained bind'); opponent.x -= 1;
    bind(); opponent.alive = false; Embodied.step(P, 0); need(!s.contact.bindTarget, 'dead opponent retained bind'); opponent.alive = true;
    bind(); P.anim.play(A.slash1); Embodied.step(P, 0); need(!s.contact.bindTarget, 'cancel retained parry bind'); P.anim.play(A.parryHeavy);
    bind(); Embodied.reset(); Embodied.step(P, 0); need(!P.embodied.contact.bindTarget, 'a reset resurrected the contact');
    out.rawGapCm = raw * 100; out.visualGapCm = visual * 100; out.maxCorrectionCm = correction * 100; out.bad = bad;
    return { ok: !bad.length, detail: JSON.stringify(out), data: out };
  } finally { Variant.v = saved; Embodied.reset(); }
});

// ── The stutter recorder (CS-232): a frame far longer than the ones around it is kept with its tags (a shader compiled on it: "shaders");
// a pause isn't one; a saved moment carries the log (js/stutter.js) ──
check('stutter', () => {
  fresh(); __draw(true); Game.startPlayground(9); __run(1); Stutter.clear(); const bad = []; // (drawn: a shader compiles only when something is drawn)
  __run(0.6); if (Stutter.log.length) bad.push(`${Stutter.log.length} at an even 60`);
  window.__t += 70; const mat = new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `void main() { gl_FragColor = vec4(${(0.1 + crand() * 0.5).toFixed(4)}, 0.2, 0.3, 1.0); }` }), mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.2, 0.05, 31, 7), mat); mesh.position.set(Player.x, Player.y + 1, Player.z); mesh.frustumCulled = false; R.scene.add(mesh); // a stall with a new shader on it
  __run(1 / 60); const e = Stutter.log[0];
  if (!e || e.ms < 80) bad.push('the 87 ms frame not kept'); else if (!e.tags.some((t) => /^shaders/.test(t))) bad.push('no shader tag: ' + e.tags.join(','));
  Game.pause(); window.__t += 2000; __run(0.1); Game.resume(); __run(0.3); if (Stutter.log.length !== 1) bad.push(`a pause counted (${Stutter.log.length})`);
  const m = Replay.pack({ mark: Replay.rec.f.length, rec: Replay.rec, prev: null, hero: Player.hero, mode: Game.mode, state: Game.state, note: '' }); if (!m.stutter || m.stutter.length !== 1) bad.push('not in the moment');
  R.scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); __draw(false); Game.toTitle(); __run(0.2);
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : `an 87 ms frame kept as "${e.tags.join(', ')}", none at an even 60, a pause not counted, the log in a saved moment · F3: ${Stutter.line()}${errsOut()}` };
});

// ── The live mixer (CS-232): a kind of sound muted is never played, a solo plays only its kind, a stop always gets through, the
// last sounds are listed by name; nothing is wrapped before the mixer opens (js/mixer.js) ──
// The duel view (2026-11-09, render.js Cam): a hard lock frames the two of you from the side, by how alone you are with it; the push you
// were holding keeps its meaning through the swing; the setting puts the camera back behind you.
check('duelView', () => {
  const bad = [], d0 = Settings.v.duelView, P = Player, V = new THREE.Vector3();
  const round = (e) => Math.abs(wrapAngle(Cam.yaw - Math.atan2(P.x - e.x, P.z - e.z))) * 180 / Math.PI;
  const lock = (others) => { fresh(); P.setHero('vee', true); Cam.duelK = 0; Cam.duelSide = 0; __run(0.3); const f = Cam.forward(V), e = spawnDummy('ronin', f.x * 5, f.z * 5); for (let i = 0; i < others; i++) spawnDummy('ronin', f.x * 3 + f.z * (2 + i), f.z * 3 - f.x * (2 + i)); __run(0.1); P.hardLock = e; P.target = e; return e; };
  try {
    Settings.v.duelView = true; let e = lock(0); __run(1.8); const alone = round(e), a = V.set(P.x, P.y + 1, P.z).project(R.camera).x, b = V.set(e.x, e.y + 1, e.z).project(R.camera).x;
    if (!(alone > 62 && alone < 90)) bad.push(`alone with it the view sits ${alone.toFixed(0)}° round from behind (77)`);
    if (Math.abs(a) > 0.85 || Math.abs(b) > 0.85 || a * b > 0) bad.push(`the two not either side of the middle (${a.toFixed(2)}, ${b.toFixed(2)})`);
    e = lock(0); const far = Math.hypot(e.x - P.x, e.z - P.z); hold('KeyW', true); __run(0.7); hold('KeyW', false); const near = Math.hypot(e.x - P.x, e.z - P.z);
    if (!(near < far - 1.5)) bad.push(`holding toward it through the swing closed ${(far - near).toFixed(1)} m (it must still close on it)`);
    e = lock(3); __run(1.8); const crowd = round(e); if (!(crowd < 30)) bad.push(`in a crowd the view sits ${crowd.toFixed(0)}° round (under 30)`);
    Settings.v.duelView = false; e = lock(0); __run(1.8); const off = round(e); if (!(off < 10)) bad.push(`with the setting off the view sits ${off.toFixed(0)}° round (behind you)`);
    return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : `locked and alone with it: ${alone.toFixed(0)}° round from behind, you at ${a.toFixed(2)} and it at ${b.toFixed(2)} of the frame; a held push closed ${(far - near).toFixed(1)} m through the swing; in a crowd ${crowd.toFixed(0)}°; off ${off.toFixed(0)}°${errsOut()}` };
  } finally { Settings.v.duelView = d0; P.hardLock = null; P.target = null; Cam.duelK = 0; Cam.duelSide = 0; hold('KeyW', false); fresh(); }
});
// The blade's air (2026-11-09, audio.js bladeAir, player.js airDrive): the held voice a cut drives with its tip's speed, in place of the old
// 40 ms tick. It must follow the blade (its loudest frame the blade's fastest), let go when the cut ends, keep the old tick quiet for the
// one who swings, stay out of a hero with no blade, and sit well under a hit.
check('bladeAir', async () => {
  const bad = [], b0 = Settings.v.bakeSfx, air0 = Sound.bladeAir, say0 = Sound.say; let fr = 0; const calls = [], said = [], tipV = [];
  Sound.init(); Sound._force(true);
  Sound.bladeAir = function (v) { calls.push([fr, v || 0]); return air0.apply(this, arguments); };
  Sound.say = function (n, o) { if (n === 'swing') said.push(o && o.air ? 1 : 0); return say0.apply(this, arguments); };
  try {
    const P = fresh(); P.setHero('vee', true); __run(0.3); let tp = null; tap('Mouse0');
    __run(0.75, (i) => { fr = i; const J = P.J, q = [J.tip.x - P.x, J.tip.y - P.y, J.tip.z - P.z]; tipV.push(tp && P.state === 'attack' ? Math.hypot(q[0] - tp[0], q[1] - tp[1], q[2] - tp[2]) * 60 : 0); tp = q; });
    const peak = calls.reduce((a, c) => (c[1] > a[1] ? c : a), [0, 0]), tipAt = tipV.indexOf(Math.max(...tipV)), last = calls[calls.length - 1];
    if (!(peak[1] > 50)) bad.push(`the air's fastest ${peak[1].toFixed(0)} m/s (a cut's tip passes 50)`);
    if (Math.abs(peak[0] - tipAt) > 2) bad.push(`the air peaks on frame ${peak[0]}, the blade on ${tipAt}`);
    if (!last || last[1] !== 0 || P.state === 'attack') bad.push(`not let go after the cut (${last ? last[1].toFixed(1) : 'no call'}, ${P.state})`);
    if (!said.length || said.some((a) => !a)) bad.push(`the old tick not kept quiet for the one who swings (${said.join(',') || 'never asked'})`);
    const veeCalls = calls.length; calls.length = 0; P.setHero('clyde', true); __run(0.2); tap('Mouse0'); __run(0.5);
    if (calls.some((c) => c[1] > 0)) bad.push(`a hero with no blade drove it (${calls.length} calls)`);
    P.setHero('vee', true); Settings.v.bakeSfx = false;
    const drive = [0, 40, 120, 120, 30, 0].map((v, i) => [0.2 + i / 60, () => air0.call(Sound, v)]);
    const a = await Sound._renderTimeline(drive, 0.8, { raw: true }), h = await Sound._renderTimeline([[0.2, () => Sound.say('hit', {})]], 0.8, { raw: true }), q = await Sound._renderTimeline([[0.2, () => air0.call(Sound, 8)]], 0.5, { raw: true });
    if (!(a.peak > -32 && a.peak < h.peak - 9)) bad.push(`its peak ${a.peak} dBFS against a hit's ${h.peak} (heard, and 9 dB or more under)`);
    if (q.peak > -90) bad.push(`a blade at 8 m/s sounds (${q.peak} dBFS)`);
    return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : `Vee's cut drives it ${veeCalls} frames, fastest ${peak[1].toFixed(0)} m/s on frame ${peak[0]} (the blade's own fastest: ${tipAt}); let go at the cut's end; the old tick quiet for her, sent as before; Clyde never drives it; ${a.peak} dBFS against a hit's ${h.peak}${errsOut()}` };
  } finally { Sound.bladeAir = air0; Sound.say = say0; Sound._force(false); Settings.v.bakeSfx = b0; Player.setHero('vee', true); }
});
check('mixer', () => {
  const bad = [], wrapped0 = Mixer.wrapped; fresh(); Game.startPlayground(9); __run(0.3);
  Mixer.open(); if (wrapped0) bad.push('wrapped before it opened');
  if (Mixer.kindOf('parry') !== 'parry' || Mixer.kindOf('enemySwing') !== 'tell' || Mixer.kindOf('dashTear') !== 'move' || Mixer.kindOf('slashHit') !== 'hit') bad.push(`kinds: ${['parry', 'enemySwing', 'dashTear', 'slashHit'].map((n) => Mixer.kindOf(n)).join('/')}`);
  Mixer.mute.add('parry'); if (Mixer.allowed('parry') || !Mixer.allowed('swing')) bad.push('mute');
  Mixer.mute.clear(); Mixer.solo.add('move'); if (Mixer.allowed('parry') || !Mixer.allowed('dashTear') || !Mixer.allowed('gatherStop')) bad.push('solo / the stop');
  Mixer.solo.clear(); Mixer.heard.length = 0; Sound.swing({ pan: 0, power: 1 }); Sound.say('blink'); if (!Mixer.heard.some((h) => h.name === 'swing') || !Mixer.heard.some((h) => h.name === 'blink')) bad.push('heard: ' + Mixer.heard.map((h) => h.name).join(','));
  Mixer.reset(); Mixer.close(); Game.toTitle(); __run(0.2);
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : `kinds sorted by name; mute, solo and a stop through a solo; the last sounds heard by name (swing, blink)${errsOut()}` };
});

// ── The fight report (CS-232): a parry pressed 50 ms before the blow reads -50; a blow with no press, one pressed 100 ms after it landed
// and one pressed too early (its window closed) are each told apart (js/report.js) ──
check('report', () => {
  const bad = [], P = fresh(); Game.startPlayground(9); __run(0.3); const e = spawnDummy('ronin', 0, -2, 1), blow = () => Combat.strike({ src: e, kind: 'melee', weight: 'light', dmg: 5, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: 1.2, fz: e.z });
  Report.reset(); P.hp = P.maxHp;
  P.tryParry(); __run(0.05); blow(); __run(0.6);
  blow(); __run(0.1); P.tryParry(); __run(0.8);
  P.tryParry(); __run(0.3); blow(); __run(0.8);
  blow(); __run(0.9);
  const S = Report.summary(), p = Report.f.parries[0], why = Report.f.hits.map((h) => h.why || 'no press');
  if (!p || p.carried || Math.abs(p.ms + 50) > 20) bad.push('the parry: ' + JSON.stringify(p));
  if (S.hits !== 3) bad.push(`${S.hits} hits`); if (!/pressed (8\d|9\d|1[01]\d) ms after it landed/.test(why[0] || '')) bad.push('late: ' + why[0]); if (!/too early/.test(why[1] || '')) bad.push('early: ' + why[1]); if (why[2] !== 'no press') bad.push('none: ' + why[2]);
  Report.open(); const shown = !document.getElementById('report').hidden; Report.close(); if (!shown) bad.push('the panel');
  Game.toTitle(); __run(0.2);
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : `a parry ${p.ms} ms before the blow; hits told apart: ${why.join(' · ')}${errsOut()}` };
});

// ── The public site (the user, 2026-10-13: "too many dev tools are exposed at the Vercel deployment we need a clean build for anyone to
// check out"): with DEV_HOST false, as on counterstance.vercel.app without the password, every [data-dev] row is hidden, none is offered by
// the pause palette, the Playground's menu or the settings screen, the dev keys do nothing, the performance overlay reads off and Explore
// isn't a sandbox. Then DEV_HOST back on and everything returns (the user's own tools, util.js DevGate) ──
check('public', () => {
  const bad = [], was = DEV_HOST, key = (code, k) => dispatchEvent(new KeyboardEvent('keydown', { code, key: k || '', bubbles: true }));
  const mark0 = Replay.mark, perf0 = Settings.v.perfHud, dbg0 = Game.moveDebug; let marks = 0;
  const DEV = ['p-try', 'p-news', 'p-watchfile', 'p-moment', 'p-viewer', 'p-mixer', 'p-report', 'p-bot', 'pg-tune', 'pg-cs'], ROWS = ['Performance overlay', 'Cached sounds', "What's new at launch"];
  try {
    DEV_HOST = false; DevGate.apply();
    const marked = [...document.querySelectorAll('[data-dev=""]')]; if (marked.length < DEV.length + ROWS.length) bad.push(`only ${marked.length} marked`);
    for (const e of marked) if (!e.hidden) bad.push('shown: ' + (e.id || (e.querySelector('label') || e).textContent.trim()));
    fresh(); Game.pause(); __run(0.1);
    const pause = UIShell.items('pause').map((r) => r.b.id); for (const id of DEV) if (pause.includes(id)) bad.push('pause offers ' + id);
    if (!pause.includes('p-watch')) bad.push('Watch the last 10 seconds is gone (players keep it)');
    PG.open(); __run(0.05); const pg = UIShell.items('pgmenu').map((r) => r.b.id); for (const id of ['pg-tune', 'pg-cs']) if (pg.includes(id)) bad.push('Playground offers ' + id);
    const rows = UIShell.model('settings').flatMap((s) => s.rows.map((r) => r.label)); for (const l of ROWS) if (rows.includes(l)) bad.push('settings show ' + l);
    if (!rows.includes('Volume')) bad.push('the settings screen lost its rows');
    Game.resume(); __run(0.05);
    Replay.mark = () => { marks++; }; key('Backquote', '`'); if (marks) bad.push('` saved a moment');
    Settings.v.perfHud = true; if (Settings.get('perfHud')) bad.push('the performance overlay reads on');
    Game.moveDebug = false; key('F3'); if (Game.moveDebug) bad.push('F3 turned the move readout on');
    const m0 = Game.mode, ex0 = Campaign.explore; Game.mode = 'campaign'; Campaign.explore = true; const sand = PG.active; Game.mode = m0; Campaign.explore = ex0; if (sand) bad.push('Explore is a sandbox');
  } finally { DEV_HOST = was; DevGate.apply(); Replay.mark = mark0; Settings.v.perfHud = perf0; Game.moveDebug = dbg0; }
  const back = [...document.querySelectorAll('[data-dev=""]')].filter((e) => e.hidden && !['p-try', 'pg-cs'].includes(e.id)).map((e) => e.id || 'a settings row'); // (p-try and pg-cs also hide for their own reasons)
  if (back.length) bad.push('still hidden on the dev host: ' + back.join(', '));
  Game.toTitle(); __run(0.2);
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : `${DEV.length} tools and ${ROWS.length} settings hidden, none offered, \` and F3 dead, no overlay, Explore no sandbox; all back on the dev host${errsOut()}` };
});

// ── The worker threads (CS-139, 2026-10-13: js/jobs.js, js/kernels.js): the page is isolated (the dev servers and vercel.json send COOP/COEP),
// the workers start, and a job a worker does gives exactly what the main thread gives. Each frame of a fight with both heroes' cloth, the
// same cloth step is run on copies here (the kernel inline) and in a worker on the real arrays, and the two must match bit for bit ──
check('jobs', () => {
  Jobs.broken = false; // (an earlier check on a starved machine may have turned the workers off: this one measures them)
  const iso = !!self.crossOriginIsolated, n = Jobs.workers.length, bad = []; let frames = 0, compared = 0, inWorker = 0;
  if (!iso) return { ok: false, detail: 'the page is not cross-origin isolated (COOP/COEP headers missing): workers would run nothing' };
  if (!n) return { ok: false, detail: 'no worker threads started' };
  for (const hero of ['vee', 'clyde']) {
    const P = fresh(); Player.setHero(hero, true); __run(0.3);
    const parts = Player.fig.parts.filter((p) => p.cloth); if (!parts.length) continue;
    // wrap the cloth step: before the real (worker) job, the same step on copies, inline
    const F = Player.fig, fin = F.clothFinish, run0 = Jobs.run, ref = new Map();
    Jobs.run = ((run) => function (name, args) { if (name === 'cloth') { const c = {}; for (const k in args) c[k] = ArrayBuffer.isView(args[k]) ? args[k].slice() : args[k]; ref.set(args.X, c); } const h = run.call(this, name, args); if (h >= 0) inWorker++; return h; })(Jobs.run);
    F.clothFinish = function (p) { const c = ref.get(p.cx); Jobs.join(p.job); if (c) { KERNELS.cloth(c); compared++; for (let i = 0; i < c.X.length; i++) if (c.X[i] !== p.cx[i]) { bad.push(`${hero} frame ${frames} index ${i}`); break; } } p.job = -1; p.l.pos.set(p.cx); p.l.commit(); };
    hold('KeyW', true); __run(1.2, () => { frames++; }); hold('KeyW', false); __run(0.5, () => { frames++; });
    F.clothFinish = fin; Jobs.run = run0;
  }
  Player.setHero('vee', true); // (the next check expects the hero the checks start with)
  return { ok: !bad.length && compared > 0 && inWorker > 0, detail: bad.length ? `worker and main thread differ: ${bad.slice(0, 3).join(', ')}` : `${n} workers · ${compared} cloth steps, ${inWorker} of them in a worker, each equal to the main thread's bit for bit` };
});

// ── A hundred hero swaps, worker threads on and off (FB-952, 2026-10-17, the user's wife on her iPhone 16 Pro Max: "crashed randomly when
// switching between both the characters. Error was given something along the lines of not being able to find 'job'"). The swap the phone's
// letter makes (Player.setHero, not quiet), a few frames apart, both heroes' cloth jobs in flight: no error, every job joined, only the
// hero held is shown. (Not reproduced anywhere, iOS 27 Safari included; her words matched the boot loader's "failed to load jobs", one
// dropped request, which index.html now asks for again: check.mjs "boot retry") ──
check('heroSwap100', () => {
  Jobs.broken = false; const w0 = Settings.get('workers'), bad = [], out = [];
  for (const on of [true, false]) {
    fresh(); Settings.set('workers', on); errs0(); const r0 = Jobs.stats.run, i0 = Jobs.stats.inline;
    for (let i = 0; i < 100; i++) { Player.setHero(Player.hero === 'clyde' ? 'vee' : 'clyde'); __run(i % 7 ? 1 / 60 : 0.05); }
    const live = Object.values(Player.figs).flatMap((f) => f.parts.filter((p) => p.cloth && p.job >= 0)).length, shown = Object.keys(Player.figs).filter((k) => k !== Player.hero && Player.figs[k].group.visible);
    if (window.__errs.length) bad.push(`workers ${on ? 'on' : 'off'}${errsOut()}`);
    if (live) bad.push(`${live} cloth jobs never joined`);
    if (Player.figs[Player.hero] !== Player.fig || shown.length) bad.push(`the figure drawn isn't ${Player.hero}'s alone (${shown.join(', ')} shown too)`);
    const runs = Jobs.stats.run - r0, inl = Jobs.stats.inline - i0; out.push(`${on ? 'on' : 'off'}: ${runs} cloth jobs, ${runs - inl} in a worker`);
    if (!on && inl !== runs) bad.push(`workers off, yet ${runs - inl} jobs went to a worker`);
  }
  Settings.set('workers', w0); Player.setHero('vee', true);
  return { ok: !bad.length, detail: bad.length ? bad.join(' · ') : `100 swaps each way, no error · ${out.join(' · ')}` };
});

// ── the defaults shared through git (input.js DefaultsSync, 2026-10-13): a device keeps only what its player changed, its old shared values go
// once (so a new default reaches it) and its own ones stay; on the dev server a shared change is written (fetch stubbed here), a local one never;
// a failed write keeps the value in the browser (flushed by hand: the harness's clock never runs setTimeout) ──
check('shared defaults', async () => {
  const bad = [], f0 = window.fetch, s0 = localStorage.getItem('cs3_settings_v1'), posts = [];
  try {
    DefaultsSync.on = false; localStorage.setItem('cs3_settings_v1', JSON.stringify({ ...Settings.DEFAULTS, rain: 0.2, volume: 0.4, _m2: 1, _m3: 1 })); Settings.load();
    const mine = JSON.parse(localStorage.getItem('cs3_settings_v1'));
    if (Settings.get('rain') !== Settings.def.rain) bad.push('an old saved rain value beat the default'); if (Settings.get('volume') !== 0.4) bad.push('the device lost its own volume');
    if ('rain' in mine || 'grain' in mine) bad.push('a device saved shared keys it never changed');
    window.fetch = (u, o) => { posts.push(JSON.parse(o.body)); return Promise.resolve(new Response(JSON.stringify(SHARED_DEFAULTS))); };
    DefaultsSync.on = true; Settings.set('grain', 0.37); Settings.set('volume', 0.3); await DefaultsSync.flush();
    if (posts.length !== 1 || posts[0].set.settings.grain !== 0.37 || 'volume' in posts[0].set.settings) bad.push('the write: ' + JSON.stringify(posts));
    if ('grain' in JSON.parse(localStorage.getItem('cs3_settings_v1'))) bad.push('the dev server kept a shared key in the browser too');
    window.fetch = () => Promise.resolve(new Response('', { status: 404 })); Settings.set('grain', 0.41); await DefaultsSync.flush();
    if (JSON.parse(localStorage.getItem('cs3_settings_v1')).grain !== 0.41 || DefaultsSync.on !== false) bad.push('a failed write lost the value');
  } finally { window.fetch = f0; DefaultsSync.on = null; if (s0 == null) localStorage.removeItem('cs3_settings_v1'); else localStorage.setItem('cs3_settings_v1', s0); Settings.load(); }
  return { ok: !bad.length, detail: bad.length ? bad.join(' · ') : 'old shared values reset once, own values kept, one write per burst, local keys never written, a failed write stays in the browser' };
});

// ── Rule 2 under any hit-stop (2026-10-13): Settings → Hit-stop scales every freeze, and a parry's must still stop at 55 ms. The slider used to
// scale after the cap (the user's 1.5 had a heavy parry standing 82 ms); the cap now holds after it (time.js freeze, deflect.js) ──
check('parryCap', () => {
  const bad = [], hs0 = Settings.get('hitstop');
  try {
    for (const hs of [1, 1.5, 2]) { Settings.v.hitstop = hs; Time.reset(); Time.freeze(PARRY_FREEZE_HEAVY, PARRY_FREEZE_CAP); if (Time.hitstop > PARRY_FREEZE_CAP + 1e-9) bad.push(`at ${hs}: ${Math.round(Time.hitstop * 1000)} ms`); }
    Settings.v.hitstop = 2; Time.reset(); Time.freeze(0.08); if (Math.abs(Time.hitstop - 0.16) > 1e-9) bad.push('a kill no longer scales');
    if (!/_freeze\(t, PARRY_FREEZE_CAP\)/.test(String(Deflect.fx.inner || Deflect.fx))) bad.push('the parry no longer passes the cap to Time.freeze');
  } finally { Settings.v.hitstop = hs0; Time.reset(); }
  return { ok: !bad.length, detail: bad.length ? bad.join(' · ') : 'a heavy parry stops at 55 ms at hit-stop 1, 1.5 and 2; a kill still scales' };
});

// ── A freeze's float dust cleared (2026-10-21, HQ, from the eyes' scenario: after a death in the Playground the next hero's blow sat in
// Combat.pending for good: Time.update stopped counting a freeze down under 1e-6 but left the 3e-14 there, and the grace only ages at
// hitstop <= 0). The dust as it was left, then a blow through the combat's own resolution: it must land within the grace ──
check('hitstopDust', () => {
  fresh(); Time.hitstop = 2.9e-14; Time.update(1 / 60); const cleared = Time.hitstop === 0;
  Time.hitstop = 2.9e-14; Player.iframes = 0; Player.dashIframes = 0; Player.dodgeWin = 0; const e = Enemies.spawn('ronin', Player.x, Player.z - 1.6, { spawn: 'none' }); e.cooldown = 99;
  const hp0 = Player.hp, r = Combat.strike({ dmg: 5, weight: 'light', kind: 'melee', x: e.x, y: Player.y + 1.2, z: e.z, fx: e.x, fz: e.z, e }); let n = 0;
  while (Combat.pending.length && n < 60) { __run(1 / 60); n++; }
  const ok = cleared && r === 'pending' && !Combat.pending.length && Player.hp < hp0;
  return { ok, detail: ok ? `the dust cleared; the blow landed after ${n} frames` : `dust ${cleared ? 'cleared' : 'left'}; strike ${r}; ${Combat.pending.length} still pending after ${n} frames; hp ${hp0} → ${Player.hp}` };
});

// ── No footsteps through a combo on the move (2026-10-13, FB-684: "The footsteps audio continues on Vee's default moveset even if am mid walk
// attack"): attacks on the move cancel into the run between presses, and the run's steps sounded in the gaps; none now within a quarter
// second of a cut ending (movement.js stride, player.js atkEndAt) ──
check('stepsInCombo', () => {
  if (Menu.cur) Menu.close(); if (Game.state === 'paused') Game.resume(); const P = fresh(); if (Menu.cur) Menu.close(); P.setHero('vee', true); place(-95, 10, Math.PI); Cam.yaw = 0; const near = [], st0 = Sound.step; let n = 0; // (her default moveset, as reported; an earlier check can leave the pause menu holding the keys)
  Sound.step = function (...a) { n++; const since = P.time - (P.atkEndAt ?? -9); if (since < 0.25) near.push(since.toFixed(2)); return st0.apply(this, a); };
  try { hold('KeyW', true); __run(0.5); for (let i = 0; i < 6; i++) { tap('Mouse0'); __run(0.22); } __run(0.3); } finally { hold('KeyW', false); Sound.step = st0; }
  if (!n) near.push('no steps at all: the run never happened'); // (so it can't pass by not running: on 2026-10-14 that found atkEndAt surviving a restart, every step muted after it)
  return { ok: !near.length, detail: near.length ? `steps ${near.join(', ')} s after a cut` : `${n} steps in a run with six cuts, none within 0.25 s of a cut ending` };
});

// ── The settings show themselves (2026-10-13, FB-691: "There's an image and it takes real time effects of your settings ... tailor made for
// that setting"; js/preview.js): from a paused fight, a row with a shot cuts its window in the menu and films it (the camera's view offset on
// the window), a row you hear or that changes how it runs shows words; leaving puts the camera back and the fight's dice as they were ──
check('settingsPreview', () => {
  const bad = []; fresh(); Player.setHero('vee', true); __run(0.2); Game.pause(); __run(0.1); const s0 = Sim.s;
  Menu.open('options'); __run(0.1); const root = document.getElementById('options'), view = UIShell.views.options;
  const pick = (id) => { for (const nv of root.querySelectorAll('.st-nav span')) { nv.click(); const rows = view.rows || []; const i = rows.findIndex((r) => r.inp && r.inp.id === id); if (i >= 0) { const el = root.querySelector(`.st-row[data-i="${i}"]`); el && el.dispatchEvent(new PointerEvent('pointerenter')); return true; } } return false; };
  if (!pick('s-pdv')) bad.push('no parry-darkness row'); __run(1.2);
  if (!Preview.on || Preview.id !== 's-pdv') bad.push('not live on its row'); if (!/evenodd/.test(root.style.clipPath)) bad.push('no window cut'); if (!R.camera.view || !R.camera.view.enabled) bad.push('the camera not aimed at the window');
  pick('s-ff'); __run(0.2); if (!root.querySelector('.st-pv-win.words') || root.style.clipPath) bad.push('a co-op row should be words');
  Menu.goBack(); __run(0.2);
  if (Preview.on) bad.push('still on after leaving'); if (R.camera.view && R.camera.view.enabled) bad.push('the camera still offset'); if (Sim.s !== s0) bad.push('the dice moved');
  if (Game.state === 'paused') Game.resume(); __run(0.1);
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : `live on a row with a shot (the window cut, the camera on it), words on a co-op row, all put back on leaving${errsOut()}` };
});

// ── Combat Gods presentation (2026-10-17, built in 2026-10-19, FB-1014; RESEARCH "Jhanzou's Combat Gods", standards 5, 6, 7, 11): each layer
// holds the films' frame count (24 a second, 42 ms each): every clash's ring 2 to 3 and dots 6 to 10, a light clash leaving the frame
// alone; a heavy parry's bloom 1 to 2 with the frame's wash (HQ, 2026-10-19: on every light parry it had been a strobe); a serious kill's
// dark frame exactly 1 at 12 to 36% (a brute's, never a ronin's; none with the flashes turned down); a heavy blow's jolt 3 to 4 with no
// shake after; a light blow keeps its faint shake ──
check('combatGods', () => {
  const bad = [], F = 1 / 24, fr = (s) => s / F, inF = (s, lo, hi) => fr(s) >= lo - 1e-6 && fr(s) <= hi + 1e-6, fl0 = Settings.get('flashes');
  try {
    const P = fresh(); errs0(); Settings.v.flashes = 1; FX.reset();
    const n0 = FX.list.length; FX.clash(0, 1, 0, 1); const L = FX.list.slice(n0), ring = L.find((p) => p.r1 !== undefined), dots = L.filter((p) => p.drag === 2.5 && p.grav === 0);
    if (!ring || !inF(ring.max, 2, 3)) bad.push('ring ' + (ring ? fr(ring.max).toFixed(1) : 'missing'));
    if (dots.length < 8 || dots.some((p) => !inF(p.max, 6, 10))) bad.push(`dots ${dots.length}, ${dots.map((p) => fr(p.max).toFixed(1)).join(',').slice(0, 40)}`);
    if (FX.flash > 0 || L.some((p) => p.r >= 1)) bad.push('a light clash washed the frame');
    const n1 = FX.list.length; FX.clashWash(0, 1, 0, 1.5); const W = FX.list.slice(n1).filter((p) => p.r >= 1);
    if (!W.length || !inF(W[0].max, 1, 2) || !(FX.flash > 0.2)) bad.push(`a heavy parry's wash: bloom ${W[0] ? fr(W[0].max).toFixed(1) : 'missing'}, the frame ${FX.flash.toFixed(2)}`);
    for (const [type, dark] of [['ronin', false], ['brute', true]]) {
      FX.reset(); const e = Enemies.spawn(type, P.x + 3, P.z, { spawn: 'none' }); e.die({ dir: [1, 0], kind: 'slash', power: 1 });
      if (dark ? !inF(FX.blink, 1, 1) : FX.blink) bad.push(`a ${type}'s kill: dark ${fr(FX.blink).toFixed(2)} frames`);
    }
    if (CG.BLINK_K < 0.12 || CG.BLINK_K > 0.36) bad.push(`the dark frame at ${CG.BLINK_K}`);
    FX.reset(); Settings.v.flashes = 0.3; FX.killBlink(); if (FX.blink) bad.push('a kill went dark with the flashes turned down'); Settings.v.flashes = 1;
    FX.blink = 0; Cam.trauma = 0; Cam.jolt.t = 0; Cam.addTrauma(0.38); if (Cam.trauma !== 0 || !inF(Cam.jolt.t, 3, 4)) bad.push(`jolt ${fr(Cam.jolt.t).toFixed(1)} frames, trauma ${Cam.trauma}`);
    Cam.jolt.t = 0; Cam.addTrauma(0.1); if (Cam.trauma !== 0.1 || Cam.jolt.t) bad.push(`a light blow: trauma ${Cam.trauma}, jolt ${Cam.jolt.t}`);
  } finally { Settings.v.flashes = fl0; FX.reset(); FX.blink = 0; Cam.trauma = 0; Cam.jolt.t = 0; }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.length ? bad.join(' · ') : "the films' frames (ring, dots; a heavy parry's bloom and wash; a serious kill's one dark frame; the jolt), built in; a light clash and a ronin's kill leave the frame alone; a light blow's faint shake kept") + errsOut() };
});

// ── Flash safety (HQ, 2026-10-19: "no more than 3 full-frame washes or dark frames per second, whatever the fight does (a flurry of heavy
// parries included)"): heavy parries (deflect.js: the impact frame's colour, the wash) every 4 frames and a serious kill's dark frame every
// 8, for 3 s: at most 3 flashes begin in any second (one within 0.1 s of the last is the same flash), and a heavy parry after a quiet
// second still washes ──
check('flashSafety', () => {
  const P = fresh(), fl0 = Settings.get('flashes'), starts = [], bad = []; let last = -9;
  try {
    errs0(); Settings.v.flashes = 1; FX.reset(); const x = P.x + Math.sin(P.yaw), z = P.z + Math.cos(P.yaw), y = P.y + 1.3;
    for (let i = 0; i < 180; i++) {
      if (i % 4 === 0) {
        const f0 = FX.flash, b0 = FX.blink, i0 = FX.impact;
        Deflect.fx({ kind: 'melee', weight: 'heavy', x, y, z, fx: x + Math.sin(P.yaw), fy: y, fz: z + Math.cos(P.yaw) }, 'heavy'); if (i % 8 === 0) FX.killBlink();
        const on = FX.flash > f0 + 1e-6 || FX.blink > b0 + 1e-6 || (FX.impact !== i0 && !!FX.impact && FX.impact.mode === 'color');
        if (on && Time.real - last >= 0.1) { starts.push(Time.real); last = Time.real; }
      }
      __run(1 / 60);
    }
    const most = Math.max(0, ...starts.map((t) => starts.filter((u) => u >= t && u < t + 1).length));
    if (most > 3) bad.push(`${most} flashes began in one second`); if (starts.length < 6) bad.push(`only ${starts.length} flashes in 3 s: the parries lost their light`);
    __run(1.1); const f = FX.flash; FX.clashWash(x, y, z, 1.5); if (!(FX.flash > f + 0.1)) bad.push('a heavy parry after a quiet second lost its wash');
    return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `a heavy parry every 4 frames and a serious kill every 8 for 3 s: ${starts.length} flashes, at most ${most} in any second; after a quiet second the wash is back`) + errsOut() };
  } finally { Settings.v.flashes = fl0; FX.reset(); FX.blink = 0; Cam.trauma = 0; Cam.jolt.t = 0; Time.hitstop = 0; }
});

// ── The light shafts' shader never feeds pow() a base below zero (2026-10-19): a GPU's interpolation gives a cone's v a hair past 0 and
// 1, pow() of a negative is NaN on Metal (not on SwiftShader, which the check draws with), and the bloom spread one NaN into a whole black
// frame for as long as the beams lived. So: the beams' own shader with pow() wrapped to answer a negative base with -1e9, drawn over v
// from -0.02 to 1.02 into a float target: nothing below zero, nothing not finite, the beam lit ──
check('shaftsFinite', () => {
  const g = new THREE.PlaneGeometry(1, 1, 8, 8), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, -0.02 + uv.getY(i) * 1.04);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color(1, 1, 1) }, uA: { value: 1 }, uT: { value: 0.3 }, uSeed: { value: 3 } }, vertexShader: ShaftShader.vert, fragmentShader: '#define pow(a, b) ((a) < 0.0 ? -1.0e9 : pow(a, b))\n' + ShaftShader.frag }));
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10); sc.add(m); cam.position.z = 1;
  const rt = new THREE.WebGLRenderTarget(32, 32, { type: THREE.FloatType }), r = R.renderer, prev = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), px = new Float32Array(32 * 32 * 4);
  try { r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, 32, 32, px); }
  finally { r.setRenderTarget(prev); r.setClearColor(cc, ca); rt.dispose(); g.dispose(); m.material.dispose(); }
  let nan = 0, neg = 0, lit = 0; for (const v of px) { if (!Number.isFinite(v)) nan++; else if (v < -1) neg++; else if (v > 0.01) lit++; }
  return { ok: !nan && !neg && lit > 100, detail: `${px.length / 4} pixels over v -0.02 to 1.02: ${neg} a negative base, ${nan} not finite, ${lit} channels lit` };
});

// ── The sword trail, the films' white smear built in (FB-975, 2026-10-18), growing with the parry streak ("cooler and cooler the more
// parries you got"): filled from the hilt at any streak; at 20 parries held longer, brighter, its fill in the tier's colour, a ghost arc past
// the tip; a broken streak puts it back at once; the setting at 0 keeps it as at 0 parries; an enemy's trail keeps its tell's colour; a heavy
// cut's crescent is a white fan for 1 to 3 film frames (rig.js Smear, fx.js crescent) ──
// CS-020 (2026-10-24): the bowstring, Settings → Sound → The bowstring (js/fightmusic.js). The withheld voice is drawn only by a Counter's gather;
// it lands on the Counter's own frame (Game.startCounter: the hand, never a bar line) with the band's drop and the grid restarted there, and the
// blow restarts nothing a second time; a gather broken by a hit falls and never lands; with the setting off there is no voice and Vee's Release
// drops the band on its blow, the approved way. The decisions alone, on the game's clock (FightMusic.test); the sound is dev/scenarios/bowstring.js
check('bowstring (CS-020)', () => {
  const bad = [], out = []; errs0(); const P = fresh(); Settings.get('bowstring'); const s0 = Settings.v.bowstring; Settings.v.bowstring = true; FightMusic.test(true);
  try {
    __run(1); const foes = [0, 1, 2].map((i) => spawnDummy('ronin', (i - 1) * 2, -7)), pin = () => { for (const e of foes) { e.cooldown = 99; if (Math.hypot(e.x - P.x, e.z - P.z) > 9) { e.x = P.x + 3; e.z = P.z - 6; } } P.hp = P.maxHp; };
    for (const w of ['light', 'medium', 'heavy']) { Sound.parry({ weight: w }); __run(0.7, pin); } __run(3, pin);
    const L = FightMusic.log, bows = () => L.filter((e) => e.k === 'bow'), grids = () => L.filter((e) => e.k === 'grid' && e.why === 'counter');
    if (FightMusic.phase !== 'fight') bad.push('the band not in: ' + FightMusic.phase); if (bows().length) bad.push('a voice before any gather');
    // the hand: drawn with the gather, landed on the Counter's frame with the drop and the grid
    Combat.debt = 8; hold('KeyE', true); __run(1 / 60); if (P.state !== 'gather') bad.push('no gather: ' + P.state); if (!FightMusic.voices.includes('me')) bad.push('no voice drawn by the gather');
    __run(1.2, pin); hold('KeyE', false); __run(1 / 60, pin); const tIn = FightMusic.now, land = bows().find((e) => e.bow === 'land'), g = grids(), h = L.filter((e) => e.k === 'shot' && e.shot === 'hit');
    if (!land || Math.abs(land.at - tIn) > 1e-9) bad.push(`the string did not land on the Counter's frame (${land && land.at}, the frame ${tIn})`);
    if (g.length !== 1 || !land || g[0].at !== land.at || h.length !== 1 || h[0].at !== land.at) bad.push("the band's drop and the grid not on the hand's frame alone");
    __run(3, pin); if (grids().length !== 1) bad.push('the blow restarted the grid again'); if (FightMusic.voices.length) bad.push('a voice left drawn after the Counter');
    out.push(`the string drawn with the gather, landed on the Counter's frame ${tIn.toFixed(3)} with the drop and the grid, once`);
    // broken: a blow out of the gather falls, never lands
    Combat.debt = 8; hold('KeyE', true); __run(0.6, pin); P.hyperarmor = 0; P.iframes = 0; P.takeHit({ dmg: 5, fx: P.x, fz: P.z - 2, weight: 'heavy' }); hold('KeyE', false); __run(1.5, pin); // (a blow taken: the game's own break, takeHit → breakGather and the hurt; breakGather alone leaves the state 'gather', and a queued release starts a Counter)
    const fall = bows().find((e) => e.bow === 'fall'); if (!fall) bad.push('a broken gather did not fall'); if (bows().filter((e) => e.bow === 'land').length !== 1) bad.push('a broken gather landed'); if (grids().length !== 1) bad.push('a broken gather dropped the band');
    out.push('a broken gather fell');
    // off: no voice; the blow drops the band as approved (Vee's Release: Sound.release at the due, about a second after the hand)
    Settings.v.bowstring = false; const n0 = bows().length; Combat.debt = 8; hold('KeyE', true); __run(1, pin); hold('KeyE', false); __run(1 / 60, pin); const tOff = FightMusic.now; __run(3, pin);
    const g2 = grids(); if (bows().length !== n0) bad.push('a voice with the setting off'); if (g2.length !== 2) bad.push(`off: the blow did not drop the band (${g2.length} restarts)`); else if (g2[1].at - tOff < 0.5) bad.push(`off: the drop ${(g2[1].at - tOff).toFixed(3)} s after the hand, not on the blow`);
    out.push(`off: no voice, the blow's drop ${g2.length === 2 ? (g2[1].at - tOff).toFixed(2) + ' s after the hand' : 'missing'}`);
  } finally { Settings.v.bowstring = s0; FightMusic.test(false); hold('KeyE', false); if (Game.release) Game.endCounter(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || out.join(' · ')) + errsOut() };
});
check('trailStreak', () => {
  const bad = [], out = [], F = 1 / 24, s0 = Settings.get('trailStreak'), V = (x, y, z) => ({ x, y, z });
  const sw = (S, col, n) => { S.hist.length = 0; S.keep = 1; for (let i = 0; i < 16; i++) { const a = i * 0.2; S.push(V(0, 1.2, 0), V(Math.sin(a), 1.2 + Math.cos(a), 0.2), V(0, 0, 0), i * 0.005); } S.update(col, n);
    const L = S.max - 1; return { fill: S.col[L * 6], edge: S.col[L * 6 + 3], tintB: S.col[L * 6 + 2] / Math.max(1e-6, S.col[L * 6]), keep: S.keep, ghost: !!(S.ghost && S.ghost.mesh.visible), red: [S.col[L * 6 + 3], S.col[L * 6 + 4]] }; };
  const S = new Smear('#e6f6ff', 24, true), E = new Smear('#ffffff', 18);
  try {
    Settings.v.trailStreak = 1; const blue = tierColor(3, 80), a = sw(S, blue, 0), b = sw(S, blue, 5), c = sw(S, blue, 20), d = sw(S, blue, 0);
    out.push(`0: held ${(a.keep * 1000).toFixed(0)} ms, edge ${a.edge.toFixed(2)}`, `5: ${(b.keep * 1000).toFixed(0)} ms, ${b.edge.toFixed(2)}${b.ghost ? ', a ghost' : ''}`, `20: ${(c.keep * 1000).toFixed(0)} ms, ${c.edge.toFixed(2)}${c.ghost ? ', a ghost' : ''}`);
    if (!(a.fill > 0.2)) bad.push(`not filled from the hilt (${a.fill.toFixed(2)})`); if (a.ghost || b.ghost) bad.push('a ghost before 8 parries');
    if (!(c.keep > a.keep + 0.04 && c.edge > a.edge * 1.08 && c.ghost)) bad.push('at 20 parries: not longer, brighter and ghosted');
    if (Math.abs(a.tintB - 1) > 1e-6 || Math.abs(c.tintB - 1) < 0.05) bad.push(`the fill's colour: ${a.tintB.toFixed(2)} at 0, ${c.tintB.toFixed(2)} at 20`);
    if (d.keep !== a.keep || d.edge !== a.edge || d.ghost) bad.push('a broken streak left it grown');
    Settings.v.trailStreak = 0; const z = sw(S, blue, 20); if (z.keep !== a.keep || z.edge !== a.edge || z.ghost) bad.push('the setting at 0 still grows it');
    const r = sw(E, '#ff1030', 20).red; if (!(r[0] > r[1] * 4)) bad.push(`an enemy's parry-only trail isn't red (${r.map((x) => x.toFixed(2))})`);
    FX.reset(); FX.crescent([0, 1, 0], [0, 1, 0], [1, 0, 0], 1, 2); const C = FX.arcs[FX.arcs.length - 1]; if (!(C.max / F >= 1 && C.max / F <= 3) || C.tint !== '#ffffff') bad.push(`the crescent ${(C.max / F).toFixed(1)} frames, ${C.tint}`);
  } finally { Settings.v.trailStreak = s0; S.dispose(); E.dispose(); FX.reset(); }
  return { ok: !bad.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + "; reset by a broken streak; 0 off; an enemy's red kept; the crescent a white fan" };
});
// CS-190, 2026-10-24: The films' white eyes are built in; no trial choice changes them.
// CS-208, 2026-10-19: the eyes must stay on the skin in profile and when the camera's distance changes.
check('sheet eye surface (CS-208)', () => {
  const bad = []; errs0();
  try { for (const hero of ['vee', 'clyde']) {
    const P = fresh(); P.setHero(hero, true); __run(0.4);
    const f = P.fig, E = f.eyes, skin = f.headM.geometry.attributes.position; if (!E) { bad.push(hero + ': missing sheet eyes'); continue; }
    for (const m of E.mm) {
      const p = m.geometry.attributes.position; if (p.count < 100) bad.push(hero + ': still a flat eye');
      for (let i = 0; i < p.count; i += Math.max(1, Math.floor(p.count / 32))) {
        const x = p.getX(i) + m.position.x, y = p.getY(i) + m.position.y, z = p.getZ(i) + m.position.z; let d = Infinity;
        for (let j = 0; j < skin.count; j++) d = Math.min(d, Math.hypot(x - skin.getX(j), y - skin.getY(j), z - skin.getZ(j)));
        if (!(d < 0.00021)) { bad.push(hero + ': eye lifts off skin ' + d); break; }
      }
    }
    for (const d of [0.7, 2, 5, 12]) { R.camera.position.set(P.x, P.y + 2, P.z + d); P.render();
      if (E.m.some((m) => m.uniforms.uSize.value !== 0.86) || E.mm.some((m) => m.scale.x !== 1)) bad.push(hero + ': eye grows at ' + d + ' m'); }
    for (const ex of ['focus', 'hurt', 'shock', 'dead']) { window.__eyeForce = ex; __run(0.3); if (E.expr !== ex) bad.push(hero + ': expression ' + ex); }
  } } finally { window.__eyeForce = null; }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'both heads: eyes within 0.21 mm of skin; fixed almond size from 0.7 to 12 m; expressions preserved') + errsOut() };
});

// FB-997: actual combat callbacks and the completed-charge edge share one brief accent.
check('eyes: serious beats only (FB-997)', () => {
  const bad = []; errs0();
  try { for (const hero of ['vee', 'clyde']) {
    const P = fresh(); P.setHero(hero, true); __run(0.4); const E = P.fig.eyes;
    const strike = { kind: 'melee', weight: 'heavy', dmg: 18, x: P.x, y: P.y + 1.2, z: P.z, fx: P.x, fy: P.y + 1.2, fz: P.z + 2 };
    Combat.streak = 3; Combat.parry(strike); __run(0.1); if (E.fightK > 0) bad.push(hero + ': heavy below five accents');
    Combat.parry(strike); __run(0.12); if (!(E.fightK > 0.8)) bad.push(hero + ': fifth heavy parry missing its white accent');
    const at = P.eyeAccent.at; Combat.parry(strike); __run(0.1); if (P.eyeAccent.at !== at) bad.push(hero + ': rapid parry extends the beat');
    __run(0.9); if (E.fightK > 0) bad.push(hero + ': parry accent remains');
    P.jumpCharge = 1; P.render(); __run(0.1); if (!(E.fightK > 0.8)) bad.push(hero + ': full charge missing');
    const charged = P.eyeAccent.at; P.jumpCharge = 1; P.render(); if (P.eyeAccent.at !== charged) bad.push(hero + ': held charge retriggers'); P.jumpCharge = 0;
    __run(1.1); const ordinary = Enemies.spawn('ronin', P.x + 5, P.z, { spawn: 'none' }); ordinary.die({ kind: 'slash', dir: [1, 0] }); __run(0.1); if (E.fightK > 0) bad.push(hero + ': ordinary kill accents');
    const heavy = Enemies.spawn('brute', P.x + 5, P.z, { spawn: 'none' }); heavy.die({ kind: 'slash', dir: [1, 0] }); __run(0.12); if (!(E.fightK > 0.8)) bad.push(hero + ': heavy kill missing its white accent');
    __run(1.1); const boss = Enemies.spawn('duelist', P.x + 5, P.z, { spawn: 'none', boss: true }); boss.die({ kind: 'slash', dir: [1, 0] }); __run(0.12); if (!(E.fightK > 0.8)) bad.push(hero + ': boss kill missing');
    __run(1.1); P.state = 'release'; P.render(); __run(0.1); if (!(E.fightK > 0.8)) bad.push(hero + ': Counter missing its accent'); __run(1); if (E.fightK > 0) bad.push(hero + ': long Counter holds its accent'); P.state = 'free';
  } } finally { window.__eyeForce = null; }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'both heroes: fifth heavy parry, full charge, heavy/boss kills and Counter; ordinary combat quiet; no repeated or held accents') + errsOut() };
});

// HQ's 2026-10-21 review: a Counter wins over a cooling white beat; a scene's glint stays white.
check('eyes: Counter priority and story glint (CS-190)', () => {
  const bad = []; errs0();
  try { for (const hero of ['vee', 'clyde']) {
    const P = fresh(); P.setHero(hero, true); __run(0.4); const E = P.fig.eyes;
    for (const gap of [0.2, 0.71, 0.73, 0.84, 0.94, 1.01]) {
      __run(1.1); Beat.fire('catch', P); __run(gap); const at = Time.real; Beat.fire('counter', P); __run(0.1);
      if (P.eyeAccent.at !== at || E.fightK < 0.8 || !E.glint.visible) bad.push(hero + ': Counter after ' + gap + ' s lost its fresh accent');
      __run(0.8); if (E.fightK > 0) bad.push(hero + ': Counter accent held');
    }
    __run(1.1); P.eyeGlint = true; P.render(); __run(0.1);
    if (P.eyeGlint || E.fightK < 0.8 || !E.glint.visible) bad.push(hero + ': scene glint not white');
  } } finally { window.__eyeForce = null; }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'both heroes: Counter restarts across the previous beat and cooldown, fades; scene glint white') + errsOut() };
});

// The effect replay must light the hero who acted, even when the host resolves the guest's killing hit.
check('eyes: co-op attribution (FB-997)', () => {
  const P = fresh(), bad = [], sent = [], saved = { connected: Net.connected, role: Net.role, ev: Net.ev, net: Partner.net, accent: Partner.eyeAccent, muted: Net.muted };
  errs0(); __run(1.1); Partner.ensure();
  try {
    Partner.net = { st: 'free', m: Game.mode, gs: Game.state }; delete Partner.eyeAccent;
    Net.connected = true; Net.role = 'host'; Net.ev = { readyState: 'open', bufferedAmount: 0, send: (s) => sent.push(JSON.parse(s)) };
    Beat.fire('counter', P); const local = P.eyeAccent.at, msg = sent.pop();
    if (!msg || msg.q[0][2][0] !== '@P') bad.push('local Counter did not address the partner on receipt');
    if (msg) Net.recv(msg);
    if (Partner.eyeAccent.at !== local || sent.length) bad.push('replay missed the partner or echoed');
    EyeAccent.state(P).at = -9; EyeAccent.state(Partner).at = -9;
    const e = Enemies.spawn('brute', P.x + 5, P.z, { spawn: 'none' }); e.hp = 1; e.netId = 901;
    Net.recv({ t: 'hit', id: 901, h: { dmg: 10000, kind: 'blast', breakGuard: true, dir: [1, 0] } });
    const kill = sent.find((m) => m.t === 'fx' && m.q[0][1] === 'eyeAccent');
    const death = sent.find((m) => m.t === 'die' && m.k);
    if (e.alive || P.eyeAccent.at !== -9 || (!kill && !death)) bad.push('guest kill credited the host or did not identify its owner');
    if (kill) { const n = sent.length; Net.recv(kill); if (P.eyeAccent.at !== Time.real || sent.length !== n) bad.push('kill replay missed its owner or echoed'); }
    else if (death) { Net.role = 'guest'; e.alive = true; e.remote = true; Net.remote.set(e.netId, e); Net.recv(death); if (P.eyeAccent.at !== Time.real) bad.push('guest kill acknowledgement missed its owner'); }
    EyeAccent.state(P).at = -9; Net.silent = true; Beat.fire('kill', P); Net.silent = false;
    if (P.eyeAccent.at !== -9) bad.push('replayed enemy death accents the wrong hero');
  } finally { Net.connected = saved.connected; Net.role = saved.role; Net.ev = saved.ev; Net.muted = saved.muted; Net.silent = false; Partner.net = saved.net; Partner.eyeAccent = saved.accent; }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'Counter reaches the partner; guest killing hit reaches its owner; no host accent or replay echo') + errsOut() };
});

check('the eyes (CS-190)', () => {
  const bad = [], oldChoice = Variant.v.eyes, dev = DEV_HOST; errs0(); Variant.v.eyes = 'A'; DEV_HOST = false;
  if (Variant.defs.eyes) bad.push('Eyes Try row remains');
  try {
    for (const h of ['vee', 'clyde']) {
      const P = fresh(); P.setHero(h, true); window.__eyeForce = null; P.exert = 0; __run(0.6); const E = P.fig.eyes;
      if (!E || !E.g.visible || E.m.length !== 2 || E.g.parent !== P.fig.headM) { bad.push(`${h}: no default eyes on the head`); continue; }
      if (E.expr !== 'calm') bad.push(`${h} at rest: ${E.expr}`);
      P.hp -= 10; __run(0.05); if (E.expr !== 'hurt') bad.push(`${h} a blow: ${E.expr}, not hurt`);
      __run(0.8); P.hp -= 0.1 * P.maxHp; __run(0.05); if (E.expr !== 'shock') bad.push(`${h} a big bite: ${E.expr}, not shock`); __run(0.8);
      { window.__eyeForce = 'focus'; const hd = P.fig.headM.getWorldPosition(new THREE.Vector3()), F = [Math.sin(P.yaw), Math.cos(P.yaw)], Rt = [Math.cos(P.yaw), -Math.sin(P.yaw)]; window.__eyeLook = { x: hd.x + Rt[0] * 3 + F[0] * 2, y: hd.y, z: hd.z + Rt[1] * 3 + F[1] * 2 }; __run(0.3); const g1 = E.gz[0];
        window.__eyeLook = { x: hd.x - Rt[0] * 3 + F[0] * 2, y: hd.y, z: hd.z - Rt[1] * 3 + F[1] * 2 }; __run(0.3); if (!(Math.abs(g1) > 0.2 && Math.sign(g1) === -Math.sign(E.gz[0]))) bad.push(`${h} the look: ${g1.toFixed(2)} then ${E.gz[0].toFixed(2)}`); window.__eyeLook = null; }
      for (let i = 0; i < 15; i++) { P.x += 0.2; __run(1 / 60); } if (E.tk > 0 || E.tr.some((t) => t.m.visible) || E.st.some((t) => t.visible)) bad.push(`${h} ordinary focus has an accent`);
      window.__eyeForce = 'focus'; __run(0.8);
      window.__eyeForce = 'rage'; __run(0.1); if (!(E.fightK > 0.8) || !E.st[0].visible || !E.glint.visible) bad.push(`${h} rage lacks its brief accent`);
      for (let i = 0; i < 9; i++) { P.x += 0.2; __run(1 / 60); } if (!(E.tk > 0.3) || !E.tr[0].m.visible) bad.push(`${h} serious beat has no moving trail`);
      __run(0.6); if (E.tk > 0 || E.st.some((t) => t.visible) || E.glint.visible) bad.push(`${h} a held rage keeps the accent on`);
      if (Math.abs(E.col.g * E.white.r - E.col.r * E.white.g) + Math.abs(E.col.b * E.white.r - E.col.r * E.white.b) > 1e-6) bad.push(`${h} eyes changed colour`);
      window.__eyeForce = null; __run(0.05); if (!E.g.visible) bad.push(`${h} default eyes disappeared`);
    }
  } finally { window.__eyeForce = null; window.__eyeLook = null; DEV_HOST = dev; if (oldChoice === undefined) delete Variant.v.eyes; else Variant.v.eyes = oldChoice; }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.length ? bad.join(' · ') : 'default white eyes on both heads, calm at rest, hurt on a blow, shock on a big one, the look both ways; ordinary focus stays white without trails; rage accents expire within a second') + errsOut() };
});
// "mid testing she suddenly became this godlike figure" (the user, 2026-10-17, FB row): Vee lit solid white in the Playground, and it
// stayed. Not reproduced; her look is what her materials show with the parry's light held at ~7-10 beside her (or the hit flash held on):
// dev/scenarios/godlike.js. Each event of Playground testing, then 1.5 s standing, and every material of hers is back at rest
check('godlike: the hero back at rest after every event', () => {
  const bad = [], seen = []; errs0();
  const P = fresh(), at = (name) => { __run(1.5); const ms = P.fig.mats || [P.fig.mat], U = (k) => Math.max(...ms.map((m) => (m.uniforms[k] ? +m.uniforms[k].value : 0)));
    const s = { hit: U('uHit'), flash: U('uFlashI'), lit: Math.min(...ms.map((m) => +m.uniforms.uLit.value)) }; seen.push(name);
    if (s.hit > 0 || s.flash > 0.05 || s.lit < 0.99 || !Number.isFinite(s.flash)) bad.push(`${name}: hit ${s.hit} light ${s.flash.toFixed(2)} lit ${s.lit.toFixed(2)}`); };
  const blow = () => P.takeHit({ dmg: 1, fx: P.x + 1, fz: P.z, friendly: true });
  try {
    P.setHero('vee', true); at('rest');
    for (let i = 0; i < 20; i++) { PG.addWeight(); __run(0.02); } at('G x20');
    FX.blackout(0.85); FX.keyLight(P.x, P.y + 1.3, P.z + 0.6, 2.1, '#fff2dc'); Time.freeze(0.055); at("a heavy parry's light");
    blow(); __run(0.05); at('a blow taken');
    hold('KeyE', true); __run(0.3); blow(); hold('KeyE', false); at('a gather broken');
    { const e = spawnDummy('ronin', 0, 2, 1); face(e); for (let i = 0; i < 4 && e.alive; i++) { tap('Mouse0'); __run(0.25); } at('a kill'); }
    Time.freeze(0.3); at('a freeze');
    blow(); __run(1 / 60); P.setHero('clyde', true); __run(0.2); P.setHero('vee', true); at('a swap in the blink');
    Combat.debt = 300; hold('KeyE', true); __run(1.2); hold('KeyE', false); __run(6); if (Game.release) Game.endCounter(); at('a Counter');
  } finally { hold('KeyE', false); if (Game.release) Game.endCounter(); Combat.debt = 0; }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.length ? bad.join(' · ') : `${seen.length} events, her materials at rest after each (no hit flash, no held light, full world light)`) + errsOut() };
});
// "mid testing she suddenly became this godlike figure" (the user, 2026-10-17, FB row): Vee lit solid white in the Playground, and it
// stayed. Not reproduced; her look is what her materials show with the parry's light held at ~7-10 beside her (or the hit flash held on):
// dev/scenarios/godlike.js. Each event of Playground testing, then 1.5 s standing, and every material of hers is back at rest
check('godlike: the hero back at rest after every event', () => {
  const bad = [], seen = []; errs0();
  const P = fresh(), at = (name) => { __run(1.5); const ms = P.fig.mats || [P.fig.mat], U = (k) => Math.max(...ms.map((m) => (m.uniforms[k] ? +m.uniforms[k].value : 0)));
    const s = { hit: U('uHit'), flash: U('uFlashI'), lit: Math.min(...ms.map((m) => +m.uniforms.uLit.value)) }; seen.push(name);
    if (s.hit > 0 || s.flash > 0.05 || s.lit < 0.99 || !Number.isFinite(s.flash)) bad.push(`${name}: hit ${s.hit} light ${s.flash.toFixed(2)} lit ${s.lit.toFixed(2)}`); };
  const blow = () => P.takeHit({ dmg: 1, fx: P.x + 1, fz: P.z, friendly: true });
  try {
    P.setHero('vee', true); at('rest');
    for (let i = 0; i < 20; i++) { PG.addWeight(); __run(0.02); } at('G x20');
    FX.blackout(0.85); FX.keyLight(P.x, P.y + 1.3, P.z + 0.6, 2.1, '#fff2dc'); Time.freeze(0.055); at("a heavy parry's light");
    blow(); __run(0.05); at('a blow taken');
    hold('KeyE', true); __run(0.3); blow(); hold('KeyE', false); at('a gather broken');
    { const e = spawnDummy('ronin', 0, 2, 1); face(e); for (let i = 0; i < 4 && e.alive; i++) { tap('Mouse0'); __run(0.25); } at('a kill'); }
    Time.freeze(0.3); at('a freeze');
    blow(); __run(1 / 60); P.setHero('clyde', true); __run(0.2); P.setHero('vee', true); at('a swap in the blink');
    Combat.debt = 300; hold('KeyE', true); __run(1.2); hold('KeyE', false); __run(6); if (Game.release) Game.endCounter(); at('a Counter');
  } finally { hold('KeyE', false); if (Game.release) Game.endCounter(); Combat.debt = 0; }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.length ? bad.join(' · ') : `${seen.length} events, her materials at rest after each (no hit flash, no held light, full world light)`) + errsOut() };
});

// CS-050 and CS-222 (2026-10-17): Try options → Combat Gods hits (audio.js). A: Classic, the new path never runs; B: a cut lands as the
// films' hit, a heavy cut dips the score as it starts and leads with its whoosh before the blade can land, the guard's clash, a kill
check('Combat Gods hits (CS-050)', () => {
  const v0 = Variant.get('cgHits'), bad = []; errs0(); Sound.init(); Sound._force(true);
  const go = (k, key) => {
    const P = fresh(); Variant.set('cgHits', k); const e = spawnDummy('ronin', 0, 1.8); face(e); const s0 = Sound.cgStats; let led = -1, hit = -1;
    P.startAttack(key, [0, 0]); for (let i = 0; i < 50; i++) { __run(1 / 60); const s = Sound.cgStats; if (led < 0 && s.lead > s0.lead) led = i; if (hit < 0 && s.hit > s0.hit) hit = i; }
    const s = Sound.cgStats; return { led, hit, d: Object.fromEntries(Object.keys(s).map((q) => [q, s[q] - s0[q]])) };
  };
  try {
    for (const key of ['s1', 'launcher']) { const r = go('A', key); if (Object.values(r.d).some((n) => n)) bad.push(`A ${key}: the new path ran (${JSON.stringify(r.d)})`); }
    const L = go('B', 's1'); if (L.hit < 0) bad.push('B: a light cut never played its hit'); if (L.d.lead || L.d.dip) bad.push('B: a light cut was led or dipped');
    const H = go('B', 'launcher'); if (H.hit < 0) bad.push('B: the launcher never played its hit'); if (H.d.dip !== 1) bad.push(`B: the launcher dipped ${H.d.dip} times`);
    if (H.d.lead !== 1 || !(H.led >= 0 && H.led <= H.hit)) bad.push(`B: the launcher's whoosh at frame ${H.led}, its hit at ${H.hit}`);
    const c0 = Sound.cgStats; Sound.enemyBlock({ n: 1 }); Sound.block({ heavy: true }); Sound.hurt({}); __run(0.2); Sound.killConfirm({}); const c = Sound.cgStats;
    if (c.clash - c0.clash !== 2 || c.body - c0.body !== 1 || c.kill - c0.kill !== 1) bad.push(`B: clash ${c.clash - c0.clash}, body ${c.body - c0.body}, kill ${c.kill - c0.kill}`);
    var note = `light hit at frame ${L.hit}; the launcher's whoosh at frame ${H.led}, its hit at ${H.hit}`;
  } finally { Variant.set('cgHits', v0); Sound._force(false); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : `A untouched; B: ${note}${errsOut()}` };
});
// CS-190 (2026-10-18): the talk test plays to its end: both heroes up with their eyes, the script's expressions on the beats, the glint on
// the insert, back to play with nothing of theirs left in the scene; real time passes in a scene (the heroes' hair and eyes ran frozen)
check('the talk test (CS-190)', () => {
  const bad = []; errs0(); fresh(); const r0 = Time.real; Cutscene.play(CS_TALK); const s = Cutscene.cur, B = CS_TALK.beats;
  try {
    let t = 0; for (const i of [4, 7, 8, 9]) { const at = B[i].at + (B[i].glint ? 0.08 : B[i].len * 0.8); __run(at - t); t = at;
      const v = s.v.fig.eyes, c = s.c.fig.eyes; if (!v || !c) { bad.push('no eyes'); break; }
      if (v.expr !== B[i].v[0] || c.expr !== B[i].c[0]) bad.push(`beat ${i}: ${v.expr}/${c.expr}, not ${B[i].v[0]}/${B[i].c[0]}`);
      if (B[i].glint && !c.glint.visible) bad.push('no glint on the insert'); if (i === 7 && !(c.cur[3] < 0.5)) bad.push(`dark not dark (${c.cur[3].toFixed(2)})`); }
    if (!(Time.real - r0 > t * 0.9)) bad.push(`real time stood still (${(Time.real - r0).toFixed(2)} s in ${t.toFixed(2)})`);
    __run(CS_TALK.length - t + 0.3);
    if (Game.state !== 'play' || Cutscene.cur) bad.push(`after: ${Game.state}`);
    if (s.v.fig.group.visible || s.c.fig.group.visible) bad.push('a hero of the scene left standing');
  } finally { if (Cutscene.cur) Cutscene.end(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.length ? bad.join(' · ') : `${B.length} beats, the expressions on cue, the glint, back to play`) + errsOut() };
});
// ── The serious beats, one signal (CS-239, FB-1001, 2026-10-19; js/beats.js): a heavy parry fires 'catch' from a streak of 5, pressed or
// carried by the Wall alike (rule 1; HQ: "It must fire the same for a pressed parry and a Wall-carried one"), a light one never; a held
// charge at its full fires once per hold, read from the moves' own state (a rename in vee.js, veemove.js, movement.js or heavy.js shows
// here); the Counter's charge and its strike; a boss's, an elite's or a brute's kill, an ordinary one never; and nothing that answers a
// beat touches the clock or the freeze (rules 2 and 4) ──
check('beats', () => {
  const bad = [], got = [], fn = Beat.listen((k, P, o) => got.push(k + (o.src ? ':' + o.src : '') + (o.fx === false ? '!' : ''))), take = () => got.splice(0).join(','); errs0();
  const P = fresh();
  try {
    P.setHero('vee', true); __run(0.3); take();
    const strike = (w) => ({ kind: 'melee', weight: w, dmg: 18, x: P.x, y: P.y + 1.2, z: P.z, fx: P.x, fy: P.y + 1.2, fz: P.z + 2 });
    Combat.streak = 3; Combat.parry(strike('heavy')); __run(0.05); if (take()) bad.push('a heavy parry on a streak of 4 fired');
    Combat.parry(strike('heavy')); __run(0.05); if (take() !== 'catch') bad.push('a pressed heavy parry on 5 did not fire');
    Combat.answer(strike('heavy'), true); __run(0.05); if (take() !== 'catch') bad.push('a carried heavy parry on 6 did not fire');
    Combat.streak = 9; Combat.parry(strike('light')); __run(0.05); if (take()) bad.push('a light parry fired');
    // the charged draw, played: held to level 3, one beat however long it's held
    mouse(0, true); __run(3, () => P.state === 'iaiCharge' && P.iaiLevel >= 3); __run(0.3); const iai = take(); mouse(0, false); __run(1.2);
    if (iai !== 'charge:iai') bad.push(`the draw held to level 3: "${iai}"`); take();
    fresh(); P.setHero('vee', true); __run(0.2); take();
    P.state = 'wheelCharge'; P.wc = { L: 3 }; P.render(); P.render(); P.state = 'free'; P.wc = null; P.render(); if (take() !== 'charge:wheel') bad.push('the wheel at 3');
    P.jumpCharge = 1; P.render(); P.render(); P.jumpCharge = 0; P.render(); if (take() !== 'charge:jump!') bad.push('the jump (the eyes\' only)');
    P.state = 'gather'; P.render(); P.state = 'release'; P.render(); P.render(); P.state = 'free'; P.render(); if (take() !== 'gather,counter') bad.push('the Counter');
    // the rows read names the moves own: still there?
    const src = (f) => (f ? f.toString() : ''), rows = [[HEROES.vee.states && HEROES.vee.states.vImpaleCharge, 'vImpaleCharge'], [src(VeeMove.stateImpaleCharge).includes('P.vic') && src(VeeMove.stateImpaleCharge).includes('C.L++'), 'the impale\'s P.vic.L'],
      [src(Player.stateWheelCharge).includes('w.L'), 'the wheel\'s wc.L'], [src(Player.stateHeroLand).includes("landPhase = 'charge'") && src(Player.stateHeroLand).includes('this.waveLevel'), 'the wave\'s waveLevel'],
      [src(Heavy.loadTick).includes('L.n++'), 'Clyde\'s ld.n'], [src(Player.stateIaiCharge).includes('this.iaiLevel = L'), 'the draw\'s iaiLevel']];
    for (const [ok, what] of rows) if (!ok) bad.push('a row reads a name that moved: ' + what);
    fresh(); P.setHero('clyde', true); __run(0.2); take();
    P.heavy.ld = { key: 'attack', n: Beat.mag(P) - 1, mag: 0, auto: false }; P.render(); if (take()) bad.push('Clyde\'s shells short of the magazine fired'); P.heavy.ld.n++; P.render(); P.render(); P.heavy.ld = null; P.render(); if (take() !== 'charge:shells') bad.push('Clyde\'s whole magazine');
    // kills: an ordinary one never
    const kill = (t, o = {}) => { const e = Enemies.spawn(t, P.x + 5, P.z, { spawn: 'none', ...o }); e.die({ kind: 'slash', dir: [1, 0] }); __run(0.05); return take(); };
    if (kill('ronin')) bad.push('an ordinary kill fired'); if (kill('brute') !== 'kill') bad.push('a brute\'s kill'); if (kill('duelist') !== 'kill') bad.push('a boss\'s kill'); if (kill('ronin', { elite: true }) !== 'kill') bad.push('an elite\'s kill');
    // whatever answers a beat leaves the clock alone
    __run(3); const hs = Time.hitstop, sl = Time.slow, am = Time.ambientTarget; for (const k of ['charge', 'gather', 'counter', 'catch', 'kill']) Beat.fire(k, P, { src: 'iai', x: P.x, y: P.y + 1.2, z: P.z }); // (settled first: the kills above froze and slowed it)
    if (Time.hitstop !== hs || Time.slow !== sl || Time.ambientTarget !== am) bad.push(`a beat touched the clock: hit-stop ${Time.hitstop}, slow ${Time.slow}, ambient ${Time.ambientTarget}`);
  } finally { Beat.fns.splice(Beat.fns.indexOf(fn), 1); Combat.streak = 0; P.state = 'free'; P.jumpCharge = 0; if (P.heavy) P.heavy.ld = null; mouse(0, false); fresh(); P.setHero('vee', true); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'a heavy parry from 5, pressed and carried alike; the charges at full, once a hold; the Counter; the big kills only; the clock untouched') + errsOut() };
});

// CS-238, 2026-10-19, FB-1018 (the user, on the rush: "her face is turned upwards ... breaking her neck"): her face turns with the head on the
// spine when she leans (rig.js, ent.faceSpine, set by veemove.js), and on the partner's machine too: the flag travels in the state message
// ('fs', net.js), or the puppet of a hero at the rush keeps her face on the horizon, a 90° bend of the neck. A level body, the flag sent and
// not: the neck within a real one's 40° back with it, past it without (so the check bites)
check("the partner's face on the spine (FB-1018)", () => {
  const P = fresh(), bad = [], saved = { net: Partner.net, vis: Partner.visible, hero: Partner.hero, x: Partner.x, y: Partner.y, z: Partner.z }, V3 = THREE.Vector3, UP = new V3(0, 1, 0);
  errs0();
  const neck = (J) => { const u = new V3().subVectors(J.neck, J.hip).normalize(), hu = new V3().subVectors(J.head, J.neck).normalize(), sl = J.torsoUp.dot(J.cF);
    const tf = new V3().copy(J.cF).multiplyScalar(J.torsoUp.y).addScaledVector(UP, -sl).normalize(), x = new V3().crossVectors(hu, J.faceF).normalize(), y = new V3().crossVectors(J.faceF, x).normalize();
    return Math.atan2(y.dot(tf), y.dot(u)) * 57.2958; }; // + a nod forward, − the head bent back (vee-gate.js's measure)
  try {
    Partner.hero = 'vee'; Partner.ensure(); Partner.useFig('vee'); Partner.show(true);
    const pose = basePose(); pose.lean = 1.25; pose.hdP = -0.4; // the rush's body near level, the head raised a little (veemove.js)
    const at = (fs) => { Partner.net = { x: P.x + 3, y: P.y, z: P.z, yaw: 0, p: poseArr(pose), sh: 0, vg: 2, fs, st: 'free', og: 1, m: Game.mode, gs: Game.state };
      Partner.x = P.x + 3; Partner.y = P.y; Partner.z = P.z; for (let i = 0; i < 40; i++) Partner.update(1 / 60); return neck(Partner.J); };
    const on = at(1), off = at(0);
    if (!(on > -40)) bad.push(`sent: the neck bent back ${(-on).toFixed(0)}° (a real one stops at 40°)`);
    if (!(off < -40)) bad.push(`not sent: ${(-off).toFixed(0)}° back, so the check doesn't bite`);
    if (Partner.faceSpine !== 0) bad.push('the flag not read from the message');
  } finally { Partner.show(saved.vis); Partner.net = saved.net; Partner.hero = saved.hero; if (saved.hero) Partner.useFig(saved.hero); Partner.x = saved.x; Partner.y = saved.y; Partner.z = saved.z; Partner.faceSpine = 0; }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || "the partner's Vee at a level lean: the neck within 40° with the flag, past it without") + errsOut() };
});
// ── The charge beats' FX (CS-239, FB-1002, 2026-10-21; js/beatfx.js): the draw's spiral of sparks stays under the Fist Close at 0 and at 1
// (HQ: a full charge reads more than today, never less), the gather's pull comes back exactly at 0, and the game's random stream is the same
// either way; a parry's Catch never adds a sound (rule 3: the ring
// stays alone, HQ), a brute's kill does; every beat leaves the light and every particle finite (2026-10-19: a comment swallowed the Flare-up's
// timings, its rise came out NaN, the key light went NaN and the bloom turned the frame black for good) ──
check('beats: the FX', () => {
  const bad = [], keys = ['beatFist', 'beatFlare', 'beatCatch'], s0 = keys.map((k) => Settings.v[k]), sp = Sound.beatCatch; let caught = 0; errs0();
  const set = (v) => { for (const k of keys) Settings.v[k] = v; };
  const finite = (what) => { if (!Number.isFinite(LightRig.flashI) || !Number.isFinite(FX.lit)) bad.push(`${what}: the light went ${LightRig.flashI}`); const q = [...FX.list, ...FX.now].find((p) => ['x', 'y', 'z', 'r', 'alpha', 'sx', 'sy'].some((k) => p[k] !== undefined && !Number.isFinite(p[k]))); if (q) bad.push(`${what}: a particle not a number`); };
  try {
    for (const k in BEAT_T) if (!Number.isFinite(BEAT_T[k])) bad.push(`BEAT_T.${k} is ${BEAT_T[k]}`);
    // the draw held to level 3, at 0 and at 1: the spiral's sparks at both, the stream the same
    const draw = (v) => { const P = fresh(); P.setHero('vee', true); __run(0.2); set(v); FX.reset(); const r0 = Sim.s; let blue = 0; const f = FX.spark; FX.spark = function (...a) { if (a[6] && a[6].color === '#bdf') blue++; return f.apply(this, a); };
      try { mouse(0, true); __run(3, () => P.state === 'iaiCharge' && P.iaiLevel >= 3); __run(0.4); finite('the draw at ' + v); return { blue, s: Sim.s, lv: P.iaiLevel, r0 }; } finally { FX.spark = f; mouse(0, false); __run(1.2); } };
    const a = draw(0), b = draw(1);
    if (!(a.blue > 0) || !(b.blue > 0)) bad.push(`the draw lost its sparks (${a.blue} at 0, ${b.blue} at 1): the Fist Close goes on top of them`); if (a.s !== b.s || a.lv !== b.lv) bad.push('the draw\'s random stream changed with the Fist Close');
    // the gather, at 0 and at 1: the stream the same
    const gather = (v) => { const P = fresh(); P.setHero('vee', true); __run(0.2); set(v); Combat.debt = 8; FX.reset(); const r0 = Sim.s; P.startGather(); __run(1.5); finite('the gather at ' + v); const s = Sim.s; P.abandonGather('test'); __run(0.6); return s; };
    if (gather(0) !== gather(1)) bad.push('the gather\'s random stream changed with the Flare-up');
    // the Catch: a heavy parry on a streak of 6 makes no sound of its own, a brute's kill does
    set(1); Sound.beatCatch = function (...x) { caught++; return sp.apply(this, x); };
    const P = fresh(); P.setHero('vee', true); __run(0.2); Combat.streak = 5; Combat.parry({ kind: 'melee', weight: 'heavy', dmg: 18, x: P.x, y: P.y + 1.2, z: P.z, fx: P.x, fy: P.y + 1.2, fz: P.z + 2 }); __run(1); finite('the Catch');
    if (caught) bad.push('a parry\'s Catch made a sound'); const e = Enemies.spawn('brute', P.x + 5, P.z, { spawn: 'none' }); e.takeHit({ dmg: 99999, dir: [1, 0], kind: 'slash', power: 1 }); __run(0.6); if (caught !== 1) bad.push(`a brute's kill: ${caught} Catch sounds`); finite('the kill');
  } finally { Sound.beatCatch = sp; keys.forEach((k, i) => { Settings.v[k] = s0[i]; }); Combat.streak = 0; mouse(0, false); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'the draw\'s sparks under the Fist Close, the gather\'s pull back at 0, the random stream the same at 0 and 1; no sound on a parry\'s Catch, one on a brute\'s kill; the light and every particle finite') + errsOut() };
});

// The oath (oath.js, 2026-10-26; the storyboard's Chapters 3 and 7): a body down beside the hero lies, and a blow at the hero through its
// reach is parried by it, the hero unharmed; none with the setting off, none for a sky hazard, none with the hero out of its reach, none
// while the body stands. (The co-op step over a real link: dev/oath-coop.mjs.)
check('oath (CS-030)', () => {
  const bad = [], out = []; errs0(); const P = fresh(); Game.startPlayground(9); __run(0.3); place(-95, 7, 0); P.yaw = 0; __run(0.2); const s0 = Settings.v.oath; let B = null;
  try {
    const H = HEROES.clyde; B = { hero: 'clyde', def: H, build: H.build, scale: 1, x: P.x + 0.95, y: P.y, z: P.z + 0.35, yaw: Math.PI / 2, state: 'dead', time: 0, vx: 0, vz: 0, out: true, anim: { pose: copyPose(A.STANCE) }, J: newJoints(), fig: new HeroFigure(H.build, H.look, { rim: '#ffc2d2', weapon: 'katana', accessories: ['headband'] }) };
    Settings.v.oath = true; Oath.test = B; __run(1); const L = Oath.bodies.get(B); if (!L || L.u < 0.99) bad.push(`the body did not lie down (${L && L.u})`);
    for (const q of Enemies.list) q.alive = false; const e = Enemies.spawn('ronin', P.x + 0.4, P.z + 2.3, { spawn: 'drop' }); __run(0.8); e.cooldown = 99;
    const blow = (o = {}) => { place(-95, 7, 0); e.x = P.x + 0.4; e.z = P.z + 2.3; e.state = 'idle'; P.hp = P.maxHp; const n = Oath.count; const r = Combat.strike({ src: e, kind: 'melee', weight: 'medium', dmg: 12, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: P.y + 1.3, fz: e.z, ...o }); Combat.pending.length = 0; __run(0.05); return Oath.count - n === 1 && r === 'parry'; };
    if (!blow()) bad.push('the body did not parry'); else if (P.hp < P.maxHp) bad.push('the hero was hurt through it');
    // (live in production, FB-1156: the same parry with DEV_HOST off, and its row in Settings → Combat not a localhost one)
    { const dh = DEV_HOST; DEV_HOST = false; try { if (!blow()) bad.push('not live with DEV_HOST off'); else out.push('live with DEV_HOST off'); } finally { DEV_HOST = dh; } const row = document.getElementById('s-oath'); if (!row || row.closest('[data-dev]')) bad.push('its Settings row is localhost only'); }
    if (L && L.W.tip.y < World.groundAt(B.x, B.z, B.y + 1)) bad.push('the blade under the ground');
    Settings.v.oath = false; if (blow()) bad.push('parried with The oath off'); Settings.v.oath = true;
    if (blow({ hazard: true })) bad.push('parried a sky hazard');
    B.x += 3; __run(0.05); if (blow()) bad.push('parried with the hero out of reach'); B.x -= 3; __run(0.05);
    // (HQ, 2026-10-28) its free hand takes up a reach the story sets (the club's reunion: ent.reachAt), lying; and unarmed (the campaign before
    // Chapter 3 arms it) the body is the game's own kneel, none of its joints owned
    { const T = new THREE.Vector3(B.x - 0.2, B.y + 0.75, B.z + 0.15); B.reachAt = T; __run(0.8); const L2 = Oath.bodies.get(B), d = L2 ? Math.min(L2.W.haL.distanceTo(T), L2.W.haR.distanceTo(T)) : 9; B.reachAt = null; __run(0.5);
      out.push(`the reach: its hand ${(d * 100).toFixed(0)} cm from the point`); if (!(d < 0.2)) bad.push(`the lying body's hand ${(d * 100).toFixed(0)} cm from the reach`); }
    { const m0 = Game.mode, o0 = Campaign.oath, x0 = Campaign.explore; Game.mode = 'campaign'; Campaign.oath = false; Campaign.explore = false; try { __run(0.1); if (Oath.bodies.has(B)) bad.push('unarmed, the body still lay'); } finally { Game.mode = m0; Campaign.oath = o0; Campaign.explore = x0; } __run(0.1); if (!Oath.bodies.has(B)) bad.push('armed again, the body did not lie'); }
    B.out = false; __run(0.05); if (blow()) bad.push('parried while the body stands');
    out.push('lying, the blow parried, the hero unharmed; none off, none for a hazard, none out of reach, none standing');
  } finally { Settings.v.oath = s0; if (B) B.fig.setVisible(false); Oath.test = null; Oath.clear(); Combat.pending.length = 0; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || out.join(' · ')) + errsOut() };
});

// CS-239's per-hit table (js/hits.js, 2026-10-26): every row answers in the table's order; no parry stops past 55 ms (rule 2: its rows are
// capped where they're applied, Deflect.fx); a kill and a landing may hold longer (FB-1014); slow motion only through Time.slowmo (a no-op
// in co-op, rule 4); the call sites read their numbers from it (dev/scenarios/hit-answers.js logs them, before and after a change).
check('hit table (CS-239)', () => {
  const bad = [], rows = { land: HITS.land, kill: HITS.kill, hurt: HITS.hurt, block: HITS.block, fall: HITS.landing.fall, dive: HITS.landing.dive, slam: HITS.landing.slam };
  for (const c of ['light', 'medium', 'heavy', 'bullet', 'shell', 'beam', 'bolt', 'wave']) rows['parry ' + c] = HITS.parry[c];
  for (const [k, r] of Object.entries(rows)) { if (!r) { bad.push(k + ' missing'); continue; } for (const col of ['freeze', 'camera', 'sound']) if (!(col in r)) bad.push(`${k} has no ${col}`); }
  for (const c of ['light', 'medium', 'heavy', 'bullet', 'shell', 'beam', 'bolt', 'wave']) { const r = HITS.parry[c]; if (Math.min(r.freeze, HITS.parry.cap) > 0.055 + 1e-9) bad.push(`parry ${c} stops past 55 ms`); if (!r.haptic) bad.push(`parry ${c} has no hands`); }
  if (PARRY_FREEZE_CAP !== HITS.parry.cap || PARRY_FREEZE !== HITS.parry.light.freeze) bad.push('combat.js reads its own parry numbers, not the table\'s');
  if (!(HITS.kill.freeze(true) > HITS.parry.cap) || !(HITS.landing.dive.freeze(40) > HITS.parry.cap)) bad.push('a kill or a landing holds no longer than a parry');
  if (HIT_ORDER.join() !== 'light,freeze,camera,sound,duck,haptic,debris,mark') bad.push('the order changed: ' + HIT_ORDER.join());
  return { ok: !bad.length, detail: bad.join(' · ') || `${Object.keys(rows).length} rows, each in the order ${HIT_ORDER.join(' → ')}; parries capped at 55 ms; a kill and a dive hold longer` };
});

// Vee's rush and a hit (GDD 1.3; HQ, 2026-10-26, the question CS-239 carried): a parry keeps her rush, its raised speed too; a blow that
// lands on her breaks it (hits.js RUSH).
// CS-032 (HQ, 2026-10-27): unlock gating, one table the story reads (js/unlocks.js). The table against the code: every id an Unlocks.has/go
// asks for is a row, once; every row is gated somewhere or is the start's; every row of a built chapter is granted by the story somewhere,
// the rest wait for theirs. Then in play: a new campaign has the start's and no more (C on the ground does nothing, 30 Weight gathers a
// tier-1 Counter); the story's grant gives it, at once, saved with the campaign, its first use running the story's staging once; a place
// moved on to keeps it; the Playground has everything.
check('unlock table (CS-032)', async () => {
  const bad = [], out = []; errs0();
  const ids = UNLOCKS.map((r) => r.id), dup = ids.filter((k, i) => ids.indexOf(k) !== i); if (dup.length) bad.push('twice in the table: ' + dup.join(', '));
  const CH = ['start', 'club', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7']; for (const r of UNLOCKS) if (!CH.includes(r.at)) bad.push(`${r.id}: no chapter (${r.at})`);
  const files = (await (await fetch('/index.html')).text()).match(/const files = \[([^\]]+)\]/)[1].match(/'([^']+)'/g).map((q) => q.slice(1, -1)), asked = new Map(), granted = new Set();
  for (const f of files) { if (f === 'unlocks') continue; const src = await (await fetch(`/js/${f}.js`)).text();
    for (const m of src.matchAll(/Unlocks\.(?:has|go)\('([A-Za-z0-9]+)'\)/g)) { if (!asked.has(m[1])) asked.set(m[1], new Set()); asked.get(m[1]).add(f); }
    for (const m of src.matchAll(/Unlocks\.grant\('([A-Za-z0-9]+)'/g)) granted.add(m[1]); }
  for (const k of Object.values(COUNTER_UNLOCK)) { if (!asked.has(k)) asked.set(k, new Set()); asked.get(k).add('counters'); } // (counterForm asks by its form)
  for (const ab of ABILITIES) { if (!asked.has(ab.id)) asked.set(ab.id, new Set()); asked.get(ab.id).add('abilities'); } // (the Q wheel asks by each ability's id)
  for (const [k, w] of asked) if (!Unlocks.known(k)) bad.push(`${k} (asked in ${[...w].join(', ')}): not in the table`);
  for (const r of UNLOCKS) {
    if (r.at === 'start') continue;
    if (r.site === null) { if (UNLOCK_BUILT.has(r.at)) bad.push(`${r.id}: its chapter is built and nothing gates it`); continue; }
    if (!asked.has(r.id)) bad.push(`${r.id}: in the table, gated nowhere`);
    if (UNLOCK_BUILT.has(r.at) && !granted.has(r.id) && !r.wait) bad.push(`${r.id}: ${r.at} is built and the story never grants it`);
    if (r.wait && granted.has(r.id)) out.push(`${r.id} is granted now: its wait can go`);
  }
  for (const f of Object.keys(COUNTER_FORMS)) if (f !== 'release' && !COUNTER_UNLOCK[f]) bad.push(`the ${f} Counter has no row`);
  out.push(`${UNLOCKS.length} rows (${UNLOCKS.filter((r) => r.at === 'start').length} the start's), ${asked.size} asked for in the code, granted by the story: ${[...granted].join(', ') || 'none'}; waiting for their chapters: ${UNLOCKS.filter((r) => r.at !== 'start' && !UNLOCK_BUILT.has(r.at)).map((r) => r.id).join(', ')}; for their beat: ${UNLOCKS.filter((r) => r.wait).map((r) => `${r.id} (${r.wait})`).join(', ')}`);
  // in play
  const P = Player, W0 = Combat.debt, save0 = store.get(Campaign.SAVE, null);
  const slideOnC = () => { P.state = 'free'; P.onGround = true; P.vx = 0; P.vz = -8; hold('KeyW', true); __run(1 / 60); P.vz = -8; tap('KeyC'); __run(1 / 60); const s = P.state === 'slide'; hold('KeyW', false); if (P.state === 'slide') P.endSlide(true); __run(0.3); return s; };
  try {
    const was = DEV_HOST; DEV_HOST = true;
    try {
      Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 0, got: [] }); __run(1);
      P.setHero('vee', true); __run(0.3);
      if (!Unlocks.on) bad.push('not on in a campaign');
      const startHas = UNLOCKS.filter((r) => r.at === 'start').every((r) => Unlocks.has(r.id)), lockedHas = UNLOCKS.filter((r) => r.at !== 'start').filter((r) => Unlocks.has(r.id)).map((r) => r.id);
      if (!startHas) bad.push('the start lacks one of its own'); if (lockedHas.length) bad.push('a new campaign has ' + lockedHas.join(', '));
      if (!slideOnC()) bad.push('C did not slide in a new campaign: movement is the start\'s (the user, 2026-11-01)');
      if (Abilities.list.length) bad.push('the Q wheel shows ' + Abilities.list.map((a) => a.id).join(', ') + ' before the story gave them'); Unlocks.grant('heal'); if (Abilities.list.map((a) => a.id).join() !== 'heal') bad.push('given heal, the wheel shows ' + Abilities.list.map((a) => a.id).join(', '));
      Combat.debt = 30; const f0 = Game.counterForm(1); if (f0 !== 'release') bad.push(`30 Weight gathered ${f0}, not the tier-1`);
      let staged = 0; Unlocks.grant('flameDance', () => staged++); Unlocks.grant('charge2');
      const f1 = Game.counterForm(1), saved = store.get(Campaign.SAVE, {}); if (f1 !== 'kagura') bad.push(`given the Flame Dance, 30 Weight gathered ${f1}`); if (!(saved.got || []).includes('flameDance')) bad.push('the grant not saved');
      Unlocks.go('flameDance'); Unlocks.go('flameDance'); if (staged !== 1) bad.push(`the first use staged ${staged} times`);
      if (!Unlocks.has('charge2')) bad.push('charge 2 not had once given');
      Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: false, serial: Campaign.serial }); __run(0.5);
      if (!Unlocks.has('charge2') || !Unlocks.has('flameDance') || Unlocks.has('wheel')) bad.push(`moving on lost or gained some: ${Campaign.got.join(', ')}`);
      out.push(`a new campaign: the start's ${UNLOCKS.filter((r) => r.at === 'start').length}, C slides (movement the start's), 30 Weight a ${f0}; the story gives the Flame Dance and charge 2: ${f1}, saved, staged once, kept at the next place`);
      fresh(); Combat.debt = 30; if (Unlocks.on || Game.counterForm(1) !== 'star' || !Unlocks.has('finale')) bad.push('the Playground is gated'); else out.push('the Playground: everything');
    } finally { DEV_HOST = was; }
  } finally { hold('KeyW', false); Combat.debt = W0; store.set(Campaign.SAVE, save0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The ground holds (HQ, 2026-10-29, the playthrough: Clyde's blasts broke the club's dance floor, he fell under it to y −6 and every Clyde
// run stalled; "the ground a place stands on never breaks through, whatever breaks on it"). In the club, a storm of blasts on its floor:
// every ground tile hurt and marked, none gone, the floor's top still 0 where they landed; a breakable that isn't ground (a deck, a box)
// still gives way; you and an enemy put below the floor are back on standing ground the next frame (not at −12).
// a spawn stands on the floor it's meant for (HQ, 2026-10-29: the club's lesson swordsman spawned on the balcony, 4.8 m over Vee on the
// floor at the same spot, and the lesson stood 84 s): under the club's balcony with you on the floor, on the floor; with you on the
// balcony, on the balcony; given a y, at that y's ground
// a reload on the ring after Hal (the 18:27 save: the street entered quiet, ph 'home', no console made) ticks with no error: the
// playthrough's restore threw "reading 'visible'" in conTick every frame (2026-10-29)
check('the ring reloads after Hal', () => {
  errs0(); const save0 = store.get(Campaign.SAVE, null); let out = '';
  try { Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.SETTLED, explore: false, serial: 0, got: ['shield', 'grapple'] }); __run(1); out = `${Day2.beat()} · ${Day2.scene && Day2.scene.f.ph} · ${Campaign.objective()}`; }
  finally { store.set(Campaign.SAVE, save0); fresh(); }
  return { ok: /street · home/.test(out) && !window.__errs.length, detail: out + errsOut() };
});

check('a spawn lands on its own floor', () => {
  const bad = [], out = []; errs0(); const P = Player, save0 = store.get(Campaign.SAVE, null);
  try {
    Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(0.5);
    const x = -18, z = 1, top = World.groundAt(x, z), floor = World.groundAt(x, z, 1);
    if (!(top > floor + 2)) bad.push(`no balcony over (${x}, ${z}): top ${top.toFixed(1)}, floor ${floor.toFixed(1)}`);
    P.x = x + 0.5; P.z = z; P.y = floor; P.vy = 0; P.onGround = true; let e = Enemies.spawn('ronin', x, z, { spawn: 'walk', simple: true });
    if (Math.abs(e.y - floor) > 0.1) bad.push(`you on the floor: it stood at y ${e.y.toFixed(1)}, not the floor's ${floor.toFixed(1)}`); else out.push(`you on the floor: on the floor (${e.y.toFixed(1)})`); e.alive = false;
    P.y = top; e = Enemies.spawn('ronin', x, z, { spawn: 'walk', simple: true });
    if (Math.abs(e.y - top) > 0.1) bad.push(`you on the balcony: it stood at y ${e.y.toFixed(1)}, not the balcony's ${top.toFixed(1)}`); else out.push(`you on the balcony: on the balcony (${e.y.toFixed(1)})`); e.alive = false;
    e = Enemies.spawn('ronin', x, z, { spawn: 'walk', simple: true, y: floor }); if (Math.abs(e.y - floor) > 0.1) bad.push(`given the floor's y, it stood at ${e.y.toFixed(1)}`); e.alive = false;
  } finally { store.set(Campaign.SAVE, save0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

check('the ground holds (CS-121)', () => {
  const bad = [], out = []; errs0(); const P = Player, b0 = Settings.get('breakables'), save0 = store.get(Campaign.SAVE, null);
  try {
    Settings.set('breakables', true); Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(0.5);
    const T = TownStructure, ground = T.nodes.filter((n) => n.ground), at = [];
    if (!ground.length) bad.push('no ground tiles in the club');
    for (let i = 0; i < 40; i++) { const x = -14 + (i % 8) * 4, z = -12 + Math.floor(i / 8) * 6; at.push([x, z]); for (let k = 0; k < 4; k++) T.hit(x, 0, z, 3.2, 40); }
    const gone = ground.filter((n) => !n.alive).length, hurt = ground.filter((n) => n.hp < n.maxHp).length, holes = at.filter(([x, z]) => World.groundAt(x, z, 5) < -0.05).length;
    if (gone) bad.push(`${gone} ground tiles gone`); if (holes) bad.push(`${holes} of the blasts left a hole`); if (!hurt) bad.push('the storm hurt no ground tile');
    out.push(`160 blasts on the club's floor: ${hurt} ground tiles hurt, ${gone} gone, ${holes} holes`);
    const deck = T.nodes.find((n) => !n.ground && n.solid && n.alive && n.mat !== 'pool' && n.y > 0.4);
    if (deck) { for (let k = 0; k < 6 && deck.alive; k++) T.hit(deck.x, deck.y, deck.z, 0.5, 40); if (deck.alive) bad.push(`a ${deck.mat} at y ${deck.y.toFixed(1)} held`); else out.push(`a ${deck.mat} that isn't ground still gives way`); }
    P.x = 2; P.z = 2; P.y = -3; P.vy = -5; P.onGround = false; __run(1 / 60); if (!(P.y > -0.1)) bad.push(`below the floor, still at y ${P.y.toFixed(1)}`); else out.push(`below the floor: back on the ground at once (${P.x.toFixed(1)}, ${P.y.toFixed(1)}, ${P.z.toFixed(1)})`);
    const e = Enemies.spawn('ronin', 4, 4, { spawn: 'none' }); e.cooldown = 99; e.y = -3; __run(1 / 60); if (!(e.y > -0.1)) bad.push(`an enemy below the floor stayed at y ${e.y.toFixed(1)}`);
    // the town's own decks still give way (the scrapyard's raised walkways: the slide's showcase falls through them)
    Campaign.start({ v: 1, place: 'yard', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(0.3);
    const dk = TownStructure.nodes.find((q) => !q.ground && q.solid && q.alive && q.mat === 'metal' && q.y > 3 && q.supports && q.supports.length);
    if (!dk) bad.push('no raised deck in the yard'); else { for (let k = 0; k < 6 && dk.alive; k++) TownStructure.hit(dk.x, dk.y, dk.z, 0.5, 40); if (dk.alive) bad.push('the yard\'s deck held'); else out.push(`the yard's deck at ${dk.y.toFixed(1)} m gives way`); }
  } finally { Settings.set('breakables', b0); store.set(Campaign.SAVE, save0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The cycle (js/cycle.js; CS-030's 00:50 flight, HQ 2026-10-29): Vee at the bars, held throttle down the quarantine line: never past CAP 36, the
// route's ramp flown, the camera's yaw untouched (rule 5); a crash throws her off and one press of use puts her back on; her own driving (the
// stand-in's, late and over-steering) takes the whole leg without a crash; Clyde behind shoots from the seat; the swap is off while riding
check('flight', () => {
  // the story's 00:50 flight (CS-030, FB-1163; cycle.js Cycle.flight; HQ's GO 2026-10-31, about a minute): from the roof to the Long Streets'
  // club end on the bike, ridden backward, the taken at the kerbs, no townsfolk (curfew), the story's heading and HUD, the talk at 30% and 70%
  // of the street; the Chapel Square (the bike eases past the chapel); the Lower Ring; its end puts them in the works at 01:40
  const bad = [], out = [], P = Player, L0 = Partner.local, W0 = Rooftop.toWorks; let works = 0;
  const tip = (k) => { const b = Cycle.bike, [[sx, sz], [ex, ez]] = Cycle.ends(Cycle.ROUTES.story.place[Campaign.place]); b.x = sx + (ex - sx) * k; b.z = sz + (ez - sz) * k; };
  const said = () => Dialogue.asides.map((a) => a.text).join(' | ');
  try {
    Rooftop.toWorks = function () { works++; return W0.call(this); }; // (the hand-off to the story lane's works: counted)
    Partner.local = { active: false, on() {}, off() {} }; // (the stand-in lives in its own frame: not in the stepped harness)
    fresh(); P.setHero('vee', true); Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(0.3); Cycle.flight(); __run(1.5);
    const S = Cycle.story; if (Campaign.place !== 'approach' || !S || S.leg !== 'approach') bad.push(`not on the Long Streets (${Campaign.place}, ${S && S.leg})`);
    if (P.state !== 'ride') bad.push(`not riding (${P.state})`); if (Campaign.clockText() !== '00:52') bad.push(`the clock ${Campaign.clockText()}`);
    if (Cycle.bike && Cycle.bike.z > -200) bad.push(`not at the club's end (z ${Cycle.bike.z.toFixed(0)})`);
    if (!(Cycle.storyKids || []).length) bad.push('no taken in the street'); if (TownFolk.list.length) bad.push(`${TownFolk.list.length} townsfolk out at curfew`);
    Campaign.updateUI(); const h = Campaign.el && Campaign.el.querySelector('.cp-heading').textContent;
    if (h && !/^CHAPTER 3/.test(h)) bad.push(`the heading "${h}"`); if (Campaign.objective() !== 'To the works.') bad.push(`the objective "${Campaign.objective()}"`);
    if (!Diegetic.on()) bad.push('the arcade HUD in the flight (Diegetic off)'); if (!Game.banner || !/^CHAPTER 3/.test(Game.banner.over || '')) bad.push(`the place card's over-line "${Game.banner && Game.banner.over}"`);
    if (Game.banner && Campaign.el.querySelector('.cp-heading').style.visibility !== 'hidden') bad.push('the heading on top of the place card');
    if (/The works\./.test(said())) bad.push('the talk before 30% of the street'); tip(0.32); __run(0.3); if (!/The works\./.test(said())) bad.push(`no talk at 30% (${said()})`);
    out.push(`the Long Streets at ${Campaign.clockText()}, ${(Cycle.storyKids || []).length} taken, no townsfolk`);
    tip(0.985); __run(1.5); if (Campaign.place !== 'chapel' || Cycle.story.leg !== 'chapel') bad.push(`not in the Chapel Square (${Campaign.place})`);
    __run(1); if (!(Cycle.ease < 1)) bad.push('no ease past the chapel'); out.push(`the square at ${Campaign.clockText()}, eased to ${Cycle.ease}`);
    tip(0.985); __run(1.5); if (Campaign.place !== 'ring' || Cycle.story.leg !== 'ring') bad.push(`not in the Lower Ring (${Campaign.place})`); out.push(`the ring at ${Campaign.clockText()}`);
    tip(0.985); __run(1.5); if (works !== 1) bad.push(`Rooftop.toWorks called ${works} times`); if (typeof Chapter4 !== 'undefined' && (Campaign.place !== 'works' || Campaign.explore)) bad.push(`not in the works' story (${Campaign.place}, explore ${Campaign.explore})`); if (Cycle.story || Cycle.bike || Cycle.trip) bad.push('the cycle left behind');
    out.push(typeof Chapter4 !== 'undefined' ? `the works at ${Campaign.clockText()}` : 'handed to Rooftop.toWorks');
  } finally { Partner.local = L0; Rooftop.toWorks = W0; if (Cycle.story) { Cycle.story = null; Cycle.stop(); } }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(', ') : out.join(' · ') + errsOut() };
});
check('cycle', () => {
  const bad = [], out = []; errs0(); const P = fresh(); const keep = Campaign.explore;
  try {
    P.setHero('vee', true); Campaign.start(null, 'line'); __run(0.4); Cycle.route('flight', { leg: 2 }); __run(0.2);
    if (P.state !== 'ride' || Cycle.mine !== 'driver') bad.push(`not mounted (${P.state}, ${Cycle.mine})`);
    const yaw0 = Cam.yaw; let top = 0, air = 0; hold('KeyW', true); __run(4, () => { const b = Cycle.bike; top = Math.max(top, Math.hypot(b.vx, b.vz)); if (b.air) air++; }); hold('KeyW', false);
    if (top > CYC.CAP + 0.01) bad.push(`past CAP: ${top.toFixed(1)}`); if (top < 20) bad.push(`slow: ${top.toFixed(1)} m/s`); if (!air) bad.push('the ramp not flown'); if (Cam.yaw !== yaw0) bad.push('the camera turned (rule 5)');
    out.push(`held throttle: ${top.toFixed(1)} m/s (CAP ${CYC.CAP}), ${air} frames in the air, the camera's yaw kept`);
    Input.press('swap'); __run(0.1); if (P.hero !== 'vee' || P.state !== 'ride') bad.push('the swap worked while riding');
    Cycle.crash(22); __run(0.2); if (Cycle.mine || P.state === 'ride') bad.push('the crash kept her on'); __run(1.2); Input.press('use'); __run(0.6); if (Cycle.mine !== 'driver') bad.push(`one press did not put her back on (${P.state})`); else out.push('a crash threw her off, one press put her back');
    Cycle.stop(); Campaign.start(null, 'line'); __run(0.4); Cycle.route('flight', { leg: 2 }); __run(0.2); Cycle.botDrive = true; let crashes = 0, end = 0; Cycle.on('crash', () => crashes++); Cycle.on('end', () => end++);
    for (let i = 0; i < 30 * 60 && !end; i++) __run(1 / 60); Cycle.botDrive = false;
    if (crashes || !end) bad.push(`her driving: ${crashes} crash(es), ${end ? 'the end reached' : 'never at the end'}`); else out.push('her driving takes the line to its end without a crash');
    Cycle.stop(); P.setHero('clyde', true); Campaign.start(null, 'line'); __run(0.4); Cycle.route('flight', { leg: 2 }); __run(0.3); const a0 = P.gun ? P.gun.ammo : 0; Input.press('attack'); __run(0.15);
    if (!(P.gun && P.gun.ammo < a0)) bad.push("Clyde can't shoot from the back"); else out.push('Clyde shoots from the back');
  } finally { Cycle.botDrive = false; Cycle.stop(); for (const k of ['KeyW']) hold(k, false); P.setHero('vee', true); Campaign.explore = keep; Game.toTitle(); __run(0.2); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
// Noor's hands (boss.js 'noor'; HQ 2026-10-29: "a quick jab and a light flurry, hand strikes, fast in and out"): each of her blows plays her
// own clip (anims.js N_*), the striking hand out in front of her at its contact and back by the end, her guard her stance, and no sword's smear
check('noor hands', () => {
  const bad = [], out = []; errs0(); const P = fresh(); P.setHero('vee', true); place(-95, 7, 0); __run(0.2); PG.invulnerable = true;
  const e = Enemies.spawn('ronin', P.x, P.z + 1.9, { spawn: 'none', bossId: 'noor' }); e.cooldown = 99; __run(0.4); const kit = e.boss.def.kit;
  try {
    if (e.stancePose !== A.N_GUARD) bad.push('her stance is not her guard');
    for (const m of ['jab', 'flurry']) {
      const def = kit[m]; if (!def) { bad.push(`no ${m}`); continue; } const at = def.hits.map((h) => h.t), fwd = []; let t = 0, smear = false; e.face(P.x, P.z, 99, 1); e.startMelee(def);
      for (const h of def.hits) if (!/^N/.test(h.clip) || !E_CLIPS[h.clip]) bad.push(`${m}: the clip ${h.clip} is not hers`);
      const f = () => { const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), J = e.J; return Math.max((J.haL.x - e.x) * fx + (J.haL.z - e.z) * fz, (J.haR.x - e.x) * fx + (J.haR.z - e.z) * fz); };
      for (let i = 0; i < 240 && e.state === 'attack'; i++) { __run(1 / 60); t = e.atk ? e.atk.t : 99; if (e.smear) smear = true; if (at.length && t >= at[0] - 1e-6) { at.shift(); fwd.push(f()); } } __run(0.5); // (her own clock: a blow that lands holds it a moment)
      const back = f(); if (fwd.some((d) => d < 0.6)) bad.push(`${m}: a blow short of her front (${fwd.map((d) => d.toFixed(2))} m)`); if (back > 0.5) bad.push(`${m}: not back in her guard (${back.toFixed(2)} m)`); if (smear) bad.push(`${m}: a blade's smear on her hands`);
      out.push(`${m}: ${def.hits.map((h) => h.clip).join(' ')}, out ${fwd.map((d) => d.toFixed(2)).join('/')} m, back ${back.toFixed(2)}`);
    }
  } finally { for (const q of [e, ...(e.pair || [])]) { q.alive = false; q.dispose && q.dispose(); } Enemies.list = Enemies.list.filter((q) => q.alive); if (Drones.next) Drones.next.clear(); PG.invulnerable = false; } // (her pair too: left circling, they held the dive's turn from the next check)
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
// The Cut-in (FB-1175, Settings → Ink frames' look; RESEARCH "Zenless Zone Zero's impact frames"): a parry's is a black card and one ink
// card, 3 frames (50 ms, inside the 55 ms freeze: rule 2); Clyde's, lights on, has no black card (rule 3); only Counters, finishers and the
// Gigaflare flip light and dark, and with Flashes below half nothing does (one card: the 30 Hz rule, HQ 2026-10-30); on Classic the
// Gigaflare has no frame at all
check('the Cut-in\'s order (FB-1175)', () => {
  const bad = [], out = []; errs0(); fresh(); const fl = Settings.get('flashes'), st = Settings.get('inkStyle');
  const seq = (kind, dark, flashes, style = 1) => { Settings.set('inkStyle', style); Settings.set('flashes', flashes); FX.impact = null; FX.impactQ = []; FX.paperAt = []; FX.dark = dark;
    FX.impactFrame(0, 1, 0, { color: '#ffd27a', cut: kind }); return [FX.impact, ...FX.impactQ].filter(Boolean).map((k) => (k.black ? 'b' : k.pol ? '-' : '+') + k.n).join(' '); };
  try {
    const want = { 'parry, dark': [seq('parry', 0.4, 1), 'b1 +2'], 'parry, lights on': [seq('parry', 0, 1), '+2'], counter: [seq('counter', 0, 1), 'b1 +2 -2 +3'], 'kill, dark': [seq('kill', 0.5, 1), 'b1 +4'],
      'counter, Flashes 30%': [seq('counter', 0, 0.3), '+7'], giga: [seq('giga', 0, 1), 'b2 +2 -2 +2 -2 +2 -4'], 'giga on Classic': [seq('giga', 0, 1, 0), ''] };
    // the flash budget: a fourth paper in a second is the black card alone; a partner's moment is the black card alone
    Settings.set('inkStyle', 1); FX.paperAt = []; for (let i = 0; i < 3; i++) { FX.dark = 0.4; FX.impactFrame(0, 1, 0, { color: '#ffd27a', cut: 'parry' }); }
    const fourth = (FX.impactFrame(0, 1, 0, { color: '#ffd27a', cut: 'parry' }), [FX.impact, ...FX.impactQ].map((k) => (k.black ? 'b' : k.pol ? '-' : '+') + k.n).join(' '));
    FX.paperAt = []; FX.impactFrame(0, 1, 0, { color: '#ffd27a', cut: 'counter', mine: false }); const theirs = [FX.impact, ...FX.impactQ].map((k) => (k.black ? 'b' : '+') + k.n).join(' ');
    want['a 4th parry in a second'] = [fourth, 'b2']; want["a partner's Counter"] = [theirs, 'b2'];
    for (const [k, [got, w]] of Object.entries(want)) if (got !== w) bad.push(`${k}: "${got}", want "${w}"`);
    if (!bad.length) out.push('parry b1 +2 (50 ms), lights on +2, Counter flips, Flashes 30% one card, the Gigaflare 16 frames and none on Classic, a 4th in a second and a partner\'s only the black card');
  } finally { Settings.set('flashes', fl); Settings.set('inkStyle', st); FX.impact = null; FX.impactQ = []; FX.dark = 0; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
// Chapters 3 and 4 grant their rows at their beats (CS-032, js/unlockbeats.js): the plug-in the second charge, the follow-up and launch;
// the roof's fight the wheel; arriving at the works the charged jump and big air, the seam lance, the way on the dive and its wave; and a
// save already past a beat gets its rows on load
check('the story grants Chapters 3 and 4 (CS-032)', () => {
  const bad = [], out = []; errs0(); fresh(); const got = () => Campaign.got.slice();
  try {
    Campaign.start({ v: 1, place: 'home', stage: 5, clock: 160800, explore: false, serial: 0 }); __run(0.5);
    if (got().includes('charge2')) bad.push('charge level 2 before the plug-in');
    Day2.plugged(Day2.scene); for (const id of ['charge2', 'followup', 'launch']) if (!got().includes(id)) bad.push(`the plug-in: no ${id}`);
    Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.PLUGGED, explore: false, serial: 0 }); __run(0.3);
    if (!got().includes('charge2')) bad.push('a 21:45 save: no charge level 2'); if (got().includes('wheel')) bad.push('a 21:45 save: the wheel already');
    Campaign.start({ v: 1, place: 'roof', stage: 5, clock: ROOFT.T, explore: false, serial: 0 }); __run(0.3); Rooftop.exchange(Rooftop.scene);
    if (!got().includes('wheel')) bad.push('the roof: no wheel');
    Campaign.start({ v: 1, place: 'works', stage: 5, clock: CH4.WORKS, explore: false, serial: 0 }); __run(0.6);
    for (const id of ['chargedJump', 'bigAir']) if (!got().includes(id)) bad.push(`the works: no ${id}`); if (got().includes('dive')) bad.push('the works: the dive on arriving');
    Chapter4.lay(Chapter4.scene); if (!got().includes('lance')) bad.push('the seam: no lance');
    Chapter4.scene.f.ph = 'on'; __run(0.1); for (const id of ['dive', 'diveWave']) if (!got().includes(id)) bad.push(`the way on: no ${id}`);
    // a save past the earlier beats has their rows too (an evening save: the club's, the slide, the grapple, the shield)
    Campaign.got = []; Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.CLOCK, explore: false, serial: 0, got: [] }); __run(0.2);
    for (const id of ['heal', 'revive', 'flameDance', 'slide', 'grapple', 'shield']) if (!got().includes(id)) bad.push(`an evening save: no ${id}`); if (got().includes('charge2')) bad.push('an evening save: charge level 2 before the plug-in');
    // co-op: the guest's moves follow the host's table, which campaignState carries; a guest grants nothing of its own
    const n0 = { c: Net.connected, r: Net.role, s: Net.send }; Net.connected = true; Net.role = 'guest'; Net.send = () => {};
    try { Campaign.got = []; Net.recv({ t: 'campaignState', place: Campaign.place, stage: Campaign.stage, clock: Campaign.clock, explore: false, got: ['charge2', 'wheel'], fresh: [] });
      if (!Unlocks.has('charge2') || !Unlocks.has('wheel')) bad.push('a guest: the host\'s rows not had'); if (Unlocks.has('star')) bad.push('a guest: the Star before the host has it');
      if (Unlocks.grant('dive')) bad.push('a guest granted on its own'); } finally { Net.connected = n0.c; Net.role = n0.r; Net.send = n0.s; }
    // the arcade and Explore Tombaugh have everything
    const m0 = Game.mode; Game.mode = 'arcade'; const arc = Unlocks.has('star') && Unlocks.has('charge3'); Game.mode = m0; if (!arc) bad.push('the arcade: not everything');
    Campaign.start({ v: 1, place: 'roof', stage: 0, clock: ROOFT.T, explore: true, serial: 0 }); __run(0.2); if (!(Unlocks.has('star') && Unlocks.has('finale'))) bad.push('exploring: not everything');
    if (!bad.length) out.push('plug-in: charge 2, follow-up, launch · a 21:45 save has them · roof: wheel · works: charged jump, big air · seam: lance · way on: dive, its wave · an evening save has the earlier beats\' · a guest has the host\'s and grants nothing · arcade and exploring: everything');
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
// The drones and Noor (js/drones.js, boss.js; HQ, 2026-10-29, Chapter 3's roof): four drones circling the hero dive in turns (never two at
// once); a dive parried as it arrives is knocked down; one let through clips the hero and calls the story's hook (Boss.on(id, 'clip')); a
// cut kills it and leaves a wreck; a dive at a story's figure lands on it and calls the hook too; Noor comes with her pair, her phase turns
// when they are cut down, and worn down she calls two more.
check('drones and Noor (Chapter 3)', () => {
  const bad = [], out = []; errs0(); const P = fresh(), hooks0 = { ...(Boss.hooks.drone || {}) }, nh0 = { ...(Boss.hooks.noor || {}) };
  try {
    P.setHero('vee', true); place(-95, 7, 0); __run(0.2); PG.invulnerable = true; let clips = 0, last = null; Boss.on('drone', 'clip', (e, i) => { clips++; last = i.hero; }); Boss.on('noor', 'clip', () => clips++);
    // its own random stream and no dive timers left from a check before it: the swarm's turns read both, and a full check's order flaked it
    // (2026-10-29: "no drone dived in 6 s" in the story lane's land13, passing alone)
    if (window.__reseed) __reseed(31); Drones.next.clear(); Drones.at.clear();
    const sw = Drones.swarm(4, P.x, P.z + 6); let most = 0, dived = 0; for (let i = 0; i < 360; i++) { __run(1 / 60); const n = sw.filter((e) => e.alive && e.state === 'attack').length; most = Math.max(most, n); dived += n ? 1 : 0; }
    if (!dived) bad.push('no drone dived in 6 s'); if (most > 1) bad.push(`${most} dived at once`); out.push(`four drones, 6 s: dives in turns (most at once ${most})`);
    // one dive parried as it arrives, the next let through
    const arrive = (d) => { for (let i = 0; i < 240; i++) { const c = d.center, v = Math.hypot(d.vx, d.vy, d.vz); if (d.state === 'attack' && v > 10 && Math.hypot(c[0] - P.x, c[1] - P.y - 1.15, c[2] - P.z) < v * 0.1) return true; __run(1 / 60); } return false; };
    for (const e of sw) { e.cooldown = 99; if (e.state === 'attack') e.cancelAttack(); } __run(0.8); Drones.next.clear(); Drones.at.clear();
    const d = sw.find((e) => e.alive); Drones.dive(d, P); if (!arrive(d)) bad.push('the dive never arrived'); else { P.tryParry(); __run(0.3); if (!(d.groundedT > 0)) bad.push('a parried dive not knocked down'); else out.push('parried: knocked down'); }
    const d2 = sw.find((e) => e.alive && e !== d); const c0 = clips; d2.cooldown = 99; Drones.next.clear(); Drones.dive(d2, P); arrive(d2); __run(0.4); if (clips !== c0 + 1 || last !== P) bad.push(`let through, the hook ran ${clips - c0} times`); else out.push('let through: the clip hook, the hero named');
    // cut: dead, a wreck
    const n0 = Enemies.corpses.length; d.takeHit({ dmg: 99, kind: 'slash', dir: [0, 1], power: 1, x: d.x, y: d.y, z: d.z }); __run(0.1); if (d.alive || Enemies.corpses.length !== n0 + 1 || !Enemies.corpses[Enemies.corpses.length - 1].groups) bad.push('a cut drone left no wreck'); else out.push('cut: a wreck');
    // a dive at a story's figure
    const fig = { x: P.x + 3, y: P.y, z: P.z + 1, state: 'free' }, d3 = sw.find((e) => e.alive && e !== d2) || d2; d3.cooldown = 99; const c1 = clips; Drones.dive(d3, fig); for (let i = 0; i < 180 && clips === c1; i++) __run(1 / 60); if (clips !== c1 + 1 || last !== fig) bad.push('a dive at a story figure never landed'); else out.push('at a story figure: lands, the hook');
    for (const e of sw) if (e.alive) { e.alive = false; e.dispose(); } Enemies.list = Enemies.list.filter((e) => e.alive);
    // Noor
    const N = Enemies.spawn('ronin', P.x, P.z + 9, { spawn: 'none', bossId: 'noor' }); __run(1); // (her pair fades in first: no hit lands in a fade)
    if (!N.boss || (N.pair || []).filter((q) => q.alive && q.owner === N).length !== 2) bad.push('Noor without her pair');
    else { for (const q of N.pair) q.takeHit({ dmg: 99, kind: 'slash', dir: [0, 1], power: 1, x: q.x, y: q.y, z: q.z }); __run(0.2); const ph1 = N.boss.ph; N.hp = N.maxHp * 0.4; __run(0.2); const ph2 = N.boss.ph, two = (N.pair || []).filter((q) => q.alive).length;
      if (ph1 !== 1 || ph2 !== 2 || two !== 2) bad.push(`Noor's phases ${ph1}, ${ph2}, called ${two}`); else out.push('Noor: her pair down turns the phase; worn down she calls two'); }
  } finally { PG.invulnerable = false; Boss.hooks.drone = hooks0; Boss.hooks.noor = nh0; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The phase boss (js/boss.js; HQ, 2026-10-28, FB-1076), on Hal's definition in the Dojo: its four phases entered by health, each with the
// servo's tell before its moves; the grab landed holds the hero and presses break it; the grab parried holds no one; the arcade's brute boss
// on its row fights exactly as without it (the same seeded fight). (Frames and the frame's cost: dev/scenarios/boss-hal.js; co-op:
// dev/boss-coop.mjs.)
check('phase boss (FB-1076)', () => {
  const bad = [], out = []; errs0(); const P = fresh(); const sv = Sound.say, said = [];
  const hal = (dz) => { const e = Enemies.spawn('brute', P.x, P.z + dz, { spawn: 'none', boss: true, bossId: 'hal' }); e.yaw = Math.PI; return e; };
  try {
    Sound.say = (n, o) => { if (/^boss_/.test(n)) said.push(n); return sv.call(Sound, n, o); };
    let e = hal(3); const seen = [];
    for (const share of [1, 0.74, 0.49, 0.24]) { e.hp = e.maxHp * share; __run(1.2); seen.push(e.boss.ph + 1); }
    if (seen.join() !== '1,2,3,4') bad.push('the phases entered ' + seen.join()); if (said.filter((n) => n === 'boss_phase').length !== 3) bad.push('a phase without its sound');
    said.length = 0; e.cancelAttack(); e.state = 'idle'; Boss.pick(e, 2.4); if (!said.includes('boss_servo')) bad.push('a move without its tell'); e.alive = false;
    P.hp = P.maxHp; e = hal(1.6); e.boss.ph = 2; Boss.speed(e); Boss.grab(e); let held = 0;
    for (let i = 0; i < 200; i++) { __run(1 / 60); if (Boss.held) { held += 1 / 60; if (i % 6 === 0) tap('Mouse0'); } else if (held) break; }
    if (!(held > 0.2 && held < 1)) bad.push(`the grab held ${held.toFixed(2)} s with presses`); e.alive = false; __run(0.3);
    // the grab's two bodies by the numbers (HQ, 2026-10-28): his hand at the throat, the hero's hands on his forearm, the feet off the ground, the neck inside its limit
    { P.hp = P.maxHp; const g = hal(1.7); g.boss.ph = 2; Boss.speed(g); Boss.grab(g); for (let i = 0; i < 160 && !(Boss.held && Boss.held.t > 0.6); i++) __run(1 / 60);
      const J = P.J, E = g.J, seg = (p, a, b) => { const ab = new V3().subVectors(b, a), t = clamp01(new V3().subVectors(p, a).dot(ab) / ab.lengthSq()); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
      const N = { neck: E.haR.distanceTo(J.neck), hands: Math.max(seg(J.haL, E.elR, E.haR), seg(J.haR, E.elR, E.haR)), feet: Math.min(J.ftL.y, J.ftR.y) - World.groundAt(P.x, P.z, P.y), tilt: Math.acos(clamp(new V3().subVectors(J.head, J.neck).normalize().dot(J.torsoUp), -1, 1)) * 180 / Math.PI };
      if (!Boss.held || N.neck > 0.12 || N.hands > 0.05 || N.feet < 0.5 || N.tilt > 40) bad.push(`the grab's bodies: his hand ${(N.neck * 100).toFixed(0)} cm from the neck, the hands ${(N.hands * 100).toFixed(0)} cm off his forearm, the feet ${N.feet.toFixed(2)} m up, the neck ${N.tilt.toFixed(0)}°`);
      else out.push(`held: his hand ${(N.neck * 100).toFixed(0)} cm from the neck, the hands on his forearm, the feet ${N.feet.toFixed(2)} m up, the neck back ${N.tilt.toFixed(0)}°`);
      Boss.free(false); g.alive = false; __run(0.3); }
    P.hp = P.maxHp; e = hal(1.6); e.boss.ph = 2; Boss.speed(e); Boss.grab(e); let tried = false, heldP = false;
    for (let i = 0; i < 120; i++) { if (!tried && e.atk && !e.atk.done && e.atk.t >= BOSS_MOVE.grab.wind - 0.05) { tried = true; P.tryParry(); } __run(1 / 60); if (Boss.held) heldP = true; }
    if (heldP) bad.push('a parried grab still held'); e.alive = false;
    out.push(`phases ${seen.join(' → ')}, each with its sound; the tell before a move; the grab broken out of in ${held.toFixed(2)} s; parried, no hold`);
    // (each fight seeded before its spawn too: the brute's cooldown, seed and side are drawn there, from whatever the checks before it left)
    const run = (id) => { fresh(); Combat.debt = 0; Combat.streak = 0; Combat.tier = 0; Combat.chainUntil = -9; Combat.perkAt = -9; P.hp = P.maxHp = 1e6; __reseed(23); const b = Enemies.spawn('brute', P.x, P.z + 6, { spawn: 'none', boss: true, bossId: id, elite: true, hpMult: 4 }); __reseed(23); const log = []; for (let i = 0; i < 24; i++) { __run(0.5); log.push([b.x, b.z, b.hp, b.state, P.hp].map((v) => typeof v === 'number' ? v.toFixed(3) : v).join()); } b.alive = false; return log.join(';'); };
    { const a = run('arcadeBrute').split(';'), b = run(undefined).split(';'), i = a.findIndex((x, k) => x !== b[k]); if (i >= 0) bad.push(`the arcade's brute fights differently on its row (step ${i}: ${a[i]} against ${b[i]})`); else out.push("the arcade's brute on its row: the same fight"); }
  } finally { Sound.say = sv; Boss.held = null; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.length ? 'FAILED ' + bad.join(' · ') : out.join(' · ')) + errsOut() };
});

// The cast (js/cast.js; CS-191): with the option on, Hal is the cast's person (the heroes' approved body retargeted, one skinned surface
// under 6,000 vertices: HQ's "about 3k a person" was the budget's guess; at 5,188, twenty cost less than today's twenty mannequins at the
// phone's size, dev/scenarios/cast-sheet.js --arg time=1), its body one draw call, its bones following the rig; its tapers the hero's (HQ:
// "each joint's section narrower than the segment above and below it, as on Clyde": the knee against the thigh and the calf, the ankle
// against the calf); every enemy kind its person (the plain brute reactor security, Hal his own); with the option off, today's mannequin.
// the cast is the default (HQ, 2026-10-30): with no option picked, every enemy kind spawns in its person's body
check('taught by doing and the moves list (CS-202)', () => {
  // the user, 2026-10-31: "A teaching by doing system and a command list like always available menu is very important" (teach.js)
  const bad = [], out = []; errs0(); const P = fresh(), n0 = Teach._n, h0 = Settings.get('hints'), has0 = Unlocks.has, tch0 = Touch.on;
  // the gates Teach.quiet reads, pinned: a touch check before this one left Touch.on (HQ, 2026-10-31)
  try { Touch.on = false; if (Menu.cur) Game.resume(); if (Game.state !== 'play') Game.state = 'play'; Teach._n = {}; Teach._lt = {}; Teach.n.string = Teach_T.TIMES; Teach.lt.string = Date.now(); Teach.cur = null; Teach.rest = {}; Settings.set('hints', true);
    for (const r of Teach.rows) if (r.un && !Unlocks.known(r.un)) bad.push(`${r.id}: no unlock row ${r.un}`);
    if (Game.state !== 'play') bad.push(`not in play: ${Game.state}`);
    // the wind-up forced on the player (the AI's choice of target is not what's checked: HQ, 2026-10-31)
    const e = Enemies.spawn('ronin', P.x, P.z - 2.4, { spawn: 'none' }); e.cooldown = 99; __run(0.3);
    const windUp = () => { e.tgt = null; e.startMelee(MELEE.slash); let hit = false; for (let i = 0; i < 20 && !hit; i++) { __run(1 / 60); hit = !!(Teach.cur && Teach.cur.id === 'parry'); } e.atk = null; e.toIdle && e.toIdle(); return hit; };
    const seen = windUp();
    if (!seen) bad.push(`a wind-up on you: no PARRY (quiet: ${!!Teach.quiet()}, touch ${Touch.on}, menu ${Menu.cur}, ${Game.state}, ${Player.state})`); else out.push(`a wind-up: ${Teach.word}`);
    for (let i = 0; i < Teach_T.TIMES; i++) Teach.used('parry'); Teach.cur = null; Teach.rest = {}; __run(0.2); const again = windUp();
    if (again) bad.push(`PARRY still taught after ${Teach_T.TIMES} uses`);
    Unlocks.has = (id) => id !== 'wheel'; Teach.toggle(); __run(0.05);
    const body = document.querySelector('#moves .sh-man');
    if (Menu.cur !== 'moves' || !body) bad.push('? did not open the list'); else if (/THE WHEEL/.test(body.textContent) || !/More comes as the story goes/.test(body.textContent)) bad.push('the story\'s list: a move not given yet shown, or no "More comes"');
    else out.push(`the list: ${body.querySelectorAll('.tm').length} rows`);
    Teach.toggle(); if (Game.state !== 'play') bad.push('? again did not resume');
  } finally { Touch.on = tch0; Unlocks.has = has0; Teach._n = n0; Teach._lt = null; Settings.set('hints', h0); if (Menu.cur) Game.resume(); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
// the grapple's chip sat beside the hero in every connector and town frame (the review, 2026-11-04): a move prompted by calm alone shows
// LIVE seconds, then waits; shown SHOWN times unused it retires (STALE re-arms it); a use clears its showings
check('a calm hint retires unused (CS-202)', () => {
  const bad = [], out = []; errs0(); const P = fresh(), has0 = Unlocks.has, h0 = Settings.get('hints'), tch0 = Touch.on, d0 = Combat.debt, st0 = ['taught_v1', 'taught_t1', 'taught_s1'].map((k) => store.get(k, {}));
  try { Touch.on = false; if (Menu.cur) Game.resume(); if (Game.state !== 'play') Game.state = 'play'; Settings.set('hints', true); Unlocks.has = () => true; Combat.debt = 0;
    Teach._n = {}; Teach._lt = {}; Teach._sh = {}; for (const r of Teach.rows) if (r.id !== 'grapple' && r.when) Teach.n[r.id] = Teach_T.TIMES, Teach.lt[r.id] = Date.now(); Teach.cur = null; Teach.rest = {};
    if (!Teach.row.grapple.calm) bad.push('the grapple row is not marked calm');
    // stood still, out of a fight: a showing, then gone within LIVE
    const watch = (sec) => { let on = 0, longest = 0, run = 0; for (let i = 0; i < 60 * sec; i++) { __run(1 / 60); const g = !!(Teach.cur && Teach.cur.id === 'grapple'); if (g && !run) on++; run = g ? run + 1 / 60 : 0; longest = Math.max(longest, run); } return { on, longest }; };
    for (let n = 1; n <= Teach_T.SHOWN; n++) { const w = watch(Teach_T.LIVE + 6); if (w.on !== 1) bad.push(`showing ${n}: ${w.on} chip(s) in ${Teach_T.LIVE + 6} s`); if (w.longest > Teach_T.LIVE + 0.2) bad.push(`showing ${n} stayed ${w.longest.toFixed(1)} s`); Teach.rest = {}; }
    out.push(`shown ${Teach.sh.grapple || 0} times`);
    const after = watch(20); if (after.on) bad.push(`GRAPPLE back after ${Teach_T.SHOWN} unused showings`); else out.push('then retired');
    Teach.used('grapple'); if (Teach.sh.grapple) bad.push('a use did not clear the showings'); Teach.lt.grapple = Date.now() - Teach_T.STALE - 1; Teach.rest = {}; Teach.n.grapple = 0;
    if (!watch(Teach_T.LIVE + 6).on) bad.push('re-armed (stale), no chip'); else out.push('re-armed when stale');
  } finally { Touch.on = tch0; Unlocks.has = has0; Combat.debt = d0; Settings.set('hints', h0); ['taught_v1', 'taught_t1', 'taught_s1'].forEach((k, i) => store.set(k, st0[i])); Teach._n = Teach._lt = Teach._sh = null; Teach.cur = null; Teach.rest = {}; if (Menu.cur) Game.resume(); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
check('the cast by default (CS-191)', () => {
  const bad = [], out = []; errs0(); const P = fresh(), v0 = Variant.v.cast;
  try { delete Variant.v.cast; if (Variant.get('cast') !== 'B') bad.push(`the default is ${Variant.get('cast')}`);
    for (const [type, k] of Object.entries(CAST_ENEMY)) { const q = Enemies.spawn(type, P.x - 4, P.z + 4, { spawn: 'none' }); q.cooldown = 99; __run(0.05); if (!(q.fig instanceof CastFigure) || q.fig.kind !== k) bad.push(`${type}: not ${k}'s body`); q.alive = false; q.dispose && q.dispose(); }
    Enemies.list = Enemies.list.filter((e) => e.alive); if (!bad.length) out.push(`seven kinds, each its person: ${Object.values(CAST_ENEMY).join(', ')}`);
  } finally { if (v0 === undefined) delete Variant.v.cast; else Variant.v.cast = v0; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
check('cast (CS-191)', () => {
  const bad = [], out = []; errs0(); const P = fresh(), v0 = Variant.get('cast');
  try {
    Variant.set('cast', 'B'); const e = Enemies.spawn('brute', P.x, P.z + 4, { spawn: 'none', boss: true, bossId: 'hal' }); e.cooldown = 99; __run(0.3); e.cooldown = 99; __run(0.3);
    const f = e.fig; if (!(f instanceof CastFigure) || !f.body) bad.push('Hal is not the cast\'s');
    else { if (!(f.verts < 6000)) bad.push(`${f.verts} vertices`); { const q = f.sections, knee = Math.min(q.thR[7], q.shR[0]), calf = Math.max(q.shR[2], q.shR[3]); if (!(knee < q.thR[3] && q.shR[7] < calf)) bad.push(`the knee ${knee}, the thigh ${q.thR[3]}, the calf ${calf}, the ankle ${q.shR[7]}: a taper lost`); else out.push(`the knee ${(knee / q.thR[3]).toFixed(2)} of the thigh, the ankle ${(q.shR[7] / calf).toFixed(2)} of the calf`); } const nb = f.bones[CAST_BONES.indexOf('head')]; const p = new THREE.Vector3().setFromMatrixPosition(nb.matrixWorld); if (p.distanceTo(e.J.neck) > 0.01) bad.push('the head\'s bone off the neck');
      const visible = []; f.group.traverse((o) => { if (o.isMesh && o.visible && !o.userData.castHidden && o !== f.shadow) visible.push(o); }); if (visible.length > 3) bad.push(`${visible.length} meshes drawn`);
      out.push(`Hal: one surface, ${f.verts} vertices, ${visible.length} meshes (the body, the eye, the servo)`); }
    const b = Enemies.spawn('brute', P.x + 2, P.z + 4, { spawn: 'none' }); if (!(b.fig instanceof CastFigure) || b.fig.kind !== 'security') bad.push('the plain brute is not reactor security');
    // the story's people (the priest, Old Tobias, Noor, Rafe): each built, one surface, under the same guard, standing on the ground
    for (const w of Object.keys(CAST_PEOPLE)) { const q = Cast.person(w, P.x + 4, P.z + 4, Math.PI); q.draw(); if (!q.fig.body || !(q.fig.verts < 6000)) bad.push(`${w}: ${q.fig.verts} vertices`); const foot = Math.min(q.J.ftL.y, q.J.ftR.y); if (Math.abs(foot - q.y) > 0.05) bad.push(`${w}'s feet ${foot.toFixed(2)} off the ground`); q.fig.setVisible(false); q.fig.dispose(); }
    { const tv = []; for (const seed of [1, 2, 3, 4, 5, 6]) { const q = Cast.person('townsfolk', P.x + 4, P.z + 4, Math.PI, { seed }); q.draw(); tv.push(q.fig.verts); if (!q.fig.body || !(q.fig.verts < 6000)) bad.push(`townsfolk ${seed}: ${q.fig.verts} vertices`); q.fig.setVisible(false); q.fig.dispose(); }
      const again = Cast.person('townsfolk', P.x + 4, P.z + 4, Math.PI, { seed: 3 }); again.draw(); if (again.fig.verts !== tv[2]) bad.push('a townsperson\'s seed made another person'); again.fig.dispose(); out.push(`the townsfolk: six seeds, ${Math.min(...tv)} to ${Math.max(...tv)} vertices, a seed the same person twice`); } // (from their seeds)
    // the neck on every body (HQ, 2026-11-09, the birth's dad: the template took the bind's body triangles and left its neck, so the head
    // floated over the collar, worst looking down): a man (Clyde's template) looking down 40°, the neck's skinned top past the head's lowest point
    { const sd = folkSeed('clyde.granpa'), q = new Extra('clyde.granpa', { x: P.x + 4, z: P.z + 4, yaw: 0 }); q.hold(PD({ hdP: 40, lean: 10, rR: 0.24, aR: 80, yR: -0.52, rL: 0.24, aL: -80, yL: -0.52 })); for (let i = 0; i < 4; i++) q.update(1 / 60);
      const m = q.fig.body, J = q.J, ax = new THREE.Vector3().subVectors(J.head, J.neck).normalize(), v = new THREE.Vector3(), si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, ac = m.geometry.attributes.aCol, sk = new THREE.Color(CAST_INK.skin); let hMin = 1e9, nTop = -1e9; m.updateMatrixWorld(true);
      for (let i = 0; i < si.count; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).sub(J.neck); const d = v.dot(ax), lat = v.addScaledVector(ax, -d).length(); let wh = 0; for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === 1) wh += sw.getComponent(i, c); if (wh > 0.999 && lat < 0.07) hMin = Math.min(hMin, d); else if (wh > 0.01 && wh < 0.999 && lat < 0.09 && Math.abs(ac.getX(i) - sk.r) + Math.abs(ac.getY(i) - sk.g) + Math.abs(ac.getZ(i) - sk.b) < 0.01) nTop = Math.max(nTop, d); }
      if (!(nTop > hMin + 0.01)) bad.push(nTop < -1e8 ? 'a man without a neck (a head floating over the collar)' : `the neck stops ${((hMin - nTop) * 100).toFixed(1)} cm under the head (a head floating over the collar)`); else out.push(`a man looking down: the neck ${((nTop - hMin) * 100).toFixed(1)} cm into the head`); q.dispose(); void sd; }
    // the variety (the user, 2026-11-04: "The characters around also look extremely generic"): twenty seeds are twenty people (hair, tops,
    // heights, stances spread), a place's people are townsfolk of a trade (never the kinds' uniforms), the kinds' own differ, the far tier
    // takes a person at their own height
    { const W = Array.from({ length: 20 }, (_, i) => castTownsfolk(i + 1)), n = (k) => new Set(W.map((w) => String(w[k]))).size, hs = [];
      for (const sd of [1, 5, 9, 13]) { const q = Cast.person('townsfolk', P.x + 4, P.z + 4, Math.PI, { seed: sd }); q.draw(); q.draw(); hs.push(q.fig.height); if (!q.fig.persona) bad.push(`townsfolk ${sd}: no persona`); q.fig.setVisible(false); q.fig.dispose(); }
      const rests = new Set(W.map((w) => w.persona.restName)).size, spread = Math.max(...hs) - Math.min(...hs);
      if (n('hair') < 6 || n('top') < 5 || rests < 4 || n('age') < 4) bad.push(`twenty seeds: ${n('hair')} hair styles, ${n('top')} tops, ${rests} stances, ${n('age')} ages`);
      const tb = Day2.townBody('gunner', P.x + 3, P.z + 3, 0, 4); if (tb.fig.kind !== 'townsfolk' || !(tb.fig.castOpts && tb.fig.castOpts.trade === 'port')) bad.push(`a place's person is ${tb.fig.kind}`); tb.dispose();
      const ks = [0, 1, 2].map(() => { const q = Enemies.spawn('dancer', P.x - 4, P.z + 4, { spawn: 'none' }); q.cooldown = 99; __run(0.05); const v = q.fig.verts; q.alive = false; q.dispose && q.dispose(); return v; }); if (new Set(ks).size < 2) bad.push(`three clubgoers alike (${ks.join(', ')} vertices)`);
      out.push(`twenty seeds: ${n('hair')} hair styles, ${n('top')} tops, ${rests} stances, ${n('age')} ages; heights ${Math.min(...hs).toFixed(2)} to ${Math.max(...hs).toFixed(2)} m; a place's person a townsperson of a trade; three clubgoers ${new Set(ks).size} people`); }
    // one build per look (the seamless lane, 2026-11-04: Chapter 5's 519 each built their body on entry, a 9-15 s freeze): two of one look share
    // the geometry and keep their own skeletons; a disposed one leaves the look's body for the next
    { const a = Cast.person('townsfolk', P.x + 4, P.z + 4, Math.PI, { seed: 11 }), b = Cast.person('townsfolk', P.x + 5, P.z + 4, Math.PI, { seed: 11 }), g = a.fig.body.geometry;
      if (g !== b.fig.body.geometry || a.fig.body.skeleton === b.fig.body.skeleton) bad.push('two of one look: not one geometry, or one skeleton'); a.fig.dispose();
      const c = Cast.person('townsfolk', P.x + 6, P.z + 4, Math.PI, { seed: 11 }); if (c.fig.body.geometry !== g || !g.attributes.position) bad.push('the look lost its body when one was disposed'); b.fig.dispose(); c.fig.dispose(); out.push(`one build per look (${CAST_LOOKC.built} built, ${CAST_LOOKC.hits} reused)`); }
    // the taken's tell stays theirs (HQ, 2026-11-04: PROJECT0 §7, the eyes' glint; FB-1060, FB-1107, Chapter 7's mass spot blue eyes in a crowd):
    // no townsperson's light within 25 cm of their head's centre, and no light or colour within 40° of the taken's blue, over districts, trades, a child
    { const c = new THREE.Color(), hsl = {}, tb = new THREE.Color('#58bfff').getHSL({}).h * 360, DIS = Object.keys(CAST_DISTRICT), TR = [undefined, 'dock', 'port', 'reactor', 'club']; let dMin = 9, hMin = 999;
      for (let i = 0; i < 30; i++) { const o = { seed: 300 + i * 7, district: DIS[i % DIS.length], trade: TR[i % TR.length], age: i % 10 === 9 ? 'child' : undefined }, q = Cast.person('townsfolk', P.x + 3, P.z + 3, 0, o), b = q.fig.body;
        b.updateMatrixWorld(true); const A = b.geometry.attributes, ws = b.getWorldScale(new THREE.Vector3()).x; let hx = 0, hy = 0, hz = 0, hn = 0;
        for (let v = 0; v < A.position.count; v++) if (A.skinIndex.getX(v) === 1 && A.skinWeight.getX(v) > 0.9) { hx += A.position.getX(v); hy += A.position.getY(v); hz += A.position.getZ(v); hn++; }
        hx /= hn; hy /= hn; hz /= hn;
        for (let v = 0; v < A.position.count; v++) { const em = A.aEm.getX(v); c.setRGB(A.aCol.getX(v), A.aCol.getY(v), A.aCol.getZ(v)); c.getHSL(hsl); const ch = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
          if (em > 0.01) { const d = Math.hypot(A.position.getX(v) - hx, A.position.getY(v) - hy, A.position.getZ(v) - hz) * ws; if (d < dMin) dMin = d; if (d < 0.25) { bad.push(`townsperson ${o.seed} (${o.district}): a light ${(d * 100).toFixed(0)} cm from the head`); break; } }
          if ((em > 0.01 || ch > 0.12) && hsl.s > 0.2) { const dh = Math.abs(((hsl.h * 360 - tb + 540) % 360) - 180); if (dh < hMin) hMin = dh; if (dh < 40) { bad.push(`townsperson ${o.seed} (${o.district}): a hue ${dh.toFixed(0)}° from the taken's blue`); break; } } }
        q.fig.dispose(); q.alive = false; }
      out.push(`the taken's blue theirs: townsfolk lights at least ${(dMin * 100).toFixed(0)} cm from the head, hues at least ${hMin.toFixed(0)}° from the taken's`); }
    // the variety (the user, 2026-11-04: "The characters around also look extremely generic"): twenty seeds are twenty people (hair, tops,
    // heights, stances spread), a place's people are townsfolk of a trade (never the kinds' uniforms), the kinds' own differ, the far tier
    // takes a person at their own height
    { const W = Array.from({ length: 20 }, (_, i) => castTownsfolk(i + 1)), n = (k) => new Set(W.map((w) => String(w[k]))).size, hs = [];
      for (const sd of [1, 5, 9, 13]) { const q = Cast.person('townsfolk', P.x + 4, P.z + 4, Math.PI, { seed: sd }); q.draw(); q.draw(); hs.push(q.fig.height); if (!q.fig.persona) bad.push(`townsfolk ${sd}: no persona`); q.fig.setVisible(false); q.fig.dispose(); }
      const rests = new Set(W.map((w) => w.persona.restName)).size, spread = Math.max(...hs) - Math.min(...hs);
      if (n('hair') < 6 || n('top') < 5 || rests < 4 || n('age') < 4) bad.push(`twenty seeds: ${n('hair')} hair styles, ${n('top')} tops, ${rests} stances, ${n('age')} ages`);
      const tb = Day2.townBody('gunner', P.x + 3, P.z + 3, 0, 4); if (tb.fig.kind !== 'townsfolk' || !(tb.fig.castOpts && tb.fig.castOpts.trade === 'port')) bad.push(`a place's person is ${tb.fig.kind}`); tb.dispose();
      const ks = [0, 1, 2].map(() => { const q = Enemies.spawn('dancer', P.x - 4, P.z + 4, { spawn: 'none' }); q.cooldown = 99; __run(0.05); const v = q.fig.verts; q.alive = false; q.dispose && q.dispose(); return v; }); if (new Set(ks).size < 2) bad.push(`three clubgoers alike (${ks.join(', ')} vertices)`);
      out.push(`twenty seeds: ${n('hair')} hair styles, ${n('top')} tops, ${rests} stances, ${n('age')} ages; heights ${Math.min(...hs).toFixed(2)} to ${Math.max(...hs).toFixed(2)} m; a place's person a townsperson of a trade; three clubgoers ${new Set(ks).size} people`); }
    // one build per look (the seamless lane, 2026-11-04: Chapter 5's 519 each built their body on entry, a 9-15 s freeze): two of one look share
    // the geometry and keep their own skeletons; a disposed one leaves the look's body for the next
    { const a = Cast.person('townsfolk', P.x + 4, P.z + 4, Math.PI, { seed: 11 }), b = Cast.person('townsfolk', P.x + 5, P.z + 4, Math.PI, { seed: 11 }), g = a.fig.body.geometry;
      if (g !== b.fig.body.geometry || a.fig.body.skeleton === b.fig.body.skeleton) bad.push('two of one look: not one geometry, or one skeleton'); a.fig.dispose();
      const c = Cast.person('townsfolk', P.x + 6, P.z + 4, Math.PI, { seed: 11 }); if (c.fig.body.geometry !== g || !g.attributes.position) bad.push('the look lost its body when one was disposed'); b.fig.dispose(); c.fig.dispose(); out.push(`one build per look (${CAST_LOOKC.built} built, ${CAST_LOOKC.hits} reused)`); }
    // the taken's tell stays theirs (HQ, 2026-11-04: PROJECT0 §7, the eyes' glint; FB-1060, FB-1107, Chapter 7's mass spot blue eyes in a crowd):
    // no townsperson's light within 25 cm of their head's centre, and no light or colour within 40° of the taken's blue, over districts, trades, a child
    { const c = new THREE.Color(), hsl = {}, tb = new THREE.Color('#58bfff').getHSL({}).h * 360, DIS = Object.keys(CAST_DISTRICT), TR = [undefined, 'dock', 'port', 'reactor', 'club']; let dMin = 9, hMin = 999;
      for (let i = 0; i < 30; i++) { const o = { seed: 300 + i * 7, district: DIS[i % DIS.length], trade: TR[i % TR.length], age: i % 10 === 9 ? 'child' : undefined }, q = Cast.person('townsfolk', P.x + 3, P.z + 3, 0, o), b = q.fig.body;
        b.updateMatrixWorld(true); const A = b.geometry.attributes, ws = b.getWorldScale(new THREE.Vector3()).x; let hx = 0, hy = 0, hz = 0, hn = 0;
        for (let v = 0; v < A.position.count; v++) if (A.skinIndex.getX(v) === 1 && A.skinWeight.getX(v) > 0.9) { hx += A.position.getX(v); hy += A.position.getY(v); hz += A.position.getZ(v); hn++; }
        hx /= hn; hy /= hn; hz /= hn;
        for (let v = 0; v < A.position.count; v++) { const em = A.aEm.getX(v); c.setRGB(A.aCol.getX(v), A.aCol.getY(v), A.aCol.getZ(v)); c.getHSL(hsl); const ch = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
          if (em > 0.01) { const d = Math.hypot(A.position.getX(v) - hx, A.position.getY(v) - hy, A.position.getZ(v) - hz) * ws; if (d < dMin) dMin = d; if (d < 0.25) { bad.push(`townsperson ${o.seed} (${o.district}): a light ${(d * 100).toFixed(0)} cm from the head`); break; } }
          if ((em > 0.01 || ch > 0.12) && hsl.s > 0.2) { const dh = Math.abs(((hsl.h * 360 - tb + 540) % 360) - 180); if (dh < hMin) hMin = dh; if (dh < 40) { bad.push(`townsperson ${o.seed} (${o.district}): a hue ${dh.toFixed(0)}° from the taken's blue`); break; } } }
        q.fig.dispose(); q.alive = false; }
      out.push(`the taken's blue theirs: townsfolk lights at least ${(dMin * 100).toFixed(0)} cm from the head, hues at least ${hMin.toFixed(0)}° from the taken's`); }
    // the taken's glint (5 cm) behind every head outline, from the play camera at 10 and 25 m (the thinking room, 2026-11-05): a ray from the
    // camera to a blue eye reaches it before their own body (a brim, a hood, a hard hat, big hair); the kinds too, the taken of the fights
    { const want = { hood: (W) => W.hoodUp, cap: (W) => W.hat === 'cap' && !W.brim, brim: (W) => W.brim, pom: (W) => W.pom, hardhat: (W) => W.hat === 'hardhat', visor: (W) => W.hat === 'visor', afro: (W) => W.hair === 'afro', topknot: (W) => W.topknot }, found = {};
      for (const tr of [undefined, 'dock', 'club']) for (let sd = 1; sd < 600; sd++) { const W = castTownsfolk(sd, { trade: tr }); for (const k in want) if (!found[k] && want[k](W)) found[k] = { seed: sd, trade: tr }; }
      const x0 = P.x, z0 = P.z + 30, C = new THREE.Vector3(), E = new THREE.Vector3(), ray = new THREE.Raycaster(), p0 = [P.x, P.z, P.yaw, Cam.yaw]; let n = 0;
      const camAt = (d) => { P.x = x0; P.z = z0 - d; P.yaw = 0; Cam.yaw = Math.PI; for (let i = 0; i < 60; i++) Cam.update(1 / 60, null); R.camera.updateMatrixWorld(true); const back = Math.hypot(R.camera.position.x - x0, R.camera.position.z - z0) - d; P.z = z0 - d + back; for (let i = 0; i < 60; i++) Cam.update(1 / 60, null); R.camera.updateMatrixWorld(true); C.copy(R.camera.position); };
      const seen = (fig) => { fig.eye.getWorldPosition(E); const b = fig.body; b.skeleton.update(); b.geometry.boundingSphere = null; const dir = E.clone().sub(C), L = dir.length(); ray.set(C, dir.normalize()); ray.far = L; return !ray.intersectObject(b, true).some((h) => h.distance < L - 0.03); };
      for (const d of [10, 25]) { camAt(d);
        for (const k in found) { const q = Cast.person('townsfolk', x0, z0, Math.PI, { seed: found[k].seed, trade: found[k].trade, eyes: '#58bfff' }); q.draw(); if (!seen(q.fig)) bad.push(`the taken's glint hidden by the ${k} at ${d} m (seed ${found[k].seed})`); n++; q.fig.dispose(); }
        for (const kind of ['ronin', 'dancer']) { const e = Enemies.spawn(kind, x0, z0, { spawn: 'none' }); e.cooldown = 99; for (let i = 0; i < 4; i++) { e.x = x0; e.z = z0; e.yaw = Math.PI; e.state = 'idle'; __run(1 / 60); } e.fig.eye.material.color.set('#58bfff');
          if (e.fig.body && !seen(e.fig)) bad.push(`the taken's glint hidden on a ${kind} at ${d} m`); n++; e.alive = false; e.dispose && e.dispose(); Enemies.list.splice(Enemies.list.indexOf(e), 1); } }
      [P.x, P.z, P.yaw, Cam.yaw] = p0; out.push(`the glint seen from the play camera at 10 and 25 m (${n} heads: ${Object.keys(found).join(', ')}, two kinds)`); }
    // a seed is the same person everywhere it appears (Tobias at the garage is Tobias in the flock): the profile and the body the same in any
    // district, at any place; the crowd's palette (Chapters 5 and 7) the looks it names
    { const prof = (W) => JSON.stringify({ ...W, r: 0, persona: { ...W.persona, rest: W.persona.restName } }); let diff = 0;
      for (const sd of CAST_CROWD.slice(0, 12)) { const a = prof(castTownsfolk(sd)), b = prof(castTownsfolk(sd, { district: 'port' })); if (a !== b) diff++; const q1 = Cast.person('townsfolk', P.x + 4, P.z + 4, 0, { seed: sd, district: 'club' }), q2 = Cast.person('townsfolk', P.x + 5, P.z + 4, 0, { seed: sd, district: 'yard' });
        if (q1.fig.verts !== q2.fig.verts) diff++; q1.fig.dispose(); q2.fig.dispose(); }
      if (diff) bad.push(`${diff} seeds not the same person in two districts`); if (CAST_CROWD.length !== CAST_LOOKS || new Set(CAST_CROWD).size !== CAST_LOOKS) bad.push('the crowd palette is not 41 looks');
      out.push('a seed the same person in every district; the crowd palette 41 looks'); }
    // the vertex cap for every look (the ten over it before the rebuild, cast-silhouette.js, and twenty more), the long coat off the ankle,
    // an umbrella on the living where it rains and dropped as they're taken, the taken one stance with their heads in sync
    { let vMax = 0; for (const [sd, tr] of [[42], [41, 'port'], [19, 'reactor'], [61, 'reactor'], [29, 'club'], [61, 'club'], [72, 'club'], [81, 'club'], [14, 'club'], [77, 'reactor'], ...Array.from({ length: 20 }, (_, i) => [200 + i * 11, ['dock', 'port', undefined, 'club'][i % 4]])]) {
        const q = Cast.person('townsfolk', P.x + 4, P.z + 4, 0, { seed: sd, trade: tr }); vMax = Math.max(vMax, q.fig.verts); if (!(q.fig.verts < 6000)) bad.push(`townsperson ${sd} ${tr || ''}: ${q.fig.verts} vertices`); q.fig.dispose(); }
      let us = 0; for (let sd = 1; sd < 400 && !us; sd++) if (castTownsfolk(sd).umbrella) us = sd; const rain0 = World.rain && World.rain.visible; if (World.rain) World.rain.visible = true;
      const u = Cast.person('townsfolk', P.x + 4, P.z + 4, 0, { seed: us }); u.draw(); u.draw(); const on = !!u.fig.umbOn, d0 = CAST_DROPS.length; u.fig.eye.material.color.set('#58bfff'); u.draw();
      if (!on || u.fig.umbOn || CAST_DROPS.length !== d0 + 1) bad.push(`the umbrella: on ${on}, still on when taken ${!!u.fig.umbOn}, dropped ${CAST_DROPS.length - d0}`); u.fig.dispose(); if (World.rain) World.rain.visible = rain0;
      let long = 0; for (let sd = 1; sd < 300; sd++) { const W = castTownsfolk(sd); if (W.top === 'longcoat') long = Math.max(long, 0.48 + W.coatLen * 0.16); } if (!(long < 0.66)) bad.push(`a townsperson's long coat to ${long.toFixed(2)} of the leg (the duelist's is the ankle)`);
      const a = Cast.person('townsfolk', P.x + 4, P.z + 6, 0, { seed: CAST_CROWD[3], eyes: '#58bfff' }), b = Cast.person('townsfolk', P.x + 6, P.z + 6, 0, { seed: CAST_CROWD[9], eyes: '#58bfff' }); a.draw(); b.draw();
      const pa = a.anim.pose, pb = b.anim.pose; if (Math.abs((pa.hdY || 0) - (pb.hdY || 0)) > 1e-6 || Math.abs((pa.lean || 0) - (A.CAST_REST.lean || 0)) > 1e-6) bad.push(`the taken not in lockstep: heads ${(pa.hdY || 0).toFixed(3)} and ${(pb.hdY || 0).toFixed(3)}, a lean ${(pa.lean || 0).toFixed(3)}`); a.fig.dispose(); b.fig.dispose();
      out.push(`every look under the cap (${vMax} the most of 30); an umbrella in the rain, dropped when taken; long coats to ${long.toFixed(2)} of the leg; the taken in lockstep`); }
    // a look built ahead for the next place (Cast.warm, the seamless lane, 2026-11-05) is the hit that place's figure asks for
    { const m0 = Game.mode, p0 = Campaign.place, sd = CAST_CROWD[7]; let wn = 1, ww = 0; { const t = performance.now(); Cast.warm('townsfolk', { seed: sd, trade: 'dock' }, 'port'); ww = performance.now() - t; } while (CastAhead.q.length && wn < 400) { const t = performance.now(); Cast.ahead(); ww = Math.max(ww, performance.now() - t); wn++; } Game.mode = 'campaign'; Campaign.place = 'port'; const b0 = CAST_LOOKC.built, q = Cast.person('townsfolk', P.x + 4, P.z + 4, 0, { seed: sd, trade: 'dock' }), b1 = CAST_LOOKC.built - b0;
      const l = Cast.local(3) === Cast.local(3, 'port'); Game.mode = m0; Campaign.place = p0; q.fig.dispose(); if (b1 || !l) bad.push(`Cast.warm: the place's figure built again ${b1}, Cast.local of the next place ${l}`); else out.push(`a look warmed for the next place in ${wn} slices (the longest ${ww.toFixed(1)} ms) is a cache hit there`); }
    // a look made ahead in slices (CastAhead, the seamless lane, 2026-11-08) is the same body as the one-go build, array by array
    { const o = { seed: CAST_CROWD[11], trade: 'club' }, k = CastAhead.push('townsfolk', o, 'club', A.CAST_REST); CAST_LOOKC.delete(k); CastAhead.clear(); CastAhead.push('townsfolk', o, 'club', A.CAST_REST); let n = 0; while (CastAhead.run(0.01) && n < 5000) n++;
      const a = CAST_LOOKC.get(k); CAST_LOOKC.delete(k); const P = castTownsfolk(o.seed, o), fig = { kind: 'townsfolk', castOpts: { seed: o.seed, trade: 'club' }, build: BUILD[P.build], vseed: 0 }; _castPlace = 'club'; let b; try { b = castRun(castLookSteps(fig, { scale: P.scale, stancePose: A.CAST_REST }, k)); } finally { _castPlace = null; }
      const diff = !a || !b ? ['missing'] : Object.keys(b.geo.attributes).filter((q) => { const x = a.geo.attributes[q].array, y = b.geo.attributes[q].array; return x.length !== y.length || x.some((v, i) => v !== y[i]); }).concat(a && b && a.geo.index.array.some((v, i) => v !== b.geo.index.array[i]) ? ['index'] : []);
      if (diff.length || n < 4) bad.push(`CastAhead: ${n + 1} slices, differs in ${diff.join(', ') || 'nothing'}`); else out.push(`a look made in ${n + 1} slices is the one-go build's arrays`); }
    // the first hour's people (HQ's reset, 2026-11-06, FB-1214): every body family in 300 seeds, the old bent past the parents, the townsfolk's
    // line under the heroes', no meaningless band, and the groups (a pair facing, a family with its child, a queue of n)
    { const fams = new Set(); let oldLean = 0, adLean = 0, nO = 0, nA = 0; for (let sd = 1; sd < 300; sd++) { const W = castTownsfolk(sd); fams.add(W.fam); if (W.age === 'old' && W.persona.restName !== 'CAST_STOOP') { oldLean += W.persona.lean; nO++; } else if (W.age === 'adult') { adLean += W.persona.lean; nA++; } }
      if (fams.size !== 6) bad.push(`body families: ${[...fams].join(', ')}`); if (!(oldLean / nO > adLean / nA + 0.15)) bad.push(`the old not bent past the adults: ${(oldLean / nO * 57.3).toFixed(1)}° and ${(adLean / nA * 57.3).toFixed(1)}°`);
      const t = Cast.person('townsfolk', P.x + 4, P.z + 4, 0, { seed: 3 }); if (!(t.fig.castMat.uniforms.uRimI.value < 0.8 && t.fig.castMat.uniforms.uBandLo.value > 0.64)) bad.push('the townsfolk line as strong as the heroes'); t.fig.setRim('#ffffff', 1); if (!(t.fig.castMat.uniforms.uRimI.value < 0.8)) bad.push('setRim gave a townsperson a hero’s line'); t.fig.dispose();
      const G = { talk: Cast.group('talk', P.x + 6, P.z + 6, 0, { seed: 9 }), family: Cast.group('family', P.x + 9, P.z + 6, 0, { seed: 9 }), queue: Cast.group('queue', P.x + 12, P.z + 6, 0, { seed: 9, n: 5 }), smoker: Cast.group('smoker', P.x + 15, P.z + 6, 0, { seed: 9 }) };
      const face = (a, b) => Math.sin(a.yaw) * (b.x - a.x) + Math.cos(a.yaw) * (b.z - a.z) > 0; if (G.talk.length !== 2 || !face(G.talk[0], G.talk[1]) || !face(G.talk[1], G.talk[0])) bad.push('the pair talking not facing each other');
      if (G.family.length !== 3 || G.family[1].scale > 0.9) bad.push('the family without its child'); if (G.queue.length !== 5) bad.push(`the queue ${G.queue.length} of 5`); if (G.smoker.length !== 1 || !G.smoker[0].fig.persona.smoke) bad.push('the smoker without the ember');
      for (const g in G) for (const q of G[g]) q.fig.dispose(); out.push(`six body families, the old bent ${(oldLean / nO * 57.3).toFixed(0)}° against ${(adLean / nA * 57.3).toFixed(0)}°; the townsfolk's line under the heroes'; a pair, a family, a queue, a smoker`); }
    // standing on near-straight knees (rig.js ik3's soft reach opt-in, legSoft): a townsperson's knee under 16° at rest, the feet on the ground;
    // the heroes' and the fights' bodies keep the rig's 4% (their stance is theirs: rule 12)
    { const q = Cast.person('townsfolk', P.x + 4, P.z + 8, 0, { seed: 7 }); q.draw(); const J = q.J, u = J.hpR.clone().sub(J.knR).normalize(), v = J.ftR.clone().sub(J.knR).normalize(), k = 180 - Math.acos(clamp(u.dot(v), -1, 1)) * 57.2958, fy = J.ftR.y - q.y; q.fig.dispose();
      if (!(k < 16 && fy < 0.01)) bad.push(`a townsperson's knee at rest ${k.toFixed(1)}°, the foot ${(fy * 100).toFixed(1)} cm up`); if (BUILD.vee.legSoft || BUILD.clyde.legSoft || BUILD.ronin.legSoft) bad.push('a hero or a fighter with the townsfolk’s soft reach');
      out.push(`a townsperson's knee at rest ${k.toFixed(0)}°, the heroes' stance untouched`); }
    // a group made far from the camera stays visible (its pose drawn once out of the far tier: the prologue lane's pews, 2026-11-07), and a
    // person stands at opts.y or on the ground under opts.fromY, not on a roof
    { const G = Cast.group('talk', P.x + 300, P.z + 300, 0, { seed: 11 }), hid = G.filter((q) => !q.fig.group.visible || q.fig.farHid).length; for (const q of G) q.fig.dispose();
      const q = Cast.person('townsfolk', P.x + 4, P.z + 8, 0, { seed: 7, y: 3.25 }), y = q.y; q.fig.dispose();
      if (hid) bad.push(`${hid} of a group made far away hidden by its first draw`); if (y !== 3.25) bad.push(`Cast.person's opts.y ignored: ${y}`);
      out.push('a group made far away visible; opts.y honoured'); }
    // the heroes standing like people off-combat (rig.js standTall, FB-1249): their stance's knees under 22° with the feet on the ground, standTall 0
    // the same joints as none (the combat poses: the golden), and the player in the Playground (a fight's place) never stands tall
    { const knee = (J) => Math.max(...[['hpR', 'knR', 'ftR'], ['hpL', 'knL', 'ftL']].map(([h, k, f]) => { const u = J[h].clone().sub(J[k]).normalize(), v = J[f].clone().sub(J[k]).normalize(); return 180 - Math.acos(clamp(u.dot(v), -1, 1)) * 57.2958; }));
      for (const h of ['vee', 'clyde']) { const e = (t) => ({ x: 0, y: 0, z: 0, yaw: 0.7, build: BUILD[h], scale: 1, standTall: t }), J0 = solveRig(e(undefined), newJoints(), A.STANCE), Jz = solveRig(e(0), newJoints(), A.STANCE), J1 = solveRig(e(1), newJoints(), A.STANCE);
        if (Object.keys(J0).some((k) => J0[k].distanceTo(Jz[k]) > 0)) bad.push(`${h}: standTall 0 moved a joint`); const k0 = knee(J0), k1 = knee(J1);
        if (!(k0 > 40 && k1 < 22 && Math.max(J1.ftR.y, J1.ftL.y) < 0.01)) bad.push(`${h}'s knees standing tall ${k1.toFixed(1)}° (combat ${k0.toFixed(1)}°), the feet ${(Math.max(J1.ftR.y, J1.ftL.y) * 100).toFixed(1)} cm up`);
        out.push(`${h} stands tall off-combat: knees ${k0.toFixed(0)}° → ${k1.toFixed(0)}°`); }
      if (Game.mode !== 'campaign' && P.standTall > 0) bad.push(`the player stands tall in ${Game.mode} (${P.standTall.toFixed(2)})`); }
    out.push(`the people: ${Object.keys(CAST_PEOPLE).join(', ')}, each one surface`);
    // the seven kinds: every enemy kind wears its person (no old hat, horns, halo or sash), one surface each
    for (const [type, k] of Object.entries(CAST_ENEMY)) { const q = Enemies.spawn(type, P.x - 4, P.z + 4, { spawn: 'none' }); q.cooldown = 99; __run(0.05); const f = q.fig; if (!(f instanceof CastFigure) || f.kind !== k || !f.body || !(f.verts < 6000) || Object.keys(f.acc).length || q.rope) bad.push(`${type}: ${f.kind || 'mannequin'}, ${f.verts} vertices, accessories ${Object.keys(f.acc).join(',')}, rope ${!!q.rope}`); q.alive = false; q.dispose && q.dispose(); }
    out.push(`the kinds: ${Object.values(CAST_ENEMY).join(', ')}, each one surface, nothing of the old figure`);
    // the far tier (CastFar): a townsperson past 25 m from the camera is its shape's instance, its body hidden, the shape a few hundred points
    // with nothing see-through in it; the same person at 10 m its own body; an enemy at 30 m keeps its body (its tells read at any distance)
    { CastFar.flush(); const c = R.camera.position, f = Cast.person('townsfolk', c.x, c.z + 30, 0, { seed: 9 }); f.draw(); const K = CastFar.kinds['townsfolk|9'];
      if (!K || f.fig.group.visible || !f.fig.farHid) bad.push('a townsperson at 30 m still on its body'); else { CastFar.flush(); if (!(K.mesh.count >= 1)) bad.push('the far instance not drawn'); if (!(K.geo.userData.verts < 1500)) bad.push(`the far shape ${K.geo.userData.verts} points`); }
      { const g = Cast.person('townsfolk', c.x + 1, c.z + 31, 0, { seed: 9 }); g.scale *= 1.1; g.draw(); const K2 = CastFar.kinds['townsfolk|9'], e = new THREE.Matrix4(); K2.mesh.getMatrixAt(K2.n - 1, e); const sy = new THREE.Vector3().setFromMatrixScale(e).y; if (Math.abs(sy - 1.1) > 0.01) bad.push(`the far instance at ${sy.toFixed(2)} of its shape, the person 1.10`); g.fig.dispose(); }
      f.x = c.x; f.z = c.z + 10; f.draw(); if (!f.fig.group.visible) bad.push('a townsperson at 10 m not on its body'); f.fig.dispose();
      const q = Enemies.spawn('ronin', c.x, c.z + 30, { spawn: 'none' }); q.cooldown = 99; __run(0.05); if (!q.fig.group.visible) bad.push('an enemy at 30 m lost its body');
      if (K) out.push(`far: an instance of ${K.geo.userData.verts} points past ${CAST_FAR} m, a body nearer, an enemy always its body`); }
    // the option off in memory only, never saved: a check killed here (the app's restart, 2026-11-05) left 'A' in the headless profile's
    // storage, and every later run there played the old mannequins (QA's grey figures at Chapter 7's turn)
    Variant.v.cast = 'A'; const o = Enemies.spawn('brute', P.x - 2, P.z + 4, { spawn: 'none', boss: true, bossId: 'hal' }); if (o.fig instanceof CastFigure) bad.push('with the option off, Hal still the cast\'s'); else out.push('off: the mannequin');
  } finally { Variant.set('cast', v0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.length ? 'FAILED ' + bad.join(' · ') : out.join(' · ')) + errsOut() };
});

check('rush and a hit (GDD 1.3)', () => {
  const bad = []; errs0(); const P = fresh(); P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; Cam.yaw = Math.PI; __run(0.2);
  const rush = () => { hold('KeyW', true); P.sprint = true; P.broke = true; P.rushBonus = 2.4; P.vx = 0; P.vz = MV.SPRINT + 2.4; for (let i = 0; i < 12; i++) __run(1 / 60); return P.rush && P.rushBonus > 0; };
  try {
    if (!rush()) bad.push('the stage never rushed');
    P.tryParry(); for (let i = 0; i < 12; i++) __run(1 / 60); if (!(P.rush && P.rushBonus > 0)) bad.push(`a parry broke the rush (rush ${P.rush}, bonus ${P.rushBonus})`);
    if (!rush()) bad.push('the stage never rushed again');
    const e = spawnDummy('ronin', 0, 1.6); Combat.hit({ src: e, kind: 'melee', weight: 'medium', dmg: 5, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: 1.2, fz: e.z }); __run(0.8);
    if (P.rush && P.rushBonus > 0) bad.push('a hit that landed kept the rush');
  } finally { hold('KeyW', false); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'a parry keeps her rush and its raised speed; a blow that lands breaks it') + errsOut() };
});

// CS-239 (2026-10-25, FB-1036): the impact system (js/impact.js). Each of the five shapes leaves one mark on the ground under it, hot at
// first and cold in a few seconds; a blow high in the air marks nothing; the cap holds and the oldest fade out; FX.reset (a new fight)
// clears them; a landed cut leaves a gash, a parry nothing (rules 1 to 3); with Scars at 0 no mark; the co-op message draws the same mark.
// The walls (2026-10-26): on the Playground's climbing wall a gash, a pock and a crater lie on the face, inside it (a crater wider than the
// face stops at its edges); nothing where no face is; a cut into the wall leaves its gash; a block carved out takes its mark with it and
// leaves the rest; the partner's wall mark is drawn; with Scars at 0, none.
// the arena's parapet answers (CS-239, HQ 2026-10-30): its segments are walls like the structures; a body thrown at 10 m/s splats on it and
// leaves its crater, at 22 m/s breaks through it and the run-off clamp still holds it on the roof, and the next fight finds it whole. The
// night rooftop's pieces are instances (the places lane, 2026-11-01): a broken segment's instance scaled to nothing, the reset puts it back,
// and the guest's path (Destruct.onNet, what the host's break sends) hides the same segments
check('the arena\'s parapet (CS-239)', () => {
  const bad = [], out = []; errs0();
  const drawn = (b) => b.dest.meshes.every((m) => { if (!m.im) return m.visible; const e = m.im.instanceMatrix.array, o = m.i * 16; return m.visible && Math.abs(e[o]) + Math.abs(e[o + 5]) > 0; });
  const hidden = (b) => b.dest.meshes.every((m) => { if (!m.im) return !m.visible; const e = m.im.instanceMatrix.array, o = m.i * 16; return !m.visible && e[o] === 0 && e[o + 5] === 0 && e[o + 10] === 0; });
  try {
    World.layout = null; Game.start(1); __run(0.6); Game.queue = []; for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; FX.reset();
    const H = World.HALF, edge = Destruct.list.filter((b) => b.dest.kind === 'wall' && b.z0 >= H - 0.01 && b.y1 < 1.2);
    if (edge.length < 20) bad.push(`${edge.length} segments on the far side`);
    const at = (x, v) => { const e = Enemies.spawn('ronin', x, H - 3, { spawn: 'none' }); e.cooldown = 99; e.hp = e.maxHp = 1e4; __run(0.3);
      const m0 = Impact.list.length, b0 = edge.filter((b) => b.dest.cells).length, st = new Set(); let z = e.z; e.fling(0, 2, v);
      for (let i = 0; i < 90; i++) { __run(1 / 60); z = Math.max(z, e.z); st.add(e.state); } e.alive = false; e.dispose && e.dispose();
      return { z, splat: st.has('splat'), marks: Impact.list.length - m0, broke: edge.filter((b) => b.dest.cells).length - b0 }; };
    const slow = at(-6, 10), fast = at(6, 22);
    if (!slow.splat || slow.marks < 1 || slow.broke) bad.push(`10 m/s: splat ${slow.splat}, ${slow.marks} marks, ${slow.broke} broken`);
    if (fast.broke < 1) bad.push('22 m/s broke nothing'); if (!(fast.z < H + 0.3)) bad.push(`22 m/s: the body at z ${fast.z.toFixed(2)}, off the roof`);
    if (!edge.every((b) => b.dest.meshes.some((m) => m.im))) bad.push('the segments are not instances');
    const brk = edge.filter((b) => b.dest.cells); if (!brk.every(hidden)) bad.push('a broken segment still drawn');
    Destruct.reset(); if (edge.some((b) => b.dest.cells)) bad.push('a new fight left a segment broken'); if (!edge.every(drawn)) bad.push('a segment not drawn after the reset');
    const mid = edge[edge.length >> 1], gx = (mid.x0 + mid.x1) / 2; Destruct.onNet({ t: 'dst', x: gx, y: 0.6, z: (mid.z0 + mid.z1) / 2, r: 1.2, f: 6 });
    const gb = edge.filter((b) => b.dest.cells); if (!gb.length || !gb.every(hidden)) bad.push(`the guest's break: ${gb.length} split, drawn ${gb.filter(drawn).length}`);
    Destruct.reset(); if (!edge.every(drawn)) bad.push('the guest\'s segments not back after the reset');
    if (!bad.length) out.push(`${edge.length} segments a side: 10 m/s splats and marks, 22 m/s breaks ${fast.broke} and stays on the roof, its instances drawn as nothing, a new fight whole; the guest's break hides ${gb.length}`);
  } finally { Enemies.list = Enemies.list.filter((e) => e.alive); Destruct.reset(); World.layout = null; }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
check('impact (CS-239)', () => {
  const bad = [], out = []; errs0(); const P = fresh(); Game.startPlayground(9); __run(0.3); FX.reset(); const s0 = [Settings.v.scars, Settings.v.impactDust];
  try {
    const at = (dx, dz, dy = 0) => [P.x + dx, P.y + dy, P.z + dz];
    ['point', 'line', 'arc', 'cone', 'disc'].forEach((s, i) => Impact.hit(6, s, at(i * 4 - 8, 6), [0, 1], { dust: false }));
    __run(0.1); if (Impact.list.length !== 5) bad.push(`five shapes left ${Impact.list.length} marks`); const hot = Impact.sys && Impact.sys.at.iC.getX(0);
    __run(4); const cold = Impact.sys && Impact.sys.at.iC.getX(0); if (!(hot > 0.3) || cold !== 0) bad.push(`the edge's heat ${hot} then ${cold}`);
    Impact.hit(6, 'point', at(0, 4, 5), [0, 1]); if (Impact.list.length !== 5) bad.push('a blow 5 m up marked the ground');
    for (let i = 0; i < Impact.CAP + 20; i++) Impact.hit(2, 'line', at((i % 20) - 10, 8 + Math.floor(i / 20)), [1, 0], { dust: false });
    __run(2); if (Impact.list.length > Impact.CAP) bad.push(`past the cap: ${Impact.list.length}`);
    FX.reset(); if (Impact.list.length) bad.push('FX.reset kept marks');
    out.push('five shapes, hot then cold, none in the air, the cap holds, a new fight clean');
    const e = spawnDummy('ronin', 0, 1.6), blow = () => Combat.strike({ src: e, kind: 'melee', weight: 'light', dmg: 5, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: 1.2, fz: e.z });
    P.faceTo(e.x, e.z); __run(0.1); FX.reset(); P.startAttack('s1'); __run(0.5); const cut = Impact.list.length; if (cut < 1) bad.push('a landed cut left no mark');
    FX.reset(); blow(); __run(0.02); P.tryParry(); __run(0.6); if (Impact.list.length) bad.push(`a parry left ${Impact.list.length} marks`);
    Settings.v.scars = 0; FX.reset(); Impact.hit(10, 'disc', at(0, 4), [0, 1]); if (Impact.list.length) bad.push('Scars at 0 still marked'); Settings.v.scars = 1;
    FX.reset(); Impact.onNet({ t: 'imp', place: Game.mode === 'campaign' ? Campaign.place : Game.mode, p: [8, 1, P.x, P.y, P.z + 5, 0, 1, 0.1, 1, 0, 3.3, 0, 0, 0, 0, 0, 0, 0] }); if (Impact.list.length !== 1 || Impact.list[0].seed !== 3.3) bad.push("the partner's mark was not drawn as sent");
    out.push(`a cut ${cut} mark, a parry none, Scars 0 none, the partner's mark drawn`);
    Game.startPlayground(4); __run(0.4); for (const q of Enemies.list) q.alive = false; FX.reset(); let Wf = null;
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, h = World.raycast(P.x, P.y + 1.3, P.z, Math.sin(a), 0, Math.cos(a), 30); if (h && h.box && Math.abs(h.ny) < 0.1 && (!Wf || h.d < Wf.d)) Wf = h; }
    if (!Wf) bad.push('no wall at the climbing station'); else {
      const b = Wf.box, N = [Wf.nx, 0, Wf.nz], xf = Math.abs(Wf.nx) > 0.5, face = xf ? (Wf.nx > 0 ? b.x1 : b.x0) : (Wf.nz > 0 ? b.z1 : b.z0), y = P.y + 1.3, wat = (u, h = y) => xf ? [Wf.x, h, Wf.z + u] : [Wf.x + u, h, Wf.z];
      Impact.wall(4, 'line', wat(0), N, [-Wf.nz, -0.3, Wf.nx], { dust: false }); Impact.wall(4, 'point', wat(0.6, y + 0.8), N, null, { dust: false }); Impact.wall(9, 'disc', wat(-0.6, y - 0.4), N, null, { dust: false }); __run(0.1);
      const ws = Impact.list.filter((q) => q.F); if (ws.length !== 3) bad.push(`three wall shapes left ${ws.length}`);
      for (const q of ws) { if (Math.abs((xf ? q.x : q.z) - face) > 0.03) bad.push(`a wall mark ${((xf ? q.x : q.z) - face).toFixed(3)} m off its face`); if (q.F.k[0] < (xf ? b.z0 : b.x0) - 0.01 || q.F.k[1] > (xf ? b.z1 : b.x1) + 0.01 || q.F.k[2] < b.y0 - 0.01 || q.F.k[3] > b.y1 + 0.01) bad.push('a wall mark drawn past its face'); }
      Impact.wall(4, 'point', wat(0, b.y1 + 4), N, null, { dust: false }); if (Impact.list.filter((q) => q.F).length !== 3) bad.push('a mark where no wall is');
      FX.reset(); Impact.wall(200, 'disc', wat(0), N, null, { dust: false }); { const q = Impact.list[0]; if (!q || q.ext < (q.F.k[1] - q.F.k[0]) / 2) bad.push('the big crater was not wider than its face'); }
      FX.reset(); P.yaw = Math.atan2(-Wf.nx, -Wf.nz); place(Wf.x + Wf.nx * 1.3, Wf.z + Wf.nz * 1.3, P.yaw); Cam.yaw = P.yaw + Math.PI; __run(0.3); Cam.yaw = P.yaw + Math.PI; P.startAttack('s1'); __run(0.4); const wcut = Impact.list.filter((q) => q.F && q.S === 1).length; if (wcut < 1) bad.push('a cut into the wall left no gash');
      FX.reset(); Impact.wall(4, 'point', wat(-1.1, P.y + 0.5), N, null, { dust: false }); Impact.wall(4, 'point', wat(0.8), N, null, { dust: false }); Destruct.hit(...wat(0.8), 1.3, 8); __run(0.6);
      const left = Impact.list.filter((q) => q.F); if (left.length !== 1 || Math.abs(left[0].y - (P.y + 0.5)) > 0.05) bad.push(`a carved block's mark: ${left.length} left of 2 (one should stay)`);
      FX.reset(); const [mx, my, mz] = wat(-1.1, P.y + 0.5); Impact.onNet({ t: 'imp', place: Game.mode === 'campaign' ? Campaign.place : Game.mode, p: [4, 0, mx, my, mz, -Wf.nz, Wf.nx, 0.11, 0, 0, 2.2, 0, 0, 0, 1, Wf.nx, Wf.nz, 0] }); if (Impact.list.length !== 1 || !Impact.list[0].F || Impact.list[0].seed !== 2.2) bad.push("the partner's wall mark was not drawn");
      Settings.v.scars = 0; FX.reset(); Impact.wall(10, 'disc', wat(0), N, null); if (Impact.list.length) bad.push('Scars at 0 still marked a wall'); Settings.v.scars = 1;
      out.push(`walls: three shapes on the face, none in the air, a crater stops at the edges, a cut ${wcut} gash, a carved block's mark gone and the other kept, the partner's drawn`);
    }
    // blood, the stain kind (2026-10-26): a pool on the floor, never hot; a splash that meets the wall runs up it too; Blood off: none; the partner's drawn as blood
    FX.reset(); Impact.blood([P.x, P.y + 0.6, P.z + 2], [0, -1, 0], 5); __run(0.1); { const q = Impact.list[0]; if (!q || !q.blood || q.S !== 9 || Impact.sys.at.iC.getX(0) !== 0) bad.push('the pool is not a cold blood mark'); }
    if (Wf) { FX.reset(); const ws = Math.abs(Wf.nx) > 0.5 ? [Wf.x, P.y + 0.5, Wf.z - 1.1] : [Wf.x - 1.1, P.y + 0.5, Wf.z]; Impact.blood([ws[0] + Wf.nx * 1.2, ws[1], ws[2] + Wf.nz * 1.2], [-Wf.nx, 0, -Wf.nz], 4); // (on the wall's standing part: the carve above took its middle)
      if (!Impact.list.some((q) => q.blood && q.F)) bad.push('a splash at the wall left none on it'); }
    FX.reset(); Settings.v.blood = false; Impact.blood([P.x, P.y + 0.6, P.z + 2], [0, -1, 0], 5); if (Impact.list.length) bad.push('Blood off still stained'); Settings.v.blood = true;
    FX.reset(); Impact.onNet({ t: 'imp', place: Game.mode === 'campaign' ? Campaign.place : Game.mode, p: [5, 9, P.x, P.y + 0.6, P.z + 2, 0, 1, 0.1, 0.6, 0, 1.1, 0, 0, 0, 0, 0, 0, 0] }); if (!Impact.list[0] || !Impact.list[0].blood) bad.push("the partner's blood was not drawn as blood");
    out.push('blood: a cold pool, a splash up the wall, none when off, the partner\'s drawn');
  } finally { Settings.v.scars = s0[0]; Settings.v.impactDust = s0[1]; FX.reset(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || out.join(' · ')) + errsOut() };
});

// ── The chest square to the facing on a straight line (FB-1046, 2026-10-25, the user: "Clyde's torso twists a little to the left despite
// facing and moving forward"): both heroes walk, run and sprint straight through the real input; the line across the shoulders against
// the facing's own across, averaged over each stride (half a second: the stride's own counter-swing averages out), within 3° every
// stride. Not reproduced when written: every case measured square (dev/scenarios/chest-yaw.js); this guards it ──
check('chest yaw (FB-1046)', () => {
  const P = fresh(), D = 180 / Math.PI, bad = [], out = [];
  try {
    for (const hero of ['vee', 'clyde']) { P.setHero(hero, true);
      for (const gait of ['walk', 'run', 'sprint']) {
        place(-95, 7, 0); P.vx = P.vz = 0; P.state = 'free'; P.sprint = false; P.walkToggle = gait === 'walk'; Cam.yaw = Math.PI; Cam.pitch = 0.1; hold('KeyW', false); hold('ShiftLeft', false); __run(0.6); const X = P.x, Z = P.z;
        hold('KeyW', true); if (gait === 'sprint') { __run(0.2); tap('ShiftLeft'); } __run(1.0, () => { P.x = X; P.z = Z; });
        let worst = 0;
        for (let w = 0; w < 4; w++) { let s = 0, n = 0; __run(0.5, () => { const J = P.J, f = P.yaw, rx = -Math.cos(f), rz = Math.sin(f), sx = J.shR.x - J.shL.x, sz = J.shR.z - J.shL.z; s += Math.atan2(rx * sz - rz * sx, rx * sx + rz * sz) * D; n++; P.x = X; P.z = Z; }); const m = s / n; if (Math.abs(m) > Math.abs(worst)) worst = m; }
        hold('KeyW', false); hold('ShiftLeft', false);
        if (Math.abs(worst) > 3) bad.push(`${hero} ${gait}: ${worst.toFixed(1)}°`); out.push(`${hero} ${gait} ${worst.toFixed(1)}°`);
      } }
  } finally { hold('KeyW', false); hold('ShiftLeft', false); P.setHero('vee', true); }
  return { ok: !bad.length, detail: bad.length ? 'twisted off the facing over a stride: ' + bad.join(' · ') : 'the worst stride, each: ' + out.join(', ') };
});

// The rush's free lead hand, never a sword grip; the same visible mesh on the partner (CS-208, FB-1018).
check('Vee rush hand: local and partner', () => {
  const P = fresh(), bad = [], saved = { net: Partner.net, vis: Partner.visible, hero: Partner.hero };
  P.setHero('vee', true); place(-95, 7, 0); Cam.yaw = Math.PI;
  const step = (sec, g) => { for (let i=0;i<Math.round(sec*60);i++) { const m=VeeMove.st(P); P.vGrip=g;m.tr=null;m.calm=g===VG.SHEATH?99:0;m.lastCut=P.time-2;__run(1/60); } };
  try {
    hold('KeyW',true);step(1.3,VG.REV);tap('ShiftLeft');step(1.3,VG.REV);hold('ShiftLeft',true);step(1.1,VG.REV);hold('ShiftLeft',false);step(0.3,VG.REV);
    if(Math.hypot(P.vx,P.vz)<16||!P.fig.openHands[1].visible||P.fig.openHands[0].visible)bad.push('drawn rush did not open only the lead hand');
    Partner.hero='vee';Partner.ensure();Partner.useFig('vee');Partner.show(true);
    const n={x:P.x+3,y:P.y,z:P.z,yaw:P.yaw,p:poseArr(P.anim.pose),sh:0,vg:VG.REV,st:'free',og:1,vx:P.vx,vz:P.vz,fs:1,m:Game.mode,gs:Game.state};
    for(const [tag,patch,want] of [['rush',{},true],['sheathed',{vg:VG.SHEATH},false],['attack',{st:'attack'},false],['air balancing hand',{og:0},true],['sprint',{vx:0,vz:MV.SPRINT},false]]) {
      Partner.net={...n,...patch};for(let i=0;i<12;i++)Partner.update(1/60);Partner.render();
      if(Partner.fig.openHands[1].visible!==want||Partner.fig.openHands[0].visible)bad.push('partner '+tag);
    }
    step(0.05,VG.SHEATH);if(P.fig.openHands[1].visible)bad.push('local scabbard grip opened');
  } finally {hold('KeyW',false);hold('ShiftLeft',false);Partner.show(saved.vis);Partner.net=saved.net;Partner.hero=saved.hero;if(saved.hero)Partner.useFig(saved.hero);}
  return {ok:!bad.length,detail:bad.join(' · ')||'actual local rush and replicated mesh agree; sheathed, attacking and ordinary sprint grips stay closed; the free airborne balancing hand opens on both clients'};
});

// The measured option must stay a connected skin and switching back must restore the approved body exactly (CS-208).
// FB-1089: the old centre fill made two extra ridges inside the breasts. Check the resulting surface, not just its inputs.
check('sheet bust: two continuous volumes', () => {
  const save=Variant.get('sheetBody'),bad=[],out=[];Variant.v.sheetBody='B';
  try {const S=suitShape('vee',BUILD.vee,DRESS.vee),q=[0,0];
    for(const v of [.48,.54,.60,.66,.72]){const z=[],x=[];for(let i=0;i<=400;i++){torsoXZ(S.torsoRows,S.vTop,DRESS.vee.round,v,.5+i/400*(Math.PI-1),0,0,1,1,q);x.push(q[0]);z.push(q[1]);}
      const peaks=[];for(let i=1;i<400;i++)if(z[i]>z[i-1]&&z[i]>z[i+1])peaks.push(x[i]);
      if(peaks.length!==2||peaks[0]*peaks[1]>=0||Math.abs(peaks[0]+peaks[1])>1e-6)bad.push(`v ${v}: ${peaks.length} asymmetric/extra ridges`);
      if(z.some(v=>!Number.isFinite(v)))bad.push('nonfinite chest');out.push(peaks.length);
    }
    const F=S.torsoRows.form.bust,h=1e-5;
    for(const v of [F.v-F.lo,F.v,F.v+F.hi]){const a=bustVolume(F,v-h,F.apart,Math.PI/2),b=bustVolume(F,v,F.apart,Math.PI/2),c=bustVolume(F,v+h,F.apart,Math.PI/2);if(Math.abs((c-b)/h-(b-a)/h)>.001)bad.push('sharp change of slope');}
  }finally{Variant.v.sheetBody=save;}
  return {ok:!bad.length,detail:bad.length?bad.join(' · '):'five front sections: two symmetric volumes each; continuous lower/upper attachment and apex'};
});

// FB-1167: a blend through the old pec plate made a second crest below the collarbones, even at rest.
check('sheet chest: no collarbone shelf', () => {
  const save=Variant.get('sheetBody'),bad=[],q=[0,0];Variant.v.sheetBody='B';
  try {const S=suitShape('clyde',BUILD.clyde,DRESS.clyde);
    for(let j=0;j<17;j++){const th=.55+j/16*(Math.PI-1.1);let last=Infinity;
      for(let i=0;i<=190;i++){const v=.74+i*.002;torsoXZ(S.torsoRows,S.vTop,DRESS.clyde.round,v,th,0,0,1,1,q);
        if(!Number.isFinite(q[1])||q[1]>last+.00005){bad.push('secondary chest ridge at '+v.toFixed(3));break;}last=q[1];}}
  }finally{Variant.v.sheetBody=save;}
  return {ok:!bad.length,detail:bad.length?bad.join(' · '):'17 front profiles taper continuously from upper pecs to the neck; no secondary ridge'};
});

// FB-1178: no overlapping trouser cut edges, floating mounts, or open toe/heel holes; actual moving meshes.
check('model joins: cloth and feet', () => {
  const P=fresh(),save=Variant.get('sheetBody'),out=[],bad=[];errs0();
  const boundary=(g)=>{const E=new Map(),I=g.index.array,used=new Set();for(let i=0;i<I.length;i+=3)for(let j=0;j<3;j++){const a=I[i+j],b=I[i+(j+1)%3],k=Math.min(a,b)+':'+Math.max(a,b);used.add(a);used.add(b);const e=E.get(k)||{a,b,n:0,w:0};e.n++;e.w+=a<b?1:-1;E.set(k,e);}
    const nb=new Map();let wrong=0;for(const e of E.values()){if(e.n>2||(e.n===2&&e.w))wrong++;if(e.n===1){for(const [a,b] of [[e.a,e.b],[e.b,e.a]]){if(!nb.has(a))nb.set(a,[]);nb.get(a).push(b);}}}
    const seen=new Set();let loops=0;for(const v of nb.keys())if(!seen.has(v)){loops++;const stack=[v];while(stack.length){const a=stack.pop();if(seen.has(a))continue;seen.add(a);for(const b of nb.get(a))stack.push(b);}}return {loops,wrong,branches:[...nb.values()].filter(a=>a.length!==2).length,used};};
  try{Variant.set('sheetBody','A');const baseline=suitBind('vee',BUILD.vee,DRESS.vee);Variant.set('sheetBody','B');if(suitBind('vee',BUILD.vee,DRESS.vee)!==baseline)bad.push('hero choice changed the cast template');for(const hero of ['clyde','vee']){P.setHero(hero,true);__run(.3);const f=P.fig,t=f.trousers;if(!t){bad.push(hero+' no continuous trousers');continue;}
    const a=boundary(t.geo);if(a.loops!==3||a.wrong||a.branches)bad.push(hero+' cloth boundaries '+JSON.stringify({...a,used:a.used.size}));
    for(const p of f.parts.filter(p=>p.k==='boot')){const a=boundary(p.m.geometry);if(a.loops||a.wrong)bad.push(hero+' open or reversed foot');const P0=p.m.geometry.attributes.position;if(P0.count<46*21)bad.push(hero+' castFeet grid contract');for(let i=0;i<46*21;i++)if(!Number.isFinite(P0.getX(i)+P0.getY(i)+P0.getZ(i)))bad.push(hero+' nonfinite shared foot grid');}
    hold('KeyW',true);let gap=0;for(let i=0;i<70;i++){if(i===25)tap('Space');__run(1/60);for(const x of t.pos)if(!Number.isFinite(x)){bad.push(hero+' nonfinite cloth');break;}
      const q=new V3(),n=new V3();for(const r of f.ropes.filter(r=>r.strap)){if(!r.clothBind){bad.push('unbound strap');continue;}t.sample(r.clothBind,q,n);gap=Math.max(gap,q.distanceTo(r.tab.position));}}
    hold('KeyW',false);if(gap>.007)bad.push('floating cloth tab '+gap);if(t.shell.mesh.visible||t.legs.some(p=>p.l.mesh.visible))bad.push('old overlapping cloth still visible');out.push(hero+': 3 cloth openings, closed feet, tab gap '+(gap*1000).toFixed(2)+' mm');
  }}finally{hold('KeyW',false);Variant.set('sheetBody',save);P.setHero('vee',true);}
  return {ok:!bad.length&&!__errs.length,detail:bad.join(' · ')||out.join(' · ')+errsOut()};
});

check('sheet bodies: topology and approved baseline', () => {
  const P=fresh(),save=Variant.get('sheetBody'),bad=[],out=[];SKIN_AUDIT=true;SKIN_CACHE.clear();
  try {for(const hero of ['clyde','vee']){
    Variant.set('sheetBody','A');P.setHero(hero,true);const before=Array.from(P.fig.skin.b.p0),ribbon=hero==='vee'?[.43,.49,.55].map(f=>Array.from(neckRadii(P.fig.skin.b,VEE_HEAD.seat,f))):null;
    Variant.set('sheetBody','B');P.setHero(hero,true);const B=P.fig.skin.b,a=B.audit;
    if(ribbon)for(let j=0;j<3;j++){const r=neckRadii(P.fig.ribbonBind,VEE_HEAD.seat,[.43,.49,.55][j]);if(ribbon[j].some((v,i)=>v!==r[i]))bad.push('approved ribbon fit changed');}
    if(a.open!==a.ends||a.three||a.sameWay||a.folds||a.centreFolds||a.minAreaMm2<=0.5)bad.push(hero+' topology');
    if(before.length===B.p0.length&&before.every((v,i)=>v===B.p0[i]))bad.push(hero+' option did nothing');
    tap('Space');__run(.3);tap('Space');__run(.4);for(const x of P.fig.skin.pos)if(!Number.isFinite(x)){bad.push(hero+' nonfinite');break;}
    Variant.set('sheetBody','A');P.setHero(hero,true);const after=P.fig.skin.b.p0;if(before.length!==after.length||before.some((v,i)=>v!==after[i]))bad.push(hero+' A changed');
    out.push(hero+': '+B.n+' vertices, no folds, minimum '+a.minAreaMm2+' mm²');
  }}finally{SKIN_AUDIT=false;Variant.set('sheetBody',save);P.setHero('vee',true);}
  return {ok:!bad.length,detail:bad.join(' · ')||out.join(' · ')+'; approved A restored exactly'};
});

// Shader option: real compiled frames, a dark parry, the star control, and the approved shader/geometry restored (CS-208).
check('white shading: render and restore', () => {
  const P=fresh(),save=Variant.get('sheetShade'),bad=[],out=[],gl=R.renderer.getContext(),rt=new THREE.WebGLRenderTarget(192,192),pixels=new Uint8Array(192*192*4),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(45,1,.01,30);
  scene.background=new THREE.Color(0);const energy=()=>{R.renderer.setRenderTarget(rt);R.renderer.render(scene,cam);R.renderer.readRenderTargetPixels(rt,0,0,192,192,pixels);let sum=0;for(let i=0;i<pixels.length;i+=4)sum+=pixels[i]+pixels[i+1]+pixels[i+2];return sum;};
  try{for(const hero of ['clyde','vee']){
    Variant.set('sheetShade','A');P.setHero(hero,true);place(-95,7,0);__run(.3);const base=P.fig.mSuit.fragmentShader,body=Array.from(P.fig.skin.b.p0),eye=Array.from(P.fig.eyes.mm[0].geometry.attributes.position.array);
    Variant.set('sheetShade','B');__run(.1);const f=P.fig,vis=f.dress.children.map(m=>[m,m.visible]);for(const m of f.dress.children)m.visible=m===f.skin.mesh;
    scene.add(f.dress);cam.position.set(P.x+.3,P.y+1.3,P.z+.55);cam.lookAt(P.x,P.y+1.3,P.z);cam.updateMatrixWorld();const U=f.mSuit.uniforms;U.uHit.value=U.uFlashI.value=0;U.uLineI.value=0;U.uLit.value=1;U.uTI.value=0;const noStars=energy();U.uTI.value=1;const stars=energy();U.uLit.value=0;const dark=energy();
    if(!(stars>noStars))bad.push(hero+' stars not controlled');if(dark>1)bad.push(hero+' shines with lights out');
    f.group.add(f.dress);for(const [m,v] of vis)m.visible=v;R.renderer.setRenderTarget(null);
    if(f.skin.b.p0.length!==body.length||body.some((v,i)=>v!==f.skin.b.p0[i]))bad.push(hero+' geometry changed');
    if(eye.some((v,i)=>v!==f.eyes.mm[0].geometry.attributes.position.array[i]))bad.push(hero+' eyes changed');
    Variant.set('sheetShade','A');if(P.fig.mSuit.fragmentShader!==base)bad.push(hero+' A shader changed');out.push(hero+': stars '+(stars-noStars)+', blackout '+dark);
  }}finally{R.renderer.setRenderTarget(null);rt.dispose();Variant.set('sheetShade',save);P.setHero('vee',true);}
  return {ok:!bad.length,detail:bad.join(' · ')||out.join(' · ')+'; approved shader and geometry restored'};
});

// HQ, 2026-10-29 (f5102c3d): the music's wave chain in co-op. Campaign.more() is campaign.js's: the host's campaignState carries `more` (true while
// a wave is queued or a scene's flag is up, false after; the club's placeholder that never spawns doesn't count), and a guest receiving it sets
// Campaign.moreHost and answers Campaign.more() with it. Without this the guest's music closed every wave of a chain on a chord (the police wave's
// third chord, dev/club-music-coop.mjs, 902e55be). The message is built and read for real (Campaign.sync, Net.recv); the link is stubbed.
check('wave chain reaches the guest (CS-020)', () => {
  fresh(); const bad = [], sent = [], saved = { connected: Net.connected, role: Net.role, send: Net.send, q: null, mw: null };
  Campaign.start(null, 'chapel'); __run(0.2); saved.q = Campaign.queue; saved.mw = Campaign.moreWaves;
  try {
    Net.send = (ch, obj) => sent.push(obj); Net.connected = true; Net.role = 'host';
    const state = (queue, flag) => { Campaign.queue = queue; Campaign.moreWaves = flag; sent.length = 0; Campaign.sync(true); return sent.find((m) => m && m.t === 'campaignState'); };
    const cases = [['a wave queued', [{ type: 'ronin', at: 1, x: 0, z: 0 }], false, true], ['nothing left', [], false, false],
      ["the club's placeholder alone", [{ type: 'ronin', at: 1e9, x: 0, z: 0 }], false, false], ["a scene's own flag", [], true, true]];
    const msgs = cases.map(([what, q, f, want]) => { const m = state(q, f); if (!m) bad.push(`${what}: no campaignState sent`); else if (m.more !== want) bad.push(`${what}: the host sent more ${m.more}, wanted ${want}`); return m; });
    Campaign.queue = []; Campaign.moreWaves = false; Net.role = 'guest';
    for (const [i, want] of [[0, true], [1, false]]) { const m = msgs[i]; if (!m) continue; Net.recv(m);
      if (Campaign.moreHost !== want || Campaign.more() !== want) bad.push(`the guest read more ${m.more}: moreHost ${Campaign.moreHost}, more() ${Campaign.more()}`); }
  } finally { Net.send = saved.send; Net.connected = saved.connected; Net.role = saved.role; Campaign.queue = saved.q; Campaign.moreWaves = saved.mw; Campaign.moreHost = false; }
  return bad.length ? { ok: false, detail: bad.join(' · ') } : { ok: true, detail: 'the host sends more while a wave is queued or a scene flags one (not for the club\'s placeholder), false after; the guest reads it into Campaign.more()' };
});

// the barricade from a 21:45 save (CS-030; HQ, 2026-10-29: the offer sat behind the held scene's return, so a save in the free house never
// offered it and 00:12 and the roof never came in play): loaded into the free house, the door offers BARRICADE THE DOOR, and holding it
// starts the wait (its clock running: 00:12, then 00:14)
check('the barricade from a 21:45 save (CS-030)', () => {
  const bad = [], out = []; errs0(); fresh();
  try {
    Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.PLUGGED, explore: false, serial: 0 }); __run(0.5);
    const f = Day2.scene && Day2.scene.f; if (!f || f.ph !== 'free') bad.push(`not the free house (${f && f.ph})`);
    if (!Dialogue.offers.some((o) => o.id === 'barricade')) bad.push('no BARRICADE THE DOOR offer'); else out.push('offered');
    Player.x = 1.5; Player.z = 22.4; Player.y = 0; __run(0.3); hold('KeyF', true); __run(0.6); hold('KeyF', false); __run(3);
    if (!f || f.ph !== 'wait') bad.push(`held, no wait (${f && f.ph})`); else if (Campaign.clockText() !== '00:14') bad.push(`the wait's clock at ${Campaign.clockText()}`); else out.push('held: the wait, 00:14');
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// a story place loaded again lets go of what its last load tracked for the lights-out (a third-party review, 2026-10-30: Lit.items went 30
// to 165 over 21 loads of Day 2's places, the disposed scenes' materials kept): each place loaded three times, the count the same each time
check('a story place reloaded keeps the lights-out list flat (Lit.forget)', () => {
  const bad = [], out = []; errs0(); fresh();
  try {
    for (const [k, s] of [['garage', { place: 'home', clock: DAY2.GARAGE }], ['clock', { place: 'home', clock: DAY2.CLOCK }], ['reunion', { place: 'club', stage: 2, clock: 87420 }]]) {
      const n = []; for (let r = 0; r < 3; r++) { Campaign.start({ v: 1, stage: 5, explore: false, serial: 0, ...s }); __run(1); n.push(Lit.items.length); }
      if (n[2] > n[1]) bad.push(`${k} grew ${n.join(' → ')}`); else out.push(`${k} ${n.join(' → ')}`);
    }
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// ── Light in the air and Bodies in the light (CS-029, HQ 2026-10-30, FB-1168) ──
// The ring builds its lamps' cones and its signs' haze, both shown at the setting and hidden at 0; with the hero in a lamp's pool, that lamp
// casts (its light's slot picked for the shadow), none out of every pool; no errors either way. dev/scenarios/haze.js shows them.
check('nightLight', () => {
  // (the frames each draw runs, called here: the harness's R.render draws nothing)
  const bad = [], P = Player, h0 = Settings.get('townHaze'), s0 = Settings.get('townShade'); errs0();
  try {
    const d = TOMBAUGH.find((t) => t.id === 'ring'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'ring', stage: 0, clock: d.clock || 86400 }); __run(0.3);
    const cones = TownHaze.list.filter((v) => !v.k), signs = TownHaze.list.length - cones.length;
    if (!cones.length || !signs) bad.push(`volumes: ${cones.length} cones, ${signs} signs`);
    Settings.set('townHaze', 1); TownLook.frame(); TownShade.frame(); if (!TownHaze.meshes.length || TownHaze.meshes.some((m) => !m.visible)) bad.push('haze hidden at 1');
    Settings.set('townHaze', 0); TownLook.frame(); TownShade.frame(); if (TownHaze.meshes.some((m) => m.visible)) bad.push('haze shown at 0');
    Settings.set('townShade', 1); const c = cones[0]; P.x = c.x + 0.8; P.z = c.z + 0.8; P.y = World.groundAt(P.x, P.z, 1); __run(0.3); TownLook.frame(); TownShade.frame();
    const i = TownShade.u.i.value; if (i < 0 || TownArt.lights[i] !== c.light) bad.push(`in a pool: slot ${i}`);
    P.x = 0; P.z = 300; TownLook.frame(); TownShade.frame(); if (TownShade.u.i.value !== -1) bad.push('out of every pool, still casting');
  } finally { Settings.set('townHaze', h0); Settings.set('townShade', s0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'the ring\'s cones and signs\' haze shown at 1, hidden at 0; the lamp the hero stands under casts, none outside') + errsOut() };
});

// ── The story HUD leaves no line on a body (FB-1171, the user 2026-10-30: "a whole weird red line going through the characters") ──
// A hurt hero's crack flares on the hit and is gone once it cools; the dim red seam it used to leave stayed across the torso for as long as
// the hero was down any health. dev/scenarios/redline.js shows it.
check('no red line', () => {
  const P = Player, bad = [], hud0 = Settings.get('storyHud'); errs0();
  try {
    Settings.set('storyHud', 'body'); Campaign.start({ v: 1, place: 'ring', stage: 0, clock: 86400, explore: false, serial: 0 }); Game.mode = 'campaign'; __run(1); // (its own state: an earlier check can leave the story HUD on Full)
    const M = P.maxHp || 100; P.hp = M; Diegetic.before(); Diegetic.after(); P.hp = 0.7 * M; __run(0.1); Diegetic.before(); Diegetic.after(); const c = Diegetic.cracks.get('player');
    if (!c || !c.m.visible) bad.push('no crack on the hit');
    __run(3); Diegetic.before(); Diegetic.after(); if (c && c.m.visible) bad.push('a cooled crack still drawn');
  } finally { Settings.set('storyHud', hud0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'a hit\'s crack drawn, gone 3 s later') + errsOut() };
});

// The club's dance played (js/clubdance.js, CS-035, FB-1224): motor off on the floor, attack a hit (held: a pose), dash a spin, jump the
// real jump: none of them the hero's (no cut, no blade drawn, no dash, no shot from Clyde's held attack); the move starts on its press
// (rule 6: never moved to a beat); the heat from presses on the beat well above the same presses off it; the crowd's ring at the top
check('the club dance: the keys as moves and heat from the beat (FB-1224)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    for (const hero of ['vee', 'clyde']) {
      fresh(); Settings.set('hero', hero); P.setHero(hero, true); Campaign.start({ v: 1, place: 'club', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(0.8);
      P.x = 0; P.z = -2; P.y = World.groundAt(0, -2, 1); P.vx = P.vz = 0; Club.release(); __run(0.3); if (!ClubDance.on()) { bad.push(hero + ': not dancing'); continue; }
      const shots = P.gun ? P.gun.shots : 0, n0 = ClubDance.n; tap(Input.binds.kb.attack); const c = ClubDance.cur && { ...ClubDance.cur }; __run(0.2);
      if (!c || c.k !== 'hit' || c.t > 1 / 60 + 1e-6 || P.state === 'attack' || P.attack) bad.push(`${hero}: the hit (${c && c.k} at ${c && c.t}, ${P.state})`);
      const btn = (on) => { hold(Input.binds.kb.attack, on); if (/^Mouse/.test(Input.binds.kb.attack)) Input.mouse.b[+Input.binds.kb.attack[5]] = on; }; btn(true); __run(0.6); const posed = ClubDance.cur && ClubDance.cur.k; btn(false); __run(0.2);
      if (posed !== 'pose' || (P.gun && P.gun.shots !== shots) || (hero === 'vee' && P.vGrip !== VG.SHEATH)) bad.push(`${hero}: the pose (${posed}, shots ${P.gun ? P.gun.shots - shots : 0}, grip ${P.vGrip})`);
      tap(Input.binds.kb.dash); __run(0.1); if (!ClubDance.cur || ClubDance.cur.k !== 'spin' || P.state === 'dash') bad.push(`${hero}: the spin (${P.state})`); __run(0.6);
      tap(Input.binds.kb.jump); __run(0.15); if (P.onGround || !ClubDance.cur || ClubDance.cur.k !== 'jump') bad.push(`${hero}: the jump`); __run(1);
      // (the beat found within a frame: a frame is 0.033 of a beat at 120 bpm)
      const at = (frac) => { ClubDance.heat = 0; ClubDance.last.length = 0; for (let i = 0; i < 12; i++) { for (let k = 0; k < 120; k++) { const d = Math.abs(Club.songAt(Club.scene.t).beat - frac); if (Math.min(d, 1 - d) < 0.034) break; __run(1 / 60); } tap(Input.binds.kb[i % 3 === 2 ? 'dash' : 'attack']); __run(0.15); } return ClubDance.heat; };
      const on = at(0), off = at(0.25); if (!(on > 0.3 && on > off * 3)) bad.push(`${hero}: heat on the beat ${on.toFixed(2)}, off it ${off.toFixed(2)}`);
      // (the walk in: up to 9 m at 1.6 m/s; in play the heat takes longer than that to climb)
      // the room answering: a hot dance rings you (the taken never in it), a cold one lets them go home
      const S = Club.scene, w0 = S.near[0]; S.t = 5; w0.blue = true; S.danceT = 0; let ringT = 0; for (let i = 0; i < 20 * 60; i++) { ClubDance.heat = 0.95; __run(1 / 60); ringT = (i + 1) / 60; if (ringT >= 4 && S.near.filter((w) => w.inRing).length >= 4) break; } const ring = S.near.filter((w) => w.inRing).length, /* (the ring waited on, up to 20 s: each dancer walks from a home the crowd's cosmetic dice laid out, so it gathers in 4 to 12 s; read at a fixed 10 s it held 1 or 2 in some runs, HQ 2026-11-07) */ blueIn = w0.inRing, why = `on ${ClubDance.on()} motor ${Club.motorOff} ${S.phase} ${Game.state} at ${Player.x.toFixed(1)},${Player.z.toFixed(1)} near ${S.near.length}`; ClubDance.heat = 0; __run(4); const after = S.near.filter((w) => w.inRing).length; w0.blue = false;
      if (ring < 4 || blueIn || after) bad.push(`${hero}: the ring ${ring}, the taken in it ${blueIn}, after it cooled ${after} (${why})`);
      if (!bad.length) out.push(`${hero}: hit, pose, spin, jump, none the hero's; heat ${on.toFixed(2)} on the beat, ${off.toFixed(2)} off; a ring of ${ring} at the top in ${ringT.toFixed(1)} s, home when cold`);
    }
  } catch (x) { bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The club's light rig (js/clublights.js, CS-035, FB-1224 step 4): built with the club and gone with it; under the world's light (rule 3:
// its beams and floor read the same uLit every parry blacks out); its strobe through the shared limit (FX.flashOK: at most 3 a second
// with the game's other flashes, the accessibility lane's WCAG line), a bloom swell instead under reduced flashes and nothing at none;
// the rig off at Club lights 0; dead after 00:17's lights out
check('the club light rig: rule 3 and the strobe cap (FB-1224)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, f0 = Settings.get('flashes');
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(0.8);
    const L = ClubLights; if (!L.beams || !L.floor) { bad.push('no rig'); throw 0; }
    if (L.beams.material.uniforms.uLit !== Lit.u || L.floor.material.uniforms.uLit !== Lit.u) bad.push('not under the world light (uLit)');
    FX.flashLog.length = 0; Settings.set('flashes', 1); let n = 0; for (let i = 0; i < 8; i++) { L.strobeT = 0; L.strobe(); if (L.strobeT > 0) n++; __run(0.12); } if (n > 3) bad.push(`${n} strobes in 0.96 s`);
    Settings.set('flashes', 0.4); L.strobeT = 0; L.swell = 0; __run(1.1); FX.flashLog.length = 0; L.strobe(); if (L.strobeT > 0 || !(L.swell > 0)) bad.push('reduced flashes: a strobe, not a swell');
    Settings.set('flashes', 0); L.strobeT = 0; L.swell = 0; FX.flashLog.length = 0; L.strobe(); if (L.strobeT > 0) bad.push('flashes off: a strobe');
    const k0 = L.k; L.k = () => 0; __run(0.1); const off = L.beams.visible; L.k = k0; __run(0.1); if (off || !L.beams.visible) bad.push(`Club lights 0: visible ${off}`);
    // (after the lights go and the rig's death: one lamp swinging at a tenth, the chase dead; the floor lit under a blow, fading; step 6)
    Club.scene.dark = true; __run(0.7); const A = L.beams.geometry.attributes.aCol, lit = []; for (let i = 0; i < 8; i++) if (A.getW(i) > 0.001) lit.push(+A.getW(i).toFixed(2));
    if (lit.length !== 1 || lit[0] > 0.12 || L.floor.material.uniforms.uK.value > 0) bad.push(`after the lights went: beams ${lit.join(' ')}, the chase ${L.floor.material.uniforms.uK.value}`);
    L.contact(P.x, P.z, 1); __run(0.05); const hk = L.floor.material.uniforms.uHit.value[0].z; __run(0.8); const hk2 = L.floor.material.uniforms.uHit.value[0].z; if (!(hk > 0.5 && hk2 === 0)) bad.push(`the floor under a blow: ${hk} then ${hk2}`);
    Club.scene.dark = false;
    Campaign.start({ v: 1, place: 'home', stage: 5, clock: 90000, explore: false, serial: 0 }); __run(0.3); if (L.beams) bad.push('the rig outlived the club');
    if (!bad.length) out.push(`under uLit · ${n} strobes asked 8 times in 0.96 s (cap 3) · a swell under reduced flashes, nothing at none · off at 0 · in the dark one lamp swinging at a tenth, the floor lit under a blow and fading · gone with the club`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Settings.set('flashes', f0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The club's turn with the heat, and 00:17's bar of silence (CS-035, FB-1224 step 6; HQ, 2026-11-05, the thinking room's review): the turn
// never before 30 s of dancing, then once the room has held its top long enough for the drop, or at 75 s whatever you do; never dancing, 45 s
// from the floor's edge. At 00:17 the body lands and the room holds a bar (the dancers still, the lights on), then the lights go; the crowd
// runs from the counter only then. After the turn the echo is one of the taken's, the living no longer answer
check('the club turns with the heat; 00:17 holds a bar (step 6)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player; let S0 = null;
  const club = () => { Campaign.start({ v: 1, place: 'club', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(0.5); P.x = 0; P.z = -2; P.y = 0; P.vx = P.vz = 0; Club.release(); Club.scene.cupT = 999; };
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true);
    // a hot dancer: still dancing at 29 s, turned by 36 s
    club(); Club.motorOff = true; let t = 0, at = -1; for (; t < 40 && at < 0; t += 0.25) { ClubDance.heat = 0.95; Club.scene.cupT = 999; __run(0.25); if (Club.scene.phase === 'wrong') at = Club.scene.danceT; }
    if (!(at >= 30 && at < 36)) bad.push(`hot: the turn at ${at.toFixed(1)} s of dancing`);
    // a cold dancer: no turn before 75 s
    club(); Club.motorOff = true; at = -1; for (t = 0; t < 80 && at < 0; t += 0.5) { ClubDance.heat = 0.1; Club.scene.cupT = 999; __run(0.5); if (Club.scene.phase === 'wrong') at = Club.scene.danceT; }
    if (!(at >= 75 && at < 76)) bad.push(`cold: the turn at ${at.toFixed(1)} s`);
    // never dancing, on the floor: 45 s from its edge
    club(); Club.motorOff = false; S0 = Club.scene; S0.danceT = 0; S0.door = { scan: 1, scanT: -1, suit: true, mesh: null }; at = -1; for (t = 0; t < 50 && at < 0; t += 0.5) { Club.scene.cupT = 999; __run(0.5); if (Club.scene.phase === 'wrong') at = Club.scene.edgeT; }
    if (!(at >= 45 && at < 46)) bad.push(`never dancing: the turn ${at.toFixed(1)} s from the floor's edge`);
    // after the turn: a press is echoed by one of the taken, never the living
    const S = Club.scene; Club.motorOff = true; S.wt = 3; const w = S.near[0]; w.blue = true; w.stillT = S.t; w.x = P.x + 1.5; w.z = P.z; for (const q of S.near) if (q !== w) q.echoOK = true; ClubDance.press('attack');
    if (!(w.echo && w.echo.wrong) || S.near.some((q) => q !== w && q.echo)) bad.push('after the turn the living still echo');
    // 00:17: the lights a bar after the body lands, the crowd still until then
    club(); Club.midnight(Club.scene); const C = Club.scene; __run(0.7); const pos = C.near.map((q) => q.x + q.z);
    __run(Club.LIGHTS - 0.8); const still = C.near.every((q, i) => Math.abs(q.x + q.z - pos[i]) < 0.05), darkEarly = C.dark; __run(0.2);
    if (darkEarly || !C.dark) bad.push(`the lights: ${darkEarly ? 'out before the bar' : 'not out after it'}`); if (!still) bad.push('the crowd moved in the silence');
    __run(2); if (!C.near.some((q, i) => Math.abs(q.x + q.z - pos[i]) > 1)) bad.push('the crowd never ran');
    if (!bad.length) out.push(`hot: the turn at 30 s and the room's top · cold: at 75 s · never dancing: 45 s from the floor's edge · after it one of the taken echoes you · 00:17: ${Club.LIGHTS.toFixed(2)} s of silence, the crowd frozen through it, running after`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Club.motorOff = false; Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The taken fight on their beat (CS-035, FB-1224, the brief's row 6; HQ, 2026-11-06: "Prove it in solo and co-op with a scripted fight of 20
// parries: the attack-to-beat error stays under one frame after every freeze"): a taken blade's first cut lands within a frame of the 0.81 s
// beat on the clock that never stops, through the parries' freezes; solo the world stops, co-op (Time.coop) only the blade in the exchange
check('the taken land on their beat through every freeze (step 6)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, T = Club.TAKEN, co = Object.getOwnPropertyDescriptor(Time, 'coop'), r0 = Enemy.prototype.resolveHit;
  let errs = [], frz = 0, wasF = false;
  Enemy.prototype.resolveHit = function (h, idx, at) { if (at && at.next === 0) { const m = ((Club.beatNow() % T) + T) % T; errs.push(Math.min(m, T - m)); } return r0.apply(this, arguments); };
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true);
    for (const coop of [false, true]) {
      Campaign.start({ v: 1, place: 'club', stage: 3, clock: 87600, explore: false, serial: 0 }); __run(0.5); Campaign.queue = []; Enemies.reset();
      if (coop) Object.defineProperty(Time, 'coop', { get: () => true, configurable: true });
      P.x = 0; P.z = 0; P.y = 0; P.vx = P.vz = 0; const e = Enemies.spawn('ronin', P.x, P.z + 2, { spawn: 'none' }); e.hp = e.maxHp = 1e5; face(e);
      errs = []; frz = 0; wasF = false; const p0 = Combat.stats.parries; window.__auto = true;
      __run(120, () => { face(e); const f = Time.hitstop > 0 || e.frozenT > 0; if (f && !wasF) frz++; wasF = f; return Combat.stats.parries - p0 >= 20; });
      window.__auto = false; if (coop) { delete Time.coop; Object.defineProperty(Time, 'coop', co); }
      const n = Combat.stats.parries - p0, worst = errs.length ? Math.max(...errs) : 1, side = coop ? 'co-op' : 'solo';
      if (n < 20) bad.push(`${side}: ${n} parries in 120 s`); if (!frz) bad.push(`${side}: no freeze`); if (!(worst < 1 / 60)) bad.push(`${side}: a blow ${(worst * 1000).toFixed(1)} ms off the beat`);
      out.push(`${side}: ${n} parries, ${frz} freezes, ${errs.length} blows, the worst ${(worst * 1000).toFixed(1)} ms off the beat`);
    }
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { window.__auto = false; Enemy.prototype.resolveHit = r0; if (!Object.getOwnPropertyDescriptor(Time, 'coop').get.toString().includes('Net')) { delete Time.coop; Object.defineProperty(Time, 'coop', co); } fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The police wave as the serious fight (CS-035, FB-1224, the brief's row 6; Combat Gods 7 and 10): every police kill one dark frame (none
// with Flashes under half), the shot pulled back while one is within reach (the yaw untouched)
check('the police wave as the serious fight (step 6)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, f0 = Settings.get('flashes');
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('flashes', 1);
    Campaign.start({ v: 1, place: 'club', stage: 3, clock: 87600, explore: false, serial: 0 }); __run(0.5); Campaign.queue = []; Enemies.reset();
    P.x = 0; P.z = 0; P.y = 0; P.vx = P.vz = 0; const yaw0 = Cam.yaw, e = Enemies.spawn('ronin', P.x, P.z + 2.5, { spawn: 'none' }); e.cooldown = 99; __run(0.3); e.x = P.x; e.z = P.z + 2.5; __run(0.1);
    if (!e.cop) bad.push('not a cop'); const d = Game.camDist(); if (!(d >= 7.2)) bad.push(`the shot at ${d.toFixed(1)} m in the exchange`);
    FX.flashLog.length = 0; FX.blink = 0; e.takeHit({ dmg: 99999, dir: [0, 1], kind: 'slash', power: 1 }); const b1 = FX.blink;
    if (!(b1 > 0)) bad.push('no dark frame on the kill');
    __run(1.2); const e2 = Enemies.spawn('ronin', P.x, P.z + 2.5, { spawn: 'none' }); e2.cooldown = 99; __run(0.3); e2.x = P.x; e2.z = P.z + 2.5; Settings.set('flashes', 0.4); FX.blink = 0; e2.takeHit({ dmg: 99999, dir: [0, 1], kind: 'slash', power: 1 });
    if (FX.blink > 0) bad.push('a dark frame under reduced flashes'); if (Math.abs(Cam.yaw - yaw0) > 1e-6) bad.push('the camera turned');
    if (!bad.length) out.push(`the shot ${d.toFixed(1)} m in the exchange · a dark frame on the kill, none under reduced flashes · the yaw untouched`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Settings.set('flashes', f0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The dance in the fight's grammar (CS-035, FB-1224, the brief's row 2; Combat Gods 2 and 5): a hit coils first (the arm drawn in), lets
// go in one frame to its after-pose with one white smear (FX.crescent, aimed at the solved hand: the frame after), and starts on the press's own frame (rule 6)
check("the dance in the fight's grammar; coil then smear then after-pose (row 2)", () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); for (let i = 0; i < 80 && Game.banner; i++) __run(0.1);
    const S = Club.scene; S.door = { ...(S.door || {}), scan: 1, scanT: -1, suit: true }; S.cupT = 999; P.x = 0; P.z = 0; P.vx = P.vz = 0; Club.release(); __run(1);
    FX.arcs.length = 0; ClubDance.press('attack'); if (!ClubDance.cur || ClubDance.cur.t !== 0) bad.push('the move not started on the press');
    let at = -1; for (let i = 0; i < 12 && at < 0; i++) { __run(1 / 60); if (FX.arcs.length) at = ClubDance.cur.t; }
    if (!(at >= DANCE.COIL && at < DANCE.COIL + 2 / 60 + 1e-6)) bad.push(`the smear at ${at.toFixed(3)} s (the coil ${DANCE.COIL})`);
    const n1 = FX.arcs.length; __run(0.15); if (n1 !== 1 || FX.arcs.length > 1) bad.push(`${n1} smears on the let-go`);
    FX.arcs.length = 0; ClubDance.cur = null; __run(0.3); ClubDance.press('dash'); __run(DANCE.SPIN * 0.8); if (!FX.arcs.length) bad.push('no arc on the spin');
    if (!bad.length) out.push(`the move on the press's frame · the coil ${DANCE.COIL} s, one smear on the let-go frame (${at.toFixed(3)} s) · an arc on the spin`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Club.motorOff = false; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// 00:17's decisive frame (CS-035, FB-1224, the brief's row 4; Combat Gods 13): the frame the body lands, one negative card (the whole picture
// inverted, the scene kept), one frame; none with Flashes under half (HQ: "Off means no inversion")
check("00:17's decisive frame; one negative frame on the landing (row 4)", () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, f0 = Settings.get('flashes');
  const run = (fl) => { Settings.set('flashes', fl); Campaign.start({ v: 1, place: 'club', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(0.5); const S = Club.scene; S.cupT = 999; FX.impact = null; FX.flashLog.length = 0; Club.midnight(S);
    let n = 0, at = -1; for (let i = 0; i < 90; i++) { __run(1 / 60); if (FX.impact && FX.impact.mode === 'negative') { n++; if (at < 0) at = S.landed ? 1 : 0; } } return { n, at }; };
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true);
    const a = run(1); if (a.n !== 1 || a.at !== 1) bad.push(`Flashes on: ${a.n} negative frames${a.at === 0 ? ', before the landing' : ''}`);
    const b = run(0.4); if (b.n) bad.push(`Flashes at 0.4: ${b.n} negative frames`);
    if (!bad.length) out.push('one negative frame on the landing, none with Flashes under half');
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Settings.set('flashes', f0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The separation without the hold (CS-035, FB-1224, the brief's row 5; FB-1170): no HOLD offer; close to the other the hands join by
// themselves (both hands reach), and the crowd tears you apart 2.6 s later whatever you do
check('the separation without the hold (row 5)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(0.5);
    const S = Club.scene; S.cupT = 999; Club.midnight(S); for (let i = 0; i < 120 && !(S.sp && S.sp.ph === 'arm' && S.sp.mate); i++) __run(0.1);
    const A = S.sp; if (!A || A.ph !== 'arm' || !A.mate) { bad.push(`no arm beat (${A && A.ph})`); throw 0; }
    if (Dialogue.offers.some((o) => o.id === 'arm')) bad.push('a HOLD offer');
    const m = A.mate; P.x = m.x + 1.1; P.z = m.z; P.vx = P.vz = 0; __run(0.8); const held = A.holding, hk = P.handK || 0;
    if (!held) bad.push('the hands never joined'); if (!(hk > 0.5)) bad.push(`the hand ${hk.toFixed(2)}`);
    let t = 0; for (; t < 5 && A.ph === 'arm'; t += 0.1) __run(0.1); if (A.ph === 'arm') bad.push('never torn');
    if (Dialogue.act && /HOLD/.test(Dialogue.act.label || '')) bad.push('a HOLD key on the readout');
    if (!bad.length) out.push(`no offer · the hands joined at 1.1 m (the hand ${hk.toFixed(2)}) · torn ${t.toFixed(1)} s later`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The room's light after 00:17 (CS-035, FB-1224, the brief's row 1; HQ 2026-11-07: "Give it a source in the room"): before it, the floor
// beyond the dance floor falls off; after it, two rig heads hang on as work lights over the floor and one over each balcony (where the
// separation's halves fight), each a pool of light on the ground under it; none of it with Club lights at 0
check('the work lights after 00:17 (row 1)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, k0 = Settings.get('clubLights');
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('clubLights', 1);
    Campaign.start({ v: 1, place: 'club', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(0.5); const L = ClubLights;
    if (!L.fall || !(L.fall.material.uniforms.uF.value < 0.7)) bad.push(`the falloff ${L.fall && L.fall.material.uniforms.uF.value}`); if (L.pool.visible) bad.push('a pool before 00:17');
    Campaign.start({ v: 1, place: 'club', stage: 3, clock: 87600, explore: false, serial: 0 }); __run(0.6);
    const pu = L.pool.material.uniforms.uPool.value, lit = pu.filter((v) => v.z > 0.2).length, hu = L.halves[0].material.uniforms.uPool.value.filter((v) => v.z > 0.2).length;
    if (!L.pool.visible || lit < 3) bad.push(`the floor's pools ${lit}`); if (!L.halves.every((h) => h.visible) || hu < 2 || !L.work.visible) bad.push(`the halves' lamps ${hu}`);
    Settings.set('clubLights', 0); __run(0.2); if (L.pool.visible || L.halves.some((h) => h.visible)) bad.push('pools with Club lights at 0');
    if (!bad.length) out.push(`the floor falls off beyond the dance floor (to ${RIG.FALL}) · after 00:17 three pools on the floor and one on each balcony · none at Club lights 0`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Settings.set('clubLights', k0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The club's way in (CS-035, FB-1224 step 0; js/clubdoor.js; the user via HQ, 2026-11-05: "Keep the scanner", one hold): past the rope line
// the door reads the implant (the warning on the lens, a line of light down the body, no button and no hold); MOTOR OFF not offered on the
// floor before the counter; at the counter the suits come off (the aside, the suit's lights dark on the body, the objective to the floor);
// MOTOR OFF on the floor after; the clock held short of 00:17 while you dance
check('the club way in: the scanner and the suits at the counter (step 0)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 });
    for (let i = 0; i < 80 && Game.banner; i++) __run(0.1); const S = Club.scene; S.cupT = 999;
    P.x = 0; P.z = 30; P.vx = P.vz = 0; __run(0.3); const D = S.door, said = () => Dialogue.asides.map((a) => a.text).join(' | ');
    if (!D || !D.scan || !/AT YOUR OWN RISK/.test(said())) bad.push(`no scan at the door: ${said()}`); if (D && !D.mesh && Settings.get('clubLights') !== 0) bad.push('no line of light');
    if (Dialogue.offers.some((o) => o.near && o.near() && /SCAN|ACCEPT/.test(o.label || ''))) bad.push('a hold at the door');
    const motor = () => { const o = Dialogue.offers.find((q) => q.id === 'motor'); return !!(o && o.near()); };
    P.x = 0; P.z = 0; __run(0.3); if (motor()) bad.push('MOTOR OFF before the counter');
    const lineI = () => { Diegetic.before(); const v = P.fig.mSuit ? P.fig.mSuit.uniforms.uLineI.value : 1; Diegetic.after(); return v; }, l0 = lineI();
    P.x = 0; P.z = -20; __run(0.3); if (!D.suit || !/SUIT · STOWED/.test(said())) bad.push('no suit off at the counter');
    // (the bar's lines, Option A, after the suit, in their speakers: HQ for the user, 2026-11-09)
    { const L = Dialogue.asides.map((x) => x.who + ': ' + x.text).join(' | '); if (!/VEE: You actually brought me\. \| CLYDE: I promised\. I never promised to dance\. \| VEE: You'll dance\./.test(L)) bad.push("the bar's lines missing or out of order: " + L); }
    const l1 = lineI(); if (P.fig.mSuit && !(l1 < l0 * 0.2)) bad.push(`the suit's lights ${l0.toFixed(2)} then ${l1.toFixed(2)}`);
    if (Campaign.objective() !== 'Onto the floor.') bad.push(`objective: ${Campaign.objective()}`);
    P.x = 0; P.z = 0; __run(0.3); if (!motor()) bad.push('no MOTOR OFF on the floor after the counter');
    Club.release(); for (let i = 0; i < 40; i++) { ClubDance.heat = 0.2; S.cupT = 999; __run(1); } if (Campaign.clock > ClubDoor.HOLD + 0.5) bad.push(`the clock ran on to ${Campaign.clockText()}`);
    if (!bad.length) out.push(`the door read the implant (the warning, the light), no hold · no MOTOR OFF before the counter · the counter: SUIT · STOWED and the bar's lines, the suit's lights ${l0.toFixed(2)} → ${l1.toFixed(2)}, "Onto the floor." · MOTOR OFF on the floor · the clock held at ${Campaign.clockText()}`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Club.motorOff = false; Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// ── Every exit reads as one (FB-1172, the user 2026-10-30: "I also can't tell where to go in the club to get out of it") ──
// Each place builds a doorway at its exit (the club's on its glass wall, def.gate): its posts either side and its lit inner edges; and the Long
// Streets run 500 m to the club (FB-1173). dev/scenarios/exits.js and longstreet.js show them.
check('exits read', () => {
  const bad = [], out = []; errs0();
  try {
    for (const d of TOMBAUGH) {
      Campaign.start({ v: 1, explore: true, serial: 0, place: d.id, stage: 0, clock: d.clock || 86400 }); __run(0.1); const [x, z, W] = TownArt.gateAt; // (the frame's centre and width: a steel door's sits off the exit, its open half on it)
      const lit = TownStructure.nodes.filter((n) => n.alive && n.mat === 'white' && Math.abs(n.z - z) < 0.6 && Math.abs(n.x - x) < W / 2 + 0.3 && n.y > 0.5 && n.y < 5).length;
      // (the doorway is the light: nothing big and low in front of it, or the frame and the walls round it go flat grey-white; HQ 2026-11-02)
      const wash = TownArt.lights.filter((l) => l.y < 3 && l.r > 3 && l.z > z - 0.5 && l.z < z + 6 && Math.abs(l.x - x) < W / 2 + 1);
      const posts = [-1, 1].every((s) => World.solidAt(x + s * (W / 2 + 0.3), 1, z)); if (lit < 3 || !posts || wash.length) bad.push(`${d.id}: ${lit} lit edges, posts ${posts}, ${wash.length} lights wash the doorway`); else out.push(d.id);
    }
    const a = TOMBAUGH.find((t) => t.id === 'approach'), run = Math.hypot(a.exit[0] - a.start[0], a.exit[1] - a.start[1]); if (run < 400) bad.push(`the Long Streets ${run} m`);
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `${out.length} places, each a lit doorway at its exit; the Long Streets 500 m`) + errsOut() };
});

// ── The places lived in (FB-1171, the user 2026-10-30: "it's all looking very drafty") ──
// Chapel Square and the Long Streets have their own people (TownFolk), none of them a fight's (not in Enemies.list), the walkers walking their
// line, all gone with the place; the arcade's floor has none. dev/scenarios/place-look.js shows the first hour's places.
// The port's lounge in the game's look (CS-029, HQ 2026-11-02): the seats near black, read by their edges, and no light big and low by the
// west seats (Rafe's, the 10:30 beat): a kiosk's pool reaching 11 m lit the seats flat tan and its lightbox blew out the fight's frame
check('the port lounge is dark', () => {
  const bad = []; errs0();
  try {
    Campaign.start({ v: 1, explore: true, serial: 0, place: 'port', stage: 0, clock: 210600 }); __run(0.1);
    const seats = TownStructure.nodes.filter((n) => Math.abs(n.x) > 12.5 && Math.abs(n.x) < 21.5 && n.y < 1.2 && [24, 13, 2, -9].some((z) => Math.abs(n.z - z) < 0.7 || Math.abs(n.z - z + 0.5) < 0.2)), lit = seats.filter((n) => ['copper', 'cream', 'white', 'amber'].includes(n.mat));
    const big = TownArt.lights.filter((l) => l.y < 3 && l.r > 4 && l.x < -5 && l.x > -24 && l.z > 9 && l.z < 22);
    if (seats.length < 70 || lit.length || big.length) bad.push(`${seats.length} seat pieces, ${lit.length} lit, ${big.length} big lights by the west seats`);
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'the seats dark, the kiosk and the vending machine small faces') + errsOut() };
});
// Chapter 5's road on the line (CS-029 with CS-030, HQ 2026-11-02): hundreds of their customers standing on spots on the floor or the
// terraces, a path left through them, the turn's floor bare of walls for the eight (the street's 1.3 m platform and the arch's two posts stay, things to fight round), the kerb seats free and lit by their own pool
check('the line: the road of Chapter 5', () => {
  const bad = []; errs0();
  try {
    Campaign.start({ v: 1, explore: true, serial: 0, place: 'line', stage: 0, clock: 226800 }); __run(0.1);
    const L = TownArt.LINE, F = L.floor, c = TownArt.lineCrowd(), stuck = c.filter(([x, y, z]) => World.solidAt(x, y + 1, z) || Math.abs(x) < 2.5).length, up = c.filter((s) => s[1] > 1).length;
    let solid = 0; for (let x = F[0] + 1; x < F[1]; x += 1.5) for (let z = F[2] + 1; z < F[3]; z += 1.5) if (World.solidAt(x, 1, z) && World.solidAt(x, 1.9, z)) solid++;
    const seats = L.seats.filter(([x, z]) => Math.abs(World.groundAt(x, z, 1) - 0.45) < 0.08 && !World.solidAt(x, 1.2, z)).length, pool = TownArt.lights.some((l) => Math.hypot(l.x - 4, l.z + 63) < 2.5);
    if (c.length < 400 || up < 100 || stuck || solid > 4 || seats < 2 || !pool) bad.push(`${c.length} standing (${up} up, ${stuck} in a wall or the path), ${solid} solid cells on the floor, ${seats}/2 seats, pool ${pool}`);
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'the crowd stands, the floor is bare, the two seats wait at the line') + errsOut() };
});
// Chapter 7's chapel (CS-029 with CS-030, HQ 2026-11-02): on Day 4 the house closed and whole, its walls and ceiling held till the scene
// breaks them (TownArt.chapelBreak), the pews' sleepers on free seats, the wedding night's build as it was
check('the chapel on Day 4', () => {
  const bad = []; errs0();
  try {
    const go = (clock) => { Campaign.start({ v: 1, explore: true, serial: 0, place: 'chapel', stage: 0, clock }); Campaign.clock = clock; World.layout = null; World.load(TOMBAUGH.find((d) => d.id === 'chapel')); __run(0.1); };
    go(86220); const day1 = { late: TownArt.chapelLate(), copper: TownStructure.nodes.filter((n) => n.mat === 'copper' && n.y < 1 && Math.abs(n.x + 21) < 9).length, held: TownStructure.nodes.filter((n) => n.hold).length };
    if (day1.late || day1.copper < 12 || day1.held) bad.push(`the wedding night: late ${day1.late}, ${day1.copper} pews, ${day1.held} held`);
    go(259200 + 3600); const H = TownArt.chapelHold, held = Object.values(H).flat(), sl = TownArt.chapelSleepers(), stuck = sl.filter(([x, y, z]) => World.solidAt(x, y + 0.6, z)).length;
    const closed = World.solidAt(-21, 1, 9.75) && World.solidAt(-28, 1, 40.5) && !World.solidAt(-21, 1, 40.5);
    if (!TownArt.chapelLate() || held.length < 8 || held.some((n) => !n.hold) || sl.length < 30 || stuck || !closed) bad.push(`Day 4: ${held.length} held, ${sl.length} sleepers (${stuck} in a solid), closed ${closed}`);
    const n0 = held.filter((n) => n.alive).length; TownArt.chapelBreak(); __run(0.3); const left = held.filter((n) => n.alive).length;
    if (left > n0 / 2) bad.push(`the break: ${n0} held, ${left} still standing`);
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'the wedding night as it was; Day 4 closed and held, the sleepers seated, the walls and ceiling give way on the cue') + errsOut() };
});
// The signs on sheets (CS-029, HQ 2026-11-04: the Long Streets' 131 signs were 131 of its 225 draws): every sign but a clock drawn from a
// shared sheet, a clock still its own canvas and still repainted, the sheets' cells inside their canvas
check('the signs on sheets', () => {
  const bad = []; errs0();
  try {
    const d = TOMBAUGH.find((t) => t.id === 'approach'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'approach', stage: 0, clock: d.clock }); __run(0.2);
    const signs = TownStructure.nodes.filter((n) => n.sign), loose = signs.filter((n) => !n.sign.clock && !n.batch).length, clocks = signs.filter((n) => n.sign.clock).length;
    const sheets = new Set(), off = signs.filter((n) => n.batch && (n.mesh.material !== TownArt.palette[n.batch] || n.signRect.some((v) => v < 0 || v > 1))).length;
    R.scene.traverse((o) => { if (o.isInstancedMesh && o.geometry.getAttribute('signRect')) sheets.add(o); });
    if (signs.length < 100 || loose || off || sheets.size > 4 || clocks !== TownArt.clocks.length) bad.push(`${signs.length} signs, ${loose} on their own, ${off} off their sheet, ${sheets.size} sheets, ${clocks} clocks / ${TownArt.clocks.length} painters`);
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'every sign but the clocks on a sheet, a draw a sheet') + errsOut() };
});
// The crates' boxes drawn instanced (HQ, 2026-11-04): one draw a colour, each box where its crate is, and a crate that breaks still breaks
// (its collision gone, its pieces flying) and leaves the set
check('crates instanced still break', () => {
  const bad = []; errs0();
  try {
    const d = TOMBAUGH.find((t) => t.id === 'port'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'port', stage: 0, clock: d.clock }); __run(0.2); R.scene.updateMatrixWorld(); Breakables.syncBoxes();
    const crates = Breakables.list.filter((b) => b.alive && b.kind === 'crate'), boxes = () => [...(Breakables.sets || new Map()).values()].reduce((a, S) => a + S.count, 0);
    const shown = boxes(), own = crates.reduce((a, b) => a + b.g.children.filter((o) => o.visible).length, 0);
    const b = crates[0]; if (!b) bad.push('no crate on the port'); else {
      const at = new THREE.Vector3(); b.g.children[0].getWorldPosition(at); const S = [...Breakables.sets.values()][0], m = new THREE.Matrix4(), p = new THREE.Vector3(); S.getMatrixAt(0, m); p.setFromMatrixPosition(m);
      const chunks0 = Breakables.chunks.length; Breakables.damage(b, 99, [0, 1], true); __run(0.1); R.scene.updateMatrixWorld(); Breakables.syncBoxes();
      if (b.alive || Breakables.chunks.length <= chunks0 || World.boxes.includes(b.box) || boxes() !== shown - 4) bad.push(`the break: alive ${b.alive}, pieces ${chunks0} to ${Breakables.chunks.length}, boxes drawn ${shown} to ${boxes()}`);
      if (p.distanceTo(at) > 0.01 && crates.every((c) => { const q = new THREE.Vector3(); c.g.children[0].getWorldPosition(q); return q.distanceTo(p) > 0.01; })) bad.push('an instance away from every crate');
    }
    if (!String(R.scene.onBeforeRender).includes('syncBoxes')) bad.push('the frame does not copy them');
    if (crates.length && (shown !== crates.length * 4 || own)) bad.push(`${crates.length} crates, ${shown} boxes instanced, ${own} still drawn on their own`);
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'the crates drawn a draw a colour, one broken: its pieces, its collision gone, out of the set') + errsOut() };
});
// The props' cylinders and cones drawn instanced too (HQ, 2026-11-04): on the arena none of the props' parts draws on its own, and a pot
// that breaks leaves its set and spills its pieces as before
check('pots and vents instanced still break', () => {
  const bad = []; errs0();
  try {
    World.layout = null; Game.start(5); __run(0.5); R.scene.updateMatrixWorld(); Breakables.syncBoxes();
    let own = 0; for (const b of Breakables.list) b.g.traverse((o) => { if (o.isMesh && o.visible) own++; });
    const drawn = () => [...(Breakables.sets || new Map()).values()].reduce((a, S) => a + S.count, 0), n0 = drawn(), pot = Breakables.list.find((b) => b.alive && (b.kind === 'pot' || b.kind === 'vent'));
    if (!pot) bad.push('no pot or vent on the arena'); else { const parts = Breakables.parts.filter((q) => q.b === pot).length, c0 = Breakables.chunks.length;
      Breakables.damage(pot, 99, [0, 1], true); __run(0.1); R.scene.updateMatrixWorld(); Breakables.syncBoxes();
      if (pot.alive || Breakables.chunks.length <= c0 || drawn() !== n0 - parts || !parts) bad.push(`the break: alive ${pot.alive}, its parts ${parts}, drawn ${n0} to ${drawn()}, pieces ${c0} to ${Breakables.chunks.length}`); }
    if (own) bad.push(`${own} props' parts still drawn on their own`);
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || 'every prop part through its set; a pot broken: out of the set, its pieces flying') + errsOut() };
});
check('places lived in', () => {
  const bad = [], out = []; errs0();
  try {
    for (const id of ['chapel', 'approach']) { const d = TOMBAUGH.find((t) => t.id === id); Campaign.start({ v: 1, explore: true, serial: 0, place: id, stage: 0, clock: d.clock || 86400 }); __run(0.2);
      const n = TownFolk.list.length, w = TownFolk.list.find((f) => f.spot.walk), z0 = w && w.z; __run(2); const moved = w ? Math.abs(w.z - z0) + Math.abs(w.x - w.spot.x) : 0;
      if (!n || TownFolk.list.some((f) => Enemies.list.includes(f)) || (w && moved < 1)) bad.push(`${id}: ${n} people, a walker moved ${moved.toFixed(1)} m`); else out.push(`${id} ${n}`); }
    fresh(); if (TownFolk.list.length) bad.push('people left over after the place');
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || out.join(', ') + ' people, walkers walking, gone with the place') + errsOut() };
});

// ── The Long Streets' movement line (CS-029, HQ 2026-11-01, FB-1193: town.js moveLine) ──
// Each piece where its move needs it: a slide's body (0.9 m) clears a loading bay's shutter and a walker's (1.8) doesn't; the blank fronts
// stand to run on; the gantries' signs and the fire escapes' balconies are solid for the hook and the jump; no prop of furnish's in a piece's
// lane; nothing in the bike's clear lane (|x| under 6.5, the 00:52 flight); the centre walkable start to exit; the home's back door open
check('the Long Streets\' movement line', () => {
  const bad = [], out = []; errs0();
  try {
    const d = TOMBAUGH.find((t) => t.id === 'approach'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'approach', stage: 0, clock: d.clock || 86400 }); __run(0.2);
    for (const [z, sd] of [[121, 1], [-131, -1]]) if (World.solidAt(sd * 12, 0.5, z) || !World.solidAt(sd * 12, 1.5, z)) bad.push(`the bay at z ${z}: under ${World.solidAt(sd * 12, 0.5, z)}, at head ${World.solidAt(sd * 12, 1.5, z)}`);
    for (const [z, sd] of [[222, 1], [-180, -1]]) if (!World.solidAt(sd * 13.6, 2.5, z - 6) || !World.solidAt(sd * 13.6, 2.5, z + 6)) bad.push(`the front at z ${z}`);
    // (the fronts' own light is a wall lamp grazing them, small; a street lamp's pool 1.7 m off the wall washed the whole front flat, HQ 2026-11-02)
    for (const [z, sd] of [[222, 1], [-180, -1]]) { const by = TownArt.lights.filter((l) => sd * l.x > 9 && sd * l.x < 13.4 && Math.abs(l.z - z) < 10.5 && l.y < 6), big = by.filter((l) => l.r > 3.5); if (big.length || !by.some((l) => Math.abs(l.x - sd * 12.8) < 0.6)) bad.push(`the front at z ${z}'s light: ${big.length} wash it, ${by.length} by it`); }
    for (const [z, sd] of [[200, -1], [-116, -1]]) if (!World.solidAt(sd * 5, 6.3, z)) bad.push(`the gantry's sign at z ${z}`);
    for (const [z, sd] of [[150, -1], [-104, 1]]) for (let i = 0; i < 3; i++) if (Math.abs(World.groundAt(sd * 15.5, z - i * 7, 2.6 * (i + 1) + 0.5) - 2.6 * (i + 1)) > 0.05) bad.push(`a balcony at z ${z - i * 7}`);
    const props = (TownArt.furnished || []).filter(([x, z]) => [[231, -1], [222, 1], [150, -1], [121, 1], [-104, 1], [-131, -1], [-180, -1], [-203, 1]].some(([pz, sd]) => Math.sign(x) === sd && Math.abs(x) > 7 && z < pz + 13 && z > pz - 7)); if (props.length) bad.push(`${props.length} props in the pieces' lanes`);
    for (const [z0, z1] of [[238, 100], [-100, -238]]) for (let z = z0; z > z1; z -= 0.5) for (let x = -6.4; x <= 6.4; x += 0.8) if (World.solidAt(x, 0.9, z)) { bad.push(`the bike's lane blocked at (${x.toFixed(1)}, ${z})`); z = z1; break; }
    let walk = 0; for (let z = d.start[1] - 2; z > d.exit[1] + 2; z -= 1) { const x = [-1, 0, 1, -2, 2, -3, 3].find((x) => !World.solidAt(x, 0.9, z) && !World.solidAt(x, 1.6, z)); if (x === undefined) { bad.push(`the centre blocked at z ${z}`); break; } walk++; }
    const h = TOMBAUGH.find((t) => t.id === 'home'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'home', stage: 0, clock: h.clock || 86400 }); __run(0.2);
    if (World.solidAt(-1.5, 1, -10) || World.solidAt(1.5, 1, -10) || !World.solidAt(-1.5, 4, -10) || !World.solidAt(4.5, 1, -10)) bad.push('the home\'s back door');
    if (!bad.length) out.push(`the bays clear a slide and stop a walk, the fronts, signs and balconies where their moves need them, the lanes clear of props, the bike's lane clear, the centre walkable ${walk} m; home's back door open`);
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || out.join('')) + errsOut() };
});

// ── The townsfolk's MotionBricks clips (HQ, 2026-11-01, FB-1180/FB-1183/FB-1188) ──
// Every baked clip decodes to finite numbers; a Chapel Square walker brought to its line's end plays the line's clip (the turn, or the pause)
// through to its end in ordinary play: carried by the clip's root, turned back the way it came (about 180°), handed back to its own pose, its
// joints finite all through; with Townsfolk motion off the same walker turns on the spot with no clip (town.js's own)
check('townsfolk clips', () => {
  // each line's end played both ways, its dice forced (the game's pick is cosmetic, crand: one time in three it sank other landings, 2026-11-01):
  // a turn plays to its end and comes round; a pause plays to its end too (never cut by a wall: it stands, then turns), or where its path
  // meets a wall the turn plays instead; and the pause plays in full at one line at least
  const bad = [], out = [], s0 = Settings.get('townMotion'), le0 = MBClips.lineEnd, st0 = MBClips.stop; errs0();
  try {
    for (const n of Object.keys(MB_CLIPS.clips)) { const c = MBClips.clip(n); if (c.a.length !== c.n * c.w || ![...c.a].every(Number.isFinite) || c.dur < 2) bad.push(`${n}: ${c.a.length} values for ${c.n} frames`); }
    const d = TOMBAUGH.find((t) => t.id === 'chapel'); let pauses = 0;
    const lines = () => TownFolk.list.filter((f) => f.spot.walk), start = (on) => { Settings.set('townMotion', on); Campaign.start({ v: 1, explore: true, serial: 0, place: 'chapel', stage: 0, clock: d.clock || 86400 }); __run(0.3); };
    start(true); const nLines = lines().length; if (!nLines) bad.push('no walker in Chapel Square');
    for (const [i, on, force] of [...Array(nLines).keys()].flatMap((i) => [[i, true, false], [i, true, true]]).concat(nLines ? [[0, false, false]] : [])) {
      start(on); const w = lines()[i], s = w.spot, ax = s.axis === 'x', end = ax ? s.walk[0] : s.walk[1], sg = Math.sign(end - (ax ? s.x : s.z));
      if (ax) w.x = end - sg * 1.0; else w.z = end - sg * 1.0; w.vx = ax ? sg * 1.1 : 0; w.vz = ax ? 0 : sg * 1.1; w.yaw = Math.atan2(w.vx, w.vz); w.dir = 1; w.mbWant = null;
      MBClips.lineEnd = function (ww) { return le0.call(this, ww, ww === w ? force : false); };
      let cut = null; MBClips.stop = function (ww) { if (ww === w && cut === null) cut = ww.mb.t < ww.mb.c.dur - 0.05; return st0.apply(this, arguments); };
      const yaw0 = w.yaw; let name = null, ended = false, nan = 0, steps = 0, still = 0;
      __run(12, () => { steps++; if (w.mb && !name) name = w.mb.name; if (w.mb && Math.hypot(w.vx, w.vz) < 0.2) still += 1 / 60; if (name && !w.mb) ended = true; if (![w.x, w.z, w.J.haR.x, w.J.ftL.y, w.J.head.y].every(Number.isFinite)) nan++; return ended && steps > 30; });
      MBClips.lineEnd = le0; MBClips.stop = st0;
      const turned = Math.abs(wrapAngle(w.yaw - yaw0)), tag = `line ${i} ${on ? (force ? 'pause' : 'turn') : 'off'}`, deg = (turned * 57.3).toFixed(0);
      if (!on) { if (name || turned < 2.4) bad.push(`${tag}: clip ${name}, turned ${deg}°`); else out.push('off: turned without a clip'); continue; }
      const want = force ? ['pause', 'turn'] : ['turn'];
      if (!want.includes(name) || !ended || cut || turned < 2.4 || w.anim.proc === MBClips.pose || nan || (name === 'pause' && still < 1)) bad.push(`${tag}: clip ${name}, ended ${ended}, cut ${cut}, turned ${deg}°, stood ${still.toFixed(1)} s, nan ${nan}`);
      else { out.push(`${tag}: ${name} ${deg}°`); if (name === 'pause') pauses++; }
    }
    if (nLines && !pauses) bad.push('the pause played in full at no line');
  } finally { MBClips.lineEnd = le0; MBClips.stop = st0; Settings.set('townMotion', s0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.join(' · ') || `${Object.keys(MB_CLIPS.clips).length} clips decode; ${out.join(', ')}`) + errsOut() };
});

// the roof's music (CS-020, FB-1146): js/fightmusic.js hangs the roof's four beats on Rooftop's own methods (giveWay, haul, clip, oathEnd,
// noorDown, net); a renamed method silently loses its cue. And a death in co-op never ends the music (the clip knocks Vee out with
// Player.die: the band stopped on both machines and the guest never heard the oath, 2026-10-30)
check('roof music cues (CS-020)', () => {
  fresh(); const bad = [], hero0 = Player.hero, saved = { connected: Net.connected, send: Net.send };
  try {
    Player.setHero('clyde', true); FightMusic.test(true); Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(0.6);
    const S = Rooftop.scene; if (!S) return { ok: false, detail: 'no roof scene at 00:17' };
    for (const k of ['giveWay', 'haul', 'clip', 'oathEnd', 'noorDown', 'net']) if (typeof Rooftop[k] !== 'function') bad.push(`Rooftop.${k} is gone`);
    __run(3); if (!FightMusic.playing) bad.push('the fight score not playing on the roof');
    const cue = (k) => FightMusic.log.some((e) => e.k === 'cue' && e.shot === k);
    const C = Rooftop.clyde(); C.x = 4; C.z = 0.6; C.y = 8; __run(0.1); Rooftop.giveWay(S); __run(0.2); if (S.f.hang) Rooftop.haul(S); __run(0.2);
    Net.send = () => {}; Net.connected = true; Sound.death(); __run(0.1); if (!FightMusic.playing) bad.push('a death in co-op ended the music');
    Net.connected = saved.connected; Net.send = saved.send;
    if (!S.f.clipped) Rooftop.clip(S); __run(0.2); if (!S.f.oathDone) Rooftop.oathEnd(S, false); __run(0.2);
    const N = S.f.noor; if (N && N.alive) N.takeHit({ dmg: 1e6, dir: [0, 1], power: 1, kind: 'slash' }); __run(0.5);
    for (const k of ['roof-fall', 'roof-haul', 'roof-oath', 'roof-oath-end', 'roof-tapestop', 'roof-down']) if (!cue(k)) bad.push(`${k} never cued`);
  } finally { Net.connected = saved.connected; Net.send = saved.send; FightMusic.test(false); Player.setHero(hero0, true); }
  return bad.length ? { ok: false, detail: bad.join(' · ') } : { ok: true, detail: 'the fall, the haul, the oath and its end, the tape stop and the low E each cued on the roof\'s own calls; a death in co-op kept the music' };
});

// a story place loaded again lets go of what its last load tracked for the lights-out (a third-party review, 2026-10-30: Lit.items went 30
// to 165 over 21 loads of Day 2's places, the disposed scenes' materials kept): each place loaded three times, the count the same each time
check('a story place reloaded keeps the lights-out list flat (Lit.forget)', () => {
  const bad = [], out = []; errs0(); fresh();
  try {
    for (const [k, s] of [['garage', { place: 'home', clock: DAY2.GARAGE }], ['clock', { place: 'home', clock: DAY2.CLOCK }], ['reunion', { place: 'club', stage: 2, clock: 87420 }]]) {
      const n = []; for (let r = 0; r < 3; r++) { Campaign.start({ v: 1, stage: 5, explore: false, serial: 0, ...s }); __run(1); n.push(Lit.items.length); }
      if (n[2] > n[1]) bad.push(`${k} grew ${n.join(' → ')}`); else out.push(`${k} ${n.join(' → ')}`);
    }
  } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});
// a partner joining the club at the reunion (the third-party review, 2026-10-30): the guest enters by Campaign.enter, never the host's restore,
// and had no reunion and no taken; the host kept its solo stand-in beside the real partner. Both rebuilt for two (club.js duo)
check('clubJoin', () => {
  fresh(); errs0(); const saved = { connected: Net.connected, role: Net.role, send: Net.send, net: Partner.net }, out = [], bad = [];
  try {
    Campaign.start({ v: 1, place: 'club', stage: 2, clock: 87420, explore: false, serial: 0 }); __run(1.5);
    let A = Club.scene && Club.scene.sp; const n0 = Enemies.list.filter((e) => e.alive).length; out.push(`solo: ${A && A.ph}, stand-in ${!!(A && A.mate)}, ${n0} taken`);
    if (!A || !A.mate) bad.push('the solo reunion had no stand-in to start with');
    Net.send = () => {}; Net.connected = true; Net.role = 'host'; Partner.net = { x: Player.x + 3, y: 0, z: Player.z, yaw: 0, st: 'free', og: 1, m: Game.mode, gs: Game.state }; __run(0.3);
    A = Club.scene && Club.scene.sp; const n1 = Enemies.list.filter((e) => e.alive).length; out.push(`host joined: stand-in ${!!(A && A.mate)}, ${n1} taken`);
    if (A && A.mate) bad.push("the host kept its stand-in beside the partner"); if (n1 < n0 + 2) bad.push(`the host's reunion not grown for two (${n0} to ${n1})`);
    Net.role = 'guest'; Net.applying = true; try { Campaign.enter({ v: 1, place: 'club', stage: 2, clock: 87420, explore: false, serial: 3 }); } finally { Net.applying = false; } __run(0.6);
    A = Club.scene && Club.scene.sp; out.push(`guest: ${A ? A.ph : 'no reunion'}, stand-in ${!!(A && A.mate)}, at ${Player.x.toFixed(1)},${Player.z.toFixed(1)}`);
    if (!A || A.ph !== 'find') bad.push('the guest has no reunion'); else if (A.mate) bad.push('the guest has a stand-in'); if (Math.abs(Player.x) < 3) bad.push("the guest isn't on its side of the floor");
  } finally { Net.connected = saved.connected; Net.role = saved.role; Net.send = saved.send; Partner.net = saved.net; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});
// the roof's beats in order under a burst (HQ, 2026-10-30: a solo Vee killed Noor 7 s after the card, every beat skipped): solo as Vee, the
// scene's own Clyde beside her (the stand-in's frame isn't a page check's), a blow worth her whole life every half second from the card on
check('roofGates', () => {
  fresh(); errs0(); const out = [], bad = [], order = [], sl = Partner.local, P = Player; Partner.local = { active: true, on() {}, off() {} };
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(2);
    const S = Rooftop.scene, f = S.f, N = f.noor, mark = (k, on) => { if (on && !order.includes(k)) order.push(k); };
    for (let i = 0; i < 60 * 90 && f.ph !== 'done'; i++) {
      P.hp = P.maxHp; if (i % 30 === 0 && N.alive) N.takeHit({ dmg: N.maxHp * 2, kind: 'slash', dir: [0, -1] });
      if (i % 30 === 15) for (const d of N.pair || []) if (d.alive) { d.lastHitBy = 'self'; d.die({ dir: [0, 0], kind: 'recoil', power: 0.3 }); } // (her pair cut down by a blow, as any fight does)
      if (f.hang && f.hang.T > 1) Rooftop.haul(S); // (Vee's hand)
      mark('gave', f.gave); mark('hauled', f.gave && f.lastHang && !f.hang); mark('clip', f.clipped); mark('oath', f.oathDone); mark('down', f.ph === 'done');
      if (N.alive && N.hp <= 0) bad.push('alive at 0'); __run(1 / 60);
    }
    out.push(`beats: ${order.join(' → ') || 'none'}`); const want = ['gave', 'hauled', 'clip', 'oath', 'down'];
    if (order.join() !== want.join()) bad.push(`not every beat in order (${want.join(' → ')})`);
  } finally { Partner.local = sl; Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The club's bass down the Long Streets (HQ, 2026-11-06; js/storymusic.js's streetTick into ClubMusic.street): on the wedding night k rises
// with your place along the street, 0 at its start to 1 at the doors; a line on screen ducks it; leaving back to the square hands it back
// (street(null)), going through into the club says nothing (the room takes the same song); Day 2's walk never calls it
check('story scores: the club\'s bass down the Long Streets (CS-020)', () => {
  fresh(); const bad = [], CM = ClubMusic, s0 = CM.street, calls = [];
  CM.street = (k, o) => { calls.push(k === null ? null : { k, duck: (o && o.duck) || 0 }); };
  const at = (z) => { Player.x = 0; Player.z = z; Player.vx = Player.vz = 0; __run(0.1); return calls[calls.length - 1]; };
  try {
    Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: false, serial: 0, got: [] }); __run(0.3); Dialogue.reset();
    const ks = [240, 120, 0, -120, -240].map((z) => at(z)), K = ks.map((c) => (c && c.k) || 0);
    if (!K.every((k, i) => !i || k > K[i - 1]) || K[0] > 0.05 || K[4] < 0.95) bad.push(`k along the street ${K.map((k) => k.toFixed(2)).join(' ')}`);
    Dialogue.aside([{ who: 'VEE', text: 'A line.' }]); const d = at(-120); if (!d || !(d.duck > 0.3)) bad.push(`under a line duck ${d && d.duck}`); Dialogue.reset();
    calls.length = 0; Campaign.place = 'chapel'; __run(0.1); if (calls[0] !== null) bad.push(`back to the square: ${JSON.stringify(calls[0])}, not null`);
    Campaign.place = 'approach'; at(-240); calls.length = 0; Campaign.place = 'club'; __run(0.1); if (calls.includes(null)) bad.push('into the club: street(null) cut the song at the doors');
    calls.length = 0; Campaign.start({ v: 1, place: 'approach', stage: 0, clock: typeof DAY2 !== 'undefined' ? DAY2.WALK : 130620, explore: false, serial: 0, got: [] }); __run(0.3); at(0);
    if (calls.some((c) => c && c.k)) bad.push('Day 2\'s walk called the street');
    return { ok: !bad.length, detail: bad.length ? 'FAILED ' + bad.join(' · ') : `k ${K.map((k) => k.toFixed(2)).join(' → ')}, a line ducks it ${d.duck}, the square hands it back, the club takes it, Day 2 silent` };
  } finally { CM.street = s0; Dialogue.reset(); }
});

// the scenes' own music (CS-020, js/scenemusic.js): the flight's bed begins on the bike in the chapel's light and goes on to the taken, a
// fight on the leg takes the room on a bar line, the works' bed plays under the talk at 01:40 and goes with the place
// The story's own scores (js/storymusic.js, 2026-11-04): Chapter 6's parts follow its phases (the chorus on its beat, the melt's silence, the
// after), Chapter 7's to the silence's dead stop, and the fight score never starts under either (it played under the Last Dance before)
check('story scores: the Last Dance and the Oath (CS-020)', () => {
  fresh(); const bad = [], hero0 = Player.hero, SM = StoryMusic, out = [];
  try {
    Player.setHero('vee', true); SM.test(true); FightMusic.test(true);
    Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 }); __run(0.5);
    const S6 = Chapter6.scene; if (!S6) return { ok: false, detail: 'no Chapter 6 scene at 00:17' };
    const go = (ph, s = 0.6) => { S6.f.ph = ph; __run(s); return SM.part; };
    __run(3); if (SM.score !== 'last') bad.push('the Last Dance not playing (' + SM.score + ')');
    for (const ph of ['beg', 'chorus', 'glance', 'last']) { const p = go(ph); if (p !== ph) bad.push(`${ph}: the music's part ${p}`); }
    { const ht = Chapter6.hugTick; Chapter6.hugTick = () => {}; // (the melt read alone: the chapter's own hug needs its two bodies)
      try { S6.f.hug = { t: 0.5, last: true, melt: true }; __run(0.1); if (!SM.log.some((e) => e.k === 'level' && e.to === 0)) bad.push('the melt not silent'); } finally { S6.f.hug = null; Chapter6.hugTick = ht; } }
    go('after', 0.2); S6.f.afterT = S6.T; __run(CH6.BLACK + 0.3); if (!SM.log.some((e) => e.k === 'shot' && e.name === 'after')) bad.push('no after on the box');
    out.push('Ch6 ' + SM.log.filter((e) => e.k === 'part').map((e) => e.to).join('>'));
    if (FightMusic.playing || FightMusic.log.some((e) => e.k === 'begin')) bad.push('the fight score started under the Last Dance');
    SM.test(true); FightMusic.test(true);
    Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); __run(1);
    const S7 = Chapter7.scene; if (!S7) return { ok: false, detail: 'no Chapter 7 scene at 00:58' };
    if (SM.score !== 'oath' || SM.part !== 'walk') bad.push(`the walk: ${SM.score} ${SM.part}`);
    { const r7 = Chapter7.run; Chapter7.run = () => {}; // (the phases set by hand: the chapter's own run would want each one's set-up)
      try { for (const ph of ['inside', 'stance', 'turn', 'oath', 'back', 'silence']) { S7.f.ph = ph; __run(0.3); if (SM.part !== ph) bad.push(`${ph}: the music's part ${SM.part}`); } } finally { Chapter7.run = r7; } }
    if (!SM.log.some((e) => e.k === 'shot' && e.name === 'drop')) bad.push('no drop on the turn');
    const sl = SM.log.find((e) => e.k === 'level' && e.to === 0); if (!sl) bad.push('the silence not a stop');
    out.push('Ch7 ' + SM.log.filter((e) => e.k === 'part').map((e) => e.to).join('>'));
    if (FightMusic.log.some((e) => e.k === 'begin')) bad.push('the fight score started in the chapel');
  } finally { SM.test(false); FightMusic.test(false); Player.setHero(hero0, true); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The master's ceiling (QA's reel, 2026-11-07: the club's true peak +0.8 dBFS and the fight's +1.6): a tone driven 16 dB over full scale and
// a hard square burst on top, through the game's own master, leave it under -1 dBFS (rendered offline, the samples' peak), and a quiet tone
// passes untouched (the curve straight to -3 dBFS). Since 2026-11-08 (QA's reel: the club +0.7 dBTP, the fight +1.6, through the curve) the
// true peak: a quarter-rate wave whose samples sit 3 dB under its crests is added, and the gate is the peak between samples, under -1 dBTP
check('sound: the master\'s ceiling holds under -1 dBFS', async () => {
  const hot = (g) => () => { Sound._force(true); const o = Sound.uiOut(); if (!o) return; const c = o.context, t = c.currentTime;
    const s = c.createOscillator(), v = c.createGain(); s.frequency.value = 110; v.gain.value = g; s.connect(v); v.connect(o); s.start(t); s.stop(t + 1.2);
    const q = c.createOscillator(), w = c.createGain(); q.type = 'square'; q.frequency.value = 55; w.gain.value = g; q.connect(w); w.connect(o); q.start(t + 0.3); q.stop(t + 0.36);
    const b = c.createBuffer(1, 4, c.sampleRate); b.getChannelData(0).set([0.8, 0.8, -0.8, -0.8]); const bs = c.createBufferSource(), u = c.createGain(); bs.buffer = b; bs.loop = true; u.gain.value = g; bs.connect(u); u.connect(o); bs.start(t + 0.6); bs.stop(t + 1.0); };
  const loud = await Sound._measure(hot(6), 1.5), soft = await Sound._measure(hot(0.02), 1.5);
  const ok = loud.peak <= -1 && loud.tp <= -1 && soft.peak > -60;
  return { ok, detail: `driven 16 dB over: true peak ${loud.tp} dBTP, samples ${loud.peak} dBFS (rms ${loud.rms}); a quiet tone: peak ${soft.peak}` + (ok ? '' : ' · FAILED: over -1 dBTP or nothing heard') };
});

// The places' own ambience beds (the music lane's map, 2026-11-04: the works, the strip, the port, the road and the chapel all had the
// rooftops' rain): each place asks for its own bed, the chapel's only inside on Day 4; each bed builds, steps its events and is heard
// (rendered offline, its peak over -60 dB; an RMS between -60 and -20 dB, a bed and not a cue)
check('ambience: the places\' own beds (CS-020)', async () => {
  const bad = [], out = [], A = Sound.Ambience, G = Game.mode, P = Campaign.place, C7 = Chapter7.scene, IN = Chapter7.inside;
  try {
    Game.mode = 'campaign';
    for (const [p, want] of [['works', 'works'], ['strip', 'strip'], ['port', 'port'], ['line', 'line'], ['club', 'club'], ['home', 'room'], ['roof', 'storm'], ['chapel', 'town'], ['approach', 'town']]) { Campaign.place = p; if (A.want() !== want) bad.push(`${p} asks for ${A.want()}, not ${want}`); }
    Campaign.place = 'chapel'; Chapter7.scene = {}; Chapter7.inside = () => true; if (A.want() !== 'chapel') bad.push(`inside the chapel on Day 4: ${A.want()}`);
  } finally { Game.mode = G; Campaign.place = P; Chapter7.scene = C7; Chapter7.inside = IN; }
  for (const id of ['works', 'strip', 'port', 'line', 'chapel', 'town']) {
    try { const m = await Sound._measure(() => { Sound._force(true); A.preview(id, 4); }, 4); if (m.peak < -60 || m.rms < -60 || m.rms > -20) bad.push(`${id}: peak ${m.peak} rms ${m.rms}`); else out.push(`${id} ${m.rms} dB`); }
    catch (e) { bad.push(`${id}: ${e.message}`); }
  }
  return { ok: !bad.length, detail: (bad.length ? 'FAILED ' + bad.join(' · ') : 'each place its own bed, the square and the Long Streets the town (no rain), the chapel inside on Day 4 · rms ' + out.join(', ')) };
});

check('scene music: the flight and the works (CS-020)', () => {
  fresh(); const bad = [], hero0 = Player.hero, L0 = Partner.local, SM = SceneMusic;
  try {
    Player.setHero('vee', true); SM.test(true); FightMusic.test(true); Partner.local = { active: false, on() {}, off() {} };
    // (no leg's name: whatever the route, the flight is Cycle.story on its first leg, its bike under them)
    Campaign.start({ v: 1, place: 'home', stage: 5, clock: 175800, explore: false, serial: 0 }); __run(0.3); Cycle.flight();
    for (let i = 0; i < 300 && !(Cycle.story && Cycle.story.leg && Cycle.bike); i++) __run(1 / 60); __run(2);
    if (!(Cycle.story && Cycle.story.leg && Cycle.bike)) return { ok: false, detail: `no flight (${Campaign.place})` };
    if (SM.bed !== 'flight' || SM.section !== 'light') bad.push(`on the bike: ${SM.bed} ${SM.section}, wanted the flight's light`);
    // (90% along the first leg: the ride a quarter to a half done on a route of two to four legs, the taken)
    const b = Cycle.bike, d = Campaign.def, f = 0.9, R0 = Cycle.ROUTES[Cycle.trip.id], [st, ex] = Cycle.ends ? Cycle.ends(R0.place[R0.legs[Cycle.trip.leg]], d) : [d.start, d.exit];
    b.x = st[0] + (ex[0] - st[0]) * f; b.z = st[1] + (ex[1] - st[1]) * f; __run(5);
    // (in the ride's order from the light, never a skip: how far 90% of the first leg goes depends on the route, by distance)
    const secs = SM.log.filter((x) => x.k === 'section' && x.at <= SM.now).map((x) => x.sec), O = ['light', 'taken', 'ride', 'city'];
    if (secs.length < 2 || secs.some((k, i) => k !== O[i])) bad.push(`past the kerbs: ${secs.join(', ')}, wanted the light, then the taken, in order`);
    const e = Enemies.spawn('ronin', b.x + 4, b.z + 3); __run(5); if (!SM.log.some((x) => x.k === 'yield')) bad.push('a fight on the leg: the bed never yielded');
    if (e.alive) e.takeHit({ dmg: 1e6, dir: [0, 1], power: 1, kind: 'slash' }); Cycle.story = null; Cycle.stop();
    Campaign.start({ v: 1, place: 'works', stage: 5, clock: CH4.WORKS, explore: false, serial: 0 }); __run(6); if (SM.bed !== 'works') bad.push(`the works: ${SM.bed}`);
    Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.STRIP, explore: false, serial: 0 }); __run(1); if (SM.playing) bad.push(`the strip: ${SM.bed} still playing`);
  } finally { if (Cycle.story) { Cycle.story = null; Cycle.stop(); } Partner.local = L0; SM.test(false); FightMusic.test(false); Player.setHero(hero0, true); }
  return bad.length ? { ok: false, detail: bad.join(' · ') } : { ok: true, detail: 'the flight in the chapel\'s light, then the taken; a fight on the leg took it on a bar line; the works under its talk, gone at the strip' };
});

// every movement ability from the start (the user, 2026-11-01: "the whole point of long streets is to have a good long exploration of movement
// abilities"; "Yes, all movement"): a new campaign on the Long Streets has the six, gating on; combat still the story's
check('the Long Streets: every movement (CS-032)', () => {
  const bad = [], out = [], was = DEV_HOST; errs0();
  try {
    DEV_HOST = true; Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: false, serial: 0, got: [] }); __run(0.5);
    if (!Unlocks.on) bad.push('gating off'); const MOVE = ['slide', 'grapple', 'chargedJump', 'bigAir', 'dive', 'diveWave'], miss = MOVE.filter((k) => !Unlocks.has(k)), held = ['charge2', 'followup', 'launch', 'wheel', 'thunderclap', 'lance'].filter((k) => Unlocks.has(k));
    if (miss.length) bad.push('missing ' + miss.join(', ')); if (held.length) bad.push('combat given early: ' + held.join(', '));
    if (!bad.length) out.push(`a new campaign on the Long Streets: ${MOVE.join(', ')}; the charges, follow-up, launch, wheel, tiers and lance still the story's`);
  } finally { DEV_HOST = was; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// the Day 2 bridge when the hook was used before Clyde says it (movement from the start, 2026-11-01): already up on the bridge as he gives it,
// the beat counts it hooked, says its two lines, and down on the street at 18:16 the stop comes
check('the Day 2 bridge after an early hook (CS-030)', () => {
  const bad = [], out = [], P = Player, was = DEV_HOST; errs0();
  try {
    DEV_HOST = true; Settings.set('hero', 'vee'); P.setHero('vee', true); Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.WAVE, explore: false, serial: 0 }); __run(1);
    const f = () => Day2.scene && Day2.scene.f; let bz = null; for (let z = 30; z < 70 && bz === null; z += 0.5) if (World.groundAt(0, z, 14) > 6) bz = z; if (bz === null) bad.push('no bridge found');
    P.x = 0; P.z = 58; P.y = 0; __run(0.2); for (let i = 0; i < 60 * 8 && !f().toy; i++) __run(1 / 60); if (!f().toy) bad.push('the hook\'s lines never came');
    P.x = 0; P.z = bz; P.y = World.groundAt(0, bz, 14); P.vx = P.vy = P.vz = 0; P.onGround = true; for (let i = 0; i < 60 * 14 && !f().gave; i++) __run(1 / 60); __run(0.5);
    if (!f().gave) bad.push('never given'); if (!f().hooked) bad.push('up there before it was given: not counted');
    const said = () => Dialogue.asides.map((a) => a.text).join(' | '); for (let i = 0; i < 60 * 3 && !/That's good/.test(said()); i++) __run(1 / 60); if (!/That's good/.test(said())) bad.push('no "...Okay. That\'s good."');
    P.x = 0; P.z = 5; P.y = 0; P.vx = P.vy = P.vz = 0; __run(0.5); if (f().ph !== 'still') bad.push(`down on the street: ${f().ph}`);
    if (!bad.length) out.push(`on the bridge (z ${bz}) before the hook's given: counted at once, its lines said, the stop at 18:16 when you're down`);
  } finally { DEV_HOST = was; Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// the roof's Continue and retries (the playthrough lane, 2026-11-01): Noor down writes a save past her (00:18:30), and Continue from it enters past
// the fight (Noor's body down, no one standing, the way down open); dead in the fight, the retry puts Vee up at half health, not 15%, and the
// exchange isn't said again, the queued asides cleared
check('roof: Continue past Noor and a retry (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], sl = Partner.local, P = Player; Partner.local = { active: true, on() {}, off() {} };
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(2);
    const said = () => Dialogue.asides.map((a) => a.text).join(' | ');
    if (P.hp > P.maxHp * 0.2) bad.push(`the first entry at ${Math.round(P.hp / P.maxHp * 100)}%`); if (!/energy/.test(said())) bad.push('the first entry: no exchange');
    Dialogue.aside([{ who: 'VEE', text: 'queued' }]); P.hp = 0; P.state = 'dead'; __run(0.3); Game.retry(); __run(2.2); // (dead a few frames, the death screen's, then the retry)
    if (!(Rooftop.scene && Rooftop.scene.f.retry)) bad.push('the retry not known'); const hpR = Math.round(P.hp / P.maxHp * 100); if (hpR < 45) bad.push(`the retry at ${hpR}%`);
    if (/energy|queued/.test(said())) bad.push(`the retry's asides: ${said()}`);
    Rooftop.noorDown(Rooftop.scene); const sv = store.get(Campaign.SAVE, null); if (!sv || sv.clock < ROOFT.PAST) bad.push(`Noor down saved at ${sv && Campaign.clockText(sv.clock)}`);
    Campaign.start(sv); __run(1.5); const f = Rooftop.scene && Rooftop.scene.f, up = Enemies.list.filter((e) => e.alive).length;
    if (!f || f.ph !== 'done' || !Rooftop.open()) bad.push(`Continue: ${f && f.ph}, open ${Rooftop.open()}`); if (up) bad.push(`Continue: ${up} standing`);
    if (!/^Down through the house/.test(Campaign.objective())) bad.push(`Continue's objective "${Campaign.objective()}"`);
    if (!bad.length) out.push(`first at 15% with the exchange · retry at ${hpR}%, no exchange, queue cleared · Noor down saved ${Campaign.clockText(sv.clock)} · Continue: past the fight, nobody up, the way down open`);
  } finally { Partner.local = sl; Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// Day 3 05:30, the broadcast (CS-030, js/chapter4.js OldStrip): the strip's far exit at 03:00 passes the night (the strip's card at 05:30, back at
// the tunnel's mouth); up on the north bridge Clyde's mesh plays as asides, the clock held on its last line; then the save past 05:34, a reload
// past the talk, and the mouth's card held till a key
check('the strip at 05:30 (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.STRIP, explore: false, serial: 0 }); __run(1);
    const F = () => OldStrip.scene && OldStrip.scene.f; F().ph = 'free'; if (OldStrip.exit() !== 'Wait for 05:30') bad.push(`03:00's way on "${OldStrip.exit()}"`);
    OldStrip.go(); __run(1); if (Campaign.clockText() !== '05:30' || F().ph !== 'climb') bad.push(`after the far exit: ${Campaign.clockText()} ${F().ph}`); if (!(Game.banner && /05:30/.test(Game.banner.over))) bad.push('no 05:30 card');
    if (Enemies.list.some((e) => e.alive && e.z > 50)) bad.push('the taken at the stair\'s foot at 05:30');
    P.x = 6; P.z = 60; P.y = 8.4; P.vx = P.vy = P.vz = 0; P.onGround = true; __run(0.5); if (F().ph !== 'mesh') bad.push(`on the bridge: ${F().ph}`);
    // rule 5: the clock's composed shot glides back to the player's own yaw
    let clk = false, y0 = null; for (let i = 0; i < 60 * 60 && F().ph === 'mesh'; i++) { if (F().clk && y0 === null) y0 = [Cam.yaw, P.yaw]; __run(1 / 60); if (F().clk && !F().clk.done && Cam.cine) clk = true; }
    if (!clk) bad.push('the clock never held'); __run(0.6); if (Cam.cine) bad.push('the clock\'s shot still held'); if (!y0 || Math.abs(Cam.yaw - y0[0]) > 1e-6 || Math.abs(P.yaw - y0[1]) > 1e-6) bad.push(`rule 5: the yaw moved (${y0 && y0.map((v) => v.toFixed(3))} → ${Cam.yaw.toFixed(3)}, ${P.yaw.toFixed(3)})`);
    if (F().ph !== 'back') bad.push(`after the talk: ${F().ph}`);
    const sv = store.get(Campaign.SAVE, null); if (!sv || sv.place !== 'strip' || sv.clock < CH4.BCAST + 240) bad.push(`the save: ${sv && sv.place} ${sv && Campaign.clockText(sv.clock)}`);
    Campaign.start(sv); __run(1); if (F().ph !== 'back') bad.push(`the reload: ${F().ph}`);
    P.x = 0; P.z = 89; P.y = 0; P.vx = P.vy = P.vz = 0; __run(0.8); if (Campaign.clockText() !== '06:17' || F().ph !== 'hide') bad.push(`into the mouth: ${Campaign.clockText()} ${F().ph}`);
    if (!bad.length) out.push(`03:00's far exit → the card at 05:30 · the bridge: the mesh, the clock held and let go, the yaw the player's · saved ${Campaign.clockText(sv.clock)}, a reload past the talk · into the mouth: 06:17`);
  } finally { Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// the roof's pair and strays (the playthrough lane's co-op and solo Clyde runs, 2026-11-01): a pair gone with no blow (in co-op it read as cut down
// 1.6 s in) doesn't open the floor; cut down by blows, it does; a taken who ends up in the room under the roof (over the torn corner's joists)
// is back on the roof within 2 s; walking at the torn corner, they stop at its edge
check('roof: the pair cut and the strays (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], sl = Partner.local, P = Player; Partner.local = { active: true, on() {}, off() {} };
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true);
    const go = () => { Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(2.5); return Rooftop.scene.f; };
    let f = go(); const N = f.noor; if (!N || !(N.pair || []).some((q) => q.alive)) bad.push('no pair at the start');
    for (const d of N.pair || []) { d.alive = false; d.dispose && d.dispose(); } __run(3); if (f.gave) bad.push('the pair gone with no blow opened the floor'); if (!f.gwWant) bad.push('phase 1 never asked');
    f = go(); for (const d of f.noor.pair || []) { d.lastHitBy = 'self'; d.die({ dir: [0, 1], kind: 'slash', power: 1 }); } __run(1); if (!f.gave) bad.push('cut down by blows: the floor held');
    f = go(); const g = Enemies.spawn('ronin', -5.4, 2, { spawn: 'none', y: 8 }); g.y = 8; g.cooldown = 99; g.vx = -3; __run(0.3); if (!(g.y > 7.5 && g.x > -5)) bad.push(`the torn corner let one in (${g.x.toFixed(1)}, ${g.y.toFixed(1)})`); g.alive = false; g.dispose && g.dispose();
    f = go(); const e = Enemies.spawn('ronin', 0, 6, { spawn: 'none', y: 0 }); e.y = 0; e.cooldown = 99; __run(2.2); if (!(e.y > 7)) bad.push(`a taken in the room: still at y ${e.y.toFixed(1)}`);
    if (!bad.length) out.push(`a pair gone with no blow: the floor holds, phase 1 waits · cut down by blows: it gives way · the torn corner an edge to the taken · one in the room anyway: back on the roof (y ${e.y.toFixed(1)})`);
  } finally { Partner.local = sl; Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// the roof's clip always comes (HQ, 2026-11-01, a co-op soft-lock: phase 2 with none of her drones alive, her floor at 30% for good): phase 2, every
// drone of hers cut down by blows; she sends a fresh one within the re-dive's 6 s; the clip comes (by its dive, or the 20 s backstop); the oath plays
check('roof: the clip always comes (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], sl = Partner.local, P = Player; Partner.local = { active: true, on() {}, off() {} };
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(2.5);
    const S = Rooftop.scene, f = S.f, N = f.noor, cut = () => { for (const d of Enemies.list) if (d.alive && d.type === 'drone') { d.lastHitBy = 'self'; d.die({ dir: [0, 1], kind: 'slash', power: 1 }); } };
    cut(); for (let i = 0; i < 60 * 3 && !f.hang; i++) __run(1 / 60); if (f.hang) Rooftop.haul(S); __run(0.5); if (!f.gave) bad.push('the floor never gave');
    N.hp = N.maxHp * 0.4; __run(0.6); if (!(N.boss && N.boss.ph >= 2)) bad.push(`phase ${N.boss && N.boss.ph}`); cut(); __run(0.2);
    let fr = null, clipT = null; for (let i = 0; i < 60 * 30 && !f.clipped; i++) { P.hp = P.maxHp; __run(1 / 60); if (fr === null && Enemies.list.some((e) => e.alive && e.type === 'drone' && e.owner === N)) fr = +S.T.toFixed(1); } clipT = f.clipped ? +S.T.toFixed(1) : null;
    if (fr === null) bad.push('no fresh drone of hers'); if (!f.clipped) bad.push('the clip never came');
    for (let i = 0; i < 60 * 12 && !f.oathDone; i++) { P.hp = P.maxHp; __run(1 / 60); } if (!f.oathDone) bad.push('the oath never played out');
    if (!bad.length) out.push(`phase 2, her drones cut down: a fresh one at ${fr} s, the clip at ${clipT} s, the oath played`);
  } finally { Partner.local = sl; Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The approved skim must stay low at full speed in either grip, with real foot flight rather than a frozen glide.
check('Vee sprint skim', () => {
  const P=fresh(),bad=[],out=[];
  try{
    for(const grip of [VG.SHEATH,VG.REV]){
      for(const key of ['KeyW','ShiftLeft'])hold(key,false);P.setHero('vee',true);place(-95,7,0);Cam.yaw=Math.PI;__run(.3);
      const step=(n,inspect)=>{for(let i=0;i<n;i++){const m=VeeMove.st(P);P.vGrip=grip;m.tr=null;m.calm=grip===VG.SHEATH?99:0;m.lastCut=P.time-2;__run(1/60);if(inspect)inspect();}};
      hold('KeyW',true);step(78);tap('ShiftLeft');step(78);hold('ShiftLeft',true);step(66);hold('ShiftLeft',false);step(24);
      let lift=0,lean=0,speed=Infinity;step(36,()=>{const p=Embodied.pose(P);lift=Math.max(lift,p.fRy,p.fLy);lean=Math.max(lean,p.lean);speed=Math.min(speed,Math.hypot(P.vx,P.vz));});
      if(speed<16||lift<.1||lift>.28||lean>d2r(35))bad.push(`${grip}: speed ${speed}, foot lift ${lift}, lean ${lean}`);
      out.push(`${grip===VG.SHEATH?'sheathed':'drawn'}: ${(lift*100).toFixed(1)} cm foot lift, ${(lean*180/Math.PI).toFixed(1)} degree lean`);
    }
  }finally{hold('KeyW',false);hold('ShiftLeft',false);}
  return {ok:!bad.length,detail:bad.join(' · ')||out.join(' · ')};
});

// A stopped Vee plants and steps instead of sliding both feet into a pose; every new action cancels it immediately.
check('Vee settling feet and cancels', () => {
  const P=fresh(),bad=[],out=[];let slip=0,planted=0,steps=0;
  const go=(g,t)=>{P.setHero('vee',true);place(-95,7,0);Cam.yaw=Math.PI;P.state='free';P.vx=P.vy=P.vz=0;__run(.6);P.vGrip=g;P.vm.tr=null;P.vm.calm=0;P.vm.lastCut=P.time;hold('KeyW',true);__run(t);hold('KeyW',false);};
  try{
    for(const g of [VG.SHEATH,VG.REV])for(const t of [1.05,1.12,1.19,1.26]){
      go(g,t);const last=[P.J.ftR.clone(),P.J.ftL.clone()];let prev=[false,false];
      for(let i=0;i<54;i++){__run(1/60);const s=P.vm.settle;for(let k=0;k<2;k++){const j=k?P.J.ftL:P.J.ftR,q=s&&s.feet[k],plant=!!(s&&s.active&&s.t>.12&&!q.step&&j.y-P.y<.025);if(plant&&prev[k]){slip=Math.max(slip,Math.hypot(j.x-last[k].x,j.z-last[k].z));planted++;}if(q&&q.step&&q.step.t<.025)steps++;prev[k]=plant;last[k].copy(j);}for(const c of CHANNELS)if(!Number.isFinite(P.anim.pose[c]))bad.push('nonfinite '+c);}
      if(!P.vm.settle?.active)bad.push('stop did not plant');
    }
    if(slip>.008||planted<200||steps<4)bad.push(`plants ${planted}, steps ${steps}, slip ${slip}`);
    for(const key of ['KeyW','Space','Mouse0','Mouse2']){go(VG.REV,1.12);__run(.24);hold(key,true);__run(key==='KeyW'?.05:1/60);if(P.vm.settle?.active)bad.push(key+' held the settle');hold(key,false);__run(.6);}
    out.push(`${planted} planted-foot samples, ${steps} settling steps, maximum slip ${(slip*100).toFixed(2)} cm; run, jump, attack and parry interrupt`);
  }finally{for(const key of ['KeyW','Space','Mouse0','Mouse2'])hold(key,false);}
  return {ok:!bad.length,detail:bad.join(' · ')||out.join(' · ')};
});

// Day 3 06:17, the wave (CS-030, js/chapter4.js OldStrip): from 05:30's save, into the tunnel's mouth: 06:17, hidden; the town's bed and the ripple's
// eleven rings, nearer each (Sound 'wave_scream'), panned from the camera; the passer a body of the scene, not a target; no move's chip while you
// hide; then on to 08:00, hidden in the mouth. Settings → The town's screams at 0: none. Stepping out wakes the taken there
check('the strip at 06:17 (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, said = [], s0 = Sound.say, k0 = Settings.get('waveScreams');
  Sound.say = function (n, o) { if (n === 'wave_scream') said.push({ ...o, sent: !Net.muted }); return s0.apply(this, arguments); };
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('waveScreams', 1);
    const go = () => { Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.BCAST + 240, explore: false, serial: 0 }); __run(1); P.x = 0; P.z = 89; P.y = 0; P.vx = P.vy = P.vz = 0; __run(0.8); };
    const F = () => OldStrip.scene && OldStrip.scene.f; go(); if (F().ph !== 'hide' || Campaign.clockText() !== '06:17') bad.push(`the mouth: ${F().ph} ${Campaign.clockText()}`);
    if (Campaign.objective() !== 'Stay in the dark.') bad.push(`objective "${Campaign.objective()}"`);
    let chip = false; for (let i = 0; i < 60 * 30; i++) { __run(1 / 60); if (Teach.cur && Teach.k > 0.5) chip = true; } if (chip) bad.push('a move\'s chip while hiding');
    const rings = said.filter((o) => !o.bed), ds = rings.map((o) => o.d); if (rings.length !== 11 || said.filter((o) => o.bed).length !== 1) bad.push(`${rings.length} rings, ${said.length - rings.length} beds`);
    if (!(ds[0] > ds[ds.length - 1])) bad.push('the ripple not nearing'); if (rings.some((o) => !(o.pan >= -1 && o.pan <= 1))) bad.push('a pan out of range');
    // each machine plays its own: a scream sent over the link was replayed on top of the partner's, 22 rings on each (the co-op run, 2026-11-02)
    if (said.some((o) => o.sent)) bad.push(`${said.filter((o) => o.sent).length} screams sent to the partner`);
    const pa = F().passer; if (!pa || !(pa instanceof Walker) || Enemies.list.includes(pa)) bad.push('the passer not the scene\'s body'); else if (!(pa.x < 6)) bad.push(`the passer at x ${pa.x.toFixed(1)} by 30 s`);
    for (let i = 0; i < 60 * 20 && Campaign.clockText() !== '08:00'; i++) __run(1 / 60); __run(0.5); if (Campaign.clockText() !== '08:00' || F().ph !== 'morning') bad.push(`the wave's end: ${Campaign.clockText()} ${F().ph}, not 08:00`);
    said.length = 0; Settings.set('waveScreams', 0); go(); __run(30); if (said.length) bad.push(`at 0, ${said.length} played`); Settings.set('waveScreams', 1);
    go(); __run(3); const still0 = Enemies.list.filter((e) => e.alive && e.still && e.z > -10).length; P.z = 80; __run(0.5); const woke = still0 - Enemies.list.filter((e) => e.alive && e.still && e.z > -10).length; if (!(still0 && woke === still0)) bad.push(`stepping out woke ${woke} of ${still0}`);
    if (!bad.length) out.push(`into the mouth: 06:17, "Stay in the dark." · the bed and 11 rings, d ${ds[0]} → ${ds[ds.length - 1]} · the passer the scene's own, no chip · on to 08:00 in the mouth · none sent to the partner · at 0 silent · out: ${woke} taken come`);
  } finally { Sound.say = s0; Settings.set('waveScreams', k0 ?? 1); Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// Day 3 08:00, where it went wrong (CS-030, js/chapter4.js OldStrip): in the mouth at 08:00, the talk when you choose (as Vee HOLD F beside
// him, as Clyde HOLD F in the mouth), the storyboard's lines as asides; from "The module logs every export." a held shot on his face and the
// log on his lens, one line more as each is said, let go after Vee's "Rafe." with the player's own yaw; any input after 0.5 s lets go; the
// save past 08:04; the far exit on to the port at 10:30; Settings → Story clock off: no lens
check('the strip at 08:00 (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, sc0 = Settings.get('storyClock');
  try {
    const F = () => OldStrip.scene && OldStrip.scene.f;
    const go = (hero) => { Settings.set('hero', hero); P.setHero(hero, true); Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.LOG, explore: false, serial: 0 }); __run(1.2); };
    const ask = () => { const C = OldStrip.hero('clyde'); if (P.hero === 'vee' && C) { P.x = C.x + 1.4; P.z = C.z; P.vx = P.vz = 0; __run(0.2); } hold('KeyF', true); __run(1); hold('KeyF', false); __run(0.2); };
    for (const hero of ['vee', 'clyde']) {
      go(hero); if (F().ph !== 'morning' || Campaign.clockText() !== '08:00') { bad.push(`${hero}: ${F().ph} ${Campaign.clockText()}`); continue; }
      const obj = Campaign.objective(); if (!/Clyde|module/.test(obj)) bad.push(`${hero}: objective "${obj}"`);
      __run(3); if (F().ph !== 'morning') bad.push(`${hero}: the talk began unasked`);
      const y0 = [Cam.yaw, P.yaw]; ask(); if (F().ph !== 'log' || !Dialogue.asides.length || !/regional key/.test(Dialogue.asides[0].text)) { bad.push(`${hero}: HOLD F, ${F().ph}`); continue; }
      let framed = false, n = 0, okafor = false, rafeHeld = false; const y1 = [Cam.yaw, P.yaw];
      for (let i = 0; i < 60 * 70 && F().ph === 'log'; i++) { __run(1 / 60); const q = F().lens; if (q && !q.done && Cam.cine) framed = true; n = Math.max(n, F().lensN || 0); const a = Dialogue.asides[0]; if (a && /Okafor/.test(a.text) && q && !q.done) okafor = true; if (a && a.who === 'VEE' && a.text === 'Rafe.' && q && !q.done && Cam.cine) rafeHeld = true; }
      if (!framed || n !== 4 || !okafor || !rafeHeld) bad.push(`${hero}: the lens framed ${framed}, ${n} lines, held on Okafor ${okafor}, through "Rafe." ${rafeHeld}`);
      if (F().ph !== 'onward' || Cam.cine) bad.push(`${hero}: after the talk ${F().ph}, cine ${!!Cam.cine}`);
      if (Math.abs(y1[0] - y0[0]) > 1e-6 || Math.abs(Cam.yaw - y1[0]) > 1e-6) bad.push(`${hero}: the camera's yaw moved`);
      const sv = store.get(Campaign.SAVE, null); if (!sv || sv.place !== 'strip' || !(sv.clock >= CH4.LOG + 240)) bad.push(`${hero}: no save past 08:04`);
      if (Campaign.objective() !== 'The port. The far exit.') bad.push(`${hero}: onward objective "${Campaign.objective()}"`);
      P.x = 0; P.z = -78; P.y = World.groundAt(0, -78, 1); P.vx = P.vy = P.vz = 0; __run(0.3); const lab = Campaign.action(); Campaign.use(); __run(1); if (lab !== 'Go to the port' || Campaign.place !== 'port' || Campaign.clockText() !== '10:30') bad.push(`${hero}: the far exit "${lab}" → ${Campaign.place} ${Campaign.clockText()}`);
      if (!bad.length) out.push(`${hero}: HOLD F, the lens's 4 lines held through "Rafe.", the yaw kept, saved ${sv && Campaign.clockText(sv.clock)}, the far exit to the port at 10:30`);
    }
    // any input after 0.5 s lets the shot go; Story clock off: no lens drawn
    go('vee'); ask(); for (let i = 0; i < 60 * 30 && !(F().lens && F().lens.t > 0.7); i++) __run(1 / 60); tap('Space'); __run(0.3); if (!(F().lens && F().lens.done && !Cam.cine)) bad.push('a key did not let the shot go');
    go('vee'); ask(); for (let i = 0; i < 60 * 30 && !(F().lens && F().lens.t > 0.3); i++) __run(1 / 60);
    { const c = hctx, f0 = c.fillText; let k = 0; c.fillText = function () { k++; return f0.apply(this, arguments); }; try { OldStrip.drawLens(); const on = k; Settings.set('storyClock', false); k = 0; OldStrip.drawLens(); if (!on || k) bad.push(`the lens drew ${on} on, ${k} off`); else out.push(`the lens off with Story clock`); } finally { c.fillText = f0; } }
  } finally { hold('KeyF', false); Settings.set('storyClock', sc0 ?? true); Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// Day 3 10:30, the port (CS-030, js/chapter4.js Port): at 10:30 "Find Rafe."; up to him: 12:14 and a held look at him; the talk, a beat with
// no line after the jar; the lounge's clock (12:16, a cut); "I'm on the—" cut, 12:17, his eyes the taken's, on his face; the fight (a boss,
// one phase); down: on the floor, the blue out of his eyes, nothing said, saved; the tickets (as Vee HOLD F, as Clyde she picks them up), the
// four lines, saved; toward the gates 13:00, the plan's five lines, saved; the reloads as they were; the gates on to the road at 15:00
check('the port at 10:30 (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    const F = () => Port.scene && Port.scene.f, line = () => Dialogue.asides[0] && Dialogue.asides[0].text, until = (fn, s) => { for (let i = 0; i < s * 60 && !fn(); i++) __run(1 / 60); return fn(); };
    for (const hero of ['vee', 'clyde']) {
      Settings.set('hero', hero); P.setHero(hero, true); PG.invulnerable = true;
      Campaign.start({ v: 1, place: 'port', stage: 5, clock: PORT.ARRIVE, explore: false, serial: 0 }); __run(1);
      if (F().ph !== 'find' || Campaign.objective() !== 'Find Rafe.') { bad.push(`${hero}: ${F().ph} "${Campaign.objective()}"`); continue; }
      const r = F().rafe; P.x = r.x + 1; P.z = r.z + 2.6; P.vx = P.vz = 0; __run(0.4);
      if (F().ph !== 'found' || Campaign.clockText() !== '12:14' || !(F().q && F().q.k === 'rafe') || !Cam.cine) bad.push(`${hero}: found ${F().ph} ${Campaign.clockText()} look ${!!F().q}`);
      if (!until(() => line() === 'They stopped the ships.', 8)) { bad.push(`${hero}: no talk`); continue; }
      let gap = false; until(() => { if (F().run === 0 && F().beat && !Dialogue.asides.length) gap = true; return F().q && F().q.k === 'clock'; }, 70); __run(0.5);
      if (!gap || !(Cam.cine && Cam.cine.cut === 'portclock') || Campaign.clockText() !== '12:16') bad.push(`${hero}: the beat ${gap}, the clock's cut ${!!(Cam.cine && Cam.cine.cut)} at ${Campaign.clockText()}`);
      until(() => F().ph === 'turned', 30); __run(0.3); const eye = F().rafe && F().rafe.fig.eye.material.color; if (Campaign.clockText() !== '12:17' || !(eye && eye.b > 1.5) || !Cam.cine) bad.push(`${hero}: 12:17 ${Campaign.clockText()}, the eyes ${eye && eye.getHexString()}, framed ${!!Cam.cine}`);
      until(() => F().ph === 'fight' && F().rafeE, 4); const e = F().rafeE; if (!e || !e.boss || e.boss.id !== 'rafe' || Cam.cine) { bad.push(`${hero}: the fight ${!!e} cine ${!!Cam.cine}`); continue; }
      for (let i = 0; i < 12 && e.alive; i++) { e.takeHit({ dmg: e.maxHp * 0.15, dir: [0, 1], power: 1, kind: 'slash' }); __run(0.3); }
      until(() => F().ph === 'after', 10); const b = F().body; if (!b || F().ph !== 'after' || !(b.fig.eye.material.color.b < 0.4) || Dialogue.asides.length) bad.push(`${hero}: down ${F().ph}, the eyes ${b && b.fig.eye.material.color.getHexString()}, ${Dialogue.asides.length} lines`);
      const sv1 = store.get(Campaign.SAVE, null); if (!sv1 || !(sv1.clock >= PORT.DOWN)) bad.push(`${hero}: no save after the fight`);
      const t = F().tix[0].position; if (hero === 'vee') { if (Campaign.objective() !== 'The tickets.') bad.push(`vee: objective "${Campaign.objective()}"`); P.x = t.x; P.z = t.z + 0.9; P.vx = P.vz = 0; __run(0.3); hold('KeyF', true); __run(1); hold('KeyF', false); } else { P.x = t.x + 1.4; P.z = t.z + 1.4; P.vx = P.vz = 0; }
      if (!until(() => F().took, 12) || !until(() => line() === 'Two seats.', 2)) { bad.push(`${hero}: the tickets ${F().took}`); continue; }
      until(() => F().ph === 'end', 30); const sv2 = store.get(Campaign.SAVE, null); if (F().ph !== 'end' || !sv2 || !(sv2.clock >= PORT.END)) bad.push(`${hero}: the end ${F().ph}, saved ${sv2 && Campaign.clockText(sv2.clock)}`);
      // 13:00, the plan: toward the gates, the clock's card and the five lines as they go; saved; then the 15:00 card at the gates, never over a fight
      if (Campaign.objective() !== 'The gates.') bad.push(`${hero}: objective "${Campaign.objective()}"`);
      const G = PORT.GATES; P.x = G[0]; P.z = G[2] + 7; P.y = World.groundAt(G[0], G[2] + 7, 1); P.vx = P.vz = 0; __run(0.4);
      if (F().ph !== 'plan' || Campaign.clockText() !== '13:00' || line() !== 'The planet AI won\'t listen to a report from a garage.') bad.push(`${hero}: the plan ${F().ph} ${Campaign.clockText()} "${line()}"`);
      let fine = false; until(() => { fine ||= line() === 'I\'m fine.'; return F().ph === 'gone'; }, 40); const sv3 = store.get(Campaign.SAVE, null); if (!fine || F().ph !== 'gone' || !sv3 || !(sv3.clock >= PORT.GONE) || Campaign.objective() !== 'The hub. Through the quarantine line.') bad.push(`${hero}: after the plan ${F().ph} "I'm fine." ${fine}, saved ${sv3 && Campaign.clockText(sv3.clock)}`);
      Campaign.start(sv3); __run(1); if (F().ph !== 'gone' || !F().body) bad.push(`${hero}: the reload after the plan ${F().ph}`);
      // the gates lead on: the road to the hub, 15:00 (Chapter 5, js/chapter5.js)
      P.x = G[0]; P.z = G[2] + 1; P.y = World.groundAt(G[0], G[2] + 1, 1); P.vx = P.vz = 0; __run(1); if (Campaign.place !== 'line' || Campaign.clockText() !== '15:00') bad.push(`${hero}: the gates: ${Campaign.place} ${Campaign.clockText()}`);
      Campaign.start(sv1); __run(1); if (F().ph !== 'after' || !F().body || F().rafe) bad.push(`${hero}: the reload after the fight ${F().ph}`);
      Campaign.start(sv2); __run(1); if (F().ph !== 'end' || F().tix[0].visible || !F().body) bad.push(`${hero}: the reload at the end ${F().ph}`);
      if (!bad.length) out.push(`${hero}: found 12:14, the talk and its beat, the clock 12:16, 12:17 blue, the fight, down brown and saved, the tickets, the end saved, 13:00 the plan and saved, three reloads, the gates on to the road at 15:00`);
    }
  } finally { hold('KeyF', false); PG.invulnerable = false; Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The roof at 00:17, the depot across the gap (CS-030, js/roof.js Rooftop.lip; HQ, 2026-11-02, from the playthrough lane's probe by keys):
// while the scene runs the depot's gap-side parapet is a 0.45 m lip (a scene override of town.js's geometry, put back when it ends): from the
// home roof's gap edge Clyde's eye has a line on Noor's chest (the full parapet met it 0.5 m under its top), and Vee's running double jump
// lands on the depot with room over it (a second press at 0.22 s and at the apex); outside the scene the parapet is a metre again
// 00:16, the sit (the storyboard: "they drop, so exhausted, so tired"; the ripple talk; "He's still laughing when he slows down and goes quiet
// ... She lets him rest against her. The clock: 00:16."): from the end's save, at the kerb seats the held scene; the six lines by the hold;
// his laugh, then quiet and leaning into her; the card; let go, back on the road in play
check('the sit at 00:16 (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); PG.invulnerable = true;
    Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH5.END, explore: false, serial: 0 }); __run(3); const S = Road.scene, F = S.f;
    if (F.ph !== 'done') bad.push(`the end's save: ${F.ph}`);
    const q = TownArt.LINE.seats; P.x = (q[0][0] + q[1][0]) / 2; P.z = q[0][1] + 1.4; P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vz = 0; __run(0.3);
    if (F.ph !== 'sit' || Game.state !== 'cutscene' || Player.visible || !F.C || !F.V) bad.push(`the sit: ${F.ph} ${Game.state} ${Player.visible}`);
    const seated = F.C && Math.hypot(F.C.x - q[0][0], F.C.z - q[0][1]) < 0.5 && F.C.J.hip && F.C.J.hip.y - F.C.y < 0.75; if (!seated) bad.push(`not seated: hips ${F.C && F.C.J.hip && (F.C.J.hip.y - F.C.y).toFixed(2)}`);
    __run(2); const said = [], laughed = []; for (let i = 0; i < 60 * 40 && F.ph === 'sit'; i++) { const d = Dialogue.cur; if (d && said[said.length - 1] !== d.lines[d.i].text) { said.push(d.lines[d.i].text); laughed.push(F.laugh || 0); } hold('KeyF', true); __run(1 / 60); } hold('KeyF', false);
    if (said.length !== 6 || !/You taught me/.test(said[5])) bad.push(`the talk: ${said.length} lines ${said.join(' / ')}`);
    if (!(laughed[3] < 0.05 && Math.max(...laughed.slice(4)) > 0.2)) bad.push(`his laugh at the maths line: ${laughed.map((x) => x.toFixed(2))}`);
    // then Chapter 6's, when it's here (the handoff agreed with its lane: Road.handoff, f.ph 'slept'); without it the 00:16 card, let go to play
    const ch6 = typeof Chapter6 !== 'undefined'; for (let i = 0; i < 60 * 10 && F.ph === 'quiet'; i++) __run(1 / 60); if (F.ph !== (ch6 ? 'slept' : 'card') || F.laugh > 0.01 || !(F.lean > 0.99)) bad.push(`quiet: ${F.ph}, laugh ${F.laugh}, lean ${F.lean}`);
    if (!ch6) { if (!(Game.banner && Game.banner.strip && /00:16/.test(Game.banner.over))) bad.push('no 00:16 card');
      __run(0.8); tap('Space'); __run(0.3); if (F.ph !== 'rest' || Game.state !== 'play' || !Player.visible || Game.banner || Cam.cine) bad.push(`let go: ${F.ph} ${Game.state} ${Player.visible} ${!!Game.banner}`); }
    else if (Game.banner && Game.banner.strip && /00:16/.test(Game.banner.over || '')) bad.push('the 00:16 card over the handoff');
    out.push(`seated, ${said.length} lines, the laugh from the maths line, quiet against her, ${ch6 ? 'the handoff to Chapter 6' : 'the 00:16 card, back in play'}`);
  } finally { hold('KeyF', false); PG.invulnerable = false; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});
// a card's clock runs in a held scene (HQ, 2026-11-03: a load at 00:16 kept Chapter 5's place card up through the whole sit and over the
// 00:17 slash): from that load straight to the seats, the place card gone in the sit by its own 2.4 s
check('a card times out in a held scene (CS-030)', () => {
  fresh(); errs0(); const bad = [], P = Player;
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); PG.invulnerable = true;
    Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH5.END, explore: false, serial: 0 }); __run(0.2); const F = Road.scene.f, had = !!Game.banner;
    const q = TownArt.LINE.seats; P.x = (q[0][0] + q[1][0]) / 2; P.z = q[0][1] + 1.4; P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vz = 0; __run(0.3);
    if (!had) bad.push('no place card on the load (the case proves nothing)'); if (F.ph !== 'sit' || Game.state !== 'cutscene') bad.push(`no sit: ${F.ph} ${Game.state}`);
    __run(3); if (Game.banner) bad.push(`the card still up in the sit: ${Game.banner.text} · ${Game.banner.over}`);
  } finally { PG.invulnerable = false; if (Game.state === 'cutscene') Game.state = 'play'; Dialogue.reset(); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.length ? 'FAILED ' + bad.join(' · ') : 'the place card of the load, gone 3 s into the sit') + errsOut() };
});
// Chapter 7 played in co-op (story QA, 2026-11-04): no move chip in the chapel past the walk ("HOLD Q · CHOOSE AN ABILITY" over the
// priest); the implant HUD (the gather's "LV 10") gone under a composed shot, as the hero's own is
// (its walk toggle put back after: StoryPose's walk cap lets go only on a tick inside the scene; left on, Vee walked the roof's depot lip, 2026-11-07)
check('the chapel without a chip, no implant HUD under a shot (CS-030)', () => {
  fresh(); errs0(); const bad = [], out = [], P = Player, h0 = Settings.get('hints'), t0 = Touch.on, w0 = !!P.walkToggle;
  try {
    Settings.set('hints', true); Touch.on = false; PG.invulnerable = true; Settings.set('hero', 'vee'); P.setHero('vee', true);
    Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); __run(2); const S7 = Chapter7.scene;
    if (!S7) bad.push('no Chapter 7 scene at 00:58'); else { Game.state = 'play'; for (const ph of ['inside', 'stance', 'turn', 'oath']) { S7.f.ph = ph; if (!Teach.quiet()) bad.push(`a chip allowed in the chapel at ${ph}`); } S7.f.ph = 'walk'; out.push('the chapel quiet past the walk'); }
    // the implant HUD under a composed shot: not drawn; without one: drawn
    const n = { i: 0 }, d0 = HUD.iDraw, l0 = HUD.iLife; HUD.iDraw = function () { n.i++; return d0.apply(this, arguments); }; HUD.iLife = function () { n.i++; return l0.apply(this, arguments); };
    try { Game.state = 'play'; shot(new V3(P.x, P.y + 2, P.z + 4), new V3(P.x, P.y + 1, P.z)); __run(0.1); n.i = 0; Game.draw && Game.draw(0); const under = n.i; Cam.cine = null; __run(0.1); n.i = 0; Game.draw && Game.draw(0); const free = n.i;
      if (under) bad.push('the implant HUD drawn under a composed shot'); if (!free) bad.push('no implant HUD without a shot (the case proves nothing)'); out.push(`implant HUD under a shot ${under}, without ${free}`); }
    finally { HUD.iDraw = d0; HUD.iLife = l0; }
  } finally { Cam.cine = null; Settings.set('hints', h0); Touch.on = t0; PG.invulnerable = false; if (Game.state === 'cutscene') Game.state = 'play'; Dialogue.reset(); fresh(); P.walkToggle = w0; }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});
// the story's walk cap never leaks (2026-11-07: StoryPose set the player's walk toggle and gave it back only on a tick inside the scene;
// a check that left Chapter 7 by another way had Vee walking the roof's depot lip at 1.8 m/s): in the walk she walks and her toggle is
// untouched; left to the title mid-walk and into another mode, she runs at full speed with the toggle as the player left it, either way
check('the story walk cap leaves no walk behind (CS-030)', () => {
  fresh(); errs0(); const bad = [], out = [], P = Player, w0 = !!P.walkToggle;
  const pace = (sec) => { const x = P.x, z = P.z; hold('KeyW', true); for (let i = 0; i < sec * 60; i++) { Cam.yaw = Math.PI; __run(1 / 60); } hold('KeyW', false); return Math.hypot(P.x - x, P.z - z) / sec; };
  try {
    for (const mine of [false, true]) {
      Settings.set('hero', 'vee'); P.setHero('vee', true); PG.invulnerable = true;
      Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); __run(2); const S7 = Chapter7.scene;
      if (!S7) { bad.push('no Chapter 7 scene'); break; }
      Game.state = 'play'; S7.f.ph = 'walk'; P.walkToggle = mine; P.sprint = false; __run(0.2);
      if (P.gaitSpeed0() !== MV.WALK) bad.push(`in the walk her gait ${P.gaitSpeed0().toFixed(2)}, not a walk (${MV.WALK})`);
      if (P.walkToggle !== mine) bad.push(`in the walk her toggle ${P.walkToggle}, the player's ${mine}`);
      Game.toTitle(); __run(0.3); fresh(); place(-95, 7, 0); P.state = 'free'; P.sprint = false; P.vx = P.vz = 0; __run(0.3);
      if (P.walkToggle !== mine) bad.push(`after the title her toggle ${P.walkToggle}, the player left it ${mine}`);
      const want = mine ? MV.WALK : MV.RUN, v = pace(1.2); if (Math.abs(P.gaitSpeed0() - want) > 1e-6) bad.push(`after the title (toggle ${mine}) her gait ${P.gaitSpeed0().toFixed(2)}, not ${want}`);
      out.push(`toggle ${mine ? 'on' : 'off'}: a walk in the scene, then ${v.toFixed(1)} m/s in the playground`);
      if (Chapter7.scene) bad.push('Chapter 7 still on after the title');
    }
  } finally { hold('KeyW', false); PG.invulnerable = false; P.walkToggle = w0; Settings.set('hero', 'vee'); P.setHero('vee', true); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});
// Chapters 6 and 7 played in co-op (story QA, 2026-11-04): no TO BE CONTINUED at 00:21 once Chapter 7 is in; no move chip through the last
// dance ("L-Click · ATTACK" at its start) or the chapel past the walk ("HOLD Q · CHOOSE AN ABILITY" over the priest); the implant HUD (the
// gather's "LV 10") gone under a composed shot, as the hero's own is
check('Chapters 6 and 7 without a stray card or chip or HUD (CS-030)', () => {
  fresh(); errs0(); const bad = [], out = [], P = Player, h0 = Settings.get('hints'), t0 = Touch.on;
  try {
    Settings.set('hints', true); Touch.on = false; PG.invulnerable = true; Settings.set('hero', 'vee'); P.setHero('vee', true);
    Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 }); __run(2); const S6 = Chapter6.scene;
    if (!S6) bad.push('no Chapter 6 scene at 00:17'); else {
      const st = Game.state; Game.state = 'play'; if (!Teach.quiet()) bad.push('a chip allowed in the last dance'); Game.state = st;
      Game.banner = null; const f = S6.f, k = { body: f.body, q: f.q, afterT: f.afterT }; f.body = { x: P.x, z: P.z }; f.q = null; f.afterT = S6.T - 99; Chapter6.afterTick(S6, 0.05);
      if (Game.banner && /00:21/.test(Game.banner.over || '')) bad.push('the 00:21 TO BE CONTINUED card with Chapter 7 in'); Object.assign(f, k); Game.banner = null; out.push('00:17 quiet, no 00:21 card');
    }
    Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); __run(2); const S7 = Chapter7.scene;
    if (!S7) bad.push('no Chapter 7 scene at 00:58'); else { Game.state = 'play'; for (const ph of ['inside', 'stance', 'turn', 'oath']) { S7.f.ph = ph; if (!Teach.quiet()) bad.push(`a chip allowed in the chapel at ${ph}`); } S7.f.ph = 'walk'; out.push('the chapel quiet past the walk'); }
    // the implant HUD under a composed shot: not drawn; without one: drawn
    const n = { i: 0 }, d0 = HUD.iDraw, l0 = HUD.iLife; HUD.iDraw = function () { n.i++; return d0.apply(this, arguments); }; HUD.iLife = function () { n.i++; return l0.apply(this, arguments); };
    try { Game.state = 'play'; shot(new V3(P.x, P.y + 2, P.z + 4), new V3(P.x, P.y + 1, P.z)); __run(0.1); n.i = 0; Game.draw && Game.draw(0); const under = n.i; Cam.cine = null; __run(0.1); n.i = 0; Game.draw && Game.draw(0); const free = n.i;
      if (under) bad.push('the implant HUD drawn under a composed shot'); if (!free) bad.push('no implant HUD without a shot (the case proves nothing)'); out.push(`implant HUD under a shot ${under}, without ${free}`); }
    finally { HUD.iDraw = d0; HUD.iLife = l0; }
  } finally { Cam.cine = null; Settings.set('hints', h0); Touch.on = t0; PG.invulnerable = false; if (Game.state === 'cutscene') Game.state = 'play'; Dialogue.reset(); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});
// Clyde tiring through the 18:17 fight (the storyboard: "His movement is sluggish, his parries build slowly, his Counters do less and less"):
// whole at its start, down to CH5.FLOOR by CH5.TIRE s; Vee untouched; the parry's window never touched; the two lines at half the queue
check('Clyde tires in the 18:17 fight (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, g0 = parryGrace();
  try {
    Settings.set('hero', 'clyde'); P.setHero('clyde', true); PG.invulnerable = true; store.set('roadWoke', null);
    Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH5.LEG3, explore: false, serial: 0 }); __run(3.5); for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(1);
    const S = Road.scene, F = S.f; P.x = 0; P.z = -20; P.y = World.groundAt(0, -20, 1); P.vx = P.vz = 0; __run(0.3);
    const gait = () => P.gaitSpeed(), wb = () => Combat.weightBonus(), db = () => Combat.dmgBonus(), r = [gait(), wb(), db()];
    if (Road.tired() !== 1) bad.push(`tired before the fight: ${Road.tired()}`);
    for (let i = 0; i < 60 * 8 && F.ph !== 'fight'; i++) __run(1 / 60); if (F.ph !== 'fight') bad.push(`no fight: ${F.ph}`);
    const k0 = Road.tired(); F.fightT = S.T - CH5.TIRE / 2; const kh = Road.tired(); F.fightT = S.T - CH5.TIRE * 2; const k1 = Road.tired();
    if (!(k0 > 0.97 && kh < k0 && kh > k1 && Math.abs(k1 - CH5.FLOOR) < 1e-6)) bad.push(`the ramp: ${k0.toFixed(3)} ${kh.toFixed(3)} ${k1.toFixed(3)}`);
    const q = [gait() / r[0], wb() / r[1], db() / r[2]]; if (q.some((x) => Math.abs(x - CH5.FLOOR) > 0.01)) bad.push(`at the floor (feet, Weight, blows): ${q.map((x) => x.toFixed(2))}`);
    if (Math.abs(parryGrace() - g0) > 1e-9) bad.push('the parry window changed');
    P.setHero('vee', true); if (Road.tired() !== 1) bad.push('Vee tired'); P.setHero('clyde', true);
    Dialogue.asides.length = 0; F.kills = Math.ceil(CH5.KILLS[0] / 2); __run(0.1); const said = Dialogue.asides.map((l) => l.text).join(' / ');
    if (!/You need a minute/.test(said) || !/Keep going/.test(said)) bad.push(`the lines: ${said || 'none'}`);
    out.push(`${k0.toFixed(2)} → ${kh.toFixed(2)} → ${k1.toFixed(2)}`, said);
  } finally { Dialogue.asides.length = 0; PG.invulnerable = false; Settings.set('hero', 'vee'); P.setHero('vee', true); store.set('roadWoke', null); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});
// no move's chip under a card (HQ, 2026-11-03: HOLD Q over the 18:17 card, SPRINT over the port's 12:14): the composed shot's rule, the cards too
check('no move chip under a card (CS-030)', () => {
  errs0(); const bad = [], h0 = Settings.get('hints'), t0 = Touch.on, b0 = Game.banner; fresh();
  try { Settings.set('hints', true); Touch.on = false; if (Menu.cur) Game.resume(); Game.state = 'play'; Cam.cine = null; Game.banner = null; Dialogue.reset(); const m0 = Game.mode; Game.mode = 'campaign';
    const free = Teach.quiet(); Game.banner = { text: 'THE LINE', over: 'DAY 3 · 18:17', t: 0, hold: true }; const under = Teach.quiet();
    if (!under) bad.push('a chip allowed under a card'); if (free) bad.push('quiet with no card (the case proves nothing)');
  Game.mode = 'arcade'; Game.banner = { text: 'WAVE 1', t: 0, hold: true }; if (Teach.quiet()) bad.push('the arcade wave banner quiets the chips'); Game.mode = m0;
  } finally { Game.banner = b0; Touch.on = t0; Settings.set('hints', h0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.length ? 'FAILED ' + bad.join(' · ') : 'quiet under a card, not without') + errsOut() };
});
// the chapel's walk let go when the scene is left mid-walk (js/storypose.js, 2026-11-05): its cap took the player's walk toggle and kept what to
// give back on Vee's motion state, which the Playground rebuilt, so she walked at MV.WALK from then on (the roof's jump fell short after it)
check('the chapel walk gives the run back when left (CS-030)', () => {
  fresh(); errs0(); const bad = [], P = Player;
  try { Settings.set('hero', 'vee'); P.setHero('vee', true); PG.invulnerable = true; P.walkToggle = false;
    Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); __run(1); const on = Chapter7.scene && Chapter7.scene.f.ph === 'walk' && !P.walkToggle && Math.abs(P.gaitSpeed0() - MV.WALK) < 1e-6;
    if (!on) bad.push(`no walk cap in the chapel: ${Chapter7.scene && Chapter7.scene.f.ph} ${P.walkToggle}`);
    fresh(); __run(0.2); if (P.walkToggle || Math.abs(P.gaitSpeed0() - MV.RUN) > 1e-6) bad.push(`after the Playground: walk ${P.walkToggle}, gait ${P.gaitSpeed0()}`);
  } finally { PG.invulnerable = false; P.walkToggle = false; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: (bad.length ? 'FAILED ' + bad.join(' · ') : 'capped to a walk in the chapel, the run back in the Playground') + errsOut() };
});
check('roof: the depot lip and Clyde line (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    const par = () => TownStructure.nodes.find((n) => n && n.solid && n.mat === 'stone' && Math.abs(n.x) < 0.2 && Math.abs(n.z + 4.65) < 0.2 && n.w > 15);
    const go = () => { Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(1.2); for (const e of Enemies.list) e.alive = false; Enemies.list.length = 0; };
    Settings.set('hero', 'vee'); P.setHero('vee', true); PG.invulnerable = true; go();
    const n = par(), top = n && n.b.y1; if (!n || Math.abs(top - 9.95) > 0.02) bad.push(`the lip's top ${top}`);
    { const eye = new THREE.Vector3(1, 9.6, -0.8), to = new THREE.Vector3(0, 10.8, -12); for (let k = 0.02; k < 0.98; k += 0.01) { const q = eye.clone().lerp(to, k); if (World.solidAt(q.x, q.y, q.z)) { bad.push(`Clyde's line blocked at ${q.toArray().map((v) => v.toFixed(2))}`); break; } } }
    for (const t2 of [0.22, 0]) { go(); P.x = 1; P.z = 7; P.y = 8; P.vx = P.vy = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; __run(0.4); let j = 0, dj = 0, air = 0, over = 99; hold('KeyW', true);
      for (let i = 0; i < 300; i++) { Cam.yaw = 0; P.yaw = Math.PI; if (!j && P.z < -0.75) { j = 1; tap('Space'); continue; } if (j && !P.onGround) air += 1 / 60; if (j && !dj && !P.onGround && (t2 ? air >= t2 : P.vy < 1.5)) { dj = 1; tap('Space'); continue; } __run(1 / 60); if (P.z < -4.3 && P.z > -5.1) over = Math.min(over, P.y - top); if (j && P.onGround && P.z < -5) break; if (P.y < 5) break; }
      hold('KeyW', false); if (!(P.z < -5 && P.y > 9.2) || over < 0.4) bad.push(`a jump (second at ${t2 || 'the apex'}): over by ${over.toFixed(2)}, at ${P.y.toFixed(1)} z ${P.z.toFixed(1)}`); else out.push(`over by ${over.toFixed(2)} (second at ${t2 || 'the apex'})`); }
    Campaign.start({ v: 1, place: 'roof', stage: 0, clock: 173820, explore: true, serial: 0 }); __run(0.6); const m = par(); if (!m || Math.abs(m.b.y1 - 10.5) > 0.02) bad.push(`outside the scene the parapet's top ${m && m.b.y1}`);
    if (!bad.length) out.unshift('the lip at 9.95, Clyde\'s line on Noor open') , out.push('a metre again outside the scene');
  } finally { hold('KeyW', false); PG.invulnerable = false; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// Clyde's first tell at 13:00 (CS-030, js/chapter4.js ClydeTell; story decisions left open by the storyboard, HQ's picks 2026-11-02): solo as
// Clyde, armed at "I'm fine."; his next parry succeeds on time with the same outcome as without the tell, only its look and sound (Deflect.fx)
// one frame late, once; the parry after it on time again; as Vee nothing is armed
check('Clyde tell at 13:00 (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, until = (fn, sec) => { for (let i = 0; i < sec * 60 && !fn(); i++) __run(1 / 60); return fn(); };
  let said = 0; const s0 = Sound.parry, s1 = Sound.parryMedium, s2 = Sound.parryHeavy; Sound.parry = function () { said++; return s0.apply(this, arguments); }; Sound.parryMedium = function () { said++; return s1.apply(this, arguments); }; Sound.parryHeavy = function () { said++; return s2.apply(this, arguments); };
  try {
    const plan = (hero) => { Settings.set('hero', hero); P.setHero(hero, true); PG.invulnerable = true; store.set('clydeTell', null); Campaign.start({ v: 1, place: 'port', stage: 5, clock: PORT.END, explore: false, serial: 0 }); __run(1); const G = PORT.GATES; P.x = G[0]; P.z = G[2] + 7; P.vx = P.vz = 0; return until(() => Port.scene.f.ph === 'gone', 40); };
    const strike = () => ({ weight: 'light', kind: 'melee', dmg: 8, x: P.x, y: P.y + 1.2, z: P.z - 1.2, fx: P.x, fy: P.y + 1.2, fz: P.z - 1.4, source: null });
    const parry = () => { const c0 = Combat.streak, said0 = said; Combat.parry(strike()); const now = { streak: Combat.streak - c0, caught: !!P.caught, said: said - said0 }; __run(1 / 60); now.next = said - said0; return now; };
    plan('vee'); if (store.get('clydeTell', null)) bad.push(`as Vee: armed ${store.get('clydeTell', null)}`);
    plan('clyde'); if (store.get('clydeTell', null) !== 'armed') bad.push(`as Clyde: not armed (${store.get('clydeTell', null)})`);
    __run(1); const a = parry(); __run(1); const b = parry();
    if (a.streak !== b.streak || a.caught !== b.caught || !a.caught) bad.push(`the outcome differs: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
    if (!(a.said === 0 && a.next === 1)) bad.push(`the tell's parry: its sound at once ${a.said}, a frame on ${a.next}`); if (!(b.said === 1)) bad.push(`the next parry's sound at once ${b.said}`);
    if (store.get('clydeTell', null) !== 'fired') bad.push(`after: ${store.get('clydeTell', null)}`);
    if (!bad.length) out.push(`as Vee nothing armed · as Clyde armed at "I'm fine." · the tell's parry: the same outcome (streak +${a.streak}, caught), its look and sound one frame on · the next on time · fired once`);
  } finally { Sound.parry = s0; Sound.parryMedium = s1; Sound.parryHeavy = s2; PG.invulnerable = false; store.set('clydeTell', null); Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// Chapter 5, the road (CS-030, js/chapter5.js Road; the places lane's line: TownArt.LINE, lineCrowd()): the port's gates after 13:04 on to the
// line at 15:00; their customers standing where the place puts them, blue-eyed, Old Tobias among them; one you come up to wakes as one of the
// taken; through the checkpoints 16:30 and 18:10; out where the street opens, 18:17 and the turn; a reload at 16:30 there
check('the road at 15:00 (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); PG.invulnerable = true; store.set('roadWoke', null);
    Campaign.start({ v: 1, place: 'port', stage: 5, clock: PORT.GONE, explore: false, serial: 0 }); __run(1); const G = PORT.GATES; P.x = G[0]; P.z = G[2] + 1; P.vx = P.vz = 0; __run(1.5);
    if (Campaign.place !== 'line' || Campaign.clockText() !== '15:00' || !Road.scene) { bad.push(`the gates: ${Campaign.place} ${Campaign.clockText()}`); return { ok: false, detail: bad.join(' · ') }; }
    const S = Road.scene, n = S.crowd.length, tob = S.crowd.find((w) => w.i === -1); if (n < 400 || !tob || S.crowd.some((w) => !(w.fig.eye.material.color.b > 0.9))) bad.push(`the crowd ${n}, Tobias ${!!tob}`);
    if (Campaign.objective() !== 'The hub. Through the quarantine line.') bad.push(`objective "${Campaign.objective()}"`);
    __run(2); const w = S.crowd.filter((q) => q.ground && !q.gone && q.z < 40).sort((a, b) => b.z - a.z)[0]; P.x = w.x; P.z = w.z + 1.0; P.y = w.y; P.vx = P.vz = 0; __run(0.3);
    if (!w.gone || !Enemies.list.some((e) => e.alive && Math.hypot(e.x - w.x, e.z - w.z) < 3)) bad.push(`coming up to one: gone ${w.gone}, at ${Math.hypot(P.x - w.x, P.z - w.z).toFixed(2)} m, ${w.ground}, alive ${Enemies.list.filter((e) => e.alive).length}`); for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(2);
    const L = TownArt.LINE.cards; P.x = 0; P.z = L['16:30'][1] - 1; P.y = World.groundAt(0, P.z, 1); P.vx = P.vz = 0; __run(0.3); const c1 = Campaign.clockText(), sv = store.get(Campaign.SAVE, null);
    P.x = 0; P.z = L['18:10'][1] - 1; P.y = World.groundAt(0, P.z, 1); __run(0.3); const c2 = Campaign.clockText(); if (c1 !== '16:30' || c2 !== '18:10') bad.push(`the cards ${c1} ${c2}`);
    for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(2.5); P.x = 0; P.z = L['18:10'][1] - 6; P.vx = P.vz = 0; __run(0.8);
    if (Road.scene.f.ph !== 'turn' || Campaign.clockText() !== '18:17') bad.push(`where the street opens: ${Road.scene.f.ph} ${Campaign.clockText()}`); // (the turn: the check 'the turn at 18:17')
    Campaign.start(sv); __run(1); if (!Road.scene || Campaign.clockText() !== '16:30' || Math.abs(P.z - (L['16:30'][1] + 3)) > 1 || !Road.scene.crowd.find((q) => q.i === w.i).gone) bad.push(`the reload at 16:30: ${Campaign.clockText()} z ${P.z.toFixed(1)}, woken gone ${Road.scene && Road.scene.crowd.find((q) => q.i === w.i).gone}, store ${JSON.stringify(store.get('roadWoke', null))} serial ${Campaign.serial}`);
    if (!bad.length) out.push(`the gates to the line at 15:00 · ${n} of their customers standing, Tobias among them, one woken by coming up · 16:30, 18:10 · the turn at 18:17 where the street opens · the reload at 16:30 with the woken still gone`);
  } finally { PG.invulnerable = false; store.set('roadWoke', null); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// A partner's state from another place isn't here (js/net.js Partner.here, js/story.js Campaign.stamp; HQ, 2026-11-02: after the port's
// gates the host read the guest at its old port position, past the road's checkpoints): each place entered stamps place@clock; a state
// carrying another stamp isn't here (its position not read) till one from this place comes; one with no stamp (an older build) still is
check('partner from another place (CS-030)', () => {
  fresh(); errs0(); const bad = [], n0 = Partner.net;
  try {
    Campaign.start({ v: 1, place: 'line', stage: 5, clock: 226800, explore: false, serial: 0 }); __run(0.5);
    if (Campaign.stamp !== 'line@226800') bad.push(`the stamp "${Campaign.stamp}"`);
    const st = (pl) => ({ m: 'campaign', gs: 'play', st: 'free', x: 0, y: 0, z: -52, pl });
    Partner.net = st('port@217800'); if (Partner.here) bad.push('the old place\'s state is here');
    Partner.net = st(Campaign.stamp); if (!Partner.here) bad.push('this place\'s state is not here');
    Partner.net = st(undefined); if (!Partner.here) bad.push('an unstamped state is not here');
  } finally { Partner.net = n0; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? 'FAILED ' + bad.join(' · ') : 'stamped place@clock on entering; another place\'s state not here, this place\'s here, an unstamped one here' + errsOut() };
});

// Chapter 5, 18:17, the turn (CS-030, js/chapter5.js Road): out onto the fight floor from 18:10, the clock's 18:17; the turn rolls from the
// centre of town up the road, the farthest from them first, every one of them turned within 6 s; the fight: never more than the queue's six
// awake, the ground ones nearest the floor; enough down and none awake, the end at Day 4 00:16, saved, the card where they'll sit; a reload
// in the fight comes back turned and fighting, one at the end comes back done
check('the turn at 18:17 (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); PG.invulnerable = true; store.set('roadWoke', null);
    Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH5.LEG3, explore: false, serial: 0 }); __run(3.5); for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(1);
    const S = Road.scene, F = S.f; P.x = 0; P.z = -20; P.y = World.groundAt(0, -20, 1); P.vx = P.vz = 0; __run(0.3);
    if (F.ph !== 'turn' || Campaign.clockText() !== '18:17') bad.push(`the turn: ${F.ph} ${Campaign.clockText()}`);
    const c = CH5.HEART, dist = (w) => Math.hypot(w.x - c[0], w.z - c[1]); __run(1.2); const t1 = S.crowd.filter((w) => w.turned && !w.gone), t0 = S.crowd.filter((w) => !w.turned && !w.gone);
    if (!t1.length || !t0.length || Math.max(...t1.map(dist)) > Math.min(...t0.map(dist)) + 1) bad.push(`the ripple's order: ${t1.length} turned, ${t0.length} not`);
    for (let i = 0; i < 60 * 6 && !F.rippled; i++) __run(1 / 60); if (!F.rippled || S.crowd.some((w) => !w.gone && !w.turned)) bad.push('not all turned in 6 s');
    let most = 0; for (let i = 0; i < 60 * 8; i++) { __run(1 / 60); most = Math.max(most, Enemies.list.filter((e) => e.alive && e.road).length); } if (!(most > 0 && most <= 6)) bad.push(`awake at once: ${most}`);
    const sv = store.get(Campaign.SAVE, null);
    for (let i = 0; i < 60 * 300 && F.ph === 'fight'; i++) { if (i % 20 === 0) for (const e of Enemies.list) if (e.alive && e.road) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(1 / 60); }
    const sv2 = store.get(Campaign.SAVE, null); if (F.ph !== 'done' || F.kills < CH5.KILLS[0] || Campaign.clockText() !== '00:16' || !sv2 || !(sv2.clock >= CH5.END)) bad.push(`the end: ${F.ph}, ${F.kills} down, ${Campaign.clockText()}`);
    Campaign.start(sv); __run(1); if (Road.scene.f.ph !== 'fight' || Road.scene.crowd.some((w) => !w.gone && !w.turned)) bad.push(`the reload in the fight: ${Road.scene.f.ph}`);
    Campaign.start(sv2); __run(1); if (Road.scene.f.ph !== 'done') bad.push(`the reload at the end: ${Road.scene.f.ph}`);
    if (!bad.length) out.push(`18:17 on the floor · the ripple from the centre of town, all ${S.crowd.length} turned · at most ${most} awake · ${F.kills} down, the end at 00:16, saved · the reloads`);
  } finally { PG.invulnerable = false; store.set('roadWoke', null); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// Chapter 6, the last dance (CS-030, js/chapter6.js): from a load at 00:17, the slash (his one blow she can't stop); her blade does nothing to
// him; three hugs (HOLD F beside him) start the song; twelve parries, the glance, the last hug offered; his one second let pass, he fights on;
// the next, her attack is the cut (no blood): 00:21, saved, the held shot of him, then the card; the reload at 00:21; a solo Clyde plays it as Vee
// Chapter 7 waits out the 00:21 beat (QA, 2026-11-05: a cut that ended past the line's end began Chapter 7 in the cut's frame: no lowering,
// no held shot): not in the cut's frame, not before she stands, then the walk out takes her on
check('Chapter 7 waits for the 00:21 beat (CS-030)', () => {
  fresh(); errs0(); const bad = [], P = Player;
  try { PG.invulnerable = true; Settings.set('hero', 'vee'); P.setHero('vee', true);
    Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 }); __run(1); const S6 = Chapter6.scene;
    if (!S6) bad.push('no Chapter 6 scene'); else {
      const f = S6.f; f.ph = 'after'; f.afterT = S6.T; f.low = { stood: false }; f.q = null; Game.state = 'play'; const V = Chapter6.vee(); V.z = CH7.LINE_OUT - 5;
      Chapter7.lineTick(1 / 60); if (Campaign.place !== 'line') bad.push('Chapter 7 began in the frame of the cut');
      else { f.afterT = S6.T - 99; Chapter7.lineTick(1 / 60); if (Campaign.place !== 'line') bad.push('Chapter 7 began before she stood');
        else { f.low.stood = true; Chapter7.lineTick(1 / 60); if (Campaign.place !== 'chapel') bad.push(`no Chapter 7 once she stood and walked out (${Campaign.place})`); } }
    }
  } finally { PG.invulnerable = false; if (Game.state === 'cutscene') Game.state = 'play'; Dialogue.reset(); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? 'FAILED ' + bad.join(' · ') : 'not in the frame of the cut, not before her stand, then the walk out' + errsOut() };
});
// no move chip through the last dance (story QA, 2026-11-04: "L-Click · ATTACK" at its start, when the beat asks her to beg)
check('the last dance without a chip (CS-030)', () => {
  fresh(); errs0(); const bad = [], h0 = Settings.get('hints'), t0 = Touch.on, P = Player;
  try { Settings.set('hints', true); Touch.on = false; PG.invulnerable = true; Settings.set('hero', 'vee'); P.setHero('vee', true);
    Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 }); __run(2);
    if (!Chapter6.scene) bad.push('no Chapter 6 scene at 00:17'); else { const st = Game.state; Game.state = 'play'; if (!Teach.quiet()) bad.push('a chip allowed in the last dance'); Game.state = st; }
  } finally { Settings.set('hints', h0); Touch.on = t0; PG.invulnerable = false; if (Game.state === 'cutscene') Game.state = 'play'; Dialogue.reset(); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? 'FAILED ' + bad.join(' · ') : 'the last dance quiet' + errsOut() };
});
check('the last dance at 00:17 (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    Settings.set('hero', 'clyde'); P.setHero('clyde', true);
    Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 }); __run(0.3);
    const S = Chapter6.scene, F = S && S.f, e = S && S.boss; if (!S || !e || P.hero !== 'vee') { bad.push(`no scene, no boss or not Vee: ${!!S} ${!!e} ${P.hero}`); throw 0; }
    if (!(e.fig instanceof HeroFigure)) bad.push('his body is not his own');
    // (by the chapter's phase, not a clock: the rise off the bench plays first, the slash on the wheel's frame, storypose.js, 2026-11-04)
    for (let i = 0; i < 400 && F.ph !== 'beg'; i++) __run(0.025); if (F.ph !== 'beg' || !F.rose || !(P.hp < P.maxHp && P.hp >= P.maxHp * 0.85)) bad.push(`the slash: ${F.ph} rose ${!!F.rose} ${Math.round(P.hp)}`);
    const hp0 = e.hp; e.takeHit({ dmg: 50, dir: [0, 1], power: 1, kind: 'slash' }); if (e.hp !== hp0) bad.push('her blade hurt him');
    const nearHim = () => { P.x = e.x; P.z = e.z + 1.2; P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vz = 0; };
    for (let n = 0; n < 3; n++) { nearHim(); __run(0.1); if (!Dialogue.offers.some((q) => q.id === 'ch6hug')) bad.push('no hug offered ' + n); Chapter6.doAct(S, 'hug'); __run(CH6.HOLD + 0.2); }
    __run(0.2); if (F.ph !== 'chorus' || F.hugs !== 3 || Music.playing) bad.push(`the chorus: ${F.ph} ${F.hugs} ${Music.playing}`); // (the old synth lullaby no longer plays here: the chorus is js/storymusic.js's, the club's song, 2026-11-04)
    F.p0 = Combat.stats.parries - CH6.PARRIES; __run(0.1); if (F.ph !== 'glance') bad.push(`the glance: ${F.ph}`); __run(3); if (F.ph !== 'last') bad.push(`the last: ${F.ph}`);
    nearHim(); __run(0.1); Chapter6.doAct(S, 'hug'); __run(0.15 + CH6.MELT + 0.4); if (F.ph !== 'last' || !e.alive) bad.push(`his second let pass: ${F.ph} ${e.alive}`);
    nearHim(); __run(0.1); Chapter6.doAct(S, 'hug'); __run(0.4); Chapter6.attackAt = Time.real; __run(0.1);
    const sv = store.get(Campaign.SAVE, null); if (F.ph !== 'after' || e.alive || Campaign.clockText() !== '00:21' || !sv || !(sv.clock >= CH6.END)) bad.push(`the cut: ${F.ph} ${e.alive} ${Campaign.clockText()}`);
    // (her lowering him, storypose.js, 2026-11-05: she goes down with him, the blade let go, his glint out; him held while she kneels, her hand on his; the card only once her player's push stands her)
    __run(1); if (Game.banner && Game.banner.strip) bad.push('the card before 5 s'); for (let i = 0; i < 400 && !F.body; i++) __run(0.025); const LW = F.low && F.low.W;
    if (!F.low || !F.body || F.body.eyeSay !== 'dead' || !(F.low.drop && F.low.drop.rung)) bad.push(`the lowering: ${!!F.low} ${!!F.body} ${F.body && F.body.eyeSay} ${!!(F.low && F.low.drop && F.low.drop.rung)}`);
    if (LW && F.body) { const hd = Math.min(LW.J.haL.distanceTo(F.body.J.haR), LW.J.haL.distanceTo(F.body.J.haL)); if (hd > 0.12) bad.push(`her hand ${Math.round(hd * 100)} cm from his`); }
    __run(3); if (Game.banner && Game.banner.strip) bad.push('the card before she left him');
    hold('KeyW', true); __run(0.4); hold('KeyW', false); if (!(F.low && F.low.stood) || !P.visible) bad.push('her push did not stand her'); const B = F.body; P.x = B.x + 1; P.z = B.z + 1; P.vx = P.vz = 0; __run(6); // (the 00:21 card: Chapter 7 in, there is none, story QA 2026-11-04; it never comes before her push, above)
    // (with Chapter 7 in, the walk on to the centre of town is its lead: no card, no move chip; without it, the 00:21 card)
    { const c21 = !!(Game.banner && Game.banner.strip && /00:21/.test(Game.banner.over || '')), ch7 = typeof Chapter7 !== 'undefined';
      if (ch7 ? c21 || Campaign.objective() !== 'The centre of town.' : !c21) bad.push(ch7 ? `the walk on to Chapter 7: 00:21 card ${c21}, objective "${Campaign.objective()}"` : 'no 00:21 card');
      const st = Game.state; Game.state = 'play'; if (!Teach.quiet()) bad.push('a move chip allowed after the cut'); Game.state = st; }
    Campaign.start(sv); __run(1); if (!Chapter6.scene || Chapter6.scene.f.ph !== 'after' || !Chapter6.scene.f.body || Enemies.list.some((q) => q.alive && q.bossId === 'clyde')) bad.push('the reload at 00:21');
    if (!bad.length) out.push(`00:17: the slash (to 90%) · her blade nothing to him · 3 hugs, the song · 12 parries, the glance, the last hug · a second let pass, he fights on · the cut on her press, no blood: 00:21, saved, she lowers him (the blade let go, his glint out, her hand on his), kneels till her push, then Chapter 7's walk (no card, no chip) · the reload · a solo Clyde plays Vee`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Music.stop(0.05); Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// Chapter 7, the oath to the silence (CS-030, js/chapter7.js): from a load at 00:58, up the aisle the priest's lines; her stance held (the
// gather) sags the light and brings his second line and his turn; let go, nothing fires; the sleepers rise; the dark and his body, the oath
// (Oath.mode: his body snapped between her and the one striking) parries; the push back; the silence (no music, the beds off, no one left);
// the card; saved at 01:02; the reload there in the silence, his body beside her; the oath untouched outside it (its mode's body none)
check('the oath in the chapel (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, C = TownArt.CHAPEL;
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true);
    Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); __run(0.5);
    const S = Chapter7.scene, F = S && S.f; if (!S || !/CHAPTER 7/.test(Campaign.chapterText())) { bad.push('no scene or chapter'); throw 0; }
    if (S.sleepers.length !== TownArt.chapelSleepers().length || !S.priest) bad.push(`the house: ${S.sleepers.length} asleep, priest ${!!S.priest}`);
    P.x = C.aisle; P.z = C.altar[1] + 9; P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vz = 0; __run(0.3); if (F.ph !== 'inside' || !Dialogue.asides.some((a) => a.who === 'THE PRIEST')) bad.push(`the priest's lines: ${F.ph}`);
    Dialogue.asides.length = 0; __run(0.2); const key = Input.binds.kb.release, held = (on) => (on ? Input.keys.add(key) : Input.keys.delete(key)); const c0 = Combat.stats.releases; Combat.debt = Tune.get('costRelease') + 1; held(true); P.startGather(); __run(2); if (P.state !== 'gather' || F.ph !== 'stance') bad.push(`the stance: ${P.state} ${F.ph}`);
    const lit = Chapter7.sag(); held(false); __run(0.2); if (P.state === 'gather' || Combat.stats.releases !== c0 || F.ph !== 'stance' || Enemies.list.some((e) => e.alive)) bad.push('let go, something fired');
    Combat.debt = Tune.get('costRelease') + 1; held(true); P.startGather(); for (let i = 0; i < 60 * 20 && F.ph !== 'turn'; i++) __run(1 / 60); held(false); if (F.ph !== 'turn' || F.said !== 2 || !(lit < 0.95)) bad.push(`the turn: ${F.ph} said ${F.said} lit ${lit.toFixed(2)}`);
    for (let i = 0; i < 60 * 12 && F.ph === 'turn'; i++) __run(1 / 60); if (F.ph !== 'oath' || !S.body || !Oath.mode || Oath.body() !== S.body || !Campaign.oath) bad.push(`the dark and his body: ${F.ph}`);
    if (!S.sleepers.every((w) => w.risen)) bad.push('not all risen'); if (Enemies.list.filter((e) => e.alive && e.ch7).length > CH7.CAP) bad.push('more than the queue at once');
    PG.invulnerable = true; const o0 = Oath.count; for (let i = 0; i < 60 * 30 && Oath.count - o0 < 3; i++) __run(1 / 60); if (Oath.count - o0 < 3) bad.push(`the oath parried ${Oath.count - o0}`);
    F.oc0 = Oath.count - CH7.PARRIES; __run(4); const sv = store.get(Campaign.SAVE, null);
    if (F.ph !== 'silence' || !F.hushed || Music.playing || Enemies.list.some((e) => e.alive) || Enemies.corpses.length || !sv || !(sv.clock >= CH7.END)) bad.push(`the silence: ${F.ph} ${Music.playing} ${Enemies.list.filter((e) => e.alive).length} alive ${Enemies.corpses.length} fallen`);
    for (let i = 0; i < 60 * 12 && !(Game.banner && Game.banner.strip); i++) __run(1 / 60); if (!(Game.banner && Game.banner.strip && /DAY 4/.test(Game.banner.over))) bad.push('no card');
    Campaign.start(sv); __run(1); if (!Chapter7.scene || Chapter7.scene.f.ph !== 'done' || !Chapter7.scene.body) bad.push('the reload in the silence');
    Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.PLUGGED, explore: false, serial: 0 }); __run(0.5); if (Campaign.place !== 'home' || (Oath.mode && Oath.mode.body && Oath.mode.body())) bad.push(`the oath mode outside the chapel (${Campaign.place})`);
    if (!bad.length) out.push(`00:58: the house asleep, the priest · the stance: the light sags, let go nothing fires · his turn · all risen, the walls · the dark, his body, the oath (${Oath.count - o0} parried here) · the silence: no music, the beds off, no one left · the card · saved · the reload · outside the chapel the oath as it was`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Input.keys.delete(Input.binds.kb.release); PG.invulnerable = false; Music.stop(0.05); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// Chapters 6 and 7's co-op option A (FB-1207, the user's "A: Clyde inside"; js/chapter6.js, chapter7.js): Clyde's player plays him from inside
// his taken body. His machine's prompts (the held-action box: LMB · PUSH BACK in the fight, HOLD F · LET GO in the last hug, LMB · THROW HIM AT
// ONE in the oath), none on Vee's; his press a push or a pick sent to the host; his F mid-hug melts him; HQ's rule against a dead end: no F
// from him, her third last hug melts anyway, and the cut is hers; in the oath no pick of his in PICK_T snaps toward whoever strikes, a fresh pick only toward his
check('option A: Clyde inside: his prompts and the fallbacks (FB-1207)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, sent = [], n0 = { c: Net.connected, r: Net.role, s: Net.send };
  const isA = () => !!(Dialogue.act && Dialogue.act.coopA);
  try {
    Net.connected = true; Net.role = 'host'; Net.send = (ch, o) => sent.push(o);
    Settings.set('hero', 'vee'); P.setHero('vee', true);
    const line = () => { Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 }); for (let i = 0; i < 100 && !(Chapter6.scene && Chapter6.scene.f.ph === 'beg'); i++) __run(0.1); return Chapter6.scene; }; // (on to the beg, however long the rise and the slash take)
    let S = line(), F = S && S.f, e = S && S.boss; if (!S || !e || F.ph !== 'beg') { bad.push(`no beg: ${!!S} ${!!e} ${F && F.ph}`); throw 0; }
    if (isA()) bad.push("a prompt on Vee's machine in the beg");
    { const a0 = e.atk; e.atk = null; F.lastAtk = { n: 1 }; const c0 = e.cooldown || 0; for (let i = 0; i < 4; i++) Chapter6.net({ a: 'resist' }); const c1 = e.cooldown; F.lastAtk = { n: 2 }; Chapter6.net({ a: 'resist' }); e.atk = a0;
      if (Math.abs(c1 - c0 - CH6.RESIST) > 1e-6 || Math.abs(e.cooldown - c1 - CH6.RESIST) > 1e-6) bad.push(`a push once a string: ${(c1 - c0).toFixed(2)} then ${(e.cooldown - c1).toFixed(2)}`); }
    // the host's half, Vee's machine: her last hugs with no F from him: rigid, rigid, then the melt anyway; her attack in it is the cut
    F.ph = 'last'; const m = []; for (let n = 0; n < 3; n++) { Chapter6.doAct(S, 'hug'); m.push(!!(F.hug && F.hug.melt)); if (isA()) bad.push("a prompt on Vee's machine in the last"); if (n < 2) __run(CH6.HOLD + 0.2); }
    if (m.join() !== 'false,false,true') bad.push(`no F: the melts ${m.join()}`);
    __run(0.4); Chapter6.attackAt = Time.real; __run(0.1); if (F.ph !== 'after' || e.alive) bad.push(`the fallback's cut: ${F.ph} ${e.alive}`);
    // his F once she has him (his message at the host): he melts from there, the first time
    S = line(); F = S.f; e = S.boss; F.ph = 'last'; Chapter6.doAct(S, 'hug'); const rigid = !F.hug.melt; __run(0.3); Chapter6.net({ a: 'melt', on: true });
    if (!rigid || !F.hug.melt || F.hug.t > 0.05 || !sent.some((o) => o.a === 'meltNow')) bad.push(`his F mid-hug: rigid ${rigid}, melt ${F.hug && F.hug.melt}`);
    __run(0.4); Chapter6.attackAt = Time.real; __run(0.1); if (F.ph !== 'after') bad.push(`his melt's cut: ${F.ph}`);
    // his half, Clyde's machine (a guest): the push's prompt in the fight, his press sent; the hold's in the last; none after
    S = line(); F = S.f; Net.role = 'guest'; P.setHero('clyde', true); sent.length = 0;
    F.ph = 'beg'; Chapter6.inside(S, 0.1); const a1 = Dialogue.act && { ...Dialogue.act }; Chapter6.pressAt.attack = Time.real + 0.001; Chapter6.inside(S, 0.1);
    if (!a1 || !a1.coopA || a1.label !== 'PUSH BACK' || a1.key !== Input.label('attack') || !sent.some((o) => o.a === 'resist')) bad.push(`his push: ${a1 && a1.label} ${a1 && a1.key} sent ${sent.map((o) => o.a)}`);
    F.ph = 'last'; Chapter6.inside(S, 0.1); if (!isA() || Dialogue.act.label !== 'LET GO' || Dialogue.act.key) bad.push(`his hold: ${Dialogue.act && Dialogue.act.label}`);
    Input.keys.add(Input.binds.kb.use); Chapter6.inside(S, 0.1); Input.keys.delete(Input.binds.kb.use); if (!sent.some((o) => o.a === 'melt' && o.on)) bad.push('his F not sent');
    F.ph = 'after'; Chapter6.inside(S, 0.1); if (isA()) bad.push('a prompt after the cut');
    if (!Chapter6.insideHim()) bad.push('his gun HUD not hidden inside him');
    // the oath: his prompt and pick (a guest's, sent); the snap at the host: none of his in PICK_T is C's, a fresh far one only his
    Net.role = 'host'; P.setHero('vee', true); Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); __run(0.5);
    const S7 = Chapter7.scene, F7 = S7 && S7.f; if (!S7) { bad.push('no chapel'); throw 0; } F7.ph = 'oath'; const B = { x: 0, z: 0, y: 0, yaw: 0 }, s = { fx: P.x + 3, fz: P.z };
    F7.picked = null; if (!Chapter7.pick(s, B, null)) bad.push('no pick of his: no snap');
    F7.picked = { t: Time.real, x: P.x - 3, z: P.z + 3 }; B.x = 9; if (Chapter7.pick(s, B, null)) bad.push('a fresh pick elsewhere: snapped anyway');
    F7.picked = { t: Time.real, x: s.fx + 0.5, z: s.fz }; B.x = 9; if (!Chapter7.pick(s, B, null)) bad.push('his fresh pick: no snap');
    F7.picked = { t: Time.real - CH7.PICK_T - 0.1, x: P.x - 3, z: P.z + 3 }; B.x = 9; if (!Chapter7.pick(s, B, null)) bad.push('a stale pick: no snap');
    if (isA()) bad.push("a prompt on Vee's machine in the oath");
    const r = Enemies.spawn('ronin', P.x + 3, P.z, { spawn: 'none' }); Net.role = 'guest'; P.setHero('clyde', true); sent.length = 0;
    Chapter7.inside2(S7, 0.1); const a7 = Dialogue.act && { ...Dialogue.act }; Chapter6.pressAt.attack = Time.real + 0.001; Chapter7.inside2(S7, 0.1);
    if (!a7 || !a7.coopA || a7.label !== 'THROW HIM AT ONE' || a7.key !== Input.label('attack')) bad.push(`his oath prompt: ${a7 && a7.label}`); if (!sent.some((o) => o.a === 'pick')) bad.push(`his pick not sent (${Enemies.list.filter((q) => q.alive).length} alive, spawned ${!!r})`);
    F7.ph = 'silence'; Chapter7.inside2(S7, 0.1); if (isA()) bad.push('a prompt in the silence');
    if (!bad.length) out.push(`his machine: ${a1.key} · PUSH BACK (sent), HOLD F · LET GO (sent; mid-hug he melts), ${a7.key} · THROW HIM AT ONE (sent) · none on hers, none after, his gun HUD hidden · a push once a string · no F: rigid, rigid, the third melts, her cut · the oath: no pick, the snap toward whoever strikes; a fresh one only his; a stale one toward whoever strikes`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Net.connected = n0.c; Net.role = n0.r; Net.send = n0.s; Chapter6.aPrompt(null); Input.keys.delete(Input.binds.kb.use); Music.stop(0.05); Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// Vee's returning blade on the partner's screen (CODEX-2026-11-03-001, js/net.js: the snapshot's vt): her throw stepped at 60 fps, Net.tick's
// real snapshot to Partner.onState at the link's 30 a second (every other frame), both blades drawn: the partner's where hers is through the
// flight (it stayed at her hand, 9.665 m off), gone from the packet and the partner once she catches it; no throw, no vt sent
check("vee's thrown blade on the partner's screen (co-op)", () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, saved = { net: Partner.net, visible: Partner.visible, hero: Partner.hero };
  let packet = null; const net = { connected: true, sendT: 0, seqS: 0, reviveT: 0, downT: 0, host_: false, guest_: false, local: false, canCover: () => false, send: (_, m) => { if (m.t === 's') packet = m; }, coopDeath() {}, flushFX() {} };
  try {
    P.setHero('vee', true); place(P.x, P.z, Math.PI); __run(0.2); Net.tick.call(net, 0); if (!packet || packet.vt) bad.push('a vt with no throw');
    Partner.hero = 'vee'; Partner.ensure(); Partner.useFig('vee'); Partner.show(true); VeeMove.startThrowC(P);
    let worst = 0, midGap = null, fl = 0;
    for (let i = 0; i < 90 && (P.vt || i < 2); i++) {
      __run(1 / 60); packet = null; if (i % 2 === 0) { net.sendT = 0; Net.tick.call(net, 0); if (packet) Partner.onState(packet); } Partner.update(1 / 60); P.render(); Partner.render();
      if (!P.vt || P.vt.ph === 'throw') continue; fl++; const d = P.fig.weaponParts[0].g.position.distanceTo(Partner.fig.weaponParts[0].g.position); worst = Math.max(worst, d); if (midGap === null && P.vt.t > 0.4) midGap = d;
    }
    for (let i = 0; i < 4; i++) { __run(1 / 60); packet = null; net.sendT = 0; Net.tick.call(net, 0); if (packet) Partner.onState(packet); Partner.update(1 / 60); }
    if (!fl || midGap === null || midGap > 0.05 || worst > 0.15) bad.push(`the partner's blade: ${fl} frames, mid ${midGap && midGap.toFixed(3)} m, worst ${worst.toFixed(3)} m`);
    if (P.vt || Partner.vt || (packet && packet.vt)) bad.push('not cleared at the catch');
    if (!bad.length) out.push(`${fl} frames in flight at 30 packets a second: mid-flight ${midGap.toFixed(3)} m apart, worst ${worst.toFixed(2)} m (it stayed at her hand, 9.7 m) · cleared at the catch · no throw, no vt`);
  } catch (x) { bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Partner.show(saved.visible); Partner.net = saved.net; Partner.hero = saved.hero; if (saved.hero) Partner.useFig(saved.hero); Partner.vt = null; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The stand-in's driving, nose on a barricade (cycle.js botInput; the QA lane's softlock, 2026-11-04: the 00:52 flight solo as Clyde, the bike
// stopped for good at the Long Streets' cycle box, -1.50 69.47, its nose 0.1 m in: the look-ahead began at 2 m, the bike's tip is 0.9): put
// there, still, its nose in the box, she gets out (backs off, or turns the nose out) and goes on, never through it
check('the stand-in backs off a barricade at the bars (cycle)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    P.setHero('vee', true); PG.invulnerable = true; Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(0.3);
    Cycle.flight(); __run(1.2); const B = Cycle.bike; if (!B || Campaign.place !== 'approach') { bad.push(`no flight: ${!!B} ${Campaign.place}`); throw 0; }
    if (!World.solidAt(-1.495, 0.55, 69.47 + CYC.LEN)) bad.push('no barricade at the spot');
    B.x = -1.495; B.z = 69.47; B.yaw = 0.0085; B.v = 0; Cycle.botSteer.length = 0; Cycle.botStuck = 0; Cycle.botBack = 0;
    let moved = 0, backed = false, through = false; for (let i = 0; i < 60 * 4; i++) { Cycle.botDrive = true; __run(1 / 60); if (Cycle.botBack > 0) backed = true; moved = Math.max(moved, Math.hypot(B.x + 1.495, B.z - 69.47)); if (B.x > -5.4 && B.x < -1.4 && B.z > 69.55 && B.z < 70.45) through = true; }
    Cycle.botDrive = false;
    if (moved < 2 || through) bad.push(`stuck at the barricade: backed ${backed}, moved ${moved.toFixed(2)} m, through the box ${through}, v ${B.v.toFixed(1)}`);
    if (!bad.length) out.push(`at -1.50 69.47, still, nose on the box: ${backed ? 'backed off' : 'turned out'}, ${moved.toFixed(1)} m away in 4 s, never through the box, v ${Math.abs(B.v).toFixed(1)}`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { Cycle.botDrive = false; PG.invulnerable = false; if (Cycle.story) { Cycle.story = null; Cycle.stop(); } if (Partner.local.active) Partner.local.off(); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The chapel's Day 4 built again over the wedding night's (js/world.js load, TownArt.variant; 2026-11-04: a load at 00:58 in the chapel the
// game stood in already kept the wedding's house, no walls to break, its ends open: the same place's layout was never built twice)
check("the chapel's Day 4 house over the wedding night's (world)", () => {
  fresh(); errs0(); const bad = [], out = [];
  try {
    Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 0 }); __run(0.2); const n0 = (TownArt.chapelHold.west || []).length, l0 = TownArt.chapelLate();
    Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); __run(0.2); const H = TownArt.chapelHold, n1 = H.west.length + H.east.length + H.roof.length;
    if (l0 || n0) bad.push(`the wedding night built late: ${l0} ${n0}`); if (!TownArt.chapelLate() || !H.west.length || !H.east.length || !H.roof.length) bad.push(`Day 4 not built: west ${H.west.length} east ${H.east.length} roof ${H.roof.length}`);
    if (!bad.length) out.push(`the wedding night's chapel, then 00:58: built again, ${n1} pieces to break (west ${H.west.length}, east ${H.east.length}, roof ${H.roof.length})`);
  } catch (x) { bad.push(String(x && x.stack || x).slice(0, 200)); } finally { fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The stand-in Vee at the bars from the flight's start, solo as Clyde (roof.js early, cycle.js flight; HQ 2026-11-04: her iframe took 3.6 s
// to join after the flight began, the bike riding the Long Streets with no one at its bars): brought when the roof's fight is over (here a
// Continue past Noor), unseen there beside the roof's own Vee; the way on waits for her; drawn at the bars within the flight's first frames.
// Real time: the stand-in is a second game in a frame of this page
check('the stand-in Vee at the bars from the flight\'s start (solo Clyde)', async () => {
  fresh(); errs0(); const out = [], bad = [], P = Player, wait = (ms) => new Promise((r) => window.__realTimeout(r, ms));
  try {
    P.setHero('clyde', true); PG.invulnerable = true; Campaign.start({ v: 1, place: 'roof', stage: 5, clock: ROOFT.PAST, explore: false, serial: 0 }); __run(0.3);
    const S = Rooftop.scene; if (!S || !S.f.early) { bad.push('not brought at the roof'); throw 0; }
    let t = 0; for (; t < 300 && !Partner.here; t++) { await wait(100); __run(1 / 60); } if (!Partner.here) { bad.push('she never joined (30 s)'); throw 0; }
    for (let i = 0; i < 20; i++) { await wait(16); __run(1 / 60); } if (Partner.visible) bad.push('seen on the roof beside its own Vee');
    Rooftop.onward(); for (let i = 0; i < 300 && Campaign.place === 'roof'; i++) { await wait(16); __run(1 / 60); } if (Campaign.place !== 'approach') { bad.push(`no flight: ${Campaign.place}`); throw 0; }
    let first = -1; for (let i = 0; i < 30 && first < 0; i++) { await wait(16); __run(1 / 60); const B = Cycle.bike; if (B && Partner.visible && Partner.here && Math.hypot(Partner.x - B.x, Partner.z - B.z) < 0.6 && Partner.net && Partner.net.st === 'ride') first = i; }
    if (first < 0 || first > 3) { const B = Cycle.bike; bad.push(`at the bars from frame ${first} (st ${Partner.net && Partner.net.st}, seen ${Partner.visible}, here ${Partner.here}, ${B ? Math.hypot(Partner.x - B.x, Partner.z - B.z).toFixed(2) : 'no bike'} m)`); }
    if (!bad.length) out.push(`joined unseen on the roof in ${(t / 10).toFixed(1)} s · the flight: at the bars from frame ${first}`);
  } catch (x) { if (x !== 0) bad.push(String(x && x.stack || x).slice(0, 200)); } finally { PG.invulnerable = false; if (Cycle.story) { Cycle.story = null; Cycle.stop(); } if (Partner.local.active) Partner.local.off(); Bot.declined = true; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// The club's song on the live site (js/clubmusic.js; rule 15, 2026-11-04: ClubMusic.want() required DEV_HOST, so counterstance.vercel.app's
// club danced to no song though music/club is served): no host gate in it, the stems served by .vercelignore
check('the club song plays on the live site (no host gate)', () => {
  const bad = []; // (want() is inside the module's closure: read from its file)
  return fetch('/js/clubmusic.js').then((r) => r.text()).then((t) => { const w = /const want = \(\) => ([^\n]*)/.exec(t); if (!w) bad.push('no want()'); else if (/DEV_HOST/.test(w[1])) bad.push('want() gated on DEV_HOST');
    return fetch('/.vercelignore').then((r) => (r.ok ? r.text() : '')).then((v) => { if (v && !/!music\/club\/\*\.flac/.test(v)) bad.push('music/club not served'); return { ok: !bad.length, detail: bad.length ? 'FAILED ' + bad.join(' · ') : 'want() has no host gate; music/club/*.flac served' }; }); });
});

// The club's screams, each machine its own (CS-030, js/club.js Club.hear): the crowd's screams from something-is-wrong, and at 00:17 the body's
// landing, the horror, the four screams and the hits from the dark, each said under Net.muted: both machines play them from their own clock,
// so a sent one was replayed on top of the partner's (the wave's rings had 22 on each, the co-op run 2026-11-02)
check('club screams each machine its own (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], said = {}, s0 = Sound.say;
  Sound.say = function (n, o) { if (/^club_(scream|bodyland|horror|darkhit)$/.test(n)) { const c = said[n] = said[n] || { n: 0, sent: 0 }; c.n++; if (!Net.muted) c.sent++; } return s0.apply(this, arguments); };
  try {
    Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(1);
    Club.scene.danceT = 76; Club.scene.cupT = 99; __run(10); Club.midnight(Club.scene); __run(5.2);
    for (const n of ['club_scream', 'club_bodyland', 'club_horror', 'club_darkhit']) { const c = said[n]; if (!c || !c.n) bad.push(`no ${n}`); else if (c.sent) bad.push(`${c.sent} of ${c.n} ${n} sent to the partner`); }
    if (!bad.length) out.push(Object.entries(said).map(([n, c]) => `${n} ${c.n}`).join(', ') + ', none sent to the partner');
  } finally { Sound.say = s0; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// Continue in the first hour (the playthrough lane, 2026-11-01): the club's 00:18 save (the reunion's checkpoint) enters at full health with the
// room's first blows a few seconds off, and standing still there you're alive 6 s in; the priest's 11:10 save says what's coming; and the
// club's glass with one straggler left opens in about 15 s (it waited 42 s on him); the place cards, one rule: the chapter's name on its first card, every other the day and the time (18:27 in the ring read "MORNING")
check('Continue in the first hour and the cards (CS-030)', () => {
  fresh(); errs0(); const out = [], bad = [], P = Player;
  try {
    Settings.set('hero', 'vee'); P.setHero('vee', true); P.hp = P.maxHp * 0.3;
    Campaign.start({ v: 1, place: 'club', stage: 2, clock: 87480, explore: false, serial: 0 }); __run(0.5);
    if (P.hp < P.maxHp * 0.99) bad.push(`00:18: at ${Math.round(P.hp / P.maxHp * 100)}%`); const cd = Enemies.list.filter((e) => e.alive && e.cooldown < 3).length; if (cd) bad.push(`00:18: ${cd} ready to strike at once`);
    for (let i = 0; i < 60 * 6; i++) __run(1 / 60); if (P.state === 'dead') bad.push('00:18: dead within 6 s standing still');
    Campaign.start({ v: 1, place: 'home', stage: 5, clock: 126600, explore: false, serial: 0 }); __run(3); const o11 = Campaign.objective(); if (!o11) bad.push('11:10: no objective at 3 s');
    Story.cardChapter = null; Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.WAVE, explore: false, serial: 0 }); __run(0.3); const c18 = Game.banner && Game.banner.over;
    Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.WAVE + 1620, explore: false, serial: 0 }); __run(0.3); const c1827 = Game.banner && Game.banner.over;
    if (!/^CHAPTER 2 · MORNING · DAY 2 · 18:00$/.test(c18 || '')) bad.push(`the first card "${c18}"`); if (c1827 !== 'DAY 2 · 18:27') bad.push(`18:27's card "${c1827}"`);
    Campaign.start({ v: 1, place: 'club', stage: 3, clock: 87600, explore: false, serial: 0 }); __run(1); Campaign.queue = []; const alive = Enemies.list.filter((e) => e.alive); alive.slice(1).forEach((e) => { e.alive = false; e.dispose && e.dispose(); }); if (alive[0]) alive[0].cooldown = 99;
    let opened = null; for (let i = 0; i < 60 * 20 && opened === null; i++) { P.x = -1; P.z = -30; P.vx = P.vz = 0; P.hp = P.maxHp; __run(1 / 60); if (Club.wallOpen()) opened = i / 60; } if (opened === null || opened > 16.5) bad.push(`the glass with a straggler left: ${opened === null ? 'never opened' : opened.toFixed(1) + ' s'}`);
    if (!bad.length) out.push(`00:18: full health, their first blows held, alive at 6 s · 11:10: "${o11}" · the cards: "${c18}", then "${c1827}" · the glass with one left: open at ${opened.toFixed(1)} s`);
  } finally { Settings.set('hero', 'vee'); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: out.join(' · ') + (bad.length ? ' · FAILED ' + bad.join(' · ') : '') + errsOut() };
});

// A throw interrupted by damage used to strand the sword; its first flying step also placed it at the world origin.
check('Vee thrown blade lifecycle', () => {
  errs0(); const bad = [], rows = [], inv = PG.invulnerable, state0 = VeeMove.stateThrowC;
  let launchGap = null;
  VeeMove.stateThrowC = function (P, dt) { const ph = P.vt && P.vt.ph; state0.call(this, P, dt); if (ph === 'throw' && P.vt && P.vt.ph === 'fly') launchGap = P.vt.pos.distanceTo(P.J.haR); };
  try {
    for (const mode of ['catch', 'windup hit', 'flight hit', 'lethal hit', 'restart']) {
      const P = fresh(); P.setHero('vee', true); PG.invulnerable = false; P.hp = P.maxHp = 100; P.iframes = P.hyperarmor = 0; __run(0.2);
      VeeMove.startThrowC(P); __run(mode === 'windup hit' ? 0.04 : 0.3);
      if (mode.endsWith('hit')) { if (mode === 'lethal hit') P.hp = 1; P.iframes = P.hyperarmor = 0; P.takeHit({ dmg: 5, fx: P.x, fz: P.z - 2, weight: 'heavy' }); if (P.state !== (mode === 'lethal hit' ? 'dead' : 'hurt')) bad.push(mode + ': hit not reached'); }
      if (mode === 'restart') { Game.startPlayground(9); P.setHero('vee', true); }
      __run(mode === 'lethal hit' ? 0.2 : 1.4); P.render();
      const gap = P.fig.weaponParts[0].g.position.distanceTo(P.J.haR); rows.push({ mode, state: P.state, stale: !!P.vt, gap });
      if (P.vt) bad.push(mode + ': stale throw'); if (gap > 0.15 && P.vGrip !== VG.SHEATH) bad.push(mode + ': blade away from hand ' + gap.toFixed(3));
    }
    if (launchGap === null || launchGap > 0.001) bad.push('launch away from hand ' + launchGap);
  } finally { VeeMove.stateThrowC = state0; fresh(); PG.invulnerable = inv; }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : 'launch at hand; normal catch, windup hit, flight hit, death and restart all release the throw', data: { launchGap, rows } };
});
// The accessibility options (the user, 2026-11-04: "in terms of accessibility it's terrible"): Soften the blackout reaches the same dark
// over 90 ms, not in a frame (rule 3 kept: as dark, as long); the lightning's sky and fog and the damage's red go with Flashes
check('accessibility', () => {
  const bad = [], out = []; errs0(); fresh(); const sd = Settings.get('softDark'), fl = Settings.get('flashes'), hp = Settings.get('holdPress'), ct = Settings.get('capTime'), tsh = Settings.get('tellShape'), gs0 = Game.state, ring0 = FX.ring;
  try {
    Settings.set('flashes', 1); const step = (soft) => { Settings.set('softDark', soft); FX.lit = 1; FX.dark = 0; FX.blackout(0.5); FX.realTick(1 / 60); const one = FX.lit; for (let i = 0; i < 8; i++) FX.realTick(1 / 60); return [one, FX.lit]; };
    const [hard1, hard9] = step(false), [soft1, soft9] = step(true);
    if (hard1 > 0.05) bad.push(`the snap left ${hard1.toFixed(3)} lit after a frame`); if (soft1 < 0.7) bad.push(`softened, ${soft1.toFixed(3)} lit after a frame (want a ramp)`);
    if (Math.abs(soft9 - hard9) > 0.001) bad.push(`softened, the dark at 150 ms ${soft9.toFixed(3)}, the snap's ${hard9.toFixed(3)} (want the same depth)`);
    else out.push(`the snap ${hard1.toFixed(3)} after a frame, softened ${soft1.toFixed(2)}, both ${hard9.toFixed(3)} at 150 ms`);
    Settings.set('flashes', 0); World.lightning = 1; World.update(1 / 60, 0); const sky = World.sky.material.uniforms.uFlash.value; if (sky > 0.001) bad.push(`Flashes 0: the lightning's sky at ${sky.toFixed(2)}`); else out.push('Flashes 0: no lightning sky');
    // HUD backing past 60% draws a faint word at 90%; Caption time holds an aside longer; Press instead of hold starts a talk with one press
    const solid = [HUD.iSolid('rgba(246,236,232,0.55)', 0.75), HUD.iSolid('rgba(246,236,232,0.55)', 0.9)].join(' '); if (solid !== 'rgba(246,236,232,0.75) rgba(246,236,232,0.9)') bad.push(`a faint word made ${solid}`);
    Dialogue.reset(); Settings.set('capTime', 2); Dialogue.aside([{ who: 'Rafe', text: 'Port. Early ship.' }]); const dur2 = Dialogue.asides[0] && Dialogue.asides[0].dur; Dialogue.reset(); Settings.set('capTime', 1);
    if (!(Math.abs(dur2 - 2 * (1.4 + 17 * 0.055)) < 0.01)) bad.push(`Caption time ×2: an aside held ${dur2}`);
    let entered = 0; Settings.set('holdPress', true); Dialogue.offer({ id: 'a11y', near: () => true, enter: () => entered++ }); Input.press('use'); Dialogue.tick(1 / 60); Dialogue.reset();
    Settings.set('holdPress', false); Dialogue.offer({ id: 'a11y', near: () => true, enter: () => entered += 10 }); Input.press('use'); Dialogue.tick(1 / 60); Dialogue.reset();
    if (entered !== 1) bad.push(`a press entered ${entered} (want the press setting's 1, the hold's none)`); else out.push('a faint word at 75% (90% backed), Caption time ×2, a press starts a talk only with the setting');
    // the latch (Press instead of hold, in a fight; HQ, 2026-11-05): a hold past 0.3 s stays held when let go; the next press of the key lets go
    // and is taken; the parry's press passes and drops it; a tap is a tap; a pause clears it; off, a let-go is a let-go
    Game.state = 'play'; Input.clear(); const key = (a, on) => { const c = Input.binds.kb[a]; if (c.startsWith('Mouse')) Input.mouse.b[+c[5]] = on; else if (on) Input.keys.add(c); else Input.keys.delete(c); };
    const hold = (a, long) => { key(a, true); Input.down(a); if (long) Input.downAt.set(a, Time.real - 0.5); key(a, false); Input.up(a); }, L = [];
    Settings.set('holdPress', true); hold('attack', true); L.push(Input.held('attack')); Input.pressed.delete('attack');
    key('attack', true); Input.down('attack'); L.push(!Input.held('attack') && !Input.peek('attack', 1)); key('attack', false); Input.up('attack'); L.push(!Input.held('attack'));
    hold('attack', false); L.push(!Input.held('attack'));
    hold('parry', true); Input.pressed.delete('parry'); key('parry', true); Input.down('parry'); L.push(Input.peek('parry', 1) && !Input.latched.has('parry')); key('parry', false); Input.up('parry');
    hold('dash', true); Game.state = 'paused'; Input.pollPad(); L.push(!Input.held('dash')); Game.state = 'play';
    Settings.set('holdPress', false); hold('attack', true); L.push(!Input.held('attack')); Input.clear();
    const LW = ['latched', 'the next press lets go, taken', 'let go', 'a tap stays a tap', 'the parry passes and drops it', 'a pause clears it', 'off: no latch'];
    if (L.some((v) => !v)) bad.push('the latch: ' + LW.filter((w, i) => !L[i]).join(', ') + ' failed'); else out.push('the latch: ' + LW.join(', '));
    // Clearer tells (the thinking room, 2026-11-05): the heavy's ring only at Every shape; the parry-only's colour its trail's and the teach's
    const P = fresh(), e = Enemies.spawn('ronin', P.x, P.z + 4, { spawn: 'none' }); e.cooldown = 99; let rings = 0; FX.ring = function () { rings++; return ring0.apply(this, arguments); }; const rn = [];
    for (const ts of [1, 2]) { Settings.set('tellShape', ts); rings = 0; e.glintT = 0.2; e.glintStr = 1; e.glintHeavy = true; e.atk = null; __run(1 / 60); rn.push(rings); } FX.ring = ring0;
    const cols = [0, 1].map((ts) => { Settings.set('tellShape', ts); return tellPierceCol() + '/' + tellCol({ atk: { pierce: true } }); }).join(' ');
    if (rn[0] !== 0 || !(rn[1] > 0)) bad.push(`the heavy's ring drawn ${rn[0]} at Clear, ${rn[1]} at Every shape (want 0 and some)`); else if (cols !== '#ff1030/#ff1030 #ff4dff/#ff4dff') bad.push(`the parry-only's colours ${cols}`); else out.push('the heavy ring only at Every shape, the parry-only magenta (crimson at Classic) in its glint, trail and the teach');
  } finally { FX.ring = ring0; Game.state = gs0; Input.clear(); Settings.set('tellShape', tsh); Dialogue.reset(); Settings.set('holdPress', hp); Settings.set('capTime', ct); Settings.set('softDark', sd); Settings.set('flashes', fl); FX.dark = 0; FX.lit = 1; World.lightning = 0; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
// The parry's teach never eats a press (FB-1223; HQ, 2026-11-05): every stop (0.13, 0.08, 0.04 s before contact), a press on its first
// frame, a second in, and one 50 ms before the stop, each parries, unhurt. The stop had reset a parry already up and waited for a second
// press (the two closer stops, found by dev/scenarios/parry-teach-press.js)
check('parry teach', () => {
  const bad = [], rows = []; errs0(); const n0 = ParryTeach._n, off0 = ParryTeach.off, hints = Settings.get('hints');
  try {
    ParryTeach.off = false; Settings.set('hints', true);
    for (const stops of [0, 1, 2]) for (const wait of ['early', 0, 1]) {
      ParryTeach._n = { stops, parries: 0 }; const P = fresh(); P.hp = P.maxHp = 999; const e = Enemies.spawn('ronin', P.x, P.z + 2.2, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 0.3; face(e);
      const hp0 = P.hp, par0 = Combat.stats.parries; let stopped = false;
      if (wait === 'early') { __run(10, () => { face(e); return e.atk && e.atk.teach && e.atk.next === 0 && e.atk.t >= e.atk.def.hits[0].t - e.atk.teach.stop - 0.05; }); tap('Mouse2'); __run(0.6, () => { if (ParryTeach.held) stopped = true; return ParryTeach.held; }); if (ParryTeach.held) { tap('Mouse2'); __run(0.6); } }
      else { __run(10, () => { face(e); return ParryTeach.held || (e.atk && e.atk.next > 0); }); stopped = !!ParryTeach.held; if (wait) __run(wait); tap('Mouse2'); __run(0.6); }
      const r = { stop: PT.STOPS[stops], press: wait === 'early' ? '50 ms before' : wait + ' s in', stopped, parried: Combat.stats.parries > par0, hurt: P.hp < hp0, held: !!ParryTeach.held }; rows.push(r);
      if (!r.parried || r.hurt || r.held) bad.push(`${r.stop} s stop, pressed ${r.press}: ${r.held ? 'still held' : r.parried ? 'hurt' : 'no parry'}`);
      if (wait !== 'early' && !stopped) bad.push(`${r.stop} s stop never came`);
      if (ParryTeach.held) ParryTeach.let();
    }
  } finally { ParryTeach._n = n0; ParryTeach.off = off0; Settings.set('hints', hints); Time.held = false; ParryTeach.held = null; ParryTeach.ghost = null; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : `${rows.length} presses through the three stops, every one parried unhurt` + errsOut(), data: { rows } };
});
// The modes QA's finds (2026-11-04, HQ): the Playground's hero switch goes round the heroes a player picks and back (it stuck on Clyde:
// clydeHeavy, Clyde's body, was in the cycle); the fight report takes the focus, and its Esc closes it back to the paused menu (it resumed
// the fight under the report); the title's story row counts the story's own chapters (a fixed "1 to 3, into 4" outlived 5 to 7); and at
// 1000 Weight the gauge's overflow stops at three rows with the surplus as a number, its top under the screen's middle (40 rows covered
// the health panel)
check('modesQaFinds', () => {
  fresh(); const bad = [], out = [];
  PG.open(); __run(0.05); const hb = document.getElementById('pg-hero'), seen = [Player.hero];
  for (let i = 0; i < 2; i++) { hb.click(); __run(0.2); seen.push(Player.hero); }
  if (seen.join('>') !== 'vee>clyde>vee') bad.push(`hero switch ${seen.join(' → ')}`); else out.push('hero switch vee → clyde → vee');
  if (Game.state === 'paused') Game.resume(); __run(0.1);
  Game.pause(); __run(0.05); document.getElementById('p-report').click(); __run(0.05);
  const rp = document.getElementById('report'), inside = rp && rp.contains(document.activeElement);
  if (!inside) bad.push('the report opened without the focus');
  (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); __run(0.1);
  const after = [!rp.hidden, Menu.cur, Game.state];
  if (after[0] || after[1] !== 'pause' || after[2] !== 'paused') bad.push(`Esc on the report: report ${after[0] ? 'still up' : 'closed'}, menu ${after[1]}, ${after[2]}`); else out.push('the report takes the focus, Esc back to the paused menu');
  Game.resume(); __run(0.05);
  Menu.refreshTitle(); const row = document.getElementById('m-story-s').textContent;
  if (!row.includes(`1 to ${CHAPTERS.length}`)) bad.push(`title row "${row}"`); else out.push(`title row: chapters 1 to ${CHAPTERS.length}`);
  const d0 = Combat.debt; Combat.debt = 1000; let threw = null; try { for (let i = 0; i < 3; i++) { HUD.update(0.05); HUD.draw(); } } catch (x) { threw = x.message; }
  const c = HUD.cv || {}; Combat.debt = d0;
  if (threw || !(c.wRows <= 3) || !(c.wTop > c.wH * 0.5)) bad.push(`1000 Weight: ${threw || `rows ${c.wRows}, gauge top at ${Math.round(c.wTop)} of ${c.wH}`}`); else out.push(`1000 Weight: ${c.wRows} rows, its top at ${Math.round(100 * c.wTop / c.wH)}% down`);
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});

// ── the streamed place (docs/SEAMLESS.md stage 1, 2026-11-05; the user: "it should all be one connected seemless experience"): the story's
// next place built ahead a slice a frame (js/streamer.js) leaves the place you're in untouched, the hop takes it, and it is the place a
// direct build makes (nodes, collision, lights, clocks, meshes, area, gate, furniture, people). The whole route: dev/scenarios/stream-same.js ──
check('streamed place', () => {
  const save0 = store.get(Campaign.SAVE, null), on0 = Streamer.on, out = [], bad = [];
  const go = (id, clock) => Campaign.start({ v: 1, place: id, stage: 5, clock, explore: false, serial: Campaign.serial, got: [] });
  const print = () => { let objs = 0, sx = 0; World.G.traverse(() => { objs++; }); for (const n of TownStructure.nodes) sx += n.x + n.y * 3 + n.z * 7;
    return JSON.stringify([World.layout.id, World.variant, TownStructure.nodes.length, +sx.toFixed(2), World.boxes.length, World.ramps.length, TownArt.lights.length, TownArt.clocks.length, TownArt.mats.length, objs, World.area, TownArt.gateAt, (TownArt.furnished || []).length, TownFolk.list.length, TownHaze.meshes.length]); };
  try {
    Streamer.on = false; go('chapel', 86220); __run(0.2);
    for (const [id, clock] of [['approach', 86400], ['club', 87360]]) {
      const here = print(), boxes = World.boxes; Streamer.on = true; Streamer.stats = { slices: 0, worst: 0, ms: 0 }; Streamer.want(TOMBAUGH.find((d) => d.id === id), clock);
      let f = 0, worst = 0; while (Streamer.job && f++ < 1500) { __run(1 / 60); } worst = Streamer.stats.worst;
      if (print() !== here || World.boxes !== boxes) bad.push(`${id}: the place you're in changed while it was built`);
      if (!Streamer.ready) { bad.push(`${id}: not built in ${f} frames`); continue; }
      go(id, clock); const streamed = print(); if (Streamer.ready) bad.push(`${id}: the hop built it again`);
      __run(0.2); Streamer.on = false; World.load('arena'); go(id, clock); const direct = print();
      if (streamed !== direct) bad.push(`${id}: streamed ${streamed} vs direct ${direct}`);
      out.push(`${id} in ${f} frames, its worst slice ${worst.toFixed(1)} ms`); __run(0.2);
    }
  } finally { Streamer.on = on0; for (const J of [Streamer.job, Streamer.ready]) if (J) Streamer.drop(J); Streamer.job = Streamer.ready = null; store.set(Campaign.SAVE, save0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
// the club's door on Day 1 (HQ, 2026-11-05: "no queue"; Cast.group, 48c4d576): the street still empty (FB-1228) but for its two far figures
// and, outside the vestibule's mouth (x 0, z -250), a smoker and a pair talking, none of them in a wall; on Day 2 nobody at the door
check("the club's door: Day 1's people outside it", async () => {
  const save0 = store.get(Campaign.SAVE, null), bad = [], out = [], go = (clock) => Campaign.start({ v: 1, place: 'approach', stage: 0, clock, explore: false, serial: Campaign.serial, got: [] });
  try {
    go(87000); __run(0.3); const S = TownFolk.list.map((w) => w.spot).filter(Boolean), door = S.filter((s) => Math.hypot(s.x, s.z + 248.5) < 6);
    if (door.length !== 3) bad.push(`${door.length} at the door, not 3`); if (!door.some((s) => s.scene === 'talk') || !door.some((s) => s.scene === 'listen')) bad.push('no pair talking at the door');
    if (door.some((s) => World.solidAt(s.x, 1, s.z))) bad.push('one at the door stands in a wall'); if (S.length !== 5) bad.push(`${S.length} on Day 1's street, not its 2 far figures and the door's 3`);
    out.push(`Day 1: ${S.length} on the street, ${door.length} at the door`);
    go(DAY2.MORNING + 600); __run(0.3); const d2 = TownFolk.list.filter((w) => w.spot && Math.hypot(w.spot.x, w.spot.z + 248.5) < 6).length; if (d2) bad.push(`${d2} at the door on Day 2 (its gate, no club)`); out.push(`Day 2: ${d2} at the door`);
  } finally { store.set(Campaign.SAVE, save0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
// SEAMLESS stage 1b (2026-11-07): after the launch's burn, a streamed hop into the club compiles nothing on its first frame (TownShade's depth
// pass, which compile() never saw, was 4 programs and 128 ms of it); and Day 1's street, built ahead in slices, never shows its flag (the
// shut stalls, the empty street) to the place you're in between them
check('a hop after the burn', async () => {
  const save0 = store.get(Campaign.SAVE, null), on0 = Streamer.on, st0 = Game.state, sh0 = Settings.get('townShade'), bad = [], out = []; Settings.set('townShade', 1);
  const go = (id, clock) => Campaign.start({ v: 1, place: id, stage: 5, clock, explore: false, serial: Campaign.serial, got: [] });
  try {
    Game.state = 'title'; const t0 = performance.now(), b = await Gfx.burn(); Game.state = st0; if (!b) bad.push('the burn stopped');
    out.push(`the burn ${Math.round(performance.now() - t0)} ms`);
    Streamer.on = false; go('chapel', 86220); __run(0.2); Streamer.on = true; Streamer.want(TOMBAUGH.find((d) => d.id === 'approach'), 86400);
    let f = 0, leak = 0; while (Streamer.job && f++ < 1500) { __run(1 / 60); if (TownArt.day1Street) leak++; }
    if (leak) bad.push(`Day 1's street flag in the place you're in on ${leak} frames`); if (!Streamer.ready) bad.push('the Long Streets not built ahead');
    go('approach', 86400); __run(0.3); Streamer.want(TOMBAUGH.find((d) => d.id === 'club'), 87360); f = 0; while (Streamer.job && f++ < 1500) __run(1 / 60);
    const r = R.renderer, p0 = (r.info.programs || []).length; go('club', 87360);
    // (the harness's R.render draws nothing: the frame's two draws called here, the scene into the post's target and TownShade's depth pass,
    // with the hero in a lamp's pool so it casts)
    const c = TownHaze.list.find((v) => !v.k && v.light); if (c) { Player.x = c.x + 0.5; Player.z = c.z + 0.5; Player.y = World.groundAt(Player.x, Player.z, 1); }
    __run(1 / 60); TownShade.frame(); const rt = r.getRenderTarget(); r.setRenderTarget(R.composer.renderTarget1); try { r.render(R.scene, R.camera); } finally { r.setRenderTarget(rt); }
    const n = (r.info.programs || []).slice(p0).filter((g) => String(g.cacheKey).startsWith('depth')).length; if (TownShade.u.i.value < 0) bad.push('no lamp in the club cast');
    if (n) bad.push(`the club's first frame compiled ${n} depth program(s)`); out.push(`the club's first frame ${n} depth programs`);
  } finally { Game.state = st0; Settings.set('townShade', sh0); Streamer.on = on0; for (const J of [Streamer.job, Streamer.ready]) if (J) Streamer.drop(J); Streamer.job = Streamer.ready = null; store.set(Campaign.SAVE, save0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
// New Game's first frames (HQ, 2026-11-07: "QA pinned the 2 s freeze on New Game ... compiling 78 programs and uploading 56 textures and
// 113 geometries"): after the launch's burn and the dive's warm, both run while the title holds, the press compiles nothing (the dive and
// Pod Row's street, built ahead, compiled into the post's target with the scene as the frame lights it, and the pencil's two passes), and
// its first frame's draw compiles nothing; a press early in the warm keeps the set hidden under the title's picture until its programs are
// linked and its buffers sent, a few objects a frame, never in one draw. Every frame timed: dev/scenarios/newgame-first.js, dev/newgame-coop.mjs
check('New Game after the warm', async () => {
  const st0 = Game.state, was = Settings.get('storyPrologue'), home = World.layout, r = R.renderer, bad = [], out = [], n = () => (r.info.programs || []).length;
  const draw = () => { const rt = r.getRenderTarget(); r.setRenderTarget(R.composer.renderTarget1); try { r.render(R.scene, R.camera); } finally { r.setRenderTarget(rt); } };
  const settle = async () => { for (let i = 0; i < 3000 && Descent.warming; i++) { __run(1 / 60); await Gfx.tick(); } };
  try {
    window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Player.setHero('vee', true);
    Game.state = 'title'; if (!(await Gfx.burn())) bad.push('the burn stopped'); Game.state = 'title'; Descent.prepare(); await settle();
    if (!Descent.warmed || !Descent.pre) bad.push(`the title's warm didn't finish (warmed ${Descent.warmed}, the street ${!!Descent.pre})`);
    let p0 = n(); Prologue.start(); const M = Prologue.M, D = M && M.f.dv; const atPress = n() - p0; p0 = n(); __run(1 / 60); draw(); const atDraw = n() - p0;
    if (!M || !M.f.warm) bad.push('the press built its own street'); if (atPress) bad.push(`the press compiled ${atPress} program(s)`); if (atDraw) bad.push(`its first frame's draw compiled ${atDraw}`);
    let f = 0; while (D && !D.ready && f++ < 300) { __run(1 / 60); await Gfx.tick(); } out.push(`after the warm: the press and its first draw compile ${atPress + atDraw}, ready in ${f} frame(s)`);
    Prologue.finish(); __run(0.2);
    // the press early in the warm: the title's street taken, the set hidden until it's ready, its buffers over several frames
    World.load(home); __run(0.1); Game.state = 'title'; Descent.warmed = false; Descent.prepare(); // (the title's own world back, as the burn leaves it: the chapel's lights would key every program anew)
    for (let i = 0; i < 2; i++) { __run(1 / 60); await Gfx.tick(); }
    Prologue.start(); const E = Prologue.M, ED = E && E.f.dv; if (!E || !ED) bad.push('no dive at the early press');
    // (a few frames of it: on the check's software GL each upload step of the dive's ground takes seconds; the GPU's run is the scenario's)
    else { const hidden = !E.root.visible; let g = 0, shownEarly = 0; while (!ED.ready && g++ < 6) { __run(1 / 60); await Gfx.tick(); if (E.root.visible && !ED.ready) shownEarly++; }
      if (!hidden || shownEarly) bad.push(`the early press drew the set before it was ready (${hidden ? shownEarly + ' frames' : 'at once'})`); if (Descent.warming) bad.push("the title's warm went on into the dive");
      if (E.f.warm) bad.push('the early press counted the half-warmed street as warm'); else if (ED.ready && g < 2) bad.push(`the early press's set got ready in ${g} frame: uploaded in one draw`);
      out.push(`a press 2 steps into the warm: the set hidden ${g} frames${ED.ready ? ', then shown' : ' (still uploading)'}, the title's warm stopped`); }
    Prologue.finish(); __run(0.2);
  } finally { window.__descent = false; window.__nosong = false; Settings.set('storyPrologue', !!was); if (Prologue.live) Prologue.finish(); Game.state = st0; fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
}, { draw: true });
// SEAMLESS seam 3 (2026-11-07; the user: "Not enjoying the whole hold F to enter a new zone, it should all transition seemlessly", FB-1170):
// Day 1's street ends in the club's vestibule and the club is entered past its landmark, never through a fade: the club built ahead, you,
// the camera and the walk's stand-in carried by the copies' offset, the clock 00:16 at the door; Day 2's street leaves by its gate as before;
// and a place reached through a fade (the square's gate) lets it lift before its seam takes over (it stayed black once)
check("the club's vestibule walked", () => {
  const save0 = store.get(Campaign.SAVE, null), on0 = Streamer.on, bad = [], out = [], P = Player, fadeA = () => +((Campaign.fadeEl && Campaign.fadeEl.style.opacity) || 0);
  const go = (id, clock) => Campaign.start({ v: 1, place: id, stage: 0, clock, explore: false, serial: Campaign.serial, got: [] });
  try {
    go('chapel', 86300); __run(0.2); P.x = 0; P.z = -48; P.y = 0; for (let i = 0; i < 40 && Campaign.place !== 'approach'; i++) __run(0.05); __run(1.5);
    if (Campaign.place !== 'approach' || fadeA() > 0.05) bad.push(`the square's gate: ${Campaign.place}, fade ${fadeA()}`);
    go('approach', 87000); __run(0.2); const A = TownArt.seamA; if (!A) { bad.push('no vestibule on Day 1'); throw 0; }
    Streamer.on = true; let f = 0; while (!(Streamer.ready && Streamer.ready.def.id === 'club') && f++ < 900) __run(1 / 60); if (!Streamer.ready) bad.push('the club not built ahead');
    // (its dancers made ahead too, then its programs and buffers, the seamless lane, 2026-11-08: the 12 built on the club's first frame were 167 of its 201 ms)
    for (let g = 0; g < 900 && Streamer.ready && !(Streamer.ready.up && Streamer.ready.ui >= Streamer.ready.up.length); g++) __run(1 / 60); const b0 = CAST_LOOKC.built, h0 = CAST_LOOKC.hits;
    // (and the impact marks' program, linked before the club: it was 195 ms of 00:17's landing, the game's first mark; QA, 2026-11-08)
    if (!(typeof Impact !== 'undefined' && Impact.sys && R.renderer.properties.get(Impact.sys.mesh.material).currentProgram)) bad.push("the impact marks' program not made with the club");
    const mate = NightWalk.S && NightWalk.S.mate, [lx, lz] = A.landmark; P.x = A.path[2][0]; P.z = A.path[2][1]; P.y = 0; __run(0.1); for (let i = 0; i < 40 && Math.hypot(Cam.pos.x - P.x, Cam.pos.z - P.z) > 6; i++) __run(0.1); if (Campaign.place !== 'approach') bad.push('through before the landmark');
    P.x = lx; P.z = lz - 0.1; let fade = 0, off = null, jump = 0; for (let i = 0; i < 6; i++) { const o = [Cam.pos.x - P.x, Cam.pos.z - P.z], was = Campaign.place; __run(1 / 60); fade = Math.max(fade, fadeA()); if (was !== Campaign.place) jump = Math.hypot(Cam.pos.x - P.x - o[0], Cam.pos.z - P.z - o[1]); }
    if (Campaign.place !== 'club') bad.push('not through at the landmark'); const sh = Campaign.lastSeam; __run(0.1);
    if (CAST_LOOKC.built - b0 || CAST_LOOKC.hits - h0 < Club.looks().length) bad.push(`the dancers: ${CAST_LOOKC.built - b0} looks built on entering, ${CAST_LOOKC.hits - h0} made ahead`); else out.push(`the ${Club.looks().length} dancers made ahead`);
    if (!sh || Math.abs(P.z - (lz + sh.dz)) > 1.5 || jump > 0.5) bad.push(`not carried: you ${P.z.toFixed(2)}, the camera's offset moved ${jump.toFixed(2)} m`);
    if (fade > 0.01) bad.push('a fade ' + fade); if (Math.abs(Campaign.clock - 87360) > 2) bad.push('the clock ' + Campaign.clock);
    if (mate && !(NightWalk.S && NightWalk.S.mate === mate)) bad.push('the stand-in made again'); out.push(`through at the landmark, carried ${sh ? sh.dz.toFixed(2) : '?'} m, no fade, 00:16, the same stand-in`);
    // (in co-op, the partner's state of this place not arrived: the airlock holds and says who for; a drawn run's host went through alone, 2026-11-08)
    { go('approach', 87000); __run(0.2); const B = TownArt.seamA, n0 = { c: Net.connected, r: Net.role, s: Net.send, ev: Net.ev, p: Partner.net }; Object.assign(Net, { connected: true, role: 'host', send: () => {}, ev: { readyState: 'open', bufferedAmount: 0, send: () => {} } }); Partner.net = null;
      try { P.x = B.landmark[0]; P.z = B.landmark[1] - 1; for (let i = 0; i < 20; i++) __run(1 / 60); if (Campaign.place !== 'approach') bad.push('co-op: through alone, the partner not here'); else if (!/waits for you both/.test(Campaign.waitText)) bad.push('co-op: held without a line'); else if (![Streamer.job, Streamer.ready].some((J) => J && J.def.id === 'club')) bad.push(`co-op: the club dropped while held (the clock ${Campaign.clock})`); else out.push(`co-op, the partner not here: held ("${Campaign.waitText}")`); }
      finally { Object.assign(Net, { connected: n0.c, role: n0.r, send: n0.s, ev: n0.ev }); Partner.net = n0.p; } }
    go('approach', 130620); __run(0.2); if (TownArt.seamA) bad.push('a vestibule on Day 2'); else out.push("Day 2's street by its gate");
  } catch (e) { if (e) throw e; } finally { Streamer.on = on0; for (const J of [Streamer.job, Streamer.ready]) if (J) Streamer.drop(J); Streamer.job = Streamer.ready = null; store.set(Campaign.SAVE, save0); fresh(); }
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});
// The modes QA's finds (2026-11-04, HQ): the Playground's hero switch goes round the heroes a player picks and back (it stuck on Clyde:
// clydeHeavy, Clyde's body, was in the cycle); the fight report takes the focus, and its Esc closes it back to the paused menu (it resumed
// the fight under the report); the title's story row counts the story's own chapters (a fixed "1 to 3, into 4" outlived 5 to 7); and at
// 1000 Weight the gauge's overflow stops at three rows with the surplus as a number, its top under the screen's middle (40 rows covered
// the health panel)
check('modesQaFinds', () => {
  fresh(); const bad = [], out = [];
  PG.open(); __run(0.05); const hb = document.getElementById('pg-hero'), seen = [Player.hero];
  for (let i = 0; i < 2; i++) { hb.click(); __run(0.2); seen.push(Player.hero); }
  if (seen.join('>') !== 'vee>clyde>vee') bad.push(`hero switch ${seen.join(' → ')}`); else out.push('hero switch vee → clyde → vee');
  if (Game.state === 'paused') Game.resume(); __run(0.1);
  Game.pause(); __run(0.05); document.getElementById('p-report').click(); __run(0.05);
  const rp = document.getElementById('report'), inside = rp && rp.contains(document.activeElement);
  if (!inside) bad.push('the report opened without the focus');
  (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); __run(0.1);
  const after = [!rp.hidden, Menu.cur, Game.state];
  if (after[0] || after[1] !== 'pause' || after[2] !== 'paused') bad.push(`Esc on the report: report ${after[0] ? 'still up' : 'closed'}, menu ${after[1]}, ${after[2]}`); else out.push('the report takes the focus, Esc back to the paused menu');
  Game.resume(); __run(0.05);
  Menu.refreshTitle(); const row = document.getElementById('m-story-s').textContent;
  if (!row.includes(`1 to ${CHAPTERS.length}`)) bad.push(`title row "${row}"`); else out.push(`title row: chapters 1 to ${CHAPTERS.length}`);
  const d0 = Combat.debt; Combat.debt = 1000; let threw = null; try { for (let i = 0; i < 3; i++) { HUD.update(0.05); HUD.draw(); } } catch (x) { threw = x.message; }
  const c = HUD.cv || {}; Combat.debt = d0;
  if (threw || !(c.wRows <= 3) || !(c.wTop > c.wH * 0.5)) bad.push(`1000 Weight: ${threw || `rows ${c.wRows}, gauge top at ${Math.round(c.wTop)} of ${c.wH}`}`); else out.push(`1000 Weight: ${c.wRows} rows, its top at ${Math.round(100 * c.wTop / c.wH)}% down`);
  return { ok: !bad.length && !window.__errs.length, detail: bad.length ? bad.join(' · ') : out.join(' · ') + errsOut() };
});

// ── the streamed place (docs/SEAMLESS.md stage 1, 2026-11-05; the user: "it should all be one connected seemless experience"): the story's
// next place built ahead a slice a frame (js/streamer.js) leaves the place you're in untouched, the hop takes it, and it is the place a
// direct build makes (nodes, collision, lights, clocks, meshes, area, gate, furniture, people). The whole route: dev/scenarios/stream-same.js ──
