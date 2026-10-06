// The harsh review (CS-192; the user, 2026-10-04: "Get us the best looking models you can pull off, review harshly every single angle
// you can"). Per hero: the pure silhouette from eight sides (black on paper, the ink frame's own path: the shape alone, the way TF2
// judged its classes), the same eight shaded, the head from four sides close, the hands, feet and joints close, a stride seen from
// the side (the cloth must move while running, not only at a stop) and the big actions. Sheets: dev/shots/harsh_<hero>_<n>.jpg.
//   node dev/tools/run.mjs dev/scenarios/heroes-harsh.js [--arg hero=vee|clyde] [--arg only=sil,turn,head,detail,stride,action] [--arg look=B] [--arg skin=A|B]
const P = Player, out = {}, ONLY = ARGS.only ? String(ARGS.only).split(',') : null, want = (k) => !ONLY || ONLY.includes(k);
const keep = [Settings.get('bodyBlur'), Settings.get('objectBlur')]; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
// --arg look=B: the outfit option (CS-208), as the model sheet takes it; --arg skin=A|B: how the suit is built (the tubes, or one skin)
if (ARGS.look) { Variant.set('veeLook', ARGS.look); Variant.set('clydeLook', ARGS.look); }
if (ARGS.skin && Variant.defs.suitSkin) Variant.set('suitSkin', String(ARGS.skin));
// --arg v=veeFeet:B,veeBody:B: any Try options (2026-10-06)
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
let sheetN = 0, hero = '';
const flush = async () => { if (window.__cells.length) await __sheet(`harsh_${hero}_${++sheetN}`, 6); window.__cells = []; };
const cam = (yawOff, dist, h, lookY) => { const a = P.yaw + yawOff, c = R.camera; c.position.set(P.x + Math.sin(a) * dist, P.y + h, P.z + Math.cos(a) * dist); c.lookAt(P.x, P.y + lookY, P.z); c.updateMatrixWorld(); };
const photo = async (label, yawOff, dist = 3.3, h = 1.15, lookY = 0.95, size = 560, sil = false) => {
  cam(yawOff, dist, h, lookY);
  if (sil) silhouette(true);
  Game.draw(0); __cell(label, P.x, P.y + lookY, P.z, size); if (sil) { silhouette(false); Game.draw(0); }
  if (window.__cells.length >= 36) await flush();
};
// the pure silhouette: the world set aside, every figure flat black on paper (R.render puts the world back each frame, so it's
// handed a stand-in while the real one stays hidden; nothing else changes)
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 }), sv = {};
const silhouette = (on) => {
  if (on) { sv.world = R.world; sv.world.visible = false; R.world = new THREE.Object3D(); sv.bg = R.bg.clone(); R.bg.set('#ffffff'); sv.fog = World.fogDensity; World.fogDensity = 0; sv.fx = R.fxGroup.visible; R.scene.overrideMaterial = BLACK; sv.bloom = R.bloom; sv.bloom.enabled = false; R.bloom = { enabled: true }; } // (the bloom washed the black out: it's off, R.render toggles a stand-in)
  else { R.world = sv.world; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.fog; R.scene.overrideMaterial = null; R.bloom = sv.bloom; R.bloom.enabled = true; }
};
const fresh = () => { Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0; Player.setHero(hero, true); place(-95, 7, 0); P.hp = P.maxHp; __run(1.0); };
const SIDES8 = [0, 45, 90, 135, 180, 225, 270, 315];
for (hero of (ARGS.hero ? [ARGS.hero] : ['vee', 'clyde'])) {
  sheetN = 0; window.__cells = []; fresh();
  if (want('sil')) { for (const d of SIDES8) await photo(`silhouette ${d}°`, d * Math.PI / 180, 3.3, 1.15, 0.95, 560, true); }
  if (want('sil')) { for (const [n, a] of [['front', 0], ['3/4', 0.7], ['side', Math.PI / 2], ['back 3/4', Math.PI * 0.75], ['back', Math.PI], ['other side', -Math.PI / 2]]) await photo(`head silhouette ${n}`, a, 1.15, hero === 'clyde' ? 1.72 : 1.62, hero === 'clyde' ? 1.62 : 1.52, 360, true); } // the head and shoulders alone
  if (want('turn')) { for (const d of SIDES8) await photo(`turn ${d}°`, d * Math.PI / 180); }
  if (want('head')) { for (const [n, a] of [['front', 0], ['3/4', 0.7], ['side', Math.PI / 2], ['back 3/4', Math.PI * 0.8], ['back', Math.PI], ['from above', 0.4]]) await photo(`head ${n}`, a, n === 'from above' ? 0.75 : 0.85, n === 'from above' ? 2.3 : (hero === 'clyde' ? 1.76 : 1.66), hero === 'clyde' ? 1.7 : 1.6, 300); }
  if (want('detail')) {
    const J = P.J, c = (label, pt, yawOff, dist, size = 300) => { const a = P.yaw + yawOff, C2 = R.camera; C2.position.set(pt.x + Math.sin(a) * dist, pt.y + 0.1, pt.z + Math.cos(a) * dist); C2.lookAt(pt.x, pt.y, pt.z); C2.updateMatrixWorld(); Game.draw(0); __cell(label, pt.x, pt.y, pt.z, size); };
    c('sword hand', J.haR, 0.6, 0.7); c('free hand', J.haL, -0.6, 0.7); c('shoulder', J.shR, 0.9, 0.8); c('shoulder (back)', J.shL, Math.PI - 0.6, 0.8); c('hips', J.hip, 0.5, 1.0); c('hips (back)', J.hip, Math.PI + 0.5, 1.0); c('feet', J.ftR, 0.5, 0.8); c('feet (side)', J.ftR, Math.PI / 2, 0.8);
    if (window.__cells.length >= 36) await flush();
  }
  if (want('stride')) { // a stride from the side at a steady run, then a sprint: the trousers and hem must move all the while
    hold('KeyW', true); __run(1.2); for (let i = 0; i < 6; i++) { __run(0.055); await photo(`run ${i + 1}/6`, -Math.PI / 2, 3.4, 1.0, 0.85, 520); }
    tap('ShiftLeft'); __run(1.0); for (let i = 0; i < 6; i++) { __run(0.045); await photo(`sprint ${i + 1}/6`, -Math.PI / 2, 3.6, 1.0, 0.8, 520); }
    hold('KeyW', false); __run(1.2);
  }
  if (want('action')) {
    fresh(); hold('KeyW', true); tap('ShiftLeft'); __run(0.9); await photo('sprint 3/4', -0.6); await photo('sprint (silhouette)', -Math.PI / 2, 3.4, 1.1, 0.9, 560, true); hold('KeyW', false); __run(0.8);
    tap('Space'); __run(0.3); await photo('jump', 0.6); await photo('jump (silhouette)', -Math.PI / 2, 3.4, 1.3, 1.1, 560, true); __run(1.2);
    const e = Enemies.spawn('ronin', P.x, P.z - (hero === 'vee' ? 2.4 : 1.3), { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; e.guards = () => false; Cam.yaw = 0; __run(0.3);
    tap('Mouse0'); __run(0.14); await photo(hero === 'vee' ? 'strike' : 'gun-fu', 0.9); await photo('strike (silhouette)', -Math.PI / 2, 3.4, 1.15, 0.95, 560, true);
    e.alive = false; Enemies.list.length = 0; __run(0.5);
    hold('KeyW', true); tap('ShiftLeft'); __run(0.7); tap('KeyC'); __run(0.16); await photo('slide', -0.7); hold('KeyW', false); tap('KeyC'); __run(1.0);
  }
  await flush(); out[hero] = sheetN;
}
Settings.set('bodyBlur', keep[0]); Settings.set('objectBlur', keep[1]); Player.setHero('vee', true);
return { out, errs: __errs.slice(0, 5) };
