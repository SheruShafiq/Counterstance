// The parry, taught (parryteach.js, FB-1223): a ronin's first blows in the Playground. The first three stop the world just inside the
// window (is the blade still? how far from contact?), the press lets it go and the parry plays at full speed (its freeze <= 55 ms); the
// fourth doesn't stop. Then a missed blow and its 2 s ghost. Then co-op's teach (Time.coop stubbed in this one page): no stop, the slower
// wind-up, a press 0.25 s early still answers. Strips: dev/shots/parry_teach_<n>.jpg (4 × 4 frames, the HUD included).
//   node dev/tools/run.mjs dev/scenarios/parry-teach.js
const P = Player, frames = [], sheets = [], out = { stops: [], fourth: null, miss: null, coop: {} }; let sheetN = 0;
const grab = (label) => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 480; c.height = 270; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 480, 270); g.drawImage(hud, 0, 0, 480, 270); g.fillStyle = '#ff0'; g.font = '13px monospace'; g.fillText(label, 6, 264); frames.push(c); if (frames.length === 16) flush(); };
const flush = () => { if (!frames.length) return; const s = document.createElement('canvas'); s.width = 1920; s.height = 1080; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1920, 1080); frames.forEach((c, i) => g.drawImage(c, (i % 4) * 480, Math.floor(i / 4) * 270)); frames.length = 0; sheets.push(fetch(`/shot?name=parry_teach_${++sheetN}`, { method: 'POST', body: s.toDataURL('image/jpeg', 0.85) })); };
ParryTeach.off = false; ParryTeach._n = { stops: 0, parries: 0 }; Settings.set('hints', true);
let E;
const fresh = () => { __reseed(3); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
  P.setHero('vee', true); place(-95, 7, 0); P.hp = P.maxHp = 999; __run(0.5); Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.12; __run(0.3);
  E = Enemies.spawn('ronin', P.x + Math.sin(P.yaw) * 2.3, P.z + Math.cos(P.yaw) * 2.3, { spawn: 'none' }); E.hp = E.maxHp = 9999; E.cooldown = 0.3; };
// waits for the ronin's next cut; returns at its stop (or, unstopped, at contact)
const toBlow = (tag, every = 6) => { let n = 0; __run(10, () => { n++; if (n % every === 0) grab(`${tag} ${E.state}`); return ParryTeach.held || (E.atk && E.atk.next > 0); }); };
fresh();
for (let b = 0; b < 4; b++) {
  const par0 = Combat.stats.parries; toBlow(`blow ${b + 1}`, b ? 30 : 8);
  if (ParryTeach.held) {
    const at = E.atk, h = at.def.hits[0], t0 = at.t, tip0 = E.J.tip.clone();
    __run(0.25); grab(`blow ${b + 1} · STOP (${((h.t - t0) * 1000).toFixed(0)} ms to contact)`); __run(0.6); grab(`blow ${b + 1} · still stopped 0.6 s on`);
    const still = at.t === t0 && E.J.tip.distanceTo(tip0) < 1e-6;
    tap('Mouse2'); let hs = 0; __run(0.5, (i) => { hs = Math.max(hs, Time.hitstop); if (i < 6 || i % 4 === 0) grab(`blow ${b + 1} · pressed +${i + 1}f ${P.state}`); });
    out.stops.push({ msToContact: +((h.t - t0) * 1000).toFixed(0), stillWhileStopped: still, parried: Combat.stats.parries > par0, maxFreezeMs: +(hs * 1000).toFixed(0) });
  } else { tap('Mouse2'); __run(0.5); out.fourth = { stopped: false, parriedOnTime: Combat.stats.parries > par0 }; }
  E.cooldown = 0.3; __run(0.6);
}
flush();
// a miss: no press; the ghost for 2 s
toBlow('miss', 30); const hp0 = P.hp; __run(0.3, () => P.hp < hp0); const g = ParryTeach.ghost; for (let i = 0; i < 8; i++) { __run(0.25); grab(`miss · ghost ${((i + 1) * 0.25).toFixed(2)} s`); }
out.miss = { hit: P.hp < hp0, ghost: g ? (g.press === null ? 'NO PARRY' : g.press) : null, ghostGoneAfter2s: !ParryTeach.ghost };
flush();
// co-op: stubbed Time.coop; no stop, the slower wind-up, an early press answers
{ const d = Object.getOwnPropertyDescriptor(Time, 'coop'); Object.defineProperty(Time, 'coop', { get: () => true, configurable: true });
  ParryTeach._n = { stops: 0, parries: 0 }; fresh(); let t0 = null, t1 = null, stopped = false;
  __run(10, () => { if (ParryTeach.held) stopped = true; if (E.state === 'attack' && t0 === null) t0 = Time.game; if (E.atk && E.atk.teach && t1 === null && E.atk.t >= E.atk.def.hits[0].t - 0.25 * PT.TELL) { t1 = Time.game; return true; } });
  const par0 = Combat.stats.parries; tap('Mouse2'); __run(0.6);
  out.coop = { stopped, teachK: E.atk ? E.atk.teach && E.atk.teach.k : 'n/a', windUpSec: t1 !== null ? +(t1 - t0 + 0.25).toFixed(2) : null, earlyPress250msParried: Combat.stats.parries > par0 };
  delete Time.coop; Object.defineProperty(Time, 'coop', d); }
// the guest's teach (NET_PROTO 20): the host teaches a blow at a partner whose state says they're learning; the strike carries the flag
{ const d = Object.getOwnPropertyDescriptor(Time, 'coop'); Object.defineProperty(Time, 'coop', { get: () => true, configurable: true });
  const pn = Partner.net, sent = [], send = Net.send; Partner.net = { ...(pn || {}), pt: 1 }; const fake = { P: Partner, remote: false }, def = { hits: [{}] };
  const yes = ParryTeach.teachable(fake, def); Partner.net.pt = 0; const no = ParryTeach.teachable(fake, def);
  Net.send = (k, m) => sent.push(m); Net.strikeRemote(null, { kind: 'melee', weight: 'light', dmg: 1, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, teach: true }); Net.send = send; Net.pending.clear();
  out.guest = { teachesALearningPartner: yes, notALearntOne: !no, strikeCarriesTeach: sent[0] && sent[0].s.teach === 1, proto: NET_PROTO };
  Partner.net = pn; delete Time.coop; Object.defineProperty(Time, 'coop', d); }
ParryTeach.off = true; await Promise.all(sheets);
return { ...out, sheets: sheetN, errs: __errs.slice(0, 3) };
