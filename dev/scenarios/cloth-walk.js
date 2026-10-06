// A hero's clothes in the model viewer's motions (on the spot, the air going past as it would), the whole body from the side, the front
// and behind, a frame every 90 ms over a stride and a bit (2026-10-06, night, the user: "Her trousers are too flowy I think, everytime she
// walks they bounce around so much I can see her whole leg"). With the cloth's numbers per motion, as cloth-motion.js reads them.
//   node dev/tools/run.mjs dev/scenarios/cloth-walk.js --arg hero=vee [--arg motions=walk,run] [--arg name=x]
const P = Player, HERO = ARGS.hero || 'vee', MOTIONS = String(ARGS.motions || 'walk,run').split(',');
Game.toTitle && Game.state !== 'title' && Game.toTitle(); __run(0.2);
Viewer.open('title'); Viewer.hero(HERO); __run(0.3);
const f = P.fig, legs = (f.parts || []).filter((p) => p.cloth); for (const p of legs) p.keepT = true;
let last = null;
const measure = () => {
  let off = 0, mv = 0, n = 0; const cur = [];
  for (const p of legs) { if (!p.cx || !p.tg) continue; const l = p.l, R = l.R, C = l.C; for (let i = R - 2; i < R; i++) for (let j = 0; j < C; j++) { const k = (i * C + j) * 3; off += Math.hypot(p.cx[k] - p.tg[k], p.cx[k + 1] - p.tg[k + 1], p.cx[k + 2] - p.tg[k + 2]); cur.push(p.cx[k] - p.tg[k], p.cx[k + 1] - p.tg[k + 1], p.cx[k + 2] - p.tg[k + 2]); n++; } }
  if (last && last.length === cur.length) for (let i = 0; i < cur.length; i += 3) mv += Math.hypot(cur[i] - last[i], cur[i + 1] - last[i + 1], cur[i + 2] - last[i + 2]);
  last = cur; return n ? [+(off / n * 100).toFixed(1), +(mv / n * 100).toFixed(2)] : [0, 0];
};
const out = {}, c = R.camera, y0 = Viewer.y0, fov0 = c.fov; c.fov = 30; c.updateProjectionMatrix(); const size = Math.round(R.h * 0.95);
for (const m of MOTIONS) {
  Viewer.setMotion(m); __run(1.2); measure(); const st = [];
  for (const [nm, a] of [['side', -Math.PI / 2], ['front', 0], ['back', Math.PI]]) for (let i = 0; i < 4; i++) {
    __run(0.09); st.push(measure());
    const yaw = P.yaw + a, T = new THREE.Vector3(P.x, y0 + 0.85, P.z); c.position.set(T.x + Math.sin(yaw) * 3.4, T.y + 0.1, T.z + Math.cos(yaw) * 3.4); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(`${m} ${nm} ${i + 1}`, T.x, T.y, T.z, size);
  }
  out[m] = [+(st.reduce((x, q) => x + q[0], 0) / st.length).toFixed(1), +(st.reduce((x, q) => x + q[1], 0) / st.length).toFixed(2)];
}
c.fov = fov0; c.updateProjectionMatrix();
await __sheet(`clothwalk_${HERO}${ARGS.name ? '_' + ARGS.name : ''}`, 6);
Viewer.close();
// per motion: [the hem's trail off its drawn shape, cm (mean); how far that moved between looks, cm (mean)]
return { hem: out, errs: __errs.slice(0, 3) };
