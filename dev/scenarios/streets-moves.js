// The Long Streets' movement line by keys (CS-029, HQ 2026-11-01): each piece of town.js moveLine used once from the keyboard, with each hero,
// and what the body did (its state changes and where it ended): the run on a blank front, the hook on a hung sign, the slide under a shutter,
// the jump up a fire escape, the dive off its bridge with the wave; Clyde's blast jumps, the wall blast, the meteor
//   node dev/tools/run.mjs dev/scenarios/streets-moves.js --size 1280x720 [--arg hero=clyde] [--arg shots=1]
await import('/dev/drive.js');
const P = Player, hero = ARGS.hero || 'vee', out = {};
Settings.set('hero', hero); P.setHero(hero, true); Settings.set('perfHud', false); PG.invulnerable = true;
const L = TOMBAUGH.find((t) => t.id === 'approach'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'approach', stage: 0, clock: L.clock || 86400 }); __run(1); Game.banner = null;
const at = (x, z, yaw = 0) => { place(x, z, yaw); P.yaw = yaw; Combat.debt = 30; P.grappleCharge = MV.GRAPPLE_CHARGES; __run(0.3); };
// the camera pinned looking down the street toward the club (W is -z, D is +x): it settles its own yaw after a place
const tr = (sec, f) => trace(sec, (i) => { Cam.yaw = 0; return f(i); });
const sum = (log) => ({ log: log.slice(0, 14), end: [+P.x.toFixed(1), +P.y.toFixed(2), +P.z.toFixed(1)], states: [...new Set(log.map((l) => l.split(' ')[1]))] });
const shot = async (n) => { if (ARGS.shots) await __shot(`streets_${hero}_${n}`); };
// the run: sprinting down the street beside the warehouse front at x 13.4 (z 212 to 232), a jump into it
// (Shift tapped: held, it coils the charged sprint and the body slows to a stop)
at(11.6, 246); let top = 0;
out.run = sum(tr(2.6, (i) => { hold('KeyW', true); if (i === 4) tap('ShiftLeft'); if (i === 50) { hold('KeyD', true); tap('Space'); } if (i === 70) shot('run'); }));
hold('KeyD', false);
// the hook: on the street at z 208.5 looking down it, the gantry's sign over the left lane at z 200
at(-3, 208.5); out.hook = sum(tr(1.6, (i) => { if (i === 2) tap('KeyX'); if (i === 20) shot('hook'); }));
// the slide: a run at the loading bay's shutter at z 121 (x 7 to 17), C before it
at(12, 140);
out.slide = sum(tr(2.4, (i) => { hold('KeyW', true); if (i === 4) tap('ShiftLeft'); if (i === 58) tap('KeyC'); if (i === 75) shot('slide'); }));
out.slide.under = P.z < 120.5;
// the fire escape: under its first balcony at x -15.5, z 150 (2.6 m up), a charged jump held a second, drifting onto it
at(-12.2, 150); out.steps = sum(tr(2.4, (i) => { if (i === 2) hold('Space', true); if (i === 62) hold('Space', false); top = Math.max(top, P.y); hold('KeyA', i > 70 && i < 110); if (i === 75) shot('jump'); }));
out.steps.onBalcony = P.y > 2.4; out.steps.top = +top.toFixed(2);
// the dive: off the 130 bridge (8.4 m up) where the fire escape comes out, C held in the air, and again on landing for the wave
let wave = 0; at(0, 130); P.y = World.groundAt(0, 130, 9); __run(0.2);
out.dive = sum(tr(2.6, (i) => { hold('KeyW', i < 60); if (!P.onGround && P.y > 6 && i > 20 && i < 70) hold('KeyC', true); else if (i < 70) hold('KeyC', false); if (P.onGround && i > 60 && i < 75) hold('KeyC', true); if (i === 40) shot('dive'); if (P.landPhase === 'charge' || P.waveLevel) wave = Math.max(wave, P.waveLevel || 1); }));
hold('KeyC', false); out.dive.wave = wave;
await Promise.all(window.__shots || []); return { hero, out, errs: __errs.slice(0, 5) };
