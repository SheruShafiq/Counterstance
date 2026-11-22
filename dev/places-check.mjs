// Dev-only: the places built from plans (js/plans/*.js) hold what the story reads in them. Headless, one short run.
//   node dev/places-check.mjs            -> PASS / FAIL lines, errors
// The wedding night: Chapel Square at 23:57 (its hall, the doors' spot, the way to the gate clear, the gate takes you on), the Long Streets
// (built from their plan that night, the walk's lines, the movement pieces taught where they stand, a fire escape up to the roofs, the way
// clear end to end, the club's door through its vestibule); Day 4's chapel (the house shut fast, the sleepers inside it, the walls that break).
import { open } from './headless.mjs';

const H = await open({ path: '/?gpu=1', w: 960, h: 540, gpu: true }); // (the planned places are behind the switch; on the GPU, as played: headless software WebGL took a minute a step)
let bad = 0;
const ok = (c, what) => { console.log((c ? 'PASS ' : 'FAIL ') + what); if (!c) bad++; };
try {
  await H.page.evaluate(async (stop) => { await import('/dev/drive.js'); window.__stop = stop; await new Promise((ok) => { const t0 = performance.now(), t = () => (window.WGPU && WGPU.ready || performance.now() - t0 > 15000 ? ok() : __realTimeout(t, 50)); t(); }); }, +(process.argv[2] || 0));
  const r = await H.page.evaluate(async () => {
    const out = {}, run = (s) => __run(s), at = (x, z) => { place(x, z, 0); Player.y = World.groundAt(x, z, 1.5); }; // (at street level, not on a bridge over it)
    // ── 23:57, Chapel Square
    Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 1 }); run(3);
    const C = TownArt.CHAPEL;
    out.chapel = Campaign.place === 'chapel' && Plan.owns(Campaign.def);
    out.hallShut = !TownArt.chapelHold.west.length; // (not Day 4: nothing held)
    out.doorsSpot = (() => { const [x, z] = WED_OUT.me; return !World.solidAt(x, 1, z) && Math.abs(World.groundAt(x, z, 2)) < 0.1 && z > C.door[1]; })();
    out.inHall = !World.solidAt(C.aisle, 1, -30) && World.solidAt(C.aisle + 6.75, 2, -30) && World.solidAt(C.aisle, 2, -48.3); // (the aisle open, its walls and its end there)
    out.wayClear = (() => { for (let z = -12; z < 46; z += 0.5) if (World.solidAt(z < 30 ? 8 : 0, 1, z)) return 'blocked at ' + z; return true; })();
    out.folk = TownFolk.spots.length;
    if (window.__stop === 1) return out;
    at(0, 45.4); run(2.5);
    out.toStreets = Campaign.place;
    if (window.__stop === 2) return out;
    // ── 00:00, the Long Streets
    out.streetsPlan = !!TownArt.planMoves && TownArt.planMoves.length;
    out.streetClear = (() => { for (let z = 248; z > -249; z -= 0.5) if (World.solidAt(0, 1, z) || World.solidAt(4, 1, z) || World.solidAt(-4, 1, z)) return 'blocked at ' + z; return true; })();
    out.buildings = World.solidAt(-10, 5, 110) && World.solidAt(10, 5, -100) && Math.abs(World.groundAt(-9, 150, 30) - 17) < 0.5;
    out.escape = (() => { const g = World.groundAt(-6.25, 196, 9); return g > 3 && g < 8.9; })(); // (somewhere up its stairs)
    at(-5, 205); out.taught = NightWalk.near(Player, 'chargedJump') && !NightWalk.near(Player, 'slide');
    at(0, 210); run(0.5); out.line = Campaign.talkI;
    out.nodes = TownStructure.nodes.length; out.boxes = World.boxes.length; out.mem = performance.memory && Math.round(performance.memory.usedJSHeapSize / 1e6);
    if (window.__stop === 3) return out;
    // through the club's door: its vestibule, walked
    const path = TownArt.seamA.path; for (let i = 0; i < path.length && Campaign.place === 'approach'; i++) { at(...path[i]); run(0.4); } // (along the vestibule's own way, round its bends)
    out.toClub = Campaign.place; out.clock = Campaign.clockText();
    if (window.__stop === 4) return out;
    // ── Day 4, the chapel shut fast round the sheltered
    Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: CH7.ARRIVE + 5, explore: false, serial: 2 }); run(3);
    const hold4 = TownArt.chapelHold; out.held = [hold4.west.length, hold4.east.length, hold4.roof.length];
    out.sleepers = TownArt.chapelSleepers().every(([x, , z]) => Math.abs(x - C.aisle) < 6.5 && z > -48 && z < -17.5 && !World.solidAt(x, 1, z));
    out.breaks = !!TownArt.chapelBreak('west');
    out.errs = __errs.slice(0, 5);
    return out;
  });
  console.log('nodes', r.nodes, 'boxes', r.boxes, 'heap MB', r.mem);
  ok(r.chapel, 'Chapel Square is built from its plan');
  ok(r.hallShut, 'the wedding night holds nothing of the hall shut');
  ok(r.doorsSpot, "the doors' spot (the prologue hands over there) is open ground outside the hall's doors");
  ok(r.inHall, "the hall's aisle is open, its walls and end where TownArt.CHAPEL says");
  ok(r.wayClear === true, 'the way from the doors to the gate is clear (' + r.wayClear + ')');
  ok(r.folk >= 7, 'the square has its people (' + r.folk + ')');
  ok(r.toStreets === 'approach', 'the gate takes you on to the Long Streets (' + r.toStreets + ')');
  ok(r.streetsPlan === 4, 'the Long Streets are built from their plan that night, their movement pieces named (' + r.streetsPlan + ')');
  ok(r.streetClear === true, 'the street is clear end to end (' + r.streetClear + ')');
  ok(r.buildings, 'the buildings stand either side, their roofs at +17');
  ok(r.escape, 'the fire escape climbs');
  ok(r.taught, 'the fire escape teaches its jump where it stands');
  ok(r.line >= 1, "the walk's first line is said (" + r.line + ')');
  ok(r.toClub === 'club', "through the club's door into the club (" + r.toClub + ', ' + r.clock + ')');
  ok(r.held.every((n) => n > 0), "Day 4: the hall's walls and roof held for the town to break (" + r.held + ')');
  ok(r.sleepers, 'Day 4: the sleepers are inside the hall, in the open');
  ok(r.breaks, 'Day 4: a wall breaks when the story calls');
  const errs = [...H.errs, ...r.errs];
  ok(!errs.length, 'no errors' + (errs.length ? ': ' + JSON.stringify(errs.slice(0, 4)) : ''));
} finally { await H.close(); }
console.log(bad ? `${bad} FAILED` : 'ALL PASS');
process.exit(bad ? 1 : 0);
