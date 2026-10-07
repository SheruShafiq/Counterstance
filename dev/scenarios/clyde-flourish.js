// Clyde's flourishes (CS-222, FB-402, 2026-10-07): each one from its real trigger where the harness can make it (a heavy parry for the neck,
// a kill for the spin, the gold reload for the flip-cock, a new rung for the look-over, rest after a fight for the roll and the shoulder),
// x-ray sticks of him from the front-left through it, the play camera at its peak, and the rules checked: it ran, the gun's angle came back
// unwound after a spin or a flip, and aiming cuts one dead.
//   node dev/tools/run.mjs dev/scenarios/clyde-flourish.js [--arg only=neck,spin,flip,inspect,roll,shoulder] [--arg kit=heavy]
const P = Player, ONLY = String(ARGS.only || 'neck,spin,flip,inspect,roll,shoulder').split(','), keepK = Variant.get('clydeKit');
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
Variant.set('clydeKit', ARGS.kit || 'heavy'); P.setHero('clyde', true); window.__cells = [];
const G = () => P.gun;
const clear = () => { for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; };
const fresh = () => { clear(); place(-95, 7, Math.PI); P.vx = P.vz = P.vy = 0; P.state = 'free'; P.hp = P.maxHp; G().fl = null; G().restT = -99; G().aimT = 0; __run(0.5); };
const xray = (label) => {
  const J = P.J, c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 300, 300);
  const a = P.yaw + 0.7, rx = -Math.cos(a), rz = Math.sin(a), S = 118, ox = 150, oy = 268;
  const pt = (v) => [ox - ((v.x - P.x) * rx + (v.z - P.z) * rz) * S, oy - (v.y - P.y) * S];
  const line = (col, w, ...vs) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); vs.forEach((v, i) => { const [x, y] = pt(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  line('#5aa8ff', 3, J.hpL, J.knL, J.ftL); line('#5aa8ff', 4, J.shL, J.elL, J.haL); line('#d8d2c4', 4, J.hip, J.neck); line('#d8d2c4', 2, J.shL, J.shR); line('#ff6a5a', 3, J.hpR, J.knR, J.ftR); line('#ff6a5a', 4, J.shR, J.elR, J.haR);
  const gb = J.haR.clone().addScaledVector(J.bDir, -0.3), gm = J.haR.clone().addScaledVector(J.bDir, 0.56); line('#ffcf5a', 4, gb, gm); // the gun (its muzzle end longer)
  const [hx, hy] = pt(J.head); g.strokeStyle = '#d8d2c4'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 0.11 * S, 0, TAU); g.stroke();
  const [nx, ny] = pt(J.head.clone().addScaledVector(J.faceF, 0.16)); g.beginPath(); g.moveTo(hx, hy); g.lineTo(nx, ny); g.stroke(); // where he's looking
  g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(label, 6, 16); window.__cells.push(c); };
const play = (label) => { Game.draw(0); __cell(label, P.x, P.y + 1.2, P.z, 300); };
const out = {};
// watch one: n x-rays across T seconds, one play frame at its middle; what it was, if it ran and the gun's bP before and after
const watch = (name, T, n = 6) => {
  const k0 = G().fl ? G().fl.k : null; let ran = false, peak = 0; const bp0 = P.anim.pose.bP;
  for (let i = 0; i < n; i++) { __run(T / n, () => { const F = G().fl; if (F && F.u > 0) { ran = true; peak = Math.max(peak, F.u); } }); xray(`${name} ${Math.round((i + 1) * T / n * 1000)}ms`); if (i === Math.floor(n / 2)) play(`${name} (play)`); }
  __run(0.4); return { queued: k0, ran, reached: +peak.toFixed(2), bPdrift: +(P.anim.pose.bP - bp0).toFixed(2), left: G().fl ? G().fl.k : null };
};
if (ONLY.includes('neck')) { // a heavy parry, planted: the strain, the shove; then the neck
  fresh(); window.__auto = true; const e = Enemies.spawn('ronin', P.x, P.z - 2.2, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; P.faceTo(e.x, e.z); __run(0.2);
  e.startMelee(HERALD.cleave); let n = 0; __run(2.6, () => { if (P.state === 'strain') n++; }); window.__auto = false; clear();
  out.neck = Object.assign({ strainFrames: n }, watch('neck', 1.5));
}
if (ONLY.includes('spin')) { // a kill (the body's own path: the definition's onKill)
  fresh(); const e = Enemies.spawn('ronin', P.x, P.z - 5, { spawn: 'none' }); __run(0.1); P.def.onKill && P.def.onKill(P, e); G().aimT = 0.6; // (a kill shot leaves him aiming: it waits)
  out.spin = watch('spin', 1.6, 8);
}
if (ONLY.includes('flip')) { fresh(); Gun.reloadFx(P, true); out.flip = watch('flip', 1.1); }
if (ONLY.includes('inspect')) { fresh(); const lv = G().level; let i = lv + 1; const was = G().ladder; while (G().ladder === was && i < lv + 80) Gun.setLevel(P, i++); out.inspect = Object.assign({ to: G().ladder }, watch('inspect', 1.5)); }
if (ONLY.includes('roll') || ONLY.includes('shoulder')) { // at rest, nothing near: past 6 s, the roll; the next time, the shoulder
  fresh(); G().restT = 0; __run(6.2); out.roll = watch('rest1', 2.6); G().restT = 5.9; __run(0.2); out.shoulder = watch('rest2', 2.2);
}
{ // the rule: aiming cuts one dead
  fresh(); Flourish.start(P, 'roll'); __run(0.5); const was = G().fl && G().fl.k; G().aimT = 0.5; __run(1 / 60); out.cut = { was, after: G().fl ? G().fl.k : null };
}
{ const all = window.__cells; window.__cells = all.slice(0, 24); await __sheet('clyde_flourish', 6); window.__cells = all.slice(24); if (window.__cells.length) await __sheet('clyde_flourish2', 6); } // (two sheets: a picture that stays readable)
Variant.set('clydeKit', keepK);
return { out, errs: __errs.slice(0, 5) };
