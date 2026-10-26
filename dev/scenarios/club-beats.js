// The club's beats (CS-035, js/club.js) from the game's camera: --arg beat=dance (default): the floor's offer, HOLD F · MOTOR OFF, the dance,
// a cup and its parry; --arg time=1 the frame's cost with the crowd against the club empty (in turns, gl.finish).
//   node dev/tools/run.mjs dev/scenarios/club-beats.js --size 1280x720 [--arg hero=clyde] [--arg phone=1] [--arg time=1]
// → dev/shots/club_<hero>[_phone]_<beat>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', tag = `club_${hero}${ARGS.phone ? '_phone' : ''}`, out = [], info = {};
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('hero', hero); Player.setHero(hero, true);
const shot = async (n) => { await __shot(`${tag}_${n}`); out.push(n); };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const close = async (n, c, yaw, dist = 1.6, dy = 0.2) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos: new V3(c.x + Math.sin(yaw) * dist, c.y + dy, c.z + Math.cos(yaw) * dist), look: c.clone(), fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await shot(n); Game.state = prev; Cam.cine = null; };
Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(1.0); await shot('door');
info.crowd = { near: Club.scene.near.length, far: Club.scene.far.F };
if (ARGS.time) {
  const gl = R.renderer.getContext(), ms = { crowd: [], empty: [] }, med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); }, S = Club.scene;
  Player.z = 8; __run(0.5); for (let r = 0; r < 6; r++) for (const k of ['crowd', 'empty']) { const vis = k === 'crowd'; for (const w of S.near) w.fig.setVisible(vis); for (const m of S.mesh) m.visible = vis; __run(0.1); const t0 = performance.now(); __run(0.33); gl.finish(); ms[k].push((performance.now() - t0) / 20); }
  return { crowd: med(ms.crowd), empty: med(ms.empty), all: ms, info, px: R.renderer.domElement.width + 'x' + R.renderer.domElement.height };
}
hold('KeyW', true); until(() => Club.onFloor() && Player.z < 6, 8); hold('KeyW', false); __run(0.6); await shot('floor_offer');
info.offer = Dialogue.offerOn && Dialogue.offerOn.label;
hold('KeyF', true); __run(0.5); hold('KeyF', false); __run(1.6); info.motorOff = Club.motorOff; await shot('dance');
{ const J = Player.J, c = J.hip.clone().lerp(J.neck, 0.6); await close('dance_close', c, Player.yaw + Math.PI + 0.5, 2.0); }
const p0 = Combat.stats.parries; Club.scene.cupT = 0.05; let seen = null;
for (let g = 0; g < 200; g++) { __run(1 / 60); const cup = Threats.projs.find((p) => p.kind === 'cup' && !p.dead && !p.reflected); if (cup && !seen) { seen = cup; } if (cup && Math.hypot(cup.x - Player.x, cup.z - Player.z) < 2.2) { await shot('cup_in'); Input.press('parry'); __run(0.12); await shot('cup_parried'); break; } }
__run(0.6); info.cup = { thrown: !!seen, parried: Combat.stats.parries > p0, parries: Combat.stats.parries - p0, hp: Player.hp };
await Promise.all(window.__shots);
return { out, info, errs: __errs.slice(0, 5) };
