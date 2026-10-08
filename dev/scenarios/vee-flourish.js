// Vee's flourishes (CS-207; 2026-10-08, the user: "Go in Vee's flourishes"): each from its trigger where the harness can make it (a kill:
// her definition's onKill, twice for both kinds; the Wall's end: Player.onFlowEnd; rest after a fight; the spin after a heavy parry started
// directly, it's a 40% chance), x-ray sticks of her from the front-right through each (her blade gold), and the rules: it ran to the end,
// the blade's angles came back to where they were, an attack press cuts one dead.
//   node dev/tools/run.mjs dev/scenarios/vee-flourish.js
const P = Player; Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero('vee', true); window.__cells = [];
const fresh = () => { place(-95, 7, Math.PI); P.vx = P.vz = P.vy = 0; P.state = 'free'; P.vfl = null; P.vflRest = -99; __run(0.6); };
const xray = (label) => {
  const J = P.J, c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 300, 300);
  const a = P.yaw + 0.6, rx = -Math.cos(a), rz = Math.sin(a), S = 112, ox = 150, oy = 268, pt = (v) => [ox - ((v.x - P.x) * rx + (v.z - P.z) * rz) * S, oy - (v.y - P.y) * S];
  const line = (col, w, ...vs) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); vs.forEach((v, i) => { const [x, y] = pt(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  line('#5aa8ff', 3, J.hpL, J.knL, J.ftL); line('#5aa8ff', 4, J.shL, J.elL, J.haL); line('#d8d2c4', 4, J.hip, J.neck); line('#d8d2c4', 2, J.shL, J.shR); line('#ff6a5a', 3, J.hpR, J.knR, J.ftR); line('#ff6a5a', 4, J.shR, J.elR, J.haR); line('#ffcf5a', 3, J.haR, J.tip);
  const [hx, hy] = pt(J.head); g.strokeStyle = '#d8d2c4'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 0.11 * S, 0, TAU); g.stroke();
  g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(label, 6, 16); window.__cells.push(c); };
const out = {};
const watch = (name, T, n = 5) => { const k0 = P.vfl && P.vfl.k, b0 = [P.anim.pose.bY, P.anim.pose.bP]; let ran = false, top = 0;
  for (let i = 0; i < n; i++) { __run(T / n, () => { if (P.vfl && P.vfl.u > 0) { ran = true; top = Math.max(top, P.vfl.u); } }); xray(`${name} ${Math.round((i + 1) * T / n * 1000)}ms`); }
  __run(0.5); return { k: k0, ran, reached: +top.toFixed(2), bladeBack: [+(P.anim.pose.bY - b0[0]).toFixed(2), +(P.anim.pose.bP - b0[1]).toFixed(2)], left: P.vfl ? P.vfl.k : null }; };
const e = () => ({ type: 'ronin', x: P.x, z: P.z - 3, center: [P.x, P.y + 1, P.z - 3] });
fresh(); P.def.onKill(P, e()); out.kill1 = watch('kill 1', 1);
fresh(); P.def.onKill(P, e()); out.kill2 = watch('kill 2', 1.4);
fresh(); P.onFlowEnd(6); out.wall = watch('wall end', 1.5);
fresh(); VeeFlourish.start(P, 'spin'); out.spin = watch('heavy parry', 1);
fresh(); P.vflRest = 0; __run(6.2); out.rest1 = watch('rest 1', 2.4); P.vflRest = 5.9; __run(0.2); out.rest2 = watch('rest 2', 1.9);
fresh(); VeeFlourish.start(P, 'shoulder'); __run(0.5); const was = P.vfl && P.vfl.k; Input.press ? Input.press('attack') : tap('Mouse0'); __run(2 / 60); out.cut = { was, after: P.vfl ? P.vfl.k : null };
{ const all = window.__cells; window.__cells = all.slice(0, 20); await __sheet('vee_flourish', 5); window.__cells = all.slice(20); if (window.__cells.length) await __sheet('vee_flourish2', 5); }
return { out, errs: __errs.slice(0, 5) };
