// ─── Counterstance · Vee's blade (from veemove.js, 2026-12-09): the six-cut string's clips and attacks (dev/tools/rig-node.mjs reads the
// block between its two marks), the iai draw, parry faces, the string's keys and zanshin, impale, throw, the ink brush. Methods of VeeMove. ───
'use strict';
// ── the six-cut string (§8, settled 2026-10-09: "Yeah 6 cut string is perfectly fine by me, I hated how basic and one way our basic string
// was"): each cut its own fixed length (§1, B2: "the length is authored, never chosen"): 1 the draw and 2 the return at katana length; 3 the
// flurry, the blade shrunk to a knife, five quick cuts close in (Octaslash's idea); 4 the thrust, the blade growing long as it goes out (Sephiroth's
// Skewer and Pierce); 5 the wheel at full length, and at the end of the turn she lets the hilt go, the blade turns once round her hand, caught
// (throw a); 6 the fall, back at katana length. Reach is gameplay: each cut's sector is its blade's length. ──
const VEE_STRING = ['s1', 's2', 'sFl', 's3L', 's4L', 's5'];
const VEE_ENDS = ['sPause', 'vImpale', 'riseCut'], VEE_GROUND = [...VEE_STRING, ...VEE_ENDS]; // the string's branches, each its end (nextKey); the ground string as the player reads it (a queued press only goes to a key in it)
const VAIR = {}; // her take on the shared air cuts (attackDef)
let VS5 = null; // the string's last cut with zanshin in place of the blast (attackDef)
{
  const kn = (o) => PD(Object.assign({ bK: 0.42 }, o)); // a knife's length
  const cut = (yaw, cYaw, rR, aR, yR, bY, bP, bR, lean, hz) => kn({ hy: -0.16, hz, lean, yaw, cYaw, hdP: 8, rR, aR, yR, bY, bP, bR, rL: 0.28, aL: -60, yL: -0.34, grip: 0, fRx: 0.15, fRz: 0.3, fLx: -0.16, fLz: -0.22 });
  // the flurry, rebuilt (2026-10-10, the user: "her little left to right swings that she does really fast with a short blade looks a bit silly"):
  // the knife in her reverse grip (her own grip: the blade back along her forearm, a tanto's cuts), each cut thrown by the hips and a step,
  // the arm sweeping wide, a whole turn in the middle (def.spin), the last one a falling backhand. Still five cuts at a knife's reach (§1)
  const rc = (o) => kn(Object.assign({ hdP: 8, bR: 90, rL: 0.3, aL: -96, yL: -0.3, grip: 0, fRx: 0.15, fRz: 0.28, fLx: -0.16, fLz: -0.24 }, o));
  A.vKnife = clip(0.8, [
    K(0.08, rc({ hy: -0.18, hz: 0.02, lean: 12, yaw: 34, cYaw: 24, rR: 0.4, aR: -52, yR: -0.24, bY: 175, bP: -70 }), 'outQuad'), // coiled to her left, the knife back along her forearm (0.08 s, was 0.06: the coil slower than the cut; the hand out and the knife straight back and down, as it flipped past her hip it cut through her: CS-207)
    K(0.12, rc({ hy: -0.22, hz: 0.12, lean: 16, yaw: -30, cYaw: -26, rR: 0.4, aR: 68, yR: -0.2, bY: 210, bP: -50, fRz: 0.36, fLz: -0.28 }), 'snap', 1), // 1 the hips round, the backhand sweeps left to right
    K(0.18, rc({ hy: -0.22, hz: 0.14, lean: 16, yaw: -36, cYaw: -30, rR: 0.4, aR: 104, yR: -0.28, bY: 230, bP: -55, fRz: 0.36, fLz: -0.28 }), 'linear'),
    K(0.24, rc({ hy: -0.2, hz: 0.22, lean: 14, yaw: 30, cYaw: 26, rR: 0.4, aR: -28, yR: 0.0, bY: 120, bP: -35, fRz: 0.26, fLz: -0.34 }), 'snap', 1), // 2 back the other way, rising
    K(0.28, rc({ hy: -0.22, hz: 0.24, lean: 14, yaw: 20, cYaw: 17, rR: 0.42, aR: 7, yR: -0.08, bY: 170, bP: -70, fRz: 0.27, fLz: -0.29 }), 'linear'), // the hand kept wide and the knife down as it crosses her front (the knife is longer than her forearm: carried close, it went through her; CS-207)
    K(0.32, rc({ hy: -0.24, hz: 0.24, lean: 14, yaw: 8, cYaw: 6, rR: 0.36, aR: 62, yR: -0.16, bY: 220, bP: -55 }), 'outQuad'), // gathered for the turn
    K(0.42, rc({ hy: -0.27, hz: 0.24, lean: 16, yaw: 0, cYaw: 0, rR: 0.4, aR: 92, yR: -0.12, bY: 210, bP: -40 }), 'linear'), // 3 and 4 the turn, the arm out, the knife trailing (the body turns, player.js def.spin)
    K(0.5, rc({ hy: -0.26, hz: 0.26, lean: 16, yaw: 0, cYaw: 0, rR: 0.4, aR: 88, yR: -0.14, bY: 210, bP: -42 }), 'linear'),
    K(0.56, rc({ hy: -0.32, hz: 0.32, lean: 26, yaw: -20, cYaw: -16, rR: 0.4, aR: 18, yR: -0.44, bY: 170, bP: -60, fRz: 0.4, fLz: -0.3 }), 'snap', 1), // 5 the falling backhand
    K(0.8, A.STANCE, 'inOutSine', 0.5),
  ]);
  // the thrust, grown: the same body as the string's thrust (A.thrust), the blade lengthening through the strike, back as she recovers
  // the blade's length by each key's part in the cut, never its place in the list (a contact key added at the blade's fastest frame read the
  // list one short and drew NaN, CS-207 2026-10-25): L.wind before the contact, L.strike at it, L.follow after, L.rest at the last key
  const grow = (c, L) => { const sT = strikeT(c), n = c.keys.length; return { ...c, keys: c.keys.map((k, i) => { const b = i === n - 1 ? L.rest : k.t < sT - 1e-6 ? L.wind : k.t < sT + 1e-6 ? L.strike : L.follow; return { ...k, p: b > 1.2 ? P({ bK: b, rR: Math.min(k.p.rR, 0.5), fLz: Math.max(k.p.fLz, -0.4), hz: Math.min(k.p.hz || 0, 0.3) }, k.p) : P({ bK: b }, k.p) }; }) }; }; // (grown, the blade reaches: the arm and the lunge needn't over-reach)
  A.vThrustLong = grow(A.thrust, { wind: 1.05, strike: 1.85, follow: 1.8, rest: 1 });
  A.vWheelLong = { ...grow(A.wheel, { wind: 1.15, strike: 1.7, follow: 1.7, rest: 1 }), dur: 0.62, keys: grow(A.wheel, { wind: 1.15, strike: 1.7, follow: 1.7, rest: 1 }).keys.map((k, i, a) => i === a.length - 1 ? { ...k, t: 0.62 } : k) };
  A.vWheelLong.spin = true; // (the lint: a full turn of the blade is meant)
  ATTACKS.sFl = { snd: 'knifeCut', clip: 'vKnife', active: [0.09, 0.6], rehits: [0.2, 0.34, 0.46, 0.55], spin: [0.34, 0.5], range: 1.95, half: 95, dmg: 5, lunge: 5, cancel: 0.62, power: 0.35, stop: 0.02, cut: 0 }; // (range 1.95, was 1.9: since s2's hit opens where its blade is (c652375) its knockback leaves the dummy ~5 cm farther, and the flurry's last cut fell short; 1.95 gives back exactly the string's approved hits, 2.0 added one: CS-207, 2026-10-26, the check 'vee string hits')
  ATTACKS.s3L = { ...ATTACKS.s3, clip: 'vThrustLong', range: 5.6, half: 18 };
  ATTACKS.s4L = { ...ATTACKS.s4, clip: 'vWheelLong', range: 3.9, cancel: 0.36 };
  // the pause (a branch of the string, 2026-10-10, the user: "would like to have some variance in it though"): wait a beat after a cut and
  // press: both hands up over her head, then down, the blade growing to nearly twice its length, through any guard. It ends the string
  A.vPause = clip(0.85, [
    K(0.14, PD({ hy: 0, hz: -0.05, lean: -6, yaw: -10, cYaw: -8, hdP: -6, rR: 0.12, aR: 10, yR: 0.36, bY: 180, bP: 40, bR: 0, rL: 0.3, aL: 0, yL: 0, grip: 1, fRx: 0.14, fRz: 0.2, fLx: -0.14, fLz: -0.2, tR: 17, tL: 17, bK: 1 }), 'outQuad'), // up on her toes, the blade back over her head
    K(0.217, PD({ hy: -0.29, hz: 0.22, yaw: 2, lean: 24, hdP: 10, rR: 0.36, aR: 3, yR: -0.19, bP: 25, aL: 0, yL: 0, grip: 1, fRz: 0.46, fLx: -0.16, fLz: -0.36, bK: 1.6 }), 'snap', 1), // the contact: coming down at its fastest, the blade growing (CS-207)
    K(0.24, PD({ hy: -0.34, hz: 0.26, lean: 30, yaw: 4, cYaw: 2, hdP: 14, rR: 0.42, aR: 2, yR: -0.34, bY: 0, bP: -42, bR: 0, rL: 0.3, aL: 0, yL: 0, grip: 1, fRx: 0.14, fRz: 0.5, fLx: -0.16, fLz: -0.38, bK: 1.8 }), 'outQuad'), // down: the blade out to its length
    K(0.55, PD({ hy: -0.35, hz: 0.27, lean: 31, yaw: 4, cYaw: 2, hdP: 16, rR: 0.42, aR: 2, yR: -0.36, bY: 0, bP: -46, bR: 0, rL: 0.3, aL: 0, yL: 0, grip: 1, fRx: 0.14, fRz: 0.5, fLx: -0.16, fLz: -0.38, bK: 1.8 }), 'linear'), // held: zanshin
    K(0.85, A.STANCE, 'inOutSine', 0.5),
  ]);
  ATTACKS.sPause = { clip: 'vPause', active: [0.21, 0.3], range: 4.4, half: 34, dmg: 28, lunge: 5, cancel: 0.62, power: 2.3, stop: 0.12, cut: 4, guardBreak: true, slam: 0.25, zanshin: true };
  // the impale (2026-10-10, the user: "I need some kinda of forward impale/thrusting moves inspired by CLoud's focused thrust from the Remake
  // series"): out of a dash or a sprint, she drives at the one ahead, both hands on the hilt, the blade flat and growing long, and it goes in
  // and drills: four hits as she carries through, light damage, through any guard (Cloud's thrust is the stagger builder: here, the guard
  // breaker). It takes the dash cut's and the sprint lunge's place (the consolidation: one press at speed, one answer)
  A.vImpale = clip(0.66, [
    K(0.08, PD({ hy: -0.24, hz: -0.1, lean: 16, yaw: -50, cYaw: -30, hdP: 6, hdY: 40, rR: 0.24, aR: 96, yR: -0.38, bY: 4, bP: 0, bR: 90, rL: 0.3, aL: 60, yL: -0.4, grip: 1, fRx: 0.16, fRz: 0.3, fLx: -0.16, fLz: -0.3, bK: 1 }), 'outQuad'), // coiled, the hilt back at her right hip in both hands
    K(0.113, PD({ hy: -0.29, hz: 0.22, yaw: -5, lean: 27, cYaw: -5, hdP: 8, hdY: 11, rR: 0.29, aR: 23, yR: -0.25, bY: 3, bP: -1, bR: 90, rL: 0.26, aL: 23, yL: -0.28, grip: 1, fRx: 0.15, fRz: 0.51, fLx: -0.16, fLz: -0.39, bK: 1.28 }), 'snap', 1), // the contact: driving in at its fastest (CS-207)
    K(0.13, PD({ hy: -0.3, hz: 0.34, lean: 32, yaw: 12, cYaw: 8, hdP: 10, hdY: -8, rR: 0.47, aR: 4, yR: -0.16, bY: 0, bP: -2, bR: 90, rL: 0.3, aL: 0, yL: -0.2, grip: 1, fRx: 0.14, fRz: 0.58, fLx: -0.16, fLz: -0.42, bK: 1.55 }), 'outQuad', 0.5), // in: arms long, the blade flat and out to its length
    K(0.42, PD({ hy: -0.32, hz: 0.36, lean: 34, yaw: 10, cYaw: 6, hdP: 10, hdY: -6, rR: 0.46, aR: 4, yR: -0.18, bY: 0, bP: -3, bR: 90, rL: 0.3, aL: 0, yL: -0.22, grip: 1, fRx: 0.14, fRz: 0.6, fLx: -0.16, fLz: -0.43, bK: 1.6 }), 'linear'), // driving through it
    K(0.66, A.STANCE, 'inOutSine', 0.5),
  ]);
  ATTACKS.vImpale = { snd: 'impaleLunge', clip: 'vImpale', active: [0.11, 0.44], rehits: [0.2, 0.28, 0.36], range: 4.2, half: 20, dmg: 6, lunge: 0, cancel: 0.5, power: 0.9, carry: true, boost: 20, ghosts: true, guardBreak: true, stop: 0.03, cut: 2 };
  // the air string (§11, settled: "the air string that orbits"): the rising cut at katana length, a knife flurry close in (the legs tucked), the
  // split over her head long, the send-off a long thrust; each cut a step round the target (VeeMove.orbit)
  const tuck = (c) => ({ ...c, keys: c.keys.map((k) => ({ ...k, p: P({ fRy: 0.32, fLy: 0.24, fRz: 0.12, fLz: -0.1, hy: Math.max(k.p.hy, -0.06) }, k.p) })) });
  A.vAirKnife = tuck(A.vKnife);
  A.vAirSplit = grow(A.airSplit, { wind: 1.1, strike: 1.6, follow: 1.6, rest: 1 });
  A.vAirSplit.keys.forEach((k) => { k.p = P({ rR: Math.min(k.p.rR, 0.3), rL: Math.min(k.p.rL, 0.3), yR: clamp(k.p.yR, -0.36, 0.3), yL: clamp(k.p.yL, -0.36, 0.3) }, k.p); }); // (over her head, two hands: kept inside her reach)
  A.vAirSend = grow(A.airSend, { wind: 1.05, strike: 1.8, follow: 1.8, rest: 1 });
  A.vAirSend.keys.forEach((k) => { k.p = P({ fLz: Math.max(k.p.fLz, -0.24), fLy: Math.max(k.p.fLy || 0, 0.1) }, k.p); });
  VAIR.air2 = { ...ATTACKS.air2, clip: 'vAirKnife', range: 1.9, half: 90, dmg: 4, rehits: [0.15, 0.21, 0.27, 0.33], active: [0.08, 0.37], cancel: 0.4, spin: undefined, stop: 0.02 };
  VAIR.air3 = { ...ATTACKS.air3, clip: 'vAirSplit', range: 3.6 };
  VAIR.airEnd = { ...ATTACKS.airEnd, clip: 'vAirSend', range: 4.2 };
  // 2026-10-31: the user's full pose redesign. The blade's authored contact and clock stay the move's;
  // these are its new body keys: load, cut, carry-through. Distinct low/high and left/right shapes, then her own ready stance.
  const ready = { hy: -0.055, hx: -0.025, lean: 4, roll: 3, pR: -5, fRx: 0.13, fRz: 0.24, fLx: -0.16, fLz: -0.2 };
  const body = (name, load, hit, follow, air = false) => {
    const C = A[name], ct = strikeT(C), n = C.keys.length;
    const rows = [load, hit, follow].map(o => PD(o));
    C.keys = C.keys.map((k, i) => {
      const q = copyPose(k.p), phase = k.t < ct - 0.001 ? 0 : k.t <= ct + 0.001 ? 1 : 2, row = [load, hit, follow][phase], src = rows[phase];
      if (i < n - 1) for (const c in row) q[c] = src[c];
      if (i === n - 1) { const rest = PD(air ? { hy: 0.02, lean: 12, roll: -4, fRx: 0.1, fRz: 0.22, fRy: 0.35, fLx: -0.1, fLz: -0.32, fLy: 0.16, tR: 0.25, tL: 0.7 } : ready); for (const c in (air ? {hy:0,lean:0,roll:0,fRx:0,fRz:0,fRy:0,fLx:0,fLz:0,fLy:0,tR:0,tL:0} : ready)) q[c] = rest[c]; }
      return { ...k, p: q };
    });
  };
  // A low right-to-left draw, a rising return, the compact knife, the driving thrust and a broad wheel.
  body('slash1', {hy:-.16,hx:-.035,lean:12,roll:-6,fRz:.28,fLz:-.24}, {hy:-.18,hx:.045,lean:18,roll:5,fRz:.38,fLz:-.25,rL:.38,aL:-86,yL:-.3}, {hy:-.16,hx:.055,lean:16,roll:7,fRz:.38,fLz:-.25,rL:.4,aL:-104,yL:-.27});
  body('slash2', {hy:-.2,hx:.04,lean:20,roll:6,fRz:.32,fLz:-.25}, {hy:-.07,hx:-.03,lean:5,roll:-5,fRz:.38,fLz:-.25,rL:.36,aL:-72,yL:-.3}, {hy:-.035,hx:-.04,lean:1,roll:-7,fRz:.38,fLz:-.25,rL:.4,aL:-92,yL:-.32});
  body('vThrustLong', {hy:-.2,hx:-.025,lean:8,roll:-4,fRz:.28,fLz:-.3}, {hy:-.25,hx:.025,lean:25,roll:3,fRz:.48,fLz:-.38}, {hy:-.27,hx:.035,lean:28,roll:4,fRz:.52,fLz:-.38,rL:.42,aL:-125,yL:-.26});
  body('vWheelLong', {hy:-.2,lean:12,roll:-7,fRx:.18,fLx:-.2}, {hy:-.24,lean:17,roll:6,fRx:.23,fLx:-.2}, {hy:-.22,lean:14,roll:7,fRx:.23,fLx:-.2,rL:.42,aL:-108,yL:-.22});
  body('fallCut', {hy:-.06,lean:-4,roll:-5,fRz:.3,fLz:-.26}, {hy:-.3,lean:28,roll:5,fRz:.45,fLz:-.32}, {hy:-.32,lean:31,roll:6,fRz:.45,fLz:-.32});
  body('vPause', {hy:-.025,lean:-4,roll:-4,fRz:.25,fLz:-.25}, {hy:-.29,lean:26,roll:3,fRz:.46,fLz:-.36}, {hy:-.34,lean:30,roll:4,fRz:.5,fLz:-.38});
  body('vImpale', {hy:-.23,lean:14,roll:-5,fRz:.28,fLz:-.3}, {hy:-.28,lean:29,roll:3,fRz:.51,fLz:-.39}, {hy:-.3,lean:33,roll:4,fRz:.58,fLz:-.42});
  body('riseCut', {hy:-.31,lean:25,roll:6,fRz:.34,fLz:-.28}, {hy:-.035,lean:-4,roll:-4,fRz:.23,fLz:-.24}, {hy:0,lean:-6,roll:-6,fRz:.25,fLz:-.24});
  // The knife keeps its five alternating cuts; the supporting hips answer each reversal, the off arm opens the silhouette.
  for (const name of ['vKnife','vAirKnife']) A[name].keys.forEach((k,i,a)=>{if(i===a.length-1)return;const p=k.p;p.rL=.39;p.aL=-d2r(88);p.yL=-.25;p.eL=-d2r(8);if(name==='vAirKnife'){p.fRz=.18;p.fRy=.38;p.fLz=-.28;p.fLy=.2;p.tL=.65;}});
  // Air attacks open and close like a scissor; one trailing toe keeps their direction legible through the orbit.
  for (const name of ['airRise','vAirSplit','vAirSend']) body(name,
    {hy:.01,roll:-5,fRx:.11,fRz:.2,fRy:.38,fLx:-.11,fLz:-.3,fLy:.18,tL:.75},
    {hy:.025,roll:4,fRx:.11,fRz:.3,fRy:.42,fLx:-.11,fLz:-.34,fLy:.15,tR:.2,tL:.7},
    {hy:.015,roll:5,fRx:.11,fRz:.26,fRy:.36,fLx:-.11,fLz:-.32,fLy:.16,tR:.3,tL:.65},true);
}
// ── the end of the string's block (dev/tools/rig-node.mjs reads the clips and attacks from the six-cut string's mark to here) ──
// ── the ink brush (2026-10-10, the user: "maybe maker a blur sometimes, and actual good blur, not whatever we had last time, stylised anime/paint
// brush like blur (I have been thinking the paint brush style or inky style in general is something we could adopt, considering out characters
// are fully black shadows)"): a stroke of black ink where the blade went, dry at its inner edge and broken toward its tail, an amber rim along
// the edge the tip drew, fading in a quarter of a second. Its texture is drawn once (a canvas), one draw call per stroke. Try options → Vee: ink ──
const VInkTex = { t: null, get() {
  if (this.t) return this.t; const W = 256, H = 64, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // (its own little stream: drawn once, looks only)
  const rows = []; for (let y = 0; y < H; y++) rows.push({ gap: rnd(), len: 0.15 + rnd() * 0.5, a: 0.55 + rnd() * 0.45 });
  for (let y = 0; y < H; y++) { const v = y / (H - 1), R = rows[y];
    for (let x = 0; x < W; x++) { const u = x / (W - 1), i = (y * W + x) * 4;
      const dry = sstep(0.04, 0.45, v), brk = ((u * (3 + R.len * 9) + R.gap) % 1) < lerp(0.45, 0.97, sstep(0.0, 0.6, u)) ? 1 : 0.15; // the bristles' streaks, broken toward the tail (u 0)
      const rim = sstep(0.74, 0.95, v) * (1 - sstep(0.985, 1, v)); let a = dry * brk * R.a * sstep(0, 0.12, u);
      if (rim > 0) { d[i] = 255; d[i + 1] = 179; d[i + 2] = 90; a = Math.max(a, rim * sstep(0.1, 0.5, u)); } else { d[i] = 34; d[i + 1] = 26; d[i + 2] = 40; } // (charcoal, a breath of violet: pure black vanished on the night roof)
      d[i + 3] = Math.round(255 * clamp01(a)); } }
  g.putImageData(img, 0, 0); this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; return this.t; } };
class VInk {
  constructor(life = 0.26, max = 30) {
    this.life = life; this.max = max; this.hist = [];
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(max * 6); this.col = new Float32Array(max * 8); this.uv = new Float32Array(max * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    const idx = []; for (let i = 0; i < max - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    this.mat = new THREE.MeshBasicMaterial({ map: VInkTex.get(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.g = g; R.actors.add(this.mesh);
  }
  push(a, b, t) { const H = this.hist, l = H[H.length - 1]; if (l && Math.hypot(b.x - l.bx, b.y - l.by, b.z - l.bz) < 0.02) { l.t = t; return; } H.push({ ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z, t }); while (H.length > this.max) H.shift(); }
  update(t) {
    const H = this.hist; while (H.length && t - H[0].t > this.life) H.shift();
    const n = H.length, P = this.pos, C = this.col, U = this.uv;
    for (let i = 0; i < this.max; i++) {
      const h = H[Math.min(n - 1, Math.max(0, i - (this.max - n)))], k = i * 6, c = i * 8, q = i * 4;
      if (!h) { P.fill(0, k, k + 6); C.fill(0, c, c + 8); continue; }
      const u = n > 1 ? clamp01((i - (this.max - n)) / (n - 1)) : 0, age = clamp01((t - h.t) / this.life), a = Math.pow(1 - age, 1.3) * (n > 1 ? 1 : 0);
      P[k] = h.ax; P[k + 1] = h.ay; P[k + 2] = h.az; P[k + 3] = h.bx; P[k + 4] = h.by; P[k + 5] = h.bz;
      C[c] = C[c + 1] = C[c + 2] = C[c + 4] = C[c + 5] = C[c + 6] = 1; C[c + 3] = C[c + 7] = a;
      U[q] = u; U[q + 1] = 0; U[q + 2] = u; U[q + 3] = 1;
    }
    for (const k of ['position', 'color', 'uv']) this.g.attributes[k].needsUpdate = true;
    this.mesh.visible = n > 2;
  }
}
Object.assign(VeeMove, {
  strikeFx(e, events, speed) {
    const k = sstep(8.6, 10.4, speed), top = sstep(12, 22, speed), rc = e === Player ? clamp01(e.rushCharge || 0) : 0; if (!(k > 0)) return; // (a jog: nothing)
    const ux = -e.vx / speed, uz = -e.vz / speed, rx = -uz, rz = ux, scar = Math.max(rc > 0.15 ? 0.4 + 0.6 * rc : 0, top);
    for (const { type, side, worldPos: at } of events) {
      if (type !== 'forefoot') continue;
      const [x, y, z] = at;
      // (2026-12-08, slice 4: the plain sprint's strike on its sheet, SHEETS.stride: the light at +0 drawn whole and a seam packet up the
      // striking leg, what is thrown a frame behind it. The sprint charge and the ultra sprint (rc, top) draw below exactly as before)
      if (e === Player && e.J && !(top > 0) && !(rc > 0)) { const t = e.vTread; e.vTread = null;
        this.cue(e, 'stride', 'heel', { x, y, z, ux, uz, rx, rz, k, leg: side === 'L' ? 1 : 0, tr: t && Math.hypot(t.x - x, t.z - z) < 0.6 ? t : null, fc: true }); continue; }
      // the Weight into the floor at the boot: white fracture lines flickering out and cooling (20-40 cm at a sprint, to ~1 m at a full charge)
      for (const sd of [-1, 1]) FX.discharge(x, y, z, 2 + Math.round(rc + 1.5 * top), 0.6 * k + 0.45 * rc + 0.4 * top, { dir: [rx * sd, rz * sd], spread: 1.9, life: 0.15 + 0.15 * rc + 0.1 * top, width: 0.024 + 0.01 * rc + 0.008 * top, k: 2.1 + 0.5 * rc + 0.4 * top, rate: 0.007, r0: 0.04 }); // (fanned out to her sides: what runs along her path her legs hide from the chase camera)
      // the kick: toon dust fanned back off the boot, flatter and thicker under the charge and in the ultra sprint
      FX.toonDust(x, y, z, Math.round(1 + 1.5 * k + 2 * top + 2 * rc), { dir: [ux, uz], spread: 0.45, speed: 0.8 + 0.6 * k + 3 * top + 1.5 * rc, up: lerp(0.7, 0.25, Math.max(rc, top)), size: [0.07 + 0.03 * top, 0.12 + 0.04 * k + 0.08 * top + 0.05 * rc], life: [0.13 + 0.1 * top, 0.22 + 0.16 * top + 0.08 * rc] }); // (born at the boot, gone before she is a stride past it)
      // the grit: chips thrown back low
      const g = Math.round(1.5 * k + 4 * top + 3 * rc);
      if (g > 0) FX.chips(x, y, z, { cold: true, dir: [ux, lerp(0.38, 0.14, Math.max(rc, top)), uz], n: g, speed: [3 + 3 * k, 6 + 5 * k + 7 * top + 3 * rc], spread: 0.4, size: [0.014, 0.034 + 0.012 * top], hot: 0, streak: 0.3 + 0.3 * top });
      // now and then, the heel's white steel spark
      if (k > 0.85 && cchance(0.3 + 0.4 * top)) for (let i = 0; i < 1 + Math.round(2 * top); i++) FX.spark(x, y + 0.03, z, ux * crand(4, 9) + rx * crand(-1.5, 1.5), crand(0.5, 2), uz * crand(4, 9) + rz * crand(-1.5, 1.5), { cold: true, color: '#ffffff', life: crand(0.1, 0.18), grav: 9, width: 0.012, len: 0.05 });
      // the scar: a short pale scuff along her path, longer with the charge; gone in ~1.5 s (the ultra sprint's dotted line)
      if (scar > 0 && typeof Impact !== 'undefined') Impact.hit(0.6 + 1.2 * scar, 'line', [x + ux * 0.1, y, z + uz * 0.1], [-ux, 0, -uz], { W: 0.022 + 0.016 * scar, L: 0.1 + 0.32 * rc + 0.14 * top, dust: false, cold: true, ttl: 0.25 + 0.35 * scar });
      // at a full charge each strike cracks the slab a little
      if (rc >= 0.98 && e.groundCracks) e.groundCracks(x, y, z, 3, 0.4, { cold: true, color: '#d8ccbc', width: 0.018, life: 1.1 });
    }
  },

  // a change of grip, moving the hands: the flip (the blade turned once round her hand, forward to reversed or back) here; the draw and the
  // sheathes in VeeMove.coax
  // the draw from the scabbard (FB-1222): until the cut's contact, her right hand is pulled to the hilt at her hip and the blade lies on the
  // scabbard's line, letting go into the clip by the contact frame: every opener's own clip, hit window and damage, drawn (s1, the dash's
  // and the sprint's impale, held through its charge, the air cuts). A parry from the scabbard is the parry's own (rule 1)
  iaiDraw(P, p, m) {
    let w = 0;
    if (P.state === 'vImpaleCharge') w = 1;
    else if (m.iai.parry) { const u = (P.time - m.iai.at) / 0.07; w = 1 - Ease.inQuad(clamp01(u)); if (u >= 1 || P.state === 'attack') m.iai = null; } // (a press of parry from the scabbard: drawn into the guard over ~4 frames, not there on the first; player.js parry)
    else if (P.state === 'attack' && P.attack) { const c = (P.attack.def.active && P.attack.def.active[0]) || 0.1; w = 1 - Ease.inQuad(clamp01(P.attack.t / (c * 0.7))); if (P.attack.t > c + 0.05) m.iai = null; } // (all the clip's by 70% of the way to contact: Vee's hit window opens where her blade reaches, CS-207)
    else m.iai = null;
    if (w <= 0.001 || !P.J) return;
    this.hip(P, p, _vmA, _vmB); const dirP = Math.asin(clamp(_vmB.y, -1, 1)), dirY = this.toChest(P, P.J.neck.x + _vmB.x, P.J.neck.y + _vmB.y, P.J.neck.z + _vmB.z)[1];
    this.handTo(P, p, 'R', _vmA.x - _vmB.x * 0.14, _vmA.y - _vmB.y * 0.14 + 0.02, _vmA.z - _vmB.z * 0.14, w);
    this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.04, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.04, w);
    p.bY += wrapAngle(dirY - p.bY) * w; p.bP = lerp(p.bP, dirP, w); p.bR = lerp(p.bR, 0, w); p.grip = lerp(p.grip, 0, w);
    // (2026-11-26, the animation pass; the user: "the way Vee holds her blade sometimes makes no sense": as the hand let go of the hilt and
    // crossed her belly to the cut, the blade was blended straight from the scabbard's line (pointing back) to the cut's coil, so for four
    // frames it lay back through her hips and her chest (dev/tools/grip-audit.mjs). Mid let-go the point rises: the blade stands up as the
    // hand crosses, clear of her, and comes down into the cut)
    if (P.state === 'attack' || (m.iai && m.iai.parry)) p.bP += d2r(80) * 4 * w * (1 - w);
  },
  // the impale's draw reads through its trail (HQ, 2026-11-04): a tiny, very bright spark at the scabbard's mouth on the draw's first frame
  koiguchi(P) { if (!(Settings.get('motionFx') > 0) || !P.J) return; this.hip(P, P.anim.pose, _vmA, _vmB); FX.star(_vmA.x, _vmA.y, _vmA.z, 0.16, { color: '#ffffff', life: 0.07 }); for (let i = 0; i < 3; i++) FX.spark(_vmA.x, _vmA.y, _vmA.z, crand(-1.5, 1.5), crand(0.5, 2), crand(-1.5, 1.5), { color: COL.gold, life: 0.1, width: 0.012 }); },
  // a wind-up aimed at her, close (HQ's second condition: no sheathe starts into a blade on its way; the draw to parry it is still the iai look)
  aimedAt(P) { for (const e of Enemies.list) if (e.alive && e.state === 'attack' && e.atk && (e.P === P || e.tgt === P) && Math.hypot(e.x - P.x, e.z - P.z) < VM.AIMED) return true; return false; },

  // ── the parry: the blade meets the blow (§9, settled 2026-10-09: "Yeah love that") ──
  // Tanjiro against Daki: planted, the blade going to each blow where it arrives, set ACROSS its line, one continuous path. Here: her blade is
  // laid perpendicular to the attacker's own blade and its way in (the cross of the two), at the point the blow meets her, the hand placed
  // so that point is ~40% up her blade; light blows take the wrist and the blade, a medium one both hands and the chest (the texture from the
  // weight, rule 1: still one parry, its path, sound, freeze and darkness untouched); the clip ends near where it met, not back at the stance,
  // so the next one starts from there and the trail draws the figure. From reverse grip she parries on the reversed blade, then spins it
  // into two hands (the wife's prototype); from the scabbard, the draw is the parry's first frames (§2).
  parryFace(P, s) { // planted: she turns only part of the way (the hips and chest do the rest); a blow from behind still turns her round
    if (!this.on(P)) return false;
    const want = Math.atan2(s.fx - P.x, s.fz - P.z), d = wrapAngle(want - P.yaw);
    if (Math.abs(d) > 2.2) return false;
    P.yaw += d * 0.35; this.st(P).pTwist = d * 0.65; return true;
  },
  parryClip(P, cls, dy, s) {
    if (!this.on(P) || !P.J || (cls !== 'light' && cls !== 'medium')) return null;
    const m = this.st(P), J = P.J, len = (P.build.blade || 1) * (P.anim.pose.bK ?? 1), from = P.vGrip;
    // the blow's way in, and the attacker's blade (its axis); no blade to read: a cut from above
    const D = _vmA.set(P.x - s.fx, 0, P.z - s.fz); if (D.lengthSq() < 1e-4) D.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); D.normalize();
    const src = s.src, A = _vmB; if (src && src.J && src.J.bDir) A.copy(src.J.bDir); else A.set(0, 1, 0);
    const B = _vmX.crossVectors(A, D); if (B.lengthSq() < 0.04) B.crossVectors(_vmY.set(0, 1, 0), D); B.normalize();
    if (B.y < -0.25) B.negate(); // the tip up, not down into the roof
    const Rx = -Math.cos(P.yaw), Rz = Math.sin(P.yaw); if (Math.abs(B.y) < 0.35 && B.x * Rx + B.z * Rz > 0) B.negate(); // level: the tip to her left, the hand on her right
    // a low blow: the blade hung point-down to meet it, the hand stays at her waist (the user, 2026-10-09: "she crouches down too low sometimes,
    // which I'd imagine would be resolved by her simply just aiming her own blade lower rather than going down her self")
    const low = s.y - P.y < 0.9; if (low) { if (B.y > 0) B.negate(); B.y -= 0.7; B.normalize(); }
    const rev = from === VG.REV; // reversed (the wife's page): the same line across her chest, the blade along the edge of her forearm (bR)
    // where they meet: ahead of her toward the blow, at its height (s.y), and the hand on her blade's line so that point is 40% up it
    const cy = clamp(s.y - P.y, 0.45, 1.75), C = _vmZ.set(P.x - D.x * 0.55, P.y + cy, P.z - D.z * 0.55);
    const hx = C.x - B.x * len * 0.4, hy = C.y - B.y * len * 0.4, hz = C.z - B.z * len * 0.4;
    // the stance it starts from, kept a stance: each parry was built on the last one's pose, so under the Wall's hundred cuts the crouch and the
    // lean added up (measured: the hips 0.5 m down, leaning 34°; the user: "Sometimes she even just starts laying down on the ground")
    const base = copyPose(P.anim.pose); base.hy = clamp(base.hy || 0, -0.1, 0.02); base.lean = clamp(base.lean || 0, -0.1, d2r(12)); base.cYaw = clamp(base.cYaw || 0, -0.45, 0.45); base.yaw = clamp(base.yaw || 0, -0.3, 0.3); base.hdP = clamp(base.hdP || 0, -0.2, 0.3);
    const strike = copyPose(base);
    const tw = clamp(m.pTwist || 0, -1.1, 1.1); m.pTwist = 0;
    const med = cls === 'medium';
    strike.cYaw = (base.cYaw || 0) + tw * (med ? 0.55 : 0.35); strike.yaw = (base.yaw || 0) + tw * (med ? 0.25 : 0.12);
    // the hand and the blade in the chest's frame AS THE STRIKE WILL HAVE IT (her yaw has just turned, and the strike twists the hips and chest):
    // the last solve's frame put the blade a turn off (found 2026-10-09, the third review: a ronin's thrust met by a blade pointing at him)
    const ch = P.yaw + strike.yaw + strike.cYaw, cfx = Math.sin(ch), cfz = Math.cos(ch), crx = -Math.cos(ch), crz = Math.sin(ch);
    const inChest = (dx, dy, dz, out) => { const rx = dx * crx + dz * crz, fz = dx * cfx + dz * cfz; out[0] = Math.hypot(rx, fz); out[1] = Math.atan2(rx, fz); out[2] = dy; return out; };
    const c = inChest(hx - J.neck.x, hy - J.neck.y, hz - J.neck.z, _vmO);
    strike.rR = clamp(c[0], 0.12, 0.58); strike.aR = c[1]; strike.yR = clamp(c[2], -0.75, 0.25);
    strike.bY = inChest(B.x, 0, B.z, _vmO)[1]; strike.bP = Math.asin(clamp(B.y, -1, 1)); strike.bR = rev ? d2r(90) : 0;
    strike.lean = base.lean + (med ? d2r(6) : d2r(2)); strike.hy = base.hy - (med ? 0.05 : 0.02);
    if (low) { strike.hy -= 0.06; strike.fRx = (base.fRx || 0.14) + 0.05; strike.fLx = (base.fLx || -0.14) - 0.05; } // (low: the knees give a little, the feet wider: meant, not a fall)
    strike.grip = med && !rev ? 1 : 0; if (!strike.grip) { strike.rL = 0.4; strike.aL = -d2r(78); strike.yL = -0.24; strike.eL = -d2r(8); } // light: one hand, the other out for balance
    strike.eR = 0; strike.hdY = tw * 0.4; strike.hdP = (base.hdP || 0) + (cy < 0.9 ? d2r(12) : cy > 1.4 ? -d2r(8) : 0);
    // the recoil: the hand driven a little back along the blow, the blade turned by it; then held near where it met, easing toward her guard
    const recoil = copyPose(strike), k = med ? 0.08 : 0.05, rc = inChest(hx + D.x * k - J.neck.x, hy - 0.02 - J.neck.y, hz + D.z * k - J.neck.z, [0, 0, 0]);
    recoil.rR = clamp(rc[0], 0.12, 0.58); recoil.aR = rc[1]; recoil.yR = clamp(rc[2], -0.75, 0.25); recoil.bY += (B.x * D.z - B.z * D.x) * 0.18; recoil.hy -= 0.02;
    const hold = lerpPose(recoil, base, 0.35);
    if (from === VG.SHEATH) this.drawFx(P); // from the scabbard: the draw is these first frames
    m.parryFrom = from; m.parryAt = P.time; m.twoH = true;
    return clip(med ? 0.55 : 0.46, [K(0.035, strike, 'snap', 0.5), K(med ? 0.14 : 0.12, recoil, 'outCubic'), K(med ? 0.55 : 0.46, hold, 'inOutSine')]);
  },
  // the split (§9, settled 2026-10-09: "Yeah would love that"): a bullet met edge-on, her blade's line pointed straight back down its path; it
  // splits in two, the halves going on past her either side, the sparks carried on with them (Tanjiro and the sash)
  flick(P, side, s) {
    if (!this.on(P) || !s || !P.J) return null;
    const D = _vmA.set(P.x - s.fx, 0, P.z - s.fz); if (D.lengthSq() < 1e-4) return null; D.normalize();
    const nx = -D.z, nz = D.x, y = clamp(s.y, P.y + 0.6, P.y + 1.8), cx = P.x - D.x * 0.5, cz = P.z - D.z * 0.5;
    for (const sd of [-1, 1]) FX.slashLine(cx + nx * 0.3 * sd, y, cz + nz * 0.3 * sd, cx + D.x * 3 + nx * 0.5 * sd, y - 0.05, cz + D.z * 3 + nz * 0.5 * sd, { color: '#fff3c8', width: 0.018, life: 0.22 });
    if (Settings.get('motionFx') > 0) for (let i = 0; i < 14; i++) { const sd = i % 2 ? 1 : -1, sp = crand(8, 18); FX.spark(cx, y, cz, D.x * sp + nx * sd * crand(1, 4), crand(-0.5, 1.5), D.z * sp + nz * sd * crand(1, 4), { color: i % 3 ? COL.gold : '#fff', life: crand(0.12, 0.3), grav: 4 }); }
    const strike = copyPose(P.anim.pose), bd = this.toChest(P, P.J.neck.x - D.x, P.J.neck.y, P.J.neck.z - D.z), hc = this.toChest(P, cx + D.x * 0.12, y - 0.05, cz + D.z * 0.12);
    strike.bY = bd[1]; strike.bP = 0; strike.bR = d2r(90); strike.rR = clamp(hc[0], 0.15, 0.5); strike.aR = hc[1]; strike.yR = clamp(hc[2], -0.7, 0.2); strike.grip = 0;
    return clip(0.3, [K(0.03, strike, 'snap', 0.5), K(0.3, lerpPose(strike, P.anim.pose, 0.5), 'outCubic')]);
  },

  // ── the air string that orbits (§11, settled 2026-10-09: "yea I like both those ideas") ──
  // 2B in the air: she stays with the enemy and cuts round it: each cut of the air string starts with a short step round the target (under it,
  // beside it, above it, the far side), the enemy the centre, her body upright (never tumbling: the user's 2026-09-28 dislike). The plummet
  // (C) becomes 2B's plunge: over the juggled enemy, it drags them down with her and pins them to the roof.
  attackDef(P, key, def) { if (!this.on(P)) return null; if (VAIR[key]) return VAIR[key]; if (key === 's5') return VS5 || (VS5 = { ...ATTACKS.s5, zanshin: true }); return null; },
  // the string's branches (2026-10-10, the user: "would like to have some variance in it"): after the second cut, a push forward and attack
  // (a push made for the press, not the run held through it) goes to the long thrust, then the impale; a pull back and attack, the rising
  // launcher; a beat's wait after a cut and attack, the pause's big overhead cut. Each branch ends the string. Untouched, the six cuts
  nextKey(P) {
    const m = this.st(P), S = VEE_STRING, at = P.state === 'attack' && P.attack ? P.attack.key : null;
    const recent = !at && P.state === 'free' && P.time - (m.endAt ?? -9) < 0.4 ? m.endKey : null, k = at || recent;
    if (!k) return undefined;
    if (k === 'sPause' || k === 'vImpale' || k === 'riseCut') return at ? null : undefined;
    const i = S.indexOf(k); if (i < 0) return undefined;
    const press = P.attackPressAt ?? -9, fwd = Math.abs(press - (m.fwdAt ?? -99)) < 0.3, back = Math.abs(press - (m.backAt ?? -99)) < 0.3; // (real time: attackDownAt is spent by the hold's launcher)
    const pause = recent ? !m.endMoved : (P.attack && P.attack.t - P.attack.def.cancel >= 0.2);
    if (i >= 1 && back) return 'riseCut';
    if (i >= 1 && fwd) return k === 's3L' || k === 's4L' ? 'vImpale' : 's3L';
    if (i >= 1 && pause && k !== 's5') return 'sPause';
    if (recent) return undefined;
    return i + 1 < S.length ? S[i + 1] : null;
  },
  // zanshin: the string's last cut and the pause end with the cut left hanging in the air where it went, a bright line that holds a moment;
  // then the sparks burst along it and a hairline crack where the tip touched. In place of the blast (the user, 2026-10-10: "I am also not a fan
  // of how the basic attack ends on a small implant explosion, it's nice, but not great")
  zanshin(P, at, def) {
    const f0 = Math.sin(P.yaw), f2 = Math.cos(P.yaw), r0 = -Math.cos(P.yaw), r2 = Math.sin(P.yaw), d = 1.3, cx = P.x + f0 * d, cz = P.z + f2 * d, cy = P.y + 1.0;
    const a = [cx + r0 * 0.4, cy + 1.3, cz + r2 * 0.4], b = [cx - r0 * 0.4, cy - 0.95, cz - r2 * 0.4];
    FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: '#ffffff', width: 0.03, life: 0.75 }); FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: COL.gold, width: 0.09, life: 0.45 });
    Cam.punchZoom(0.03); this.st(P).zan = { t: 0, a, b, done: false }; Sound.say('zanshin');
  },
  zanshinTick(P, m, dt) {
    const Z = m.zan; if (!Z) return; Z.t += dt;
    if (!Z.done && Z.t >= 0.16) { Z.done = true; const { a, b } = Z, gy = World.groundAt(b[0], b[2], b[1] + 1);
      if (Settings.get('motionFx') > 0) for (let i = 0; i < 18; i++) { const u = crand(0, 1), x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), z = lerp(a[2], b[2], u); FX.spark(x, y, z, crand(-3, 3), crand(-1, 3), crand(-3, 3), { color: i % 3 ? COL.gold : '#fff', life: crand(0.15, 0.35), grav: 4 }); }
      P.groundCracks(b[0], gy, b[2], 2, 0.9, { cold: true, color: COL.gold, width: 0.02, life: 1.6 }); Sound.say('zanshinBurst'); }
    if (Z.t > 0.5) m.zan = null;
  },

  airTarget(P) {
    let best = null, bd = 4.5; for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn' || e.onGround) continue; const d = Math.hypot(e.x - P.x, e.y - P.y, e.z - P.z); if (d < bd) { bd = d; best = e; } }
    return best;
  },
  orbit(P, m, dt) {
    const at = P.attack, step = { air: [-0.55, 0], air2: [0, 1.75], air3: [1.25, 1.75], airEnd: [0.15, 1.75] }[at && at.key];
    if (step && at.t <= dt * 1.5 && !m.orb) {
      const e = this.airTarget(P); if (e) {
        const c = e.center, a0 = Math.atan2(P.x - c[0], P.z - c[2]), a = a0 + step[1], r = 1.35;
        m.orb = { e, t: 0, x0: P.x, y0: P.y, z0: P.z, x1: c[0] + Math.sin(a) * r, y1: c[1] - 1.0 + step[0], z1: c[2] + Math.cos(a) * r, key: at.key };
        if (step[1]) FX.ghost(P, '#e8f6ff', 0.3, 0.14);
      }
    }
    if (m.orb) {
      const O = m.orb; O.t += dt; const u = Ease.outCubic(clamp01(O.t / 0.08));
      if (!P.attack || P.attack.key !== O.key || !O.e.alive || O.t > 0.12) m.orb = null;
      else { P.x = lerp(O.x0, O.x1, u); P.y = Math.max(lerp(O.y0, O.y1, u), World.groundAt(P.x, P.z, P.y) + 0.05); P.z = lerp(O.z0, O.z1, u); P.vy = Math.max(P.vy, 0); P.faceTo(O.e.x, O.e.z); }
    }
  },
  pin(P, m, dt) {
    const at = P.attack; if (!at || at.key !== 'plummet') { m.pinE = null; return; }
    if (at.t <= dt * 1.5) { let best = null, bd = 2.6; for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn') continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd && e.y < P.y + 0.3) { bd = d; best = e; } } m.pinE = best; m.pinned = false; }
    const e = m.pinE; if (!e || !e.alive) return;
    if (!at.landed) { // over them, and they go down with her, under her blade
      P.x = lerp(P.x, e.x, 0.25); P.z = lerp(P.z, e.z, 0.25);
      if (!e.onGround && at.t > 0.06) { e.y = Math.max(World.groundAt(e.x, e.z, e.y), P.y - 1.15); e.vy = Math.min(e.vy, P.vy); e.vx *= 0.5; e.vz *= 0.5; }
    } else if (!m.pinned) { // the roof takes them: pinned
      m.pinned = true; e.takeHit({ dmg: 10, dir: [0, 0], power: 1.6, kind: 'pierce', y: e.y + 0.4 }); e.freezeFor && e.freezeFor(0.7); e.vx = e.vz = 0;
      P.onHitEnemy(e, 1.6, { stop: 0.08, cut: 4 }, null); FX.burst(e.x, e.y + 0.3, e.z, 18, { dir: [0, 1, 0], spread: 1.2, speed: [3, 9], colors: ['#fff', COL.gold], life: [0.1, 0.35] }); Sound.say('bladeImpale');
    }
  },

  // ── the throws (§8, settled: "I love all 3 a, b and c"; b cut 2026-10-10, the user: "it's not very obvious what is happening and feels like
  // a cheap copy of charged basic lvl 3"): c, the boomerang: held after the string's last cut, the blade spins out through the line and comes
  // home to her hand (its reason: the blade is organic, it goes home, §1). (a, let go and caught, is the long wheel's end, above.)
  // the impale's start: aimed at the one ahead (locked within 10 m, else the nearest in front within 9 m), the carry pointed at them
  // the impale, charged (the user, 2026-10-13: "The thrust attack ... I like it more than anything else we made, just need to make it
  // chargable"): held at speed, she runs on coiled, the hilt back at her hip in both hands, the charge climbing a level every 0.3 s (the first
  // free, each after it IMPALE_COST Weight, no ceiling: CS-219's rule); let go and the thrust goes with it, faster and further, more drills,
  // harder, the blade longer. A tap is the thrust as it was. (It took the Flash's place, js/speed.js removed: "Vee's speed hits are
  // technically rejected? ... we have a whole new attack system for her when she's on the move")
  impalePress(P, mv) { P.leaveMoveState && P.leaveMoveState(); P.state = 'vImpaleCharge'; P.stateT = 0; P.attack = null; P.attackDownAt = -1; P.vic = { L: 0, mv }; P.setRunProc(0.08); },
  stateImpaleCharge(P, dt, mv) {
    const C = P.vic; if (!C) { P.state = 'free'; return; }
    const sp = Math.hypot(P.vx, P.vz), m = Math.hypot(mv[0], mv[1]), keep = Math.max(MV.RUN, sp * Math.exp(-0.6 * dt)); // she keeps her run, a little slower, steered
    if (m > 0.2) { const k = Math.min(1, 6 * dt); P.vx += (mv[0] / m * keep - P.vx) * k; P.vz += (mv[1] / m * keep - P.vz) * k; } else { P.vx *= Math.exp(-0.6 * dt); P.vz *= Math.exp(-0.6 * dt); }
    if (sp > 1) P.yaw += wrapAngle(Math.atan2(P.vx, P.vz) - P.yaw) * Math.min(1, 10 * dt);
    if (P.onGround && sp > 1) P.stride(dt, sp); // (her steps, as she runs)
    P.gravity(dt); P.move(dt); if (P.state !== 'vImpaleCharge') return;
    const want = Math.floor(P.stateT * Combat.chargeRate() * Tune.get('chargeSpeed') / 0.3);
    if (want > C.L && (C.L < 1 || Combat.debt >= IMPALE_COST)) {
      if (C.L >= 1) Combat.debt -= IMPALE_COST; C.L++; const L = C.L, h = P.J.haR, gold = L >= 3;
      Sound.say('iaiLevel', { L: Math.min(L, 4) }); FX.star(h.x, h.y, h.z, 0.4 + Math.min(L, 6) * 0.15, { color: gold ? COL.gold : '#fff', life: 0.25 });
      FX.ring(P.x, P.y + 0.05, P.z, 1.8, 0.2, { color: gold ? COL.gold : '#cfefff', life: 0.22, thick: 0.05, ground: true, ease: 'inCubic' });
      if (L >= 2) HUD.notes.push({ text: `THRUST · LEVEL ${L} · −${IMPALE_COST * (L - 1)} WEIGHT`, t: 0, color: gold ? COL.gold : '#e8f6ff' });
    }
    if (C.L && chance(dt * 22 * C.L)) { const t = P.J.tip; FX.spark(t.x, t.y, t.z, crand(-1, 1), crand(0.5, 2), crand(-1, 1), { color: C.L >= 3 ? COL.gold : '#dff8ff', life: 0.18, grav: 2 }); }
    if (!Input.held('attack') || !P.onGround) { const L = P.stateT < 0.15 ? 0 : C.L; P.vic = null; this.startImpale(P, mv, L); }
  },
  // the coil over her running legs: the impale's first key, its arms and the blade (longer with each level)
  impaleCoil(P, p) {
    const K0 = A.vImpale.keys[0].p, q = this.coilQ || (this.coilQ = {}), C = P.vic, w = clamp01(P.stateT / 0.08);
    for (const c of ['lean', 'cYaw', 'hdP', 'hdY', 'rR', 'aR', 'yR', 'bY', 'bP', 'bR', 'rL', 'aL', 'yL', 'grip']) q[c] = K0[c];
    q.yaw = K0.yaw * 0.5; q.bK = 1 + 0.1 * Math.min(6, C ? C.L : 0); this.mixPose(p, q, w);
  },
  startImpale(P, mv, L = 0) {
    let e = P.target && P.target.alive && Math.hypot(P.target.x - P.x, P.target.z - P.z) < 10 ? P.target : null;
    if (!e) { let bd = 9; const f0 = Math.sin(P.yaw), f2 = Math.cos(P.yaw); for (const q of Enemies.list) { if (!q.alive || q.state === 'spawn') continue; const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz); if (d < bd && (dx * f0 + dz * f2) / (d || 1) > 0.55) { bd = d; e = q; } } }
    if (e) { const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1, v = Math.max(1.5, Math.hypot(P.vx, P.vz)); P.vx = dx / d * v; P.vz = dz / d * v; }
    P.leaveMoveState && P.leaveMoveState(); P.startAttack('vImpale', mv); this.st(P).impN = 0;
    if (L > 0 && P.attack && P.attack.key === 'vImpale') { // charged: faster and further, more drills, harder
      const d = ATTACKS.vImpale, n = 3 + 2 * L, v = Math.max(Math.hypot(P.vx, P.vz), 13 + 4 * L), sp = Math.hypot(P.vx, P.vz) || 1;
      P.attack.def = Object.assign({}, d, { dmg: d.dmg * (1 + 0.45 * L), range: d.range + 0.8 * Math.min(L, 6), power: d.power + 0.35 * L, rehits: Array.from({ length: n }, (_, i) => 0.17 + i * 0.27 / n), stop: d.stop + 0.01 * Math.min(L, 4) });
      P.vx = P.vx / sp * v; P.vz = P.vz / sp * v; P.impL = L;
      FX.ring(P.x, P.y + 1, P.z, 0.3, 1.2 + 0.3 * Math.min(L, 6), { color: L >= 3 ? COL.gold : '#e8f6ff', life: 0.22, thick: 0.06 }); Cam.kickDir(P.vx / v, 0, P.vz / v, 0.6 + 0.2 * Math.min(L, 5)); Cam.addTrauma(0.1 + 0.05 * Math.min(L, 6));
    } else P.impL = 0;
  },
  // its drilling, every frame it's in them: the blade turns in its line, sparks off the tip in a ring, a hot streak along the steel
  impaleFx(P, m) {
    const at = P.attack; if (at && at.key === 'sFl' && (at.rehitN || 0) !== (m.knN || 0)) { m.knN = at.rehitN; Sound.say('knifeCut', { n: m.knN }); } else if (!at || at.key !== 'sFl') m.knN = 0; // (each of the flurry's cuts its own sound)
    if (!at || at.key !== 'vImpale' || !P.J || !(Settings.get('motionFx') > 0)) return;
    const n = at.rehitN || 0; if (n === (m.impN || 0) || at.t < 0.11) return; m.impN = n;
    const J = P.J, t = J.tip, b = J.bDir; FX.slashLine(J.haR.x, J.haR.y, J.haR.z, t.x, t.y, t.z, { color: '#fff3c8', width: 0.03, life: 0.08 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + n; FX.spark(t.x, t.y, t.z, b.x * 3 + Math.cos(a) * 4, b.y * 3 + Math.sin(a) * 4, b.z * 3 - Math.cos(a) * 4 * b.x, { color: i % 3 ? COL.gold : '#fff', life: 0.18, grav: 2 }); }
    FX.star(t.x, t.y, t.z, 0.4, { color: '#fff', life: 0.09 }); Cam.kickDir(b.x, 0, b.z, 0.12); Sound.say('impaleDrill', { n }); // (its own, the sound session's: FB-508, no shared sounds)
  },
  startThrowC(P) {
    P.state = 'vThrowC'; P.stateT = 0; P.attack = null; P.vGrip = VG.FWD; P.vx *= 0.2; P.vz *= 0.2;
    const f = Cam.forward(_vmA); if (P.target && P.target.alive) P.faceTo(P.target.x, P.target.z); else P.yaw = Math.atan2(f.x, f.z);
    P.vt = { k: 'c', ph: 'throw', t: 0, pos: new THREE.Vector3(), dir: new THREE.Vector3(), o: new THREE.Vector3(), spin: 0, out: new Set(), back: new Set() };
    Sound.say('bladeThrow');
  },
  stateThrowC(P, dt) {
    const T = P.vt; if (!T) { P.state = 'free'; return; } T.t += dt; T.spin += dt * 28;
    if (T.ph === 'throw') { if (T.t >= 0.1) { T.ph = 'fly'; T.t = 0; T.o.copy(P.J.haR); T.pos.copy(T.o); T.dir.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); } }
    else { // out 12 m and home again, spinning, cutting everyone on its line once each way
      const home = P.J.haR, u = this.throwAt(T, home, T.pos);
      const set = u < 0.5 ? T.out : T.back;
      for (const e of Enemies.list) { if (!e.alive || set.has(e) || e.state === 'spawn') continue; const c = e.center; if (Math.hypot(c[0] - T.pos.x, c[2] - T.pos.z) < 1.4 + (e.r || 0.4) && Math.abs(c[1] - T.pos.y) < 1.4) { set.add(e); e.takeHit({ dmg: 12, dir: [T.dir.x, T.dir.z], power: 1.1, kind: 'slash', y: c[1] }); P.onHitEnemy(e, 1.1, { stop: 0.03, cut: 3 }, null); } }
      if (Settings.get('motionFx') > 0 && crand(0, 1) < 0.6) FX.spark(T.pos.x, T.pos.y, T.pos.z, crand(-2, 2), crand(-1, 2), crand(-2, 2), { color: COL.gold, life: 0.2 });
      if (u >= 1) { P.vt = null; P.state = 'free'; P.anim.setProc(procIdle, 0.1); Sound.say('bladeCatch'); FX.star(home.x, home.y, home.z, 0.5, { color: '#fff', life: 0.2 }); }
    }
    P.vx *= Math.exp(-6 * dt); P.vz *= Math.exp(-6 * dt); P.gravity(dt); P.move(dt);
  },
  // where the boomerang is T.t into its flight (from T.o along T.dir, out 12 m and home to her hand): hers, and the partner's copy of it
  // (net.js: the snapshot sends its time, start and line, so the partner's blade flies the same path at any packet rate); returns u, 0 to 1
  throwAt(T, home, out) {
    const D = 0.42, u = clamp01(T.t / (2 * D)), k = u < 0.5 ? Ease.outCubic(u * 2) : 1 - Ease.inCubic((u - 0.5) * 2);
    out.copy(T.o).lerp(home, u).addScaledVector(T.dir, 12 * k); out.y = lerp(T.o.y, home.y, u) + 0.1; return u;
  },
  // the boomerang's body (the pose hook): the throw's whip, her reach after it
  throwPose(P, p) {
    const T = P.vt; if (!T) return;
    if (T.ph === 'throw') this.mixPose(p, { hy: -0.1, lean: d2r(18), yaw: d2r(20), cYaw: d2r(24), rR: 0.6, aR: d2r(lerp(120, 8, clamp01(T.t / 0.1))), yR: lerp(0.1, -0.12, clamp01(T.t / 0.1)), bY: 0, bP: 0, grip: 0, rL: 0.3, aL: -d2r(110), yL: -0.3, fRz: 0.4, fLz: -0.38, fRx: 0.15, fLx: -0.15 }, 1);
    else if (T.ph === 'fly') this.mixPose(p, { hy: -0.12, lean: d2r(14), rR: 0.56, aR: d2r(6), yR: -0.16, grip: 0, rL: 0.3, aL: -d2r(110), yL: -0.32 }, 1);
  },

  // ── what's in her hands and at her hip, every frame (her definition's render hook): the scabbard on her left hip always; the sword in it
  // (its hilt out of the mouth) when sheathed, else in her hands ──
  // the ink, every frame (render): the blade's stroke while a cut it covers runs (air: her air string, the plunge, the wheel in the air; all:
  // every cut), the white smear hidden under it; her body's own stroke along an orbit's step round the target
  ink(P) {
    const mode = this.on(P) ? 'air' : 'off', m = this.st(P), J = P.J; if (!J) return; // (in the air: the pass's pick, live 2026-10-17)
    if (mode === 'off' || !(Settings.get('motionFx') > 0)) { if (m.inkB) m.inkB.mesh.visible = m.inkS.mesh.visible = false; return; }
    if (!m.inkB) { m.inkB = new VInk(0.32, 34); m.inkS = new VInk(0.32, 24); }
    const cutting = P.state === 'attack' || P.state === 'wheel' || P.state === 'wheelCharge' || P.state === 'vThrowC', air = !P.onGround || (P.attack && (AIR_STRING.includes(P.attack.key) || P.attack.key === 'plummet'));
    const t = P.time, blade = cutting && (mode === 'all' || air) && P.vGrip !== VG.SHEATH;
    if (blade) { _vmA.copy(J.haR).lerp(J.tip, 0.2); _vmB.copy(J.haR).lerp(J.tip, 1.12); m.inkB.push(_vmA, _vmB, t); // (wider than the blade, a little past its tip: a brush's stroke, not the steel's)
      if (P.smear) P.smear.mesh.visible = false; }
    m.inkB.update(t);
    if (m.orb) { _vmA.copy(J.neck).addScaledVector(J.torsoUp, 0.12); m.inkS.push(J.hip, _vmA, t); }
    m.inkS.update(t);
  },
});
