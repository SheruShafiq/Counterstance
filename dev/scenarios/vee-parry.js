// Vee's parries with the motion pass (CS-207, 2026-10-09; VEE_MOTION §9: "the blade meets the blow"): one ronin's cuts, then the dancer's
// hundred cuts carried by the Wall, from her side, from behind (the play camera's side) and as x-ray sticks with the attacker's blade too,
// at every contact. --arg v=off films today's, to compare. Sheets: dev/shots/vp_<v>_single.png, vp_<v>_wall.png, vp_<v>_rev.png.
const P = Player, V3 = THREE.Vector3, MODE = ARGS.v || 'on', keepV = Variant.get('veeMotion'); Variant.set('veeMotion', MODE);
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); P.setHero('vee', true);
const out = { contacts: [] };
const side = (label, a = -Math.PI / 2, D = 3.8, h = 0.2) => { const T = new V3(P.x, P.y + 1.0, P.z), y = P.yaw + a, c = R.camera; c.position.set(T.x + Math.sin(y) * D, T.y + h, T.z + Math.cos(y) * D); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, 560); };
const xray = (label, e) => {
  const J = P.J, c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 300, 300);
  // seen from her right side, square to the line between her and the attacker
  const ax = e ? e.x - P.x : Math.sin(P.yaw), az = e ? e.z - P.z : Math.cos(P.yaw), L = Math.hypot(ax, az) || 1, fx = ax / L, fz = az / L, S = 90, ox = 110, oy = 262;
  const pt = (v) => [ox + ((v.x - P.x) * fx + (v.z - P.z) * fz) * S, oy - (v.y - P.y) * S];
  const line = (col, w, ...vs) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); vs.forEach((v, i) => { const [x, y] = pt(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  g.strokeStyle = '#3a3f4a'; g.beginPath(); g.moveTo(0, oy); g.lineTo(300, oy); g.stroke();
  line('#5aa8ff', 3, J.hpL, J.knL, J.ftL); line('#3d6fb0', 3, J.shL, J.elL, J.haL); line('#d8d2c4', 4, J.hip, J.neck); line('#ff6a5a', 3, J.hpR, J.knR, J.ftR); line('#b04a3d', 3, J.shR, J.elR, J.haR);
  line('#ffcf5a', 3, J.pom, J.haR, J.tip);
  if (e && e.J) { const E = e.J; line('#8a8a8a', 2, E.hip, E.neck); line('#8a8a8a', 2, E.shR, E.elR, E.haR); line('#ff4a7a', 3, E.haR, E.tip); }
  const [hx, hy] = pt(J.head); g.strokeStyle = '#d8d2c4'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 9, 0, TAU); g.stroke();
  g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(label, 6, 16); window.__cells.push(c);
};
const watch = (sec, max, e, tag) => { let n = 0, last = P.lastParryAt || -9; __run(sec, () => { if ((P.lastParryAt || -9) !== last && n < max) { last = P.lastParryAt; n++; __run(0.03); out.contacts.push({ tag, t: +P.time.toFixed(2), yaw: +P.yaw.toFixed(2), aR: +P.anim.pose.aR.toFixed(2), bY: +P.anim.pose.bY.toFixed(2), bP: +P.anim.pose.bP.toFixed(2), grip: +P.anim.pose.grip.toFixed(2), vg: P.vGrip }); side(`${tag} ${n}`); side(`${tag} ${n} · behind`, Math.PI, 3.8, 0.8); xray(`${tag} ${n}`, e); } }); };
// one ronin, every cut parried on contact
{ const r = __stageSingle(); __auto = true; P.vm = null; P.vGrip = 2; r.cooldown = 0; watch(3, 2, r, 'single rev'); P.vm = null; P.vGrip = 3; watch(3, 2, r, 'single fwd'); __auto = false; await __sheet(`vp_${MODE}_single`, 6); }
// the dancer's hundred cuts, carried by the Wall
{ const d = __stageWall(); P.vm = null; P.vGrip = 2; watch(5, 8, d, 'wall'); await __sheet(`vp_${MODE}_wall`, 6); }
// from the scabbard: the draw-parry
{ const r = __stageSingle(); __auto = true; P.vm = null; P.vGrip = 1; r.cooldown = 0; watch(4, 2, r, 'sheath'); __auto = false; await __sheet(`vp_${MODE}_rev`, 6); }
Variant.set('veeMotion', keepV);
return { contacts: out.contacts.slice(0, 16), errs: __errs.slice(0, 5) };
