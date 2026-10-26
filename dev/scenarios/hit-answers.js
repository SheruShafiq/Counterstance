// Every hit's answers, as a log (CS-239's per-hit table, js/hits.js): each kind of hit fired alone on a still stage, and every call that
// answers it recorded in order with its numbers: the freeze and the slow, the camera (trauma, kick, zoom, tilt, snap), the light (the
// parry's dark, the key light, the screen flash, the kill's dark frame, the red flood), the sound (every Sound call by name), the haptics,
// the victim's hold, the mark (Impact.hit). A refactor of how hits answer must leave this log the same, call for call (the order inside a
// frame may change; the numbers may not; the held beds every frame calls, the hum, the wind, the scrapes, are left out); --arg out=<name> writes it to dev/shots/<name>.json for a diff.
//   node dev/tools/run.mjs dev/scenarios/hit-answers.js --arg out=hits_before   (then _after, and diff the two)
const P = Player, log = [], out = { errs: [] }; let ev = '', on = false;
const r4 = (v) => typeof v === 'number' ? +v.toFixed(4) : Array.isArray(v) ? v.map(r4) : v && typeof v === 'object' ? (v.x !== undefined ? 'pt' : Object.fromEntries(Object.entries(v).filter(([k, x]) => typeof x !== 'function' && typeof x !== 'object').map(([k, x]) => [k, r4(x)]))) : v;
const wrap = (obj, name, label) => { const f = obj[name]; if (typeof f !== 'function' || f.__w) return; const w = function (...a) { if (on) log.push([ev, label || name, a.map(r4)]); return f.apply(this, a); }; w.__w = true; obj[name] = w; };
for (const k of ['freeze', 'slowmo']) wrap(Time, k, 'Time.' + k);
for (const k of ['addTrauma', 'kickDir', 'punchZoom', 'tilt', 'snapKick']) wrap(Cam, k, 'Cam.' + k);
for (const k of ['blackout', 'keyLight', 'screenFlash', 'killBlink', 'floodTo', 'clashWash', 'shafts']) wrap(FX, k, 'FX.' + k);
wrap(Touch, 'haptic', 'Touch.haptic'); wrap(Impact, 'hit', 'Impact.hit'); wrap(Impact, 'wall', 'Impact.wall');
for (const k of Object.keys(Sound)) if (typeof Sound[k] === 'function' && !/^_|^(update|init|start|resume|bake|tick|ensure|ctxTime|now|strainHold|rushHum|slideScrape|diveDrone|lift|wind|grappleReel|setPulse|tickAmbience|guard|pulseClock|beamGrind)$/.test(k)) wrap(Sound, k, 'Sound.' + k);
const stage = (hero) => {
  __reseed(3); Game.startPlayground(9); __run(0.3); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Dojo.clear();
  P.setHero(hero, true); place(-95, 7, 0); P.yaw = 0; P.hp = P.maxHp; Cam.yaw = Math.PI; __run(0.4); FX.reset(); Combat.streak = 0; Combat.tier = 0;
};
const foe = (dz = 1.6, hp) => { const e = Enemies.spawn('ronin', P.x, P.z + dz, { spawn: 'drop' }); __run(0.8); e.state = 'idle'; e.cooldown = 99; e.guards = () => false; if (hp) e.hp = hp; return e; }; // (it never guards: every cut lands)
const blowAt = (e, weight = 'light', o = {}) => ({ src: e, kind: 'melee', weight, dmg: 10, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: P.y + 1.3, fz: e.z, ...o });
const fire = (name, fn, sec = 0.6) => { try { ev = name; on = true; fn(); __run(sec); } catch (e) { out.errs.push(`${name}: ${e && e.stack || e}`); } finally { on = false; } };
const EVENTS = [
  ['land: vee s1', 'vee', () => { const e = foe(1.5); P.faceTo(e.x, e.z); P.startAttack('s1'); }],
  ['land: vee s3', 'vee', () => { const e = foe(1.5); P.faceTo(e.x, e.z); P.startAttack('s3'); }],
  ['kill: vee s1', 'vee', () => { const e = foe(1.5, 1); P.faceTo(e.x, e.z); P.startAttack('s1'); }],
  ['land: clyde shot', 'clyde', () => { const e = foe(4); P.faceTo(e.x, e.z); Cam.yaw = P.yaw + Math.PI; Input.press('attack'); }],
  ['hurt: medium', 'vee', () => { const e = foe(); Combat.hit(blowAt(e, 'medium')); }],
  ['hurt: big', 'vee', () => { const e = foe(); Combat.hit(blowAt(e, 'heavy', { dmg: 25 })); }],
  ['block: light', 'vee', () => { const e = foe(); Combat.block(blowAt(e)); }],
  ['block: heavy', 'vee', () => { const e = foe(); Combat.block(blowAt(e, 'heavy')); }],
  ...['light', 'medium', 'heavy'].map((w) => [`parry: ${w} (vee)`, 'vee', () => { const e = foe(); Combat.parry(blowAt(e, w)); }]),
  ...['light', 'heavy'].map((w) => [`parry: ${w} (clyde)`, 'clyde', () => { const e = foe(); Combat.parry(blowAt(e, w)); }]),
  ['parry: bolt', 'vee', () => { const e = foe(); Combat.parry(blowAt(e, 'medium', { kind: 'bolt' })); }],
  ['parry: wave', 'vee', () => { const e = foe(); Combat.parry(blowAt(e, 'heavy', { kind: 'wave' })); }],
  ['parry: beam', 'vee', () => { const e = foe(); Combat.parry(blowAt(e, 'medium', { kind: 'beam' })); }],
  ['landing: 15 m/s', 'vee', () => { P.onLand(15); }],
  ['landing: 35 m/s', 'vee', () => { P.onLand(35); }],
  ['landing: dive 40', 'vee', () => { P.state = 'dive'; P.diveImpact(40); }],
  ['landing: slam', 'vee', () => { P.groundSlam(1, [0, 1], false, 'slam'); }],
  ['landing: column', 'vee', () => { P.groundSlam(1, [0, 1], false, 'column'); }],
  ['landing: crater', 'vee', () => { P.groundSlam(1, [0, 1], false, 'crater'); }],
];
for (const [name, hero, fn] of EVENTS) { stage(hero); fire(name, fn); }
out.n = log.length; out.events = EVENTS.length;
out.byEvent = {}; for (const [e] of log) out.byEvent[e] = (out.byEvent[e] || 0) + 1;
if (ARGS.out) { const sorted = {}; for (const [e, f, a] of log) (sorted[e] ||= []).push(f + ' ' + JSON.stringify(a)); await fetch('/shot?name=' + ARGS.out + '.json', { method: 'POST', body: 'data:application/json;base64,' + btoa(unescape(encodeURIComponent(JSON.stringify(sorted, null, 1)))) }); }
out.harness = __errs.slice(0, 3);
return out;
