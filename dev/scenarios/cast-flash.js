// A cast body under a parry's light (HQ, 2026-11-03: "any cast body (white albedo) goes flat grey-white under a parry's contact light ... a
// cast body under a parry's flash reads no brighter than an enemy body at the same distance"): side by side 1.2 m apart, 1.5 m from the
// contact, a townsperson (the cast's townsfolk, as the chapel's sleepers and the road's crowd), a cast enemy (a ronin) and Vee (the hero's
// body, the ink figures' reference), from the play camera's height; a heavy parry's key light and dark at the contact, held a few frames;
// each body's mean brightness on screen in its box, before and under the flash.
//   node dev/tools/run.mjs dev/scenarios/cast-flash.js --size 1280x720 → dev/shots/castflash_{before,flash}.png
await import('/dev/drive.js');
Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); __run(1);
const P = Player, C = TownArt.CHAPEL, z0 = 30, out = {};
P.x = C.aisle + 1.2; P.z = z0; P.y = World.groundAt(P.x, P.z, 1); P.yaw = Math.PI; P.vx = P.vz = 0;
const W = castTownsfolk(3), w = new Walker(W.build, { x: C.aisle, y: World.groundAt(C.aisle, z0, 1), z: z0, yaw: Math.PI, rim: '#d8d0c4', scale: W.scale });
w.fig.dispose(); w.fig = new CastFigure(BUILD[W.build], { cast: 'townsfolk', castOpts: { seed: 3 }, rim: '#d8d0c4', eyes: '#58bfff', weapon: 'none' }); w.hold(A.CAST_REST); w.update(0);
const e = Enemies.spawn('ronin', C.aisle - 1.2, z0, { spawn: 'none' }); e.yaw = Math.PI; e.cooldown = 99;
for (const k of Chapter7.scene.sleepers) k.fig.setVisible(false); Chapter7.scene.priest.fig.setVisible(false);
const cam = new V3(C.aisle, 1.5, z0 - 4.2), look = new V3(C.aisle, 1.0, z0); Cam.cine = { menu: true, k: 99, pos: cam, look, fovAdd: 0, roll: 0, cut: 'castflash' };
const box = (x) => { const v = new V3(x, 1.0, z0).project(R.camera); return [(v.x * 0.5 + 0.5), (1 - (v.y * 0.5 + 0.5))]; };
const measure = () => { const c = document.getElementById('gl'), W2 = c.width, H2 = c.height, k = document.createElement('canvas'); k.width = W2; k.height = H2; const g = k.getContext('2d'); g.drawImage(c, 0, 0); const res = {};
  for (const [n, x] of [['enemy', C.aisle - 1.2], ['townsperson', C.aisle], ['vee', C.aisle + 1.2]]) { const [u, v] = box(x), bw = Math.round(W2 * 0.06), bh = Math.round(H2 * 0.34), d = g.getImageData(Math.round(u * W2 - bw / 2), Math.round(v * H2 - bh / 2), bw, bh).data; let s = 0, mx = 0; for (let i = 0; i < d.length; i += 4) { const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; s += l; if (l > mx) mx = l; } res[n] = { mean: +(s / (d.length / 4)).toFixed(1), max: mx }; } return res; };
for (let i = 0; i < 10; i++) { __run(1 / 60); w.update(1 / 60); Game.draw && Game.draw(0); }
out.before = measure(); await __shot('castflash_before');
const fx = C.aisle, fy = 1.4, fz = z0 - 1.5; // (the contact, 1.5 m before them, as a blow parried at her side)
for (let i = 0; i < 3; i++) { FX.keyLight(fx, fy, fz, 2.1, '#fff2dc'); FX.blackout(0.85); __run(1 / 60); w.update(1 / 60); Game.draw && Game.draw(0); }
out.flash = measure(); await __shot('castflash_flash');
await Promise.all(window.__shots); return { out, errs: __errs.slice(0, 3) };
