// Clyde's parries by limb in live play (CS-222, FB-374, 2026-10-07): the real enemies' real blows, every one parried (__auto), and
// for each: which limb took it (the log), and x-ray sticks of him from the front (his left limbs blue, the right red, the gun gold) at
// the contact, the follow-through and after; then the same from the game's own camera. Also the projectiles and a beam (Deflect.fx with
// a made-up blow: no enemy needed for the look).
//   node dev/tools/run.mjs dev/scenarios/clyde-parries.js [--arg only=dancer,ronin,thrust,low,brute,sweep,duelist,herald,shell,bullet,beam,bolt] [--arg kit=heavy]
const P = Player, V3 = THREE.Vector3, ONLY = String(ARGS.only || 'dancer,ronin,thrust,low,brute,sweep,duelist,herald,shell,bullet,beam,bolt,wave,side').split(',');
const keepK = Variant.get('clydeKit');
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
Variant.set('clydeKit', ARGS.kit || 'heavy'); P.setHero('clyde', true); window.__cells = [];
const log = [], seen = [];
const was = P.onParry.bind(P); P.onParry = function (s, heavy, cls) { was(s, heavy, cls); seen.push({ cls, dy: +(s.y - (P.y + 1.25)).toFixed(2), limb: P.limb, clip: Object.keys(A).find((k) => A[k] === P.anim.clip || A[k] === P.anim.overlay) || '?', state: P.state }); };
const fresh = () => { for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; place(-95, 7, Math.PI); P.vx = P.vz = P.vy = 0; P.state = 'free'; P.hp = P.maxHp; P.rust = 0; Combat.flow.active = false; __run(0.5); };
const xray = (label, view = 'left') => { // from his left side (the limbs that parry), or his front
  const J = P.J, c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 300, 300);
  const a = P.yaw + (view === 'left' ? -Math.PI / 2 : 0.5), fx = Math.sin(a), fz = Math.cos(a), rx = -fz, rz = fx, S = 118, ox = 150, oy = 268, o = { x: P.x, z: P.z };
  const pt = (v) => [ox - ((v.x - o.x) * rx + (v.z - o.z) * rz) * S, oy - (v.y - P.y) * S];
  g.strokeStyle = '#3a3f4a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, oy); g.lineTo(300, oy); g.stroke();
  const line = (col, w, ...vs) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); vs.forEach((v, i) => { const [x, y] = pt(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  line('#5aa8ff', 3, J.hpL, J.knL, J.ftL); line('#5aa8ff', 4, J.shL, J.elL, J.haL);
  line('#d8d2c4', 4, J.hip, J.neck); line('#d8d2c4', 2, J.hpL, J.hpR); line('#d8d2c4', 2, J.shL, J.shR);
  line('#ff6a5a', 3, J.hpR, J.knR, J.ftR); line('#b04a3d', 3, J.shR, J.elR, J.haR);
  const gb = J.haR.clone().addScaledVector(J.bDir, -0.3), gm = J.haR.clone().addScaledVector(J.bDir, 0.56); line('#ffcf5a', 3, gb, gm);
  const [hx, hy] = pt(J.head); g.strokeStyle = '#d8d2c4'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 0.11 * S, 0, TAU); g.stroke();
  for (const e of Enemies.list) if (e.alive && e.J) { g.strokeStyle = '#7a5050'; g.lineWidth = 2; g.beginPath(); const p1 = pt(e.J.haR), p2 = pt(e.J.tip); g.moveTo(...p1); g.lineTo(...p2); g.stroke(); } // the enemy's weapon, faint
  g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(label, 6, 16); window.__cells.push(c); };
const play = (label) => { Game.draw(0); __cell(label, P.x, P.y + 1.1, P.z, 380); };
// run until n parries have landed (or t s), drawing the x-ray at +1, +3 and +8 frames after each
const watch = (name, maxT, nShow = 3, game = 1) => {
  const n0 = seen.length; let shown = 0, k = -1, at = 0;
  __run(maxT, (i) => { if (seen.length > n0 + shown && k < 0 && shown < nShow) { k = 0; at = seen.length - 1; } if (k >= 0) { k++; const s = seen[at]; if (k === 6 || k === 11 || k === 21) xray(`${name}#${at - n0 + 1} ${s.limb} +${k - 1}f`); if (k === 6) xray(`${name}#${at - n0 + 1} front +5f`, 'front'); if (k === 13 && shown < game) play(`${name} ${s.limb} (play)`); if (k >= 21 || (k > 1 && seen.length - 1 > at)) { k = -1; shown++; } } });
  return seen.slice(n0).map((s) => `${s.cls}/${s.limb}/${s.clip}${s.state === 'strain' ? '/strain' : ''} dy ${s.dy}`);
};
const enemy = (type) => { const e = Enemies.spawn(type, P.x, P.z - 2.2, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.postureMax = 999; e.yaw = 0; e.cooldown = 99; return e; };
window.__auto = true;
const out = {};
const melee = (name, type, start, t = 2.2, nShow = 3) => { if (!ONLY.includes(name)) return; fresh(); const e = enemy(type); P.faceTo(e.x, e.z); __run(0.2); start(e); out[name] = watch(name, t, nShow); };
melee('dancer', 'dancer', (e) => e.startHundred(8), 1.8, 4);
melee('ronin', 'ronin', (e) => e.startMelee(MELEE.slash), 1.4, 1);
melee('thrust', 'ronin', (e) => e.startMelee(MELEE.thrust), 1.4, 1);
melee('low', 'ronin', (e) => e.startMelee({ wind: A.R_WIND_H, hits: [{ t: 0.5, clip: 'S', st: 0.08, dmg: 10, weight: 'light', range: 2.6, half: 80, lunge: 2, yOff: -0.6 }], end: 1 }), 1.2, 1);
melee('brute', 'brute', (e) => e.startMelee(MELEE.slam), 2.2, 1);
melee('sweep', 'brute', (e) => e.startMelee(MELEE.sweep), 2.8, 2);
melee('duelist', 'duelist', (e) => e.startMelee(CROSS), 2, 2);
melee('herald', 'herald', (e) => e.startMelee(HERALD.cleave), 2.6, 1);
// what comes from afar: Deflect with a made-up blow (Combat.answer, the same path a real one takes)
const far = (name, s) => { if (!ONLY.includes(name)) return; fresh(); const n0 = seen.length; Combat.answer(Object.assign({ x: P.x, y: P.y + 1.3, z: P.z - 0.5, fx: P.x + 0.3, fy: P.y + 1.4, fz: P.z - 8, friendly: true }, s), false); let k = 0; __run(0.5, () => { k++; if (k === 6 || k === 11 || k === 21) xray(`${name} ${P.limb} +${k}f`); if (k === 6) xray(`${name} front +6f`, 'front'); if (k === 13) play(`${name} (play)`); if (s.kind === 'beam' && k < 24) Combat.answer(Object.assign({ x: P.x, y: P.y + 1.3, z: P.z - 0.5, fx: P.x, fy: P.y + 1.4, fz: P.z - 8, friendly: true }, s), true); }); out[name] = seen.slice(n0, n0 + 2).map((q) => `${q.cls}/${q.limb}/${q.clip}`).concat([`beamAt ${P.beamAt ? P.beamAt.map((v) => v.toFixed(2)).join(',') : '-'}`]); };
far('shell', { kind: 'projectile', weight: 'medium', proj: { kind: 'fireball', vx: 0, vy: 0, vz: 0 } });
far('bullet', { kind: 'projectile', weight: 'light', proj: { kind: 'bullet', vx: 0, vy: 0, vz: 0 } });
far('beam', { kind: 'beam', weight: 'light' });
far('bolt', { kind: 'bolt', weight: 'heavy' });
far('wave', { kind: 'wave', weight: 'heavy', y: Player.y + 0.2 });
if (ONLY.includes('side')) { // a blow from his left, with the camera behind him: he should face it for the parry, then come back round (FB-449)
  fresh(); P.fightAt = P.time; const camY = Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw)), e = Enemies.spawn('ronin', P.x - Math.cos(P.yaw) * 2.2, P.z + Math.sin(P.yaw) * 2.2, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; __run(0.2);
  const n0 = seen.length; e.startMelee(MELEE.thrust); let at = -1, off = null, back = null; __run(2.6, () => { if (at < 0 && seen.length > n0) at = P.time; if (at > 0 && off === null && P.time - at > 0.15) off = Math.round(wrapAngle(P.yaw - Math.atan2(e.x - P.x, e.z - P.z)) * 57.3); if (at > 0 && P.time - at > 1.2 && back === null) back = Math.round(wrapAngle(P.yaw - Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw))) * 57.3); });
  out.side = { facingTheBlowDeg: off, backOnCrosshairDeg: back };
}
window.__auto = false; P.onParry = was;
await __sheet('clyde_parries', 6);
Variant.set('clydeKit', keepK);
return { out, errs: __errs.slice(0, 5) };
