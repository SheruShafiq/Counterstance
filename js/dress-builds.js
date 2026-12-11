// ─── Counterstance · the builds (from dress.js, 2026-12-09): Clyde's hair knots and cap, the torsos, BUILD.vee / BUILD.clyde, DRESS,
// Clyde's bodies (CLYDE_BODIES, applyClydeBody), the hands, the boots and Clyde's armour sections. Loads after dress-heads.js. ───
'use strict';
HAIR.clydeF = (() => { const D = Math.PI / 180, C = (g, x, r) => [g * D, x, r], out = [...HAIR.clyde];
  [-0.36, -0.12, 0.12, 0.36].forEach((x0, i) => out.push({ flow: true, w: 0.25, flat: 0.5, taper: 0.85, seg: 14, path: [C(96, x0, 1.2), C(134, x0 * 0.92, 1.22), C(157, x0 * 0.88, 1.33 + 0.03 * (i % 2)), C(169, x0 * 0.86, 1.56 + 0.06 * (i % 2))] }));
  for (const sd of [1, -1]) out.push({ flow: true, w: 0.23, flat: 0.48, taper: 0.85, seg: 12, path: [C(80, sd * 0.86, 1.16), C(128, sd * 0.84, 1.18), C(156, sd * 0.72, 1.3), C(168, sd * 0.68, 1.5)] });
  return out; })();
// his look B's knot (round 3, 2026-12-03): where it sits and how big it is, in head units (crown +1, chin −1, his face +z): behind and above
// the back of the crown, overhanging it, a fist across. r: its half width, half length along its own axis, half depth; axis: from the
// tuck at its lower back, where the wound hair comes to a point, to where the plume leaves it, up and forward
const CLYDE_B_BUN = { at: [0, 1.0, -1.0], r: [0.48, 0.45, 0.45], axis: [0, 0.80, 0.60] };
// the cap's comb: how far the hair stands off the skull at a direction (th down from the top, ph round from the front), in the head's
// radii. Its strands run along the great circles through the knot's place on the skull, so they converge on it from every side: thirty
// rounded ridges with crisp grooves between, gathered unevenly into eleven broader hanks (so no two strands stand the same), over a
// body of hair a fifteenth of the radius thick, fuller over the crown. hairGeometry lays the cap's edge onto the skin, so the ridges
// die away into a clean hairline
const CLYDE_B_COMB = (th, ph) => { const st = Math.sin(th), x = st * Math.sin(ph), y = Math.cos(th), z = st * Math.cos(ph), be = Math.atan2(x, -0.717 * y - 0.697 * z);
  return 0.062 + 0.03 * y + 0.019 * Math.pow(Math.abs(Math.cos(15 * be)), 0.7) + 0.016 * (0.5 + 0.5 * Math.cos(11 * be + 1.3)) + 0.008 * Math.cos(5 * be - 0.6); };
// his look B's hair (2026-11-23, from the concepts made from the user's Hanzo): drawn tight off the face and the temples up to a knot high on
// the back of the crown (the knot itself a bun and a band: HeroFigure, cB), its end standing up out of it and falling back in a spray of
// points that sway; a loose lock from each temple (ropes). No beard: the concepts have none (the user, 2026-11-23). Paths as the others':
// [angle up from the face (deg), across, radius on the skull]
HAIR.clydeKnot = (() => { const D = Math.PI / 180, out = [];
  // (round 3, 2026-12-03: the scalp's hair was nineteen leaf-shaped bands laid over the cap, each pointed at its root: wherever they began,
  // the hairline was a row of teeth or a fringe of lobes hanging over the forehead. They went. The cap itself is the hair, one sheet from a
  // clean hairline, combed: its strands are ridges that all run to the knot (CLYDE_B_COMB), as the sheet's swept-back hair does from
  // the forehead, the temples and the nape alike)
  // (round 3, 2026-12-03, the hub beside the sheet's four heads: "a fan of straight stiff quills of similar length radiating from a point,
  // no bun". The sheet's hair is gathered into a round knot the size of a fist on the back of the crown (CLYDE_B_BUN, a mesh of its own on
  // the tie: HeroFigure), and its ends burst out of the knot's top and sides as a plume: soft flames, each broad where it leaves the knot,
  // curving over as it goes and tapering to a point, no two the same length or width. A crest stands over the knot, the ones behind it
  // arch back and droop, the longest hang behind the head to the nape's height, and more of it is thrown to his right than his left.
  // Every lock starts inside the knot, so there is no point they all radiate from, and none leaves through the knot's rear face, which
  // stays whole from behind as the sheet's does. Measured in head units (crown +1, chin −1, his left +x, his face +z), as the sheet is;
  // the geometry's own are the head's radius, which HeroFigure draws 0.683 as wide and 0.977 as deep as it is tall)
  const HU = (X, Y, Z) => [X / 0.683, Y - 0.024, Z / 0.977], B = CLYDE_B_BUN.at;
  const dir = (a, sx) => { const n = Math.hypot(sx, 1); return [sx / n, Math.cos(a * D) / n, -Math.sin(a * D) / n]; }, nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const slerp = (p, q, k) => { const c = clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1), th = Math.acos(c), s = Math.sin(th); if (s < 1e-4) return p; const u = Math.sin((1 - k) * th) / s, v = Math.sin(k * th) / s; return [p[0] * u + q[0] * v, p[1] * u + q[1] * v, p[2] * u + q[2] * v]; };
  // a lock: [the way it leaves the knot: angle from up toward the back (deg), throw across; the way its end points: the same two;
  // length, half width, 1: its face in the plane it curves in (broad seen across that plane), 0: its face out of its own curve;
  // the tip's flick back toward the way it left]
  // (the first cut of this round left the knot all round and tapered from a third of the way out: a pineapple's crown of spikes on a ball
  // that could not be seen. Now each keeps its width past half its length before it comes to its point (flame, clumpHair), is a flat
  // ribbon and not a cone, and leaves from the knot's upper half only, arching over it)
  // (and each lock is a clump: its main strand, a shorter one lying beside it and, on the big ones, a third on its other side, parting
  // toward their tips: a forked flame with the strands' lines where they meet, not one smooth leaf)
  // (laid over the sheet's outlines at the same scale (scratch/clyde_fix/headcmp3.py): the plume is not a comet's tail straight back off
  // the knot. Its crest stands over the knot; the body of it is thrown back and to his right; and a good third of it falls behind the
  // head, close to the skull, to the nape's height. Little goes to his left)
  for (const [aE, sE, aG, sG, L, w, face, flick = 0] of [
    // the crest over the knot: the foremost curls forward, the rest lean back and to his right
    [-14, 0.10, -52, 0.25, 0.60, 0.15, 1], [-6, -0.25, 36, -0.95, 1.50, 0.20, 0, 0.14], [2, 0.15, 32, 0.70, 1.22, 0.19, 1, 0.10], [6, 0.25, 56, 0.50, 0.86, 0.18, 1], [8, -0.55, 52, -1.55, 1.68, 0.21, 0, 0.16],
    // up and back, arching over
    [18, -0.30, 86, -0.60, 1.60, 0.22, 1, 0.16], [16, 0.30, 84, 0.50, 1.18, 0.19, 0, 0.10], [24, -0.80, 88, -1.30, 1.56, 0.21, 1, 0.14],
    // back off the knot's top and over, their ends falling behind the head
    [34, -0.15, 132, -0.20, 1.78, 0.23, 1, 0.10], [40, -0.65, 138, -0.60, 1.72, 0.22, 1, 0.14], [40, 0.40, 142, 0.40, 1.30, 0.20, 0, 0.08],
    // down behind the head, either side of the knot, to the nape's height
    [56, -1.00, 180, -0.15, 2.16, 0.21, 1, 0.14], [58, 0.95, 180, 0.15, 1.82, 0.19, 1, 0.12], [70, -1.60, 176, -0.35, 1.62, 0.19, 0, 0.10], [74, 1.60, 176, 0.30, 1.22, 0.18, 0, 0.10],
    // thrown out to his right: long sickles, out and over and down again, the sheet's front view
    [10, -1.10, 104, -2.10, 2.00, 0.22, 1, 0.16], [38, -2.00, 168, -0.90, 2.05, 0.22, 1, 0.12], [56, -2.60, 176, -0.50, 1.70, 0.20, 0, 0.14], [22, -1.00, 112, -1.80, 1.70, 0.20, 0, 0.14],
    // two short ones to his left
    [28, 1.10, 80, 1.50, 0.82, 0.17, 1], [52, 1.60, 140, 1.00, 0.90, 0.17, 0, 0.10],
    // short broad flames round the knot, between the long ones: the plume a mass with a ragged edge, not spokes
    [0, -0.70, 24, -1.20, 0.68, 0.17, 0], [15, 0.70, 56, 0.90, 0.60, 0.16, 1], [35, -1.00, 88, -1.20, 0.78, 0.18, 1], [38, 0.20, 108, 0.20, 0.84, 0.19, 0], [40, -0.30, 104, -0.40, 0.90, 0.19, 0], [-10, 0.40, -34, 0.70, 0.58, 0.15, 0],
  ]) {
    const e = dir(aE, sE), g = dir(aG, sG), cx = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], n = nrm(face ? cx : [e[0] - g[0], e[1] - g[1], e[2] - g[2]]), bn = nrm([e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]]);
    const draw = Math.hypot(bn[0] * 0.683, bn[1], bn[2] * 0.977); // (its width as drawn: the head is drawn narrower across than it is tall)
    // [beside the main strand (in its half widths), its length, its width, how far it parts from it at the tip, lifted off it]
    for (const [off, kl, kw, part, lift] of L > 0.9 ? [[0, 1, 1, 0, 0], [0.78, 0.78, 0.72, 0.30, 0.16], [-0.74, 0.60, 0.62, -0.36, 0.30]] : [[0, 1, 1, 0, 0], [0.74, 0.72, 0.70, 0.34, 0.2]]) {
      const N = 8, d0 = 0.16, gg = nrm([g[0] + bn[0] * part, g[1] + bn[1] * part, g[2] + bn[2] * part]), pts = []; let X = B[0] + e[0] * d0, Y = B[1] + e[1] * d0, Z = B[2] + e[2] * d0; pts.push(HU(X, Y, Z));
      for (let i = 1; i <= N; i++) { const t = i / N, d = slerp(e, gg, sstep(0.04, 0.82, t) - flick * 2.2 * sstep(0.7, 1, t)), st = (L * kl - d0) / N, o = off * w * sstep(0, 0.35, t), l = lift * w * sstep(0, 0.35, t);
        X += d[0] * st; Y += d[1] * st; Z += d[2] * st; pts.push(HU(X + bn[0] * o + n[0] * l, Y + bn[1] * o + n[1] * l, Z + bn[2] * o + n[2] * l)); }
      out.push({ flow: true, flowK: 0.7 * L * kl / 2.16, flame: 2.8, blade: true, w: w * kw * 0.86 / draw, flat: 0.5, seg: 24, sides: 10, rootFade: 0.10, worldPts: pts, up: [n[0] * 0.683, n[1], n[2] * 0.977] });
    }
  }
  return out; })();
const CLYDE_B_HEAD = null; // pure procedural HEAD_SHEET.clydeB + HAIR.clydeKnot
const CLYDE_CHEEK_LOCK = { n: 12, seg: 0.020, r0: 0.0092, bulge: 0.0016, taper: 1.0, flat: 0.6, tip: 0.0007, wrap: true, front: true }; // (round 3: a fifth narrower and the hair's own black: at 23 mm across in a lighter grey it read as a helmet's strap down the side of the face)
// (round 3, 2026-12-03: the sheet's hairline, read off its front and profile close-ups: high and nearly level across the forehead and the
// temples, two thirds of the way from the eyes to the crown, a small peak in the middle; it comes down only in front of the ear, to the
// ear's top, and runs on round the nape as it did. It was a third of the way up, the hair pulled down to the brow: the face read as a
// narrow mask with no forehead)
const CLYDE_B_CAP = (ph) => { const a = Math.abs(wrapAngle(ph)), front = 0.78 + 0.05 * lobe(a, 0.42, 0.3) - 0.07 * lobe(a, 0, 0.24) - 0.10 * sstep(0.7, 1.3, a), k = sstep(1.22, 1.84, a);
  return front * (1 - k) + (0.10 - 0.44 * sstep(1.85, 3.0, a)) * k; };
// the cap under Clyde's clumps: [how far its line comes down, how far it stands off the skull]
const CLYDE_CAP = [(ph) => 0.4 - 0.34 * (1 - Math.cos(ph)) * 0.5 - 0.38 * lobe(ph, Math.PI, 0.9) + 0.08 * (lobe(ph, 1.0, 0.3) + lobe(ph, -1.0, 0.3)), (th) => 0.03 + 0.02 * Math.cos(th)];

// ── the heroes ──
// The torso's shape, bottom (the crotch, v below 0) to the neck (v 1): [v, half-width, front depth, back depth, bust, glutes]
// (metres; the ring an ellipse, a little squarer for Clyde; the bust two lobes either side of the breastbone, the glutes two behind)
const VEE_TORSO = [[-0.24, 0.105, 0.08, 0.095, 0, 0.01], [-0.12, 0.185, 0.098, 0.125, 0, 0.05], [0.0, 0.192, 0.095, 0.118, 0, 0.045], [0.14, 0.158, 0.086, 0.1, 0, 0.015], [0.3, 0.11, 0.072, 0.077, 0, 0], [0.44, 0.118, 0.077, 0.081, 0.022, 0], [0.56, 0.132, 0.083, 0.086, 0.1, 0], [0.66, 0.14, 0.082, 0.086, 0.085, 0], [0.76, 0.146, 0.074, 0.084, 0.02, 0], [0.86, 0.148, 0.064, 0.074, 0, 0], [0.93, 0.128, 0.056, 0.064, 0, 0], [0.975, 0.088, 0.05, 0.054, 0, 0], [1.0, 0.048, 0.042, 0.045, 0, 0]]; // (the shoulders round over to the neck and meet the arms)
// Clyde: athletic, a V from the shoulders to a narrower waist (the user, 2026-10-04: "a little too bulky and wide"; it was 15% wider)
const CLYDE_TORSO = [[-0.24, 0.12, 0.092, 0.104, 0, 0], [-0.08, 0.148, 0.1, 0.11, 0, 0.01], [0.1, 0.138, 0.096, 0.1, 0, 0], [0.28, 0.142, 0.1, 0.098, 0, 0], [0.45, 0.172, 0.112, 0.106, 0, 0], [0.6, 0.214, 0.128, 0.117, 0.022, 0], [0.72, 0.238, 0.126, 0.117, 0.017, 0], [0.82, 0.238, 0.11, 0.11, 0, 0], [0.89, 0.21, 0.096, 0.1, 0, 0], [0.95, 0.165, 0.084, 0.088, 0, 0], [0.985, 0.11, 0.074, 0.076, 0, 0], [1.0, 0.08, 0.07, 0.072, 0, 0]];
// (hipW, 2026-10-06, night, the user: "her ass is still INSANE, it needs to match the rest of her physicuqe, tone her hip down by like at
// least 35%": measured bare, her hips 38 cm across on an 18 cm waist, 2.1 times (image 20's own extreme; a woman's ~1.4, a drawn heroine's
// ~1.6), the side 25 cm deep at the glutes. Her hip joints 2.3 cm in each side, the hips' curve below the waist half as much (VEE_SUIT_W),
// the thighs' tops narrower from the front (suitShape), the glutes 45% less proud (VEE_FORM))
// (Alien X fem sculpt pass 3, 2026-12-01: graceful 13.3 cm shoulder joints, sleek sculpted arm radii 3.9 / 3.3 cm)
BUILD.vee = { hipW: 0.077, hipH: 0.96, torso: 0.5, neck: 0.056, headR: 0.104, ua: 0.28, fa: 0.26, th: 0.48, sh: 0.48, sw: 0.133, blade: 0.98, hilt: 0.26, r: { torsoW: 0.19, torsoD: 0.11, ua: 0.039, fa: 0.033, th: 0.08, sh: 0.058, neck: 0.036 } };
// (2026-11-30, the procedural rebuild: a fuller head (9.8 → 10.4 cm) on a slimmer, shorter neck (7 → 5.6 cm), so the crown stays where it was
// (~1.78 m) and every clip's reach and contact with it; the shoulders 6 mm wider each side, the forearm a millimetre fuller: from the RTX close-ups
// a pin head on a pillar over a narrow shelf)
// (2026-11-30, the femininity pass, the user: "her arms and body proportions are not sleek and pretty, its a little manly": the shoulder
// joints 3.8 cm in each side (16 → 12.2 cm; her outer shoulders ~2 heads across, were ~2.6), the arms' own girth 5 → 3.8 cm at the top and
// 4.3 → 3.2 at the wrist, so the cap and the wrist the sheet's rows don't reach are a woman's too)
// (the 360° pass, 2026-11-30, the user: "her torso and arms ... look kinda alright from one side and then fall apart on the other": the joints
// 12.6 → 14.4 cm out, so the arms hang free of the ribcage front and back, the yoke sloping ~25° onto a lower, rounder cap (domeV, u0A); the
// arms' own girth 4.1 / 3.5 cm to meet BODY_SHEET.vee's round rows)
// Vee's body (Try options → "Vee's body", 2026-10-06; the user: "still looks no where near as sleek as the original design reference").
// Measured off image 20, her thigh and shin are about the reference's length; its legs are longer because it stands on pointed feet
// (a foot's length below the ankle) and its torso is shorter. B: the shins 5 cm longer, the thighs 2, the torso 2 cm shorter (she stands
// 5 cm taller)
// (her heels went the same day, the user: "Her feet flat look better")
// (her legs the longer ones, 2026-10-06: the hips 7 cm higher, the shins 5 cm longer, the thighs 2, the torso 2 cm shorter, nearer image 20;
// settled with her design, the night of 2026-10-06, "Vee as of now is perfected": the option went)
Object.assign(BUILD.vee, { hipH: 1.03, torso: 0.48, th: 0.5, sh: 0.53 });
BUILD.clyde = { hipH: 0.99, torso: 0.6, neck: 0.06, headR: 0.104, ua: 0.32, fa: 0.3, th: 0.49, sh: 0.49, sw: 0.225, blade: 0.98, hilt: 0.26, r: { torsoW: 0.235, torsoD: 0.13, ua: 0.072, fa: 0.058, th: 0.088, sh: 0.064, neck: 0.062 } };
const DRESS = {
  vee: { build: BUILD.vee, torso: VEE_TORSO, round: 2.0, skin: '#e2ae8c', hair: '#121116', ponytail: true, jaw: 0.34, // (hair: a deep matte obsidian, 2026-11-30)
    cloth: { shirt: '#e6d3ad', cami: '#ecdcbb', trousers: '#1c1a22', boots: '#121118', snap: '#c9c3b8', button: '#2a2630' } },
  clyde: { build: BUILD.clyde, torso: CLYDE_TORSO, round: 2.15, skin: '#b07a52', hair: '#17110f', ponytail: false, jaw: 0.12,
    cloth: { henley: '#2a3d60', button: '#d9d2c3', cord: '#0f0f13', joggers: '#18171c', cuff: '#1e1d23', wraps: '#3b3631', shoes: '#55565e', sole: '#a39c93', pocket: '#141318' } },
};

// Clyde's body, as options (CS-208; the user, 2026-10-05: "he doesn't look great... at all... faar too muscular torso? Bizzarely small
// and rounded face... everything about him so oblong. I hate it. We can't do anything until we fix his design"). A is him as he was
// (a chest 52 cm across on 0.25 m shoulders, a 0.6 m torso, a head ~9 times into his height: tiny on that frame, the jaw barely
// drawn in). B-D: a bigger, longer head (about 7.5 heads tall), a firmer jaw, a torso and arms a person has. Pause → Try options.
// (the sleeves' and legs' scale is against the 10-04 models pass's clothes, merged 2026-10-05)
const CLYDE_BASE_R = { ...BUILD.clyde.r }; // (the rig's radii before the suit body: the base its build.r merges over)
const CLYDE_BODIES = {
  // the suit's (2026-10-06, after the user's Alien X references, RESEARCH): all chest and lats over a narrow waist, a long neck, long
  // arms, a small head drawn to a chin (8.5-9 heads tall: the old complaint was a *round* head, not a small one)
  // (2026-10-06, measured against the reference's silhouette, dev/scenarios/body-match.js: shoulders out to its width, a neck as thick as
  // the head for the trapezius to climb, the elbow down at its 62% and the knee up at its ~30% (long shins), the head ~8 into the height)
  // (round 2: 1.5 cm more from the torso to the neck, the head where it was: read to the reference's true skull top, 0.958 of the drawing
  // under its horns, the shoulder line stood 1.5 cm high; the upper arm 1 cm shorter, so the elbow stays at 63.5%)
  S: { build: { hipH: 1.0, torso: 0.485, neck: 0.165, headR: 0.092, ua: 0.29, fa: 0.28, th: 0.44, sh: 0.56, sw: 0.24, r: { torsoW: 0.24, torsoD: 0.13, ua: 0.07, fa: 0.056, th: 0.08, sh: 0.06, neck: 0.08 } },
    // (own: its rows are the suit's as they stand, crotch to collarbones, sculpted against the reference's silhouette, 2026-10-06, round 1:
    // hips no wider than the waist, 15% of the height against 14%; the lats a sharp V just under the armpits, 15% wide at 63% to 23% at
    // 67%, the chest above held inside the arms; the pecs high and square, their mass at 76-80% over a lower chest that falls back
    // under them. The others' rows go through suitShape's shaping)
    // (round 2, the chest: the ribcage set back 1.2 cm under two pecs whose lower border climbs from 72% of the height at the sternum to
    // 79% at the armpit, the last two columns, torsoXZ: it was one flat plate, a breastplate on a mannequin)
    // (and the side: the shoulder blades 1.4 cm fuller at 72-74%, the lower back and the waist 1 cm in each side, the waist 1.4 times as
    // wide as deep, and the glutes' peak down to 51.5% and fuller; from the side he was a column)
    // (round 3, the judges: from the side the chest was a dome, a bust: now a high square plate, the ribcage 1.5 cm forward under pecs
    // 3.4-3.6 cm proud, their underside a short step, each pec's lower border dying out short of the sternum (rows of 10: mid, midW);
    // the upper chest filled at 78-82%, the shoulder blades' fullness 3% higher and the upper back fuller; the hips' shell a little wider
    // where the thighs leave it, the glutes receding gradually into the thigh with a shallow cleft, no shelf)
    torso: [[-0.26, 0.02, 0.035, 0.05, 0, 0, 0.42, 0.4, 0.8, 0.16], [-0.24, 0.0507, 0.0714, 0.09, 0, 0.01, 0.42, 0.4, 0.8, 0.16], [-0.19, 0.09, 0.092, 0.112, 0, 0.03, 0.42, 0.4, 0.8, 0.16], [-0.14, 0.122, 0.104, 0.122, 0, 0.04, 0.42, 0.4, 0.8, 0.16], [-0.08, 0.134, 0.11, 0.12, 0, 0.03, 0.42, 0.4, 0.8, 0.16], [0, 0.129, 0.102, 0.11, 0, 0.004, 0.42, 0.4, 0.8, 0.16],
      [0.1, 0.126, 0.093, 0.103, 0, 0.0001, 0.42, 0.4, 0.8, 0.16], [0.28, 0.139, 0.096, 0.106, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.33, 0.142, 0.102, 0.113, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.37, 0.165, 0.109, 0.12, 0, 0, 0.3, 0.14, 0.8, 0.16], [0.41, 0.192, 0.115, 0.126, 0, 0, 0.3, 0.14, 0.8, 0.16], [0.46, 0.205, 0.121, 0.13, 0, 0, 0.3, 0.14, 0.8, 0.16],
      // (2026-10-06, night, the user: "why does clyde have middle boobs": each pec was a mound centred ~18° off the sternum, its lower edge
      // low in its middle and rising to the sternum (mid 0 low down): two breasts with a cleavage, and the narrower chest bunched them. Now a
      // man's pec: a plate full to the sternum but for a faint line (mid 0.85), its lower edge lowest by the sternum and climbing out to the
      // armpit (reach 0.35 → 1.4 rad up the rows), 20-25% thinner, the swell in its middle smaller (torsoXZ))
      [0.56, 0.219, 0.123, 0.136, 0, 0, 0.32, 0.16, 0.85, 0.1], [0.6, 0.223, 0.123, 0.139, 0, 0, 0.35, 0.16, 0.85, 0.1], [0.625, 0.2245, 0.1225, 0.14, 0.018, 0, 0.55, 0.18, 0.85, 0.1], [0.65, 0.2275, 0.122, 0.141, 0.026, 0, 0.8, 0.18, 0.85, 0.1], [0.7, 0.2305, 0.121, 0.142, 0.027, 0, 1.05, 0.18, 0.85, 0.1], [0.76, 0.232, 0.119, 0.146, 0.027, 0, 1.25, 0.18, 0.85, 0.1],
      [0.82, 0.2335, 0.117, 0.143, 0.028, 0, 1.35, 0.18, 0.85, 0.1], [0.86, 0.2352, 0.112, 0.137, 0.028, 0, 1.4, 0.18, 0.85, 0.1]], own: true, jaw: 0.45, long: 0.07, chin: 0.2,
    // (round 2: the head's lower half its own shape, squareJaw: the sides straight down to the jaw's corners at 91% of the height, as
    // wide as the neck, then cut in to a chin at 88%, its lowest and most forward point, in front of the throat)
    // (round 3: [.., tilt]: the taper starts at the cheekbones, 80% of the width at 0.62, a long wedge; the jaw's underside climbs toward
    // the ear, squareJaw)
    // (2026-10-06, the user, with the chin line on: "it also highlights how humanly incorrect his chin is": the reference's long wedge to
    // a point read as a beak from the side. Now a man's jaw: wide to its angle under the ear, the underside rising to it, a square
    // chin rounding into it, the lower face shorter (long 0.1, below))
    // (and softer, the same evening, the user: "the jawline on Clyde still looks a bit too extreme": the jaw's angle narrower (the sides
    // 5-10% in from the cheeks down), the ring rounder there (ex), the chin a little less forward and its underside rising less steeply)
    // (2026-10-06, night, the user: "The jaw needs imrpvoement on both characters"; in clay: a boot from the side, the chin jutting with a
    // hard corner under it and the jaw's underside a flat shelf back to the neck; a V from the front. Now a man's chin, broad and a little
    // square, rounding under (the lift eased in behind it, the rows' 7th column), then the jawline climbing to the neck; the jaw's angle
    // wide (0.68 at 0.74) and squarer there (ex 0.9); the lower face a touch shorter (long 0.1 → 0.07); the jaw lab that shaped it went with the old head, 2026-10-19)
    face: [[0.15, 0.99, 0.99, 0.99, 1, 0, 0], [0.25, 0.97, 0.97, 0.97, 1, 0, 0], [0.35, 0.94, 0.94, 0.95, 1, 0, 0], [0.5, 0.88, 0.9, 0.86, 0.96, 0.02, 0], [0.62, 0.8, 0.87, 0.72, 0.92, 0.12, 0], [0.74, 0.68, 0.84, 0.5, 0.9, 0.3, 0.3], [0.84, 0.54, 0.8, 0.3, 0.92, 0.48, 0.6], [0.92, 0.38, 0.75, 0.12, 0.95, 0.55, 1], [0.97, 0.26, 0.66, 0.03, 0.98, 0.6, 1], [1, 0.16, 0.54, 0, 1, 0.66, 1]],
    // (round 2: the yoke and the neck its own data too, rows [dz, half-width, front, back, bust, glutes, reach, edge], dz metres above the
    // neck joint (the neck's rows set 1.5 cm higher when the torso gave the neck 1.5 cm, so they stay with the head):
    // the trapezius climbing the back and sides of the neck, the neck a trapezoid from under the skull, as wide as the jaw, into the head
    // as one surface with the torso, bent onto the head's line above the trapezius: neckBend)
    // (round 3: the throat 3 cm back under the chin, so the chin overhangs it; the trapezius convex and leaving the neck higher, as the
    // reference's rises from just under the jaw's corners)
    // (2026-10-06, evening, the user: "his neck and shoulders are bit too extreme": measured, the neck was 16 cm wide where the jaw (12 cm)
    // meets it, so from the front the head sat on a cone, and 15 cm deep, a hump behind. Now the neck 14 cm wide and 13.5 deep, the
    // trapezius leaving it ~2.5 cm lower, at ~26° where it climbed at 33°, as concave; the shoulders' width where it was)
    yoke: [[-0.05, 0.24, 0.103, 0.131, 0.04, 0, 0.88, 0.14, 0.8, 0.16], [-0.025, 0.2496, 0.095, 0.129, 0.034, 0, 0.9, 0.15, 0.8, 0.16], [0, 0.252, 0.09, 0.127, 0.02, 0, 0.9, 0.16, 0.8, 0.16], [0.02, 0.196, 0.084, 0.125, 0.008, 0, 0.8, 0.2, 0.8, 0.16], [0.038, 0.152, 0.07, 0.121, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.056, 0.112, 0.056, 0.116, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.074, 0.084, 0.046, 0.11, 0, 0, 0.42, 0.4, 0.8, 0.16],
      [0.09, 0.075, 0.04, 0.105, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.107, 0.072, 0.036, 0.1, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.125, 0.071, 0.034, 0.095, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.143, 0.0705, 0.036, 0.091, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.161, 0.07, 0.038, 0.088, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.179, 0.069, 0.04, 0.085, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.197, 0.067, 0.04, 0.081, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.215, 0.062, 0.037, 0.075, 0, 0, 0.42, 0.4, 0.8, 0.16]] },
};
// (his suit body's frame 5% narrower across the shoulders and chest, 2026-10-06, the user: "Clyde also looks incredible from the front,
// his chest/frame feels a little too wide": the shoulder joints, the chest's rows above the waist and the yoke to where it leaves the neck)
// (and narrower again, 2026-10-06, night, the user: "Clyde's frame remains still too wide": measured, his shoulders spanned 37.7% of his
// height, the pair sheet's front view 34%, its back 31.6%; now 13% narrower than the approved body at the shoulders all told, the
// deltoids' caps slimmer at the side below)
{ const S = CLYDE_BODIES.S, K = 0.87; S.build.sw *= K; S.build.r.torsoW *= K; S.build.r.ua *= 0.95; // (the upper arms 5% slimmer: they were the pads' other half)
  // (from the lats up, sstep(0.3, 0.45): faded in from 0.45 to 0.75, the narrowing left the lats their width, wider than the chest above
  // them, and from the front and behind they swelled out beside the biceps, the user: "from front and back he has two fat boobs right next
  // to each of his bicep". Now his half-width climbs steadily from the waist to the armpit: a V)
  S.torso = S.torso.map((r) => { const q = r.slice(); q[1] *= 1 - (1 - K) * sstep(0.3, 0.45, r[0]); return q; });
  S.yoke = S.yoke.map((r) => { const q = r.slice(); q[1] *= lerp(K, 1, sstep(0, 0.06, r[0])); return q; }); }
// his look B's proportions (2026-11-23, beside the concepts: "dev/look-2026-11-23/clydeB_vs_concept.jpg"): a short thick neck (S's is
// 16.5 cm), a fuller head, the shoulders 3 cm further out each side; the build's numbers over S's (the rig's), and CLYDE_B_BULK on the suit's
// measured girths (bulkShape): the chest and shoulders broader, the arms heavier. The legs and the hips as S's
// Athletic Void-Ronin powerhouse proportions (concept_8 / concept_10): keeps approved ~2.12 m stature vs Vee,
// lean sculpted V-taper torso (no swollen barrel chest!) paired with huge powerful muscular deltoids, biceps, forearms & sturdy athletic legs
const CLYDE_B_BUILD = { hipW: 0.114, hipH: 1.15, torso: 0.558, neck: 0.166, headR: 0.106, ua: 0.336, fa: 0.324, th: 0.54, sh: 0.61, sw: 0.212,
  r: { torsoW: 0.220, torsoD: 0.128, ua: 0.094, fa: 0.078, th: 0.106, sh: 0.078, neck: 0.088 } };
const CLYDE_B_SEAT = -0.034;
const CLYDE_B_BULK = { chest: 1.0, arms: 1.02, neck: 1.04, neckTop: 0.0 };
const CLYDE_B_NECK_FWD = 0.0;
const CLYDE_B_DEEP = [0.012, 0.024, 0.012, 0.018]; // (metres added to the torso's depth: the chest's front, the collarbones' over it; the back's, the trapezius' over it: sheetBodyShape)
function applyClydeBody() { // his suit body (S, the only one since the cleanup of 2026-10-07) into the objects everything already holds (BUILD.clyde for the rig, DRESS.clyde for the clothes)
  const v = CLYDE_BODIES.S, isB = Variant.is('cLook', 'B');
  Object.assign(BUILD.clyde, v.build, { r: { ...CLYDE_BASE_R, ...v.build.r } });
  if (isB) Object.assign(BUILD.clyde, CLYDE_B_BUILD, { r: { ...BUILD.clyde.r, ...CLYDE_B_BUILD.r } });
  // Scale S.torso cleanly to athletic lean-muscular depth (no swollen barrel) & tall sloping warrior traps (concept_8)
  DRESS.clyde.torso = isB ? v.torso.map((r) => [r[0], r[1] * (r[0] < 0.35 ? 1.15 : 1.07), r[2] * 1.02, r[3] * 1.02, r[4] * 1.02, r[5] * 1.04, ...r.slice(6)]) : v.torso;
  DRESS.clyde.own = !!v.own; DRESS.clyde.jaw = v.jaw; DRESS.clyde.long = v.long; DRESS.clyde.chin = v.chin || 0; DRESS.clyde.face = v.face || null;
  DRESS.clyde.yoke = isB && v.yoke ? v.yoke.map((r) => {
    // (2026-12-03, in head-units beside concept_8: lifted 1.26 the traps were a cone from the deltoids to the jaw, 0.7 of a head too wide
    // a quarter-head under the chin; the sheet's slope gently to a neck that stands as a column)
    // (same day, the neck 3 cm longer so the deltoids sit a head and a half under the crown as the sheet's do: its trapezius is one straight
    // slope from the deltoid's top to the neck right under the jaw, 1.9 heads across a quarter-head below the chin, and the neck 0.8 of
    // the head wide. S's four trapezius rows carried up that slope, the neck's rows above them)
    const TRAP = { 0.02: [0.034, 0.230], 0.038: [0.066, 0.192], 0.056: [0.094, 0.160], 0.074: [0.118, 0.106], 0.09: [0.138, 0.090] }[r[0]]; // (each row inside the deltoid's top where it crosses it: wider, its corner stood up over the shoulder as a nub)
    if (TRAP) return [TRAP[0], TRAP[1], r[2] * 1.06, r[3] * 1.04, ...r.slice(4)];
    if (r[0] > 0.09) return [0.138 + (r[0] - 0.09) * 0.8, r[1] * 1.40, r[2] * 1.15, r[3] * 1.10, ...r.slice(4)];
    return [r[0], r[1] * 1.06, r[2] * 1.04, r[3] * 1.04, ...r.slice(4)];
  }) : (v.yoke || null);
  DRESS.clyde.armK = v.armK || 1; DRESS.clyde.legK = v.legK || 1;
}
// The heroes' outfits (2026-10-06, CS-208; GDD 16.1, agreed with the user over several rounds; both designs final 2026-10-06/07): full black
// latex-like bodysuits on sleek, attractive bodies; light only in the suits (a core at the lumbar spine, razor-thin streaks from it, two
// shades of white); over them, full black: Vee's flowing trousers, a high ponytail, a thin ribbon at her neck; Clyde's baggy trousers
// wrapped high up the calf, his hands wrapped. (The 10-04 outfits, the suit as tubes and his old bodies went with the cleanup of 2026-10-07.)
applyClydeBody();

// hair, made once: rings from the crown down to a hairline that runs round the head (line(φ): the height it stops at, in head
// radii; φ 0 the front, ±π/2 the sides, π the back), bulked out by vol(θ, φ)
// skull: the head's own surface (skullAt), so the cap lies on it and thins to nothing at the hairline (Clyde's new cuts, 2026-10-06:
// on a round ball over the head's narrower, taller skull, the cap stood proud at the sides and ended in a visor's edge; 0.9% off it,
// clear of the skull's own facets, or the two shimmer where they meet)
// HQ's refit (b409c02, dev/hair-lab.js FIT): the approved cuts fitted lower on the sheet skull, localhost first.
const HAIR_FIT = { vee: { side: 0.34, nape: 0.34, peak: 0.05, temple: 0.04, relief: 0.55, reach: 16, lock: [-0.1, 0.12, 0.9] }, clyde: { side: 0.36, nape: 0.36, peak: 0.04, temple: 0.05, crown: 0.8, sideX: 1.3, reach: 18 }, cap: { NA: 112, NL: 18, edge: 1.006, ease: 0.6 } };
function hairFitLine(who, ph, line) {
  const F = HAIR_FIT[who], d = (1 - Math.cos(ph)) * 0.5;
  return line - F.side * Math.sin(Math.PI * d) - F.nape * d * d - F.peak * lobe(ph, 0, 0.22) + F.temple * (lobe(ph, 0.62, 0.22) + lobe(ph, -0.62, 0.22));
}
function hairFitClumps(who, clumps) {
  const F = HAIR_FIT[who], D = Math.PI / 180;
  return clumps.map((c) => {
    // (free: drawn at its own stand-off, Pass 3's sculpted bangs)
    if (who === 'vee') { const rel = c.free ? 1 : F.relief, path = c.path.map(([a, x, r]) => [a, x, 1 + (r - 1) * rel]), p = path[0]; if (Math.abs(p[1]) > 0.8) p[1] *= 1 + F.reach / 60; else if (p[0] > 2.6) p[0] += (p[0] > path[path.length - 1][0] ? 1 : -1) * F.reach * D; return { ...c, path }; }
    return { ...c, path: c.path.map(([a, x, r], i) => [i === 0 && Math.abs(x) > 0.8 ? a + F.reach * D * 0.5 : (i === 0 && a > 2.2 ? a + F.reach * D : a), Math.abs(x) > 0.8 ? x * F.sideX / 1.1 : x, r]) };
  });
}
function hairGeometry(R, line, vol, skull = null, fit = false, grid = null) { // (grid: [round, down, where the edge begins to ease onto the skin], a finer cap than the style's own: look B's combed ridges need it, and its hair stands off the hairline sooner)
  const NA = grid ? grid[0] : fit ? HAIR_FIT.cap.NA : skull ? 48 : 32, NL = grid ? grid[1] : fit ? HAIR_FIT.cap.NL : skull ? 14 : 10, pos = [], idx = [], uv = [], q = new V3();
  for (let i = 0; i <= NL; i++) for (let j = 0; j <= NA; j++) {
    uv.push(j / NA, i / NL); const ph = (j / NA) * TAU - Math.PI, yl = clamp(line(ph), -0.98, 0.98), thMax = Math.acos(yl), th = (i / NL) * thMax;
    if (skull) { const e = sstep(grid && grid[2] ? grid[2] : fit ? HAIR_FIT.cap.ease : 0.55, 1, th / thMax); skull(th, ph, q).multiplyScalar(lerp(1.009 + vol(th, ph), fit ? HAIR_FIT.cap.edge : 1.004, e)); pos.push(q.x, q.y, q.z); continue; } // (the edge laid onto the skin, eased over its last 45% (tucked under it, the skin broke through it in teeth): standing off it, the fringe's underside read as a hat's brim round the head at 0.7 m, HQ 2026-10-18)
    const r = R * (1 + vol(th, ph)); pos.push(Math.sin(th) * Math.sin(ph) * r, Math.cos(th) * r, Math.sin(th) * Math.cos(ph) * r);
  }
  for (let i = 0; i < NL; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a hand, made once: most of the time it holds a grip, so a fist, a block rounded between a cube and a sphere (an ellipsoid read as
// a blob up close); the thumb is its own small shape
function fistGeometry() {
  const g = new THREE.SphereGeometry(1, 14, 11), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.pow(Math.abs(x) ** 3.2 + Math.abs(y) ** 3.2 + Math.abs(z) ** 3.2, -1 / 3.2); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}
// his suit's open hand, made once (2026-10-06, round 2; the judges: the reference's relaxed hands are open, long and flat, the fingers
// together and gently curled, the thumb apart, reaching 38.5% of the height at rest, where a fist ended at 42%): lofts in metres (y along
// the hand from the wrist, x across it, the thumb's side +, z off the palm): the palm from inside the wrist, as wide there as the
// forearm's end, to 8.4 cm across the knuckles; four fingers side by side, the middle reaching 18.5 cm from the wrist, each curling
// toward the palm (34° at its tip); the thumb off the palm's front edge, 28° out. A mitten read as a paddle
function openHandGeometry(curl = 0, relaxed = false) { // curl: 0 the approved relaxed hand, 1 a fist, -1 flat (the knife-hand); the same mesh at every curl, so they blend (handShape)
  const pos = [], idx = [];
  // a loft along a centreline from P0 along D0, turned about A (⊥ D0) by curl(s); rows [s, half across (A), half thick (A × d)], N
  // round; its ends closed by fans
  const tube = (rows, P0, D0, A, curl, N) => {
    const base = pos.length / 3, p = P0.slice(), dir = (sv) => { const c = curl(sv), co = Math.cos(c), si = Math.sin(c), k = [A[1] * D0[2] - A[2] * D0[1], A[2] * D0[0] - A[0] * D0[2], A[0] * D0[1] - A[1] * D0[0]]; return [D0[0] * co + k[0] * si, D0[1] * co + k[1] * si, D0[2] * co + k[2] * si]; };
    let sPrev = rows[0][0];
    rows.forEach(([sv, hw, ht], r) => {
      for (let k = 1; k <= 4 && r; k++) { const d = dir(sPrev + (sv - sPrev) * (k - 0.5) / 4); for (let q = 0; q < 3; q++) p[q] += d[q] * (sv - sPrev) / 4; } sPrev = sv;
      const d = dir(sv), T = [A[1] * d[2] - A[2] * d[1], A[2] * d[0] - A[0] * d[2], A[0] * d[1] - A[1] * d[0]];
      for (let j = 0; j < N; j++) { const a = j / N * TAU, c = Math.cos(a), sn = Math.sin(a), u = Math.sign(c) * Math.pow(Math.abs(c), 0.6) * hw, w = Math.sign(sn) * Math.pow(Math.abs(sn), 0.85) * ht; pos.push(p[0] + A[0] * u + T[0] * w, p[1] + A[1] * u + T[1] * w, p[2] + A[2] * u + T[2] * w); }
      if (r) for (let j = 0; j < N; j++) { const a = base + (r - 1) * N + j, b = base + (r - 1) * N + (j + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); }
    });
    const R = rows.length, c0 = pos.length / 3; let m = [0, 0, 0]; for (let j = 0; j < N; j++) for (let q = 0; q < 3; q++) m[q] += pos[(base + j) * 3 + q] / N; pos.push(...m);
    m = [0, 0, 0]; for (let j = 0; j < N; j++) for (let q = 0; q < 3; q++) m[q] += pos[(base + (R - 1) * N + j) * 3 + q] / N; pos.push(...m);
    for (let j = 0; j < N; j++) { idx.push(c0, base + (j + 1) % N, base + j); idx.push(c0 + 1, base + (R - 1) * N + j, base + (R - 1) * N + (j + 1) % N); }
  };
  // (round 3, the judges: big and back-on as the reference's, 9.6 cm across the knuckles, the middle fingertip 21 cm from the wrist (k,
  // 1.14 of round 2's), the fingers fanned a little and curled further, the thumb along the hand's edge; its root from inside the forearm
  // to just outside the wrist's end, so the forearm runs on into the back of the hand: flush with it, the rim drew a cuff there)
  const Y = [0, 1, 0], X = [1, 0, 0], k = 1.14;
  // The loft starts at P0. Set the hanging palm back into the wrist so the fingers emerge at the knuckles.
  tube([[-0.045, 0.026, 0.024], [-0.02, 0.0355, 0.0325], [0, 0.0355, 0.033], [0.015, 0.0385, 0.028], [0.03, 0.042, 0.022], [0.05 * k, 0.0395 * k, 0.016 * k], [0.075 * k, 0.0395 * k, 0.0145 * k], [0.092 * k, 0.038 * k, 0.0128 * k], [0.101 * k, 0.035 * k, 0.0105 * k], [0.107 * k, 0.029 * k, 0.007 * k]], [0, relaxed ? -0.052 : 0, 0], Y, X, () => 0, 14);
  // the fingers: [across, where they leave the palm, length, half width, fan (radians toward the thumb's side)], their backs level with the
  // knuckles' (centred on the palm, they stepped down from it like a shelf), curling toward the palm mostly near the tips
  for (const [x, y0, L, hw, f] of [[0.029, 0.084, 0.088, 0.0095, 0.1], [0.0095, 0.086, 0.1, 0.0098, 0.035], [-0.0095, 0.084, 0.094, 0.0095, -0.035], [-0.028, 0.079, 0.076, 0.0085, -0.1]]) {
    // A hanging hand has a loose cascade from index to little finger.
    const fan = relaxed ? f * 1.45 : f;
    const D = [Math.sin(fan), Math.cos(fan), 0], Ax = [Math.cos(fan), -Math.sin(fan), 0];
    const rows = [[0, hw * k, 0.0095 * k], [0.015 * k, hw * k, 0.0088 * k], [L * k * 0.5, hw * k * 0.9, 0.0078 * k], [L * k * 0.8, hw * k * 0.78, 0.007 * k], [L * k - 0.006, hw * k * 0.6, 0.0058 * k], [L * k, hw * k * 0.2, 0.002 * k]];
    tube(rows, [x * k, y0 * k, -0.0035 * k], D, Ax, (sv) => {
      const u = Math.max(0, sv) / (L * k);
      const r = relaxed
        ? 0.11 + (0.78 - 8 * x) * sstep(0.16, 0.85, u) + 0.25 * sstep(0.8, 1, u)
        : 0.55 * Math.pow(u, 1.6);
      return curl >= 0 ? lerp(r, 1.45 * Math.min(1, u / 0.12) + 2.9 * u, curl) : lerp(r, 0.04 * u, -curl);
    }, 10); // (a fist bends at the knuckle, then down the finger into the palm)
  }
  const D0 = relaxed ? [0.29, 0.95, 0.28] : [0.26, 0.93, 0.26], l = Math.hypot(...D0); D0.forEach((v, q) => { D0[q] = v / l; }); const A = [D0[1], -D0[0], 0], la = Math.hypot(...A); A.forEach((v, q) => { A[q] = v / la; });
  const thumb = k * (relaxed ? 1.28 : 1);
  tube([[0, 0.0125 * k, 0.0115 * k], [0.023 * thumb, 0.0125 * k, 0.011 * k], [0.046 * thumb, 0.0112 * k, 0.0102 * k], [0.063 * thumb, 0.0095 * k, 0.009 * k], [0.074 * thumb, 0.007 * k, 0.007 * k], [0.08 * thumb, 0.003 * k, 0.003 * k]], [0.029 * k, 0.012, 0.006], D0, A, (sv) => (curl >= 0 ? lerp(0.25, 1.1, curl) : lerp(0.25, 0.05, -curl)) * sv / (0.08 * k), 12);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// his hand's three shapes, made once (2026-10-08, the user: "his hands are just wide open at all times, either make his hands less detailed
// like Vee or make sure his fingers positioning and bends make sense"): the fingers' bend blended between them per hand, every frame it
// changes: -1 flat (a chop, a slap, a palm), 0 the approved relaxed hand, 1 a fist. What he wants comes from his definition (ent.handPose)
// The restored sprint keeps both hands on their grips when sheathed. A drawn rush has one free lead hand (HQ, 2026-10-25).
// Read only replicated state/velocity/grip: the partner has no local rush timer or VeeMove state.
function veeRushHand(ent, i) {
  const n = ent.net, state = n ? n.st : ent.state, grip = n ? n.vg : ent.vGrip, ground = n ? n.og : ent.onGround;
  return i === 1 && state === 'free' && !!ground && (grip === 2 || grip === 3) && Math.hypot(n ? n.vx || 0 : ent.vx || 0, n ? n.vz || 0 : ent.vz || 0) > MV.SPRINT + 1 && (ent.anim.pose.grip || 0) < 0.25;
}
// A free balancing hand opens in the air and on a slide; the replicated pose also identifies her hair/stretch gestures.
function veeGestureHand(ent, i) {
  const n = ent.net, state = n ? n.st : ent.state, grip = n ? n.vg : ent.vGrip, ground = n ? n.og : ent.onGround, p = ent.anim.pose;
  if (state === 'free' && grip === 1 && p.yR > 0.12 && p.yL > 0.12 && p.grip < 0.25) return true;
  return i === 1 && (grip === 2 || grip === 3) && p.grip < 0.25 && ((state === 'free' && !ground) || state === 'slide');
}
const HAND_SHAPES = {
  make() { if (this.base) return; this.base = openHandGeometry(0); this.flat = openHandGeometry(-1).attributes.position.array; this.fist = openHandGeometry(1).attributes.position.array; this.rest = this.base.attributes.position.array.slice(); },
  blend(g, c) { const P = g.attributes.position, a = P.array, r = g.userData.relaxedHand || this.rest, o = c >= 0 ? this.fist : this.flat, k = Math.abs(c); for (let i = 0; i < a.length; i++) a[i] = r[i] + (o[i] - r[i]) * k; P.needsUpdate = true; g.computeVertexNormals(); },
};
// a static shoe or boot, made once: a lofted sole from the heel (z −) to the toe (z +), its height and width along it; heel: lift
// seal: both ends drawn closed (the suit's foot, 2026-10-06: its open ends read from the side as a slab cut off at the toe and heel)
// a foot in a sock (2026-10-06, the user: "the Alien X female designs essentially just have human shaped sleek fleet without toes. Like
// how beautiful feet would look in perfect socks or latex"; the wedge before it read as "little paper boats" from everywhere but the
// front). Rows along the foot from the back of the heel to the toe's tip, z metres from the ankle joint (which stands on the ground):
// [z, half-width, the top's height, the inner arch's lift, how far the line leans to the big toe's side]. The ring is flat underneath
// (the heel and the ball on the ground, the inner arch raised), round on top; the sides a little square. medial: +1 the right foot, -1
// the left (the big toe's side is toward the body). k scales it (his feet)
// (the instep high at the ankle's front and falling in one curve to the toes, so the shin's front runs into it: lower, they met in a corner)
const SOCK_FOOT = [[-0.058, 0.004, 0.024, 0, 0], [-0.052, 0.015, 0.042, 0, 0], [-0.04, 0.024, 0.06, 0, 0], [-0.024, 0.028, 0.074, 0, 0], [-0.006, 0.029, 0.084, 0, 0],
  [0.012, 0.03, 0.088, 0.002, 0], [0.032, 0.031, 0.077, 0.008, 0.001], [0.06, 0.034, 0.061, 0.013, 0.002], [0.09, 0.038, 0.047, 0.011, 0.002], [0.115, 0.042, 0.036, 0.004, 0.003],
  [0.135, 0.041, 0.03, 0, 0.004], [0.152, 0.037, 0.026, 0, 0.006], [0.166, 0.03, 0.022, 0, 0.008], [0.176, 0.02, 0.018, 0, 0.01], [0.182, 0.008, 0.013, 0, 0.011], [0.184, 0.002, 0.009, 0, 0.011]];
// hers (2026-10-06, evening, the user: "Her heel is also a little too fat, I think it's called Calcaneus"): the heel 1.2 cm shorter behind
// the ankle (it stood 3.6 cm past the Achilles' line, now 2.4) and narrower (5.2 cm across at most, was 5.8), rising more steeply into the
// tendon; the inner arch higher (1.6 cm) and the outer edge lifted too (outer), so from either side the sole is a foot's, not a plank's
const VEE_SOCK = [[-0.046, 0.004, 0.02, 0, 0], [-0.042, 0.012, 0.036, 0, 0], [-0.034, 0.019, 0.052, 0, 0], [-0.022, 0.023, 0.068, 0, 0], [-0.006, 0.026, 0.082, 0, 0],
  [0.012, 0.028, 0.088, 0.002, 0], [0.032, 0.03, 0.077, 0.009, 0.001], [0.06, 0.034, 0.061, 0.016, 0.002], [0.09, 0.038, 0.047, 0.014, 0.002], [0.115, 0.042, 0.036, 0.005, 0.003],
  [0.135, 0.041, 0.03, 0, 0.004], [0.152, 0.037, 0.026, 0, 0.006], [0.166, 0.03, 0.022, 0, 0.008], [0.176, 0.02, 0.018, 0, 0.01], [0.182, 0.008, 0.013, 0, 0.011], [0.184, 0.002, 0.009, 0, 0.011]];
// Vee's stiletto bootie (2026-12-01, veeBoot): sections along the foot [z, half width, bottom, top, the toe's lean toward the big toe], metres
// in the foot's frame. The shaft hugs the shin's end (centred ~1 cm behind the joint), its bottom the heel seat 7.6-8 cm off the floor;
// from there the arch drops to the ball (z ~0.1) and the almond toe runs out flat to a point at 0.212
const VEE_HEEL_ROWS = [
  [-0.050, 0.020, 0.084, 0.140, 0], [-0.045, 0.029, 0.079, 0.150, 0], [-0.036, 0.034, 0.077, 0.155, 0], [-0.022, 0.036, 0.076, 0.158, 0],
  [-0.006, 0.036, 0.075, 0.158, 0], [0.010, 0.035, 0.071, 0.150, 0], [0.026, 0.033, 0.061, 0.124, 0.001], [0.042, 0.032, 0.047, 0.101, 0.002],
  [0.058, 0.032, 0.031, 0.082, 0.003], [0.074, 0.033, 0.016, 0.066, 0.004], [0.090, 0.035, 0.005, 0.053, 0.004], [0.106, 0.036, 0.000, 0.044, 0.004],
  [0.124, 0.035, 0.000, 0.037, 0.004], [0.142, 0.031, 0.000, 0.031, 0.005], [0.160, 0.025, 0.000, 0.025, 0.006], [0.176, 0.018, 0.000, 0.019, 0.007],
  [0.190, 0.011, 0.000, 0.014, 0.008], [0.202, 0.005, 0.000, 0.009, 0.008], [0.212, 0.0012, 0.0005, 0.005, 0.008],
];
// its stiletto: the tip on the floor [z, y], the top inside the seat (y), its radii [top, tip], raked forward (rad: the top further back)
const VEE_HEEL_SPIKE = { tip: [-0.031, 0], top: 0.082, r: [0.0085, 0.0026], rake: 0.07 };
// a lofted shoe: each section a rounded box between its bottom and top (flatter underneath, rounded over the top), widths along the length
// read through a smooth curve (profileAt); lift raises every bottom (the upper standing on its sole), solo the sole itself: a thin plate
// from the bottom up that far, its width k of the upper's. Both ends closed
function heelBootGeometry(rows, medial, lift = 0, solo = 0, k = 1) {
  const S = 24, C = S + 1, pos = [], idx = [], r = [0, 0, 0, 0], N = 56;
  for (let i = 0; i < N; i++) {
    const z = lerp(rows[0][0], rows[rows.length - 1][0], i / (N - 1)); profileAt(rows, z, r);
    const hw = Math.max(0.0006, r[0]) * k, b0 = r[1] + lift, t0 = solo ? r[1] + solo * (0.08 + 0.92 * sstep(rows[0][0], rows[0][0] + 0.03, z)) : Math.max(b0 + 0.002, r[2]), lean = r[3] * medial; // (a sole thins to nothing at its back edge: no end face to catch the eye)
    const yc = b0 + (t0 - b0) * (solo ? 0.5 : 0.38);
    for (let j = 0; j <= S; j++) {
      const a = j / S * TAU, c = Math.cos(a), sn = Math.sin(a);
      const x = hw * Math.sign(c) * Math.pow(Math.abs(c), sn >= 0 ? 0.8 : 0.45) * (sn < 0 && !solo ? 0.94 : 1);
      const y = sn >= 0 ? yc + (t0 - yc) * Math.pow(sn, solo ? 0.5 : 0.75) : yc - (yc - b0) * Math.pow(-sn, solo ? 0.5 : 0.3);
      pos.push(x + lean, y, z);
    }
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < S; j++) { const a = i * C + j, b = i * C + j + 1, c = a + C, d = b + C; idx.push(a, b, c, b, d, c); }
  for (const end of [0, N - 1]) { const centre = pos.length / 3; let x = 0, y = 0, z = 0; for (let j = 0; j < S; j++) { const a = (end * C + j) * 3; x += pos[a]; y += pos[a + 1]; z += pos[a + 2]; }
    pos.push(x / S, y / S, z / S); for (let j = 0; j < S; j++) { const a = end * C + j, b = end * C + j + 1; if (end) idx.push(centre, a, b); else idx.push(centre, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Faceted hard-surface armored combat boot builder for Clyde (concept_8 bottom-right / concept_10):
// True 30.8 cm tank-proportioned multi-part mecha-combat boot (zero clown-shoe length, zero blobby duck-slipper toe, zero cardboard brick)
function clydeArmorSection(secs, medial = 0, flatFacet = true) {
  // secs: [z, halfWidth, bottom, top, lean, topChamfer, botChamfer]
  const ring = ([z, w, b, t, ln = 0, ct = 0.010, cb = 0.006]) => {
    const x = ln * medial, h = Math.max(0.004, t - b);
    const tC = Math.min(ct, w * 0.48, h * 0.45), bC = Math.min(cb, w * 0.44, h * 0.42);
    const mw = w * 1.02, my = b + h * 0.46;
    return [
      [x + w - tC, t, z], [x + w, t - tC, z], [x + mw, my, z], [x + w, b + bC, z], [x + w - bC, b, z],
      [x - w + bC, b, z], [x - w, b + bC, z], [x - mw, my, z], [x - w, t - tC, z], [x - w + tC, t, z],
    ];
  };
  const R = secs.map(ring), n = R[0].length, P = [];
  const mid = secs.map(([z, , b, t, ln = 0]) => [ln * medial, (b + t) * 0.5, z]);
  const tri = (a, b, d, m) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const ox = (a[0] + b[0] + d[0]) / 3 - m[0], oy = (a[1] + b[1] + d[1]) / 3 - m[1], oz = (a[2] + b[2] + d[2]) / 3 - m[2];
    if (nx * ox + ny * oy + nz * oz < 0) P.push(...a, ...d, ...b); else P.push(...a, ...b, ...d);
  };
  for (let s = 0; s < R.length - 1; s++) {
    const m = [(mid[s][0] + mid[s + 1][0]) * 0.5, (mid[s][1] + mid[s + 1][1]) * 0.5, (mid[s][2] + mid[s + 1][2]) * 0.5];
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; tri(R[s][k], R[s + 1][k], R[s][k2], m); tri(R[s + 1][k], R[s + 1][k2], R[s][k2], m); }
  }
  for (const [s, dz] of [[0, -1], [R.length - 1, 1]]) {
    const m = [mid[s][0], mid[s][1], mid[s][2] - dz * 0.05];
    for (let k = 1; k < n - 1; k++) tri(R[s][0], R[s][k], R[s][k + 1], m);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  if (!flatFacet) g.computeVertexNormals(); else g.computeVertexNormals();
  return g;
}
function sockFootGeometry(medial = 1, k = 1, rows = SOCK_FOOT, outer = 0) { // outer: the outer edge's lift, as a share of the inner arch's
  const S = 20, C = S+1, pos = [], idx = [], r = [0, 0, 0, 0];
  const zs = []; for (let i = 0; i < 46; i++) zs.push(lerp(rows[0][0], rows[rows.length - 1][0], i / 45));
  for (const z of zs) {
    profileAt(rows, z, r); const hw = Math.max(0.0005, r[0]), top = r[1], arch = r[2], lean = r[3] * medial;
    for (let j = 0; j <= S; j++) {
      const a = j / S * TAU, c = Math.cos(a), sn = Math.sin(a), x = hw * Math.sign(c) * Math.pow(Math.abs(c), 0.8);
      // (hers, outer > 0: the side wall stands on the arch's edge, so wall and sole meet; from the sole's edge, the inner side folded in a
      // notch under the arch. His stays as approved)
      const inner = Math.max(0, (x * medial) / hw), side = inner * inner + outer * Math.max(0, -(x * medial) / hw) ** 2, base = 0.004 + (outer ? arch * side : 0);
      const y = sn >= 0 ? base + (top - base) * Math.pow(sn, 0.7) : 0.004 * (1 - Math.pow(-sn, 0.5)) + arch * side * (1 - Math.pow(-sn, 3) * 0.3);
      pos.push((x + lean) * k, y * k, z * k);
    }
  }
  // (one winding for both feet: the rows aren't mirrored, only the arch and the lean. The right foot's was the other way, so it was drawn
  // inside out, found 2026-10-06, evening: from the side you saw through its near wall to the inside of its sole, which faces up and
  // caught the rim, a lit flat line along the ground, "it looks like she's walking with flat feet")
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < S; j++) { const a = i*C+j, b = i*C+(j+1)%S, c = a+C, d = b+C; idx.push(a,b,c,b,d,c); }
  // FB-1178: the old foot stopped at two open rings; the holes read as notches in the toe and heel. Close both ends.
  for(const end of [0,zs.length-1]){const centre=pos.length/3;let x=0,y=0,z=0;for(let j=0;j<S;j++){const a=(end*C+j)*3;x+=pos[a];y+=pos[a+1];z+=pos[a+2];}pos.push(x/S,y/S,z/S);for(let j=0;j<S;j++){const a=end*C+j,b=end*C+(j+1)%S;if(end)idx.push(centre,a,b);else idx.push(centre,b,a);}}
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // castFeet samples the original 46 × 21 grid. Keep that layout; indexed faces weld the seam, its spare column copies the normal.
  const N=g.attributes.normal;for(let i=0;i<zs.length;i++){const a=i*C,b=a+S;N.setXYZ(b,N.getX(a),N.getY(a),N.getZ(a));}return g;
}
// his suit's foot, made once (2026-10-06, round 1 of the Alien X sculpt): a wedge, the reference's: the top one straight line from the
// front of the ankle (high: its height there, ankleZ from the joint) down to a pointed toe, so the shin's front runs on into it; a
// narrow sole, flat; the heel rounded up into the Achilles. (The slipper before it was 8 cm tall and level on top: the shin bent into
// it and it read as a slab from the side.) (Round 2: the top falls steeply off the ankle and flattens toward the toe, cv, so the shin's
// front curves into it rather than meeting it in a corner; the heel a corner under the Achilles, not a block behind it)
// (round 3, the judges: a higher instep with a straight top, the reference's wedge (the concave top's front half was a blade, "a flipper
// on a stick"); fil: of the height at the ankle, how much rises in a fillet just in front of the shin, so the shin's front turns into
// the instep in a curve rather than meeting it in a corner)
function wedgeFootGeometry(len, back, wide, high, ankleZ, heelH, cv = 1, fil = 0) {
  const R = 22, S = 14, pos = [], idx = [];
  for (let i = 0; i < R; i++) {
    const u = i / (R - 1), z = -back + u * len, ua = (ankleZ + back) / len, seal = Math.min(1, 1.3 * Math.sqrt(Math.sin(Math.PI * Math.min(1, u * 1.02)))) || 0;
    // the top: up from the heel's back to the ankle, then straight down to the toe's tip; the width: the heel, the ball, the point
    const h = (u < ua ? lerp(heelH, high, sstep(0, ua, u)) : 0.014 + (high - fil - 0.014) * Math.pow(1 - (u - ua) / (1 - ua), cv) + fil * Math.max(0, 1 - (u - ua) / (1 - ua) / 0.25) ** 2) * Math.min(1, 1.6 * Math.sqrt(Math.sin(Math.PI * Math.min(1, u)))), w = seal * wide * (u < 0.62 ? lerp(0.84, 1, sstep(0.05, 0.62, u)) : lerp(1, 0.12, sstep(0.62, 1, u)));
    for (let j = 0; j <= S; j++) { const a = j / S * TAU, c = Math.cos(a), sn = Math.sin(a); pos.push(c * w * (sn < 0 ? 1 : 1 - 0.25 * sn * sn), sn > 0 ? sn * Math.max(h - 0.006, 0.002) + 0.006 : 0.006 + sn * 0.006, z); }
  }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + 1, c = a + S + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
