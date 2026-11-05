// Town life (CS-031, 2026-11-04, js/townlife.js): every reaction and scene played once, measured, with a frame of each.
//   node dev/tools/run.mjs dev/scenarios/town-life.js --size 1280x720 → dev/shots/tl_*.png
// The Long Streets on Day 1: the charm stall's argument as you pass; a sprint past a shopkeeper (the step back); a stand in front of one (the
// glance); an enemy among them (flee, cower), then down (gather, home); the waving arm fixed by a hold. Chapel Square: the busker. Chapter 5's
// road: the voices behind the doors and the customers' asides, walked down the middle.
await import('/dev/drive.js');
const P = Player, out = {}, said = [];
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false); PG.invulnerable = true; store.set('tlArmFixed', false); store.set('dlgVisits', {}); Dialogue.visits = {};
{ const s0 = TownLines.show; TownLines.show = function (i, text) { said.push([Campaign.place, +Time.real.toFixed(1), TownFolk.list[i] && TownFolk.list[i].spot.scene || i, text]); return s0.apply(this, arguments); }; }
{ const d0 = TownLines.door; TownLines.door = function (x, z, text) { said.push([Campaign.place, +Time.real.toFixed(1), 'door ' + z, text]); return d0.apply(this, arguments); }; }
{ const a0 = Dialogue.aside; Dialogue.aside = function (L) { for (const l of L) said.push([Campaign.place, +Time.real.toFixed(1), 'aside', `${l.who}: ${typeof l.text === 'string' ? l.text : l.text[0]}`]); return a0.apply(this, arguments); }; }
const at = (x, z, yaw = Math.PI) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 2); P.vx = P.vz = 0; P.yaw = yaw; };
const folk = (x, z) => TownFolk.list.find((w) => Math.hypot(w.spot.x - x, w.spot.z - z) < 0.6);
const hold = (x, z, sec, yaw) => { for (let i = 0; i < sec * 60; i++) { at(x, z, yaw); __run(1 / 60); } };
// 0. Day 1's walk (FB-1228): the Long Streets neon-lit and empty, two far figures, the stalls shut
Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(1); Game.banner = null;
out.day1 = TownFolk.list.map((w) => [Math.round(w.x), Math.round(w.z)]); at(0, 170); __cam([0, 3, 178], [0, 1.5, 150]); __run(1 / 60); __shot('tl_day1'); __cam(null);
// then Day 2's walk at 12:17: the street's life
Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 130620, explore: false, serial: 0 }); __run(1); Game.banner = null;
out.folk = TownFolk.list.length; out.scenes = TownFolk.list.map((w) => w.spot.scene).filter(Boolean);
// 1. the argument at the charm stall: stand 4 m off, the exchange plays over the two of them
hold(-4.6, 163.5, 1.2); __cam([-2.2, 2.4, 165.5], [-9.2, 1.4, 160]); __run(1 / 60); __shot('tl_argue'); hold(-4.6, 163.5, 9); __cam(null);
// 2. a glance: stand 3 m in front of the shopkeeper at (-12.8, 118), facing them; the head comes round
const shop = folk(-12.8, 118); hold(-9.8, 118, 1.5, -Math.PI / 2); out.glance = { look: !!shop.lookAt, mode: shop.tl && shop.tl.m };
__cam([-7.5, 2.2, 121.5], [-12.6, 1.5, 118]); __run(1 / 60); __shot('tl_glance'); __cam(null);
// 3. a sprint past him at 8.5 m/s, 1.2 m off: the step back
const x0 = shop.x, z0 = shop.z; for (let i = 0; i < 60; i++) { at(-11.6, 124 - i * 8.5 / 60, Math.PI); P.vz = -8.5; __run(1 / 60); if (i === 34) { __cam([-8, 2.4, 116], [-12.4, 1.2, 118.5]); __run(1 / 60); __shot('tl_back'); __cam(null); } }
out.back = { mode: shop.tl.m, moved: +Math.hypot(shop.x - x0, shop.z - z0).toFixed(2) }; hold(-4, 110, 4); out.backHome = { mode: shop.tl.m, off: +Math.hypot(shop.x - x0, shop.z - z0).toFixed(2) };
// 4. danger: one of the taken among the stalls at z 118 (held still), then down; who ran, who gathered, who went home
const E = Enemies.spawn('ronin', 3, 120, {}); E.cooldown = 99; const near = TownFolk.list.filter((w) => Math.hypot(w.x - 3, w.z - 120) < TownLife.FLEE);
for (let i = 0; i < 300; i++) { E.x = 3; E.z = 120; E.vx = E.vz = 0; E.cooldown = 99; at(0, 100); __run(1 / 60); }
out.flee = near.map((w) => w.tl && w.tl.m); __cam([4, 9, 104], [2, 0, 120]); __run(1 / 60); __shot('tl_cower'); __cam(null);
E.alive = false; Enemies.list = Enemies.list.filter((e) => e !== E); if (E.fig && E.fig.setVisible) E.fig.setVisible(false);
hold(0, 100, 16); out.gather = near.map((w) => [w.tl && w.tl.m, +Math.hypot(w.x - 3, w.z - 120).toFixed(1)]); __cam([9, 5, 112], [3, 0.8, 120]); __run(1 / 60); __shot('tl_gather'); __cam(null);
hold(0, 100, 30); out.home = near.map((w) => w.tl && w.tl.m);
// 5. the waving arm: walk up, the offer, the hold (the box held, as a phone's), the act filled, the arm still
const waver = folk(10.55, 115); hold(8.6, 115, 1, Math.PI / 2); out.armOffer = !!Dialogue.offerOn && Dialogue.offerOn.id;
__cam([6.6, 2.2, 117.5], [10.4, 1.4, 115]); __run(1 / 60); __shot('tl_wave');
Dialogue.touchHold = true; hold(8.6, 115, 1.2, Math.PI / 2); out.armAct = Dialogue.act && Dialogue.act.prog; __shot('tl_fix'); hold(8.6, 115, 2.2, Math.PI / 2); Dialogue.touchHold = false; hold(8.6, 115, 1, Math.PI / 2);
out.armFixed = store.get('tlArmFixed', false); __cam(null);
// 6. the kitchen: a bowl bought
hold(8.6, 205, 1, Math.PI / 2); out.bowlOffer = !!Dialogue.offerOn && Dialogue.offerOn.id; Dialogue.touchHold = true; hold(8.6, 205, 0.6, Math.PI / 2); Dialogue.touchHold = false; hold(8.6, 205, 2, Math.PI / 2);
// 7. Chapel Square: the busker, his tune on
Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 0 }); Game.banner = null;
// the wedding's way out: the square turns to the two of them in turn, then goes back to its business
{ const W = () => TownFolk.list.filter((w) => w.tl && w.tl.wed); out.wed = [];
  for (let i = 0; i < 8; i++) { __run(1); const L = W(); out.wed.push([i + 1, TownFolk.list.length, L.filter((w) => w.lookAt).length, L.filter((w) => w.tl.hand).length, L.filter((w) => w.tl.wed.done).length]); if (i === 1) { __cam([0, 3, 6], [0, 1.2, 16]); __run(1 / 60); __shot('tl_wed'); __cam(null); } } }
out.chapelBusker = TownFolk.list.some((w) => w.spot.scene === 'busker');
// 7b. the busker, Day 2's, by the market on the Long Streets
Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 130620, explore: false, serial: 0 }); __run(1); Game.banner = null;
const busk = TownFolk.list.find((w) => w.spot.scene === 'busker'); out.busker = !!busk; hold(-8.5, 58, 2, -Math.PI / 2); out.tune = !!TownScenes.audio;
__cam([-7.5, 2.2, 62], [-11.5, 1.2, 58]); __run(1 / 60); __shot('tl_busker'); __cam(null);
// 8. Chapter 5's road, walked down the middle at a walk from the port's gates to the first checkpoint
Campaign.start({ v: 1, place: 'line', stage: 5, clock: 226800, explore: false, serial: 0 }); __run(1.5); Game.banner = null; out.ch5 = typeof Road !== 'undefined' && Road.scene && Road.scene.f.ph;
for (let z = 92; z > -10; z -= 1.3 / 60 * 3) { at(z % 7 < 3.5 ? 0.6 : -0.6, z); __run(1 / 60); if (Road.scene && Road.scene.f.ph !== 'road') break; }
out.ch5End = Road.scene && Road.scene.f.ph;
// 9. the port at 10:30, walked down its east side from the way in to the gates: its staff doors' voices
Campaign.start({ v: 1, place: 'port', stage: 5, clock: 210600, explore: false, serial: 0 }); __run(1.5); Game.banner = null;
for (let z = 50; z > -46; z -= 0.065) { at(z > 36 ? 0 : 9, z); __run(1 / 60); }
out.said = said; out.longLines = Dialogue.long;
return { ...out, errs: __errs.slice(0, 8) };
