// ─── Counterstance · the per-hit table: how every hit is answered, in one place (CS-239) ──────────────────────────────────────────────────
// The card: "one table per hit ordering hit-stop, camera, light, sound, ducking, haptics and debris". HQ, 2026-10-26: "Today those answers
// are scattered calls; make them one table every hit reads ... keyed by the blow's kind and weight ... No new effects, nothing dulled:
// every current answer lands in its row with its present numbers". Each row is one kind of hit; each column one of the answers below, in
// the order a hit gives them (all on the hit's own frame: the light cut first, then the stop, the camera, the sound with its duck, the
// hands, the debris and the mark). A number is a number; a function takes the hit (power, weight, speed, who) and gives the number. The
// look of each hit (its sparks, lines, rings) stays at its call site; what it answers with is read from here. dev/scenarios/hit-answers.js
// logs every answer call by call: a change here shows there.
// The rules every row keeps: a parry's freeze is capped at 55 ms (rule 2; its weight is sold by the dark, the light and the camera); a
// kill's and a landing's hold longer (FB-1014); the camera jolts and kicks, it never turns (rule 5); a parry's dark is the parrying hero's
// own setting (rule 3: parryDark per hero, Clyde's on by default 0); slow motion only solo (rule 4: Time.slowmo is a no-op in co-op);
// the mix's ducks ride on the sound itself (audio.js keys its dips by the voice's name: a parry's sound dips the music, your blow's dips
// the enemies, a Counter's landing dips both), so a row names its duck and its sound brings it.
// Vee's rush (GDD 1.3; HQ, 2026-10-26): see RUSH below.
'use strict';

const HIT_ORDER = ['light', 'freeze', 'camera', 'sound', 'duck', 'haptic', 'debris', 'mark'];
const HITS = {
  // the hero's blow lands on an enemy (Player.onHitEnemy): the blade and the victim stop, the victim longer
  land: {
    light: null,
    freeze: (c) => { let s = c.def.stop ?? (c.big ? 0.085 : 0.05); if (c.hero === 'vee') { const pw = c.def.power || 1; s = Math.min(0.16, s * (c.def.finisher || pw >= 2 ? 1.4 : pw <= 1.05 ? 0.7 : 1)); } return s; }, // (Vee: the light cuts' shorter, the heavy ones' and the finishers' longer, live 2026-10-17)
    hold: (c) => c.stop + (c.big || !c.alive ? 0.05 : 0.03) + (c.punish ? 0.04 : 0), // the victim holds longer than the blade (a punish longer still)
    shake: (c) => [c.stop + 0.02, 0.03 + 0.025 * c.power], // ...and trembles with the force through it (seconds, metres at the play camera's distance)
    camera: { trauma: (p) => 0.08 + p * 0.1, kick: (p) => 0.35 + p * 0.35, tilt: (p) => 0.012 * p, snap: (p) => 0.012 * p },
    sound: (c) => c.def.hitSnd || 'hit', duck: 'hit (the enemies dip under your blow)', haptic: null,
    debris: 'the mark\'s dust (Impact)', mark: (c) => ({ E: 1.6 * c.power * c.power, shape: c.def.blunt || c.def.cut === 2 ? 'point' : c.turn ? 'arc' : 'line' }), // a gash along a cut, a crescent off a turning one, a pock under a thrust or a boot
  },
  catch: { freeze: 0.08, sound: 'catchSnap' }, // the catch cut: a light enemy flying in on your line, cut as it arrives
  // an enemy dies (Enemy.die): a blade's kill holds longer; a serious one gets the films' one dark frame
  kill: { light: 'the kill\'s dark frame, a serious kill\'s only (FX.killBlink)', freeze: (blade) => blade ? 0.09 : 0.05, camera: null, sound: ['enemyDeath (not a finisher\'s)', 'killConfirm (a blade\'s)'], duck: null, haptic: null, debris: 'the body: whole, or a blade\'s in pieces (bodies.js, Reactive)', mark: 'the blood pool (Decals)' },
  // an enemy's blow lands on the hero (Combat.hit)
  hurt: { light: { red: 1, chroma: 0.8, flood: ['#b0101e', 0.55] }, freeze: 0.09, slow: [0.45, 0.04, 0.25], camera: { trauma: 0.55, kick: 1.6, tilt: 0.05, snap: [0.3, 0.035] }, sound: 'hurt', bigAt: 20, duck: null, haptic: 'hit', debris: 'the ink', mark: null },
  // a guard takes it (Combat.block)
  block: { light: { glow: [0.4, 0.1] }, freeze: { light: 0.03, heavy: 0.06 }, camera: { trauma: { light: 0.12, heavy: 0.35 } }, sound: 'block', duck: null, haptic: null, debris: 'sparks', mark: null },
  // the one parry (Deflect.fx), by what it answered: the dark per hero (Settings parryDark: these are at 1), the key light, the stop (capped),
  // the camera's kick along the blow, its punch-in and trauma, the sound, the hands
  parry: {
    cap: 0.055, // (rule 2: PARRY_FREEZE_CAP)
    light: { dark: 0.5, key: [1.1, '#fff2dc'], freeze: 0.045, camera: { kick: 1.1, zoom: [0.025], trauma: 0.14 }, sound: 'parry', duck: 'parry (the music and the world dip)', haptic: 'parry', clash: 1 },
    medium: { dark: 0.58, key: [1.35, '#fff2dc'], freeze: 0.06, camera: { kick: 1.5, zoom: [0.035], trauma: 0.2 }, sound: 'parryMedium', duck: 'parry', haptic: 'parry', clash: 1.15 },
    heavy: { dark: 0.85, key: [2.1, '#fff2dc'], freeze: 0.1, camera: { kick: 2.2, zoom: [0.05, 0.06], trauma: 0.38 }, sound: 'parryHeavy', duck: 'parry', haptic: 'heavy', clash: 1.5 },
    bullet: { dark: 0.26, key: [0.8, '#fff2dc'], freeze: 0.02, camera: { kick: 0.45, trauma: 0.05 }, sound: 'ricochet', duck: 'parry', haptic: 'parry', clash: 0.6 },
    shell: { dark: 0.5, key: [1.4, '#ffd9a8'], freeze: 0.07, camera: { kick: 1.3, trauma: 0.25 }, sound: 'cleave (a hero\'s own: parry)', duck: 'parry', haptic: 'heavy' },
    beam: { dark: 0.45, darkHeld: 0.3, freeze: 0.05, camera: { kick: 1, trauma: 0.2 }, sound: 'parry, then beamTick while held', duck: 'parry', haptic: 'parry', clash: 1.1 },
    bolt: { dark: 0.8, key: [2, '#cfefff'], freeze: 0.09, camera: { down: 1.5, trauma: 0.42 }, sound: 'zap', duck: 'parry', haptic: 'heavy' },
    wave: { dark: 0.55, freeze: 0.07, camera: { kick: 1.4, trauma: 0.28 }, sound: 'cleaveGround (a hero\'s own: parry)', duck: 'parry', haptic: 'parry', clash: 1.1 },
  },
  // the ground takes the hero (movement.js onLand, diveImpact; Player.groundSlam)
  landing: {
    fall: { freeze: null, camera: { down: (v) => 0.06 + Math.min(v, 22) * 0.008, trauma: (v) => v > 30 ? 0.12 : 0 }, sound: 'land', duck: null, haptic: null, debris: 'chips past 13 m/s, dust', mark: null },
    dive: { light: { flash: (v) => Math.min(0.5, 0.1 + v * 0.003) }, freeze: (v) => Math.min(0.3, 0.05 + v * 0.002), slow: { past: 40, at: [0.35, 0.08, 0.35] }, camera: { trauma: (v) => 0.35 + v * 0.01, zoom: (v) => 0.03 + v * 0.0006, down: (v) => 1 + v * 0.04 }, sound: 'the dive\'s', duck: 'counter', haptic: null, debris: 'Breakables.blast, Destruct.hit, a crater past 34 m/s', mark: (v) => ({ E: 0.035 * v * v, shape: 'disc' }) },
    slam: { light: null, freeze: null, camera: { trauma: (k) => 0.3 + k * 0.2, down: (k) => 1 + k }, sound: { slam: 'slamAttack', column: 'plummetLand', crater: 'dragLand' }, duck: 'counter', haptic: null, debris: 'Breakables.blast, Destruct.hit (and a crater: the column\'s, the crater\'s)', mark: (k, style) => ({ E: style === 'column' ? 12 + 3 * k : style === 'crater' ? 20 * k : 3 * k * k, shape: 'disc' }) },
  },
};
// Vee's rush and a hit (GDD 1.3, the question CS-239 carried; HQ's decision, 2026-10-26): a parry keeps her rush ("the world came at you,
// you did not stop; just another parry"; impact over simulation, rule 7); a blow that lands on her ends it, as before; an attack press still
// ends it, landed or not ("you chose to stop and cut; and a whiff that keeps the rush would need the lunge to blend back into the rush, a new
// look on the one move the user's eye is sharpest on"). Player.tryParry reads it.
const RUSH = { endsOn: { hurt: true, attack: true, parry: false } };
const Hit = {
  // a column's value for this hit: a number, or the row's function of the hit
  v(x, ...a) { return typeof x === 'function' ? x(...a) : x; },
};
