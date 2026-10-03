// The heroes in four looks, the same moments (CS-006, the approach reconsidered, 2026-10-03): today's dressed figure; the old ink
// figure (inkLook); the dressed shapes drawn as ink shadows (the toon materials swapped for ink ones in the hero's rim colour, faces
// and drawn outlines off, cloth seen from inside kept dark); and the same with the outfit's colours only in the edge light. A mockup
// for the discussion: nothing in the game changes. Each look plays the same script from the same seed.
// Sheets: dev/shots/looks_<hero>.jpg (rows: the looks; columns: the moments).
//   node dev/tools/run.mjs dev/scenarios/heroes-looks.js [--arg hero=vee|clyde]
const P = Player, LOOKS = ['now', 'before (ink)', 'shadow shapes', 'shadow + colour light'], out = {};
const keep = { bodyBlur: Settings.get('bodyBlur'), objectBlur: Settings.get('objectBlur'), faces: Settings.get('faces') };
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
const mouse = (on) => { hold('Mouse0', on); Input.mouse.b[0] = on; };
let swap = null, swapK = -1;
const WRAPS = DRESS.clyde.cloth.wraps;
const ink2 = (rim, base) => { // the ink shader, but cloth seen from inside (an open shirt, the hood) stays dark instead of all rim
  const m = makeInk(rim, base, 1), a = 'vec3 n = normalize(vN);'; if (!m.fragmentShader.includes(a)) throw new Error('ink shader changed');
  m.fragmentShader = m.fragmentShader.replace(a, a + ' if (!gl_FrontFacing) n = -n;'); m.needsUpdate = true; return m;
};
const shadow = (on, colour) => { // toon → ink on every mesh of the hero's figure, or back; colour: the outfit's colours in the edge light
  const fig = P.fig, k2 = colour ? 1 : 0;
  if (on && (!swap || swapK !== k2)) {
    if (swap) shadow(false);
    swap = new Map(); swapK = k2;
    for (const m of fig.toon) {
      const alb = m.uniforms.uAlbedo.value, base = new THREE.Color('#0a0910').lerp(alb, colour ? 0.035 : 0.01), rim = new THREE.Color(P.def.rim);
      if (colour) rim.lerp(alb, 0.65);
      const k = ink2('#' + rim.getHexString(), '#' + base.getHexString()); k._rimK = m._rimK; k.side = m.side; swap.set(m, k);
    }
  }
  DRESS.clyde.cloth.wraps = on ? (colour ? '#1b4a53' : '#0d0c12') : WRAPS;
  if (!swap) return;
  R.scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) { const k = swap.get(o.material); if (k) { o._toon = o.material; o.material = k; } if (o.material === OUTLINE && o.visible) { o._ol = true; o.visible = false; } }
    else { if (o._toon) { o.material = o._toon; o._toon = null; } if (o._ol) { o.visible = true; o._ol = false; } }
  });
  if (on) { if (!fig._toon) fig._toon = fig.toon; fig.toon = fig._toon.map((m) => swap.get(m)); } else if (fig._toon) { fig.toon = fig._toon; fig._toon = null; }
};
const setLook = (k) => { Settings.set('inkLook', k === 1); Settings.set('faces', k >= 2 ? false : keep.faces); P.fig.setVisible(true); if (k >= 2) shadow(true, k === 3); else shadow(false); };
const photo = (label, yawOff, dist = 3.2, h = 1.25, lookY = 0.95, size = 560) => {
  const a = P.yaw + yawOff, cam = R.camera; cam.position.set(P.x + Math.sin(a) * dist, P.y + h, P.z + Math.cos(a) * dist); cam.lookAt(P.x, P.y + lookY, P.z); cam.updateMatrixWorld();
  Game.draw(0); __cell(label, P.x, P.y + lookY, P.z, size);
};
const fresh = (hero) => { Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0; Player.setHero(hero, true); place(-95, 7, 0); P.hp = P.maxHp; __run(0.6); };
const waitFor = (sec, fn) => { let ok = false; __run(sec, () => (ok = !!fn())); return ok; };
const script = (hero, look) => {
  const L = LOOKS[look];
  __reseed(7); fresh(hero); setLook(look); __run(0.8);
  photo(`${L}: idle front`, 0); photo(`${L}: idle 3/4`, 0.65); photo(`${L}: play view`, Math.PI + 0.35, 4.2, 1.9, 1.0);
  hold('KeyW', true); __run(0.7); photo(`${L}: run`, -Math.PI / 2);
  tap('ShiftLeft'); __run(0.9); photo(`${L}: sprint`, -Math.PI / 2); hold('KeyW', false); __run(0.9);
  const e = Enemies.spawn('ronin', P.x, P.z - (hero === 'vee' ? 2.4 : 1.3), { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; e.guards = () => false; __run(0.3);
  tap('Mouse0'); waitFor(0.4, () => P.state === 'attack' && P.attack && P.attack.t > (hero === 'vee' ? 0.11 : 0.12)); photo(`${L}: ${hero === 'vee' ? 'strike' : 'gun-fu'}`, 0.9);
  e.alive = false; Enemies.list.length = 0; __run(0.3);
};
for (const hero of (ARGS.hero ? [ARGS.hero] : ['vee', 'clyde'])) {
  window.__cells = []; shadow(false); swap = null;
  for (let look = 0; look < LOOKS.length; look++) script(hero, look);
  setLook(0);
  await __sheet(`looks_${hero}`, 6); out[hero] = true;
}
DRESS.clyde.cloth.wraps = WRAPS; Settings.set('bodyBlur', keep.bodyBlur); Settings.set('objectBlur', keep.objectBlur); Settings.set('faces', keep.faces); Settings.set('inkLook', false); Player.setHero('vee', true);
return { out, errs: __errs.slice(0, 5) };
