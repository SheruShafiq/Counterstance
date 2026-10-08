// Vee's charged sprint, the rush (FB-417, 2026-10-07: "so ducked down and taking 100s of small steps"): held at 17 and 26 m/s, the
// numbers (steps a second, metres a step, the lean, the hips' height, the feet's slip) and x-ray sticks from her side through a stride.
//   node dev/tools/run.mjs dev/scenarios/vee-rush.js [--arg styles=sprint,blade,naruto] (2026-10-08: the charged sprints, Try options → Vee → Charged sprint)
// Against the user's three references (a sprinter's form): pushLegDeg, the planted leg's angle behind the hip at toe-off (the references
// ~40°); kneeDeg, the lead thigh's angle ahead of vertical at its highest (~70°); elbowDeg, the pumping arm's bend (~90°); handUp, how
// high the front fist comes against the neck (the references: chin height, about 0).
const P = Player, V3 = THREE.Vector3; Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero('vee', true); window.__cells = []; const out = {};
const STYLES = String(ARGS.styles || 'sprint,blade,naruto').split(',');
const xray = (label) => {
  const J = P.J, c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 300, 300);
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), S = 110, ox = 150, oy = 268, pt = (v) => [ox + ((v.x - P.x) * fx + (v.z - P.z) * fz) * S, oy - (v.y - P.y) * S];
  const line = (col, w, ...vs) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); vs.forEach((v, i) => { const [x, y] = pt(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  g.strokeStyle = '#3a3f4a'; g.beginPath(); g.moveTo(0, oy); g.lineTo(300, oy); g.stroke();
  line('#5aa8ff', 3, J.hpL, J.knL, J.ftL); line('#5aa8ff', 3, J.shL, J.elL, J.haL); line('#d8d2c4', 4, J.hip, J.neck); line('#ff6a5a', 3, J.hpR, J.knR, J.ftR); line('#ff6a5a', 3, J.shR, J.elR, J.haR); line('#ffcf5a', 2, J.haR, J.tip);
  const [hx, hy] = pt(J.head); g.strokeStyle = '#d8d2c4'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 0.11 * S, 0, TAU); g.stroke();
  g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(label, 6, 16); window.__cells.push(c); };
for (const sty of STYLES) for (const v of [17, 26]) { Variant.set('veeRush', sty);
  place(-95, 7, 0); P.yaw = 0; Cam.yaw = Math.PI; hold('KeyW', true); P.sprint = true; P.rushBonus = 8; P.broke = true; __run(0.3, () => { P.vx = 0; P.vz = v; P.x = -95; P.z = 7; });
  let steps = 0, ph0 = P.runPhase, lean = 0, hip = 0, n = 0, slip = 0, pushLeg = 0, knee = 0, elbow = 0, handUp = -9; const ft = { R: null, L: null };
  const ang3 = (a, m, z) => { const u = new V3().subVectors(a, m).normalize(), w = new V3().subVectors(z, m).normalize(); return Math.acos(Math.max(-1, Math.min(1, u.dot(w)))) * 57.3; };
  __run(1, () => { P.vx = 0; P.vz = v; lean += P.anim.pose.lean; hip += P.J.hip.y - P.y; n++;
    { const J = P.J, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), ahead = (q, o) => (q.x - o.x) * fx + (q.z - o.z) * fz;
      for (const [hp, kn, f] of [[J.hpR, J.knR, J.ftR], [J.hpL, J.knL, J.ftL]]) { if (f.y - P.y < 0.03) pushLeg = Math.max(pushLeg, Math.atan2(-ahead(f, hp), hp.y - f.y) * 57.3); knee = Math.max(knee, Math.atan2(ahead(kn, hp), hp.y - kn.y) * 57.3); }
      elbow += (ang3(J.shL, J.elL, J.haL) + ang3(J.shR, J.elR, J.haR)) / 2; handUp = Math.max(handUp, Math.max(J.haL.y, J.haR.y) - J.neck.y); }
    for (const [k, j] of [['R', P.J.ftR], ['L', P.J.ftL]]) { const down = j.y - P.y < 0.03; if (down && ft[k]) slip = Math.max(slip, Math.abs((j.z - ft[k].z) - 0)); ft[k] = down ? (ft[k] || { z: j.z }) : null; } });
  steps = (P.runPhase - ph0) / Math.PI;
  out[`${sty} ${v}`] = { stepsPerS: +steps.toFixed(1), mPerStep: +(v / steps).toFixed(2), leanDeg: +(lean / n * 57.3).toFixed(0), hipM: +(hip / n).toFixed(2), pushLegDeg: +pushLeg.toFixed(0), kneeDeg: +knee.toFixed(0), elbowDeg: +(elbow / n).toFixed(0), handUp: +handUp.toFixed(2) };
  const ph = P.runPhase; for (let i = 0; i < 8; i++) { __run(1 / 120, () => { P.vx = 0; P.vz = v; }); xray(`${sty} ${v} ${i}`); } __run(0.1);
  hold('KeyW', false);
}
await __sheet('vee_rush', 8); Variant.set('veeRush', 'sprint');
return out;
