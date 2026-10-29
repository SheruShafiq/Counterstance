// The roof, Day 3 00:17 (CS-030, js/roof.js on the world-look lane's place): from the game's own cameras, solo, as Vee or Clyde: the arrival
// (the sky with no emblem), the rise, the fight at play distance (the swarm under the roof's light), the floor giving way and the hang, the
// catch, the drone's clip (as Clyde: the stand-in Vee down, the oath armed; three of the taken at his back), Noor down and her drones falling.
// The beats are brought on by their own calls where a script can't fight (the hang: Rooftop.giveWay; the clip: Rooftop.clip; Noor: her hp).
//   node dev/tools/run.mjs dev/scenarios/roof-scene.js --size 1280x720 [--arg hero=vee] [--arg phone=1] [--arg time=1]
// → dev/shots/rooft_<hero>[_phone]_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'clyde', tag = `rooft_${hero}${ARGS.phone ? '_phone' : ''}`, out = [], info = {};
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('hero', hero); Player.setHero(hero, true);
const f = () => Rooftop.scene && Rooftop.scene.f;
const shot = async (n) => { await __shot(`${tag}_${n}`); out.push(n); info[n] = { ph: f() && f().ph, hp: Math.round(Player.hp), state: Player.state, aside: Dialogue.asides[0] && Dialogue.asides[0].text, offer: Dialogue.offerOn && Dialogue.offerOn.label, obj: Campaign.objective() }; };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const view = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await shot(n); Game.state = prev; Cam.cine = null; };
const guard = () => { Player.hp = Math.max(Player.hp, Player.maxHp * 0.5); }; // (the script doesn't fight: kept up between beats, never in the arrival)
Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(0.3); await shot('arrive');
info.start = { hp: Math.round(Player.hp), debt: Combat.debt, got: Campaign.got.slice(), heart: typeof Heart !== 'undefined' ? Heart.on : null };
__run(1.3); await shot('rise'); __run(1.2); await shot('exchange');
if (ARGS.time) { // the phone's cost of the fight (gl.finish), the scene's bodies on against off
  until(() => Enemies.list.filter((e) => e.alive).length >= 8, 8); const gl = R.renderer.getContext(), ms = { fight: [] }; for (let r = 0; r < 6; r++) { guard(); __run(0.1); const t0 = performance.now(); __run(0.33); gl.finish(); ms.fight.push((performance.now() - t0) / 20); }
  const med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); }; return { fight: med(ms.fight), alive: Enemies.list.filter((e) => e.alive).length, px: R.renderer.domElement.width + 'x' + R.renderer.domElement.height };
}
guard(); __run(3); await shot('fight'); info.fight = Enemies.list.filter((e) => e.alive).map((e) => e.type);
{ const N = f().noor; const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos: new V3(Player.x + 2, Player.y + 3.2, Player.z + 6), look: new V3(N.x, N.y + 2, N.z), fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await shot('swarm'); Game.state = prev; Cam.cine = null; }
// the floor gives way under Clyde (whoever plays him, or the stand-in)
guard(); const C = Rooftop.clyde(); C.x = 4; C.z = 0.6; C.y = 8; __run(0.1); Rooftop.giveWay(Rooftop.scene); __run(0.8); guard(); { const H = f().hang; await view('hang', new V3(H.x + 0.7, H.edge + 1.7, H.z + 1.5), new V3(H.x, H.edge - 0.5, H.z - 0.2)); } info.hang = f().hang && { who: f().hang.who === Player ? 'player' : 'mate', y: +f().hang.y.toFixed(2) };
if (hero === 'vee') { Player.x = f().hang.x + 0.4; Player.z = f().hang.z + 1.3; Player.yaw = Math.PI; Cam.yaw = 0; __run(0.4); { const H = f().hang; await view('offer', new V3(H.x + 1.6, H.y + 3.0, H.z + 3.4), new V3(H.x, H.y + 1.4, H.z)); } hold('KeyF', true); __run(0.6); hold('KeyF', false); __run(0.3); } else { until(() => !f().hang, 6); }
info.hauled = !f().hang; guard(); __run(0.15); { const H = f().lastHang; await view('hauled', new V3(H.x + 3.0, H.edge + 1.9, H.z + 1.4), new V3(H.x, H.edge + 0.6, H.z + 0.9)); }
// the clip: a drone's dive lands on Vee
guard(); Rooftop.clip(Rooftop.scene); __run(1.2); { const C = Rooftop.clyde(); await view('clip', new V3(C.x + 3.2, C.y + 2.4, C.z + 3.4), new V3(C.x, C.y + 0.8, C.z)); } info.clip = { oath: Campaign.oath, out: Rooftop.scene.mate ? !!Rooftop.scene.mate.out : null, state: Player.state };
guard(); __run(2.5); { const C = Rooftop.clyde(); await view('oath', new V3(C.x - 3.2, C.y + 2.2, C.z + 3.6), new V3(C.x, C.y + 0.9, C.z)); } info.oathCount = typeof Oath !== 'undefined' ? Oath.count : null;
// Noor down
guard(); const N = f().noor; N.hp = 1; N.takeHit ? N.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }) : N.die({ dir: [0, 1], kind: 'recoil', power: 1 }); const nx = N.x, ny = N.y, nz = N.z; __run(0.45); await view('noor_falls', new V3(nx + 1, 10.5, 6), new V3(nx, ny + 2.5, nz)); __run(1.6); await view('noor_down', new V3(nx - 2.6, ny + 1.8, nz - 2.8), new V3(nx, ny + 0.2, nz)); info.noorBody = Enemies.corpses.slice(-3).map((c) => c && c.y != null ? +c.y.toFixed(1) : null);
__run(3.2); await shot('after'); info.after = { ph: f().ph, drones: Enemies.list.filter((e) => e.alive && e.type === 'drone').length, alive: Enemies.list.filter((e) => e.alive).length, waves: Campaign.moreWaves };
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
