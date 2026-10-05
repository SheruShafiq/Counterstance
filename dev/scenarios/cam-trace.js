// The camera explains itself (CS-194, 2026-10-05): a fight played through (idle, run, dash, the string, parries, a Counter, hard
// lock, the touch camera-follow) and the camera recorded every frame, then summed up per segment in numbers an LLM can read: how
// far the yaw turned with no look input (rule 5: the camera never turns by itself), shake in degrees, the punch, kicks, FOV,
// distance, where the hero and the foe sit on screen and how much of the foe the hero covers. Under 1k tokens. A screenshot
// can't show any of it: this found the touch camera-follow turning the view 243° in 2 s (QUESTIONS 140).
//   node dev/tools/run.mjs dev/scenarios/cam-trace.js --swiftshader          (--arg draw=1 also saves cam_dash/parry/counter.png)
const V = THREE.Vector3, _d = new V(), _w = new V();
const deg = (r) => r * 180 / Math.PI, r2 = (x) => Math.round(x * 100) / 100, r1 = (x) => Math.round(x * 10) / 10;
const drawOn = ARGS.draw === 1; if (!drawOn) R.render = () => {}; // logic only unless asked: the camera code runs either way
Game.startPlayground(9); __run(0.6);
for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0;
__run(0.1); place(-95, 0, 0); Player.maxHp = Player.hp = 1e6; Combat.debt = 0;
const e = Enemies.spawn('ronin', -95, -4.5, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.guards = () => false;
Cam.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); Cam.pitch = 0.2; Player.yaw = Cam.yaw + Math.PI;
__run(0.8);
window.__auto = true; // every blow that reaches the hero is parried (harness)
const rows = []; let seg = 'idle', lastYaw = Cam.yaw;
const sample = () => {
  const c = R.camera; c.updateMatrixWorld();
  // the rig's intended direction (pos -> look + shoulder) vs the lens's real one: the angle between is shake + kicks
  const r = Cam.right(new V()); _w.copy(Cam.look).addScaledVector(r, Cam.cine ? 0 : Cam.shoulder).sub(Cam.pos).normalize();
  c.getWorldDirection(_d); const shakeDeg = deg(Math.acos(clamp(_d.dot(_w), -1, 1)));
  const sp = R.toScreen(Player.x, Player.y + 1.1, Player.z), es = R.toScreen(e.x, e.y + 1.1, e.z);
  // screen rects of two 1.9 m x 0.7 m figures (feet to head): how much of the foe does the hero cover?
  const rect = (x, y, z) => { const a = R.toScreen(x - r.x * 0.35, y, z - r.z * 0.35), b = R.toScreen(x + r.x * 0.35, y + 1.9, z + r.z * 0.35); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
  const hr = rect(Player.x, Player.y, Player.z), er = rect(e.x, e.y, e.z), ix = Math.max(0, Math.min(hr[2], er[2]) - Math.max(hr[0], er[0])), iy = Math.max(0, Math.min(hr[3], er[3]) - Math.max(hr[1], er[1]));
  const occ = (er[2] - er[0]) * (er[3] - er[1]) > 0 ? ix * iy / ((er[2] - er[0]) * (er[3] - er[1])) : 0, foeDist = Math.hypot(e.x - Player.x, e.z - Player.z);
  const dyaw = deg(wrapAngle(Cam.yaw - lastYaw)); lastYaw = Cam.yaw;
  rows.push({ seg, st: Player.state, yaw: deg(Cam.yaw), dyaw, pitch: deg(Cam.pitch), dist: Cam.dist, fov: c.fov,
    trauma: Cam.trauma, punch: Cam.punch, kick: Cam.kick.length(), aimKick: Math.hypot(Cam.aimKick.x, Cam.aimKick.y), roll: deg(c.rotation.z ? Cam.roll : Cam.roll),
    shakeDeg, hx: sp[0] / R.w, hy: sp[1] / R.h, ex: es[0] / R.w, ey: es[1] / R.h, camH: c.position.y - Player.y,
    camD: Math.hypot(c.position.x - Player.x, c.position.z - Player.z), occ, foeDist, heroH: (hr[3] - hr[1]) / R.h, cine: !!Cam.cine, lock: !!Player.hardLock, rel: !!Game.release, lit: FX.lit, hs: Time.hitstop > 0 });
};
const run = (sec, name, each) => { seg = name; __run(sec, (i) => { sample(); return each && each(i); }); };
run(0.5, 'idle');
hold('KeyW', true); run(0.6, 'run'); hold('KeyW', false);
tap('ShiftLeft'); run(0.5, 'dash', (i) => { if (drawOn && i === 6) __shot('cam_dash'); });
for (let i = 0; i < 5; i++) { tap('Mouse0'); run(0.28, 'string'); }
e.cooldown = 0; run(3.5, 'parries', (i) => { if (drawOn && i === 100) __shot('cam_parry'); }); e.cooldown = 99;
__run(1.6); Combat.debt = 8; hold('KeyE', true); run(PL.GATHER_LEVELS[0] + 0.15, 'gather'); hold('KeyE', false);
let cf = 0; run(12, 'counter', () => { if (Game.release) cf++; if (drawOn && cf === 40) __shot('cam_counter'); return !Game.release && cf > 0 && Player.state === 'free'; }); run(1.0, 'after-counter');
// hard lock: the target walks sideways; does the yaw move on its own?
e.alive && (e.cooldown = 99); tap('Mouse1'); const lockOn = !!Player.hardLock;
run(1.5, 'hardlock', () => { e.x += 0.04; }); if (Player.hardLock) tap('Mouse1');
// touch: Settings → Touch → Camera follows you (on by default in Modern)
Settings.set('touchMode', 1); Touch.apply(); const touchOn = Touch.on;
hold('KeyD', true); run(2, 'touch-run-right'); hold('KeyD', false);
Settings.set('touchMode', 0); Touch.apply();
// summarise each segment
const segs = {}; for (const r of rows) (segs[r.seg] = segs[r.seg] || []).push(r);
const span = (a, k) => { const v = a.map((r) => r[k]); return [r2(Math.min(...v)), r2(Math.max(...v))]; };
const summary = {}; for (const [k, a] of Object.entries(segs)) summary[k] = {
  frames: a.length, states: [...new Set(a.map((r) => r.st))].join('>'),
  yawDriftDeg: r1(a.reduce((s, r) => s + r.dyaw, 0)), maxYawStepDeg: r2(Math.max(...a.map((r) => Math.abs(r.dyaw)))),
  fov: span(a, 'fov'), dist: span(a, 'dist'), camH: span(a, 'camH'), pitchDeg: span(a, 'pitch'),
  shakeDegMax: r2(Math.max(...a.map((r) => r.shakeDeg))), traumaMax: r2(Math.max(...a.map((r) => r.trauma))), punchMax: r2(Math.max(...a.map((r) => Math.abs(r.punch)))),
  heroScreenX: span(a, 'hx'), heroScreenY: span(a, 'hy'), enemyOnScreenPct: Math.round(100 * a.filter((r) => r.ex > 0 && r.ex < 1 && r.ey > 0 && r.ey < 1).length / a.length),
  foeCoveredByHeroPct: { mean: Math.round(100 * a.reduce((q, r) => q + r.occ, 0) / a.length), max: Math.round(100 * Math.max(...a.map((r) => r.occ))), framesOver50: a.filter((r) => r.occ > 0.5).length }, foeDist: span(a, 'foeDist'), heroHeightOfScreen: span(a, 'heroH'),
  cineFrames: a.filter((r) => r.cine).length, hitstopFrames: a.filter((r) => r.hs).length, minLit: r2(Math.min(...a.map((r) => r.lit))),
};
// a compact 10 Hz strip of the whole run, one line per sample: the 'readout' an LLM would get
const strip = rows.filter((_, i) => i % 6 === 0).map((r) => `${r.seg.slice(0, 6).padEnd(6)} ${r.st.padEnd(7).slice(0, 7)} yaw${r1(r.yaw)} fov${r1(r.fov)} d${r2(r.dist)} shk${r2(r.shakeDeg)}° hero(${r2(r.hx)},${r2(r.hy)}) foe(${r2(r.ex)},${r2(r.ey)})${r.cine ? ' CINE' : ''}${r.lock ? ' LOCK' : ''}`);
const json = JSON.stringify(rows); await fetch('/shot?name=cam_trace_rows.json', { method: 'POST', body: 'data:,' + btoa(json) });
// one line per segment (the default); --arg strip=1 adds the 10 Hz strip; every frame is in dev/shots/cam_trace_rows.json
const lines = Object.entries(summary).map(([k, s]) => `${k.padEnd(15)} ${String(s.frames).padStart(3)}f ${s.states.slice(0, 28).padEnd(28)} yaw ${s.yawDriftDeg >= 0 ? '+' : ''}${s.yawDriftDeg}° (max ${s.maxYawStepDeg}°/f) · shake ≤${s.shakeDegMax}° · punch ≤${s.punchMax} · fov ${s.fov.join('-')} · dist ${s.dist.join('-')} m · hero at x ${s.heroScreenX.join('-')} · foe on screen ${s.enemyOnScreenPct}%, covered by the hero ${s.foeCoveredByHeroPct.mean}% (max ${s.foeCoveredByHeroPct.max}%)${s.cineFrames ? ` · cine ${s.cineFrames}f` : ''}${s.hitstopFrames ? ` · freeze ${s.hitstopFrames}f` : ''}${s.minLit < 1 ? ` · lights ${s.minLit}` : ''}`);
return { lockOn, touchOn, segments: lines, ...(ARGS.strip ? { strip } : {}) };
