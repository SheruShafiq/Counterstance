// ─── Counterstance · the suits (from dress.js, 2026-12-09): Vee's neck, face and form, SUIT_LINES, Clyde's traces, Vee's marks,
// BODY_SHEET and suitShape, suitBind and prebuildSuits, EyeAccent and Vee's manpu. Loads after dress-builds.js. ───
'use strict';

// ── the suit's shapes (2026-10-06, CS-208), as a function of the hero, its build and its look: the tubes and the one skin read the same
// ones, and a skin can be made ahead of the figure that wears it (prebuildSuits) ──
// Vee's suit, the crotch to the chest: [v, half-width] (v 0 at her hip, her torso 0.5 m; the hip joints at v -0.08, 10 cm out)
// (and her neck in the suit, a thinner one: image 20's is 3.5% of her height across, hers was 5.2)
const VEE_NECK = 0.84;
// her face in the suit, below the cheekbones (squareJaw: [t, side, front, back, ex, tilt], t 0 the head's middle, 1 its bottom)
// (the jaw's underside rising ~4.5 cm from the chin to its angle under the ear, as a person's, and the chin rounding into it: flatter and
// squarer, it read as a box from the side)
// (2026-10-06, night, the user: "The jaw needs imrpvoement on both characters"; in clay her jaw's underside was a flat shelf back to the
// neck, the chin a corner in front of it, a boot from the side. Now the underside climbs from the chin at once, ~20° steepening to ~40°
// toward the neck (tilt up to 0.86, behind the chin), the chin smaller and under the face (front 0.84 → 0.77 at the jaw), as the
// references' female heads: a long smooth V to a fine point, the jawline rising to behind the ear)
const VEE_FACE = [[0.15, 0.99, 0.99, 0.99, 1, 0], [0.25, 0.965, 0.97, 0.97, 1, 0], [0.35, 0.92, 0.94, 0.94, 1, 0], [0.5, 0.84, 0.89, 0.84, 0.97, 0.03], [0.62, 0.73, 0.86, 0.68, 0.95, 0.16],
  [0.74, 0.58, 0.82, 0.46, 0.96, 0.36], [0.84, 0.44, 0.77, 0.26, 0.98, 0.56], [0.92, 0.3, 0.69, 0.1, 1, 0.72], [0.97, 0.19, 0.57, 0.02, 1, 0.82], [1, 0.09, 0.42, 0, 1, 0.86]];
// her bust and glutes in the suit as shapes, not lobes (2026-10-06, night; the user: "the butt and boobs on Vee are not quite right yet";
// in clay the bust was one shelf across the chest, a wedge from the side, and the glutes a pad behind ending in a wedge's point: two
// lobes per ring so close they merged, and a depth read off four rows a hand apart). Each a pair of domes on the torso's ring, round
// across, apart, the suit filling the valley between them partway; up and down a long upper slope and a round lower curve. v: the
// apex's height (the torso's own: 0 the hips, 1 the neck); d: how far it stands out (m); lo, hi: how far below and above the apex it
// reaches (v); apart, wide: the domes' centres either side of the middle and their half-width (radians round the ring); fill: how much
// of the valley between them the suit fills (0 a cleft to the body, 1 none); pow: the lower curve's fullness (under 1 rounder); top: the
// upper slope's (over 1 a longer, straighter slope). dev/scenarios/closeup.js --arg form= reshapes them live
// lumbar: the small of her back drawn in, [metres, v, half-width in v], so the glutes rise out of a hollow (a straight back made them a
// bump stuck on)
// (round 1, against the design sheets in dev/scenarios/torso-lab.js: the bust's lower curve fuller and rounder, a hemisphere from the side
// where it was a cone; the glutes where they were, out of a hollowed small of the back, the cleft a little clearer)
const VEE_FORM = { bust: { v: 0.6, d: 0.07, lo: 0.17, hi: 0.25, apart: 0.62, wide: 0.55, fill: 0.45, pow: 0.8, top: 1 }, glutes: { v: -0.06, d: 0.03, lo: 0.16, hi: 0.3, apart: 0.46, wide: 0.56, fill: 0.24, pow: 1, top: 1 }, lumbar: [0.012, 0.22, 0.1], thigh: [0.11, 0.15] };
// her head in the suit, in one place (the old head's shape; since 2026-10-19 only the measuring stick for the sheet head's size)
// (neck: her neck's girth against the build's; flare: how much wider its foot is, and over what share of it; top: how much wider under
// the jaw)
// (2026-10-06, night: a pole under the jaw in clay, 6 cm across with a turtleneck's block at its foot; the user, watching: "the biggest
// thing missing for her to make her face look right is a slightly thicker neck/throat, It's WAY too thin". Now 8.8 cm, about half her
// head's width (the references' slender necks are 40-45%; a person's ~70%), the throat as full as the nape (it was 80% as deep), the
// foot 20% wider over its lower 45% into the shoulders' top, a touch wider under the jaw)
// (seat: the head seated that far down its point; the user, watching the fuller neck: "Now her neck+body suit is a bit too long, like
// distance of her head to her torso", then "the distance between her head and torso vs the provided design sheet, doesn't match".
// Measured (dev/scenarios/proportions.js) against the pair sheet's front view, in heads below the chin: the neck widening into the
// shoulders 0.21, the shoulder line 0.41, the bust's apex 1.07; hers at -0.006 were 0.30 (with the neck fuller), 0.60, 1.24. At -0.05:
// ~0.2, ~0.47, ~1.12)
// where each hero's data lines run (GDD 16.1; the user, 2026-10-06, night: "small little data lines, razer thin streaks here and there
// across the body for a stylish look"): [part, along from, round from, along to, round to, width in mm, dashes, phase]. Part 0 the torso
// (along its v; round its θ: 0 her right, a quarter round her front, three quarters her back), 1 the neck (θ 0 the face's way), 2 and 3
// the right and left arm (along u from the shoulder; θ 0 the arm's front, a quarter round the hero's right). Hers few and off the middle,
// up from the core and over one shoulder; his more, in pairs, a machine's, none on his forearms (wrapped). Below the waistband they'd
// be under the trousers, so none start there
const _Q = Math.PI / 2, _B = Math.PI * 1.5;
const SUIT_LINES = {
  vee: [[0, 0.35, _B, 0.6, _B, 1.6, 3, 0], [0, 0.32, _B + 0.2, 0.47, _B + 0.9, 1.4, 0, 0.3], [0, 0.32, _B - 0.2, 0.43, _B - 0.75, 1.4, 0, 0.6],
    [0, 0.7, _B + 0.45, 0.8, _B + 0.8, 1.3, 0, 0.1], [0, 0.74, _B - 0.5, 0.82, _B - 0.78, 1.3, 2, 0.5], [0, 0.86, _Q + 0.3, 0.84, _Q + 0.75, 1.2, 0, 0.8],
    [0, 0.4, Math.PI - 0.05, 0.55, Math.PI + 0.05, 1.2, 2, 0.2], [2, 0.1, _Q, 0.4, _Q + 0.1, 1.4, 0, 0.4], [3, 0.6, -_Q, 0.9, -_Q - 0.2, 1.3, 3, 0.7], [1, 0.35, Math.PI - 0.45, 0.62, Math.PI - 0.6, 1.1, 0, 0.9]],
  // (his torso's and neck's went to CLYDE_TRACES, 2026-10-06, night; the two down his upper arms, straight already, stay)
  clyde: [[2, 0.04, _Q, 0.38, _Q, 1.6, 0, 0.35], [3, 0.04, -_Q, 0.38, -_Q, 1.6, 0, 0.75]],
};
// Clyde's lines on his torso and neck (the user, 2026-10-06, night: "like current lines in in neck going into his
// chest or something, and not like shaky rounded lines, like tech patterns"; his were drawn round the body by θ, so over the chest's
// curve they bent and wavered): paths on his bind pose seen flat from the front or from behind (skinChart: x across, + his left; y up; in
// metres: the hip 1.0, the core's centre 0, 1.123 on the back, the waist 1.06-1.12, the pecs' lower edge 1.29, their fullest 1.32-1.40,
// the sternal notch 1.53, the neck's top 1.678), so a line is straight on him and a bend sharp, however the body curves under it. Each
// { f: 1 the front, -1 the back, w: width in mm, m: drawn again mirrored on his right, p: a pad at its start (a), its end (b), s: how far
// the light has run when it starts (metres from the core: up the spine first, then from the neck down into the chest), pts: x, y, ... }.
// A circuit board's traces: a bus of three down each side of the neck, bending 45° out over the collarbones and down onto the chest,
// peeling off into pads, the inner one jogging in toward the sternum; one down the sternum; a branch to his left shoulder, a stub on his
// right; a pair up the spine from the core, two out of it to the lats. (The user, seeing it: "WOW I just saw Clyde's pattern popup in my
// viewer, ITS SO GOOD!"; the other option, the suit's panels outlined, went)
const CLYDE_TRACES = {
  circuit: [
    { f: 1, w: 1.0, m: true, p: 'ab', s: 0.55, pts: [0.024, 1.655, 0.024, 1.54, 0.082, 1.482, 0.082, 1.37, 0.055, 1.343, 0.055, 1.3] },
    { f: 1, w: 1.0, m: true, p: 'ab', s: 0.55, pts: [0.033, 1.648, 0.033, 1.5437, 0.091, 1.4857, 0.091, 1.405] },
    { f: 1, w: 1.0, m: true, p: 'ab', s: 0.55, pts: [0.042, 1.641, 0.042, 1.5475, 0.1, 1.4895, 0.1, 1.44] },
    { f: 1, w: 1.0, p: 'ab', s: 0.6, pts: [0, 1.515, 0, 1.335] },
    { f: 1, w: 1.0, p: 'b', s: 0.78, pts: [0.1, 1.4895, 0.135, 1.4545, 0.178, 1.4545] },
    { f: 1, w: 1.0, p: 'ab', s: 0.72, pts: [-0.03, 1.47, -0.03, 1.425] },
    { f: -1, w: 1.0, p: 'b', s: 0, pts: [0.0065, 1.149, 0.0065, 1.62] },
    { f: -1, w: 1.0, p: 'b', s: 0, pts: [-0.0065, 1.149, -0.0065, 1.605] },
    { f: -1, w: 1.0, m: true, p: 'b', s: 0, pts: [0.0175, 1.1403, 0.06, 1.1828, 0.06, 1.31] },
  ],
};
// the paths as the shader takes them: segments [x0, y0, x1, y1] and [side, width, s at their start, brightness]; pads [x, y, radius (a
// ring; below 0 a dot), side]. A path may also have pr (its pads' radius), k (its brightness) and o (pads of their own, [x, y, r])
function traceSet(paths) {
  const seg = [], pad = [];
  for (const q of paths) for (const sg of q.m ? [1, -1] : [1]) {
    const P = q.pts || [], pr = q.pr || 0.0022; let at = q.s;
    for (let i = 0; i + 3 < P.length; i += 2) { const x0 = P[i] * sg, y0 = P[i + 1], x1 = P[i + 2] * sg, y1 = P[i + 3]; seg.push([x0, y0, x1, y1, q.f, q.w, at, q.k || 1]); at += Math.hypot(x1 - x0, y1 - y0); }
    if (q.p.includes('a')) pad.push([P[0] * sg, P[1], pr, q.f]); if (q.p.includes('b')) pad.push([P[P.length - 2] * sg, P[P.length - 1], pr, q.f]);
    for (const o of q.o || []) if (sg > 0 || o[0] !== 0) pad.push([o[0] * sg, o[1], o[2], q.f]);
  }
  return { seg, pad };
}
// Vee's marks (the user, 2026-10-10: "giver her data patters on the boobs like Clyde has them on throat and one on her womb area like the
// typical Succubus one, but then with the datapattern shape"): Clyde's traces in her warm white, on her bind seen flat from the front
// (her landmarks there: the neck's base 1.50, the sternal notch 1.48, the bust fullest at y 1.32, x ±0.074, its underside 1.25; the waist
// narrowest at 1.18, her trousers' waistband top at 1.15 in front, so the crest sits on the 8 cm of belly above it, its tail running on
// under the cloth). The bus on her chest and the hearts on her belly, always on (picked 2026-10-12); the light runs
// down from the throat over the chest, out of the crest's middle
// (picked 2026-10-12, the user: on her chest "I like 'The bus' keep that, for her belly/womb I like the hearts": the frame, the chip,
// the thorns and the crest's bus deleted with their Try options rows)
const VEE_MARKS = [
  // the bus: Clyde's own, down from her throat in three, 45° out over the collarbones and down onto each breast, one down the sternum
  { f: 1, w: 0.9, m: true, p: 'ab', s: 0, pts: [0.018, 1.55, 0.018, 1.485, 0.05, 1.453, 0.05, 1.35] },
  { f: 1, w: 0.9, m: true, p: 'ab', s: 0, pts: [0.027, 1.545, 0.027, 1.4887, 0.059, 1.4567, 0.059, 1.385, 0.078, 1.366] },
  { f: 1, w: 0.9, m: true, p: 'ab', s: 0, pts: [0.036, 1.54, 0.036, 1.4925, 0.068, 1.4605, 0.068, 1.415] },
  { f: 1, w: 0.9, p: 'ab', s: 0.06, pts: [0, 1.47, 0, 1.3] },
  // the hearts: each arm of the crest in three runs, a closed loop on its outer side (the reference's heart), a prong in from its middle,
  // a barb at its top
  { f: 1, w: 1.0, m: true, p: 'b', s: 0, pts: [0.012, 1.14, 0.012, 1.158, 0.048, 1.194, 0.048, 1.228, 0.066, 1.246] },
  { f: 1, w: 0.9, m: true, p: '', s: 0.08, pts: [0.048, 1.198, 0.064, 1.214, 0.064, 1.226, 0.057, 1.233, 0.048, 1.224] },
  { f: 1, w: 0.9, m: true, p: 'b', s: 0.1, pts: [0.048, 1.215, 0.034, 1.229, 0.034, 1.244] },
  { f: 1, w: 0.9, m: true, p: 'b', pr: -0.0017, s: 0.16, pts: [0.06, 1.24, 0.074, 1.24] },
  { f: 1, w: 0.9, m: true, p: '', s: 0, pts: [0, 1.174, 0.009, 1.165, 0, 1.156], o: [[0, 1.165, -0.0022]] },
];
const SUIT_WHITE = { vee: '#ffeedd', clyde: '#d8e8ff' }, SUIT_CORE_V = { vee: 0.31, clyde: 0.285 }; // (the two whites: hers warm, his cool)

// (under her trousers, 2026-10-06, night, the user: "Unlike a human's butt that gets like flattened a little by their pants and more
// defined and attractive since it's so soft, our Vee's 3D butt is hard and when the pants go over it, from the side prespective especially
// it looks even more bizzare": fabric presses soft glutes, so dressed, hers are a third shallower, their fullness a little higher, spread
// wider round her and the hollow between them closed; the bare suit keeps VEE_FORM's, as approved)
const VEE_DRESSED = { glutes: { d: 0.013, v: -0.045, wide: 0.64, fill: 0.5 } };
// her neck's girth, the sheet's (HEAD_SHEET.vee.girth: the sheet's neck is 0.53 of her head's width, the old head's 0.68, so a head on a
// pillar beside it); the skin is cached by it
const vNeck = () => HEAD_SHEET.vee.girth;
// (jaw, long, chin, face: the old head's shape, headGeometry; since the pick only the measuring stick for the sheet head's size)
const VEE_HEAD = { jaw: 0.46, long: 0.12, chin: 0.1, face: VEE_FACE, flare: [1.2, 0.45], top: 0.05, throat: 0.8, nape: 1.85, seat: -0.045 }; // (throat 0.8 and nape 1.85 of the neck's radius, 2026-10-19: the face sheet's)
const VEE_SUIT_W = [[-0.24, 0.1], [-0.18, 0.158], [-0.12, 0.174], [-0.06, 0.177], [0, 0.171], [0.06, 0.157], [0.12, 0.137], [0.18, 0.114], [0.24, 0.095], [0.3, 0.080], [0.36, 0.078], [0.42, 0.084], [0.48, 0.092], [0.54, 0.099], [0.6, 0.105], [0.66, 0.111], [0.72, 0.115], [0.78, 0.119]]; // (Alien X fem sculpt pass 3, 2026-12-01: graceful 15.4 cm hourglass waist into rounded deltoids)
// FB-1178: the user's whole-character refinement is the live default; the previous body remains available for comparison.
Variant.defs.sheetBody = { def: 'B', name: 'Bodies', short: 'Bodies', group: 'both',
  opts: [['A', 'Previous', 'the earlier bodies'], ['B', 'Refined', 'continuous chest and shoulder shapes, fitted proportions and trousers joined from waist to hem']],
  onSet() { Variant.rebuild('vee'); Variant.rebuild('clyde'); } };
// FB-1071: round 3's profile readings and fitted ratios: dev/refs/bodies/2026-10-28-round3/. Joint lengths and approved head/feet stay anchored.
const BODY_SHEET = {"clyde":{"torso":[[-0.227945,24,24,32,2],[-0.157808,125,56,69,2.1],[-0.070137,179,65,75,2.1],[0.0,188,65,75,2.1],[0.131507,170,60,70,2.15],[0.263014,173,62,72,2.2],[0.394521,203,86,78,2.25],[0.508493,249,110,83,2.3],[0.613699,282,112,87,2.3],[0.718904,308,112,87,2.25],[0.789041,328,102,85,2.15],[0.876712,326,70,82,2.1],[0.929315,252,62,78,2.05],[0.981918,180,49,73,2],[1.034521,126,32,66,2],[1.087123,96,25,60,2]],"torsoPx":365,"upperArm":{"span":190,"rows":[[0,77,40,39,2],[0.18,81,44,44,2],[0.38,75,42,42,2],[0.58,69,40,39,2.05],[0.78,63,35,34,2.1],[1,54,28,29,2.2]]},"forearm":{"span":175,"rows":[[0,54,28,29,2.2],[0.18,74,38,34,2.3],[0.35,76,39,35,2.4],[0.52,66,34,30,2.4],[0.74,48,25,23,2.35],[1,32,19,19,2.3]]},"thigh":{"span":275,"rows":[[0,105,51,68,2.05],[0.18,103,58,68,2.05],[0.38,94,59,61,2.1],[0.6,81,53,50,2.1],[0.82,66,42,39,2.2],[1,55,34,29,2.35]]},"shin":{"span":280,"rows":[[0,55,34,29,2.35],[0.16,70,33,42,2.3],[0.3,76,29,48,2.25],[0.48,62,22,38,2.35],[0.67,47,17,27,2.45],[0.84,35,16,19,2.4],[1,36,19,18,2.3]]},"fit":{"arm":1,"leg":0.78}},"clydeB":{"torso":[[-0.227945,30,26,32,2],[-0.157808,150,60,68,2.05],[-0.070137,222,74,80,2.1],[0.0,236,78,82,2.15],[0.131507,236,80,80,2.25],[0.263014,238,82,80,2.3],[0.394521,250,88,84,2.3],[0.508493,266,96,88,2.3],[0.613699,280,104,92,2.3],[0.718904,290,108,94,2.25],[0.789041,292,104,92,2.2],[0.876712,282,84,86,2.1],[0.929315,234,66,80,2.05],[0.981918,176,50,72,2],[1.034521,126,36,64,2],[1.087123,98,28,58,2]],"torsoPx":365,"upperArm":{"span":190,"rows":[[0,108,56,56,2.05],[0.18,120,63,63,2.05],[0.38,116,62,62,2.05],[0.58,106,57,56,2.1],[0.78,92,48,47,2.15],[1,78,41,41,2.2]]},"forearm":{"span":175,"rows":[[0,78,41,41,2.2],[0.18,100,51,49,2.25],[0.35,102,52,49,2.3],[0.52,88,45,42,2.3],[0.74,68,36,35,2.25],[1,50,27,27,2.2]]},"thigh":{"span":275,"rows":[[0,118,58,74,2.05],[0.18,116,64,74,2.05],[0.38,106,64,66,2.1],[0.6,92,58,56,2.1],[0.82,78,48,46,2.2],[1,66,40,36,2.3]]},"shin":{"span":280,"rows":[[0,66,40,36,2.3],[0.16,80,38,48,2.25],[0.3,80,33,48,2.25],[0.48,62,25,35,2.3],[0.67,50,21,27,2.35],[0.84,44,20,23,2.3],[1,46,23,23,2.25]]},"fit":{"arm":1.0,"leg":0.84}},"vee":{"torso":[[-0.201429,30,25,27,2],[-0.1175,165,45,48,2],[0.0,181,47,51,2],[0.1175,158,43,45,2],[0.23,112,39,40,2],[0.33,90,37,38,2],[0.44,101,38,38,2],[0.56,118,40,41,2],[0.66,128,41,43,2],[0.76,136,39,43,2.05],[0.84,140,36,41,2.05],[0.896,129,33,38,2],[0.945,90,28,34,2],[0.985,58,24,30,2]],"torsoPx":280,"upperArm":{"span":118,"rows":[[0,35.6,17.8,17.8,2],[0.18,35.2,17.8,17.8,2],[0.4,33.4,17.5,17.4,2],[0.65,30.4,15.6,15.5,2.05],[0.84,28.1,14.2,14.2,2.1],[1,26.8,13.4,13.4,2.15]]},"forearm":{"span":132,"rows":[[0,32.3,16.15,16.15,2.15],[0.22,35.6,17.8,17.8,2.2],[0.4,33.6,16.8,16.8,2.25],[0.62,29.0,14.5,14.5,2.25],[0.82,25.4,12.7,12.7,2.2],[1,23.2,11.6,11.6,2.15]]},"thigh":{"span":230,"rows":[[0,84,48,51,2],[0.18,87,49,52,2],[0.38,82,46,48,2.05],[0.62,68,39,40,2.1],[0.82,55,32,30,2.15],[1,47,27,23,2.25]]},"shin":{"span":220,"rows":[[0,47,27,23,2.25],[0.16,54,25,32,2.2],[0.32,56,21,37,2.15],[0.52,48,17,29,2.2],[0.74,35,13,20,2.3],[1,28,13,15,2.25]]},"fit":{"arm":0.91,"leg":0.77}}}; // (clydeB: lean sculpted V-taper warrior torso + huge muscular deltoids/biceps/forearms + sturdy legs matching concept_8; Vee untouched)
// A ring measured in two views, with its own squareness. The limb frame's X faces ahead, Z sideways.
function sheetLimb(rows, u, th) {
  const w = headSection(rows,u,1), f = headSection(rows,u,2), b = headSection(rows,u,3), p = headSection(rows,u,4), c = Math.cos(th), s = Math.sin(th);
  return Math.pow(Math.pow(Math.abs(c)/(c>=0?f:b),p)+Math.pow(Math.abs(s)/w,p),-1/p);
}
function sheetBodyShape(who,b,look,S) {
  const isCB = who === 'clyde' && Variant.is('cLook', 'B');
  const D = isCB ? BODY_SHEET.clydeB : BODY_SHEET[who], he = who === 'clyde', k = b.torso / D.torsoPx, measured = D.torso.map(([v,w,f,bk,p])=>[v,w*k/2,f*k,bk*k,p]);
  const torsoRows = S.torsoRows.map((r) => {
    const v=r[0], blend = sstep(he?0.16:-0.22,he?0.38:-0.02,v)*(1-sstep(he?0.82:0.80,he?0.94:0.93,v)), w=headSection(measured,v,1), f=headSection(measured,v,2), bk=headSection(measured,v,3);
    // FB-1071: Vee's sheet hips/waist and sloped yoke, keeping the fixed arm ports bridged. Clyde keeps round 2's narrow hips.
    const a=r.slice();a[1]=lerp(r[1],w,blend);a[2]=lerp(r[2],f,blend);a[3]=lerp(r[3],bk,blend);a[4]*=1-blend;a[5]*=1-blend;return a;
  });
  // FB-1176: blend back above the pecs, not through them; skip swollen Alien-X chest depth override on Void-Ronin Clyde B
  if(he && !isCB){const front=[[.72,.149],[.82,.142],[.90,.132],[.96,.118],[1.02,.0987],[1.06,.080]],scale=b.torso/.485;
    for(const r of torsoRows){if(r[0]>=.72&&r[0]<1.06)r[2]=headSection(front,r[0],1)*scale;if(r[0]>=.72)r[4]=0;}}
  if(isCB){const front=[[.72,.160],[.82,.156],[.90,.140],[.96,.118],[1.02,.094],[1.06,.074]],scale=b.torso/.558;
    for(const r of torsoRows){if(r[0]>=.72&&r[0]<1.06)r[2]=headSection(front,r[0],1)*scale;if(r[0]>=.72)r[4]=0;}
    // (2026-12-03, round 2, concept_8's side views in head units: from the side he was a plank, 0.1 to 0.4 of a head leaner than the sheet
    // from the ribs to the shoulders. A barrel: the chest carried forward from the ribs up to the collarbones, the back out from the lats up
    // over the shoulder blades into the trapezius; the widths, the front view, as they were)
    for(const r of torsoRows){const v=r[0],up=1-sstep(1.15,1.26,v);
      r[2]+=(CLYDE_B_DEEP[0]*sstep(.44,.70,v)+CLYDE_B_DEEP[1]*sstep(.86,1.0,v))*up*scale;
      r[3]+=(CLYDE_B_DEEP[2]*sstep(.44,.72,v)+CLYDE_B_DEEP[3]*sstep(.90,1.04,v))*up*scale;}}
  torsoRows.monotone=true;torsoRows.sheetBase=S.torsoRows;torsoRows.sheetAnchor=he?[.16,.30,1.04,1.12]:[-.22,-.02,.84,.94];torsoRows.sheetPower=torsoRows.map((r)=>[r[0],lerp(look.round,headSection(measured,r[0],4),sstep(he?0.16:-0.22,he?0.38:-0.02,r[0])*(1-sstep(he?0.82:0.80,he?0.94:0.93,r[0])))]);
  // Broad shallow changes in the same envelope: Clyde's pec/scapula planes; Vee's delicate clavicle hollow, solar-plexus tuck & Alien-X spinal furrow.
  torsoRows.sheetFeatures = he
    ? [[0.003,0.65,0.21,Math.PI/2,0.95],[0.009,0.66,0.145,1.05,0.5],[0.009,0.66,0.145,2.09,0.5],[-0.005,0.69,0.2,Math.PI/2,0.10],[-0.005,0.73,0.23,Math.PI*1.5,0.9]]
    : [[-0.0045,0.87,0.08,Math.PI/2,0.24],[-0.0035,0.43,0.10,Math.PI/2,0.28],[-0.0055,0.56,0.26,Math.PI*1.5,0.17]];
  if (S.torsoRows.form) torsoRows.form = he ? S.torsoRows.form : { ...S.torsoRows.form, bust: VEE_BUST };
  if(!he)torsoRows.sheetDensity=[36,64]; // Alien X fem: silky vertical & circumferential resolution across bust hemisphere and hourglass waist
  const limbRows=(a,c,L0,L1)=>{
    const A=D[a],C=D[c],e=L0/(L0+L1),fit=D.fit[a==='upperArm'?'arm':'leg'],rows=A.rows.map(([t,w,f,bk,p])=>[t*e,w/2*L0/A.span*fit,f*L0/A.span*fit,bk*L0/A.span*fit,p]);
    // Shared joint is measured once; taper over the first forearm/shin interval instead of a mismatched seam at the elbow/knee.
    for(const [t,w,f,bk,p] of C.rows.slice(1))rows.push([e+t*(1-e),w/2*L1/C.span*fit,f*L1/C.span*fit,bk*L1/C.span*fit,p]);
    return rows;
  };
  const arms=limbRows('upperArm','forearm',b.ua,b.fa),legs=limbRows('thigh','shin',b.th,b.sh), ae=b.ua/(b.ua+b.fa),le=b.th/(b.th+b.sh);
  const armRad=S.armRad.map((old,i)=> (u,th)=>{const blend=sstep(0.08,0.22,u)*(1-sstep(0.88,0.99,u)), r=sheetLimb(arms,u,th), bulge=he?0.003*Math.exp(-(((u-ae*0.62)/0.12)**2))*Math.max(0,Math.cos(th))**2:0;return lerp(old(u,th),r+bulge,blend)*(he?1:1-.02*(1-sstep(0,.22,u))*Math.max(0,(i?1:-1)*Math.sin(th))**2);});
  const legRad=(side)=>{const old=S.legRad(side);return (u,th)=>{const blend=sstep(0.06,0.24,u)*(1-sstep(0.86,0.97,u)),r=sheetLimb(legs,u,th),knee=0.003*Math.exp(-(((u-le)/0.055)**2))*Math.max(0,Math.cos(th))**4;return lerp(old(u,th),r+knee,blend);};};
  // The ribbon still samples approved A; changing the sheet's shoulders must never change its approved fit.
  return {...S,torsoRows,armRad,legRad,approvedShape:S};
}
function suitShape(who, b, look, body = Variant.get('sheetBody')) {
  const R = b.r, he = who === 'clyde';
  const eA = b.ua / (b.ua + b.fa), eL = b.th / (b.th + b.sh); // where the elbow and the knee fall along the limb
  // [u, girth, front, back, side]: girth in metres; the bulges as fractions of it
  // his (2026-10-06, the user's Alien X: "recreate that alien X look one for one... it's the body shape and design"): a deltoid
  // that caps the shoulder wide, the biceps forward, a forearm swelling hard below the elbow to a slim wrist; thighs lean at the
  // hip (the reference's hips are hardly wider than its waist), a long shin tapering to a thin ankle
  // (2026-10-06, round 1: the deltoid fuller at its top and below its peak, so the outline runs in one arc from the trapezius with no
  // dip under it; the elbow a little wider; the forearm the reference's club: a plateau from a sixth of the way down to nearly half,
  // 15 cm across, then a late, steady taper to a 7 cm wrist; it was a bulb under the elbow, then a cone)
  const fF = (f) => eA + (1 - eA) * f;
  // (round 2: the deltoid a cap, its lower part 12% fuller than the arm below and pinched in on the outside where it ends, 69-70% of the
  // height (pin, armRad), the biceps and triceps under it and the inner arm full; it was the round end of an even tube. The forearm's
  // club 5% fuller at its peak)
  // (round 3: the upper arm holds the pinch's line down to the elbow, no lump above it (deltoid, lump, club read as three); the
  // biceps and triceps kept in profile by the front and back bulges)
  // (2026-10-06, night: the cap's side bulge 0.16/0.24/0.12 → 0.1/0.15/0.08: from the front it stood past the shoulder line, part of "too wide")
  const ARMC = [[-0.06, R.ua * 0.85, 0, 0, 0.05], [0.0, R.ua * 1.06, 0.03, 0.05, 0.1], [eA * 0.2, R.ua * 1.12, 0.04, 0.06, 0.15], [eA * 0.4, R.ua * 1.04, 0.08, 0.06, 0.08], [eA * 0.58, R.ua * 0.98, 0.18, 0.12, 0.04], [eA * 0.73, R.ua * 0.95, 0.28, 0.2, 0], [eA * 0.86, R.ua * 0.9, 0.06, 0.06, 0],
    [eA, R.fa * 1.08, 0, 0.04, 0.04], [fF(0.12), R.fa * 1.04, 0.04, 0.04, 0.24], [fF(0.28), R.fa * 1.21, 0.06, 0.04, 0.3], [fF(0.42), R.fa * 1.19, 0.04, 0.02, 0.3], [fF(0.55), R.fa * 0.99, 0.02, 0, 0.26], [fF(0.7), R.fa * 0.82, 0, 0, 0.22], [fF(0.84), R.fa * 0.68, 0, 0, 0.2], [0.97, R.fa * 0.6, 0, 0, 0.18], [1.02, R.fa * 0.56, 0, 0, 0.16]];
  // (2026-10-06, round 1: the calf a little higher and the shin under it slimming faster, to the reference's widths: 6.7% of the height
  // at the calf, 5% a third of the way down, 2.7% at three fifths; it stayed a fifth fuller all down the lower leg)
  const fL = (f) => eL + (1 - eL) * f;
  // (round 2: the knee a touch slimmer and the calf fuller at its peak, calf to knee 1.3 as the reference's, 1.17 before)
  // (and the thigh's back full at its top, the lower buttock, so the glutes round into it at a fold, not a shelf over a thin thigh)
  // (round 3: the hamstrings full at their top, so the glute falls into the thigh no faster than its own slope; the shin's narrowest
  // up at 9-10% of the height, flaring into the instep below it)
  // (2026-10-06, from the side, after Vee's: the thigh ~1.43 the calf's depth, a man's, where it was 1.18: the quadriceps fuller in front
  // down to the teardrop above the knee, the hamstrings behind; the calf a little leaner)
  const LEGC = [[-0.05, R.th * 1.0, 0.04, 0.3, -0.2], [0.04, R.th * 1.12, 0.1, 0.62, -0.28], [0.1, R.th * 1.08, 0.16, 0.46, -0.2], [eL * 0.34, R.th * 1.04, 0.22, 0.16, -0.08], [eL * 0.6, R.th * 0.92, 0.2, 0.1, -0.02], [eL * 0.8, R.th * 0.8, 0.14, 0.02, 0.02], [eL, R.sh * 0.82, 0.08, 0, 0],
    [fL(0.12), R.sh * 1.04, 0.02, 0.22, 0.08], [fL(0.28), R.sh * 0.86, 0, 0.14, 0], [fL(0.42), R.sh * 0.66, 0, 0.06, 0], [fL(0.6), R.sh * 0.5, 0, 0.03, 0], [fL(0.72), R.sh * 0.46, 0, 0.02, 0], [fL(0.86), R.sh * 0.48, 0, 0, 0], [0.97, R.sh * 0.52, 0, 0, 0]]; // (the ankle a man's, 2.8 cm, over the sock foot: the reference's 2.3 was spindly over it, 2026-10-06)
  const ARM = he ? ARMC : [[-0.04, R.ua * 0.74, 0, 0, 0], [0.03, R.ua * 0.92, 0.02, 0.03, 0.02], [eA * 0.26, R.ua * 1.0, 0.04, 0.05, he ? 0.04 : 0.06], [eA * 0.58, R.ua * 0.98, he ? 0.16 : 0.1, 0.08, 0], [eA * 0.86, R.ua * 0.86, 0.04, 0.02, 0],
    [eA, R.fa * 0.86, 0, 0.04, 0], [eA + (1 - eA) * 0.24, R.fa * 1.06, 0.04, 0.02, he ? 0.1 : 0.06], [eA + (1 - eA) * 0.6, R.fa * 0.82, 0, 0, 0.02], [0.96, R.fa * 0.6, 0, 0, 0]];
  const hk = 1; // (her thighs were fuller: "a bit much", 2026-10-06; the references are slender)
  // (hers, 2026-10-06, image 20: the thigh's top no wider than the hip's line (the joints are 10 cm out, so its radius is the hips'
  // width), tapering all the way to a knee 4.3 cm in radius, a calf, an ankle of 2.2; they were a fifth fuller, the knee 5 cm)
  // (and from the side, the same day, the user: "Her thighs are also very thin, her thigh to calves ratio don't match at all, from the
  // side": a thigh is deeper than it is wide, the quadriceps in front, the hamstrings behind; mid-thigh 17.5 cm deep where it was 15.4,
  // the calf a little leaner, so the thigh is ~1.45 the calf's depth as a person's, not 1.2. From the front it stays as it was, +5%)
  const tb = !he && VEE_FORM.thigh ? VEE_FORM.thigh : [0.14, 0.2]; // (her thigh's top behind, under the glutes: VEE_FORM.thigh)
  // (her thighs' tops narrower from the front, the hips' line, 2026-10-06, night: "tone her hip down")
  const LEG = he ? LEGC : [[-0.05, R.th * 1.02 * hk, 0.04, tb[0], -0.12], [0.04, R.th * 1.05 * hk, 0.1, tb[1], -0.11], [eL * 0.34, R.th * 0.95 * hk, 0.16, 0.14, -0.03], [eL * 0.76, R.th * 0.7, 0.12, 0.06, 0], [eL, R.sh * 0.76, 0.08, 0, 0],
    [eL + (1 - eL) * 0.26, R.sh * 0.96, 0, 0.16, 0.02], [eL + (1 - eL) * 0.62, R.sh * 0.6, 0, 0.04, 0], [0.97, R.sh * 0.38, 0, 0, 0]];
  // the torso, the suit's: the shoulders slope down into the arms (the shirt's square shoulder line stood up past them like pads),
  // the hips widen to take the tops of the thighs in (her more: the hip line)
  // the torso, the suit's: its top rebuilt from the shoulder joints (2026-10-06: the arms' tops stood up as pads because the torso was
  // narrower than the joints at their height; found by hiding the arms, then the torso, on the model sheet): full width across the
  // collarbones at the joints, then the trapezius sloping up to the neck; below, the chest held inside the joints so the arms hang
  // outside it (the references' lats flare under the armpit); the hips a little wider to take the thighs in (her more)
  const base = look.torso, nk = base[base.length - 1], sw = b.sw, own = he && look.own;
  // (his suit body's own rows, S, are the suit's as they stand up to the collarbones: CLYDE_BODIES.S)
  // (hers, 2026-10-06, measured off image 20 (dev/refs/alienx/20.spec.json; the user: "still looks no where near as sleek as the original
  // design reference"): her own half-widths from the crotch to the chest, one arc from the hips into a waist of ~10% of her height,
  // the hips' widest just above the crotch at ~18 cm a side; the depths, the bust and the glutes as her torso's. Her hips were a box
  // from 50% to 58% of her height, shorts, and the waist and hips a quarter wider than the reference's)
  // (with the forms, the base's own bulge behind, at the glutes, eased off: the glutes' domes make it, VEE_FORM)
  // (the hips' curve below the waist half as much, and the seat 1.8 cm less deep behind, 2026-10-06, night: "tone her hip down by like at least 35%")
  const veeRows = () => VEE_SUIT_W.map(([v, w0]) => { const r = [], L = VEE_FORM.lumbar, w = v < 0.3 ? 0.083 + (w0 - 0.083) * 0.5 : w0; profileAt(base, v, r); r[2] -= 0.034 * Math.exp(-(((v + 0.07) / 0.14) ** 2)) + L[0] * Math.exp(-(((v - L[1]) / L[2]) ** 2)); return [v, w, r[1], r[2], r[3], r[4]]; });
  const below = own ? base.filter((r) => r[0] < 0.88) : !he ? veeRows() : base.filter((r) => r[0] < 0.8).map(([v, w, f, bk, bu, gl]) => {
    const wc = Math.min(w, lerp(w, sw * (he ? 0.96 : 0.9), sstep(0.55, 0.8, v))) * (1 + (he ? 0.07 : 0.06) * sstep(0.32, 0.02, v) * sstep(-0.3, -0.12, v));
    if (!he) return [v, wc, f, bk, bu, gl];
    // his: the lats flaring under the arms (the reference's V); the crotch drawn in (its bottom showed between the thighs as a box's);
    // from the side, the chest a plate over a flat belly, the glutes round (he read as a tube in profile)
    const cr = sstep(-0.08, -0.24, v);
    return [v, wc * (1 + 0.09 * Math.exp(-(((v - 0.54) / 0.12) ** 2))) * lerp(1, 0.48, sstep(-0.1, -0.24, v)), f * lerp(1, 0.7, cr) * (1 - 0.1 * Math.exp(-(((v - 0.22) / 0.15) ** 2))), bk * lerp(1, 0.86, cr), bu * 2.2, gl * 2 + 0.016 * Math.exp(-(((v + 0.08) / 0.08) ** 2))];
  });
  const at = (v) => { const r = []; profileAt(base, v, r); return r; }, top = (v, w) => { const r = at(v); return [v, w, r[1], r[2], 0, 0]; };
  // (hers, 2026-10-06, the focused pass after the user's "start with Vee too": the shoulders slope from the joints up into a longer,
  // slimmer neck, as the reference's do; full width held to 0.92 then dropping to the neck, they read as a shelf with pads at its ends)
  // (her rows at and above the neck joint, 2026-10-19, FB-994: the front drawn back to just behind the chin, the back ramping out into the nape under
  // the skull, as the face sheet's profile (the joint's row 1.07 of the torso's, not 0.9: at 0.9 the nape stood proud of it as a ledge); before, her neck stood 0.17 of a head forward of the sheet's and 0.13 shallower, its back a step inside the skull's: dev/tools/neck-compare.py)
  let torsoRows = he ? [...below, top(0.86, sw * 0.96), top(0.92, sw * 0.92), top(0.96, lerp(sw * 0.62, nk[1], 0.35)), [1.0, nk[1], nk[2], nk[3], 0, 0]]
    // (2026-11-30, the procedural rebuild: the yoke carried out over the arms' tops (0.9/0.82/0.66 → 0.92/0.92/0.8 of the joints' width), so
    // the trapezius runs in one soft slope from the neck onto the deltoid; narrower, the arm's round cap stood above a flat shelf, a doll's
    // ball socket, in every close-up)
        // (the femininity pass, 2026-11-30: on the narrower joints (sw 0.122) the yoke slopes from the neck in one soft convex line, ~25°, onto
    // rounded shoulders, no flat table at the top: held at 0.88 only to 0.865, then falling away through 0.91 / 0.95)
    // (Alien X fem sculpt pass 3, 2026-12-01: snug armpit bridge at v=0.835..0.870, then a long graceful concave trapezius sweep into the slender swan neck)
    : [...below, top(0.835, sw * 0.90), top(0.870, sw * 0.85), top(0.905, sw * 0.72), top(0.942, sw * 0.52), top(0.972, lerp(sw * 0.36, nk[1] * 0.86, 0.5)), [1.0, nk[1] * 0.85, nk[2] * 0.9, nk[3] * 1.07, 0, 0],
      ...(() => { const rn = R.neck * vNeck(); return [[1.04, rn * 1.14, rn * 0.75, rn * 1.4, 0, 0], [1.1, rn * 0.98, rn * 0.55, rn * 1.6, 0, 0]]; })()], vTop, vSkin = 0, neckIn = false;
  // (hers above the neck joint, 2026-10-06, night: the skin carries her torso on to 1.1 of its length, and past its last row it held that
  // row's width, 8.4 cm round a 6.5 cm neck: a turtleneck's block under the neck in clay. Now it narrows into the neck's own girth)
  if (!he) vTop = 1.1; // (read to 1.1: torsoXZ holds a ring past vTop at vTop's)
  if (!he) torsoRows.form = { ...VEE_FORM, glutes: { ...VEE_FORM.glutes, ...VEE_DRESSED.glutes } }; // (her bust and glutes as shapes: VEE_FORM, torsoXZ; pressed by her trousers, which she always wears)
  // his: the trapezius, a long slope from the shoulder joints up the neck (the reference's neck rises out of it, as thick as the
  // head); above the neck joint the rows run on up the spine's line, the back deeper than the front, the top tucked inside the neck
  // (2026-10-06, round 1 of the Alien X sculpt: the yoke 5 cm lower, the torso 5 cm shorter and the neck as much longer. The rows above the
  // shoulders are placed in metres above the neck joint (dz), so the yoke keeps its shape whatever the torso's length: the trapezius
  // one straight slope of ~26° from where it leaves the neck to the deltoids' tops, as the reference's, which leaves the neck at 87% of
  // the height and reaches the deltoids at 82-83%; it rose from 90% at 32° and swallowed the neck)
  // (the slope a touch concave, steeper where it leaves the neck, as the reference's: 32° there, 20-23° on toward the shoulder; from the
  // neck to just past the shoulder joints, so it fits any of his bodies: for S, 0.089 m from the middle where it leaves the neck to 0.252
  // at the joints' height. k: the depths in the body's own, S's 0.13)
  if (he) { const nr = R.neck, vz = (dz) => 1 + dz / b.torso, k = R.torsoD / 0.13, tt = (dz) => [[0, 1], [0.02, 0.706], [0.038, 0.448], [0.056, 0.2025], [0.074, 0]].find((q) => q[0] === dz)[1];
    const trap = (dz) => [vz(dz), lerp(nr * 1.11, sw * 1.05, tt(dz)), lerp(nr * 0.875, 0.095 * k, tt(dz)), lerp(nr * 1.075, 0.104 * k, tt(dz)), 0, 0]; vTop = vz(0.11);
    // (S's pecs' top rounds up into its collarbones; dropping 3 cm in 2, it caught the rim as a hard line across the chest)
    const sh = own ? [[vz(-0.05), sw, 0.113, 0.1061, 0.03, 0]] : [[-0.26, 0.02, 0.035, 0.05, 0, 0], top(0.86, sw * 0.98), top(vz(-0.05), sw)];
    torsoRows = [...(own ? below : [sh.shift(), ...below]), ...sh, [vz(-0.025), sw * 1.04, 0.104 * k, 0.108 * k, own ? 0.018 : 0, 0], [...trap(0).slice(0, 4), own ? 0.006 : 0, 0], trap(0.02), trap(0.038), trap(0.056), trap(0.074), [vz(0.092), nr * 0.98, nr * 0.68, nr * 0.98, 0, 0], [vTop, nr * 0.84, nr * 0.52, nr * 0.9, 0, 0]];
    // (S's yoke and neck are its own rows, up into the head: the tubes' torso carries the neck, the one skin's stops at the old top)
    // (the sheet's head, Try options → His head → The sheet: his neck slimmed to 0.8 above the trapezius, eased in from 3 to 8 cm above the
    // neck joint: at 14 cm it was wider than the sheet's narrower jaw; the sheet's neck is 0.79 of his head. Above 9 cm the rows, inside his
    // head, drawn in by up to half: their top stood out round the narrower jaw as a flange. The trapezius as approved)
    // (0.75 and 0.8 above 9 cm, 2026-10-19, FB-994: at 0.55 and 0.6 the column between the jaw and the trapezius was a stalk under a shelf; the
    // sheet's neck is thick, its back under the skull)
    const yoke = !look.yoke ? null : look.yoke.map((r) => { const k = lerp(1, HEAD_SHEET.clyde.girth, sstep(0.03, 0.08, r[0])) * lerp(1, 0.75, sstep(0.09, 0.2, r[0])), kd = lerp(1, 0.9, sstep(0.03, 0.08, r[0])) * lerp(1, 0.8, sstep(0.09, 0.2, r[0])); return [r[0], r[1] * k, r[2] * kd, r[3] * kd, ...r.slice(4)]; });
    if (own && yoke) { torsoRows = [...below, ...yoke.map((r) => [vz(r[0]), ...r.slice(1)])]; vSkin = vTop; vTop = torsoRows[torsoRows.length - 1][0]; neckIn = true; } }
  const row = [0, 0, 0, 0]; let rowR = null, rowU = NaN;
  // (the row at u kept from the last call: the same for every θ round a ring)
  const girth = (rows, u, th, flat = 1) => { if (rows !== rowR || u !== rowU) { profileAt(rows, u, row); rowR = rows; rowU = u; } const co = Math.cos(th), si = Math.sin(th), g = row[0] * (1 + row[1] * Math.max(0, co) ** 2 + row[2] * Math.max(0, -co) ** 2 + row[3] * si * si); return g * (1 - (1 - flat) * si * si); };
  // his limbs' tops round off inside the body: the thigh's stood out past the hip as a shelf, the deltoid's above the trapezius as a knob
  // (the arm's in metres along it, Lc: its top 5 cm above the joint, squarer than a circle, so the cap reaches out under the trapezius'
  // line as the reference's does, 0.29 m from the middle at 82% of the height)
  const Lc = b.ua + b.fa, domeA = (u) => { const d = (0.02 - u * Lc) / 0.07; return d > 0 ? Math.cbrt(Math.max(0.05, 1 - d * d * d)) : 1; }, domeL = he && look.own ? (u) => u < 0.06 ? Math.sqrt(Math.max(0.1, 1 - ((0.06 - u) / 0.112) ** 2)) : 1 : (u) => u < 0.03 ? Math.sqrt(Math.max(0.1, 1 - ((0.03 - u) / 0.09) ** 2)) : 1;
  // (his deltoid's top rises over the joint, as a shoulder's does, and rounds off under the trapezius)
  // (inS: which side of the ring is the body's, −1 the right arm, +1 the left, as the legs'; his deltoid's pinch is on the outside only)
  // (what depends on u alone kept from the last call, as girth's row: the same for every θ round a ring)
  // (hers, 2026-10-06: the cap rounds off over 6 cm, not 4, so it sinks under the sloped shoulder; it stood above it as a pad)
  // (2026-11-30: the rounding starts a little lower down the arm (u 0.1, was 0.08) and narrows the cap's top more (0.64 of the girth at the
  // joint, was 0.75), so it sinks under the wider yoke: no knob over the shoulder line)
  // (the femininity pass, 2026-11-30: on her slimmer arm the cap rounds over a longer run (to u 0.13 over 0.17), so the shoulder is one soft
  // curve off the sloped yoke, not a corner)
  const domeV = (u) => u < 0.125 ? Math.sqrt(Math.max(0.12, 1 - ((0.125 - u) / 0.155) ** 2)) : 1;
  const pin = (u) => 0.2 * Math.exp(-(((u - eA * 0.65) / 0.13) ** 2)), armRadS = (inS) => { let lu = NaN, ld = 1, lp = 0; return (u, th) => { if (u !== lu) { lu = u; ld = he ? domeA(u) : domeV(u); lp = he ? pin(u) : 0; } return girth(ARM, u, th, u > eA ? (he ? 0.92 : 0.86) : 0.94) * ld * (lp ? 1 - lp * Math.max(0, -inS * Math.sin(th)) ** 2 : 1); }; }, armRad = [armRadS(-1), armRadS(1)];
  // (his thighs: the inner side full at the top, the adductors, so they meet at the crotch while the outer line stays lean; the
  // ring's +Z is the hero's right, so the inner side is −Z on the right leg, +Z on the left)
  // (and the outer side of the top lean: the hip line is the thighs' outer edge, 6.5 cm outside joints at ±0.1 m, and it stood 3.5 cm
  // per side past the reference's; 2026-10-06, round 1)
  // (round 2, S: the inner side fuller a little lower, so the thighs part under the crotch in a V, and the outer side leaner and over a
  // wider arc (lp: the hip's outline was the back-outer diagonal, which the lean hardly touched); it parted all at once at 48%, a
  // swimsuit's bottom)
  const add = (u) => (he && look.own ? 0.5 : 0.32) * (1 - sstep(he && look.own ? 0.07 : 0.04, eL * 0.6, u)), lean = (u) => (he && look.own ? 0.66 : 0.5) * (1 - sstep(0.02, eL * (he && look.own ? 0.85 : 0.75), u)) + (he && look.own ? 0.24 * (1 - sstep(-0.03, 0.06, u)) : 0);
  const lp = he && look.own ? 0.75 : 2, legRad = (inS) => { let lu = NaN, ld = 1, la = 0, ll = 0; return (u, th) => { if (u !== lu) { lu = u; ld = domeL(u); la = add(u); ll = lean(u); } return girth(LEG, u, th, u < eL ? 0.95 : 0.9) * (he ? ld * (1 + la * Math.max(0, inS * Math.sin(th)) ** 2) * (1 - ll * Math.max(0, -inS * Math.sin(th)) ** lp) : 1); }; };
  const u0A = he ? -0.05 / Lc : -0.03, u1A = he ? 1.0 : 0.97, v0T = he ? -0.26 : -0.24;
  // (the tubes' arm rings, his: 1 cm apart over the deltoid's cap, where they were 3 cm and the cap two facets; 1.5 cm round the
  // elbow; 2.5-3 cm between)
  const spaced = (u0, segs, L) => { const o = [u0]; let a = u0; for (const [e, st] of segs) { const n = Math.max(1, Math.round((e - a) * L / st)); for (let i = 1; i <= n; i++) o.push(lerp(a, e, i / n)); a = e; } return o; };
  const armU = he ? spaced(u0A, [[0.035 / Lc, 0.01], [eA - 0.04 / Lc, 0.03], [eA + 0.05 / Lc, 0.015], [u1A, 0.025]], Lc) : null;
  // his neck (f 0 at its foot inside the torso, 1 at its top inside the head; θ 0 the front): narrower than the head and shallower
  // front to back, its top set back behind the jaw so the chin stands out over the throat (2026-10-06: as deep as the head and up to
  // the nose, it swallowed the jaw, a dome on a pillar; the reference's neck is ~85% of its head's width, the chin in front of it)
  const neckXZ = neckIn ? (() => { const L = b.neck + b.headR - 0.064, o2 = [0, 0]; return (f, th, o) => { const dz = Math.max(0.074, -0.04 + f * (L + 0.04)); torsoXZ(torsoRows, vTop, look.round, 1 + dz / b.torso, th + Math.PI / 2, 0, 0, 1, 1, o2); o[0] = o2[1]; o[1] = -o2[0]; return o; }; })()
    : he ? (f, th, o) => { const r = R.neck * (f < 1 / 3 ? lerp(1.18, 1, f * 3) : 1), c = Math.cos(th); o[0] = c * r * (c > 0 ? 0.7 : 0.85) - 0.02 * sstep(0.25, 1, f); o[1] = Math.sin(th) * r * (1 - 0.06 * sstep(0.5, 1, f)); return o; }
    // (hers, 2026-10-06, the user: "Her face looks perfect from front but looks very wrong from the side, her chin is all sinked into her
    // throat": the throat drawn back toward the top, so the chin stands in front of it; the nape round)
    // (and its front sloping, forward at the base and tucked under the jaw at the top, so throat and jaw meet at a person's open angle,
    // not a box's square corner)
    // (and the nape, 2026-10-19, FB-994, the user at high zoom: "the head doesn't quite connect to the body quite right, maybe the neck doesn't
    // match": her neck's back was a step inside the skull's, 0.18 of a head short of the face sheet's profile, so the skull hung over it as a
    // bowl's rim and the neck read as a stalk from the side; now its back fills out under the skull from the base up (N.nape; the neck the eye sees is the
    // chain's lower third, the rest inside the head), the throat a touch further back: measured against the sheet by dev/tools/neck-compare.py)
    : (f, th, o) => { const N = VEE_HEAD, r = R.neck * vNeck() * (f < N.flare[1] ? lerp(N.flare[0], 1, f / N.flare[1]) : 1) * (1 + N.top * sstep(0.6, 1, f)), c = Math.cos(th); o[0] = c * r * (c > 0 ? N.throat : lerp(1.15, N.nape, sstep(0, 0.45, f))) + (c > 0 ? c * 0.014 * (1 - sstep(0, 0.6, f)) : 0) - 0.018 * sstep(0.3, 1, f); o[1] = Math.sin(th) * r; return o; };
  // (the tubes' torso rings, his: ~2.5 cm apart up to the chest, ~1.3 cm through the yoke, where the trapezius turns into the neck and
  // the deltoids; evenly spaced every 2.6 cm, the slope's top corner was cut round and wide)
  // (S's, round 2: 1.5 cm apart over the chest, where the pecs' border runs across the rings, 2.5 cm stepped it; 1.3 cm through the
  // yoke; 2 cm up the neck)
  const torsoV = neckIn ? spaced(v0T, [[0.5, 0.025], [1 - 0.09 / b.torso, 0.015], [1 + 0.08 / b.torso, 0.013], [vTop, 0.02]], b.torso)
    : he ? (() => { const vm = 1 - 0.09 / b.torso, a = Math.round((vm - v0T) * b.torso / 0.025), c = Math.round((vTop - vm) * b.torso / 0.013), o = []; for (let i = 0; i < a; i++) o.push(lerp(v0T, vm, i / a)); for (let i = 0; i <= c; i++) o.push(lerp(vm, vTop, i / c)); return o; })() : null;
  const legU1 = who === 'vee' ? 0.91 : 0.97; // (hers stops above her stilettos' heel seat, 2026-12-01: veeBoot's shaft takes the ankle; lower, it hung in the open arch)
  const shape = { torsoRows, vTop, vSkin, neckIn, armRad, legRad, u0A, u1A, v0T, neckXZ, torsoV, armU, legU1 };
  return body === 'B' ? sheetBodyShape(who, b, look, shape) : shape;
}
// a head, the same way: the page keeps a copy of each it makes, and the partner's game takes a copy of the page's (its own object: a
// figure disposes its head when it remakes it, and the page's renderer must never see the partner's disposal)
const HEAD_CACHE = new Map();
function keptHead(R0, sheet, chin, S) {
  const key = JSON.stringify([R0, sheet, chin, S]); let g = HEAD_CACHE.get(key);
  if (!g) try { const H = window.parent !== window && /[?&]bot=1/.test(location.search) && window.parent.eval('HEAD_CACHE'); g = H && H.get(key); } catch (e) { g = null; }
  if (g) return g.clone();
  g = sheetHead(R0, sheet, chin, S); HEAD_CACHE.set(key, g.clone()); while (HEAD_CACHE.size > 6) HEAD_CACHE.delete(HEAD_CACHE.keys().next().value); return g;
}
// the solo partner's hidden game (?bot=1, js/bot.js) takes a skin the player's page has made already: a skin is only read once made (Skin
// copies its positions), and the partner's boot is one task the player's frames wait on (its two heroes' skins were most of it, 2026-11-22)
const hostSkin = (key) => { try { const H = window.parent !== window && /[?&]bot=1/.test(location.search) && window.parent.eval('SKIN_CACHE'), b = H && H.get(key); if (b) SKIN_CACHE.set(key, b); return b || null; } catch (e) { return null; } };
// a body's skin: made once and kept (the last eight bodies: a live edit to a row or a build number makes a new one each time); a
// suitShape may be handed in when the caller has it
// The cast uses the original template when no shape is supplied; a hero's visual choice must not redesign every townsperson.
// a body's girths scaled (look B's proportions, CLYDE_B_BULK): the torso's width, front and back by K.chest from the ribs up (the waist and
// the hips as they were), the arms by K.arms down to the forearm, easing back toward the wrist (the hands are their own size). A copy:
// the shape it was made from is untouched
function knotsAt(K, v) { // (a smooth curve through [x, y] knots, held past its ends: straight between them, a body's back bent at each knot and lit in bands)
  const n = K.length; if (v <= K[0][0]) return K[0][1]; if (v >= K[n - 1][0]) return K[n - 1][1];
  let i = 1; while (K[i][0] < v) i++; const [x0, y0] = K[i - 1], [x1, y1] = K[i], h = x1 - x0, t = (v - x0) / h;
  const sl = (a, b) => (K[b][1] - K[a][1]) / (K[b][0] - K[a][0]), m0 = (i - 2 >= 0 ? sl(i - 2, i) : sl(i - 1, i)) * h, m1 = (i + 1 < n ? sl(i - 1, i + 1) : sl(i - 1, i)) * h;
  return (2 * t * t * t - 3 * t * t + 1) * y0 + (t * t * t - 2 * t * t + t) * m0 + (-2 * t * t * t + 3 * t * t) * y1 + (t * t * t - t * t) * m1; }
function bulkShape(S, K, b = null, look = null) {
  const rows = (R) => { const out = R.map((r) => { const v = r[0], k = 1 + (K.chest - 1) * sstep(0.38, 0.68, v) * (1 - sstep(0.84, 0.98, v)), n = lerp(1, K.neck || 1, sstep(0.98, 1.06, v)); /* (back to its own at the base of the neck: carried up, the traps rose in a mound to his jaw and the neck was gone; the neck itself, the torso's top rows, slimmer by K.neck) */ const nk = sstep(0.96, 1.04, v), df = lerp(1, K.neckFront || 1, nk), db = K.back ? knotsAt(K.back, v) : lerp(1, K.neckBack || 1, sstep(0.88, 1.0, v)); /* (the neck's front and back on their own: the Meshy head's neck sits further forward than the suit's, its throat ahead, its nape in) */ const a = r.slice(); a[1] *= k * n; a[2] *= k * n * df; a[3] *= k * n * db; return a; }); for (const key of Object.keys(R)) if (isNaN(+key)) out[key] = R[key]; return out; };
  const torsoRows = rows(S.torsoRows); if (S.torsoRows.sheetBase) torsoRows.sheetBase = rows(S.torsoRows.sheetBase);
  const armRad = S.armRad.map((f) => (u, th) => f(u, th) * lerp(K.arms, 1.06, sstep(0.7, 0.98, u)));
  // (the neck's own rings read the torso's rows through neckXZ, which suitShape made round the rows it had: made again round these, or no
  // change to the neck's rows ever reached the neck)
  const neckXZ = S.neckXZ && b ? (() => { const L = b.neck + b.headR - 0.064, o2 = [0, 0], vTop = S.vTop; return (f, th, o) => { const dz = Math.max(0.074, -0.04 + f * (L + 0.04)); torsoXZ(torsoRows, vTop, look.round, 1 + dz / b.torso, th + Math.PI / 2, 0, 0, 1, 1, o2); o[0] = o2[1]; o[1] = -o2[0]; return o; }; })() : S.neckXZ;
  return { ...S, torsoRows, armRad, neckXZ, neckTaper: K.neckTop || 0, vSkin: K.vSkin || S.vSkin }; // (neckTaper: the neck narrowing over its top, inside the head; vSkin: where the torso's tube ends and the neck's takes over)
}
// (2026-12-09, the figure's CPU pass: as steps too, so prebuildSuits can make a skin a few ms at a time; suitBind runs them straight through)
function suitBind(who, b, look, S = suitShape(who, b, look, 'A')) { const g = suitBindSteps(who, b, look, S); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
function* suitBindSteps(who, b, look, S) {
  const he = who === 'clyde', key = who + JSON.stringify([b, S.torsoRows, S.torsoRows.form || 0, S.torsoRows.sheetPower || 0, S.torsoRows.sheetFeatures || 0, S.torsoRows.sheetAnchor || 0, S.torsoRows.sheetDensity || 0, S.torsoRows.sheetBase ? BODY_SHEET[who] : 0, SKIN[who], S.legU1, he ? 0 : vNeck(), S.neckTaper || 0]); let bind = SKIN_CACHE.get(key) || hostSkin(key); // (the forms too: the rows' array alone hid them from the key)
  if (bind) { SKIN_CACHE.delete(key); SKIN_CACHE.set(key, bind); return bind; }
  const sp = { b, seat: he ? -0.034 : VEE_HEAD.seat, neck: b.r.neck * (he ? 1 : vNeck()), neckXZ: S.neckXZ, neckTaper: S.neckTaper || 0, torso: { rows: S.torsoRows, vTop: S.vTop || 1, round: look.round, off: 0.002, sm: 0.3, v0: S.v0T, v1: he ? S.vSkin || S.vTop : 1.1 }, arm: { u0: S.u0A, u1: S.u1A, n: 22, r: S.armRad }, leg: { u0: -0.05, u1: S.legU1, n: 24, r: [S.legRad(-1), S.legRad(1)] } };
  if (DressAhead.on) { const stand = [...SKIN_CACHE.entries()].reverse().find(([k]) => k.startsWith(who)); if (stand) { DressAhead.push((function* () { const b2 = yield* buildSkinSteps(who, sp); SKIN_CACHE.set(key, b2); while (SKIN_CACHE.size > 8) SKIN_CACHE.delete(SKIN_CACHE.keys().next().value); })()); return stand[1]; } } // (made ahead: the hero's last skin as a stand-in, this one as steps)
  bind = yield* buildSkinSteps(who, sp); bind = SKIN_CACHE.get(key) || bind; // (made meanwhile by a figure that could not wait: that one)
  SKIN_CACHE.set(key, bind); while (SKIN_CACHE.size > 8) SKIN_CACHE.delete(SKIN_CACHE.keys().next().value);
  return bind;
}
// (2026-10-06, after the critic: a skin took 31-39 ms to make on the M4, the first time a suited hero appeared: a swap, a co-op partner
// joining mid-fight, an option. Both heroes' skins are made ahead, one between frames each, at boot and whenever an option that
// shapes them changes, so a figure finds its skin made)
// (2026-12-09, the figure's CPU pass: each skin in steps, not one 230-460 ms task, which on a quick load fell a second into play: 50 ms
// a task while the place loads, 4 ms a task in play (a step is at most ~20 ms on the RTX 4090's machine under load); the same skins, made by
// the same steps)
function prebuildSuits() {
  const inPlay = () => typeof Game !== 'undefined' && Game.state === 'play' && !(typeof Loading !== 'undefined' && Loading.busy);
  const todo = ['vee', 'clyde'], next = () => { const w = todo.shift(); if (!w) return; const g = suitBindSteps(w, BUILD[w], DRESS[w], suitShape(w, BUILD[w], DRESS[w]));
    const step = () => { const end = performance.now() + (inPlay() ? 4 : 50); while (performance.now() < end) if (g.next().done) { if (todo.length) setTimeout(next, 0); return; } setTimeout(step, 0); }; step(); };
  setTimeout(next, 0);
}
setTimeout(prebuildSuits, 1000);

// calm (Vee's animation pass, 2026-10-15): the kernel's own steps (hz, iters, tether, flap, tcv: the step-length correction) and the drawn
// cloth's smoothing (tau, s): measured with dev/scenarios/cloth-jitter.js, the cloth's jolts against the leg's
// (measured 2026-10-15, cloth-jitter.js, her hem's jolts against her leg's: today 1.9× at a walk, 1.7× in a jump from standing, 1.7× at a
// run; with the drawn offset smoothed over 50 ms and the step correction, 1.2×, 1.0×, 1.0×, the flow 7.6 → 6.8 cm at a walk. Steeper
// steps, more constraint passes and a soft tether measured worse; stepping by the simulation's clock, mixed: left out)
const CLOTH_CALM = { hz: 120, iters: 2, tether: 1, flap: 1, tcv: true, tau: 0.05 };
// FB-997 to FB-999, 2026-10-21: the accent answers Beat, never how long a fight lasts. The expressions keep speaking between beats.
const EyeAccent = {
  state(e) {
    let a = e.eyeAccent;
    if (!a || a.fig !== e.fig || a.hero !== e.hero || Time.real < a.clock || (e.time || 0) < a.time) a = e.eyeAccent = { fig: e.fig, hero: e.hero, at: -9, rage: false };
    a.clock = Time.real; a.time = e.time || 0; return a;
  },
  pulse(e, force = false, send = true) {
    if (!e || e.state === 'dead') return;
    const a = this.state(e), age = Time.real - a.at;
    if (!force && age < 0.95) return; // a Counter always starts a fresh accent, even during the previous beat's cooldown (HQ, 2026-10-21)
    a.at = Time.real;
    // Existing effect replay maps the sender's Player/Partner to the receiver's Partner/Player. Reliable, once per beat; no gameplay hooks.
    if (send && Net.connected && !Net.replaying && !Net.silent && (e === Player || e === Partner)) Net.send('ev', { t: 'fx', q: [['f', 'eyeAccent', [Net.enc(e), force]]] });
  },
  step(e) {
    this.install(); const a = this.state(e), rage = (e.eyeSay || window.__eyeForce) === 'rage';
    if (rage && !a.rage) this.pulse(e, true); a.rage = rage;
    if (e.state === 'dead') a.at = -9; return a;
  },
  install() {
    if (this.installed) return; this.installed = true;
    FX.eyeAccent = (e, force) => { if (e === Player || e === Partner) EyeAccent.pulse(e, !!force, false); };
    if (Net.repOK) Net.repOK.f.add('eyeAccent'); // installed after Net.init in ordinary play, before its capture pass during some previews
    // Damage can be scaled or absorbed. Read the weight at the accepted hit,
    // before the figure sees only the resulting health and animation state.
    const takeHit = Player.takeHit;
    Player.takeHit = function (hit) {
      if (this.fig?.headKey !== 'vee' || (PG.active && PG.invulnerable)) return takeHit.call(this, hit);
      const gather = this.state === 'gather', hp = this.hp, over = this.over;
      const result = takeHit.call(this, hit);
      if (this.state === 'hurt' || this.hp < hp || this.over < over) {
        const eye = EyeAccent.state(this);
        eye.impact = gather || hit.weight === 'heavy' || eye.impact === 'shock' ? 'shock' : 'hurt';
      }
      return result;
    };
    Beat.listen((kind, P) => {
      if (kind !== 'charge' && kind !== 'counter' && kind !== 'catch' && kind !== 'kill') return;
      EyeAccent.pulse(P, kind === 'counter'); // Beat names the killer on their own machine (lastHitBy, 7b501f4)
    });
  },
};

const VEE_MANPU = {
  // Lifetime, minimum half-size, temple height and inward extent of the ink.
  cues: {
    shock: [0.32, 0.047, 0.077, 0.62], alert: [0.36, 0.042, 0.078, 0.25], rage: [0.36, 0.043, 0.078, 0.76],
    smirk: [0.62, 0.041, 0.060, 0.72], hurt: [0.27, 0.039, 0.046, 0.57], sweat: [0.74, 0.044, 0.082, 0.48]
  },
  cooldown: { alert: 3.2, hurt: 3.4, smirk: 4.5, rage: 1.6, shock: 1.6 },
  cutscene: { life: 1.24, rise: 0.036, angularSize: 0.031, maxSize: 0.132, reach: 0.103, lift: 0, depth: 0.021 },
  stroll: { life: 1.52, rise: 0.083, angularSize: 0.040, maxSize: 0.195, reach: 0.118, lift: 0.078, depth: 0.043 },
  combat: { life: 1, rise: 0.022, angularSize: 0.057, maxSize: 0.280, reach: 0.123, lift: 0.035, depth: 0.067 }
};
const _manpuCam = new V3(), _manpuUp = new V3(), _manpuBack = new V3();
function startVeeManpu(V, name, t, scripted = false) {
  const priority = name === 'shock' || name === 'rage' ? 2 : 1;
  const cooldown = VEE_MANPU.cooldown[name];
  if (!scripted) {
    if (t < V.manpuHighUntil || (priority === 1 && (t < V.manpuCoolUntil || (name === 'smirk' && t < V.manpuSmirkUntil)))) return;
    if (t < V.manpuAt + (V.manpuLife || 0) && priority < V.manpuPrio) return;
    if (priority === 2) {
      V.manpuHighUntil = t + cooldown;
      V.manpuCoolUntil = Math.max(V.manpuCoolUntil, t + 3.2);
    } else {
      V.manpuCoolUntil = t + cooldown;
      if (name === 'smirk') V.manpuSmirkUntil = t + cooldown;
    }
  }
  V.manpuName = name;
  V.manpuAt = t;
  V.manpuSide = 0;
  V.manpuPrio = priority;
}
function veeManpuContext(expression, distance, fight) {
  if (Game.state === 'cutscene' || (Cam.cine && !Cam.cine.menu && Settings.get('cinematic')) || distance < 1.32) return 'cutscene';
  const talking = Dialogue.cur || Dialogue.asides.length || Campaign.dialogue;
  const combatCue = expression === 'shock' || expression === 'hurt' || expression === 'rage' || expression === 'alert';
  return fight || (combatCue && !talking) ? 'combat' : 'stroll';
}
function updateVeeManpu(figure, fight, scale, dt) {
  const { vee: V, t } = figure.eyes;
  const headPos = figure._hc, headRight = figure._hX, headForward = figure._hZ;
  const mesh = V.manpu, U = mesh.userData.manpu;
  const name = V.manpuName;
  const cue = VEE_MANPU.cues[name];
  const age = t - V.manpuAt;
  if (!cue || (V.manpuSide && age >= V.manpuLife)) {
    V.manpuName = null;
    U.strength = 0;
    mesh.visible = false;
    return;
  }
  const [baseLife, halfSize, height, inside] = cue;
  const camera = R.camera;
  const cameraRight = V.cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
  const cameraBack = _manpuBack.set(0, 0, 1).applyQuaternion(camera.quaternion);
  _manpuCam.subVectors(camera.position, headPos);
  const distance = _manpuCam.length();
  const depth = Math.max(0.01, cameraBack.dot(_manpuCam));
  const headX = -cameraRight.dot(_manpuCam);
  const front = headForward.dot(_manpuCam.normalize());
  const rear = sstep(0.12, -0.77, front);
  const nose = cameraRight.dot(headForward);
  const context = veeManpuContext(name, distance, fight);

  // Pick the open side on entry. During a camera orbit, keep that side and
  // give the ink more room where the back of the hair moves underneath it.
  if (!V.manpuSide) {
    const profile = VEE_MANPU[context];
    const screenX = headX * camera.projectionMatrix.elements[0] / depth;
    const temple = name === 'hurt' ? V.flinchSide || 1 : name === 'smirk' ? V.smirkSide : -1;
    const preferred = rear > 0.72 && Math.abs(screenX) > 0.07 ? Math.sign(screenX)
      : temple * (cameraRight.dot(headRight) < 0 ? -1 : 1);
    V.manpuSide = Math.abs(screenX) > 0.51 ? -Math.sign(screenX)
      : Math.abs(nose) > 0.37 ? Math.sign(nose) : preferred;
    V.manpuLife = baseLife * profile.life;
    V.manpuRise = profile.rise;
    V.manpuScene = Number(context === 'cutscene');
    V.manpuCombat = Number(context === 'combat');
    V.manpuClearance = 0;
  }
  const side = V.manpuSide;
  const life = V.manpuLife, rise = V.manpuRise;
  U.strength = sstep(0, rise, age) * (1 - sstep(life * 0.64, life, age));
  mesh.visible = U.strength >= 0.005;
  if (!mesh.visible) return;

  const scene = V.manpuScene = damp(V.manpuScene, Number(context === 'cutscene'), 19, dt);
  const combat = V.manpuCombat = damp(V.manpuCombat, Number(context === 'combat'), 19, dt);
  const stroll = Math.max(0, 1 - scene - combat);
  const tuning = (key) => VEE_MANPU.cutscene[key] * scene + VEE_MANPU.stroll[key] * stroll + VEE_MANPU.combat[key] * combat;
  const growth = Ease.outCubic(clamp01(age / (rise * 2.1)));
  const impact = name === 'shock' || name === 'hurt' || name === 'rage';
  const pulse = impact ? Math.sin(age * 42) * Math.exp(-age * 12) * (0.08 + 0.12 * combat) : 0;
  const tremor = impact ? Math.sin(age * 91) * Math.exp(-age * 14) * (0.004 + 0.008 * combat) : 0;
  const slide = name === 'sweat' ? (0.026 + 0.030 * stroll) * sstep(rise, life * 0.9, age) : 0;
  const bob = (0.005 * Number(name === 'smirk') + 0.011 * stroll) * Math.sin(age * 5.2);

  const size = clamp(distance * tuning('angularSize'), halfSize * scale, tuning('maxSize') * scale);
  U.size = size * (0.56 + 0.44 * growth + pulse);
  const hairSide = sstep(0.04, 0.84, -side * nose);
  const hairBack = figure.mHairShell ? 0.065 : figure.tieM ? 0.044 : 0;
  const clearance = hairBack * (0.56 * rear + 0.44 * hairSide);
  const reach = (tuning('reach') + 0.029 * rear + clearance + tremor) * scale + U.size * inside;
  const lift = (height + tuning('lift') + 0.041 * rear + clearance * 0.7 - slide + bob) * scale;
  const pull = (tuning('depth') + 0.126 * rear + 0.060 * Math.abs(nose) + clearance) * scale;

  // Measure the posed hair in the same projected space as the ink. Strands
  // approaching the mark ease it out past their silhouette at temple height.
  const cameraUp = _manpuUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  const headY = -cameraUp.dot(_manpuCam.subVectors(camera.position, headPos));
  const inner = reach - U.size * inside, inkHeight = U.size * 0.72;
  const feather = (figure.tieM ? 0.11 : 0.034) * scale;
  let hairReach = 0;
  for (const { hair, sp, a, ra } of figure.ropes) {
    if (!hair || !sp || !ra.mesh.visible) continue;
    const radius = (sp.r0 * (1 + (sp.flare || 0)) + (sp.bulge || 0) + sp.seg * 0.3) * scale;
    for (const p of a.pts) {
      _manpuCam.set(p.x - headPos.x, p.y - headPos.y, p.z - headPos.z);
      const projection = depth / Math.max(0.08, depth - cameraBack.dot(_manpuCam));
      const x = side * ((headX + cameraRight.dot(_manpuCam)) * projection - headX);
      const r = radius * projection;
      const y = (headY + cameraUp.dot(_manpuCam)) * projection - headY;
      const overlap = sstep(inkHeight + r + feather, inkHeight + r, Math.abs(y - lift));
      hairReach = Math.max(hairReach, (x + r + 0.009 * scale - inner) * overlap);
    }
  }
  V.manpuClearance = Math.max(hairReach, damp(V.manpuClearance, hairReach, 18, dt));
  U.anchor.set(side * (reach + V.manpuClearance), lift, pull);
  U.kind = WGPU.Figures.manpuKinds[name];
  U.age = age;
  U.side = side;
}

// ── Vee's katana and saya, Canon 7755 (2026-12-02): the feudal brass, round iron and gold cap went. Year 7755 has free personal EM
// fields, so a fight is decided by a high-momentum mono-edge; hers is still a curved, single-edged Japanese katana, built in her suit's
// own language: a matte carbon-obsidian back sweeping into a polished silver-white hamon and edge, a recessed micro-conduit fuller
// (bo-hi) along the shinogi, cold gunmetal at rest and warm-white only when it is energised; a chamfered gunmetal habaki with a
// hairline induction seam; an elongated-hexagonal obsidian guard with angled vents, chamfered like her obi clasp and her hair clamps; a
// diamond-ribbed obsidian grip with a deep crimson under-inlay showing through its recesses (her stilettos' hidden sole); a chamfered
// kashira with a warm-white tick. The saya a faceted obsidian composite along the blade's own curve (cx), so the rim light runs down
// its chamfers as separate ridges; a gunmetal koiguchi with a recessed mag-lock slit (dim at rest, a pulse at each draw and noto); a
// mag-gimbal housing on its upper third, its hub toward her slung keeper; a restrained warm-white circuit trace along its outer face; a
// beveled gunmetal kojiri. Rig.js's frame and numbers kept exactly (the guard at y 0, +y the blade, back +x, edge −x, the blade's and
// the hilt's lengths, the curve): reach, hitboxes and the hand don't move. The eight children in their order (VeeMove.render): blade,
// edge, habaki, tsuba, tsuka, kashira, saya, kojiri ──
