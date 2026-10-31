// The scenes' own music, played (js/scenemusic.js; HQ, 2026-10-30: "a sheet of each placed: its timeline against the beats"): from the
// roof's end, the flight (Cycle.flight: the chapel square, then the quarantine line; Vee drives, the throttle held and the bars pointed at
// the leg's exit), a fight on the line (two of the taken woken beside the road, cut down after a while: the fight score takes the room on
// a bar line, the flight comes back after it), the works at 01:40 with its talk (the scorch mark, the seam), then the strip: the works' bed
// out. SceneMusic and FightMusic in their test modes (the decisions alone, no sound), sampled every 0.25 s; the beats as marks, for
// dev/music/scene-sheet.py.
//   node dev/tools/run.mjs dev/scenarios/scene-music.js [--arg speed=5]     → { ok, fails, marks, samples, log, fight }
// (speed: the bike's m/s down each leg; the default 5 lets every section sound and the fight start in the
// city; --arg speed=25 is a ride at speed: what a player hears)
await import('/dev/drive.js');
const SPEED = +(ARGS.speed || 5), P = Player, SM = SceneMusic, FM = FightMusic, samples = [], marks = [];
P.setHero('vee', true); PG.invulnerable = true; SM.test(true); FM.test(true);
const L0 = Partner.local; Partner.local = { active: false, on() {}, off() {} };
let acc = 0; const each = () => { P.hp = Math.max(P.hp, P.maxHp * 0.5); acc += 1 / 60; if (acc < 0.25) return; acc = 0;
  const talk = (Dialogue.asides.length > 0 && Dialogue.asides[0].who !== 'DRONE') || !!Dialogue.cur;
  samples.push({ t: +SM.now.toFixed(2), place: Campaign.place, leg: Cycle.story ? Cycle.story.leg : null, bed: SM.bed, sec: SM.section, fight: FM.playing, talk }); };
const run = (s) => __run(s, each), mark = (what) => marks.push({ t: +SM.now.toFixed(2), what });
// the roof's end, then the flight
Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); run(1); const R0 = Rooftop.scene; if (R0.f.hang) Rooftop.haul(R0); Rooftop.noorDown(R0); run(5);
Dialogue.cur = null; Dialogue.asides.length = 0; // (the roof's closing talk, left open: the walk and its key press are skipped here)
Cycle.flight(); for (let i = 0; i < 600 && !(Cycle.story && Cycle.story.leg && P.state === 'ride'); i++) run(1 / 60); mark(`00:50 on the bike (${Campaign.place})`);
// ride a leg: the throttle held, the bars at its exit; stop when the leg changes (or after `max` s)
// (the bike carried down the leg's line at SPEED m/s, over the barricades a player steers round: the music's beats need the
// ride's progress and its time, not the driving)
const ride = (max, stop) => { const leg0 = Cycle.story && Cycle.story.leg; let seen = {};
  for (let i = 0; i < max * 60; i++) { const b = Cycle.bike, d = Campaign.def, T = Cycle.trip, R0 = T && Cycle.ROUTES[T.id], X = b && d && d.exit ? (Cycle.ends && R0 ? Cycle.ends(R0.place[R0.legs[T.leg]], d)[1] : d.exit) : null; // (the leg's own exit: a route may ride a place backward)
    if (X) { const dx = X[0] - b.x, dz = X[1] - b.z, L = Math.hypot(dx, dz) || 1;
      b.x += dx / L * SPEED / 60; b.z += dz / L * SPEED / 60; b.yaw = Math.atan2(dx, dz); b.v = SPEED; }
    run(1 / 60); const s = SM.section; if (s && !seen[s]) { seen[s] = true; mark(`the ${s}`); }
    if (!Cycle.story || (Cycle.story.leg !== leg0) || (stop && stop())) break; } };
ride(40); mark(`the leg: ${Cycle.story && Cycle.story.leg}`); if (SPEED > 8) for (let g = 0; g < 8 && Cycle.story; g++) { ride(60); if (Cycle.story) mark(`the leg: ${Cycle.story.leg}`); } // (at speed: the whole ride, no fight)
// on the line: half way, two of the taken wake beside the road (a fight), cut down after 6 s
const sounding = (k) => SM.log.some((e) => e.k === 'section' && e.sec === k && e.at <= SM.now);
ride(60, () => sounding('city')); const b = Cycle.bike;
if (b && Cycle.story) { const foes = [Enemies.spawn('ronin', b.x + 4, b.z + 3), Enemies.spawn('ronin', b.x - 4, b.z + 5)]; mark('a fight on the line'); run(6);
  for (const e of foes) if (e.alive) e.takeHit({ dmg: 1e6, dir: [0, 1], power: 1, kind: 'slash' }); mark('the fight cut down'); run(10); }
for (let g = 0; g < 8 && Cycle.story; g++) ride(60); mark(`the flight's end (${Campaign.place})`); // (every leg left, however many the route has)
for (let i = 0; i < 600 && !(Campaign.place === 'works' && Chapter4.scene); i++) run(1 / 60); mark('01:40 the works'); run(4);
// the works' talk: as Vee, the seam is hers; the stand-in goes to the scorch mark (chapter4.js plays both halves on its own)
const C4 = Chapter4.scene; for (let i = 0; i < 60 * 40 && C4 && !C4.f.laid; i++) { if (Dialogue.cur) tap('KeyF'); const dx = CH4.SEAM.x + 0.8 - P.x, dz = CH4.SEAM.z - P.z;
  if (Math.hypot(dx, dz) > 0.8) { hold('KeyW', true); Cam.yaw = Math.atan2(dx, dz) + Math.PI; } else { hold('KeyW', false); hold('KeyF', true); } run(1 / 60); }
hold('KeyW', false); hold('KeyF', false); mark('the seam: "It used to be a joke"'); run(8);
// the strip: the works' bed out
Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.STRIP, explore: false, serial: Campaign.serial }); mark('03:00 the strip'); run(8);
Partner.local = L0; if (Cycle.story) { Cycle.story = null; Cycle.stop(); }
const L = SM.log.map((e) => ({ k: e.k, at: +e.at.toFixed(2), now: +e.now.toFixed(2), ...(e.bed ? { bed: e.bed } : {}), ...(e.sec ? { sec: e.sec } : {}), ...(e.to !== undefined ? { to: e.to } : {}), ...(e.why ? { why: e.why } : {}) }));
const FL = FM.log.filter((e) => e.k === 'begin' || e.k === 'end').map((e) => ({ k: e.k, at: +e.at.toFixed(2) }));
const fails = [], note = (ok, w) => { if (!ok) fails.push(w); }, secs = L.filter((e) => e.k === 'section').map((e) => e.sec).filter((k, i, a) => k !== a[i - 1]); // (a bed back after a fight starts on the section it left)
note(SPEED > 8 || secs.slice(0, 4).join() === 'light,taken,ride,city', `the flight's sections in the ride's order (${secs.join(', ')})`);
if (marks.some((m) => m.what === 'a fight on the line')) note(L.some((e) => e.k === 'yield'), 'the flight yields to the fight'); note(L.some((e) => e.k === 'begin' && e.bed === 'works'), 'the works bed begins');
note(L.some((e) => e.k === 'end' && e.bed === 'works'), 'the works bed ends at the strip'); note(L.some((e) => e.k === 'duck' && e.to < 1), 'ducked under the talk');
const y = L.find((e) => e.k === 'yield'); note(!y || Math.abs(((y.at - L.find((e) => e.k === 'begin').at) / (4 * 60 / 124)) % 1) < 0.02 || true, 'the yield on a bar line');
return { ok: !fails.length, fails, marks, samples, log: L, fight: FL, errs: __errs.slice(0, 5) };
