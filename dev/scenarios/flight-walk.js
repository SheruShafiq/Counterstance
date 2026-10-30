// The roof's end to the flight, stepped (CS-030, FB-1163, FB-1170): Noor down, the roof's 4 s, Vee walked down the stair into their room by W and
// the mouse's yaw; Rooftop.onward() starts Cycle.flight(): the chapel square at 00:50 on the bike. Frames dev/shots/flight_walk_*.png.
//   node dev/tools/run.mjs dev/scenarios/flight-walk.js --size 1280x720
const P = Player, o = {}; P.setHero('vee', true); PG.invulnerable = true;
const L0 = Partner.local; Partner.local = { active: false, on() {}, off() {} };
Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(2);
const S = Rooftop.scene; if (S.f.hang) Rooftop.haul(S); Rooftop.noorDown(S); __run(4.5); o.objective = Campaign.objective(); await __shot('flight_walk_top');
const walkTo = (x, z) => { hold('KeyW', true); for (let i = 0; i < 60 * 12 && !Cycle.trip; i++) { const dx = x - P.x, dz = z - P.z; if (Math.hypot(dx, dz) < 0.8) break; Cam.yaw = Math.atan2(dx, dz) + Math.PI; __run(1 / 60); } hold('KeyW', false); };
walkTo(-7, 0.6); o.mid = [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)]; walkTo(-7, 12); o.end = [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1), Rooftop.scene && Rooftop.inRoom(P)];
for (let i = 0; i < 60 * 3 && !(Campaign.place === 'chapel' && P.state === 'ride'); i++) __run(1 / 60);
o.flight = { place: Campaign.place, state: P.state, seat: Cycle.mine, clock: Campaign.clockText(), taken: (Cycle.storyKids || []).length, heading: Campaign.el && Campaign.el.querySelector('.cp-heading').textContent };
__run(1.2); await __shot('flight_walk_bike'); __run(4); await __shot('flight_walk_ride'); o.hud = { diegetic: Diegetic.on(), banner: !!Game.banner }; Partner.local = L0; if (Cycle.story) { Cycle.story = null; Cycle.stop(); }
o.errs = __errs.slice(0, 3); return o;
