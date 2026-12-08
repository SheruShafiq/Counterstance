// ─── Counterstance · Vee's motion pass (CS-207, 2026-10-09; the user's sheets, the wife's pages, docs/VEE_MOTION.md) ─────────────────
// The user, 2026-10-09: "Alright let's start building what we can in whatever order you think is best, I want you to extensively review
// every single animation from all sides and prespectives". Everything settled in the info dump that's a pose or a body's motion, laid over
// the shared body (player.js, movement.js, anims.js) through her definition's hooks (`pose`, `render`, `postUpdate`), now
// her live motion system. 2026-10-31: the user asked to redo her poses; the movement family and combat body keys below replace that first pass.
//   the sword at her waist   a scabbard on her left hip, always (§2: "Sheethe has to be on her waist"); the sword in it, or in her hands
//   three grips              sheathed out of a fight, the blade reversed along her forearm in one ("the reverse grip", the wife's page:
//                            "Sword held behind VEE at all times while walking"), forward once she cuts (§9, settled); switched by what's
//                            happening, and by hand on R (§2: "automatic and optional key")
//   the idle ladder          the blade upright by her head, then the sheathe, then standing sheathed, breathing (the wife's idle ①); then
//                            leaning on the sword (her idle ②), her hair, and now and then her dance (the wife's page: "a dance she does all
//                            the time"); hurt, she leans on the sword and breathes hard (§3)
//   walking and running      each grip its own arms (§11: the user's sketches); the faster, the further she leans and the arms reach back
//   the air                  rising long, a float at the top, falling open with the arms up for balance; windmilling arms past the knees'
//                            height, desperate past the deadly one (§11, settled: "the fall that warns"); the landing slide's tuck when
//                            armed (§6); Superman's rise out of a charged jump (§5)
//   the slide                the knee slide in five parts: the tuck, the drop, the ride, the exits, the blade's tip dragging (§6)
//   the dash                 one push and a glide in a sprinter's drive (§5: "All dashes start with a none leg work pose"); the backstep
//                            leaning back as she glides away
//   the dive                 a drop into it, the legs split (the user's sketch), the blade point-down
//   the charged jump         Pitou's coil: a deep squat, knees wide, a hand on the roof, the blade's point stabbed beside her (§7)
// Frames: the hands are placed in the chest's frame round the neck (anims.js); `toChest` turns a point in the world into that frame from the
// last solve, so a hand lands on her scabbard or the roof exactly (one frame late, unseen). Nothing here changes what hits or when.
'use strict';
const a_isStride = (P) => P.anim && (P.anim.proc === mvVeeRun || P.anim.proc === mvVeeWalk) && Math.hypot(P.vx, P.vz) > 1.5; // (System E: a landing over her stride)
const IMPALE_COST = 2; // the charged thrust: Weight a level past the first (the spray's price, player.js SPRAY_COST)

const VM = {
  SHEATHE_AFTER: 5, // calm (s): the reload key's sheathe counts her calm from here
  // she sheathes as soon as she can (FB-1222, 2026-11-04, the user: "she should always try to sheethe her sword as soon as possible, we could
  // initiate alot of her attacks around an unsheething attack"; HQ: "go, as the default, with the old timing removed"): GRACE after her last
  // cut, parry or hit, never while a wind-up is aimed at her; in a fight the quick noto, any press cancelling it on any frame; calm, the slow one
  GRACE: 0.9, NOTO_T: 0.36, NOTO_GAP: 2.5, AIMED: 6,
  REVERSE_AFTER: 1.6, // after her last cut (s), the blade back along her forearm
  // (the animation pass, 2026-10-16; the user: "after a singular one handed parry she switches to two handed unless no combat happens for a
  // good 5-10 seconds, then she goes from a two handed grip to one"): after a parry, both hands on the hilt while the fight goes on
  ONE_HAND_AFTER: 7, // s with no cut, parry or hit, and the two hands go back to one
  THREAT: 14, // m: anyone this close and the blade is out
  DRAW_T: 0.42, SHEATHE_T: 0.92, FLIP_T: 0.24, // (the calm draw and sheathe: VCX's clocks)
  LEAN_AT: 16, HAIR_AT: 34, GOOFY_AT: 52, LADDER: 75, // calm seconds, sheathed: the idle ladder's steps (then round again; the lean once per calm: 2026-10-09, the user: "every like 10 seconds or so an extremely loud screeching sound")
  KNEES: 5.5, DEADLY: 26, // m of fall: where the knees give, where it hurts (GDD 1.5)
};
const VG = { SHEATH: 1, REV: 2, FWD: 3 }; // her grip (Partner reads vGrip from the snapshot)
// ── the coaxial draw and sheathe (Step 2, 2026-12-02; HQ: "believable, zero-clipping coaxial samurai draw & sheathe"). While any of the
// blade is in the saya, it lies on the saya's own line and curve: the sword hand is placed at the koiguchi, back along the saya by what has
// come out (VeeMove.coax), and render lays the steel exactly on the saya's curve from that frame's solve. Her arm (0.54 m) is a little over
// half the blade and grip (1.035 m), so a coaxial clear needs both arms long: the left hand works the saya on its mag-gimbal (saya-biki:
// the mouth tipped up and back, the saya slid ~16 cm back through the gimbal), the chest turns into the draw, the sword shoulder comes
// forward and up, and the hand clears the kissaki high and ahead, a long sword's draw; then one arc down into the carry. The sheathes run
// it backwards: the arc up, the kissaki into the mouth, the slide home, the tsuba seated. Clocks in seconds: the draw's hand onto the tsuka,
// the koiguchi-kiri (the tsuba eased 2.5 cm off the mouth), the kissaki clear; the sheathes' align, seat (and the calm one's slide sound,
// timed to hand into the seat's click)
const VCX = {
  CLEAR: 0.012, LOCK: 0.025, COLLAR: 0.04, REST: 0.12, REACH: 0.955, ENV0: 0.5, // m past the kissaki; the kiri; the left hand on the collar / at rest down the saya; of the arm's length (rig.js soft IK starts at 0.96); the help at the kiri
  HILT: 0.16, HILT_UP: 0.021, // the sword hand at rest sheathed: m up the tsuka from the koiguchi (mid-tsuka, toward her middle; the draw's own grip at 5.5), the wrist over it
  // standing and walking sheathed, the saya settled in her obi (VeeMove.hip): its tail swung out and back, the tsuka across the front of her
  // belt toward her middle (out: the hilt's sideways lean, of the forward; the tail ~30° out from straight back, was 10°), a little flatter,
  // the mouth 8 cm in and 6.5 cm forward (ahead of the trousers' thigh); eased in and out at `rate` (a draw, a run or a cut lets it go). At
  // the run's angle the guard sat 20 cm left of her middle, 53 cm from her right shoulder: the arm went straight across her, the elbow at
  // her navel (2026-12-02). Now the hand rests ~6 cm left of her middle at the belt, the elbow out at her waist, bent ~47°
  SAYA_REST: { out: 0.4, flat: d2r(4), lat: 0.08, fw: 0.065, rate: 9 },
  // Beat 3: sprinting the saya rides tighter in and flatter on her left hip, the tsuka in reach of both hands at her belt; in the rush it
  // streams straight back along the hip line, a fin (out: of the tail's sideways lean taken away; flat: rad nearer level)
  SAYA_SPRINT: { lat: 0.035, fw: 0.045, flat: d2r(16), upDrop: 0.065, outRush: 0.7, flatRush: d2r(14), rate: 10 }, // (upDrop: the mouth down to her belt, m, the tsuka clear of her ribs)
  BIKI: { tilt: d2r(15), turn: d2r(4), fwd: -d2r(11), pull: 0.165 }, // the saya at the clear: the mouth tipped up, a little inward and back, slid back through the gimbal
  BODY: { cYaw: d2r(16), shRF: 0.05, sR: 0.02, sL: -0.039 }, // the chest turned into it, the sword shoulder forward and up, the saya's shoulder down
  KICK: { tilt: d2r(9), pull: 0.045 }, // the iai's saya-biki: a kick of the mag-gimbal as the blade leaves at a cut's speed
  draw: { grip: 0.09, kiri: 0.125, clear: 0.27 }, sheathe: { align: 0.24, seat: 0.74, slide: 0.28 }, noto: { align: 0.11, seat: 0.3 },
};
const vRotT = (v, w, th) => { if (!th) return v; const k = w.x * v.x + w.y * v.y + w.z * v.z, x = w.x - v.x * k, y = w.y - v.y * k, z = w.z - v.z * k, l = Math.hypot(x, y, z); if (l < 1e-6) return v; const c = Math.cos(th), s = Math.sin(th) / l; return v.set(v.x * c + x * s, v.y * c + y * s, v.z * c + z * s).normalize(); }; // v turned toward w by th
// a layer of only the channels it names (PD fills every channel from the base pose: mixed whole, an arm layer froze her legs)
const vLayer = (o) => { const q = PD(o), r = {}; for (const k in o) r[k] = q[k]; return r; };
// arm layers, degrees (anims.js channels); the hands that rest on something are placed by toChest instead
const VA = {
  // the reversed blade along the back of her forearm, standing up behind her elbow (the wife: "Load of the sword being carried by forearm
  // muscles and triceps"): the hand low at her right hip, the elbow a little out
  rev: vLayer({ rR: 0.18, aR: 104, yR: -0.56, bY: 164, bP: 54, bR: 90, eR: -18, grip: 0 }),
  // forward, between a cut and the flip back (REVERSE_AFTER): the blade low and ahead of her right hip, the point down toward the roof (2B's
  // lowered blade). It had fallen to the reversed arm's layer with the blade forward: the blade lay back along the forearm, the wrist turned
  // past what a wrist does (the arm audit, 2026-10-09)
  fwd: vLayer({ rR: 0.34, aR: 36, yR: -0.5, bY: 14, bP: -24, bR: 0, eR: 0, grip: 0 }),
  // two hands (the pass, after a parry): the hilt at her navel a little right of centre, both hands on it, the point up at a throat's height
  two: vLayer({ rR: 0.3, aR: 12, yR: -0.42, bY: 2, bP: 22, bR: 0, eR: 0, grip: 1 }),
  // sheathed: her right arm loose at her side
  loose: vLayer({ rR: 0.1, aR: 96, yR: -0.62, bY: 20, bP: -60, bR: 0, grip: 0 }),
  // the wife's idle ②, leaning back on the sword, its point on the roof ahead of her right foot
  lean: vLayer({ hy: -0.06, hx: 0.03, lean: -9, yaw: 8, cYaw: -4, roll: -3, pR: 5, hdP: 14, rR: 0.4, aR: 36, yR: -0.6, bY: 26, bP: -82, bR: 0, grip: 0, eR: 0, fRx: 0.15, fRz: 0.08, fLx: -0.13, fLz: -0.1, fRa: 10, fLa: -12 }),
};
// ── the six-cut string (§8, settled 2026-10-09: "Yeah 6 cut string is perfectly fine by me, I hated how basic and one way our basic string
// was"): each cut its own fixed length (§1, B2: "the length is authored, never chosen"): 1 the draw and 2 the return at katana length; 3 the
// flurry, the blade shrunk to a knife, five quick cuts close in (Octaslash's idea); 4 the thrust, the blade growing long as it goes out (Sephiroth's
// Skewer and Pierce); 5 the wheel at full length, and at the end of the turn she lets the hilt go, the blade turns once round her hand, caught
// (throw a); 6 the fall, back at katana length. Reach is gameplay: each cut's sector is its blade's length. ──
// the hand on the scabbard: its elbow back along her side, a little out (the chest's frame, [right, up, forward]). eL −60° had tucked it into
// her waist (the arm audit, 2026-10-09: 7 cm from her spine); straight out, it read as a hand on her hip from behind (2026-10-09, earlier)
const VE_PIN = [-0.3, -0.35, -0.88], K_RUM = 0.036; // (K_RUM: the coil's overload rumble on the camera, m)
// value noise, -1..1: a fresh random level every 1/f s, eased between (the overload's shudder: jagged, never a sine's sway; deterministic in t)
const vnz = (t, f, sd) => { const x = t * f, i = Math.floor(x), u = x - i, h = (k) => { const v = Math.sin(k * 127.1 + sd * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }, e = u * u * (3 - 2 * u); return h(i) + (h(i + 1) - h(i)) * e; };
const COIL_KEYS = ['hx', 'hy', 'hz', 'lean', 'cLean', 'roll', 'yaw', 'cYaw', 'hdP', 'hdY', 'fRx', 'fRz', 'fRy', 'fLx', 'fLz', 'fLy', 'fRa', 'fLa', 'kR', 'kL', 'tR', 'tL', 'rR', 'aR', 'yR', 'eR', 'rL', 'aL', 'yL', 'eL', 'bY', 'bP', 'bR', 'grip']; // (the coil's pose, carried into the release: System E round 2)
// the charge's load, round 7 DRAFTS (VeeMove.CL): dev only, Shipped the default; nothing a player sees changes
if (typeof Variant !== 'undefined') Variant.defs.chargeLoad = { dev: true, def: 'shipped', name: 'Charge load (round 7 draft)', short: 'Charge load', group: 'vee',
  opts: [['shipped', 'Shipped', 'the charged jump and the sprint charge as they are'], ['coil', 'A Coil', 'DRAFT: the body sinks and winds stage by stage, the torso an arrow along the line, the free hand clawing'],
    ['catapult', 'B Catapult', 'DRAFT: no hand down, a wide staggered base, the chest wound against the hips, the arm cocked back'], ['pounce', 'C Pounce', 'DRAFT: a low three- or four-point set, the chest up at the target, the elbows bent']] };
const CL_LIN = new Set(['hy', 'hz', 'fRx', 'fRz', 'fLx', 'fLz', 'tR', 'tL']); // (the draft tables' metres and plain numbers; the rest degrees)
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
const _veA = new THREE.Vector3(), _veB = new THREE.Vector3(), _veC = new THREE.Vector3(), _veD = new THREE.Vector3(); // (elbowTo's own: it runs between a hip() and the use of its result)
const _vbU = new THREE.Vector3(), _vbR = new THREE.Vector3(), _vbF = new THREE.Vector3(), _vbG = new THREE.Vector3(), _vbM = new THREE.Vector3(); // (biki's own)
const _vcJ0 = newJoints(), _vcJ1 = newJoints(), _vcC = new THREE.Vector3(), _vcL = new THREE.Vector3(), _vcD = new THREE.Vector3(), _vcS = new THREE.Vector3(), _vcM = new THREE.Vector3(), _vcY = new THREE.Vector3(),
  _vcX = new THREE.Vector3(), _vcH = new THREE.Vector3(), _vcB = new THREE.Vector3(), _vcK = new THREE.Vector3(), _vcQ = new THREE.Vector3(), _vcW = new THREE.Vector3(), _vcLt = new THREE.Vector3(), _vcX2 = new THREE.Vector3(); // (coax's own)
const _vkQ = new THREE.Quaternion(), _vkE = new THREE.Euler(), _vkO = new THREE.Vector3(), _vkR = new THREE.Vector3(), _vkL = new THREE.Vector3(), _vkU = new THREE.Vector3(), _vkF = new THREE.Vector3(); // (the brake's own)
const _vmH = new THREE.Vector3(), _vmP0 = [0, 0, 0], _vmP1 = [0, 0, 0], _vmP2 = [0, 0, 0], _vmP3 = [0, 0, 0], _vmA = new THREE.Vector3(), _vmB = new THREE.Vector3(), _vmM = new THREE.Matrix4(), _vmX = new THREE.Vector3(), _vmY = new THREE.Vector3(), _vmZ = new THREE.Vector3(), _vmO = [0, 0, 0];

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

// 2026-10-31: "redo all her poses make her movement look cool and fun". One movement family, live.
// The approved skim's fixed arm targets; per-actor scratch carries its gait and blend.
const V_SPRINT = { loose: { rR: 0.17, aR: d2r(100), yR: -0.6, grip: 0 }, free: { rL: 0.22, aL: d2r(-60), yL: -0.42 }, elbow: [1, -0.3, 0.25],
  drawn: { rL: Math.hypot(0.08, 0.16), aL: Math.atan2(-0.16, 0.08), yL: lerp(-0.48, -0.06, 0.5), rR: 0.36, aR: d2r(150), yR: -0.56, bY: d2r(180), bP: d2r(-28), bR: d2r(90), eR: d2r(20) } };
const _veeTorso = newJoints();
// (sheathed, standing and walking: the right elbow out by her waist and down, so the forearm comes forward and across at the belt to the
// tsuka and never under her chest (2026-12-02); running sheathed, the arm swings at her side, the elbow back)
const _VEE_POLES = { sheath: { poleR: [0.9, -1, -0.2], poleL: [-0.45, -1, -0.62] }, sheathRun: { poleR: [0.36, -1, -0.58], poleL: [-0.42, -1, -0.66] },
  fwd: { poleR: [0.6, -1, -0.45], poleL: [-0.45, -1, -0.62] }, rev: { poleR: [0.55, -1, -0.35], poleL: [-0.45, -1, -0.62] } };
// Beat 1 walk (live by default so the user can test in prod; toggleable via VeeMove.setWalkV2(false) or window.VEE_WALK_V2 = false).
globalThis.VEE_WALK_V2 = globalThis.VEE_WALK_V2 !== false;
// Beat 1 idle (2026-12-02; the user: "I love the walk ... I am not a fan of her idle standing though, it looks weirdly hunched and ruins
// the walk's elegance every time she stops walking"). With the walk on, standing keeps the walk's body: its two-segment spine (pelvis
// tipped a little forward, the lumbar near upright, the chest open over it), the flat stiletto boots, the same carries. A narrow
// contrapposto: the left (back) foot bears the weight on a near-straight knee, the right a hand ahead, turned out, its knee soft; the
// free hip ~3° low, the ribs answering it. The hips' height is solved from the planted boots each tick (never past a straight knee).
const VEE_IDLE = {
  spine: { pelvisPitch: 0.1, lumbarPitch: 0.028, lumbarRoll: 0, lumbarYaw: 0, chestPitch: -0.072, chestRoll: -0.04, chestYaw: 0.02, headRoll: -0.018, shRF: -0.006, shLF: -0.006 },
  // [x right, z ahead, turn out] of each ankle in her root frame: right (front), left (back, the weight)
  sheath: [[0.052, 0.068, d2r(9)], [-0.062, -0.052, -d2r(7)]], drawn: [[0.062, 0.078, d2r(8)], [-0.068, -0.056, -d2r(8)]],
  kneeBack: d2r(6.5), kneeFront: d2r(14), kneeMin: d2r(4), steps: [0.28, 0.22], hyNom: -0.055, breathHz: 1 / 4.2,
  pose: { hx: -0.021, hz: 0.012, pR: -d2r(2.6), roll: d2r(1.4), yaw: d2r(7), cYaw: -d2r(4.5), hdP: 0.035 }, // (the stand's body at rest (idleTall); the stop rises into it: brakeBody)
};
// The stride's footfalls (2026-12-04, the user: "a bit too fluid and smoooth, it looks like she's skating across the field"). Each footfall
// of a run or a sprint: the hips' give (m) and the beat they hang back before the push (m), caught in `hit` s, the chest's jolt (rad). swing:
// the heel up behind her, the knee whipped through and held high, the boot driven down into the strike ([phase, reach, lift, toe],
// VEE_RUN.swing's ends)
const VEE_STEP = {
  hit: 0.038, give: 0.022, lag: 0.01, jolt: d2r(3),
  swing: [[0, -0.436, 0, 0.69], [0.12, -0.5, 0.1, 0.88], [0.25, -0.43, 0.28, 1.02], [0.38, -0.26, 0.37, 0.7], [0.52, 0.06, 0.32, 0.2],
    [0.66, 0.36, 0.3, -0.08], [0.8, 0.53, 0.235, -0.15], [0.92, 0.62, 0.105, 0], [1, 0.619, 0, 0.13]],
  // a footfall `t` s after the strike: caught by T, let go by 3 T (1 at its peak)
  pulse: (t, T) => (t > 0 ? (t / T * Math.exp(1 - t / T)) ** 2 : 0),
};
// The rush's (moves.js VEE_ULTRA; the user: "machine punching through the ground"): the same footfall, caught in a frame and gone in three,
// and the leg a piston. swing: the boot's reach and toe; its lift is the stroke: off the toe-off the heel snaps up behind her and folds
// under the hip (up `lift` m by `up` of the swing, fastest at the start: a leg left long behind her read as a split), cocked there until
// `cock`, then driven down faster and faster (the power `drive`), hitting the ground at its fastest. mark: the least time (s) between two
// strikes' full tarmac marks (VeeMove.supersonicFx)
const VEE_PISTON = {
  hit: 0.015, give: 0.02, lag: 0.012, jolt: d2r(2.2), lift: 0.42, up: 0.24, cock: 0.64, drive: 1.8, blend: 0.1, mark: 0.27,
  swing: [[0, -0.436, 0.69], [0.06, -0.5, 1.05], [0.16, -0.36, 1.35], [0.3, -0.06, 1.1], [0.46, 0.3, 0.45], [0.64, 0.56, 0], [0.84, 0.69, -0.05], [1, 0.619, 0.13]],
  stroke(u) { return this.lift * (u < this.up ? Math.sin(Math.PI / 2 * u / this.up) : u < this.cock ? 1 : 1 - ((u - this.cock) / (1 - this.cock)) ** this.drive); },
};
const VEE_IDLE_KEYS = Object.keys(VEE_IDLE.spine);
const VEE_IDLE_BLEND = ['hx', 'hz', 'yaw', 'lean', 'roll', 'cYaw', 'cLean', 'hdP', 'hdY', 'pR', 'sR', 'sL', 'rR', 'aR', 'yR', 'rL', 'aL', 'yL', 'bY', 'bP', 'bR', 'grip', 'eR', 'eL'];
const veeLegReach = (b, knee) => Math.sqrt(b.th * b.th + b.sh * b.sh + 2 * b.th * b.sh * Math.cos(knee));
const VeeMove = {
  on(e) { return !!e && e.hero === 'vee' && e === Player; }, // (her plain behaviour since 2026-10-17, FB-938: the motion pass and the animation pass live)
  st(e) { return e.vm || (e.vm = { calm: 0, lastCut: -9, tr: null, ladder: 0, act: null, acts: 0, wasState: '', exit: null, apex: 0, wind: 0, dashIn: false, slideIn: 0, breath: 0, sparkT: 0, w: { idle: 0, loco: 0, air: 0 } }); },
  setWalkV2(on) { globalThis.VEE_WALK_V2 = !!on; },
  walkEligible(e) {
    if (!globalThis.VEE_WALK_V2 || !this.on(e) || e.state !== 'free' || !e.onGround ||
        e.sprint || e.rush || e.rushCharge > 0 || e.guarding || e.jumpCharging() || e.vm?.loadL || e.vm?.story) return false;
    const speed = Math.hypot(e.vx, e.vz);
    if (e.vm?.walk?.active && e.vm.walk.pv && e.anim.proc === mvVeeWalk) return true; // (System C's pivot: through the reversal's slow frames)
    return speed > 0.8 && speed < (e.anim.proc === mvVeeWalk ? 2.45 : 2.2);
  },
  // Beat 3: one stride from the jog through the sprint, the brake-skid and its coil, the launch and the extreme speeds (no speed ceiling);
  // the standing blocks' load (loadL) and a charged jump keep their own poses
  runEligible(e) {
    if (!globalThis.VEE_WALK_V2 || !this.on(e) || (e.state !== 'free' && e.state !== 'launch') || !e.onGround ||
        e.guarding || e.jumpCharging() || e.vm?.loadL || e.vm?.story) return false;
    if (this.skidding(e) || (e.vm?.run?.active && e.vm.run.skidK > 0.02)) return true; // (the brake-skid and its coil, down to a standstill, stay hers)
    if (e.vm?.brake) { if ((!e.vm.brake.done || e.vm.brake.rel) && this.brakeLive(e)) return true; this.endBrake(e); } // (System A's brake, down to zero and its recoil)
    if (this.driveLive(e) && e.vm.drive.kind !== 'walk') return true; // (System B's drive start, from her first frame of it: never the walk's stride on the way; out of the walk the run takes her when it always has)
    const speed = Math.hypot(e.vx, e.vz);
    return speed >= (e.anim.proc === mvVeeRun ? 2.2 : 2.45);
  },
  // Mid-sprint charge: Iansan-style Running Overdrive locked in (zero momentum kill while holding Shift mid-sprint)
  skidding() {
    return false;
  },
  overCharging(e) {
    return !!e && e.hero === 'vee' && !!globalThis.VEE_WALK_V2 && e.sprint && e.coilT >= MV.RUSH_TAP && e.state === 'free' && e.onGround;
  },
  runState(e) {
    const m = this.st(e), now = e.time, speed = Math.hypot(e.vx, e.vz), hd = Math.atan2(e.vx, e.vz);
    if (!m.run?.active) {
      const rear = e.anim.pose.fRz < e.anim.pose.fLz ? 0 : 1;
      const burst = e.state === 'launch'; // (out of the blocks: the front boot comes straight down, the back one is already driving)
      m.run = { active: true, phHold: m.drive?.kind === 'idle', phase: m.drive?.pv ? (m.drive.outside === 'R' ? 0.17 : 0.67) : (burst ? 0.32 : 0.17) + rear * 0.5, // (a pivot start: the stride's clock set so its outside boot is the one down)
         blend: burst ? VEE_PISTON.blend : mvVeeRun.blend, last: now, age: 0, hd, turn: 0, straight: 1, speed, keys: [], events: [], stepN: 0, beat: 0, gear: 0, fanT: 0,
        from: copyPose(e.anim.procFrom), spineFrom: now - (m.lastVee?.t ?? -9) <= 0.06 ? { ...m.lastVee } : null, drawn: e.vGrip === VG.SHEATH ? 0 : 1,
        feet: ['R', 'L'].map(side => ({ side, down: null, yaw: e.J['boot' + side]?.yaw ?? e.yaw - e.anim.procFrom['f' + side + 'a'],
          flat: new V3(), ankle: new V3(), departure: new V3(), touchPos: new V3(), offPos: new V3(), touchAt: -9, offAt: -9 })) };
    }
    const w = m.run;
    w.dt = clamp(now - w.last, 0, 0.05); w.last = now; w.age += w.dt;
    this.brakeTick(e, m, w, speed, now);
    const U = VEE_ULTRA;
    // (the heading only while she moves: in the coil, standing, it is her facing)
    if (w.dt > 0) w.turn = damp(w.turn, speed > 0.6 ? wrapAngle(hd - w.hd) / w.dt : 0, 20, w.dt);
    w.hd = speed > 0.6 ? hd : e.yaw; w.speed = speed;
    const R = VEE_RUN, k = sstep(2.2, MV.RUN, speed);
    w.rate = R.hz * lerp(R.rateJog, 1, k);
    w.duty = lerp(R.dutyJog, R.travel * R.hz / MV.RUN, k);
    w.travel = R.travel; w.grav = R.grav;
    const F = VEE_FAST, launch = e.state === 'launch', on = e.sprint || e.rush || launch, skid = this.skidding(e), ovCh = this.overCharging(e);
    const spT = on ? 1 : speed > MV.RUN + 0.05 ? sstep(MV.RUN, MV.SPRINT, speed) : 0;
    const hiT = skid ? 0 : Math.max(sstep(11.4, 19.5, speed), launch ? 0.55 : 0), ovT = skid ? 0 : sstep(21, 34, speed);
    const buT = m.burst ? 1 - Ease.inQuad(clamp01(m.burst.t / 0.3)) : 0;
    const ease = (key, to, rate) => { const x = w[key] === undefined ? to : damp(w[key], to, rate, w.dt); w[key] = Math.abs(x - to) < 1e-4 && to === 0 ? 0 : x; };
    ease('spK', spT, 6); ease('hiK', hiT, hiT > (w.hiK || 0) ? 10 : 5); ease('ovK', ovT, 4); ease('burstK', buT, 18);
    ease('ovChargeK', ovCh ? clamp01(0.35 + 0.65 * (e.rushCharge || 0)) : 0, 12);
    if (skid) {
      if (w.skidAt === undefined) { w.skidAt = e.coilT; w.skidFrom = w.skidK || 0; }
      // Snappy 75 ms stiletto heel-plant Anchor-Snap
      w.skidK = lerp(w.skidFrom, 1, sstep(0, 0.075, e.coilT - w.skidAt));
    } else { if (w.skidAt !== undefined && w.skidK > 0.5) w.phase = Math.floor(w.phase); w.skidAt = undefined; ease('skidK', 0, 16); }
    ease('lockK', skid ? 1 - sstep(0.9, 2.2, speed) : 0, 14); ease('coilK', skid ? clamp01(e.rushCharge) : 0, 12);
    w.fxK = e.rush || launch ? 1 : 0;
    w.beat = (w.stepN || 0) % 3;
    if (w.spK + w.hiK + w.ovK + w.burstK > 0) {
      const gS = Math.min(w.spK, sstep(MV.RUN, MV.SPRINT, speed)), hi = w.hiK, ov = w.ovK;
      w.rate = lerp(lerp(w.rate, F.rate, gS), lerp(U.rate[0], U.rate[1], ov) + U.rateUp * Math.log2(Math.max(1, speed / 34)), hi);
      w.travel = lerp(lerp(R.travel, F.travel, gS), lerp(U.travel[0], U.travel[1], ov), hi);
      w.duty = lerp(w.duty, clamp(w.travel * w.rate / Math.max(speed, 0.5), 0.055, 0.4), Math.max(gS, hi));
      w.grav = 9.81 * lerp(lerp(F.grav[0], F.grav[1], w.spK), U.grav, hi);
    }
    w.straight = damp(w.straight, 1 / (1 + 0.36 * Math.abs(w.turn) + 2.5 * Math.abs(wrapAngle(e.yaw - w.hd))), 20, w.dt);
    w.reach = speed * w.duty / (w.rate * w.travel * (e.scale || 1)) * lerp(0.42, 1, w.straight);
    w.drawn = damp(w.drawn, e.vGrip === VG.SHEATH ? 0 : 1, 15, w.dt);
    this.cutTick(e, m, w, speed);
    this.driveTick(e, m, w, speed);
    if (w.phHold) { if (speed >= 2.45) w.phHold = false; return w; } // (a start from standing: the stride's clock starts where the jog's always has, at 2.45 m/s, so from there it is today's run)
    w.phase += w.dt * w.rate * (1 - Math.max(w.skidK, e.vm?.brake?.rel ? 0 : w.bk || 0)) * (w.cR || 1); // (held still under a brake, running again the frame it lets go: brakeTick; warped by the cut: cutTick)
    return w;
  },
  walkState(e) {
    const m = this.st(e), now = e.time;
    if (!m.walk?.active) {
      const rear = e.anim.pose.fRz < e.anim.pose.fLz ? 0 : 1;
      let phase = 0.31 - rear * 0.5;
      if (m.run?.active) { // (System C's downshift: the walk's clock taken from the jog's feet, the boot it stands on at its place in a walk's stance; it
        // had stood the jog's lifting back boot down 43 cm behind her, dragged it 17 cm and popped the hips 5.8 cm as it let go)
        const sp = Math.hypot(e.vx, e.vz), D = sp > 0.3 ? [e.vx / sp, e.vz / sp] : [Math.sin(e.yaw), Math.cos(e.yaw)];
        const z = (k) => { const f = e.J['ft' + k]; return (f.x - e.x) * D[0] + (f.z - e.z) * D[1]; };
        const dn = m.run.feet.find((q) => q.down), k = dn ? dn.side : z('R') >= z('L') ? 'R' : 'L', reach = 0.5 * VEE_WALK_DUTY * MV.WALK / VEE_WALK_HZ;
        phase = (dn ? clamp((reach - z(k)) / (2 * reach), 0.05, 0.92) : 0) * VEE_WALK_DUTY - (k === 'L' ? 0.5 : 0);
      }
      m.walk = { active: true, phase, last: now, keys: [0, 0], correction: 0, events: [{ type: 'settle', side: 'L', tick: Math.round(now * 120), load: 0.6 }],
        fromRun: m.run?.active ? copyPose(e.anim.procFrom) : null,
        feet: ['R', 'L'].map(side => ({ start: new V3(), flat: new V3(), goal: new V3(), ankle: new V3(), side, down: null, band: '' })) };
    }
    const w = m.walk;
    w.dt = clamp(now - w.last, 0, 0.05); w.last = now; w.age = (w.age || 0) + w.dt;
    const speed = Math.hypot(e.vx, e.vz);
    // (how fast her heading turns, rad/s, eased: the landing's look-ahead shortens with it, walkLanding)
    if (speed > 0.3) { const hd = Math.atan2(e.vx, e.vz), yr = w.hd === undefined || w.dt <= 0 ? 0 : wrapAngle(hd - w.hd) / w.dt; w.hd = hd; w.turn = (w.turn || 0) + (yr - (w.turn || 0)) * (1 - Math.exp(-20 * w.dt)); }
    w.rate = VEE_WALK_HZ * clamp(speed / MV.WALK, 0.62, 1.24);
    const C = this.WALKT;
    // (System C's start: out of the stand, the clock held while the weight goes over the standing boot, made up by T)
    if (w.st === undefined) { const L = m.lastVee, c0 = veeCycle(w.phase), c1 = veeCycle(w.phase + 0.5);
      // (the boot she stands on: the other one steps first, the one up or nearest its toe-off; round 1 had them the wrong way round, so her
      // hips went out over the stepping boot)
      const step = c0 >= VEE_WALK_DUTY ? 'R' : c1 >= VEE_WALK_DUTY ? 'L' : c0 > c1 ? 'R' : 'L';
      w.st = L && L.idle && now - L.t <= 0.06 ? { t: 0, o: 0, d: C.start.hold * w.rate, stance: step === 'R' ? 'L' : 'R', step, cloth: false, heel: false, c: step === 'R' ? c0 : c1 } : null; }
    let off = 0;
    if (w.st) { const S = w.st; S.t += w.dt;
      if (S.out == null && (e.parryWin > 0 || e.guarding || e.anim.overlay)) S.out = S.t; // (an action over the walk: the start eased out over 0.1 s, its clock made up as it goes)
      S.fade = S.out == null ? 1 : 1 - sstep(S.out, S.out + 0.1, S.t);
      const g = (S.t < C.start.hold ? S.t / C.start.hold : 1 - sstep(C.start.hold, C.start.T, S.t)) * S.fade, o = -S.d * g; off = o - S.o; S.o = o;
      if (!S.cloth && S.t >= C.start.hold * 0.5 && S.out == null && e === Player) { S.cloth = true; Sound.say('stepCloth', { pan: 0, k: 0.85, sp: speed }); }
      if (!S.swish && S.t >= C.start.hold * 1.1 && S.out == null && e === Player) { S.swish = true; Sound.say('stepClothRun', { pan: S.step === 'R' ? 0.06 : -0.06, k: C.start.swishK, sp: speed }); } // (the trousers' swish as the weight goes across: a whisper under the heel, Neon's round 2)
      { const c = veeCycle(w.phase + (S.step === 'L' ? 0.5 : 0)); // (the first step's heel placed: a clear click on its landing)
        if (!S.heel && c < S.c - 0.5) { S.heel = true; if (S.out == null && e === Player) Sound.say('stepHeelRun', { pan: S.step === 'R' ? 0.08 : -0.08, k: C.start.heelK, sp: speed }); } S.c = c; }
      if (S.t >= C.start.T || S.fade <= 0 || !e.onGround || e.state !== 'free') { off -= S.o; w.st = null; } }
    // (the pivot: the stick thrown back against her path at a walk)
    const mv = e.worldMove(Input.stick()), mag = Math.hypot(mv[0], mv[1]);
    if (!w.pv && w.age > 0.1 && speed > 0.45 && mag > 0.5 && (mv[0] * e.vx + mv[1] * e.vz) / (mag * speed) < C.pivot.dot) {
      const H0 = w.hd0 ?? Math.atan2(e.vx, e.vz), HN = Math.atan2(mv[0], mv[1]); let d = wrapAngle(HN - H0);
      if (Math.abs(d) > d2r(150)) { const sy = wrapAngle(e.yaw - H0); d = (Math.abs(sy) > 0.02 ? Math.sign(sy) : 1) * Math.abs(d); } // (her physics' own way round)
      const c0 = veeCycle(w.phase), c1 = veeCycle(w.phase + 0.5), dn0 = c0 < VEE_WALK_DUTY, dn1 = c1 < VEE_WALK_DUTY;
      const foot = dn0 && dn1 ? (c0 < c1 ? 'R' : 'L') : dn0 ? 'R' : dn1 ? 'L' : (c0 > c1 ? 'R' : 'L'); // (the boot she stands on; in double support the one just landed)
      const r = 1 - (foot === 'R' ? c1 : c0); // (the other boot's way to its landing, of a cycle)
      w.pv = { t: 0, H0, HN, turn: d, s: Math.sign(d) || 1, foot, k: clamp(r / (C.pivot.land * w.rate), 0.5, 2), landed: false, ball: null, y0: 0, fx: false };
      if (w.st) { off -= w.st.o; w.st = null; }
      if (e === Player) for (const nm of ['stepHeel', 'stepHeelRun']) Sound.say(nm, { pan: foot === 'R' ? 0.08 : -0.08, k: C.pivot.plantK, sp: 1.8 }); // (the ball's plant, firm: the heel and its weight)
      const k = C.pivot.hair; e.clothImpulse = [Math.sin(H0) * k, 0, Math.cos(H0) * k, C.pivot.hairK]; // (hairK: dies a little quicker than the stop's, so the outer strands never kick across her collarbone, Neon's round 2)
    }
    if (speed > 0.6 && !w.pv) w.hd0 = Math.atan2(e.vx, e.vz);
    m.walkT = now; // (settleFeet: a stand straight out of the walk is its stop)
    let rk = 1;
    if (w.pv) { const P = w.pv; P.t += w.dt;
      if (P.out == null && (e.parryWin > 0 || e.guarding || e.anim.overlay || (e.anim.clip && !e.anim.done))) P.out = P.t; // (an action over it: eased out over 0.1 s, the heading handed back)
      P.fade = P.out == null ? 1 : 1 - sstep(P.out, P.out + 0.1, P.t);
      if (!P.landed) rk = lerp(1, P.k, P.fade);
      if (!P.fx && P.t >= C.pivot.hold + 0.04 && P.out == null && e === Player) { P.fx = true; Sound.say('stepCloth', { pan: 0, k: 0.8, sp: speed }); }
      if (!P.tw && P.t >= C.pivot.hold + C.pivot.twist && P.out == null && e === Player) { P.tw = true; Sound.say('stepFore', { pan: P.foot === 'R' ? 0.08 : -0.08, k: C.pivot.twistK, sp: 1.8 }); } // (the ball ground round on the concrete: a dry scuff mid-turn)
      if (P.t >= C.pivot.T || P.fade <= 0 || !e.onGround || e.state !== 'free') w.pv = null; }
    w.phase += w.dt * w.rate * rk + off;
    return w;
  },
  // System C's body over the walk's: the start's weight over the standing boot and the hips caught up behind the first step; the pivot's
  // dip, the head leading round, the chest lagging the hips' whip, the lean into the turn
  walkBody(e, w, p, v) {
    const C = this.WALKT;
    if (w.st) { const A = C.start, t = w.st.t, sg = w.st.stance === 'R' ? 1 : -1, f = w.st.fade ?? 1, a = sstep(0, A.hold, t) * (1 - sstep(A.hold + 0.05, 0.3, t)) * f, b = sstep(0, A.hold, t) * (1 - sstep(A.hold, A.hold + 0.22, t)) * f;
      const x = sstep(0, A.hold, t) * (1 - sstep(A.hold + 0.03, A.hold + 0.2, t)) * f; // (the hips over the standing boot, then across onto the first step's heel as it lands)
      p.hx -= sg * A.hx * x; p.pR -= sg * d2r(A.tilt) * x; p.hy -= A.drop * a; /* (hx: + is toward her left, measured) */ p.hz += A.hz * b; v.lumbarPitch += d2r(A.lean) * a; v.chestPitch += d2r(A.chest) * a; if (!e.anim.overlay) p.hdP -= d2r(A.lean + A.chest) * 0.6 * a; }
    if (w.pv) { const A = C.pivot, P = w.pv, t = P.t, f = P.fade ?? 1, E = this.pivE(t), env = sstep(0, 0.06, t) * (1 - sstep(A.whip, A.T, t)) * f;
      p.hy -= A.drop * Math.sin(Math.PI * clamp01(t / (A.T * 0.85))) * f;
      const look = Math.min(d2r(A.head), Math.abs(P.turn) * (1 - E)) * sstep(0, A.hold, t) * (1 - sstep(A.whip, A.T, t)) * f;
      if (!e.anim.overlay) { p.hdY -= P.s * look; p.cYaw -= P.s * d2r(A.lag) * Math.sin(Math.PI * E) * f; } // (an overlay's upper body starts from the drawn one, head turn and all: never added twice)
      p.roll -= P.s * d2r(A.roll) * env; }
  },
  // the walk pivot's turn, 0 -> 1: one sine ease from 2 frames on over ~14 (at most ~20° a frame: Neon's round 1, a composed turn, not a snap)
  pivE(t) { const C = this.WALKT.pivot; return Ease.inOutSine(clamp01((t - C.hold) / (C.whip - C.hold))); },
  // the pivot's standing boot: turned on its ball, the ball where it stands
  walkPivotFoot(e, P, q, s) {
    const B = VEE_BOOT_BALL * s;
    if (!P.ball) { P.ball = new V3(q.flat.x + Math.sin(q.yaw) * B, q.flat.y, q.flat.z + Math.cos(q.yaw) * B); P.y0 = q.yaw; }
    q.yaw = P.y0 + P.turn * 0.75 * this.pivE(P.t);
    q.flat.x = P.ball.x - Math.sin(q.yaw) * B; q.flat.z = P.ball.z - Math.cos(q.yaw) * B;
  },
  // the walk pivot's drawn heading (visYaw): held a beat (the head goes first), whipped round, then the physics' own
  walkVis(e) {
    const m = e.vm, P = m?.walk?.active && m.walk.pv;
    if (!P) { if (m?.wvOff && e.time - m.wvT < 0.15) { const k = 1 - Ease.inOutSine(clamp01((e.time - m.wvT) / 0.12)); if (k > 0) return e.yaw + m.wvOff * k; } return undefined; } // (cut short: handed back over ~7 frames)
    const C = this.WALKT.pivot, E = this.pivE(P.t), v0 = P.H0 + P.turn * E, v1 = P.t <= C.whip ? v0 : v0 + wrapAngle(e.yaw - v0) * sstep(C.whip, C.T * 0.9, P.t), v = P.out == null ? v1 : e.yaw + wrapAngle(v1 - e.yaw) * (P.fade ?? 1);
    m.wvOff = wrapAngle(v - e.yaw); m.wvT = e.time; return v;
  },
  // ── System B: the drive start (2026-12-07, round 2 after Neon's review, scratch/neon_review/starts_r1_2026-12-07.md). Push the stick from
  // standing or out of the walk and she coils on her mark for ~3 frames (the hips sunk and pulled back against the first drift, the hips
  // turned off the push side and the shoulders wound against them, the right hand ripped off the hilt and flung back wide), then explodes:
  // on the acceleration itself the pelvis surges on, the welded back boot drives out to a straight leg, grit and sparks spit back off it,
  // the sound and the camera's snap; two strides rise tall into the jog. More than 65° off her facing she pivots first on the outside boot
  // (welded, the hips and shoulders wound round it into the new line) and drives once she faces it. A dash that latches the sprint lands
  // into a short low catch on its landing; the sprint latched without a dash (touch's full tilt) a gear-change drive. An overlay on the
  // stride (mvVeeRun) for ~0.3 s: the stride's clock and feet are the jog's own, so once it has gone she is in today's run frame for frame;
  // the physics is never touched. Any other input ends it (driveLive).
  // drop/lean/tip: the coil's; hz: the pelvis pulled back in the coil and surged on at the kick (m, root-local); coil: hip yaw, shoulder
  // counter-yaw, shoulder roll (deg); kick: when the push fires (s, on the acceleration); cam: FOV snap (deg), lag-pull (m), the coil's
  // compress (deg, m) and the catch's thump (m)
  DRIVE: { end: 0.1, pivotAt: 65, faceAt: 75, pivotT: 0.065, pvKick: 0.025, pvMin: 0.07, pvZ: 0.05,
    idle: { drop: 0.105, lean: 28, tip: 0.22, hz: [-0.09, 0.06], coil: [18, 24, 7], rise: 0.045, kick: 0.05, T: 0.3, fall: 0.28, I: 0.6, cam: [3, 0.32, -0.7, -0.025, 0] },
    walk: { drop: 0.09, lean: 20, tip: 0.16, hz: [-0.05, 0.05], coil: [12, 16, 5], rise: 0.04, kick: 0.035, T: 0.24, fall: 0.28, I: 0.45, cam: [2, 0.22, -0.5, -0.018, 0] },
    dash: { drop: 0.045, lean: 8, tip: 0.08, hz: [0, 0.04], coil: [12, 16, 6], rise: 0.03, kick: 0, T: 0.22, fall: 0.3, I: 1, cam: [3.2, 0.35, 0, 0, -0.035], flare: [0.5, 25, 0.06, 0.12] },
    gear: { drop: 0.06, lean: 12, tip: 0.1, hz: [-0.03, 0.05], coil: [15, 20, 6], rise: 0.035, kick: 0.015, T: 0.26, fall: 0.3, I: 0.8, cam: [2.6, 0.28, -0.5, -0.015, 0], flare: [0.21, 32, 0.06, 0.13] } }, // (flare: the sprint carry's whip, fastCarry: m out, blade deg, its fade [from, to] s)
  // ── System C: the walk's own start, stop and 180° pivot (2026-12-07; scratch/neon_review/starts_stops_advice_2026-12-06.md 1.1, 1.2,
  // 1.8). Her composed walk, not a small run: quiet (the stiletto's click, the cloth), heavy, no dust and no camera. The start: the stride's
  // clock held ~3 frames while the weight goes over the standing boot (the hips across and down, the back heel peeling), then a deliberate
  // first step, lifted higher, the hips caught up behind it; the clock made up by 0.4 s, so the walk after is today's frame for frame. The
  // stop: the hips dip into the catch and carry on past the feet before they settle, the chest overshoots and recoils once, the hair and
  // cuffs thrown on. The pivot: thrown back at a walk she turns on the ball of the boot she stands on, the head first, the hips whipping
  // round after it (the drawn yaw; physics untouched), the other boot stepping out along the new way on time; the walk never drops out.
  // start: hold (s), the hips across (m), down (m), back (m), the lumbar (°), the first step's lift (×); stop: dip (m), the hips on (m),
  // chest over / back (°), lumbar (°), the hair's throw; pivot: stick against her path, head lead (s), the whip (s), dip (m), head (°),
  // the swing boot's landing (s), roll (°), the chest's lag (°)
  WALKT: { start: { T: 0.45, hold: 0.085, hx: 0.04, tilt: 2.5, drop: 0.03, hz: -0.035, lean: 4, chest: -2, lift: 2.1, heelK: 0.75, swishK: 0.6 },
    stop: { T: 0.55, drop: 0.04, hz: 0.045, over: 4, back: -3.5, lean: 5, hair: 2.4, gap: 0.13, step: [0.19, 0.16], lift: 0.035, close: 0.04, catchK: 1.2 },
    pivot: { T: 0.42, dot: -0.55, hold: 0.03, whip: 0.26, drop: 0.045, head: 65, land: 0.26, roll: 5, lag: 24, hair: 1.7, hairK: 6.5, plantK: 1.2, twist: 0.09, twistK: 1.2 } },
  // ── System D: the cut (2026-12-07; the advice's 1.11). Thrown 55-135° off her path at a run or a sprint (past that it is System A's
  // pivot), she cuts: the boot down (the outside one when it is) bites and skids on ~0.1 s along her line throwing sparks and grit
  // outward, then locks and drives her out of it; the hips drop and the body banks into the corner, the head into the new line and
  // counter-rolled level, the inside shoulder dipped, the hair and cuffs flung outward; the camera tilts into the bank, a light thump on
  // the plant and a little lag on the drive. All of it between an ordinary curve and the pivot by the angle (K) and the speed (I). The
  // physics is the physics' own: only her drawn body, the boot's skid and its effects. Any action, the stick let go (System A's stop) or
  // thrown on round (its pivot) ends it, eased over 0.2 s.
  // lo: the band's start (°, off her path); T: its length (s); out: its ease out (s); drop (m), bank (°), lean (°) by [I 0, 1];
  // head (°, the most the head leads); hroll: the head's counter-roll (of the bank); skid: the plant's slide on along her old line (m) and
  // its time (s); sparks, rate (a second), dust: by I; cam: FOV (°) [I 0, 1], lag (m) [I 0, 1], roll (°); hair: the outward throw
  CUT: { lo: 55, from: 4.5, T: 0.5, out: 0.2, drop: [0.08, 0.14], bank: [13, 24], lean: [6, 14], head: 40, hroll: 0.7, shoulder: 0.06, skid: [0.14, 0.28], skidT: 0.1,
    sparks: [6, 18], rate: [50, 130], dust: [24, 60], cam: [0.7, 1.3, 0.06, 0.13, 0.2], hair: [3.5, 5.5], hairSide: 0.55, hairK: 7, fin: 22, sparkL: 1.8, sparkW: 1.7, grit: [8, 16], gritRate: [70, 140], gritT: 0.14, gritBig: 1.6, gritMid: '#5c5a62', gritR: [0.35, 0.55], roll: [0.15, 0.3], thump: [0.015, 0.02],
    snd: [[1.9, 4.0, 2.2, -1.9], [4.0, 5.1, 1.0, -0.9]], sub: [0.9, 0.1], hand: 0, pref: 0.12, landR: 2, landIn: 0.1, hold: 1.4, inT: 0.12, after: 0.08 }, // pref: the outside boot preferred by this much of a stride; landR: the clock driving the plant down; hold: its stance stretched by; inT: the body's ease in (s); after: held past its toe-off (s); snd: the plant's and the drive's level under the pivot's (dB): [run, sprint, run's and sprint's gain toward a sharp cut]; sub: the plant's stomp, more (run, sprint)
  // ── the moves' context (2026-12-07, the director: "how intensely they happen more smartly and context/speed and ground dependent"):
  // one 0-1 from her speed at the event, 0 at the jog (movement.js MV.RUN 7.2) up to 1 at the sprint (MV.SPRINT 10.5, full from 10.4 so
  // the sprint's own speed is exactly 1 and its moves are frame for frame what passed), smoothstepped between. The starts, stops, 180°
  // pivots and cuts scale their sparks, scars, camera and sound by it; the dust keeps a floor (dust), the sound's level one (snd, -8 dB);
  // a jog's start keeps a slight lean of the drive's pose (pose), no push-off. jog: no skid on a stop (a plain stop: the stride steps
  // out of it and the stand settles her, settleFeet)
  CTX: { jog: 7.2, sprint: 10.4, dust: 0.35, snd: 0.4, pose: 0.3 },
  ctxK(v) { return sstep(this.CTX.jog, this.CTX.sprint, v); },
  ctxDust(k) { return k >= 1 ? 1 : lerp(this.CTX.dust, 1, k); },
  ctxG(k) { return k >= 1 ? 1 : lerp(this.CTX.snd, 1, k); }, // (exactly 1 at the sprint)
  ctxA(k) { return k >= 1 ? [] : [this.ctxG(k)]; }, // (a level for a call that takes one last, left off at the sprint: its call the same)
  // the ground under her (World.surfaceKind): sparks and scars only off a hard floor; none off soft ground (a town's planted 'leaf' and
  // 'pool' beds). Where nothing names it (the playground's concrete) it is hard. The dust stays everywhere (the floor's own colour: FX.matter)
  SOFT: new Set(['leaf', 'pool']),
  ctxHard(x, y, z) { const k = World.surfaceKind?.(x, y, z); return k && this.SOFT.has(k) ? 0 : 1; },
  driveLive(e) {
    const m = this.st(e), d = m.drive, speed = Math.hypot(e.vx, e.vz);
    const ok = e.state === 'free' && e.onGround && !e.guarding && !m.loadL && !m.story && !(e.rushCharge > 0) && !(e.anim.clip && !e.anim.done) && !m.brake && !(e.jumpCharging && e.jumpCharging());
    const mv = e.worldMove(Input.stick()), mag = Math.hypot(mv[0], mv[1]), fresh = e.time - (m.stickLowT ?? -9) < 0.12;
    if (mag < 0.5) m.stickLowT = e.time; // (a start is the stick pushed: held into a wall she stands, as today)
    const gearUp = !!e.sprint && !m.sprintWas; m.sprintWas = !!e.sprint; // (the sprint latched this frame)
    if (d) { if (ok && !e.walkToggle && d.t - (d.t0 || 0) <= d.T && !(d.t > 0.1 && speed < 0.5)) return true; m.drive = null; if (m.run) { m.run.dk = 0; m.run.dkPush = null; } return false; }
    if (!ok || mag < 0.5 || e.walkToggle || e.rush) return false;
    const walk = e.anim.proc === mvVeeWalk; let kind;
    if (e.sprint) { const dash = e.time - (m.dashSeenT ?? -9) < 0.05;
      if (dash && speed >= 9) kind = 'dash'; else if (gearUp && !(e.time - (m.dashSeenT ?? -9) < 0.4) && e.anim.proc === mvVeeRun && speed > 4 && speed < 8.5) kind = 'gear'; else return false; }
    else if (walk && speed < 3.2) kind = 'walk'; else if (!walk && speed < 1 && fresh && e.anim.proc !== mvVeeRun) kind = 'idle'; else return false;
    const D = this.DRIVE[kind], N = speed > 0.3 ? [e.vx / speed, e.vz / speed] : [mv[0] / mag, mv[1] / mag];
    // (from standing more than 65° off her facing: a pivot on the outside boot first; turning right, the left boot is the outside one)
    const off = kind === 'idle' ? wrapAngle(Math.atan2(N[0], N[1]) - e.yaw) : 0, pv = Math.abs(off) > d2r(this.DRIVE.pivotAt);
    const ck = this.ctxK(e.sprint ? this.CTX.sprint : this.CTX.jog); // (from standing or the walk she starts into the jog: 0; the sprint's catch and gear change 1)
    m.drive = { kind, ck, hk: this.ctxHard(e.x, e.y, e.z), P: ck >= 1 ? 1 : lerp(this.CTX.pose, 1, ck), t: 0, t0: pv ? null : 0, T: D.T, I: D.I, N, ph: pv ? 'pivot' : 'load', out: 0, seeded: kind === 'dash' || kind === 'gear', kickT: null, pv, outside: pv ? (off < 0 ? 'L' : 'R') : null, sg: 1 };
    if (m.run) m.run.dk = 0;
    return true;
  },
  // the drive's clock (d.tt, from the coil; a pivot first holds it at 0 till she faces the new line) and the push-off on the acceleration
  cutTick(e, m, w, speed) {
    const C = this.CUT, B = this.BRAKE; let c = m.cut;
    if (c && e.time - c.last > 0.1) { c = m.cut = null; } // (an action had her in between: gone)
    // the stride's clock (only her drawn stride's: the physics never reads it) warped by the cut and paid back after it, so the stride
    // comes out of the corner in today's step
    w.cR = 1;
    if (!c && w.cDebt) { w.cR = 1 + clamp(w.cDebt / (w.rate * 0.18), -0.45, 0.9); if (Math.abs(w.cDebt) < 0.004) w.cDebt = 0; else w.cDebt -= w.dt * w.rate * (w.cR - 1); }
    const ok = e.state === 'free' && e.onGround && !e.guarding && !(e.rushCharge > 0) && !m.loadL && !m.story && !m.brake && !m.drive && !(e.anim.clip && !e.anim.done) && !(e.jumpCharging && e.jumpCharging());
    const mv = e.worldMove(Input.stick()), mag = Math.hypot(mv[0], mv[1]);
    const lp = (side) => veeCycle(w.phase + (side === 'L' ? 0.5 : 0));
    if (!c) {
      w.ck = 0;
      if (!ok || speed < C.from || (w.bkHeldT || 0) < 0.25 || mag < 0.5 || (w.hiK || 0) > 0.5) return;
      const D = [e.vx / speed, e.vz / speed], dot = (mv[0] * D[0] + mv[1] * D[1]) / mag;
      if (dot > Math.cos(d2r(C.lo)) || dot < B.pivotDot) return;
      const d = wrapAngle(Math.atan2(mv[0], mv[1]) - Math.atan2(D[0], D[1])), sg = Math.sign(d) || 1, outside = sg > 0 ? 'R' : 'L';
      // the plant: a boot early in its stance takes it now; else the one that comes down soonest, the outside boot when it is near enough,
      // driven down at twice the stride's rate
      let best = null;
      for (const side of ['R', 'L']) { const p = lp(side), at = p < 0.4 * w.duty ? 0 : 1 - p, sc = at - (side === outside ? C.pref : 0); if (!best || sc < best.sc) best = { side, at, sc }; }
      const foot = best.side, a = best.at;
      if (w.cDebt) w.cDebt = 0;
      c = m.cut = { t: 0, D, N: [mv[0] / mag, mv[1] / mag], s: sg, I: clamp01((speed - C.from) / 6), ck: this.ctxK(Math.max(speed, w.vEv ?? 0)), hk: this.ctxHard(e.x, e.y, e.z), K: lerp(0.45, 1, sstep(d2r(C.lo), d2r(135), Math.abs(d))), foot, outside,
        a, st: a > 0 ? 'land' : 'stance', pP: lp(foot), mS: 1, debt: 0, planted: false, P0: null, SD: null, pt: 0, last: e.time, sparkAcc: 0, dustAcc: 0, out: null, skid: false, bit: false, off: false };
    }
    c.last = e.time; c.t += w.dt; if (!e.anim.onSwitch) e.anim.onSwitch = (fn) => this.cutHandoff(e, fn);
    if (mag > 0.5) { c.N[0] = mv[0] / mag; c.N[1] = mv[1] / mag; }
    const q = w.feet.find((f) => f.side === c.foot), p = lp(c.foot);
    // the clock: down fast, the stance slowed through the corner, then paid back
    if (c.st === 'land' && p < c.pP - 0.5) c.st = 'stance'; // (its clock wrapped: down)
    c.pP = p;
    if (c.st === 'stance' && !c.mSset) { c.mSset = true; c.mS = Math.max(0.35, 1 / C.hold); }
    if (c.st === 'stance' && p >= w.duty) c.st = 'swing';
    w.cR = c.out != null ? 1 : c.st === 'land' ? 1 + (C.landR - 1) * sstep(0, C.landIn, c.t) : c.st === 'stance' ? c.mS : 1; // (the clock eased up to speed: a stride hurried in one frame threw the hips)
    c.debt += w.dt * w.rate * (1 - w.cR);
    if (c.out == null && (!ok || c.t >= C.T || (c.st === 'swing' && c.pt > 0 && c.sw > C.after))) c.out = c.t;
    c.act = damp(c.act ?? 1, ok ? 1 : 0, 22, w.dt); // (an action's own pose takes her: the cut's drop given up to it at once)
    if (c.st === 'swing') c.sw = (c.sw || 0) + w.dt;
    const fade = c.out == null ? 1 : 1 - sstep(c.out, c.out + C.out, c.t);
    w.ck = sstep(0, C.inT, c.t) * fade;
    if (q && !c.planted && q.down && c.st !== 'land' && c.out == null && p < w.duty) {
      c.planted = true; c.P0 = q.flat.clone(); q.weld = true; const v = Math.max(speed, 0.5); c.SD = [e.vx / v, e.vy === undefined ? 0 : 0, e.vz / v]; this.cutPlant(e, c, q); }
    if (c.planted && q) {
      c.pt += w.dt;
      if (c.pt < C.gritT && q.down && c.out == null) { c.gritAcc = (c.gritAcc || 0) + w.dt * lerp(C.gritRate[0], C.gritRate[1], c.I) * c.K * c.ck; const g = Math.floor(c.gritAcc); if (g > 0) { c.gritAcc -= g; this.cutGrit(e, c, e.J['boot' + q.side]?.treadWorld || q.flat, g); } }
      if (q.down && q.weld) {
        const S = lerp(C.skid[0], C.skid[1], c.I) * c.K, u = Ease.outCubic(clamp01(c.pt / C.skidT)); // (the plant skids on along her line, then bites)
        q.flat.x = c.P0.x + c.SD[0] * S * u; q.flat.z = c.P0.z + c.SD[2] * S * u;
        c.skid = c.pt < C.skidT && c.out == null;
        if (c.skid) { this.cutFx(e, c, q, speed, w.dt); if (e === Player && c.ck * c.hk > 0) { const a = e.J['boot' + q.side]?.treadWorld; if (a) this.scarDrag(c, { x: q.flat.x, y: a.y, z: q.flat.z }, (0.03 + 0.02 * c.I) * c.ck, 1 + 1.2 * c.I, c.I); } } // (the heel's scar drawn as it skids)
        else if (!c.bit) { c.bit = true; if (e === Player) Sound.heelScrape(0); const a = c.ck * c.hk > 0 ? e.J['boot' + q.side]?.treadWorld : null; // (no scar at the jog)
          if (a && typeof Impact !== 'undefined') { if (e === Player) this.scarDrag(c, { x: q.flat.x, y: a.y, z: q.flat.z }, (0.03 + 0.02 * c.I) * c.ck, 1 + 1.2 * c.I, c.I, true); else Impact.hit(1 + 1.2 * c.I, 'line', [c.P0.x, a.y, c.P0.z], [c.SD[0], 0, c.SD[2]], { W: (0.03 + 0.02 * c.I) * c.ck, L: Math.max(0.3, S + 0.12), dust: false, cold: true }); } } // (the heel's short scar)
      } else if (!q.down && !c.off) { c.off = true; if (c.skid && e === Player) Sound.heelScrape(0); c.skid = false; this.cutDrive(e, c); }
    }
    if (fade <= 0) { if (c.skid && e === Player) Sound.heelScrape(0); w.cDebt = (w.cDebt || 0) + c.debt; m.cut = null; w.ck = 0; }
  },
  // the cut's sound, dB under the pivot's own (Neon's round 1: the run's cut too polite): the run's ~3.5 dB under, the sprint's ~5.5-6 (the
  // pivot's level climbs with the speed on its own), a sharper angle a little louder at a run; which: 0 the plant, 1 the drive
  cutDb(c, which) { const S = this.CUT.snd[which], k = (c.K - 0.64) / 0.36; return lerp(S[0], S[1], c.I) - lerp(S[2], S[3], c.I) * k; },
  // the plant: a bite of sparks and grit flung out off the boot, the cloth and hair thrown outward, the heel's stab (the pivot's, lighter)
  cutPlant(e, c, q) {
    const C = this.CUT, I = c.I * c.K, at = q.flat, Rx = -c.D[1], Rz = c.D[0], ox = c.s * Rx, oz = c.s * Rz; // (o: outward, away from the corner)
    FX.dust(at.x, at.y, at.z, Math.round((3 + 6 * I) * this.ctxDust(c.ck)), { dir: [c.D[0] * 0.6 + ox, c.D[1] * 0.6 + oz], speed: 2.5 + 3 * I, up: 0.45, size: [0.12, 0.3], life: [0.3, 0.55] });
    for (let i = 0, n = Math.round(lerp(C.sparks[0], C.sparks[1], c.I) * c.K * c.ck * c.hk); i < n; i++) { const v = crand(2.5, 6.5) * (0.6 + 0.6 * I);
      FX.spark(at.x, at.y + 0.01, at.z, (c.D[0] * crand(0.3, 0.9) + ox * crand(0.5, 1.1)) * v, crand(0.8, 3), (c.D[1] * crand(0.3, 0.9) + oz * crand(0.5, 1.1)) * v,
        { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.18, 0.38), grav: 9, len: (0.06 + 0.04 * I) * C.sparkL, width: 0.014 * C.sparkW }); }
    this.cutGrit(e, c, at, Math.round(lerp(C.grit[0], C.grit[1], c.I) * c.K * c.ck)); // (the bite's dark grit, flung out)
    const k = lerp(C.hair[0], C.hair[1], c.I) * c.K, L = C.hairSide; e.clothImpulse = [ox * k * L + c.D[0] * k * 0.4, 0, oz * k * L + c.D[1] * k * 0.4, C.hairK]; // (hairSide: less sideways, so the hair never sets in a flat plank, Neon's round 2)
    if (e === Player) { Sound.pivotPlant(lerp(0.2, 0.8, I), Math.pow(10, -this.cutDb(c, 0) / 20) * this.ctxG(c.ck), lerp(C.sub[0], C.sub[1], c.I)); if (c.ck > 0) Cam.kickDir(ox, -0.5, oz, (0.006 + 0.01 * I) * c.ck); }
    e.vm.run?.events.push(this.footEvent(e, 'strike', q.side, at, 1));
  },
  // dark grit off the biting boot: the floor's own dark chips thrown out of the corner, landing ~35-55 cm out past the boot (Neon's round 1:
  // the grit read nowhere from behind)
  cutGrit(e, c, at, n) {
    const C = this.CUT, ox = -c.s * c.D[1], oz = c.s * c.D[0], M = FX.matter?.(at.x, at.y, at.z), col = M ? [M.dark, M.chips[2]] : ['#25222a', '#3a3640'];
    for (let i = 0; i < n; i++) { const vy = crand(1.1, 1.9), h = crand(C.gritR[0], C.gritR[1]) * 22 / (2 * vy), a = crand(-0.5, 0.5), dx = ox + c.D[0] * (0.35 + a), dz = oz + c.D[1] * (0.35 + a), L = Math.hypot(dx, dz) || 1;
      FX.shard(at.x + crand(-0.03, 0.03), at.y + 0.03, at.z + crand(-0.03, 0.03), dx / L * h, vy, dz / L * h, { size: crand(0.018, 0.04) * lerp(1, C.gritBig, c.I), color: cpick(c.I > 0.5 ? [...col, C.gritMid] : col), life: crand(0.5, 0.9), grav: 22 }); } // (the sprint's chunks bigger, some mid-charcoal: they read on shadowed tarmac from behind)
  },
  // the skid: sparks and grit streamed off the biting boot, outward and on along her line, the steel's scrape
  cutFx(e, c, q, speed, dt) {
    const C = this.CUT, I = c.I * c.K, tip = e.J['boot' + q.side]?.treadWorld || q.flat, Rx = -c.D[1], Rz = c.D[0], ox = c.s * Rx, oz = c.s * Rz;
    if (e === Player) Sound.heelScrape(speed, 0.3, lerp(0.15, 0.4, I), 0, ...this.ctxA(c.ck));
    c.sparkAcc += dt * lerp(C.rate[0], C.rate[1], c.I) * c.K * c.ck * c.hk;
    for (; c.sparkAcc >= 1; c.sparkAcc--) { const v = Math.max(2.5, speed) * crand(0.35, 0.8);
      FX.spark(tip.x, tip.y + 0.01, tip.z, (c.D[0] * crand(0.3, 0.8) + ox * crand(0.4, 1)) * v, crand(0.6, 2.6), (c.D[1] * crand(0.3, 0.8) + oz * crand(0.4, 1)) * v,
        { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.14, 0.3), grav: 9, len: (0.05 + 0.04 * I) * C.sparkL, width: 0.013 * C.sparkW }); }
    c.dustAcc += dt * lerp(C.dust[0], C.dust[1], c.I) * c.K * this.ctxDust(c.ck);
    for (; c.dustAcc >= 1; c.dustAcc--) FX.dust(tip.x, tip.y, tip.z, 1, { dir: [c.D[0] * 0.5 + ox, c.D[1] * 0.5 + oz], speed: 2 + 3 * I, up: 0.4, size: [0.1, 0.26], life: [0.28, 0.5] }); // (the rooster tail, outward)
  },
  // the drive out of it: the plant boot's toe-off, a burst of grit back off it along the old line and the launch's crack (lighter)
  cutDrive(e, c) {
    const q = e.vm.run?.feet.find((f) => f.side === c.foot), a = q?.lastTread || q?.flat; if (!a) return; const I = c.I * c.K, N = c.N;
    FX.dust(a.x, a.y, a.z, Math.round((2 + 6 * I) * this.ctxDust(c.ck)), { dir: [-N[0], -N[1]], speed: 2.5 + 3 * I, up: 0.4, size: [0.1, 0.28], life: [0.25, 0.5] });
    for (let i = 0, n = Math.round((3 + 10 * I) * c.ck * c.hk); i < n; i++) FX.spark(a.x, a.y + 0.01, a.z, -N[0] * crand(2, 5.5) + crand(-1.5, 1.5), crand(0.5, 2.2), -N[1] * crand(2, 5.5) + crand(-1.5, 1.5),
      { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.12, 0.26), grav: 9, len: (0.05 + 0.03 * I) * this.CUT.sparkL, width: 0.012 * this.CUT.sparkW });
    if (e === Player) Sound.pivotLaunch(lerp(0.15, 0.7, I), Math.pow(10, -this.cutDb(c, 1) / 20) * this.ctxG(c.ck));
  },
  // an action over a live cut (a dash, a slide: its proc blends from her solved pose and its speed, rig.js setProc): the cut's own speed taken
  // out of them and a share of its offset, so the action takes over from her body, not from the cut's drop still under way (Neon's round 1:
  // the cancels in its first frames popped ~1 cm more than today's)
  cutHandoff(e, proc) {
    const fn_isSlide = (f) => typeof PROC_SLIDE !== 'undefined' && (f === PROC_SLIDE || f === globalThis.mvSlide);
    const w = e.vm?.run, S = e.anim?.solved, o = w?.cOff; if (!o || !S || proc === mvVeeRun || e.anim.proc !== mvVeeRun || !(w.ck > 0)) return;
    if (fn_isSlide(proc)) { w.cOff = null; return; } // (the slide goes on down: the cut's sink is its own way, kept)
    for (const c in o) { S.vel[c] -= w.cVel[c] || 0; S.pose[c] -= o[c] * this.CUT.hand; }
    w.cOff = null;
  },
  // the cut's body over the stride's: low and banked into the corner, the head in the new line and level, the inside shoulder dipped
  cutBody(e, w, out) {
    const c = e.vm.cut, k = w.ck || 0; if (!c || !(k > 0)) { w.cOff = null; return; }
    const o0 = { hy: out.hy, lean: out.lean, hdP: out.hdP, roll: out.roll, pR: out.pR, hx: out.hx, hdY: out.hdY };
    const C = this.CUT, I = c.I, K = c.K, sg = c.s, bank = d2r(lerp(C.bank[0], C.bank[1], I)) * K * k, lean = d2r(lerp(C.lean[0], C.lean[1], I)) * K * k;
    c.dip = damp(c.dip ?? 0.55, c.planted ? 1 : 0.55, 9, w.dt); const dip = c.dip; // (deepest once the plant bites, sunk into over ~0.15 s)
    out.hy -= lerp(C.drop[0], C.drop[1], I) * K * k * dip * (c.act ?? 1); out.lean += lean; out.hdP -= lean * 0.6;
    out.roll -= sg * bank; out.pR -= sg * bank * 0.55; out.hx -= sg * bank * 0.08;
    const rem = clamp(wrapAngle(Math.atan2(c.N[0], c.N[1]) - e.yaw), -d2r(C.head), d2r(C.head)); out.hdY -= rem * k;
    if (sg > 0) out.sL -= C.shoulder * K * k; else out.sR -= C.shoulder * K * k; // (the inside shoulder dipped into the apex)
    { const o = {}, v = w.cVel || (w.cVel = {}), was = w.cOff; for (const ch in o0) { o[ch] = out[ch] - o0[ch]; v[ch] = was && w.dt > 0 ? (o[ch] - was[ch]) / w.dt : 0; } w.cOff = o; } // (cutHandoff)
    w.ckHR = sg * bank * C.hroll;
  },
  driveTick(e, m, w, speed) {
    const d = m.drive; if (!d) { w.dk = 0; w.dkP = 0; w.dkF = 0; return; }
    const D = this.DRIVE[d.kind], dt = w.dt, mv = e.worldMove(Input.stick()), held = Math.hypot(mv[0], mv[1]) > 0.1;
    if (speed > 0.3) { d.N[0] = e.vx / speed; d.N[1] = e.vz / speed; }
    if (!d.seeded) { d.seeded = true; this.seedStride(e, w);
      const q = w.feet.find((f) => f.down); w.dkPush = q ? q.side : null; d.push = w.dkPush; w.dkPush0 = w.dkPush; w.dkSeed = !!q; if (q) q.weld = true; // (the push boot taken from where it stands, never blended toward the stand's root-carried foot: runBoot)
      e.anim.procBlendDur = Math.min(e.anim.procBlendDur, 0.1); w.blend = 0.1; } // (the coil on its own frames: the stand's pose handed over in ~0.1 s, never sprung in over the jog's 0.24)
    if (d.kind === 'dash' || d.kind === 'gear') { const q = w.feet.find((f) => f.down); if (q && !d.push) d.push = q.side; }
    d.sg = (d.push || 'L') === 'L' ? 1 : -1;
    d.t += dt;
    // the pivot: the welded outside boot turned on its ball with her, the drive's clock held till she faces where she is going
    if (d.t0 == null) { const face = Math.abs(wrapAngle(Math.atan2(d.N[0], d.N[1]) - e.yaw));
      // (2026-12-07 r3: turned on the ball's heel side, between the ball and the ankle: about the toe's tread the ankle swung 34 cm round)
      const q = w.feet.find((f) => f.weld); if (q) { const Lz = (VEE_HEEL_ROWS.at(-1)[0] - this.DRIVE.pvZ) * (e.scale || 1), y0 = q.yaw;
        q.yaw += wrapAngle(e.yaw - q.yaw) * (1 - Math.exp(-30 * dt)); q.flat.x += Lz * (Math.sin(q.yaw) - Math.sin(y0)); q.flat.z += Lz * (Math.cos(q.yaw) - Math.cos(y0)); }
      w.dkP = sstep(0, 0.05, d.t) * sstep(d2r(this.DRIVE.faceAt) - 0.2, d2r(this.DRIVE.faceAt) + 0.3, face);
      if (face < d2r(this.DRIVE.faceAt) || d.t >= this.DRIVE.pivotT) d.t0 = d.t; }
    else w.dkP = damp(w.dkP || 0, 0, 30, dt);
    const tt = d.t0 == null ? 0 : d.t - d.t0; d.tt = tt;
    if (!held && !d.out) d.out = Math.max(tt, 1e-4); // (the stick let go: it eases out over ~0.1 s, the stride and the stop have her)
    const K = d.pv ? this.DRIVE.pvKick : D.kick; // (out of a pivot the load is already in her: the push follows in 1.5 frames)
    const rise = d.t0 == null ? 0 : sstep(0, D.rise, tt), fall = d.out ? 1 - sstep(d.out, d.out + this.DRIVE.end, tt) : 1 - sstep(D.T * D.fall, D.T, tt);
    w.dkF = D.flare ? rise * fall * (1 - sstep(D.flare[2], D.flare[3], tt)) : 0; // (the sprint's carry whipped out and back on the hilt in ~4-6 frames)
    w.dk = rise * fall * d.P; w.dkH = (d.t0 == null ? 0 : sstep(0, Math.max(D.rise, 0.075), tt)) * fall * (d.kind === 'idle' ? 1 - 0.7 * sstep(K, K + 0.1, tt) : 1) * d.P; // (P: a jog's start keeps a slight lean of it: ctxK) if (d.out && tt >= d.out + this.DRIVE.end) d.t = d.T + (d.t0 || 0) + 1; // (dkH: the hips' height sunk over ~4.5 frames, under the gate's 5 cm a frame; the coil itself on its 3)
    d.ph = d.t0 == null ? 'pivot' : d.kickT == null ? 'load' : tt < K + 0.08 ? 'drive' : 'rise';
    m.sharpLegs = d.kind === 'dash' && tt < 0.06;
    // the push-off, on the acceleration (out of a dash, its landing): dust and grit thrown back off the push boot's tread, a scuff on the
    // tarmac, the cloth and hair snapped back, the sound, the camera's snap
    // (a pivot's push never before ~4 frames: a quick quarter-turn still loads; caught in a stride's flight, the push waits up to 0.1 s for
    // the next boot down and goes off that one: never sparks off a boot in the air)
    const qp = d.push && w.feet.find((f) => f.side === d.push), qd = qp?.down ? qp : w.feet.find((f) => f.down);
    if (d.kickT == null && d.t0 != null && tt >= K && !(d.pv && d.t < this.DRIVE.pvMin) && (qd || !qp || tt >= K + 0.1)) {
      d.kickT = 0; const N = d.N, I = D.I, Rx = -N[1], Rz = N[0], q = qd || qp;
      const B = e.J['boot' + (q?.side || d.push || 'L')], a = _vkU.copy(q && q.down ? q.flat : (B?.treadWorld || _vkU.set(e.x, e.y, e.z))); a.y = World.groundAt(a.x, a.z, e.y + 0.32);
      const twin = d.kind === 'dash' ? 2 : 1, grit = (!!qd || !qp) && d.ck > 0; // (grit, sparks and the scuff only off a boot on the floor; none into the jog)
      if (grit) for (let j = 0; j < twin; j++) { const sd = twin > 1 ? (j ? 1 : -1) : 0, n = Math.round(lerp(10, 18, I) / twin * d.ck);
        for (let i = 0; i < n; i++) { const l = crand(-0.18, 0.18) + sd * 0.14, ang = sd * d2r(crand(18, 40)), c = Math.cos(ang), sn = Math.sin(ang);
          if (d.kind === 'dash') { if (i < 2 && j === 0) FX.toonDust(a.x + Rx * l, a.y, a.z + Rz * l, 1, { dir: [-(N[0] * c - Rx * sn), -(N[1] * c - Rz * sn)], speed: crand(2, 3), up: 0.1, size: [0.06, 0.09], life: [0.14, 0.2], color: '#8e9298' }); } // (out of a dash: one small hard grey scuff, no soft cloud, d2)
          else FX.dust(a.x + Rx * l, a.y, a.z + Rz * l, 1, { dir: [-(N[0] * c - Rx * sn), -(N[1] * c - Rz * sn)], speed: crand(4.5, 7), up: 0.14, size: [0.07, 0.19], life: [0.18, 0.36] }); } }
      if (grit) for (let i = 0, n = Math.round(lerp(12, 22, I) * d.ck * d.hk); i < n; i++) FX.spark(a.x, a.y + 0.01, a.z, -N[0] * crand(3, 7) + Rx * crand(-2, 2), crand(0.3, 1.6), -N[1] * crand(3, 7) + Rz * crand(-2, 2),
        { cold: true, color: cpick(['#ffffff', '#fff2c8', '#ffd08a']), life: crand(0.1, 0.22), grav: 9, len: crand(0.08, 0.12), width: 0.013 });
      if (grit && typeof Impact !== 'undefined' && e.onGround) Impact.hit(1 + 0.8 * I, 'line', [a.x - N[0] * 0.38, a.y, a.z - N[1] * 0.38], [N[0], 0, N[1]], { W: 0.07 * d.ck * d.hk, L: lerp(0.65, 0.85, I), dust: false, cold: true });
      const k = lerp(8, 10, I) * d.P; e.clothImpulse = [-N[0] * k, -1.5, -N[1] * k, 6]; // (the trousers' cuffs and the hair thrown back and a little down, its tips drooping off sooner than the brake's: r3, no clump)
      if (e === Player && d.ck > 0) { Sound.driveKick(I); Cam.kickDir(N[0], -0.4, N[1], (0.014 + 0.014 * I) * d.ck); } // (into the jog: the stride's own footfall only)
    } else if (d.kickT != null) d.kickT += dt;
  },
  // the drive's pose over the stride's: the coil (sunk, the hips pulled back, the hips turned off the push side and the shoulders wound
  // against them) and the surge at the kick; in a pivot only the hips and shoulders leading round into the new line, no crouch
  driveBody(e, w, out) {
    const d = e.vm.drive, k = w.dk || 0, kp = w.dkP || 0; if (!d || !(k > 0 || kp > 0)) return;
    const D = this.DRIVE[d.kind], tt = d.tt || 0, sg = d.sg, hd = out.hdY;
    if (kp > 0) { const off = clamp(wrapAngle(Math.atan2(d.N[0], d.N[1]) - e.yaw), -1.2, 1.2), c = Math.cos(e.yaw), sn = Math.sin(e.yaw), r = -0.09 * kp / (e.scale || 1);
      out.yaw += off * 0.65 * kp; out.cYaw += off * 0.55 * kp; out.hdY = hd + off * 0.8 * kp; out.hy -= 0.03 * kp;
      out.hz += r * (d.N[0] * sn + d.N[1] * c); out.hx += r * (-d.N[0] * c + d.N[1] * sn); } // (the hips held back off the new line, root-local: she winds before she goes)
    if (!(k > 0)) return;
    const K = d.pv ? this.DRIVE.pvKick : D.kick, surge = sstep(K, K + 0.05, tt), recoil = sstep(0, D.rise, tt) * (1 - surge), hzK = (D.hz[0] * recoil + D.hz[1] * surge * (1 - sstep(K + 0.08, D.T, tt))) * d.P / (e.scale || 1);
    out.hy -= D.drop * (w.dkH ?? k); out.hz += hzK; out.lean += d2r(D.lean) * k; out.cLean += d2r(4) * k; out.hdP -= d2r(D.lean) * 0.7 * k;
    const [hy, cy, cr] = D.coil, kc = d.kind === 'dash' ? w.dkF || 0 : k; // (out of a dash, the shoulders roll on the landing's 3-4 frames)
    out.yaw += sg * d2r(hy) * kc; out.cYaw -= sg * d2r(hy + cy) * kc; out.roll += sg * d2r(cr) * kc;
    out.hdY = hd + (out.hdY - hd) * (1 - k); // (the head stays on the road)
    w.dkTip = D.tip * k;
  },
  // ── System A: the brake (2026-12-06; round 2 after Neon's review, scratch/neon_review/brake_r1_2026-12-06.md). Let go of the stick at a
  // run or a sprint and she brakes side-on: the lead boot stabbed out ahead on its stiletto's tip, toes up, the hips thrown back behind it
  // and the pelvis twisted 40-50° toward the lead side, the shoulders countering, the torso leaned back against the skid, the free arm flung
  // wide and low; both boots carve the tarmac (sparks off the heel, dust, the scrape) until under ~1.2 m/s they weld. On the zero-speed
  // frame the lead slaps flat, the hips bottom out, the chest plunges forward in two frames and the hand snaps to the hilt; then the
  // trailing boot lifts and steps into a ready stance while the lead stays welded, and the stand takes her where she stands (settleFeet).
  // Driven by the physics' own speed, never a clock of its own. Any other input ends it on its frame (runEligible, brakeLive); the feet
  // are eased into whatever takes them (footEase, seedStride). intensity I: 0 at 4.5 m/s, ~0.45 at the jog, 1 at the sprint
  BRAKE: { from: 4.5, weld: 1.2, inT: 0.09, bodyT: 0.08, relT: 0.12, pivotDot: -0.7, launchT: 0.12, push: 0.55, easeT: 0.18,
    hy: [-0.235, -0.3], bite: [0.025, 0.04], hold: [1 / 60, 2 / 60], stepT0: 0.07, stepT: [0.14, 0.16], riseT: [0.25, 0.28], stepLift: [0.1, 0.115], hyUp: 0.06, gap: 0.24,
    home: { lead: [0.2, 0.22], rear: [0.2, 0.22], gap: 0.6, lift: [0.045, 0.055], hz: 0.012, hy: 0.136 }, // (r3, the director: "transition into leaning standing idle and then ... normal idle": the stop's rise is the step home, homeT)
    lead: { z: [[0.72, 0.66], [0.71, 0.64]], x: [0.1, 0.12], t: [-0.37, -0.43], a: [8, 10] }, rear: { z: [-0.34, -0.30], x: [0.1, 0.12], t: [0.42, 0.50], a: [22, 26] },
    hz: [-0.14, -0.19], back: [19, 26], plunge: [11, 13], twist: [40, 50], counter: [26, 32], pelvis: [0.3, 0.42], chest: [11, 15], side: [0, 0], level: [0.5, 0.7], // (side: the drift's lean off the slide, 10-14°, taken out in r2; level: the counter-roll of the twisted lean, skid and bite)
    pivot: { lead: [0.43, 0.47], rear: [-0.42, -0.47], hy: [-0.22, -0.25], roll: [17, 21], drive: [0.56, 0.6], lift: [0.1, 0.13], lean: [21, 34], hz: 0.1, oblique: 15, launchHy: [-0.17, -0.2], relT: 0.24 },
    sparks: [40, 120], burst: [10, 26], dust: [26, 60], kick: [0.011, 0.025], cloth: [2.0, 2.6], hair: [0.75, 0.95], hairFade: 4.5,
    cam: { over: [0.18, 0.29], punch: [1.75, 2.5], shake: [0.0125, 0.0275], roll: [0.06, 0.12], thump: [0.0125, 0.0175], coil: [1.4, 2.1], kick: [1.5, 2.5], lag: [0.15, 0.25] }, // (r2, the director: "the camera is very aggressive": half, the roll near none) // (the chase camera's answer, render.js Cam: m, degrees)
    oblique: [15, 20], fx: [2, 2.5], fan: [35, 60], mark: [1.2, 2.5] }, // (the stop's: its skid line turned off her path, a hockey stop's; its spray's count and lateral fan; the heel's scar on the floor, m)
  brakeLive(e) {
    const b = e.vm?.brake;
    return !!b && (!b.done || !!b.rel) && e.state === 'free' && e.onGround && !e.guarding && !(e.jumpCharging && e.jumpCharging()) && !e.vm.loadL && !e.vm.story &&
      !(e.rushCharge > 0) && !(e.anim.clip && !e.anim.done);
  },
  endBrake(e) { const m = e.vm; if (!m) return; if (m.brake && e === Player) Sound.heelScrape(0); if (m.brake?.kind === 'stop' && m.brake.done) m.stopEndT = Time.game; m.brake = null; m.sharpLegs = false; e.hemLift = null; if (m.run) { m.run.bk = 0; m.run.bkF = null; m.run.bkHy = null; m.run.bkHv = 0; m.run.bkLag = 0; } },
  // ended by anything else (an attack, a parry, a dash, a jump, a slide): the action has its frame, the feet are eased from where the
  // brake had them into wherever it puts them over ~4 frames (footEase)
  cutBrake(e) { const J = e.J, m = e.vm; if (m && J?.ftR) { const o = _vkU.set(e.x, e.y, e.z); m.fe = { t: 0, R: J.ftR.clone().sub(o), L: J.ftL.clone().sub(o) }; } // (each foot's place off her root, carried with her: a dash's first frame moves the root 0.35 m)
    // (an action's clip holds its planted feet in the world (rig.js footPlant): held from where the brake's boots stand, stepped from there)
    const an = e.anim; if (J?.ftR && an) { const pl = an.plant || (an.plant = { on: false, R: { x: 0, z: 0, down: false, step: null }, L: { x: 0, z: 0, down: false, step: null } });
      for (const k of ['R', 'L']) { const q = pl[k], f = J['ft' + k], B = J['boot' + k]; if (B && B.down === false) { q.down = false; continue; } q.down = true; q.step = null; q.x = f.x; q.z = f.z; q.lift = 0; q.fly = false; q.seed = true; } }
    this.endBrake(e); },
  footEase(P, p, dt) {
    const m = P.vm, V = p._vee;
    // (under the brake the pose's foot channels carry the brake's boots (the rig draws the boots either way): whatever the next frame blends
    // from (an action's clip, Animator) starts from where her feet are)
    if (m?.brake && m.run?.bk > 0) { const s = P.scale || 1, sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
      for (const k of ['R', 'L']) { const Bo = V?.['boot' + k]; if (!Bo) continue; const a = veeBootAnkle(veeBootTransform(Bo, s), s, _vkO), dx = a.x - P.x, dz = a.z - P.z;
        p['f' + k + 'x'] = (-dx * cy + dz * sy) / s; p['f' + k + 'z'] = (dx * sy + dz * cy) / s; p['f' + k + 'y'] = (a.y - P.y) / s; } }
    const fe = m?.fe; if (!fe) return;
    fe.t += dt || 1 / 60; const k = 1 - Ease.inOutSine(clamp01(fe.t / this.BRAKE.easeT));
    if (k <= 0 || V?.bootR || V?.bootL) { m.fe = null; return; } // (a stride's boots own their feet: seedStride)
    const s = P.scale || 1, sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
    const pl = P.anim?.plant?.on && P.anim.plant;
    for (const k2 of ['R', 'L']) { const a = fe[k2], dx = a.x, dz = a.z, q = pl && pl[k2];
      if (q?.down) { q.x = lerp(q.x, P.x + a.x, k); q.z = lerp(q.z, P.z + a.z, k); } // (a clip's planted foot: held from the eased place, stepped on from there: rig.js footPlant)
      p['f' + k2 + 'x'] = lerp(p['f' + k2 + 'x'] || 0, (-dx * cy + dz * sy) / s, k); p['f' + k2 + 'z'] = lerp(p['f' + k2 + 'z'] || 0, (dx * sy + dz * cy) / s, k);
      p['f' + k2 + 'y'] = lerp(p['f' + k2 + 'y'] || 0, a.y / s, k); }
  },
  // the stride's feet seeded from the brake's boots where they stand: the down one planted on its ball, the other swinging from where it is
  seedStride(e, w) {
    const J = e.J, s = e.scale || 1, toe = VEE_HEEL_ROWS.at(-1);
    for (const [i, q] of w.feet.entries()) { const Bt = J['boot' + q.side]; if (!Bt?.quaternion) continue;
      const at = _vkU.set(0, toe[2] * s, toe[0] * s).applyQuaternion(Bt.quaternion).add(Bt.origin);
      if (veeCycle(w.phase + i * 0.5) < w.duty) { q.down = true; q.flat.copy(at); q.flat.y = World.groundAt(at.x, at.z, e.y + 0.32); q.yaw = Bt.yaw ?? e.yaw; q.release = null; if (q.departure) q.departure.set(0, 0, 0); }
      else { q.down = false; q.release = at.clone(); q.lastTread = q.release; } }
  },
  // the hips under a brake: following the pose's target at up to 8 cm a frame, their speed changing by at most 4 cm a frame (never a pop)
  hipFollow(w, want) {
    if (w.bkHy == null) { w.bkHy = want; w.bkHv = 0; w.bkLag = 0; return want; }
    const f = (w.dt || 1 / 60) * 60, A = 0.03 * f, V = 0.08 * f, d = want - w.bkHy, vd = Math.sign(d) * Math.min(V, A * (Math.sqrt(1 + 8 * Math.abs(d) / A) - 1) / 2); // (the speed it can still brake from in whole frames)
    w.bkHv += clamp(vd - w.bkHv, -A, A); w.bkHy += w.bkHv; w.bkLag = Math.abs(want - w.bkHy) + Math.abs(w.bkHv) * 0.5; return w.bkHy;
  },
  // her stand's place for a foot (settleFeet's stance)
  stanceOf(e, f) { const sheath = e.vGrip === VG.SHEATH; if (globalThis.VEE_WALK_V2 && this.on(e)) return (sheath ? VEE_IDLE.sheath : VEE_IDLE.drawn)[f];
    return f ? [sheath ? -0.12 : -0.16, sheath ? -0.13 : -0.2, -d2r(12)] : [sheath ? 0.095 : 0.13, sheath ? 0.17 : 0.24, d2r(10)]; },
  brakeTick(e, m, w, speed, now) {
    const B = this.BRAKE, prev = w.vPrev ?? speed, pd = w.vDir || (w.vDir = [Math.sin(e.yaw), Math.cos(e.yaw)]);
    if (speed > 0.5) { pd[0] = e.vx / speed; pd[1] = e.vz / speed; }
    w.vPrev = speed; w.vEv = prev; // (vEv: her speed the frame before, the cut's context: its turn has already shed some by its first frame)
    let b = m.brake;
    if (b && !this.brakeLive(e)) { this.cutBrake(e); b = null; }
    const st = Input.stick(), mv = e.worldMove(st), mag = Math.hypot(mv[0], mv[1]), moving = mag > 0.1;
    // (a brake is the stick let go out of a run held a quarter second in this stride: a dash's coast, the stride just back from it, is the dash's own)
    const gap = now - (w.bkLast ?? -9) > 0.1; w.bkLast = now;
    const held = (w.bkHeldT || 0) >= 0.25; w.bkHeldT = moving && !gap && e.state === 'free' ? (w.bkHeldT || 0) + w.dt : 0;
    if (!b) {
      if (e.state !== 'free' || !e.onGround || prev < B.from || !held || e.guarding || (e.rushCharge > 0) || m.loadL || m.story) { w.bk = 0; w.bkF = null; return; }
      const D = [pd[0], pd[1]], J = e.J, rev = moving && (mv[0] * D[0] + mv[1] * D[1]) / mag < B.pivotDot; // (the stick let go: a stop; thrown back past ~135°: a pivot)
      if (moving && !rev) { w.bk = 0; w.bkF = null; return; }
      if (!rev && !(this.ctxK(prev) > 0)) { w.bk = 0; w.bkF = null; if (e === Player && J) this.jogStop(e, D, prev); return; } // (at the jog a plain stop: no skid, the stride and the stand have her: ctxK)
      // the lead: whichever boot is further ahead along her path
      const ahead = (k) => { const t = J['boot' + k]?.treadWorld || J['ft' + k]; return (t.x - e.x) * D[0] + (t.z - e.z) * D[1]; };
      const lead = ahead('R') >= ahead('L') ? 'R' : 'L';
      b = m.brake = { kind: 'stop', D, H: Math.atan2(D[0], D[1]), v0: prev, I: clamp01((prev - B.from) / 6), ck: this.ctxK(prev), hk: this.ctxHard(e.x, e.y, e.z), lead, sg: lead === 'R' ? 1 : -1, t: 0, u: 0, tz: -1,
        ph: 'in', weld: false, done: false, sparkAcc: 0, dustAcc: 0, F: {}, root0: new V3(e.x, e.y, e.z) };
      for (const k of ['R', 'L']) { const Bt = J['boot' + k]; b.F[k] = { o0: Bt?.origin ? Bt.origin.clone() : J['ft' + k].clone(), p0: Bt?.pitch || 0, y0: Bt?.yaw ?? e.yaw, pos: new V3(), at: null, pitch: 0, yaw: 0, cz: 0, cy: 0, skid: false, air: false }; }
      if (rev) this.pivotSet(b, mv, mag);
      if (e === Player && J) { b.scarL = []; b.R = sstep(12, 19, prev); b.cx = { b, R: b.R, fc: true }; this.cue(e, 'brake', 'release', b.cx); } // (her brake's sheet, SHEETS.brake; R: out of the ultra sprint)
      w.bkHy = null; w.bkHv = 0;
      w.events.push(this.footEvent(e, 'strike', b.lead, J['ft' + b.lead], 1)); // (no slide's drop here: it spiked the skid's start over the bite, round 5)
    } else if (!b.rel) {
      const fwd = moving ? (mv[0] * b.D[0] + mv[1] * b.D[1]) / mag : 0;
      if (b.kind === 'stop' && moving && fwd < B.pivotDot && b.tz < 0) this.pivotSet(b, mv, mag); // (thrown back mid-stop, still moving: the stop's bite is the pivot's)
      else if (b.kind === 'stop' ? moving : fwd > 0.3 && b.tz < 0) { this.seedStride(e, w); b.rel = 1e-6; b.relK = w.bk || 0; b.ph = 'rel'; m.sharpLegs = false; } // (the stick again, at any point of it, or back forward mid-pivot: the physics has it this frame, the feet and body follow)
    }
    const I = b.I, dt = w.dt;
    if (b.rel) { // (the release: the brake's body and boots handed to the stride, its phase running again as they go; never a pop)
      const rT = b.relT || B.relT; b.rel += dt; w.bk = b.relK * (1 - Ease.inOutSine(clamp01(b.rel / rT))); w.bkF = b.F;
      if (b.rel >= rT && !(w.bkLag > 0.01)) { this.endBrake(e); w.bk = 0; w.bkF = null; return; }
      w.bk = Math.max(w.bk, 1e-4); // (held open until the hips are back in the stride's: hipFollow)
      if (b.kind !== 'pivot' || b.tz < 0) this.brakeFeet(e, w, b, speed);
      return;
    }
    b.t += dt;
    const along = e.vx * b.D[0] + e.vz * b.D[1];
    b.u = Math.max(b.u, 1 - clamp01(along / b.v0));
    const zero = b.tz < 0 && (along <= 0.02 || speed < 0.02);
    if (zero) { b.tz = 0; if (b.kind === 'pivot') this.pivotPlant(e, m, w, b); else this.brakeBite(e, m, w, b); } else if (b.tz >= 0) b.tz += dt;
    if (!b.weld && speed <= B.weld) { b.weld = true; this.brakeWeld(e, b); }
    const stepT = lerp(B.stepT[0], B.stepT[1], I);
    if (b.kind === 'pivot') {
      b.ph = b.tz >= 0 ? 'launch' : b.t < B.inT ? 'in' : 'skid';
      if (b.tz >= B.launchT) { b.fRel = this.visFrac(b); this.pivotHand(e, w, b); b.rel = 1e-6; b.relK = w.bk || 0; b.relT = B.pivot.relT; b.ph = 'rel'; m.sharpLegs = false; }
    } else {
      b.ph = b.tz < 0 ? (b.t < B.inT ? 'in' : 'skid') : b.tz < B.stepT0 ? 'bite' : 'step';
      if (b.tz >= B.stepT0 + this.homeT(b)[3]) { b.done = true; m.brakeExit = Time.game; }
    }
    w.bk = Ease.inOutSine(clamp01(b.t / B.bodyT)); w.bkF = b.F;
    m.sharpLegs = true;
    this.brakeFeet(e, w, b, speed);
    this.brakeFx(e, w, b, speed, along, dt);
  },
  // each boot's place this frame: [contact point on the floor (world), pitch, yaw, contact (stiletto tip or toe)]; skidding with her root
  // until the weld, held where it is after; blended in from where the stride had it over the first 70 ms
  brakeFeet(e, w, b, speed) {
    const B = this.BRAKE, I = b.I, s = e.scale || 1, D = b.D, Rx = -D[1], Rz = D[0], toe = VEE_HEEL_ROWS.at(-1), tip = VEE_HEEL_SPIKE.tip, pv = b.kind === 'pivot';
    const a = Ease.inOutSine(clamp01(b.t / B.inT)), slap = b.tz < 0 ? 0 : sstep(0, 0.03, b.tz), P = B.pivot;
    for (const k of ['R', 'L']) {
      const F = b.F[k], lead = k === b.lead, sgn = lead ? b.sg : -b.sg, L = lead ? B.lead : B.rear;
      if (pv && b.tz >= 0 && F.wy0 !== undefined) { this.launchFoot(e, b, F, lead, k); continue; }
      if (!pv && F.at && b.tz >= B.stepT0 + (lead ? 0 : this.homeT(b)[1])) { this.stepFoot(e, b, F, k); continue; }
      let z, x, pitch, yaw, heel;
      const coil = pv ? sstep(0.1, 0.85, b.u) : 0;
      if (lead) { const zz = L.z[0]; z = pv ? lerp(P.lead[0], P.lead[1], I) : lerp(lerp(zz[0], zz[1], b.u), lerp(L.z[1][0], L.z[1][1], b.u), I); x = sgn * lerp(L.x[0], L.x[1], I);
        pitch = lerp(L.t[0], L.t[1], I) * (1 - slap); yaw = b.H - sgn * d2r(lerp(L.a[0], L.a[1], I)) + (pv ? b.s * d2r(35) * coil : 0); heel = 1; }
      else { z = pv ? lerp(P.rear[0], P.rear[1], I) : lerp(L.z[0], L.z[1], I); x = sgn * lerp(L.x[0], L.x[1], I); pitch = lerp(L.t[0], L.t[1], I) * (1 - 0.5 * slap);
        yaw = b.H - sgn * d2r(lerp(L.a[0], L.a[1], I)) + (pv ? b.s * d2r(60) * coil : 0); heel = 0; }
      F.cz = heel ? tip[0] : toe[0]; F.cy = heel ? tip[1] : toe[2];
      if (!pv) { const o = b.sg * d2r(lerp(B.oblique[0], B.oblique[1], I)) * a, c = Math.cos(o), sn = Math.sin(o), x0 = x; x = x0 * c + z * sn; z = z * c - x0 * sn; } // (the stop's skid turned 15-20° off her path: a hockey stop, both legs seen from behind)
      if (pv) { const o = b.sg * d2r(P.oblique) * coil, c = Math.cos(o), sn = Math.sin(o), x0 = x; x = x0 * c + z * sn; z = z * c - x0 * sn; } // (the coil's line turned ~22° off her path: its width seen from behind)
      if (!F.at) { F.pos.set(e.x + (D[0] * z + Rx * x) * s, 0, e.z + (D[1] * z + Rz * x) * s); F.pos.y = World.groundAt(F.pos.x, F.pos.z, e.y + 0.32); }
      F.pitch = pitch; F.yaw = yaw; F.skid = !F.at && speed > B.weld; F.air = false;
      F.a = a;
    }
    // (the trouser hems, dress.js: the biting boot's hem lifted off its vamp through the skid, the push foot's cuff cleared as it drives)
    const rk = b.lead === 'R' ? 'L' : 'R', H = e.hemLift || (e.hemLift = { R: 0, L: 0 });
    H[b.lead] = pv ? (b.tz >= 0 ? 0.3 * (1 - sstep(0.18, 0.32, b.tz)) : 0) : b.tz < 0 ? 1 : 1 - sstep(0.05, 0.2, b.tz); H[rk] = 0; // (a pivot's push boot is its stabbed lead: only its cuff is lifted; the bent front leg's hem stays on its shoe)
  },
  // the stop's recovery, one motion into her stand (r3; it was the trailing boot stepped up beside the welded lead, the hips risen over them
  // ~55 cm ahead of her root, a breath held there, then two steps back home: "transition into leaning standing idle and then ... normal idle").
  // Now the rise is the step home: the stabbed lead drawn back to its place in her stand, low, and as it comes the trailing boot lifted and set
  // down in its own; the hips rise straight up over her root with them (brakeBody), so she arrives in the stand once
  homeT(b) { const H = this.BRAKE.home, TL = lerp(H.lead[0], H.lead[1], b.I), TR = lerp(H.rear[0], H.rear[1], b.I); return [TL, TL * H.gap, TR, TL * H.gap + TR]; }, // ([lead's step, the rear's start, its step, the end] after stepT0)
  stepFoot(e, b, F, k) {
    const B = this.BRAKE, H = B.home, I = b.I, s = e.scale || 1, lead = k === b.lead, [TL, t1, TR] = this.homeT(b), T = lead ? TL : TR, t0 = B.stepT0 + (lead ? 0 : t1);
    if (!F.step) { const ST = this.stanceOf(e, k === 'R' ? 0 : 1), yawT = e.yaw - ST[2], w = Moves.toWorld(e, ST[0], ST[1], [0, 0]), d = (F.cz + 0.014) * s; // (its contact point (the lead's stiletto, the rear's toe) that far along the boot from its ankle's place)
      const to = new V3(w[0] + Math.sin(yawT) * d, 0, w[1] + Math.cos(yawT) * d); to.y = World.groundAt(to.x, to.z, e.y + 0.32);
      F.step = { from: F.at.clone(), to, p0: F.pitch, y0: F.yaw, y1: yawT, landed: false }; }
    const S = F.step, u = clamp01((b.tz - t0) / T), eu = Ease.inOutSine(u), L = lead ? H.lift : B.stepLift, lift = lerp(L[0], L[1], I) * s;
    F.at = (F.stepAt || (F.stepAt = new V3())).copy(S.from).lerp(S.to, eu); F.at.y += lift * Math.sin(Math.PI * Math.min(1, u * 1.08));
    F.pitch = lerp(S.p0, 0, sstep(0, 0.75, u)) + (lead ? 0.08 : 0.15) * Math.sin(Math.PI * Math.min(1, u / 0.75)); F.yaw = S.y0 + wrapAngle(S.y1 - S.y0) * eu; // (flat before it lands)
    F.skid = false; F.air = u > 0.02 && u < 0.98; F.a = 1;
    if (u >= 1 && !S.landed) { S.landed = true; const m = e.vm; m.run?.events.push(this.footEvent(e, 'settle', k, S.to, 0.7)); }
  },
  // the boot as drawn: its origin from its contact point, pitch and yaw; blended from the stride's own origin over the entry
  brakeBoot(e, F, phase) {
    const s = e.scale || 1, q = _vkQ.setFromEuler(_vkE.set(F.pitch, F.yaw, 0, 'YXZ'));
    const o = _vkO.set(0, -F.cy * s, -F.cz * s).applyQuaternion(q).add(F.at || F.pos);
    let pitch = F.pitch, yaw = F.yaw;
    if (F.a < 1) { o.lerp(F.o0, 1 - F.a); o.y += 0.07 * s * Math.sin(Math.PI * F.a) * clamp01(F.o0.distanceTo(o) / 0.15); pitch = lerp(F.p0, pitch, F.a); yaw = F.y0 + wrapAngle(yaw - F.y0) * F.a; }
    return veeBootTransform({ yaw, pitch, roll: 0, pivotZ: VEE_BOOT_BALL, contactZ: F.cz, contactY: F.cy, origin: o.clone(), ankleOffset: VEE_BOOT_ANKLE, down: !F.air, phase, run: true, skid: F.skid }, s);
  },
  // ── the 180° pivot (System A): thrown back past ~135° at a run or a sprint. The decel is a wide, low, side-on skid (0.8-0.95 m between the
  // boots along her path), the drawn body (visYaw; the gameplay yaw and physics are the physics') fully coiled before zero, leaning into the
  // new way, the head leading. On the zero-speed frame she launches: the stabbed boot slapped flat and up onto its ball to drive her off,
  // the other boot (the braced back one, ahead of her now) lifted with its knee driven on ahead of her hips, landing ~0.4 m out in front;
  // the stride is seeded there (pivotHand), that boot in its first stance and the push boot in its first swing: no legs-together beat
  pivotSet(b, mv, mag) {
    const N = [mv[0] / mag, mv[1] / mag], HN = Math.atan2(N[0], N[1]);
    let d = wrapAngle(HN - b.H); const s = Math.abs(d) < d2r(165) ? Math.sign(d) : b.lead === 'R' ? 1 : -1; if (d * s < 0) d += s * TAU;
    Object.assign(b, { kind: 'pivot', N, HN, s, turn: d, lead: s > 0 ? 'R' : 'L', sg: s > 0 ? 1 : -1 });
  },
  visFrac(b) { return b.tz < 0 ? 0.45 * Ease.inOutSine(sstep(0.1, 0.85, b.u)) : lerp(0.45, 1, Ease.outCubic(clamp01(b.tz / (this.BRAKE.launchT * 0.8)))); },
  // the body's drawn heading under a pivot (player.js animate, vee.js): undefined otherwise
  visYaw(e) {
    const r = this.visYawBase(e), m = e.vm; if (!m) return r;
    // the wall run's catch: the physics faces her along the wall on its frame (up to 45 deg at once); her drawn heading turns there over
    // 0.12 s, from the one she was drawn with (fix1 2026-12-08: the turn alone swung her hands ~30 cm in a frame)
    const y = r === undefined ? e.yaw : r;
    if (e.state !== 'wallrun') { m.wrVis = null; m.visLast = y; return r; }
    if (!m.wrVis) m.wrVis = { y0: m.visLast ?? y, t0: e.time };
    const u = clamp01((e.time - m.wrVis.t0) / 0.12), out = u >= 1 ? y : y + wrapAngle(m.wrVis.y0 - y) * (1 - Ease.inOutSine(u));
    m.visLast = out; return u >= 1 ? r : out;
  },
  visYawBase(e) {
    const b = e.vm?.brake; if (!b || b.kind !== 'pivot' || !e.vm.run?.active) return this.walkVis(e);
    const v = b.H + b.turn * (b.rel ? (b.fRel ?? this.visFrac(b)) : this.visFrac(b));
    return b.rel ? e.yaw + wrapAngle(v - e.yaw) * (1 - Ease.inOutSine(clamp01(b.rel / this.BRAKE.relT))) : v;
  },
  pivotPlant(e, m, w, b) {
    const B = this.BRAKE, I = b.I, J = e.J, s = e.scale || 1, toe = VEE_HEEL_ROWS.at(-1);
    if (!b.weld) { b.weld = true; this.brakeWeld(e, b); }
    for (const k of ['R', 'L']) { const F = b.F[k], Bt = J['boot' + k]; if (!Bt?.quaternion) continue;
      F.wp0 = Bt.pitch || 0; F.wy0 = Bt.yaw ?? F.yaw;
      if (k === b.lead) { F.atTip = (F.at || F.pos).clone(); F.atToe = null; continue; }
      F.P0 = _vkU.set(0, toe[2] * s, toe[0] * s).applyQuaternion(Bt.quaternion).add(Bt.origin).clone(); F.P0.y = World.groundAt(F.P0.x, F.P0.z, e.y + 0.32); F.at = F.P0.clone(); }
    const at = b.F[b.lead].at || b.F[b.lead].pos, N = b.N;
    w.events.push(this.footEvent(e, 'strike', b.lead, at, 1)); if (e === Player) Sound.pivotPlant(I, ...this.ctxA(b.ck)); // (the pivot's plant: a dry steel stab, short, so the launch is clear)
    if (b.cx) { b.cx.pat = at.clone(); this.cue(e, 'brake', 'plant', b.cx); } // (Player's: on its sheet, SHEETS.brake: the star and the spray now, the sweep round after)
    else FX.dust(at.x, at.y, at.z, Math.round((4 + 6 * I) * this.ctxDust(b.ck)), { dir: [-N[0], -N[1]], speed: 3 + 2.5 * I, up: 0.5, size: [0.14, 0.34], life: [0.3, 0.6] });
    const n = b.cx ? 0 : Math.round(lerp(B.burst[0], B.burst[1], I) * (0.8 + 0.7 * I) * b.ck * b.hk);
    for (let i = 0; i < n; i++) FX.spark(at.x, at.y + 0.01, at.z, -N[0] * crand(2, 6) + crand(-2, 2), crand(0.8, 3), -N[1] * crand(2, 6) + crand(-2, 2),
      { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.12, 0.28), grav: 9, len: 0.06 + 0.04 * I, width: 0.014 });
    if (e === Player && b.ck > 0) Cam.kickDir(N[0], -0.6, N[1], lerp(B.kick[0], B.kick[1], I) * b.ck);
    const k = lerp(B.hair[0], B.hair[1], I) * b.v0; e.clothImpulse = [b.D[0] * k, 0, b.D[1] * k];
  },
  // a boot through the launch: the push one slapped flat over its tip, up onto its ball and off it; the drive one lifted, its knee driven
  // on, landing ahead of her hips
  launchFoot(e, b, F, push, k) {
    const B = this.BRAKE, P = B.pivot, I = b.I, s = e.scale || 1, toe = VEE_HEEL_ROWS.at(-1), tip = VEE_HEEL_SPIKE.tip, N = b.N, lk = clamp01(b.tz / B.launchT);
    F.skid = false; F.a = 1;
    if (push) {
      const f1 = sstep(0, 0.2, lk), f2 = sstep(0.15, B.push, lk), off = sstep(B.push, 1, lk);
      if (f2 <= 0) { F.cz = tip[0]; F.cy = tip[1]; F.at = F.atTip; F.pitch = lerp(F.wp0, 0, f1); F.yaw = F.wy0; F.air = false; return; }
      if (!F.atToe) F.atToe = new V3(F.atTip.x + Math.sin(F.wy0) * (toe[0] - tip[0]) * s, F.atTip.y, F.atTip.z + Math.cos(F.wy0) * (toe[0] - tip[0]) * s);
      F.cz = toe[0]; F.cy = toe[2]; F.pitch = 0.75 * f2 + 0.35 * off; F.yaw = F.wy0 + wrapAngle(b.HN - F.wy0) * f2 * 0.6;
      // (off its ball it is carried after her, trailing ~0.5 m behind her hips and lifting: where the stride's first swing takes it from)
      const T = _vkF.set(e.x - N[0] * 0.5 * s, 0, e.z - N[1] * 0.5 * s); T.y = World.groundAt(T.x, T.z, e.y + 0.32) + 0.1 * s;
      F.at = (F.offAt || (F.offAt = new V3())).copy(F.atToe).lerp(T, Ease.inOutSine(off)); F.air = off > 0.05;
      if (off > 0 && !F.offFx) { F.offFx = true; const a = F.atToe; if (e === Player) Sound.pivotLaunch(I, ...this.ctxA(b.ck)); // (the toe-off's burst: the drive's, bigger at the sprint)
        if (b.cx) { b.cx.lat = a.clone(); this.cue(e, 'brake', 'launch', b.cx); return; } // (Player's: the cracks and the seams' flash now, the kick a frame behind, SHEETS.brake)
        FX.dust(a.x, a.y, a.z, Math.round((2 + 8 * I) * this.ctxDust(b.ck)), { dir: [-N[0], -N[1]], speed: 2.5 + 3 * I, up: 0.45, size: [0.12, 0.32], life: [0.3, 0.6] });
        for (let i = 0, n = Math.round((4 + 16 * I) * b.ck * b.hk); i < n; i++) FX.spark(a.x, a.y + 0.01, a.z, -N[0] * crand(2, 6) + crand(-2.5, 2.5), crand(0.6, 2.6), -N[1] * crand(2, 6) + crand(-2.5, 2.5),
          { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.1, 0.24), grav: 9, len: 0.05 + 0.04 * I, width: 0.013 }); }
      return;
    }
    const sg = k === 'R' ? 1 : -1, Rx = -N[1], Rz = N[0], d = lerp(P.drive[0], P.drive[1], I), x = -sg * b.s * 0 + sg * 0.09; // (its own side of her new path)
    const T = _vkF.set(e.x + (N[0] * d - Rx * x) * s, 0, e.z + (N[1] * d - Rz * x) * s); T.y = World.groundAt(T.x, T.z, e.y + 0.32);
    const eu = Ease.inOutSine(lk);
    F.at = (F.drv || (F.drv = new V3())).copy(F.P0).lerp(T, eu); F.at.y += lerp(P.lift[0], P.lift[1], I) * s * Math.sin(Math.PI * lk);
    F.cz = toe[0]; F.cy = toe[2]; F.pitch = lerp(F.wp0, 0.05, eu) - 0.25 * Math.sin(Math.PI * lk); F.yaw = F.wy0 + wrapAngle(b.HN - F.wy0) * Ease.outCubic(lk);
    F.air = lk > 0.02 && lk < 0.98; F.land = (F.landV || (F.landV = new V3())).copy(T);
  },
  // the stride seeded at the launch's landing: the drive boot in its first stance where it landed, the push boot in its first swing
  pivotHand(e, w, b) {
    const drive = b.lead === 'R' ? 'L' : 'R', Fd = b.F[drive], Fp = b.F[b.lead];
    w.hd = b.HN; w.straight = 1; w.turn = 0;
    w.phase = veeCycle(0.03 - (drive === 'L' ? 0.5 : 0));
    for (const q of w.feet) {
      if (q.side === drive) { q.down = true; q.flat.copy(Fd.land || Fd.at); q.yaw = b.HN; q.release = null; if (q.departure) q.departure.set(0, 0, 0); }
      else { q.down = false; q.release = (Fp.at || Fp.pos).clone(); q.lastTread = q.release; }
    }
    w.events.push(this.footEvent(e, 'strike', drive, Fd.land || Fd.at, 1));
  },
  brakeWeld(e, b) { for (const k of ['R', 'L']) { const F = b.F[k]; F.at = F.pos.clone(); } },
  // zero: the lead boot slaps flat, the hips bottom out, the hair and the cuffs thrown on past her, the camera given its drop
  // the chase camera's answer to a stop or a pivot (render.js Cam.update reads e.vm.bc; none outside them, so every other camera is
  // the same frame for frame): a stop's skid carries the camera on past her (0.25 m at the jog, 0.45 at the sprint), the bite narrows the
  // view 2-3.5° and jolts it for three frames, and it springs back over ~10 frames; a pivot's coil narrows it 2-3°, its launch opens it
  // 3-5° and the camera lags 0.3-0.5 m behind her new way, springing home
  COILCAM: { in: 0.4, drop: 0.24, fov: 4, slam: 0.15, kick: 9 },
  brakeCam(e, dt) {
    const m = e.vm, b = m?.brake; let c = m?.bc;
    const dv = m?.drive && (m.drive.kickT == null ? m.drive.t0 != null : m.drive.kickT < 0.3) ? m.drive : null; // (the drive's coil, then its kick)
    const ct = !b && !dv && m?.cut?.planted && (m.run?.ck || 0) > 0 ? m.cut : null; // (System D's cut)
    const co = !b && !dv && !ct && m && (m.coilK > 0.001 || m.coilRel || (m.bc?.ck || 0) > 0.002) ? m : null; // (round 2: the charged jump's coil and its release)
    if (!b && !c && !dv && !ct && !co && !m?.landCam) return null;
    if (!c) c = m.bc = { x: 0, z: 0, vx: 0, vz: 0, f: 0, fv: 0, sx: 0, sy: 0, sh: 0, shA: 0, y: 0, vy: 0 };
    const C = this.BRAKE.cam, I = b ? b.I : 0, q = b ? b.ck ?? 1 : 1, mfx = Settings.get('motionFx'); let tx = 0, tz = 0, tf = 0, ty = 0, w = 16, wf = 18;
    if (b && !b.rel && b.kind === 'stop') {
      const A = lerp(C.over[0], C.over[1], I) * mfx * q; // (q: the context, ctxK)
      if (b.tz < 0) { const k = Ease.inOutSine(sstep(0.05, 0.85, b.u)); tx = b.D[0] * A * k; tz = b.D[1] * A * k; w = 22; }
      else w = 13;
      if (b.tz >= 0 && !b.camHit) { b.camHit = true; const sk = Settings.get('shake'); c.sh = 1; c.shE = [-0.45, -0.9, -1, -0.7, -0.35, -0.08, 0.06, 0.03, 0]; c.shN = 0; c.shA = lerp(C.shake[0], C.shake[1], I) * sk * q;
        c.pT = 0; c.pIn = 5 / 60; c.pA = lerp(C.punch[0], C.punch[1], I) * Math.max(0.25, mfx) * q; c.rT = 0; c.rA = b.sg * d2r(lerp(C.roll[0], C.roll[1], I)) * sk * q; } // (the bite: punched in over 5 frames (r2; 2 before), a vertical jolt, a roll toward the skid)
    } else if (!b && dv) { // (the drive's push-off: the view opened a little and the camera left behind her, springing home; well under the ultra sprint's)
      const K = this.DRIVE[dv.kind].cam, dq = dv.ck ?? 1; // (dq: into the jog, none)
      if (dv.kickT == null) { tf = K[2] * mfx * dq; ty = K[3] * mfx * dq; wf = 42; w = 34; } // (the coil: the view tightened and dipped with her)
      else { tf = K[0] * mfx * dq; wf = 42; tx = -dv.N[0] * K[1] * mfx * dq; tz = -dv.N[1] * K[1] * mfx * dq; w = 34;
        if (K[4] && !dv.camHit) { dv.camHit = true; c.sh = 1; c.shE = [1, 0.3, 0]; c.shN = 0; c.shA = K[4] * Settings.get('shake') * dq; } } // (the catch's landing: one thump down)
    } else if (ct) { // (the cut: a light thump on the plant, the view tightened through the skid and opened on the drive, the camera left behind a little)
      const K = this.CUT.cam, k = ct.I * ct.K, ck = (m.run?.ck || 0) * (ct.ck ?? 1); // (ct.ck: the context, ctxK)
      if (!ct.camHit) { ct.camHit = true; c.sh = 1; c.shE = [-0.5, -1, -0.75, -0.4, -0.12, 0]; c.shN = 0; c.shA = lerp(this.CUT.thump[0], this.CUT.thump[1], ct.I) * Settings.get('shake') * (ct.ck ?? 1); } // (the plant's thump, 1.5-2 cm (r2; 3-4 before))
      tf = (ct.skid ? -0.5 : 1) * lerp(K[0], K[1], k) * mfx * ck; wf = 26;
      const L = lerp(K[2], K[3], k) * mfx * ck * (ct.skid ? 0 : 1); tx = -ct.N[0] * L; tz = -ct.N[1] * L; w = 26;
    } else if (co) { // (round 2, Neon: through the coil the camera comes in 40 cm, drops 24 cm and the view tightens 4°, oppressive, a low rumble
      // past 80%; on the release it is slammed down ~15 cm and the view kicked ~9° wider, letting her rocket up through the frame)
      c.ck = (m.coilK || 0) >= (c.ck || 0) ? m.coilK || 0 : damp(c.ck, 0, 3.5, dt); // (let go slowly: the slam lands on the dropped camera, not under a spring back up)
      const K = this.COILCAM, k = Ease.inOutSine(c.ck) * mfx, F = Cam.forward(_vmA); tx = F.x * K.in * k; tz = F.z * K.in * k; ty = -K.drop * k; tf = -K.fov * k; w = 9; wf = 9;
      if (m.coilRel) { const I = m.coilRel; m.coilRel = 0; c.sh = 1; c.shE = [-0.55, -1, -0.8, -0.5, -0.22, -0.06, 0]; c.shN = 0; c.shA = K.slam * lerp(0.75, 1, I) * Settings.get('shake'); c.pT = 0; c.pIn = null; c.pA = -K.kick * lerp(0.75, 1, I) * Math.max(0.25, mfx); }
    } else if (b && b.kind === 'pivot') {
      const lk = b.tz < 0 ? -1 : b.tz / this.BRAKE.launchT;
      if (lk >= 0 && !b.camHit) { b.camHit = true; c.sh = 1; c.shE = [-0.5, -1, -0.75, -0.4, -0.12, 0]; c.shN = 0; c.shA = lerp(C.thump[0], C.thump[1], I) * Settings.get('shake') * q; } // (the plant's thump)
      if (lk < 0) { tf = -lerp(C.coil[0], C.coil[1], I) * sstep(0.1, 0.85, b.u) * q; wf = 14; }
      else if (lk < 1.6 && !(b.rel > 0.05)) { tf = lerp(C.kick[0], C.kick[1], I) * mfx * q; wf = 20; const L = lerp(C.lag[0], C.lag[1], I) * mfx * q; tx = -b.N[0] * L; tz = -b.N[1] * L; w = 26; } // (r2: wf 30 -> 20, the launch's view opened over ~5 frames, not 2)
    }
    // (round 2, D, Neon: the landing's thump felt: down on the contact frame by the fall (light 2.5, standing 5, a 3 m fall or the charged
    // jump 10, hard 21 cm), critically sprung back over ~10 frames; a hard one shaken ±2 cm side to side for 3 frames)
    if (m?.landCam) { const A = m.landCam.A * Settings.get('shake'); c.sh = 1; c.shE = [-0.7, -1, -0.86, -0.66, -0.47, -0.31, -0.19, -0.1, -0.04, 0]; c.shN = 0; c.shA = A;
      c.shX = m.landCam.hard ? [0, 0.02, -0.02, 0.012, 0].map((x) => x * Settings.get('shake')) : null; if (m.landCam.hard) { c.pT = 0; c.pIn = null; c.pA = -2.5 * Math.max(0.25, Settings.get('motionFx')); } m.landCam = null; } // (round 3: a hard one's view punched 2.5° wider on the impact)
    // springs, a little under-damped: the camera sails on and settles back
    const sp = (x, v, t, W, z) => v + (W * W * (t - x) - 2 * z * W * v) * dt;
    c.vx = sp(c.x, c.vx, tx, w, 0.6); c.vz = sp(c.z, c.vz, tz, w, 0.6); c.x += c.vx * dt; c.z += c.vz * dt;
    c.fv = sp(c.f, c.fv, tf, wf, 0.55); c.f += c.fv * dt;
    c.vy = sp(c.y || 0, c.vy || 0, ty, 34, 0.8); c.y = (c.y || 0) + c.vy * dt;
    // the bite's punch: an envelope, not a spring (no rebound): in over 2 frames, out critically damped over ~11
    let pf = 0; if (c.pT != null) { c.pT += dt; const t2 = c.pIn || 2 / 60, u = c.pT - t2, W = 24; pf = -c.pA * (c.pT < t2 ? c.pT / t2 : (1 + W * u) * Math.exp(-W * u)); if (c.pT > 0.45) c.pT = c.pIn = null; } // (pIn: the stop's punch eased in over 5 frames, r2; the landing's and the coil's on their 2)
    c.fo = c.f + pf;
    if (c.sh > 0) { c.sx = c.shX ? c.shX[c.shN] || 0 : 0; c.sy = c.shA * c.shE[c.shN++]; if (c.shN >= c.shE.length) { c.sh = 0; c.shX = null; } } else c.sx = c.sy = 0;
    if (co && (m.coilRum || m.coilRumX)) { const sk = Settings.get('shake'); c.sy += K_RUM * (m.coilRum || 0) * sk; c.sx += K_RUM * (m.coilRumX || 0) * sk; } // (the overload's rumble: ±1.5 cm, up-down and side to side, jagged (round 3: it was a 1.4-3.8 Hz sway, never seen))
    c.sy += c.y; // (vertical, a frame at a time: a damped thump down and one small rebound, never a buzz)
    c.rl = 0; if (c.rT != null) { c.rT += dt; c.rl = c.rA * Math.sin(Math.PI * Math.min(1, c.rT / 0.18)) ** 2; if (c.rT > 0.18) c.rT = null; } // (r2: eased in and out, never a one-frame step)
    { const cr = m?.cut && !b ? m.cut.s * d2r(lerp(this.CUT.roll[0], this.CUT.roll[1], m.cut.I)) * lerp(0.84, 1, clamp01((m.cut.K - 0.64) / 0.36)) * (m.run?.ck || 0) * (m.cut.ck ?? 1) * Settings.get('motionFx') : 0; c.cr = damp(c.cr || 0, cr, 14, dt); c.rl += c.cr; } // (the cut: the view tilted into the bank)
    if (!b && !dv && !ct && !co && Math.abs(c.cr || 0) < 1e-4 && Math.abs(c.x) + Math.abs(c.z) + Math.abs(c.vx) + Math.abs(c.vz) + Math.abs(c.y) + Math.abs(c.vy) < 1e-4 && Math.abs(c.f) + Math.abs(c.fv) < 1e-3 && c.sh <= 0 && c.pT == null && c.rT == null) { m.bc = null; return null; }
    return c;
  },
  brakeBite(e, m, w, b) {
    const B = this.BRAKE, I = b.I, F = b.F[b.lead], at = F.at || F.pos;
    w.events.push(this.footEvent(e, 'strike', b.lead, at, 1));
    if (!b.cx) FX.dust(at.x, at.y, at.z, Math.round((3 + 5 * I) * this.ctxDust(b.ck)), { dir: [b.D[0], b.D[1]], speed: 2.5 + 1.5 * I, up: 0.6, size: [0.14, 0.32], life: [0.3, 0.6] });
    if (e === Player) { if (b.ck > 0) Cam.kickDir(0, -1, 0, lerp(B.kick[0], B.kick[1], I) * b.ck); Sound.brakeBite(I); }
    if (b.cx) { const c = b.cx; c.at = at.clone(); c.tip = (e.J['boot' + b.lead]?.treadWorld || at).clone(); c.res = Math.round((B.stepT0 + this.homeT(b)[3]) * 60); this.cue(e, 'brake', 'bite', c); } // (Player's: its star, the seams and the kick a frame behind on its sheet, SHEETS.brake)
    // (the bite's own burst: a quarter of the stop's sparks at once, fanned 40-65° either side, long-lived so they still blaze 3 frames on)
    else { const tip = e.J['boot' + b.lead]?.treadWorld || at, D = b.D, Rx = -D[1], Rz = D[0];
      for (let i = 0, n = Math.round(lerp(12, 30, I) * b.ck * b.hk); i < n; i++) { const an = d2r(crand(40, 65)) * (cchance(0.5) ? 1 : -1), c = Math.cos(an), sn = Math.sin(an), v = crand(3, 6.5) * (0.7 + 0.5 * I);
        FX.spark(tip.x, tip.y + 0.01, tip.z, (D[0] * c + Rx * sn) * v, crand(1, 3.6), (D[1] * c + Rz * sn) * v, { cold: true, color: cpick(['#ffffff', '#fff2c8', '#ffd08a']), life: crand(0.22, 0.42), grav: 7, len: 0.08 + 0.05 * I, width: 0.017 }); } }
    if (!b.hairOut) { const k = lerp(B.hair[0], B.hair[1], I) * b.v0; e.clothImpulse = [b.D[0] * k, 0, b.D[1] * k, B.hairFade]; }
  },
  brakeFx(e, w, b, speed, along, dt) {
    const B = this.BRAKE, I = b.I, D = b.D, J = e.J, wide = 1 + 0.6 * I, Rx = -D[1], Rz = D[0]; // (wide: the spray fanned out sideways, a drift's, at the sprint)
    // (a stop's spray: more of it, and fanned 35-60° off her path either side, so it bursts out past her trousers seen from behind)
    const st = b.kind !== 'pivot', mul = st ? lerp(B.fx[0], B.fx[1], I) : 1, _f = [0, 0];
    const fan = (sp) => { const an = d2r(crand(B.fan[0], B.fan[1])) * (cchance(0.5) ? 1 : -1), c = Math.cos(an), sn = Math.sin(an); _f[0] = (D[0] * c + Rx * sn) * sp; _f[1] = (D[1] * c + Rz * sn) * sp; return _f; };
    // the cloth thrown on with the speed she sheds (dress.js clothImpulse); the hair's own throw is the bite's
    const lost = Math.max(0, (w.alongPrev ?? along) - along); w.alongPrev = along;
    if (lost > 0 && b.tz < 0) { const k = lost * lerp(B.cloth[0], B.cloth[1], I) * 0.6; e.clothImpulse = [D[0] * k, 0, D[1] * k]; }
    // (a stop's hair is thrown the frame before the bite, so it is already flying when her head plunges: no snap back behind it)
    if (b.kind === 'stop' && b.tz < 0 && !b.hairOut && b.planted && along > 0 && along <= lost * 1.05) { b.hairOut = true; const k = lerp(B.hair[0], B.hair[1], I) * b.v0; e.clothImpulse = [D[0] * k, 0, D[1] * k, B.hairFade]; }
    if (!(b.ph === 'in' || b.ph === 'skid') && e === Player && !b.scrOff) { b.scrOff = true; Sound.heelScrape(0); }
    if (b.ph === 'in' || b.ph === 'skid') {
      const lead = b.F[b.lead], rear = b.F[b.lead === 'R' ? 'L' : 'R'], tip = J['boot' + b.lead]?.treadWorld || lead.pos;
      if (b.t >= B.inT && !b.planted) { b.planted = true; if (e === Player && b.ck > 0) Cam.kickDir(D[0], -0.35, D[1], lerp(B.kick[0], B.kick[1], I) * 0.8 * b.ck);
        if (b.cx) { const c = b.cx; c.vS = Math.max(0.5, speed); c.mul = mul; this.cue(e, 'brake', 'skid', c); } else { // (Player's: its burst, its wake and the spray dying with her speed on its sheet, SHEETS.brake)
        // (the heel's strike: a burst off the stiletto as it bites, the entry speed's, so a short jog stop still throws fire)
        const n = Math.round(lerp(B.burst[0], B.burst[1], I) * mul * b.ck * b.hk), v = b.v0;
        for (let i = 0; i < n; i++) if (st && cchance(0.6)) { const f = fan(v * crand(0.35, 0.85)); FX.spark(tip.x, tip.y + 0.01, tip.z, f[0], crand(0.8, 3.4), f[1], { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.14, 0.34), grav: 9, len: 0.07 + 0.04 * I, width: 0.015 }); } else FX.spark(tip.x, tip.y + 0.01, tip.z, D[0] * v * crand(0.25, 0.8) + crand(-2, 2) * wide, crand(0.8, 3.4), D[1] * v * crand(0.25, 0.8) + crand(-2, 2) * wide,
          { cold: true, color: '#ffffff', life: crand(0.12, 0.3), grav: 9, len: 0.06 + 0.04 * I, width: 0.014 });
        FX.dust(tip.x, tip.y, tip.z, Math.round((2 + 4 * I) * mul * this.ctxDust(b.ck)), { dir: [D[0], D[1]], speed: 2 + 2 * I, up: 0.4, size: [0.12, 0.28], life: [0.3, 0.55] }); } }
      if (e === Player) Sound.heelScrape(speed, clamp01(1 - speed / Math.max(1, b.v0)), I, b.tz < 0 && along > 0 && along <= lost * (b.kind === 'stop' ? 2.05 : 1.05) ? 1 : 0, ...this.ctxA(b.ck)); // (the steel heel on the tarmac, rising as she sheds speed, ducked the frame before the bite (a stop bites in the frame it reaches its mark): audio.js)
      const k = sstep(0.4, 3, speed);
      if (!b.planted || !(k > 0)) return;
      if (b.cx) { if (!b.trail) b.trail = tip.clone(); if (b.ck * b.hk > 0) this.scarDrag(b, tip, st ? (0.035 + 0.02 * I) * b.ck : 1.3 * (0.03 + 0.02 * I) * b.ck, st ? 1.2 + 1.5 * I : 1.7 * (1.2 + 1.5 * I), I); return; } // (Player's spray and wake: SHEETS.brake 'trail', a drawn frame each)
      b.sparkAcc += dt * lerp(B.sparks[0], B.sparks[1], I) * k * mul * b.ck * b.hk;
      for (; b.sparkAcc >= 1; b.sparkAcc--) if (st && cchance(0.6)) { const f = fan(Math.max(2.5, speed) * crand(0.45, 0.9)); FX.spark(tip.x, tip.y + 0.01, tip.z, f[0], crand(0.7, 2.8), f[1], { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.12, 0.28), grav: 9, len: 0.06 + 0.03 * I, width: 0.013 }); } else FX.spark(tip.x, tip.y + 0.01, tip.z, D[0] * speed * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide, crand(0.6, 2.6), D[1] * speed * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide,
        { cold: true, color: '#ffffff', life: crand(0.1, 0.24), grav: 9, len: 0.05 + 0.03 * I, width: 0.012 });
      b.dustAcc += dt * lerp(B.dust[0], B.dust[1], I) * k * mul * this.ctxDust(b.ck);
      for (; b.dustAcc >= 1; b.dustAcc--) { const f = cchance(0.65) ? tip : (J['boot' + (b.lead === 'R' ? 'L' : 'R')]?.treadWorld || rear.pos);
        if (st) { const d = fan(1); FX.dust(f.x, f.y, f.z, 1, { dir: [d[0], d[1]], speed: 2 + 3 * I * k, up: 0.4, size: [0.12, 0.3], life: [0.3, 0.6] }); continue; }
        const j = crand(-0.75, 0.75) * (wide - 0.4); FX.dust(f.x, f.y, f.z, 1, { dir: [D[0] + Rx * j, D[1] + Rz * j], speed: 1.5 + 2.5 * I * k, up: 0.35, size: [0.1, 0.24], life: [0.25, 0.5] }); }
      if (!b.trail) b.trail = tip.clone();
      if (e === Player && b.ck * b.hk > 0) this.scarDrag(b, tip, st ? (0.035 + 0.02 * I) * b.ck : 1.3 * (0.03 + 0.02 * I) * b.ck, st ? 1.2 + 1.5 * I : 1.7 * (1.2 + 1.5 * I), I); // (the heel's scar drawn as it drags, 2026-12-07)
    }
    if (b.weld && b.trail && !b.scorched) { b.scorched = true; const tip = b.ck * b.hk > 0 ? J['boot' + b.lead]?.treadWorld : null; // (the heel's line on the tarmac, at the sprint; none at the jog)
      if (tip && !st && typeof Impact !== 'undefined') { // (a pivot's scar: the stabbed heel's slide, then its hook round onto the new way, in short pieces)
        const W = 1.3 * (0.03 + 0.02 * I) * b.ck, L0 = Math.max(Math.hypot(tip.x - b.trail.x, tip.z - b.trail.z), lerp(0.8, 1.6, I)), E = 1.7 * (1.2 + 1.5 * I); // (30% wider and deeper than the stop's: it has to read from the chase camera)
        if (e === Player) this.scarDrag(b, tip, W, E, I, true); else Impact.hit(E, 'line', [tip.x - D[0] * L0, tip.y, tip.z - D[1] * L0], [D[0], 0, D[1]], { W, L: L0, dust: false, cold: true }); // (Vee's slide drawn as it dragged: only its last piece now)
        const h0 = Math.atan2(D[0], D[1]), dh = wrapAngle(Math.atan2(b.N[0], b.N[1]) - h0); let x = tip.x, z = tip.z;
        if (b.cx) b.cx.hook = { x, y: tip.y, z, h0, dh, W, E, I }; // (Player's hook drawn round with the twist, a piece a frame after the plant: SHEETS.brake 'sweep')
        else for (let j = 1; j <= 4; j++) { const h = h0 + dh * (j - 0.5) / 4, dx = Math.sin(h), dz = Math.cos(h), l = 0.16 + 0.06 * I; Impact.hit(E, 'line', [x, tip.y, z], [dx, 0, dz], { W: W * (1 - 0.08 * j), L: l, dust: false, cold: true }); if (e === Player) this.hotScar([x, tip.y, z], [dx, 0, dz], l, W * (1 - 0.08 * j), 0.3 * I); x += dx * l; z += dz * l; } }
      if (tip && st && typeof Impact !== 'undefined') { const dx = tip.x - b.trail.x, dz = tip.z - b.trail.z, L = Math.max(Math.hypot(dx, dz), lerp(B.mark[0], B.mark[1], I));
        if (e === Player) this.scarDrag(b, tip, (0.035 + 0.02 * I) * b.ck, 1.2 + 1.5 * I, I, true); else Impact.hit(1.2 + 1.5 * I, 'line', [tip.x - D[0] * L, tip.y, tip.z - D[1] * L], [D[0], 0, D[1]], { W: (0.035 + 0.02 * I) * b.ck, L, dust: false, cold: true }); } // (Vee's: drawn as it dragged, its last piece now) // (the heel's scar on the floor, 1.2-2.5 m)
    }
  },
  // the body over it: channels on the stride's pose (mvVeeRun), weighted by w.bk
  brakeBody(e, w, out) {
    const b = e.vm.brake, B = this.BRAKE, I = b.I, k = w.bk; if (!b || !(k > 0)) return;
    const tz = b.tz, pre = tz < 0, sg = b.sg, set = (c, v) => { out[c] = lerp(out[c], v, k); };
    const depth = sstep(0, 0.45, b.u), biteK = pre ? sstep(0.55, 0.92, b.u) : 1 - sstep(0.02, 0.07, tz);
    let hy, lean, hz, yaw, cYaw, roll, hdP, look = 0, tip, cl = 0, hx = 0, pR = 0;
    if (b.kind !== 'pivot') {
      const riseT = this.homeT(b)[3], up = pre ? 0 : (x => 1 - (1 - x) * (1 - x))(clamp01((tz - B.stepT0) / riseT)); // (the rise is the steps home: up with them, its speed falling from the first frame to none as the second boot lands)
      const back = d2r(lerp(B.back[0], B.back[1], I)), plunge = d2r(lerp(B.plunge[0], B.plunge[1], I)), hzB = lerp(B.hz[0], B.hz[1], I);
      hy = lerp(lerp(-0.06, lerp(B.hy[0], B.hy[1], I), depth) - lerp(B.bite[0], B.bite[1], I) * biteK, B.home.hy, up);
      // the torso: back against the skid; on the bite plunged forward in two frames; recovering to her stand through the step
      if (pre) lean = lerp(d2r(4), -back, sstep(0.05, 0.5, b.u));
      else { const a = Ease.outCubic(sstep(0, 0.035, tz)); lean = lerp(lerp(-back, plunge, a), VEE_IDLE.spine.lumbarPitch, up); } // (r3: into her stand's spine with the rise, so the stand takes it over without a move of its own)
      b.hzEnd = B.home.hz; // (her stand's hips, over her root: the feet come home to them, stepFoot)
      hz = pre ? hzB * sstep(0, 0.5, b.u) : lerp(hzB + 0.05 * sstep(0, 0.035, tz), b.hzEnd, up);
      const tw = pre ? sstep(0, 0.5, b.u) : 1 - up;
      const Q = VEE_IDLE.pose, st = pre ? 0 : up; // (r3: the rise ends in the stand's own body, its contrapposto and all: idleTall)
      yaw = sg * d2r(lerp(B.twist[0], B.twist[1], I)) * tw + Q.yaw * st; cYaw = -sg * d2r(lerp(B.counter[0], B.counter[1], I)) * tw + Q.cYaw * st; roll = -sg * d2r(lerp(B.side[0], B.side[1], I)) * tw + Q.roll * st; // (leaned off the slide, a drift's)
      hx = Q.hx * st; pR = Q.pR * st;
      roll += sg * B.level[pre ? 0 : 1] * Math.sin(Math.abs(yaw)) * lean; // (r2, the director: "a weird lean rightwards during her drift": the lean back and the bite's plunge are about her twisted pelvis and tipped her ~7-9° sideways with them; this rolls that back out, so the weight goes back against her path, not off it)
      cl = pre ? d2r(lerp(B.chest[0], B.chest[1], I)) * sstep(0.05, 0.5, b.u) : lerp(d2r(lerp(B.chest[0], B.chest[1], I)), VEE_IDLE.spine.chestPitch, up); // (the chest tucked over the brace)
      hdP = lerp(-lean * 0.75 + d2r(5) * biteK, Q.hdP, st);
      tip = lerp(lerp(B.pelvis[0], B.pelvis[1], I), VEE_IDLE.spine.pelvisPitch + 0.025 * Math.sin(TAU * w.phase), st); w.bkUp = up; // (finishRun: the stand's pelvis at the end, the stride's frozen roll taken out)
    } else {
      const P = B.pivot, S = b.s, lk = pre ? 0 : clamp01(tz / B.launchT), coil = pre ? sstep(0.1, 0.85, b.u) : 1 - Ease.outCubic(sstep(0, 0.7, lk));
      // (the launch stays low and drives out, ~0.85 m, the lean steep; the rise is the release's, over the second stride: w.bk, hipFollow)
      hy = lerp(lerp(-0.06, lerp(P.hy[0], P.hy[1], I), depth) - lerp(B.bite[0], B.bite[1], I) * biteK, lerp(P.launchHy[0], P.launchHy[1], I), Ease.outCubic(sstep(0, 0.45, lk)));
      lean = pre ? -d2r(5) * coil : lerp(-d2r(5), d2r(lerp(P.lean[0], P.lean[1], I)), Ease.outCubic(sstep(0, 0.5, lk)));
      hz = pre ? 0 : P.hz * Ease.outCubic(lk);
      yaw = -S * d2r(16) * coil; cYaw = S * d2r(22) * coil; roll = -S * d2r(lerp(P.roll[0], P.roll[1], I)) * coil;
      hdP = -lean * 0.6;
      const rem = Math.abs(b.turn) * (1 - this.visFrac(b)); look = Math.min(d2r(75), rem) * sstep(0, 0.3, b.u);
      tip = lerp(B.pelvis[0], B.pelvis[1], I) * coil; w.bkUp = 0;
    }
    out.hy = lerp(out.hy, this.hipFollow(w, lerp(out.hy, hy, k)), Math.min(1, k * 40)); // (the follower's own: hipFollow)
    set('hx', hx); set('hz', hz); set('lean', lean); set('cLean', cl); set('yaw', yaw); set('cYaw', cYaw); set('roll', roll); set('pR', pR); set('hdP', hdP);
    out.hdY = out.yaw + out.cYaw - (b.kind === 'pivot' ? b.s * look * k : 0);
    w.bkTip = tip; // (the pelvis' tip: finishRun)
  },
  // the arms over the stride's carry (runCarry), on this tick's torso. Sheathed: the left hand clamping the saya; the right flung wide and
  // low behind her through the skid (35-50° out), snapped onto the tsuka on the bite. Drawn: through the skid the sword arm swept out low
  // and wide behind her, the blade ~40° off the saya's line, the tip snapped forward into a low diagonal guard on the bite; the free hand
  // low over the lead knee. The pivot: the blade trailing the whip ~30° before it is pulled into the run's carry
  brakeCarry(e, p, J, w, drawn) {
    const b = e.vm.brake, k = w.bk; if (!(k > 0) || !b) return;
    const s = e.scale || 1, I = b.I, R = _vkR, L = _vkL, pv = b.kind === 'pivot', tz = b.tz;
    const g = pv ? 0 : tz < 0 ? 0 : Ease.outCubic(sstep(0, 0.04, tz)), gS = pv || tz < 0 ? 0 : Ease.inOutSine(sstep(this.BRAKE.stepT0, this.BRAKE.stepT0 + 0.12, tz)); // (the snap to guard on the bite; sheathed, the hilt only as she rises)
    const kk = pv && tz >= 0 ? k * (1 - sstep(0.3, 1, clamp01(tz / this.BRAKE.launchT))) : k;
    if (!drawn) {
      this.hip(e, p, L, _vkF, J); L.addScaledVector(_vkF, 0.05 * s).y += 0.012 * s;
      if (pv) { // (the pivot: the elbow bent through the skid, then ripped forward and across her chest on the whip; the sprint's lower and wider)
        const rip = tz < 0 ? 0 : Ease.outCubic(sstep(0, 0.05, tz));
        this.armHand(e, J, p, 'R', lerp(-0.25, lerp(1.0, 1.25, I), rip), d2r(lerp(85, lerp(95, 80, I), rip)), lerp(0.24, lerp(-0.12, 0.02, I), rip), R);
        if (rip > 0 && I > 0.5) R.y -= 0.08 * s * rip * (I - 0.5) * 2;
      } else { const wd = tz < 0 ? sstep(0, 0.6, b.u) : 1; // (flung wide and low off her side through the skid and the bite: her width from behind)
        this.armHand(e, J, p, 'R', lerp(-0.62, -0.35, wd), d2r(lerp(16, 42, wd)), lerp(lerp(0.36, 0.44, I), lerp(0.58, 0.7, I), wd), R); R.y -= 0.15 * s * wd; }
      const gg = pv ? 0 : gS; if (gg > 0) { this.hiltHand(e, p, J, _vkU); R.lerp(_vkU, gg); }
    } else {
      const pf = pv && tz >= 0 ? Ease.outCubic(sstep(0, 0.05, tz)) : 0; // (the pivot's launch: the sword arm's elbow bent in to ~120°, the blade whipped in close)
      this.armHand(e, J, p, 'R', lerp(-0.95, 0.45, g), d2r(lerp(lerp(18, 52, g), 62, pf)), lerp(lerp(0.34, 0.42, I), 0.1, g), R);
      this.armHand(e, J, p, 'L', 0.55, d2r(40), 0.03, L); L.y -= 0.1 * s;
    }
    this.runHand(e, p, J, 'R', R, kk); this.runHand(e, p, J, 'L', L, kk);
    if (!drawn) return;
    const fwd = p.yaw + p.cYaw;
    let bY = fwd + d2r(180) + d2r(40) * (pv ? 0.3 : 1), bP = d2r(-26);
    if (pv) bY += (tz < 0 ? 0 : -b.s * d2r(30) * Math.sin(Math.PI * clamp01(tz / this.BRAKE.launchT)));
    else if (g > 0) { bY = lerp(bY, fwd + d2r(18), g); bP = lerp(bP, d2r(-24), g); }
    p.bY += wrapAngle(bY - p.bY) * kk;
    p.bP = lerp(p.bP, bP, kk);
    p.bR += wrapAngle(d2r(190) - p.bR) * kk;
  },
  footEvent(e, type, side, at, load) {
    return { type, side, tick: Math.round(e.time * 120), worldPos: at.toArray(), surface: World.surfaceAt(at.x, at.y, at.z), load };
  },
  // The target is a flat boot origin. Its heel and ball anchor use the same
  // yaw and world point through their respective parts of stance.
  walkLanding(e, side, until, rate, out) {
    const vx = e.vx, vz = e.vz, speed = Math.hypot(vx, vz), yaw = Math.atan2(vx, vz);
    const s = e.scale || 1, reach = 0.5 * VEE_WALK_DUTY * speed / rate + VEE_WALK_FWD * clamp01(speed / MV.WALK) * s;
    const lat = (side === 'R' ? 1 : -1) * VEE_WALK_TRACK * 0.5 * s;
    // (2026-12-02, the user circling W, D, S, A at a walk: the legs split 60-80 cm wide. Her velocity carried straight on out of a tight turn
    // flung the landing off the circle: the look-ahead shortens as the heading turns, and the landing stays in a corridor about where she
    // will be, in her facing's frame: a hand out to its own side (4 cm across at most), a hand behind, a stride ahead. A straight walk never reaches either)
    const turn = Math.abs(e.vm?.walk?.turn || 0), ahead = until / (1 + turn * 0.45), px = e.x + vx * ahead, pz = e.z + vz * ahead;
    out.set(px + Math.sin(yaw) * reach - Math.cos(yaw) * lat, e.y, pz + Math.cos(yaw) * reach + Math.sin(yaw) * lat);
    const rx = -Math.cos(e.yaw), rz = Math.sin(e.yaw), fx = rz, fz = -rx, dx = out.x - px, dz = out.z - pz;
    const sg = side === 'R' ? 1 : -1, lx = dx * rx + dz * rz, lz = dx * fx + dz * fz, cx = sg * clamp(sg * lx, -0.04 * s, 0.14 * s), cz = clamp(lz, -0.14 * s, 0.46 * s);
    if (cx !== lx || cz !== lz) out.set(px + rx * cx + fx * cz, e.y, pz + rz * cx + fz * cz);
    out.y = World.groundAt(out.x, out.z, e.y + 0.32);
    return yaw;
  },
  // a planted foot through a spin (2026-12-02, the WASD circle): left where it landed while she turned 180-360° under it, it ended far out
  // to her side or across her. Past 30° off her heading the boot pivots toward it; past 16 cm out to its side, or 6 cm across her midline,
  // it is drawn back in. A straight walk never comes near either (its feet ±3 cm out, its turn under a few degrees)
  plantGuard(e, w, q, s, tight = false) {
    const c = Math.cos(e.yaw), sn = Math.sin(e.yaw), dx = q.flat.x - e.x, dz = q.flat.z - e.z, sg = q.side === 'R' ? 1 : -1, u = sg * (-c * dx + sn * dz), drift = wrapAngle(e.yaw - q.yaw);
    const lo = (tight ? -0.012 : -0.06) * s, hi = (tight ? 0.082 : 0.16) * s;
    const turn = d2r(tight ? 18 : 30);
    if (Math.abs(drift) <= turn && u >= lo && u <= hi) return;
    const k = 1 - Math.exp(-(tight ? 34 : 16) * (w.dt || 0));
    if (Math.abs(drift) > turn) q.yaw += (drift - Math.sign(drift) * turn) * k;
    if (u < lo || u > hi) { const d = sg * (clamp(u, lo, hi) - u) * k; q.flat.x += -c * d; q.flat.z += sn * d; }
  },
  walkBoot(e, flat, yaw, pitch, down, phase) {
    const pivotZ = pitch < 0 ? VEE_BOOT_HEEL : pitch > 0 ? VEE_BOOT_BALL : 0;
    const distance = pivotZ * (e.scale || 1);
    const treadWorld = new V3(flat.x + Math.sin(yaw) * distance, flat.y, flat.z + Math.cos(yaw) * distance);
    const B = veeBootTransform({ yaw, pitch, roll: 0, pivotZ, treadWorld, ankleOffset: VEE_BOOT_ANKLE, down, phase }, e.scale || 1);
    // (2026-12-06: rolled up about the ball, the rigid sole's flat toe past it went 5.6 cm under the floor at every toe-off: the boot is
    // lifted by just what its toe's end would have sunk, so it rolls over the toe there; anywhere the toe is clear of the floor, as it was)
    if (pitch > 0) {
      const toe = VEE_HEEL_ROWS.at(-1), s = e.scale || 1, at = _vmB.set(0, toe[2] * s, toe[0] * s).applyQuaternion(B.quaternion).add(B.origin);
      const sink = World.groundAt(at.x, at.z, e.y + 0.32) - at.y;
      if (sink > 0) { B.origin.y += sink; B.treadWorld.y += sink; }
    }
    return B;
  },
  // the pose hook's last word (vee.js): the stride's or the stand's finish, then the coaxial draw and sheathe on that final torso
  finishWalk(e, p) {
    // the saya settling into its rest in her obi while she stands or walks sheathed, and stabilized by her left hand during run (sayaCalm)
    const m = this.st(e), a = e.anim, dt = clamp(e.time - (m.srT ?? e.time), 0, 0.05); m.srT = e.time;
    const rest = e.vGrip === VG.SHEATH && !m.tr && !a.overlay && !(a.clip && !a.done) && (a.proc === mvVeeWalk || this.idleV2(e)) ? 1 : 0;
    m.sayaRest = (m.sayaRest ?? rest) + (rest - (m.sayaRest ?? rest)) * (1 - Math.exp(-VCX.SAYA_REST.rate * dt));
    const calm = a.proc === mvVeeRun && !a.clip && !a.overlay ? 1 : 0;
    m.sayaCalm = (m.sayaCalm ?? calm) + (calm - (m.sayaCalm ?? calm)) * (1 - Math.exp(-12 * dt));
    // (Beat 3: the saya streamlined with the sprint and the rush, VCX.SAYA_SPRINT; 0 at a walk or a jog)
    const run = calm && m.run?.active ? m.run : null;
    for (const [key, to] of [['sayaSprint', run ? run.spK || 0 : 0], ['sayaRush', run ? run.hiK || 0 : 0]]) {
      const x = m[key] === undefined ? to : damp(m[key], to, VCX.SAYA_SPRINT.rate, dt);
      m[key] = to === 0 && x < 1e-4 ? 0 : x;
    }
    if (e.onGround && (e.anim.proc === mvVeeRun || e.anim.proc === mvVeeWalk)) m.runT = e.time; // (the stand's settle tidies its feet out of her walk or run: settleFeet)
    if (e.anim.proc === mvVeeRun && !e.anim.clip) this.finishRun(e, p);
    else if (e.anim.proc === mvVeeWalk && !e.anim.clip) this.finishStride(e, p);
    else this.finishIdle(e, p);
    this.coax(e, p);
    // Turning sharply while freely jogging or walking drawn never leaves an attack slash smear across her legs.
    if (e.smear && e.state === 'free' && !(e.parryWin > 0) && !(e.vfl && e.vfl.u > 0) && (a.proc === mvVeeRun || a.proc === mvVeeWalk || this.idleV2(e))) e.smear.hist.length = 0;
  },
  runBoot(e, w, q, phase, weight, J) {
    const R = VEE_RUN, s = e.scale || 1, duty = w.duty, down = phase < duty, sg = q.side === 'R' ? 1 : -1;
    const step = down ? phase / duty : (phase - duty) / (1 - duty);
    const yaw = e.yaw + wrapAngle(w.hd - e.yaw) * w.straight;
    const flat = w.flat || (w.flat = new V3());
    // (Beat 3: the swing keys scaled to the stage's sweep (the stance still sweeps exactly its own travel, key units of R.travel), the whole
    // stride moved behind the hips as the line leans, the swing's clearance raised, the push's toe pitched further; at the extremes the
    // piston's own swing, VEE_PISTON)
    const F = VEE_FAST, U = VEE_ULTRA, hi = w.hiK || 0, fast = w.spK + hi > 0, tS = w.travel / R.travel, back = fast ? F.back * w.spK + U.back * hi : 0;
    const target = z => flat.copy(J.hip).addScaledVector(J.F, (z * tS * w.reach - back) * s).addScaledVector(J.Rt, (sg * R.track * 0.5 - e.anim.pose.hx) * s);
    const corridor = at => {
      const x = sg * ((at.x - e.x) * J.Rt.x + (at.z - e.z) * J.Rt.z);
      const d = sg * (clamp(x, -0.012 * s, 0.098 * s) - x);
      at.addScaledVector(J.Rt, d);
    };
    let pitch, bootYaw;
    if (down) {
      target(R.swing.at(-1)[1] - R.travel * step);
      if (!q.down) {
        // Backdate the landing to the phase crossing. The plant's only moves after this are the turn and reach guards.
        q.flat.copy(flat);
        q.flat.y = World.groundAt(q.flat.x, q.flat.z, e.y + 0.32);
        q.yaw = yaw;
        q.release = null;
      } else if (!q.weld) this.plantGuard(e, w, q, s, true);
      if (!q.weld) corridor(q.flat); // (the drive's welded push boot stands where it stood till it leaves: driveTick)
      q.departure.subVectors(q.flat, flat).setY(0);
      flat.copy(q.flat);
      const push = fast ? lerp(lerp(F.push[0], F.push[1], w.spK), F.push[2], hi) : R.push;
      pitch = R.strike * (1 - sstep(0, 0.24, step)) + push * sstep(0.49, 1, step);
      if (w.dk > 0 && q.side === w.dkPush) pitch += 0.45 * w.dk * sstep(0.15, 1, step); // (the drive's push boot up onto its ball and driven through it: driveTick)
      bootYaw = q.yaw;
    } else {
      const weld = q.weld; q.weld = false;
      const edge = w.edge || (w.edge = [0, 0, 0]); edge[0] = -R.travel * (1 - duty) / duty; // (the boot's speed against the pelvis at toe-off and strike: the ground's)
      let [z, lift, angle] = veeWalkKeys(R.swing, step, w.keys, false, edge);
      if (w.spK > 0) { const L = veeWalkKeys(VEE_STEP.swing, step, w.leapKeys || (w.leapKeys = []), false, edge); z = lerp(z, L[0], w.spK); lift = lerp(lift, L[1], w.spK); angle = lerp(angle, L[2], w.spK); }
      if (hi > 0) { edge[1] = 0; const L = veeWalkKeys(VEE_PISTON.swing, step, w.leapKeys || (w.leapKeys = []), false, edge); z = lerp(z, L[0], hi); lift = lerp(lift, VEE_PISTON.stroke(step), hi); angle = lerp(angle, L[1], hi); }
      target(z).addScaledVector(q.departure, 1 - sstep(0, 0.32, step));
      flat.y = Math.max(e.y, World.groundAt(flat.x, flat.z, e.y + 0.32)) + lift * (fast ? 1 + F.lift * w.spK * (1 - hi) : 1) * s;
      if (q.down && (w.straight < 0.9 || weld)) q.release = q.lastTread; // (and the drive's welded boot: it leaves from where it stood)
      if (q.release) flat.lerp(q.release, 1 - sstep(0, 0.16, step));
      if (weld) q.wRel = true; else if (q.down) q.wRel = false;
      if (q.wRel) { const c0 = (w.wRelC || (w.wRelC = new V3())).copy(flat); corridor(flat); flat.lerp(c0, 1 - sstep(0, 0.3, step)); } else corridor(flat); // (the welded boot's stance width eased into the stride's)
      pitch = angle; bootYaw = q.yaw + wrapAngle(yaw - q.yaw) * sstep(0, 0.62, step);
    }
    // the brake-skid (skidK) and the coil it settles into (lockK): the right boot planted ahead on its stiletto's tip, toes up, the left
    // braced back on its ball; locked, the right flat-footed under her knee and the left on its toes behind, a sprinter's blocks. Each boot
    // eased from wherever the stride had it, the planted one carried along the ground with her (the skid itself)
    const sk = w.skidK || 0; let heel = 0;
    if (sk > 0) {
      const lk = w.lockK || 0, S = VEE_SKID[q.side], c = w.coilK || 0;
      const zz = lerp(S.z[0], S.z[1] - (q.side === 'L' ? 0.04 * c : 0), lk);
      _vmY.set(e.x, 0, e.z).addScaledVector(J.F, zz * s).addScaledVector(J.Rt, S.x * s);
      _vmY.y = World.groundAt(_vmY.x, _vmY.z, e.y + 0.32);
      flat.lerp(_vmY, sk);
      pitch = lerp(pitch, lerp(S.t[0], S.t[1], lk), sk);
      bootYaw += wrapAngle(e.yaw - S.a * (q.side === 'R' ? 1 : -1) - bootYaw) * sk;
      heel = q.side === 'R' ? sk * (1 - lk) : 0;
    }
    const p0 = w.from, side = q.side;
    pitch = lerp(p0['t' + side], pitch, weight);
    const fromYaw = e.yaw - p0['f' + side + 'a'];
    bootYaw = fromYaw + wrapAngle(bootYaw - fromYaw) * weight;
    // The rigid sole extends beyond the ball. Keep the toe end on the floor as the boot rolls over it.
    const toe = VEE_HEEL_ROWS.at(-1), tip = VEE_HEEL_SPIKE.tip; // (in the skid the right boot rides its stiletto's tip, toes up)
    let B = veeBootTransform({ yaw: bootYaw, pitch, roll: 0, pivotZ: VEE_BOOT_BALL, contactZ: lerp(toe[0], tip[0], heel), contactY: lerp(toe[2], tip[1], heel),
      treadWorld: flat.clone(), ankleOffset: VEE_BOOT_ANKLE, down: down || sk > 0.5, phase }, s);
    const bf = w.bkF && w.bkF[q.side]; // (System A's brake: the boot where the brake has it, brakeFeet)
    if (bf) { const bb = this.brakeBoot(e, bf, phase), rk = e.vm.brake?.rel ? 1 - Ease.inOutSine(clamp01(e.vm.brake.rel / this.BRAKE.relT)) : 1; // (in the release, the stride's boot taken back by w.bk)
      if (rk >= 1) B = bb; else { B.origin.lerp(bb.origin, rk); B.quaternion.slerp(bb.quaternion, rk); B.treadWorld.lerp(bb.treadWorld, rk); B.pitch = lerp(B.pitch, bb.pitch, rk); B.yaw = B.yaw + wrapAngle(bb.yaw - B.yaw) * rk; } }
    veeBootAnkle(B, s, q.ankle);
    const shift = w.shift || (w.shift = new V3());
    if (weight < 1 && !(w.dkSeed && side === w.dkPush0)) {
      shift.copy(J.root).addScaledVector(J.F, p0['f' + side + 'z'] * s).addScaledVector(J.Rt, p0['f' + side + 'x'] * s);
      shift.y += p0['f' + side + 'y'] * s;
      shift.sub(q.ankle).multiplyScalar(1 - weight);
      B.origin.add(shift); B.treadWorld.add(shift); q.ankle.add(shift);
      // (2026-12-07: out of a dash the blend toward the dash's feet drove the planted boot's toe 12 cm into the floor: it stands on it)
      // (2026-12-07 r2: and its heel: landing a jump into the run, the swing boot's tread sat on the floor heel-down, its spike 22 mm under)
      { const g = World.groundAt(B.treadWorld.x, B.treadWorld.z, e.y + 0.32), hl = _vmH.set(0, tip[1] * s, tip[0] * s).applyQuaternion(B.quaternion).add(B.origin);
        const sink = Math.max(g - B.treadWorld.y, World.groundAt(hl.x, hl.z, e.y + 0.32) - hl.y); if (sink > 0) { B.origin.y += sink; B.treadWorld.y += sink; q.ankle.y += sink; } }
    }
    const socket = J['hp' + side], reach = (e.build.th + e.build.sh) * s - 0.003, planted = down || sk > 0.5 || (!!bf && !e.vm.brake?.rel);
    shift.subVectors(socket, q.ankle);
    const d = shift.length();
    const swingReach = veeLegReach(e.build, d2r(12)) * s, easeReach = 0.0035 * s;
    if (d > (planted ? reach : swingReach - easeReach)) {
      if (planted) {
        // Keep the pivot on the ground through a hard turn or a step down.
        const h = Math.hypot(shift.x, shift.z), most = Math.sqrt(Math.max(0, reach ** 2 - shift.y ** 2));
        shift.y = Math.max(0, shift.y - reach);
        const k = h > most ? (h - most) / h : 0;
        shift.x *= k; shift.z *= k;
      } else {
        const planned = swingReach - easeReach * Math.exp(-(d - swingReach + easeReach) / easeReach);
        shift.multiplyScalar((d - planned) / d);
      }
      B.origin.add(shift); B.treadWorld.add(shift); q.ankle.add(shift);
      if (down) { q.departure.x += shift.x; q.departure.z += shift.z; }
    }
    if (sk > 0.02 && down && !bf) q.flat.copy(B.treadWorld); // (the planted boot skids with her: let go, it is down where it was drawn)
    const quiet = weight < 1 || sk > 0.2 || !!bf; // (no footfalls in the skid: its scrape is its own, movement.js; the brake's are its own, brakeTick)
    if (down && q.down === false && !quiet) {
      w.events.push(this.footEvent(e, 'forefoot', side, B.treadWorld, 1));
      if (hi > 0.06) { w.stepN = (w.stepN || 0) + 1; q.touchAt = e.time; q.touchPos.copy(B.treadWorld); q.freshTouch = true; }
    }
    // (a start's first strike, and a dash's: the stride still blending in, so it's heard when the boot is drawn on the floor; the grit and the rings wait for the next)
    if (!down || sk > 0.2) q.first = false; else if (q.down === false && quiet) q.first = true;
    if (q.first && B.treadWorld.y - World.groundAt(B.treadWorld.x, B.treadWorld.z, e.y + 0.32) < 0.012) { q.first = false; w.events.push(this.footEvent(e, 'strike', side, B.treadWorld, 0.9)); }
    if (!down && q.down && !quiet) {
      w.events.push(this.footEvent(e, 'toeOff', side, q.lastTread, 0.38));
      if (hi > 0.06) { q.offAt = e.time; q.offPos.copy(q.lastTread || B.treadWorld); q.freshOff = true; }
    }
    if (down) q.lastTread = B.treadWorld;
    q.band = down ? 'forefoot' : 'swing'; q.down = down;
    return B;
  },
  finishRun(e, p) {
    const m = e.vm, w = m.run, roll = Math.sin(TAU * w.phase), twist = Math.cos(TAU * (w.phase - 0.05)), J = _veeTorso;
    if (m.idle2) m.idle2.on = false;
    const own = !!e.anim.overlay || (m.tr && m.tr.how === 'flip');
    const weight = sstep(0, w.blend, w.age);
    // The run supplies its own ribcage and turn response. Keep manner's look, breath and effort.
    p.roll -= e.bankK || 0; p.cLean -= e.rock || 0; p.hdP += (e.rock || 0) * 0.5;
    // (Beat 3: the pelvis tipping on with the line: at the extremes under the lumbar, one straight line with it; in the skid and the coil
    // braced under the crouch)
    const F = VEE_FAST, U = VEE_ULTRA, hi = w.hiK || 0, sk = w.skidK || 0;
    let tip = w.spK + hi > 0 ? F.pelvis * w.spK + U.pelvis[0] * hi + U.pelvis[1] * (w.ovK || 0) * hi : 0;
    if (sk > 0) tip = lerp(tip, lerp(VEE_SKID_BODY.pelvis[0], VEE_SKID_BODY.pelvis[1], w.lockK || 0) - 0.14, sk);
    const bk = w.bk || 0; if (bk > 0) tip = lerp(tip, (w.bkTip || 0) - 0.14, bk); // (System A's brake: brakeBody)
    if (w.dk > 0) tip += w.dkTip || 0; // (System B's drive: driveBody)
    const v = p._vee = { gait: 'run', pelvisPitch: lerp(w.spineFrom?.pelvisPitch ?? 0, 0.14 - 0.025 * roll * (1 - sk) * (1 - 0.8 * hi) + tip, weight),
      lumbarPitch: p.lean, chestPitch: p.cLean, headRoll: 0.038 * roll * weight * (1 - sk) * (1 - U.calm * hi),
      shRF: -0.02 * twist * weight, shLF: 0.02 * twist * weight, armPoleMode: 'loco', kneePoleMode: 'narrow',
      armSoft: hi > 0 ? lerp(0.04, 0.006, hi) : 0.04 }; // (the extremes' long sword arm near straight: rig.js ik3's soft band narrowed)
    if (bk > 0 && w.bkUp > 0) { const u = bk * w.bkUp, S = VEE_IDLE.spine; for (const c of ['lumbarRoll', 'lumbarYaw', 'chestRoll', 'chestYaw', 'headRoll', 'shRF', 'shLF']) v[c] = lerp(v[c] || 0, S[c], u); } // (r3: a stop's rise ends in the stand's whole spine: idleTall takes it over still)
    p.lean = p.cLean = 0;
    // the face goes with the spine as the line flattens (rig.js faceSpine): at a sprint a little, at the extremes the whole way
    e.faceSpine = lerp(lerp(clamp01(w.spK * 0.45 + hi * 0.55), 0.7, sk), 0.6, bk * (1 - (w.bkUp || 0))); // (a stop's risen stand hands the face back to the idle's)
    if (w.dk > 0) e.faceSpine = lerp(e.faceSpine, 0.65, w.dk);
    const clw = this.clCarryW(m, e.time); if (clw > 0) { // (round 7 drafts: the standing hold's one-piece torso (no _vee) let go with its pose: its twist and chest pitch in the lumbar too, the face off the spine)
      const cl = v.chestPitch || 0; v.lumbarPitch += clw * cl; v.chestPitch = cl - clw * cl; v.lumbarYaw = clw * (p.cYaw || 0); v.chestYaw = -clw * (p.cYaw || 0);
      v.pelvisPitch = lerp(v.pelvisPitch, 0, clw); e.faceSpine = lerp(e.faceSpine, 0, clw); }
    if (w.ck > 0) v.headRoll += w.ckHR || 0; // (System D's cut: the head counter-rolled against the bank, eyes level)
    this.footfall(p, v, w, weight * (1 - sk) * (1 - bk));
    rigTorso(e, J, p);
    for (const [i, q] of w.feet.entries()) {
      const B = v['boot' + q.side] = this.runBoot(e, w, q, veeCycle(w.phase + i * 0.5), weight, J);
      this.footChannels(e, p, q.side, q.ankle);
      p['f' + q.side + 'a'] = wrapAngle(e.yaw - B.yaw);
      p['t' + q.side] = B.pitch;
    }
    const passes = Math.floor((w.phase - 0.5 - w.duty / 2) * 2); // (the swing boot passing the other's mid-contact)
    if (w.passAt !== undefined && passes !== w.passAt && weight === 1) {
      const side = passes % 2 === 0 ? 'R' : 'L', foot = w.feet[side === 'R' ? 0 : 1];
      const pace = foot.prev ? foot.ankle.distanceTo(foot.prev) / Math.max(w.dt, 1e-4) : 0;
      w.events.push({ type: 'pass', side, tick: Math.round(e.time * 120), load: clamp(pace / 13, 0.22, 1) });
    }
    w.passAt = passes;
    for (const q of w.feet) { q.prev = q.prev || new V3(); q.prev.copy(q.ankle); }
    if (!own) this.runCarry(e, p, J, w, weight, twist);
    if (!own && bk > 0) this.brakeCarry(e, p, J, w, e.vGrip !== VG.SHEATH);
    if (!own && w.ck > 0 && m.cut && e.vGrip !== VG.SHEATH) p.bY -= m.cut.s * d2r(this.CUT.fin) * m.cut.K * w.ck; // (drawn, the blade swept out across the outside of the turn: a fin against the bank)
    this.keepVee(e, p, v, false);
  },
  // each strike answered by the body, in real time off the stride's own phase (VEE_STEP): the hips give and hang back a beat, then drive
  // up and on; the chest nods after them and the head stays on the road. In the rush (VEE_PISTON) a short hard shudder
  footfall(p, v, w, k) {
    const S = VEE_STEP, Q = VEE_PISTON, hi = w.hiK || 0, run = sstep(4, MV.RUN, w.speed), half = (w.phase % 0.5 + 0.5) % 0.5, t = half / w.rate;
    const amp = run * lerp(0.6, 1, Math.max(w.spK, hi)) * k, T = lerp(S.hit, Q.hit, hi), hit = S.pulse(t, T) * amp, late = S.pulse(t - lerp(0.018, 0.006, hi), T * 1.3) * amp;
    p.hy -= lerp(S.give, Q.give, hi) * hit;
    p.hz -= lerp(S.lag, Q.lag, hi) * hit;
    const jolt = lerp(S.jolt, Q.jolt, hi) * late;
    v.chestPitch += jolt; p.hdP -= jolt;
    p.sR -= 0.01 * late; p.sL -= 0.01 * late;
  },
  runCarry(e, p, J, w, weight, twist) {
    const s = e.scale || 1, drawn = e.vGrip !== VG.SHEATH, fast = w.spK + (w.hiK || 0) + (w.skidK || 0) > 0;
    const v = p._vee, poles = drawn ? { poleR: [0.16, -1, -0.84], poleL: [-0.42, -1, -0.66] } : _VEE_POLES.sheathRun;
    const def = [[0.55, -1, -0.35], [-0.55, -1, -0.35]];
    for (const [i, k] of ['poleR', 'poleL'].entries()) {
      const pole = w[k] || (w[k] = (e.vm.lastVee?.[k] || def[i]).slice());
      const to = fast ? this.fastPole(poles[k], k, drawn, w, _vmP0) : poles[k];
      for (let j = 0; j < 3; j++) pole[j] = damp(pole[j], to[j], 18, w.dt);
      v[k] = pole;
    }
    p.grip *= 1 - weight; p.eR *= 1 - weight; p.eL *= 1 - weight;
    const sink = (w.load?.hand || 0) * s; // (the hands and the blade sinking a beat after the hips catch her: moves.js VEE_RUN.follow)
    if (fast) return this.fastCarry(e, p, J, w, weight, twist, drawn, sink);
    if (!drawn) {
      this.sayaHand(e, p, J, weight, 0.042);
      // (2026-12-02: grounded, gruff, economical fighter swing — lower heavier arm (~34-43° flex) riding down beside her hip/outer thigh
      // instead of a dainty 60° princess tuck pumping high across her ribs; both hands on the hilt are the sprint's, Beat 3)
      const fwd = -Math.cos(TAU * (w.phase - 0.03));
      const dk = w.dk || 0; // (the drive: the right hand ripped off the hilt and flung back past her hip)
      this.hangHand(e, p, J, lerp(-0.12 + 0.25 * fwd, -1, dk), lerp(d2r(36) + d2r(7) * fwd, d2r(44), dk), lerp(0.068 - 0.01 * fwd, 0.26, dk), _vmA);
      _vmA.y -= sink;
      this.runHand(e, p, J, 'R', _vmA, weight);
      return;
    }
    // Drawn jog: left hand calmly steadying the stabilized empty saya; right arm long and low behind her right hip (no chicken-wing elbow)
    // with the katana streaming sleekly back-and-down, cutting edge facing down-and-slightly-out in every world heading
    this.sayaHand(e, p, J, weight, 0.03);
    const dk = w.dk || 0, d = 0.51 * s, o = lerp(0.072, 0.2, dk) * s, sw = lerp(-0.36 - 0.04 * twist, -1, dk), h = Math.sqrt(Math.max(0, d * d - o * o)); // (the drive: the sword arm flung back and out, the blade swept out past her hip)
    this.shoulder(e, J, p, 'R', _vmA);
    _vmA.addScaledVector(J.Rt, o).addScaledVector(J.F, Math.sin(sw) * h);
    _vmA.y -= Math.cos(sw) * h + sink;
    this.runHand(e, p, J, 'R', _vmA, weight);
    p.bY += wrapAngle(d2r(160 + 2 * twist - 40 * dk) + p.yaw + p.cYaw - p.bY) * weight;
    p.bP = lerp(p.bP, d2r(-22 + 2 * twist), weight);
    p.bR += wrapAngle(d2r(192) - p.bR) * weight;
  },
  // Beat 3's elbows, blended jog -> sprint (spK) -> the extremes (hiK) -> the brake-skid (skidK): the sprint's (sheathed, both hands at
  // the belt: the right elbow out, low and wide, clear of her ribs; drawn, the sword arm long and low behind her, the free elbow out and
  // down), the extremes' (drawn, the sword arm's elbow streaming back along her line, the free one back under her; sheathed, both pumping
  // tight, back), the skid's (the free hand reaching down ahead for the tarmac)
  fastPole(jog, k, drawn, w, out) {
    const r = k === 'poleR', lk = w.lockK || 0, oc = w.ovChargeK || 0;
    const S = drawn ? (r ? [0.1, -1, -0.55] : [-0.55, -1, -0.35]) : (r ? [0.85, -1, -0.1] : [-0.55, -1, -0.35]);
    // Supersonic elbows: sleek aerodynamic slipstream tuck, ZERO chicken-wing or arm-pump elbows
    const H = drawn
      ? (r ? [0.22, -0.42, -0.88] : [-0.42, -0.48, -0.82])
      : (r ? [lerp(0.26, 0.78, oc), lerp(-0.42, -0.92, oc), lerp(-0.88, -0.18, oc)] : [-0.48, -0.82, -0.42]);
    for (let j = 0; j < 3; j++) {
      const K = r ? (drawn ? [0.3, -0.8, -0.5][j] : S[j]) : lerp(drawn ? -0.5 : S[j], [-0.5, -0.4, -0.75][j], drawn ? 1 : lk);
      out[j] = lerp(lerp(lerp(jog[j], S[j], w.spK), H[j], w.hiK || 0), K, w.skidK || 0);
    }
    return out;
  },
  // a hand streamed back from its shoulder in her heading: `swing` rad back of straight down, `out` m to its side, `d` of the arm's reach
  wingHand(e, J, p, side, swing, out, d, at) {
    const s = e.scale || 1, L = d * (e.build.ua + e.build.fa) * s, o = out * s * (side === 'R' ? 1 : -1), h = Math.sqrt(Math.max(0, L * L - o * o));
    this.shoulder(e, J, p, side, at);
    at.addScaledVector(J.Rt, o).addScaledVector(J.F, Math.sin(swing) * h);
    at.y -= Math.cos(swing) * h;
    return at;
  },
  // either hand from its shoulder in her heading: swung `swing` rad forward of straight down, the elbow bent `flex` (that sets the span),
  // the wrist `out` m out to its own side
  armHand(e, J, p, side, swing, flex, out, at) {
    const b = e.build, d = Math.sqrt(b.ua * b.ua + b.fa * b.fa + 2 * b.ua * b.fa * Math.cos(flex)) / (b.ua + b.fa);
    return this.wingHand(e, J, p, side, swing, out, d, at);
  },
  // Beat 3's carries (docs/refs/vee/sheet2-jog-run-sprint.jpg 3-4, sprint-sword-back.jpg, the 009 Re:Cyborg run), each hand's place
  // blended jog -> sprint (spK) -> the extremes (hiK) -> the brake-skid and its coil (skidK, lockK). Sheathed sprint: both hands on the
  // sword at her belt, the left on the saya by its mouth, the right on the tsuka. Drawn sprint, never two mirrored wings: the sword arm
  // swept back and low beside her right hip, the blade streaming back, and the free hand forward and low before her left hip, guarding,
  // swinging a little against her stride. The extremes: drawn, the sword arm long back along her line with the blade flat over her back
  // and the free arm tucked under her ribs, driving with the leaps; sheathed, both arms pumping tight and fierce (the saya streamlined on
  // her hip, VeeMove.hip). The skid: sheathed, the hands on the saya and the hilt; drawn, the sword arm braced low and back and the free
  // hand low by her front knee; settled into the coil, the free fingertips down on the tarmac
  fastCarry(e, p, J, w, weight, twist, drawn, sink) {
    const s = e.scale || 1, sp = w.spK, hi = w.hiK || 0, ov = w.ovK || 0, sk = w.skidK || 0, lk = w.lockK || 0, R0 = _vmA, L0 = _veC, R1 = _veD, L1 = _vmX;
    const fwdR = -Math.cos(TAU * (w.phase - 0.03)); // (+1: the right hand at its furthest forward, as the left leg is)
    // the jog's own hands (as runCarry places them)
    this.hip(e, p, L0, _vmB, J);
    if (!drawn) {
      L0.addScaledVector(_vmB, VCX.REST * s).y += 0.042 * s;
      this.hangHand(e, p, J, -0.12 + 0.25 * fwdR, d2r(36) + d2r(7) * fwdR, 0.068 - 0.01 * fwdR, R0);
    } else {
      L0.addScaledVector(_vmB, VCX.REST * s).y += 0.03 * s;
      const d = 0.51 * s, o = 0.072 * s, sw = -0.36 - 0.04 * twist, h = Math.sqrt(Math.max(0, d * d - o * o));
      this.shoulder(e, J, p, 'R', R0); R0.addScaledVector(J.Rt, o).addScaledVector(J.F, Math.sin(sw) * h); R0.y -= Math.cos(sw) * h;
    }
    // the sprint's
    if (!drawn) {
      this.hip(e, p, L1, _vmB, J); L1.addScaledVector(_vmB, 0.05 * s).y += 0.012 * s;
      this.hiltHand(e, p, J, R1); R1.addScaledVector(_vmB, 0.02 * s).y -= 0.02 * s; // (on the lower tsuka, at her belt)
    } else {
      this.armHand(e, J, p, 'R', -0.62 - 0.05 * twist, d2r(36), 0.085, R1);
      this.armHand(e, J, p, 'L', 0.42 - 0.12 * fwdR, d2r(62), 0.12, L1);
    }
    R0.lerp(R1, sp); L0.lerp(L1, sp);
    // the extremes': ZERO arm pumping! Asymmetric aerodynamic supersonic silhouette (blade-runner / stealth jet line)
    const oc = w.ovChargeK || 0;
    if (hi > 0) {
      const shear = 0.018 * Math.sin(e.time * 42); // subtle aerodynamic airflow vibration, never a jog swing
      if (drawn) {
        // Drawn: sword arm swept dead-straight back along fuselage; free left arm swept sleekly back-and-low (asymmetric stagger, zero pumping)
        this.armHand(e, J, p, 'R', -1.48 - 0.08 * ov - 0.02 * twist + shear, d2r(12), 0.075, R1);
        this.armHand(e, J, p, 'L', lerp(-1.16 - 0.12 * ov, -0.86, oc) - shear, d2r(lerp(22, 36, oc)), lerp(0.095, 0.065, oc), L1);
      } else {
        // Sheathed: left hand locked cleanly on the streamlined saya mouth/hip; right hand swept sleekly back cutting the slipstream
        // (while Running Overdrive charging, right hand snaps smoothly forward onto the hilt coiled for Mach launch!)
        this.hip(e, p, L1, _vmB, J); L1.addScaledVector(_vmB, 0.045 * s).y += 0.01 * s;
        this.armHand(e, J, p, 'R', -1.30 - 0.14 * ov - 0.02 * twist + shear, d2r(18), 0.085, R1);
        if (oc > 0.01) {
          this.hiltHand(e, p, J, _vmY); _vmY.addScaledVector(_vmB, 0.02 * s).y -= 0.02 * s;
          R1.lerp(_vmY, oc);
        }
      }
      R0.lerp(R1, hi); L0.lerp(L1, hi);
    }
    // the drive's whip (a sprint caught or geared up, driveTick's dkF; over a dash's fading extremes too): the sword hand ripped back and out, off the hilt, and home
    const fw = w.dkF || 0, FL = fw > 0 ? this.DRIVE[e.vm.drive?.kind]?.flare : null;
    if (FL) { if (!drawn) this.hangHand(e, p, J, -1, d2r(44), FL[0], R1);
      else { const d = 0.51 * s, o = FL[0] * s, h = Math.sqrt(Math.max(0, d * d - o * o)); this.shoulder(e, J, p, 'R', R1); R1.addScaledVector(J.Rt, o).addScaledVector(J.F, -Math.sin(1) * h); R1.y -= Math.cos(1) * h; }
      R0.lerp(R1, fw); }
    // the skid's, and the coil's
    if (sk > 0) {
      const gy = World.groundAt(e.x, e.z, e.y + 0.3), down = (side, ahead, x, y, at) => at.set(e.x, gy + y * s, e.z).addScaledVector(J.F, ahead * s).addScaledVector(J.Rt, x * s);
      if (!drawn) {
        this.hip(e, p, L1, _vmB, J); L1.addScaledVector(_vmB, 0.05 * s).y += 0.012 * s;
        if (lk > 0) L1.lerp(down('L', 0.42, -0.15, 0.06, _vmY), lk);
        this.hiltHand(e, p, J, R1); R1.addScaledVector(_vmB, 0.02 * s).y -= 0.02 * s;
      } else {
        this.armHand(e, J, p, 'R', lerp(-0.85, -1.05, lk), d2r(lerp(30, 24, lk)), lerp(0.1, 0.12, lk), R1);
        down('L', lerp(0.38, 0.42, lk), lerp(-0.02, -0.14, lk), lerp(0.22, 0.05, lk), L1);
      }
      R0.lerp(R1, sk); L0.lerp(L1, sk);
    }
    R0.y -= sink * (1 - sk); L0.y -= sink * (1 - hi) * (1 - sk);
    const ext = lerp(0.955, 0.985, hi); // (the extremes' reach: still inside rig.js ik3's hard limit, never a clamp)
    this.runHand(e, p, J, 'R', R0, weight, ext);
    this.runHand(e, p, J, 'L', L0, weight, ext);
    if (!drawn) return;
    // the blade from the trailing hand straight back along her slipstream: its spine up, the edge down and out in every heading; flat
    // over her back at the extremes, rising a little clear of the tarmac in the skid
    let by = lerp(lerp(160 + 2 * twist, 166, sp), 176, hi) - (FL ? FL[1] * fw : 0), bp = lerp(lerp(-22 + 2 * twist, -5, sp), 3 + 2 * ov, hi);
    by = lerp(by, lerp(172, 176, lk), sk); bp = lerp(bp, lerp(4, 2, lk), sk);
    p.bY += wrapAngle(d2r(by) + p.yaw + p.cYaw - p.bY) * weight;
    p.bP = lerp(p.bP, d2r(bp), weight);
    p.bR += wrapAngle(d2r(lerp(192, 190, Math.max(sp, hi, sk))) - p.bR) * weight;
  },
  // the sword arm hanging from its shoulder (rig.js' own socket, on this torso): swung `swing` rad forward of straight down in the chest's
  // heading, the elbow bent `flex` (that sets the shoulder-to-wrist span), the wrist `out` m to the side of the shoulder
  hangHand(e, p, J, swing, flex, out, at) {
    const b = e.build, s = e.scale || 1, d = Math.sqrt(b.ua * b.ua + b.fa * b.fa + 2 * b.ua * b.fa * Math.cos(flex)) * s;
    this.shoulder(e, J, p, 'R', at);
    const fl = Math.hypot(J.cF.x, J.cF.z) || 1, fx = J.cF.x / fl, fz = J.cF.z / fl, o = out * s, h = Math.sqrt(Math.max(0, d * d - o * o));
    at.x += -fz * o + fx * Math.sin(swing) * h; at.z += fx * o + fz * Math.sin(swing) * h; at.y -= Math.cos(swing) * h;
    return at;
  },
  runHand(e, p, J, side, at, weight, ext = 0.955) {
    // Place the wrist inside the soft-IK band before converting it to the chest frame (ext: of the arm's length; the rush's nearer 1)
    this.shoulder(e, J, p, side, _veA);
    _veB.subVectors(at, _veA);
    const reach = ext * (e.build.ua + e.build.fa) * (e.scale || 1);
    if (_veB.lengthSq() > reach * reach) at.copy(_veA).addScaledVector(_veB.normalize(), reach);
    this.handChannels(e, p, J, side, at, weight);
  },
  finishStride(e, p) {
    // (Beat 1: the ribcage answers the pelvis ~0.08 of a cycle late, and the head's roll gently against the chest's: the eyes glide)
    const w = e.vm.walk, ph = w.phase, turn = Math.sin(TAU * (ph - 0.08)), counter = Math.cos(TAU * (ph - 0.08));
    const v = p._vee = { pelvisPitch: 0.09 + 0.02 * Math.cos(2 * TAU * ph), lumbarPitch: 0.045, lumbarRoll: -0.018 * turn,
      chestPitch: -0.105, chestRoll: 0.013 * turn, chestYaw: -0.025 * counter, headRoll: 0.012 * Math.sin(TAU * ph),
      shRF: -0.017 * counter, shLF: 0.014 * counter, armPoleMode: 'loco', kneePoleMode: 'narrow' };
    // out of the standing idle (Beat 1 idle): its spine eases into the walk's over the animator's own 0.3 s, never a jump
    const m0 = e.vm; if (m0.idle2) m0.idle2.on = false; // (the stand starts over from the walk's last pose when she stops)
    if (w.fromIdle === undefined) w.fromIdle = m0.lastVee && m0.lastVee.idle && e.time - m0.lastVee.t <= 0.06 ? { ...m0.lastVee } : null;
    if (w.fromIdle && w.age < 0.3) { const k = Ease.inOutSine(clamp01(w.age / 0.3)); for (const key of VEE_IDLE_KEYS) v[key] = lerp(w.fromIdle[key] || 0, v[key] || 0, k); }
    const fromRun = w.fromRun, runBlend = fromRun ? sstep(0, 0.22, w.age) : 1;
    if (runBlend < 1) { v.lumbarPitch *= runBlend; v.chestPitch *= runBlend; }
    const s = e.scale || 1, flat = w.flat || (w.flat = new V3());
    for (const [i, q] of w.feet.entries()) {
      const phase = veeCycle(ph + i * 0.5), down = phase < VEE_WALK_DUTY;
      const t = down ? phase / VEE_WALK_DUTY : (phase - VEE_WALK_DUTY) / (1 - VEE_WALK_DUTY);
      let pitch, yaw;
      if (down) {
        if (!q.down) {
          q.yaw = this.walkLanding(e, q.side, -phase / w.rate, w.rate, q.flat);
          // Entering mid-stance: the foot stays where it stands, turned as it was.
          if (q.down === null) { const f = e.J['ft' + q.side]; q.flat.set(f.x, e.y, f.z); q.yaw = e.yaw - (e.anim.procFrom?.['f' + q.side + 'a'] || 0);
            if (fromRun) q.wFrom = f.clone(); // (System C's downshift: out of the jog a standing boot is blended from where it stands, not carried on with her root)
            // (out of the standing idle the boot stands flat where it was drawn: its own origin and turn, so the first step slides nothing)
            const B = w.fromIdle && e.J['boot' + q.side]; if (B && B.origin) { q.flat.set(B.origin.x, e.y, B.origin.z); q.yaw = B.yaw; } }
          // Sample the surface at the actual strike point.
          q.floor = q.flat.y;
          if (w.pv && q.side !== w.pv.foot && q.down === false) w.pv.landed = true; // (System C's pivot: the step out along the new way is down)
        } else if (w.pv && q.side === w.pv.foot) this.walkPivotFoot(e, w.pv, q, s);
        else this.plantGuard(e, w, q, s);
        yaw = q.yaw; flat.copy(q.flat);
        pitch = VEE_WALK_STRIKE * (1 - sstep(0, 0.24, t)) + veeWalkPush(t);
        if (w.pv && q.side === w.pv.foot) pitch = lerp(pitch, Math.max(pitch, 0.14), sstep(0, 0.08, w.pv.t)); // (up onto its ball, the heel clear: the turn is on the ball)
      } else {
        const swingPitch = (u) => lerp(VEE_WALK_PUSH, VEE_WALK_STRIKE, sstep(0.02, 0.94, u)) + 0.12 * Math.sin(Math.PI * clamp01(u / 0.4)); // (the push's roll carries on a little after the toe leaves)
        if (q.down !== false) {
          q.t0 = 0;
          if (q.down) { q.start.copy(q.flat); q.swingYaw = q.yaw; }
          else { // entering mid-swing: the rest of the swing, from where the foot is (no jump onto the path)
            q.start.copy(e.J['ft' + q.side]).setY(e.y); q.t0 = t;
            const B = w.fromIdle && e.J['boot' + q.side]; if (B && B.origin) q.start.set(B.origin.x, e.y, B.origin.z);
            [q.lift0, q.travel0] = veeWalkKeys(VEE_WALK_SWING, t, w.keys);
            q.pitch0 = (e.anim.procFrom?.['t' + q.side] || 0) - swingPitch(t);
            q.swingYaw = B && B.origin ? B.yaw : e.yaw - (e.anim.procFrom?.['f' + q.side + 'a'] || 0);
          }
        }
        let [lift, travel] = veeWalkKeys(VEE_WALK_SWING, t, w.keys);
        if (q.t0 > 0) { travel = clamp01((travel - q.travel0) / Math.max(1e-3, 1 - q.travel0)); lift -= q.lift0 * (1 - travel); }
        if (w.st && q.side !== w.st.stance) lift *= this.WALKT.start.lift; // (System C's start: the first step deliberate, lifted clear)
        let goalYaw = this.walkLanding(e, q.side, (1 - phase) / w.rate, w.rate, q.goal);
        if (w.pv) { goalYaw = w.pv.H0 + w.pv.turn; let dy = wrapAngle(goalYaw - q.swingYaw); if (Math.abs(dy) > 2.6 && Math.sign(dy) !== w.pv.s) dy += w.pv.s * TAU; goalYaw = q.swingYaw + dy; } // (the pivot's step out: turned the way she turns)
        flat.copy(q.start).lerp(q.goal, travel); flat.y += lift * s;
        { // (in the air, a boot that lifted from behind her before a sharp turn is out to her side: drawn in softly, 16 cm out / 6 across at most)
          const c = Math.cos(e.yaw), sn = Math.sin(e.yaw), sg = q.side === 'R' ? 1 : -1, u = sg * (-c * (flat.x - e.x) + sn * (flat.z - e.z));
          const soft = (x, a, b) => a + b * Math.tanh((x - a) / b), v2 = u > 0.1 * s ? soft(u, 0.1 * s, 0.06 * s) : u < -0.02 * s ? -soft(-u, 0.02 * s, 0.04 * s) : u;
          if (v2 !== u) { const d = sg * (v2 - u); flat.x += -c * d; flat.z += sn * d; } }
        yaw = w.pv ? q.swingYaw + (goalYaw - q.swingYaw) * travel : q.swingYaw + wrapAngle(goalYaw - q.swingYaw) * travel;
        pitch = swingPitch(t) + (q.t0 > 0 ? q.pitch0 * (1 - travel) : 0);
      }
      if (runBlend < 1) {
        pitch = lerp(fromRun['t' + q.side], pitch, runBlend);
        const fromYaw = e.yaw - fromRun['f' + q.side + 'a'];
        yaw = fromYaw + wrapAngle(yaw - fromYaw) * runBlend;
      }
      const boot = v['boot' + q.side] = this.walkBoot(e, flat, yaw, pitch, down, phase);
      q.wasDown = q.down;
      q.down = down;
      veeBootAnkle(boot, s, q.ankle);
      if (runBlend < 1) {
        const old = w.shift || (w.shift = new V3()), x = fromRun['f' + q.side + 'x'], z = fromRun['f' + q.side + 'z'];
        const c = Math.cos(e.yaw), sn = Math.sin(e.yaw);
        if (q.wFrom) old.copy(q.wFrom); else old.set(e.x + (-c * x + sn * z) * s, e.y + fromRun['f' + q.side + 'y'] * s, e.z + (sn * x + c * z) * s);
        old.sub(q.ankle).multiplyScalar(1 - runBlend);
        q.ankle.add(old); boot.origin.add(old); boot.treadWorld.add(old);
        boot.runHandoff = true;
      }
    }
    this.walkBody(e, w, p, v);
    p.hy += w.correction;
    rigTorso(e, _veeTorso, p);
    if (w.fromIdle && w.age < 0.5) { // (out of the stand the hips come down from its height over the blend: never past a planted leg's reach)
      const most = (e.build.th + e.build.sh - 0.0018) * s; let drop = 0;
      for (const q of w.feet) { if (!q.down) continue; const S = _veeTorso['hp' + q.side], h2 = (S.x - q.ankle.x) ** 2 + (S.z - q.ankle.z) ** 2;
        if (h2 < most * most) drop = Math.max(drop, (S.y - q.ankle.y) - Math.sqrt(most * most - h2)); }
      if (drop > 0) { p.hy -= drop / s; rigTorso(e, _veeTorso, p); }
    }
    { // (a sharp turn, the WASD circle: a planted leg left past its reach as she turns off it. The hips come down to it, 5 cm at most,
      // and past that the boot is drawn in toward its socket (a pivot's slide): never the leg stretched into the rig's clamp. A straight
      // walk's legs stay inside it)
      const L = (e.build.th + e.build.sh) * s, most = L - 0.0015; let drop = 0; // (inside rig.js ik3's clamp, a.b - 1 mm)
      for (const q of w.feet) { if (!q.down) continue; const S = _veeTorso['hp' + q.side], h2 = (S.x - q.ankle.x) ** 2 + (S.z - q.ankle.z) ** 2, dy = S.y - q.ankle.y;
        if (h2 + dy * dy > most * most) drop = Math.max(drop, h2 < most * most ? dy - Math.sqrt(most * most - h2) : 0.05 * s); }
      if (drop > 0) { p.hy -= Math.min(drop, 0.05 * s) / s; rigTorso(e, _veeTorso, p); }
      for (const q of w.feet) { if (!q.down) continue; const S = _veeTorso['hp' + q.side], dy = S.y - q.ankle.y, hx = q.ankle.x - S.x, hz = q.ankle.z - S.z, h = Math.hypot(hx, hz), hm = Math.sqrt(Math.max(0, most * most - dy * dy));
        if (h > hm && h > 1e-6) { const k = (hm - h) / h, sx = hx * k, sz = hz * k, B = v['boot' + q.side]; q.flat.x += sx; q.flat.z += sz; q.ankle.x += sx; q.ankle.z += sz; B.origin.x += sx; B.origin.z += sz; B.treadWorld.x += sx; B.treadWorld.z += sz; } }
    }
    const reach = (e.build.th + e.build.sh) * s - 0.003;
    let terrainDrop = 0;
    for (const q of w.feet) {
      const boot = v['boot' + q.side], hip = _veeTorso['hp' + q.side];
      const d = hip.distanceTo(q.ankle);
      if (!q.down && d > reach) {
        // Shorten the swing toward the socket before reach can feed back into
        // the pelvis. Both boot landmarks move together with the ankle.
        const shift = w.shift || (w.shift = new V3());
        shift.subVectors(hip, q.ankle).multiplyScalar((d - reach) / d);
        boot.origin.add(shift); boot.treadWorld.add(shift); q.ankle.add(shift);
      } else if (q.down && e.y - q.floor > 0.003) {
        const dx = hip.x - q.ankle.x, dz = hip.z - q.ankle.z;
        const maxY = Math.sqrt(Math.max(0, reach * reach - dx * dx - dz * dz));
        terrainDrop = Math.max(terrainDrop, (hip.y - q.ankle.y - maxY) / s - w.correction);
      }
      const band = q.down ? boot.pitch < 0 ? 'heel' : 'forefoot' : 'swing';
      if (band !== q.band && q.wasDown !== null && runBlend === 1) {
        if (band === 'swing') w.events.push(this.footEvent(e, 'toeOff', q.side, q.lastTread, 0.35));
        else w.events.push(this.footEvent(e, band, q.side, boot.treadWorld, band === 'heel' ? 0.7 : 1));
      }
      q.band = band;
      q.lastTread = boot.treadWorld;
      this.footChannels(e, p, q.side, q.ankle);
      p['f' + q.side + 'a'] = wrapAngle(e.yaw - boot.yaw);
      p['t' + q.side] = boot.pitch;
    }
    w.correction = damp(w.correction, -clamp(terrainDrop, 0, 0.06), 24, w.dt);
    // the legs passing (the swing foot by the stance ankle, twice a stride): the hem's swish
    const cyc = veeCycle(ph + 0.245) * 2, was = w.passAt ?? cyc;
    if (Math.floor(cyc) !== Math.floor(was) && w.dt > 0) w.events.push({ type: 'pass', side: cyc < 1 ? 'R' : 'L', tick: Math.round(e.time * 120), load: 1 });
    w.passAt = cyc;
    const m = e.vm, carry = !(m.tr && m.tr.how === 'flip') && !e.anim.overlay; // (under a draw or a sheathe too: its paths start and end on the carry, VeeMove.coax)
    if (carry) this.walkCarry(e, p, m, _veeTorso);
    // the elbows' authored poles, eased so a transition (its arms on the rig's own pole) never snaps them
    const kP = 1 - Math.exp(-14 * (w.dt || 0)), want = carry ? this.carryPoles(e) : null;
    for (const [k, def] of [['poleR', [0.55, -1, -0.35]], ['poleL', [-0.55, -1, -0.35]]]) {
      const goal = want ? want[k] : def, cur = w[k] || (w[k] = def.slice()); // (from the rig's own pole: where the elbow was)
      for (let i = 0; i < 3; i++) cur[i] += (goal[i] - cur[i]) * kP;
      v[k] = cur;
    }
    this.keepVee(e, p, v, false);
  },
  // the last spine, height and elbows drawn (walk or standing), so the other starts from exactly them
  keepVee(e, p, v, idle) {
    const m = e.vm, L = m.lastVee || (m.lastVee = {}), dt = e.time - (L.t ?? -9);
    L.hyV = dt > 1e-5 && dt < 0.06 ? (p.hy - L.hy) / dt : 0;
    for (const k of VEE_IDLE_KEYS) L[k] = v[k] || 0;
    L.hy = p.hy; L.t = e.time; L.idle = idle; L.poleR = v.poleR && v.poleR.slice(); L.poleL = v.poleL && v.poleL.slice();
    L.carry = !(m.tr && m.tr.how === 'flip') && !e.anim.overlay;
  },
  // Beat 1 idle: standing free on the ground with the walk on (guarding too: the guard's own pose rides on the same spine and boots)
  idleV2(e) {
    const a = e.anim;
    return !!globalThis.VEE_WALK_V2 && this.on(e) && a.proc === procIdle && !(a.clip && !a.done) && e.state === 'free' && e.onGround &&
      !(e.jumpCharging && e.jumpCharging()) && !(e.rushCharge > 0) && !e.vm?.story && !e.vm?.loadL;
  },
  tallFromWalk(e, m) {
    if (!this.idleV2(e)) return false;
    const I = m.idle2, L = m.lastVee;
    return I && I.on ? !!I.from && I.age < 0.32 : !!(L && !L.idle && e.time - L.t <= 0.06 && m.solvedPose);
  },
  idleState(m) {
    return m.idle2 || (m.idle2 = { on: false, age: 0, br: 0, g: 0, ck: 0, last: null, v: { ...VEE_IDLE.spine }, out: {}, hs: { x: 0, v: 0 },
      pitch0: { R: 0, L: 0 }, poleR: [0.55, -1, -0.35], poleL: [-0.55, -1, -0.35], ankle: new V3(), flat: new V3() });
  },
  // the standing carries, the walk's without its stride: sheathed, the left hand on the saya below its mouth and the right resting on the
  // tsuka (hiltHand, the saya at its rest: VCX.SAYA_REST); drawn (R), the left on the empty saya and the blade low and forward, its point ~24° under level. J: a
  // torso solved with _vee.
  idleCarry(e, p, m, J, k) {
    if (k <= 0) return;
    const s = e.scale || 1, b = Math.sin(this.idleState(m).br);
    p.grip = lerp(p.grip || 0, 0, k); p.eR = lerp(p.eR || 0, 0, k); p.eL = lerp(p.eL || 0, 0, k);
    if (e.vGrip === VG.SHEATH) {
      this.sayaHand(e, p, J, k, 0.05);
      // the right hand resting on the tsuka at her belt, the elbow out by her waist (_VEE_POLES.sheath), a few mm of breath in it
      this.hiltHand(e, p, J, _vmA); _vmA.y += 0.003 * b * s;
      this.handChannels(e, p, J, 'R', _vmA, k);
      return;
    }
    this.sayaHand(e, p, J, k, 0.03);
    const turn = (a, g) => a + wrapAngle(g - a) * k;
    if (e.vGrip === VG.FWD) {
      p.rR = lerp(p.rR, 0.33, k); p.aR = turn(p.aR, d2r(31)); p.yR = lerp(p.yR, -0.53 + 0.003 * b, k);
      p.bY = turn(p.bY, d2r(6)); p.bP = lerp(p.bP, d2r(-24) + d2r(0.8) * b, k); p.bR = turn(p.bR, d2r(-15));
    } else this.mixPose(p, VA.rev, k);
  },
  // standing (the idle layer, with the walk on): her tall stance's channels; the hands from a torso on the spine she'll be drawn with
  idleTall(P, p, m, t) {
    const I = this.idleState(m), b = Math.sin(I.br), shift = Math.sin(t * TAU / 4.6), hurt = P.hp < 30;
    const ST = P.vGrip === VG.SHEATH ? VEE_IDLE.sheath : VEE_IDLE.drawn;
    const Q = VEE_IDLE.pose; p.hy = VEE_IDLE.hyNom; p.hx = Q.hx + 0.005 * shift; p.hz = Q.hz; p.pR = Q.pR - d2r(0.5) * shift; p.roll = Q.roll + d2r(0.35) * shift;
    p.yaw = Q.yaw; p.cYaw = Q.cYaw; p.lean = 0; p.cLean = 0;
    p.hdP = Q.hdP - 0.012 * b - (P.lookP || 0) * 0.8; p.hdY = d2r(3) + Math.sin(t * 0.45) * 0.05 + (P.lookY || 0);
    p.fRx = ST[0][0]; p.fRz = ST[0][1]; p.fRa = ST[0][2]; p.fLx = ST[1][0]; p.fLz = ST[1][1]; p.fLa = ST[1][2]; p.fRy = p.fLy = 0; p.tR = p.tL = 0;
    p.sR = p.sL = -0.004 + 0.005 * b; p.eR = p.eL = 0; p.grip = 0;
    if (m.twoH && P.vGrip === VG.FWD) { this.mixPose(p, VA.two, 1); p.yR += b * 0.006; }
    else { p._vee = I.out.pelvisPitch === undefined ? VEE_IDLE.spine : I.out; rigTorso(P, _veeTorso, p); delete p._vee; this.idleCarry(P, p, m, _veeTorso, 1); }
    if (P.guarding) this.mixPose(p, { hy: -0.13, hx: 0.015, lean: d2r(11), yaw: -d2r(22), cYaw: d2r(16), pR: 0, roll: -d2r(2), hdP: d2r(6), hdY: 0, rR: 0.32, aR: d2r(20), yR: -0.23, bY: -d2r(58), bP: d2r(34), grip: 1, fRx: 0.16, fRz: 0.26, fLx: -0.18, fLz: -0.24 }, 1);
    if (hurt) this.leanOnSword(P, p, 1, b, true);
    if (m.act) this.act(P, p, m, t, b);
    m.idleDy = p.hy - VEE_IDLE.hyNom; // (what a guard, a hurt lean or an act asks of the hips, on top of the solved stand)
  },
  // after every layer (the pose hook's last word, as finishWalk is the walk's): the spine eased to the stand's, the boots flat on the
  // ground where the feet are, the hips as high as the planted legs allow, and the carries placed on that same tick's torso
  finishIdle(e, p) {
    const m = this.st(e), I = this.idleState(m);
    if (!this.idleV2(e)) { // out of the stand (a dash, a cut, a crouch, a stagger) the stand's drawn body is not dropped: what the next move
      // jumps on its first frame is carried and sprung out (critically damped, ~0.1 s). The dash's own blend is 40 ms: from the old crouched
      // idle its hips fell 2 cm, from the tall stand 17 cm in a frame.
      const X = I.exit || (I.exit = { off: {}, v: {}, on: false, last: 0 });
      if (I.on && m.solvedPose && !(e.anim.clip && !e.anim.done)) { // (a clip starts from the drawn pose on its own)
        for (const c of CHANNELS) { const d = c === 'grip' || c === 'flip' ? 0 : m.solvedPose[c] - p[c]; X.off[c] = ANGLE_CH.has(c) ? wrapAngle(d) : d; X.v[c] = 0; }
        X.on = true; X.t = 0; X.last = e.time;
      }
      I.on = false;
      if (X.on) {
        const dt = clamp(e.time - X.last, 0, 0.05), w = 4.5 / 0.1, ex = Math.exp(-w * dt); let big = 0; X.last = e.time; X.t += dt;
        for (const c of CHANNELS) { const j = X.v[c] + w * X.off[c]; X.off[c] = (X.off[c] + j * dt) * ex; X.v[c] = (X.v[c] - w * j * dt) * ex; p[c] += X.off[c]; big = Math.max(big, Math.abs(X.off[c])); }
        if (big < 1e-3 || X.t > 0.4) X.on = false;
      }
      return;
    }
    if (I.exit) I.exit.on = false;
    const s = e.scale || 1, b0 = e.build, dt = I.on ? clamp(e.time - I.last, 0, 0.05) : 0, enter = !I.on;
    I.last = e.time; I.on = true;
    if (enter) { // from where the last drawn spine, height and elbows were (the walk's; or a pose without the spine: straight, its height in its own terms)
      const L = m.lastVee, fresh = L && e.time - L.t <= 0.06;
      I.age = 0; I.ck = fresh && L.carry && !L.idle ? m.walkCarryU ?? 1 : 0; // (as far as the walk's own carry had come: a short walk out of a run had not reached the hilt yet)
      for (const k of VEE_IDLE_KEYS) I.v[k] = fresh ? L[k] : 0;
      I.hs.x = fresh ? L.hy : p.hy + VEE_BOOT_ANKLE.y; I.hs.v = fresh ? clamp(L.hyV, -1.5, 1.5) : 0;
      for (const [k, d] of [['poleR', [0.55, -1, -0.35]], ['poleL', [-0.55, -1, -0.35]]]) { const src = fresh && L[k] ? L[k] : d; for (let i = 0; i < 3; i++) I[k][i] = src[i]; }
      for (const side of ['R', 'L']) I.pitch0[side] = e.J['boot' + side]?.pitch || 0;
      I.from = fresh && !L.idle && m.solvedPose ? copyPose(m.solvedPose, I.fromPose || (I.fromPose = {})) : null; I.hy0 = I.hs.x;
      if (I.from && m.solvedRun) { I.from.lean -= L.lumbarPitch || 0; I.from.cLean -= L.chestPitch || 0; } // (the stride's solved pose carries its spine in lean (afterSolve): taken once, from the spine; r3: every way out of the run, not only a stop's (a 180's release threw the head 10 cm forward in a frame))
      // (System C's walk stop: out of the walk, the catch and the settle; the hair and the cuffs thrown on along her path)
      I.ws = fresh && !L.idle && m.walk?.active && !m.run?.active && m.walk.hd !== undefined ? { t: 0, D: [Math.sin(m.walk.hd), Math.cos(m.walk.hd)], lift: { R: 0, L: 0 }, n: 0, cloth: false } : null;
      if (I.ws) { const k = this.WALKT.stop.hair; e.clothImpulse = [I.ws.D[0] * k, 0, I.ws.D[1] * k, 4.5]; }
    }
    // out of the walk: its last drawn body eased into the stand's over 0.3 s (the feet keep their ground; the hips have their spring)
    if (I.from && I.age < 0.3) {
      const k = Ease.inOutSine(clamp01(I.age / 0.3)), F0 = I.from;
      for (const c of VEE_IDLE_BLEND) p[c] = ANGLE_CH.has(c) ? F0[c] + wrapAngle(p[c] - F0[c]) * k : lerp(F0[c], p[c], k);
    } else if (I.age >= 0.3) I.from = null;
    I.age += dt; I.br += dt * TAU * VEE_IDLE.breathHz;
    const b = Math.sin(I.br), g = I.g = damp(I.g, e.guarding ? 1 : 0, 10, dt);
    // the spine: the stand's, eased (the guard's own lean rides on a straight one)
    const v = p._vee = I.out;
    for (const k of VEE_IDLE_KEYS) { const goal = VEE_IDLE.spine[k] * (1 - g) + (k === 'chestPitch' ? -0.012 * b * (1 - g) : 0); if (!enter) I.v[k] = damp(I.v[k], goal, 9, dt); v[k] = I.v[k]; }
    v.idle = true; v.armPoleMode = 'loco'; v.kneePoleMode = 'narrow';
    // the boots: flat where the feet stand (their channels: the settle's steps, an act's, the guard's), a step's lift rolling the heel up
    // about the ball; the walk's last roll eased down over a quarter second
    const settling = !!m.settle?.active, c = Math.cos(e.yaw), sn = Math.sin(e.yaw), A = VEE_BOOT_ANKLE;
    for (const side of ['R', 'L']) {
      const fx = p['f' + side + 'x'], fz = p['f' + side + 'z'], lift = Math.max(0, p['f' + side + 'y'] || 0), yaw = e.yaw - (p['f' + side + 'a'] || 0);
      const ax = e.x + (-c * fx + sn * fz) * s, az = e.z + (sn * fx + c * fz) * s, fl = I.flat;
      fl.set(ax - Math.sin(yaw) * A.z * s, 0, az - Math.cos(yaw) * A.z * s);
      fl.y = World.groundAt(fl.x, fl.z, e.y + 0.32) + lift * s;
      const stepPitch = settling ? 2.2 * lift : (p['t' + side] || 0);
      const pitch = m.settle?.runExit && settling ? lerp(I.pitch0[side], stepPitch, sstep(0, 0.24, I.age)) :
        I.pitch0[side] * (1 - sstep(0, 0.26, I.age)) + stepPitch;
      const boot = v['boot' + side] = this.walkBoot(e, fl, yaw, pitch, lift < 0.004, 0);
      veeBootAnkle(boot, s, I.ankle); this.footChannels(e, p, side, I.ankle); p['t' + side] = pitch;
      boot.lift = lift;
    }
    // the hips: as high as the planted legs allow, the back leg ~6.5° off straight and the front ~14° (never past 4°), less what a guard
    // or an act asks; reached on a critically damped spring from where the hips were drawn last
    p.hy = 0; rigTorso(e, _veeTorso, p);
    const back = p.fRz < p.fLz ? 'R' : 'L'; let goal = Infinity, hard = Infinity;
    for (const side of ['R', 'L']) {
      const boot = v['boot' + side];
      veeBootAnkle(boot, s, I.ankle); const S = _veeTorso['hp' + side], h2 = (I.ankle.x - S.x) ** 2 + (I.ankle.z - S.z) ** 2;
      const want = veeLegReach(b0, side === back ? VEE_IDLE.kneeBack : VEE_IDLE.kneeFront) * s, most = Math.min(veeLegReach(b0, VEE_IDLE.kneeMin), b0.th + b0.sh - 0.0018) * s;
      if (h2 > 0.64 * most * most) continue; // (out of reach: a teleport's feet, stepping home)
      hard = Math.min(hard, (I.ankle.y + Math.sqrt(Math.max(0, most * most - h2)) - S.y) / s); // (every leg, a stepping one too)
      if (boot.lift <= 0.004) goal = Math.min(goal, (I.ankle.y + Math.sqrt(Math.max(0, want * want - h2)) - S.y) / s);
    }
    if (!Number.isFinite(hard)) hard = Number.isFinite(goal) ? goal : I.hs.x;
    if (!Number.isFinite(goal)) goal = Math.min(hard, I.hs.x);
    if (I.age < 0.7) goal = Math.max(goal, Math.min(hard, I.hy0)); // (settling out of the walk the hips never sink under where they stopped)
    goal += (m.idleDy || 0) * (m.idleW ?? 1) - 0.001 * (1 - b); // (the breath settles the hips a hair, never lifts them toward straight)
    if (dt > 0) spring(I.hs, Math.min(goal, hard), 0.1, dt);
    if (I.hs.x > hard) { I.hs.x = hard; I.hs.v = Math.min(0, I.hs.v); }
    p.hy = I.hs.x;
    if (I.ws) { // (System C's stop: the hips dip into the catch and carry on past the feet before they settle; the chest over, then one recoil)
      const A = this.WALKT.stop, W = I.ws, t = W.t += dt, a1 = sstep(0, 0.07, t) * (1 - sstep(0.12, 0.34, t)), a2 = sstep(0.14, 0.24, t) * (1 - sstep(0.3, A.T, t)), h = sstep(0, 0.14, t) * (1 - sstep(0.18, A.T, t));
      p.hy -= A.drop * a1; p.hz += A.hz * h; v.chestPitch += d2r(A.over) * a1 + d2r(A.back) * a2; v.lumbarPitch += d2r(A.lean) * a1; p.hdP -= (d2r(A.over + A.lean) * a1 + d2r(A.back) * a2) * 0.6;
      if (e === Player) { for (const side of ['R', 'L']) { const l = v['boot' + side].lift, was = W.lift[side]; if (was > 0.004 && l <= 0.004 && !W.n++) for (const nm of ['stepHeel', 'stepHeelRun']) Sound.say(nm, { pan: side === 'R' ? 0.08 : -0.08, k: A.catchK, sp: 1.8 }); W.lift[side] = l; } // (the catch's heel, firm; the closing step's own soft click is the settle's)
        if (!W.cloth && t >= 0.15) { W.cloth = true; Sound.say('stepCloth', { pan: 0, k: 0.5, sp: 0 }); } }
      if (t >= A.T || !e.onGround) I.ws = null;
    }
    // the carries, on this tick's torso (not under a grip change, an act, a flourish, a guard, two hands or an overlay: those own the arms)
    const own = !!(m.tr && m.tr.how === 'flip') || !!m.act || e.guarding || (m.twoH && e.vGrip === VG.FWD) || e.hp < 30 || (e.vfl && e.vfl.u > 0) || !!e.anim.overlay;
    I.ck = own ? 0 : Math.min(1, I.ck + dt / 0.28);
    if (I.ck > 0) { rigTorso(e, _veeTorso, p); this.idleCarry(e, p, m, _veeTorso, Ease.inOutSine(I.ck)); }
    const kP = 1 - Math.exp(-14 * dt), want = own ? null : this.carryPoles(e);
    for (const [k, def] of [['poleR', [0.55, -1, -0.35]], ['poleL', [-0.55, -1, -0.35]]]) {
      const goalP = want ? want[k] : def, cur = I[k]; for (let i = 0; i < 3; i++) cur[i] += (goalP[i] - cur[i]) * kP; v[k] = cur;
    }
    this.keepVee(e, p, v, true);
  },
  // Beat 1 (2026-12-01; the user on walk_05x: "I don't like her second hand moving freely around ... Maybe she holds on to her
  // sheath?"): the left hand rests on the saya below its mouth. Sheathed, the right rests on the tsuka low at her belt, the elbow out by
  // her waist (2026-12-02, the user: "I didn't say take her right arm off sheath ... the arm angle where her hand actually rests": the arm
  // had reached nearly straight across her to a hilt 18 cm left of her middle, the elbow in front of her, the forearm under her chest); drawn (R), the blade is carried low and
  // forward, the point some 24° under level, the left hand steadying the empty saya. Each breathes a little with the stride and the chest's
  // counter-turn (the hand ~1 cm, the blade ~1.5°).
  walkCarry(e, p, m, J) {
    const w = m.walk; if (!w) return;
    const s = e.scale || 1, ph = w.phase, lag = TAU * (ph - 0.08), c = Math.cos(lag), sn = Math.sin(lag), b2 = Math.sin(2 * TAU * ph - 0.6);
    // (into the walk the hands come to their rest over a quarter second, on the animator's own blend: never a jump to the hilt)
    const u = m.walkCarryU = clamp01((w.age || 0) / 0.28), k = Ease.inOutSine(u);
    m.hiltFwd = 0; p.grip = lerp(p.grip || 0, 0, k); p.eR = lerp(p.eR || 0, 0, k); p.eL = lerp(p.eL || 0, 0, k);
    if (e.vGrip === VG.SHEATH) {
      this.sayaHand(e, p, J, k, 0.05);
      // the right hand riding the tsuka, carried on the hips' sway
      this.hiltHand(e, p, J, _vmA);
      _vmA.addScaledVector(J.cF, 0.006 * c * s).addScaledVector(J.cRt, 0.005 * sn * s); _vmA.y += 0.004 * b2 * s;
      this.handChannels(e, p, J, 'R', _vmA, k);
      return;
    }
    // drawn: the left hand on the empty saya's mouth
    this.sayaHand(e, p, J, k, 0.03);
    const turn = (a, b) => a + wrapAngle(b - a) * k;
    if (e.vGrip === VG.FWD) {
      // the sword hand low by her right hip, a little ahead; the blade forward and down, cutting edge down-out, gliding on the stride
      p.rR = lerp(p.rR, 0.33 + 0.005 * c, k); p.aR = turn(p.aR, d2r(31) + d2r(1.2) * c); p.yR = lerp(p.yR, -0.53 + 0.006 * b2, k);
      p.bY = turn(p.bY, d2r(6) + d2r(1.5) * c); p.bP = lerp(p.bP, d2r(-24) + d2r(1.4) * sn, k); p.bR = turn(p.bR, d2r(-15));
    } else {
      this.mixPose(p, VA.rev, k); p.aR += d2r(2) * c * k; p.yR += 0.005 * b2 * k;
    }
  },
  // the elbows for walkCarry ([right, up, forward], the chest's frame): out and down, never back into the waist
  carryPoles(e) {
    if (e.vGrip === VG.SHEATH) return _VEE_POLES.sheath;
    return e.vGrip === VG.FWD ? _VEE_POLES.fwd : _VEE_POLES.rev;
  },
  footChannels(e, p, side, foot) {
    const dx = foot.x - e.x, dz = foot.z - e.z, s = e.scale || 1;
    p['f' + side + 'x'] = (-Math.cos(e.yaw) * dx + Math.sin(e.yaw) * dz) / s;
    p['f' + side + 'y'] = (foot.y - e.y) / s;
    p['f' + side + 'z'] = (Math.sin(e.yaw) * dx + Math.cos(e.yaw) * dz) / s;
  },
  afterSolve(e, dt) {
    const m = this.st(e), w = m.walk, r = m.run, v = e.anim.pose._vee, running = v?.gait === 'run';
    if (!globalThis.VEE_WALK_V2 && !w?.active && !r?.active) { e.anim.solved = null; e._veeSignal = null; return; }
    const walking = !!v && !v.idle && !running, leaving = (!walking && w?.active) || (!running && r?.active);
    if (!walking && w) w.active = false;
    if (!running && r) { if (r.active) m.lastFeet = { at: e.time, sides: r.feet.filter((q) => !q.down).map((q) => q.side) }; r.active = false; }
    if (dt <= 0) return;
    const embodied = e.embodied?.active && e.embodied, j = embodied ? embodied.joints : e.J;
    // The animator's own pose (Embodied adds its offsets again on whatever the next blend starts from), with the feet and
    // hands where the final joints put them, so a blend out of the walk starts from where the boots and hands were drawn.
    const p = copyPose(e.anim.pose, m.solvedPose || (m.solvedPose = {}));
    if (running) { p.lean += v.lumbarPitch; p.cLean += v.chestPitch; } m.solvedRun = running;
    for (const side of ['R', 'L']) {
      this.footChannels(e, p, side, j['ft' + side]);
      this.handChannels(e, p, j, side, j['ha' + side], 1);
    }
    e.anim.captureSolved(p, dt);
    const events = (running ? r : w)?.events.splice(0) || [], speed = Math.hypot(e.vx, e.vz), previous = m.signalSample;
    const accel = previous ? (speed - previous.speed) / dt : 0;
    const yawRate = previous ? wrapAngle(e.yaw - previous.yaw) / dt : 0;
    const side = j.ftR.y <= j.ftL.y ? 'R' : 'L';
    const foot = j['boot' + side]?.treadWorld || j['ft' + side];
    // (a run stopped in the air: the foot it was swinging comes down under the stand's blend, and is heard as it lands)
    const F = m.lastFeet;
    if (F) {
      F.sides = F.sides.filter((s) => {
        const at = j['boot' + s]?.treadWorld; if (!at || events.some((v) => v.side === s && (v.type === 'heel' || v.type === 'forefoot'))) return !at;
        if (at.y - World.groundAt(at.x, at.z, e.y + 0.32) >= 0.012) return true;
        events.push(this.footEvent(e, 'strike', s, at, 0.8)); return false;
      });
      if (running || !e.onGround || !F.sides.length || e.time - F.at > 0.5) m.lastFeet = null;
    }
    if (leaving && accel < -4) events.push(this.footEvent(e, 'skid', side, foot, clamp01(-accel / 32)));
    if (m.rushRelease) { events.push(this.footEvent(e, 'rushRelease', side, foot, m.rushRelease.load)); m.rushRelease = null; }
    const mouth = m.signalMouth || (m.signalMouth = new V3()), dir = m.signalDir || (m.signalDir = new V3());
    this.hip(e, embodied ? embodied.pose : e.anim.pose, mouth, dir, j);
    const hem = j.ftR.clone().lerp(j.ftL, 0.5);
    const velocity = (a, b) => b ? a.clone().sub(b).multiplyScalar(1 / dt).toArray() : [0, 0, 0];
    e._veeSignal = { tick: Math.round(e.time * 120), events, speed, accel, yawRate, gait: running ? 'run' : walking ? 'walk' : null,
      hemVel: velocity(hem, previous?.hem), sayaVel: velocity(mouth, previous?.saya) };
    m.signalSample = { speed, yaw: e.yaw, hem, saya: mouth.clone() };
    if (running) { e.runTread(e._veeSignal); this.scuff(e, events, speed); this.supersonicFx(e, r, dt); }
    this.walkFoley(e, events, e._veeSignal);
    this.seamTick(e, dt, events, speed, running);
  },
  // past a run, the grit each strike throws back off the boot, more and flatter with her speed (the push's own dust: movement.js runTread)
  // (2026-12-07, option B, ground only: almost nothing at a jog, a low fan of dust and grit thrown back from each strike at a sprint, an
  // occasional chip and white heel spark; the sprint charge's strikes scar the floor longer with the charge, its jet flatter and thicker, and
  // at full each strike cracks the slab a little; the ultra sprint tears grit and dust up with its speed and leaves a dotted line of scuffs
  // that fade in ~1.5 s. Born at the strike, thrown back along her path, settling and gone)
  scuff(e, events, speed) {
    if (speed > 6) this.strikeFx(e, events, speed);
    const k = sstep(8.6, 30, speed); if (speed < 8.6) return;
    // (the rush, VEE_PISTON: the strike drives the ground back, a low flat jet of grit off the boot and the camera given a small jolt down;
    // motion effects 0 keeps only the plain dust, the shake setting scales the jolt (render.js Cam.kick))
    const ux = -e.vx / speed, uz = -e.vz / speed, hi = e.vm?.run?.hiK || 0, jet = (Settings.get('motionFx') || 0) * sstep(0.5, 1, hi), top = sstep(18, 30, speed);
    for (const { type, worldPos: at } of events) {
      if (type !== 'forefoot') continue;
      if (!(jet > 0)) continue;
      if (e === Player) Cam.kickDir(0, -1, 0, (0.05 + 0.07 * top) * jet);
    }
  },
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
  // Vee's Weight as light (2026-12-07; the cast law: white Weight circuit seams; the director: "work those in that make sense with the
  // lore"): e.seam, drawn by dress.js seamsAt (her trouser seams, hem to hips) and her suit's own lines past the hips. lvl: how bright;
  // fill: how far up her it has climbed (0 dark, 1 her hips, 1.3 her chest); pulse: a footfall's; flash: the Weight firing (a dash, a
  // launch); dump: the stored light run down into the floor. A sprint lights her legs low, each strike pulsing; the sprint charge climbs
  // her with the charge and breathes at full, draining in ~0.3 s if let go; the ultra sprint's by its speed; braking, it dims with the speed
  seamTick(e, dt, events, speed, running) {
    const S = e.seam || (e.seam = { lvl: 0, fill: 0, pulse: 0, flash: 0, flashT: 0, rise: 0, dump: 0 }), ground = e.onGround;
    const rc = e === Player ? clamp01(e.rushCharge || 0) : 0, sprint = running && ground ? sstep(8.6, 10.4, speed) : 0, ultra = ground && e.state !== 'dash' ? sstep(12, 15, speed) : 0;
    let lvlT = 0.58 * sprint, fillT = sprint > 0.05 ? 1 : 0;
    if (ultra > 0) { lvlT = Math.max(lvlT, lerp(0.58, 1, sstep(15, 30, speed)) * ultra); fillT = Math.max(fillT, 1 + 0.3 * sstep(13, 20, speed) * ultra); } // (past ~20 m/s up onto her suit's own lines: from the chase camera her legs are mostly hidden in the rush's stride)
    if (rc > 0.02) { fillT = Math.max(fillT, 1.3 * rc); lvlT = Math.max(lvlT, (0.35 + 0.65 * rc) * (rc >= 0.99 ? 0.86 + 0.14 * Math.sin(e.time * 4.5) : 1)); }
    // the charged jump's coil: the light climbs her from the boots with the charge; each Weight tier past full a step brighter
    const jt = e === Player && ground && e.jumpCharging && e.jumpCharging() ? Math.min(3, e.jumpTier || 0) : -1, jc = jt < 0 ? 0 : Math.max(clamp01(e.jumpCharge || 0), jt > 0 ? 1 : 0), cc = Math.max(rc, jc);
    if (jc > 0.02) { fillT = Math.max(fillT, 1.3 * jc); lvlT = Math.max(lvlT, 0.35 + 0.65 * jc + 0.17 * jt); }
    if (S.dump > 0) { S.dump -= dt; S.fill = Math.max(0, S.fill - dt * (S.dumpR || 13)); S.rise = 0; } // (the launch: all of it down her legs in ~0.1 s; the charged jump's ~0.08)
    else if (fillT > S.fill) { S.fill = cc > 0.02 && fillT <= 1.3 * cc + 1e-3 ? Math.max(S.fill, fillT) : Math.min(fillT, S.fill + dt * 5); S.rise = 1; }
    else { S.fill = Math.max(fillT, S.fill - dt * 4.3); S.rise = Math.max(0, S.rise - dt * 8); }
    S.lvl = damp(S.lvl, lvlT, lvlT > S.lvl ? 12 : 6, dt);
    if (S.cue) { if (e.time <= S.cue.until) { S.fill = S.cue.f; S.lvl = S.cue.l; } else S.cue = null; } // (held by a cue, frame by frame: seamSet)
    S.pulse *= Math.exp(-dt * 16);
    if (S.ov && !(e.time <= S.ov.until)) S.ov = null; // (one leg's own light, held by a cue: seamLeg)
    const own = e === Player && e.J && !(ultra > 0) && !(rc > 0) && sstep(8.6, 10.4, speed) > 0 && !(sstep(12, 22, speed) > 0); // (the plain sprint's strike: its packet climbs the striking leg alone, SHEETS.stride)
    if (S.lvl > 0.04 && !own) for (const v of events) if (v.type === 'forefoot') S.pulse = Math.max(S.pulse, 0.8 + 0.2 * rc + 0.2 * ultra);
    S.flashT -= dt; S.flash = S.flashT > 0 ? (S.flashUp ? 1 : 0.5) : S.flash * Math.exp(-dt * 20); S.flashUp = S.flashT > 0; // (a one-frame rise, then held, then gone)
  },
  // the Weight fired with no floor to take it (the double jump): her seams flash white for ~2 frames, nothing else (no streak in the air:
  // Neon, its pieces read as strands hanging in empty air)
  seamJolt(e) { this.seamFlash(e, 0.035); },
  // a heel's scar born white-hot: a line of light along it (from at, dir * L: where the floor's mark lies whatever its anchor) cooling to the pale scuff
  // a heel's scar drawn as it drags (2026-12-07, Neon: the whole stop scar popped in at the bite): each frame the piece from where it last
  // drew to the heel now, a white-hot line that cools behind the heel (pale in ~0.3 s) and the floor's own pale mark laid in the same piece
  scarDrag(s, tip, W, E, I, end = false) {
    const q = s.scarAt; if (!q) { if (!end) s.scarAt = { x: tip.x, y: tip.y, z: tip.z }; return; }
    const dx = tip.x - q.x, dz = tip.z - q.z, l = Math.hypot(dx, dz); if (l < (end ? 0.01 : 0.04)) return;
    const o = { color: '#ffffff', width: Math.max(0.016, W), life: 0.22 + 0.12 * clamp01(I), cold: true, instant: true }; if (s.scarO) Object.assign(o, s.scarO); // (scarO: the sprint stop's timeline, SHEETS.brake 'scar')
    let bx = q.x, bz = q.z; if (s.scarO) { o.width = Math.max(0.01, W * 0.5); const e = Math.min(0.16 * l, 0.06); bx -= dx / l * e; bz -= dz / l * e; } // (the stop's: half as thick, each piece reaching back over the last's soft end, one ribbon)
    const h = FX.slashLine(bx, tip.y + 0.02, bz, tip.x, tip.y + 0.02, tip.z, o); h.glow = 1.1 + 0.5 * clamp01(I); if (s.scarL) s.scarL.push(h); // (Player's brake: held and cooled from its oldest end, SHEETS.brake 'scar')
    if (typeof Impact !== 'undefined') Impact.hit(E, 'line', [q.x + dx / 2, tip.y, q.z + dz / 2], [dx / l, 0, dz / l], { W, L: l / 2 + W, dust: false, cold: true }); // (a line's L is its half-length, about its centre; +W: each piece overlaps the last, one line, not a dotted one)
    q.x = tip.x; q.y = tip.y; q.z = tip.z; if (end) s.scarAt = null;
  },
  hotScar(at, dir, L, W, I = 1) {
    const l = FX.slashLine(at[0], at[1] + 0.02, at[2], at[0] + dir[0] * L, at[1] + 0.02, at[2] + dir[2] * L, { color: '#ffffff', width: Math.max(0.018, W * 1.2), life: 0.3 + 0.2 * clamp01(I) }); l.glow = 1.6 + 0.8 * clamp01(I); return l;
  },
  seamFlash(e, hold = 0.045) { const S = e.seam || (e.seam = { lvl: 0, fill: 0, pulse: 0, flash: 0, flashT: 0, rise: 0, dump: 0 }); S.flashT = hold + 1 / 60; S.flash = Math.max(S.flash, 0.5); S.flashUp = false; },
  // the seams' light left behind as she snaps away (a dash): short white streaks from where her knees, shins and forearms were to where
  // they are, gone in ~0.1 s; their source the lit seams themselves
  seamStreak(P, m, on, k = 1) {
    const J = P.J; if (!on || !J || k <= 0.02) { m.seamPrev = null; return; }
    const pts = [J.knR, J.knL, J.ftR, J.ftL, J.elR, J.elL].map((a, i) => i < 4 ? [a.x, a.y + (i < 2 ? -0.1 : 0.12), a.z] : [a.x, a.y, a.z]); pts.push([lerp(J.elR.x, J.haR.x, 0.6), lerp(J.elR.y, J.haR.y, 0.6), lerp(J.elR.z, J.haR.z, 0.6)], [lerp(J.elL.x, J.haL.x, 0.6), lerp(J.elL.y, J.haL.y, 0.6), lerp(J.elL.z, J.haL.z, 0.6)]);
    const q = m.seamPrev; if (q) for (let i = 0; i < pts.length; i++) { const a = q[i], b = pts[i]; if (Math.hypot(b[0] - a[0], b[2] - a[2]) < 0.02) continue; const l = FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: '#ffffff', width: (i < 4 ? 0.016 : 0.012) * (0.45 + 0.55 * k), life: 0.1, instant: true }); l.glow = 2.2 * k; }
    m.seamPrev = pts;
  },
  // a jump's push off the floor  // a jump's push off the floor: a puff of dust round the boots and a little grit, by how hard she left it (a standing hop: a puff; off a sprint: a ring)
  takeoffFx(P, I) { // (2026-12-08, slice 3: on its sheet, SHEETS.jump: the light at +0, what is thrown a frame behind, the flecks after her heels)
    if (P !== Player || !P.J) return; const gy = World.groundAt(P.x, P.z, P.y + 0.3), sp = Math.hypot(P.vx, P.vz), bx = sp > 1 ? -P.vx / sp : 0, bz = sp > 1 ? -P.vz / sp : 0;
    this.cue(P, 'jump', 'launch', { I, gy, bx, bz, sp, x: P.x, z: P.z, feet: [[P.J.ftR.x, P.J.ftR.z], [P.J.ftL.x, P.J.ftL.z]], spk: !!P.vJumpSpk, fc: true }); P.vJumpSpk = false;
  },
  // Unified supersonic sprint visual & audio choreography: layered gear-shift Mach rings, tarmac shear sparks/chips,
  // readable rim-lit sonic echoes, 3D parallax corridor wind streaks, and Running Overdrive charge arcs (pairs with WebGPU SpeedFX).
  // Completely silent at speed <= 11.4 m/s so approved Walk, Jog, and Normal Sprint stay untouched.
  supersonicFx(e, w, dt) {
    if (!w || !e.J || !e.onGround) return;
    const hi = w.hiK || 0, ov = w.ovK || 0, sp = w.speed || 0, oc = w.ovChargeK || 0, mfx = Settings.get('motionFx') || 0;
    const J = e.J, s = e.scale || 1;
    const ux = sp > 0.5 ? e.vx / sp : Math.sin(e.yaw), uz = sp > 0.5 ? e.vz / sp : Math.cos(e.yaw);
    const rx = -uz, rz = ux, gold = (e.rushBonus || 0) > 0;
    const rimCol = '#ffffff', accentCol = '#ffffff'; // (her heel's sparks steel white, never gold; 2026-12-07)

    // Running Overdrive mid-sprint charge (Iansan-style): live crackling kinetic arcs + inward wind wisps while running full speed
    if (false && oc > 0.1 && mfx > 0) { // (2026-12-07, the director: "weird incoherent golden lines spawning out of nowhere": every effect has a cause, the floor or her seams)
      w.ovArcT = (w.ovArcT || 0) - dt;
      if (w.ovArcT <= 0) {
        w.ovArcT = lerp(0.065, 0.026, e.rushCharge || 0);
        const a = crand(0, TAU), r = crand(0.55, 1.35) * s, y0 = e.y + crand(0.2, 1.35) * s;
        const sx = e.x + Math.cos(a) * r + ux * 0.45, sz = e.z + Math.sin(a) * r + uz * 0.45;
        FX.slashLine(sx, y0, sz, e.x - ux * 0.18, e.y + 0.78 * s, e.z - uz * 0.18, { color: gold ? '#ffcf6a' : '#bfefff', width: 0.016, life: 0.11, instant: true });
        FX.spark(e.x + rx * crand(-0.4, 0.4), e.y + 0.08, e.z + rz * crand(-0.4, 0.4), -ux * crand(4, 10) + rx * crand(-2, 2), crand(0.6, 2.2), -uz * crand(4, 10) + rz * crand(-2, 2), { cold: true, color: rimCol, life: 0.16, grav: 4, width: 0.014, len: 0.06 });
      }
    }

    if (hi < 0.08 && sp < 12.2) { w.gear = 0; for (const q of w.feet) { q.freshTouch = false; q.freshOff = false; } return; }

    // Gear-shift supersonic punches: Gear 1 (15.5 m/s), Gear 2 (22.5 m/s), Gear 3 (30 m/s), Gear 4 (38 m/s)
    const wantGear = sp >= 38 ? 4 : sp >= 30 ? 3 : sp >= 22.5 ? 2 : sp >= 15.5 ? 1 : 0;
    if (wantGear > (w.gear || 0)) {
      w.gear = wantGear;
      if (mfx > 0) {
        FX.chroma = Math.max(FX.chroma, 0.28 + 0.12 * wantGear);
        Cam.punchZoom(-0.042 - 0.014 * wantGear);
        Cam.surgeLag = Math.max(Cam.surgeLag || 0, 0.45 + 0.12 * wantGear);
      }
      Sound.rushGear(wantGear);
    } else if (sp < 13.0) w.gear = 0;

    if (!(mfx > 0)) { for (const q of w.feet) { q.freshTouch = false; q.freshOff = false; } return; }

    // Per-footstep supersonic tarmac shear: razor ground-nicks, flying sparks, real tarmac grit chips, and drive-beat wake bursts. (At the
    // rush's 8-10 steps a second, all of it on every strike strobed: the full mark comes at most every VEE_PISTON.mark s, which falls on every
    // third strike or so and so on either boot in turn; the strikes between throw a spark or two)
    for (const q of w.feet) {
      const sg = q.side === 'R' ? 1 : -1;
      if (q.freshTouch) {
        q.freshTouch = false;
        // the tear on a footfall at the pre-stride rate (once every third of ~5.5 steps a second: 0.57 s at 23 m/s, 0.52 s at 33; the steps
        // are 8-10 a second now, so the first after a gap ~half a step shorter: measured against 5fe07932); audio.js rushTear (none in the recorded set)
        if (sp > 18 && e.time - (w.tearAt ?? -9) >= 0.53 - 0.0021 * sp) { w.tearAt = e.time; Sound.rushTear(0.24 + 0.16 * ov); }
        const p = q.touchPos, gy = p.y + 0.018, full = !(e.time - (w.markAt ?? -9) < VEE_PISTON.mark);
        if (!full) for (let k = 0; k < 1 + Math.round(ov); k++) FX.spark(p.x, gy + 0.015, p.z, -ux * crand(5, 11) + rx * sg * crand(1, 3), crand(0.5, 2), -uz * crand(5, 11) + rz * sg * crand(1, 3), { cold: true, color: rimCol, life: crand(0.1, 0.18), grav: 9, width: 0.012, len: 0.05 });
        else {
          w.markAt = e.time;
          const nLen = 0.62 + 0.42 * hi + 0.35 * ov + (w.beat === 2 ? 0.32 : 0);
          const dx = rx * sg * 0.72 - ux * 0.69, dz = rz * sg * 0.72 - uz * 0.69;
          void nLen, dx, dz; // (no glowing line or arc drawn on the floor: the strike's own sparks and grit below)
          // Violent stiletto spark spray + real ground chips kicked backward
          const nSp = 2 + Math.round(3 * hi + 3 * ov);
          for (let k = 0; k < nSp; k++) {
            const bSp = crand(5, 13) * (0.7 + 0.6 * ov);
            FX.spark(p.x, gy + 0.015, p.z, -ux * bSp + rx * sg * crand(1.2, 4.5), crand(0.6, 2.6 + 1.4 * ov), -uz * bSp + rz * sg * crand(1.2, 4.5), { cold: true, color: k === 0 ? '#ffffff' : rimCol, life: crand(0.14, 0.24), grav: 9, width: 0.014, len: 0.065 });
        }
        if (sp > 16) FX.chips(p.x, gy, p.z, { cold: true, dir: [-ux + rx * sg * 0.35, 0.38, -uz + rz * sg * 0.35], n: 2 + Math.round(3 * ov), speed: [5, 12 + 5 * ov], spread: 0.55, size: [0.02, 0.055], hot: gold ? 0.45 : 0.2, streak: 0.75 });
        }
        if (w.beat === 2 && sp > 18) {
          FX.ghost(e, '#dff6ff', 0.55 + 0.18 * ov, 0.14); // (back, as at bd9e6982^)
          if (false && FX.machShock && sp > 24) FX.machShock(e.x - ux * 0.15, e.y + 0.72 * s, e.z - uz * 0.15, ux, 0, uz, 1.15 + 0.35 * ov, { color: accentCol, warm: gold, life: 0.18 });
        }
      }
      if (q.freshOff) q.freshOff = false;
    }

    // Continuous sonic afterimage echoes at high speed (crisp trailing silhouettes, faster in overdrive/burst)
    if (sp > 18.5) { // (back 2026-12-07, the director on 9d6879f6: "the blur, the afterimages? What happened?"; as at bd9e6982^, its white-blue)
      w.echoT = (w.echoT || 0) - dt;
      if (w.echoT <= 0) {
        w.echoT = w.burstK > 0.2 ? 0.045 : lerp(0.16, 0.075, ov);
        FX.ghost(e, '#dff6ff', 0.45 + 0.25 * ov, lerp(0.13, 0.19, ov));
      }
    }

    // 3D parallax wind-tunnel needles rushing past the corridor around Vee & the chase camera
    if (false && hi > 0.18) { // (no needles hanging in the air)
      w.windT = (w.windT || 0) - dt;
      const rate = lerp(0.028, 0.009, Math.max(hi * 0.6, ov));
      while (w.windT <= 0) {
        w.windT += rate;
        const ahead = crand(4, 17), side = (Math.random() < 0.5 ? -1 : 1) * crand(0.85, 4.6), h = crand(0.18, 2.75);
        const len = (1.1 + 1.8 * ov + crand(0, 0.9)) * clamp(sp / 22, 0.7, 1.9);
        const wx = e.x + ux * ahead + rx * side, wy = e.y + h, wz = e.z + uz * ahead + rz * side;
        FX.slashLine(wx, wy, wz, wx - ux * len, wy, wz - uz * len, { color: Math.random() < 0.32 ? accentCol : '#ffffff', width: crand(0.008, 0.02), life: crand(0.08, 0.15), instant: true });
      }
    }
  },
  // Beat 1 foley, off the same signal (js/deep-vee.js): the stiletto's heel click, a softer forefoot, the hem's swish as the legs pass,
  // the saya settling as a walk starts or a draw ends. The old wet-roof footstep stays off while the walk owns contact (movement.js).
  walkFoley(e, events, sig) {
    if (!events.length) return;
    const f = e._veeFoley || (e._veeFoley = { heel: 0, forefoot: 0, strike: 0, pass: 0, settle: 0, played: 0 });
    const quiet = e.time - (e.atkEndAt ?? -9) <= 0.25 || (e.state !== 'free' && e.state !== 'launch');
    const hem = sig ? Math.hypot(sig.hemVel[0], sig.hemVel[2]) : 0, speed = sig ? sig.speed : 0;
    const run = e.vm?.run, fast = sig && sig.gait === 'run' && (e.sprint || e.rush || speed > 8.6); // (Beat 3: the sprint's and the rush's strike)
    for (const ev of events) {
      const pan = ev.side === 'R' ? 0.08 : ev.side === 'L' ? -0.08 : 0;
      let name = null, k = 1;
      if (ev.type === 'heel') { name = 'stepHeel'; k = clamp(0.75 + 0.15 * speed, 0.6, 1.1); }
      else if (ev.type === 'strike') { name = 'stepHeel'; k = ev.load; }
      else if (ev.type === 'forefoot') { name = 'stepFore'; k = clamp(0.7 + 0.15 * speed, 0.6, 1); }
      else if (ev.type === 'pass') { name = 'stepCloth'; k = clamp(hem / 2.2, 0.25, 1); }
      else if (ev.type === 'settle') { name = 'sheathSettle'; k = clamp(ev.load || 0.5, 0.2, 1); }
      if (!name || !Number.isFinite(k)) continue;
      if (sig.gait === 'run') {
        name = ev.type === 'pass' ? 'stepClothRun' : 'stepHeelRun';
        k = ev.type === 'pass' ? ev.load : clamp(speed / MV.RUN, 0.55, 1.1);
        if (fast && ev.type !== 'pass') { name = 'stepHeelSprint'; k = clamp(0.88 + (run?.spK || 0) * 0.14 + (run?.hiK || 0) * 0.18, 0.85, 1.25); }
      }
      f[ev.type]++;
      if (quiet && ev.type !== 'settle') continue;
      f[name] = (f[name] || 0) + 1;
      f.played++; Sound.say(name, { pan, k, sp: Math.hypot(e.vx, e.vz) });
    }
  },

  // ── the coaxial draw and sheathe (Step 2, VCX) ──
  // each frame of one: where the blade is (s, m out of the koiguchi; null on the arc outside it), how far the sword hand has come off its carry
  // onto the saya's line (wH), how far along the arc between the clear point and the carry (arc, 0 at the clear), the saya-biki's and the
  // body's weight (env), and where the left hand holds the saya (aL, m down it from the mouth)
  cxPhase(how, C, t, TT, Smax) {
    const R = VCX.REST, K = VCX.COLLAR, E = VCX.ENV0;
    if (how === 'draw') {
      if (t < C.grip) { const k = Ease.inOutSine(t / C.grip); return { s: 0, wH: k, arc: 0, env: E * k, aL: lerp(R, K, k) }; }
      if (t < C.kiri) { const k = Ease.outQuad((t - C.grip) / (C.kiri - C.grip)); return { s: VCX.LOCK * k, wH: 1, arc: 0, env: E, aL: K }; }
      if (t < C.clear) { const k = Ease.inOutSine((t - C.kiri) / (C.clear - C.kiri)); return { s: lerp(VCX.LOCK, Smax, k), wH: 1, arc: 0, env: E + (1 - E) * sstep(0, 0.6, k), aL: K }; }
      const k = Ease.inOutSine(clamp01((t - C.clear) / (TT - C.clear))); return { s: null, wH: 1, arc: k, env: 1 - sstep(0.12, 1, k), aL: lerp(K, R, k) };
    }
    const A = C.align, S = C.seat;
    if (t < A) { const k = Ease.inOutSine(t / A); return { s: null, wH: 1, arc: 1 - k, env: k, aL: lerp(R, K, k) }; }
    if (t < S) { const k = Ease.inOutSine((t - A) / (S - A)); return { s: Smax * (1 - k), wH: 1, arc: 0, env: lerp(1, E, sstep(0.4, 1, k)), aL: K }; }
    const k = Ease.inOutSine(clamp01((t - S) / (TT - S))); return { s: 0, wH: 1 - k, arc: 0, env: E * (1 - k), aL: lerp(K, R, k) };
  },
  bikiSet(m, k, extra) { const B = VCX.BIKI, sb = m.sb || (m.sb = { tilt: 0, turn: 0, fwd: 0, pull: 0 }); sb.tilt = (B.tilt + extra) * k; sb.turn = B.turn * k; sb.fwd = B.fwd * k; sb.pull = B.pull * k; },
  // out of a draw or a sheathe: the saya eased home (16/s), or the iai's kick: snapped back over 50 ms, home over the next ~0.15 s
  bikiRest(e, m, dt) {
    if (!m.sb && !m.kick) return;
    const S = m.sb || (m.sb = { tilt: 0, turn: 0, fwd: 0, pull: 0 }), K = m.kick, tau = K ? e.time - K.at : 0;
    if (K && tau <= 0.3) { const k = tau < 0.05 ? Math.sin(Math.PI / 2 * tau / 0.05) : Math.exp(-(tau - 0.05) / 0.06); S.tilt = VCX.KICK.tilt * k; S.pull = VCX.KICK.pull * k; S.turn = S.fwd = 0; return; }
    m.kick = null; const r = 1 - Math.exp(-16 * dt);
    for (const k of ['tilt', 'turn', 'fwd', 'pull']) { S[k] -= S[k] * r; if (Math.abs(S[k]) < 1e-5) S[k] = 0; }
  },
  // rig.js solveRig's own shoulder socket, on a torso from rigTorso (which places no shoulders)
  shoulder(e, J, p, side, out) {
    const b = e.build, s = e.scale || 1, sg = side === 'R' ? 1 : -1, v = p._vee, sh = (side === 'R' ? p.sR : p.sL) || 0;
    out.copy(J.neck).addScaledVector(J.torsoUp, -0.05 * s);
    if (v && J.spineSeg) { const g = J.spineSeg; return out.addScaledVector(g.chestRt, sg * b.sw * s).addScaledVector(g.chestUp, sh * s).addScaledVector(g.chestFwd, ((side === 'R' ? v.shRF : v.shLF) || 0) * s); }
    out.addScaledVector(J.cRt, sg * b.sw * s); out.y += (-sg * Math.sin(p.roll) * b.sw + sh) * s; return out;
  },
  // a hand's channels as a world point, on that torso (the inverse of handChannels)
  handWorld(e, J, p, side, out) { const s = e.scale || 1, r = p['r' + side] * s, a = p['a' + side]; return out.copy(J.neck).addScaledVector(J.cF, Math.cos(a) * r).addScaledVector(J.cRt, Math.sin(a) * r).setY(J.neck.y + p['y' + side] * s); },
  // the sword hand (the katana's origin) with sl m of the blade out of a koiguchi M on the saya's line Y: the steel kept on the saya's curve
  // (dress.js: x = 0.026 (y/L)² toward the back, +x; slid sl along it, the blade turns by 2c·sl and stands c·sl² toward the back, c = 0.026/L²)
  onSaya(e, M, Y, X, sl, BL, gy, out, dirOut) {
    const s = e.scale || 1, c = 0.026 / (BL * BL), al = 2 * c * sl, be = c * sl * sl;
    out.copy(M).addScaledVector(X, (al * gy + be) * s).addScaledVector(Y, -(gy + sl) * s);
    if (dirOut) dirOut.copy(Y).multiplyScalar(Math.cos(al)).addScaledVector(X, -Math.sin(al));
    return out;
  },
  sayaX(Y, out) { return out.set(0, -1, 0).addScaledVector(Y, Y.y).normalize(); }, // the saya's +x (its back, the blade's mune): down, square to its line (render's)
  // after the stride's or the stand's finish (the carries placed on its torso): the draw, the sheathes and their saya-biki on that torso
  coax(e, p) {
    const m = e.vm; if (!m || !this.on(e)) return;
    const T = m.tr, how = T && (T.how === 'draw' || T.how === 'sheathe' || T.how === 'noto') ? T.how : null;
    const dt = clamp(e.time - (m.cxT ?? e.time), 0, 0.05); m.cxT = e.time;
    if (!how || !e.J || !e.J.neck) { m.cx = null; this.bikiRest(e, m, dt); return; }
    m.kick = null;
    const s0 = e.scale || 1, b = e.build, gy = typeof VEE_GRIP_Y === 'number' ? VEE_GRIP_Y : 0.055, BL = b.blade * (p.bK ?? 1), Smax = BL + VCX.CLEAR;
    const C = VCX[how], t = clamp01(T.u) * T.T, ph = this.cxPhase(how, C, t, T.T, Smax);
    // 1. the carry the layers and the carries left (where the hands start or end), in the world, on the torso they were placed on
    const J0 = _vcJ0, J1 = _vcJ1; rigTorso(e, J0, p);
    this.handWorld(e, J0, p, 'R', _vcC); this.handWorld(e, J0, p, 'L', _vcL); dirIn(J0.cF, J0.cRt, p.bY, p.bP, _vcD);
    // 2. the body's help, and the reach: at full help and saya-biki, how much further the mouth must tip so the clear point is in the sword
    // arm's reach (a walking pelvis, a crouch, her scale), found once a frame and eased
    const B = VCX.BODY, v = p._vee, c0 = p.cYaw, r0 = p.sR || 0, l0 = p.sL || 0, f0 = v ? v.shRF || 0 : 0;
    const body = (k) => { p.cYaw = c0 + B.cYaw * k; p.sR = r0 + B.sR * k; p.sL = l0 + B.sL * k; if (v) v.shRF = f0 + B.shRF * k; rigTorso(e, J1, p); };
    body(1); this.shoulder(e, J1, p, 'R', _vcS);
    const reach = VCX.REACH * (b.ua + b.fa) * s0; let x = 0, bestF = Infinity;
    for (let i = 0; i <= 12; i++) { const xi = i * d2r(2.5); this.bikiSet(m, 1, xi); this.hip(e, p, _vcM, _vcY, J1); this.sayaX(_vcY, _vcX);
      const f = this.onSaya(e, _vcM, _vcY, _vcX, Smax, BL, gy, _vcK).distanceTo(_vcS) - reach; if (f < bestF) { bestF = f; x = xi; } if (f <= 0) break; }
    T.x = T.x === undefined ? x : T.x + (x - T.x) * (1 - Math.exp(-12 * dt));
    // 3. this frame: the help and the saya at their weight, the saya's koiguchi (M), line (Y) and back (X)
    body(ph.env); this.bikiSet(m, ph.env, T.x);
    this.hip(e, p, _vcM, _vcY, J1); this.sayaX(_vcY, _vcX);
    const cx = T.cx || (T.cx = { how, gy, BL, Smax });
    // 4. the sword hand: on the saya's line while any of the blade is in it, from (or back to) the carry by wH; outside, along the arc
    if (ph.s !== null) {
      this.onSaya(e, _vcM, _vcY, _vcX, ph.s, BL, gy, _vcH, _vcB);
      // (from her side to the tsuka and back, running: bowed out ahead of her belly, never through it; standing and walking it rests on the hilt)
      if (ph.wH < 1) { const far = clamp01((_vcH.distanceTo(_vcC) / s0 - 0.06) / 0.25), bow = 4 * ph.wH * (1 - ph.wH) * far; // (from the hilt rest a few cm: no bow)
        _vcH.sub(_vcC).multiplyScalar(ph.wH).add(_vcC); _vcH.addScaledVector(J1.cF, 0.09 * bow * s0); _vcH.y += 0.03 * bow * s0; }
    } else {
      // the clear point and its line; the hand on a curve bowed out ahead of her to the carry, the blade turned through forward-and-down
      this.onSaya(e, _vcM, _vcY, _vcX, Smax, BL, gy, _vcK, _vcQ);
      if (how === 'draw') { // (the draw's clear point held where the kissaki left, in her root's frame: the saya easing home must not drag the arc)
        const yw = e.yaw, fx = Math.sin(yw), fz = Math.cos(yw), rx = -fz, rz = fx;
        const base = v?.gait === 'run' ? J1.hip : e;
        if (!cx.K0) { const k = _vcK, q = _vcQ, dx = k.x - base.x, dz = k.z - base.z; cx.K0 = [dx * rx + dz * rz, k.y - base.y, dx * fx + dz * fz]; cx.Q0 = [q.x * rx + q.z * rz, q.y, q.x * fx + q.z * fz]; }
        _vcK.set(base.x + rx * cx.K0[0] + fx * cx.K0[2], base.y + cx.K0[1], base.z + rz * cx.K0[0] + fz * cx.K0[2]); _vcQ.set(rx * cx.Q0[0] + fx * cx.Q0[2], cx.Q0[1], rz * cx.Q0[0] + fz * cx.Q0[2]);
      }
      const u = ph.arc, a0 = (1 - u) * (1 - u), a1 = 2 * u * (1 - u), a2 = u * u;
      _vcW.copy(_vcK).add(_vcC).multiplyScalar(0.5).addScaledVector(J1.cF, 0.12 * s0);
      if (v?.gait === 'run') _vcW.addScaledVector(J1.Rt, 0.1 * s0);
      _vcH.copy(_vcK).multiplyScalar(a0).addScaledVector(_vcW, a1).addScaledVector(_vcC, a2);
      _vcW.copy(_vcQ).add(_vcD); if (_vcW.lengthSq() < 1e-4) _vcW.copy(J1.cF); _vcW.normalize().addScaledVector(J1.cF, 0.6).normalize();
      _vcB.copy(_vcQ).multiplyScalar(a0).addScaledVector(_vcW, a1).addScaledVector(_vcD, a2).normalize();
    }
    // 5. the left hand on the saya: up to its collar for the kiri and the slide, back to its rest 10 cm down it (in from the carry, out to it)
    const wl = sstep(0, 1, Math.min(1, t / 0.08, (T.T - t) / 0.08)), lift = 0.04 * s0; // (one lift either side of the swap: no step at the seat)
    _vcLt.copy(_vcM).addScaledVector(_vcY, ph.aL * s0); _vcLt.y += lift; _vcLt.sub(_vcL).multiplyScalar(wl).add(_vcL);
    if (v?.gait === 'run') {
      // The wrist stays on the saya while the counter-twist carries the shoulder away from it.
      this.shoulder(e, J1, p, 'R', _vcS);
      _vcW.subVectors(_vcS, _vcH);
      const up = _vcW.dot(J1.torsoUp), across = Math.max(0, _vcW.lengthSq() - up * up);
      const room = Math.sqrt(Math.max(0, reach * reach - across));
      p.sR += clamp(clamp(up, -room, room) - up, -0.06 * s0, 0.06 * s0) / s0;
    }
    // 6. the channels, on the turned torso
    this.handChannels(e, p, J1, 'R', _vcH, 1); this.handChannels(e, p, J1, 'L', _vcLt, 1);
    p.bY = Math.atan2(_vcB.dot(J1.cRt), _vcB.dot(J1.cF)); p.bP = Math.asin(clamp(_vcB.y, -1, 1)); p.grip = 0;
    cx.s = ph.s; cx.arc = ph.arc; cx.wH = ph.wH; cx.env = ph.env; cx.extra = T.x; cx.t = t;
    cx.H = cx.H || new THREE.Vector3(); cx.H.copy(_vcH); m.cx = cx;
    if (e.smear) e.smear.hist.length = 0; // (a calm draw or sheathe draws no trail)
  },
  // render: inside the saya, the katana in her hand laid exactly on the saya's line and curve from this frame's solve; out of it, its edge
  // carried from the saya's (up) onto the blade's line and turned to the grip's own by the arc's end (one roll, never a flip)
  coaxRender(ent, hand, cx) {
    const g = hand.g, M = _vmA, Y = _vmY, X = _vmX; this.hip(ent, ent.anim.pose, M, Y); this.sayaX(Y, X);
    const sl = cx.s !== null ? cx.s : cx.Smax, c = 0.026 / (cx.BL * cx.BL), al = 2 * c * sl, ca = Math.cos(al), sa = Math.sin(al);
    _vcB.copy(Y).multiplyScalar(ca).addScaledVector(X, -sa); _vcX2.copy(X).multiplyScalar(ca).addScaledVector(Y, sa);
    if (cx.s !== null) {
      this.onSaya(ent, M, Y, X, sl, cx.BL, cx.gy, g.position);
      _vmZ.crossVectors(_vcX2, _vcB); _vmM.makeBasis(_vcX2, _vcB, _vmZ); g.quaternion.setFromRotationMatrix(_vmM);
      cx.handDev = g.position.distanceTo(ent.J.haR); return;
    }
    const d = ent.J.bDir, x = _vcX2.addScaledVector(d, -_vcX2.dot(d)); if (x.lengthSq() < 1e-8) return; x.normalize();
    const xr = _vcQ.set(1, 0, 0).applyQuaternion(g.quaternion); // (the rig's own roll, the grip's: rig.js, from bR)
    let rho = Math.atan2(d.dot(_vcW.crossVectors(x, xr)), x.dot(xr)); if (cx.rho !== undefined) rho = cx.rho + wrapAngle(rho - cx.rho); cx.rho = rho;
    x.applyAxisAngle(d, rho * cx.arc); _vmZ.crossVectors(x, d); _vmM.makeBasis(x, d, _vmZ); g.quaternion.setFromRotationMatrix(_vmM);
  },

  // ── the frames ──
  // a world point → the chest's frame round the neck (from the last solve): [r, a, y] for rR/aR/yR
  toChest(e, x, y, z, out = _vmO) { const J = e.J; if (!J || !J.neck) { out[0] = 0.2; out[1] = 0; out[2] = -0.5; return out; } const dx = x - J.neck.x, dz = z - J.neck.z, rx = dx * J.cRt.x + dz * J.cRt.z, fz = dx * J.cF.x + dz * J.cF.z; out[0] = Math.hypot(rx, fz); out[1] = Math.atan2(rx, fz); out[2] = y - J.neck.y; return out; },
  // the scabbard's mouth on her left hip, and its line back to the tip (the hips' frame: they twist with p.yaw)
  hip(e, pose, mouth, dir, J = e.J) {
    const yw = e.yaw + (pose.yaw || 0), F0 = Math.sin(yw), F2 = Math.cos(yw), R0 = -Math.cos(yw), R2 = Math.sin(yw), s = e.scale || 1;
    // running, her left hand pushes the scabbard round so the hilt comes to the front of her belly, where the right hand can hold it (the arm
    // audit, 2026-10-09: at her side the hilt was past the right arm's reach, the arm drawn straight through her belly)
    // (2026-12-02: the mouth 20 cm out and 1.5 cm up, past her wide trousers and level with the keeper on her left hip: at 13.5 cm the koiguchi
    // and the gimbal sank into the thigh; the run's hilt-forward end where it was)
    const k = (e.vm && e.vm.hiltFwd) || 0, r = (e.vm && e.vm.sayaRest) || 0, SR = VCX.SAYA_REST, q = (e.vm && e.vm.sayaSprint) || 0, u2 = (e.vm && e.vm.sayaRush) || 0, SS = VCX.SAYA_SPRINT;
    const lat = 0.2 - 0.135 * k - SR.lat * r - SS.lat * q, fw = 0.085 + 0.05 * k + SR.fw * r + SS.fw * q, up = -0.015 - 0.015 * k - SS.upDrop * q, out = (0.24 + 0.3 * k + SR.out * r) * (1 - SS.outRush * u2);
    mouth.set(J.hip.x - R0 * lat * s + F0 * fw * s, J.hip.y + up * s, J.hip.z - R2 * lat * s + F2 * fw * s);
    const tilt = clamp((pose.lean || 0) * 0.7, -0.35, 0.9), a = 0.64 - tilt - SR.flat * r - (SS.flat * q + SS.flatRush * u2), ca = Math.cos(a), sa = Math.sin(a); // ~30° under level, less as she leans
    dir.set(-F0 * ca * 0.97 - R0 * out, -sa, -F2 * ca * 0.97 - R2 * out).normalize(); // back, down, a little out
    if (J.spineSeg) {
      const { pelvFwd, pelvUp, pelvRt } = J.spineSeg;
      // During run her left hand and mag-gimbal actively damp the pelvis' ±10° roll and ±8.5° yaw so the saya rides calm and controlled
      // instead of bobbing like a loose pendulum (2026-12-02).
      const cm = (e.vm && e.vm.sayaCalm) || 0, u = 1 - 0.86 * cm;
      if (cm > 1e-4) {
        _vbF.copy(J.F).lerp(pelvFwd, u).normalize();
        _vbR.copy(J.Rt).lerp(pelvRt, u).normalize();
        _vbU.set(0, 1, 0).lerp(pelvUp, u).normalize();
        mouth.copy(J.hip).addScaledVector(_vbR, -lat * s).addScaledVector(_vbF, fw * s).addScaledVector(_vbU, up * s);
        dir.copy(_vbF).multiplyScalar(-ca * 0.97).addScaledVector(_vbR, -out).addScaledVector(_vbU, -sa).normalize();
      } else {
        mouth.copy(J.hip).addScaledVector(pelvRt, -lat * s).addScaledVector(pelvFwd, fw * s).addScaledVector(pelvUp, up * s);
        dir.copy(pelvFwd).multiplyScalar(-ca * 0.97).addScaledVector(pelvRt, -out).addScaledVector(pelvUp, -sa).normalize();
      }
    }
    const sb = e.vm && e.vm.sb; if (sb && (sb.tilt || sb.turn || sb.fwd || sb.pull)) this.biki(e, mouth, dir, sb, J, yw); // (the saya-biki, VCX)
    if (typeof World !== 'undefined') for (let k = 0; k < 3; k++) { // (the ground under the tip, not the mouth, and looked at again where the lifted tip now is: on the 22° hill the kojiri went 22 cm into the ramp, fix1 2026-12-08)
      const L = 1.02 * s, gy = World.groundAt(mouth.x + dir.x * L, mouth.z + dir.z * L, mouth.y + 0.2), need = (gy + 0.04 - mouth.y) / L; if (mouth.y + dir.y * L >= gy + 0.04) break;
      dir.y = Math.min(need > 0.3 ? 0.7 : 0.3, need); const hz = Math.sqrt(Math.max(0.01, 1 - dir.y * dir.y)) / Math.hypot(dir.x, dir.z); dir.x *= hz; dir.z *= hz; }
    return mouth;
  },
  // the saya-biki: the saya turned about its mag-gimbal (docked on her keeper, VCX) and slid back through it: the mouth tipped up (tilt),
  // inward (turn) and back (fwd, negative), then pull metres back along the saya
  biki(e, mouth, dir, sb, J, yw) {
    const s = e.scale || 1, yG = ((e.build.blade || 1) + 0.035) * 0.2 * s, g = J.spineSeg;
    const up = g ? g.pelvUp : _vbU.set(0, 1, 0), rt = g ? g.pelvRt : _vbR.set(-Math.cos(yw), 0, Math.sin(yw)), fw = g ? g.pelvFwd : _vbF.set(Math.sin(yw), 0, Math.cos(yw));
    _vbG.copy(mouth).addScaledVector(dir, yG);
    const m = _vbM.copy(dir).negate(); vRotT(m, up, sb.tilt); vRotT(m, rt, sb.turn); vRotT(m, fw, sb.fwd);
    dir.copy(m).negate(); mouth.copy(_vbG).addScaledVector(m, yG - (sb.pull || 0) * s);
  },
  // put a hand on a world point: R or L channels
  handTo(e, p, side, x, y, z, w) { const c = this.toChest(e, x, y, z); const k = side; p['r' + k] = lerp(p['r' + k], c[0], w); p['a' + k] = lerp(p['a' + k], c[1], w); p['y' + k] = lerp(p['y' + k], c[2], w); },
  handChannels(e, p, J, side, world, weight) {
    const s = e.scale || 1, dx = world.x - J.neck.x, dz = world.z - J.neck.z;
    const x = J.cRt.x * dx + J.cRt.z * dz, z = J.cF.x * dx + J.cF.z * dz;
    p['r' + side] = lerp(p['r' + side], Math.hypot(x, z) / s, weight);
    p['a' + side] += wrapAngle(Math.atan2(x, z) - p['a' + side]) * weight;
    p['y' + side] = lerp(p['y' + side], (world.y - J.neck.y) / s, weight);
  },
  sayaHand(e, p, J, weight, lift) {
    this.hip(e, p, _vmA, _vmB, J);
    const s = e.scale || 1;
    _vmA.addScaledVector(_vmB, VCX.REST * s).y += lift * s; // (12 cm down: the fist well past the koiguchi and its lit slit, short of the gimbal)
    this.handChannels(e, p, J, 'L', _vmA, weight);
  },
  // the sword hand at rest on the sheathed tsuka (VCX.HILT): the wrist just over the hilt, at her belt
  hiltHand(e, p, J, at) {
    const s = e.scale || 1;
    this.hip(e, p, at, _vmB, J);
    at.addScaledVector(_vmB, -VCX.HILT * s); at.y += VCX.HILT_UP * s;
    return at;
  },
  // mixPose with the angle channels taken the short way round (an arm's swing over +-pi lerped through zero: a 28 cm hand jump, fix1)
  // a blend that runs over frames: each angle unwrapped against its own last frame (the base and the target each continuous), the target
  // first taken the short way from the base: a near-pi difference never flips sides mid-blend (the wall run's catch, fix1)
  mixTrack(p, q, w, st) {
    for (const c in q) { if (typeof q[c] !== 'number' || c === 'sq' || c === 'flip') continue;
      if (!ANGLE_CH.has(c)) { p[c] = lerp(p[c], q[c], w); continue; }
      let a = p[c], b = q[c];
      if (st.p[c] !== undefined) a = st.p[c] + wrapAngle(a - st.p[c]);
      b = st.s[c] !== undefined ? st.s[c] + wrapAngle(b - st.s[c]) : a + wrapAngle(b - a);
      st.p[c] = a; st.s[c] = b; p[c] = q[c] + wrapAngle(lerp(a, b, w) - q[c]); }
  },
  mixNear(p, q, w) { if (w <= 0) return; for (const c in q) if (typeof q[c] === 'number' && c !== 'sq' && c !== 'flip') p[c] = ANGLE_CH.has(c) ? p[c] + wrapAngle(q[c] - p[c]) * w : lerp(p[c], q[c], w); },
  mixPose(p, q, w) { if (w <= 0) return; for (const c in q) if (typeof q[c] === 'number' && c !== 'sq' && c !== 'flip') p[c] = lerp(p[c], q[c], w); },
  // a hand along a path of points round the neck in the chest's frame ([right, up, forward], m; null: where the pose has it now), u 0..1 along
  // it. The hand channels are polar (reach, bearing, height): lerped straight from her side to behind her head, the hand cut through her
  // shoulder and head (2026-10-09, the arm audit, dev/scenarios/vee-arms.js; the user: "her fixing her hair breaks her arms in even crazier ways")
  armPath(p, k, pts, u) {
    const n = pts.length - 1, s = clamp01(u) * n, i = Math.min(n - 1, Math.floor(s)), f = Ease.inOutSine(s - i);
    const at = (q, o) => { if (q) { o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; } else { const r = p['r' + k], a = p['a' + k]; o[0] = r * Math.sin(a); o[1] = p['y' + k]; o[2] = r * Math.cos(a); } return o; };
    const a = at(pts[i], _vmP0), b = at(pts[i + 1], _vmP1), x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), z = lerp(a[2], b[2], f);
    p['r' + k] = Math.hypot(x, z); p['a' + k] = Math.atan2(x, z); p['y' + k] = y;
  },
  // the sword hand's wrist: in a forward grip a wrist holds the blade between ~45° and ~118° off the forearm's line; past that the blade lay
  // back along the forearm or ran straight on out of it, the arm read as twisted (the arm audit, 2026-10-09: the parries, the cuts; the user:
  // "the directions her arms are twisting and bending, make no godamn sense"). The hand and the blade stay exactly where the pose has them
  // (what hits and when never changes): only the elbow turns round the shoulder-to-hand line, the least it must, so the forearm comes in
  // under the blade. Worked in the pose's own chest frame with the rig's own arm (rig.js solveRig, ik3), 25 tries a frame.
  wrist(P, p, m, dt) {
    const fig = P.fig, hand = fig && fig.weaponParts && fig.weaponParts[0];
    const authored = !P.anim.clip && !P.anim.overlay && (P.anim.proc === mvVeeRun || P.anim.proc === mvVeeWalk || this.idleV2(P));
    if (P.vGrip !== VG.FWD || m.tr || authored || (hand && !hand.g.visible) || P.vt) { m.eOff = damp(m.eOff || 0, 0, 20, dt); if (Math.abs(m.eOff) > 1e-3 && !authored) p.eR = (p.eR || 0) + m.eOff; return; } // (a draw, sheathe or authored carry lays the elbow itself)
    const b = P.build, s = P.scale || 1, ua = b.ua * s, fa = b.fa * s, tl = p.lean + (p.cLean || 0), cr = Math.cos(p.roll), sr = Math.sin(p.roll);
    const S0 = b.sw * s - 0.05 * s * sr * Math.cos(tl), S1 = -0.05 * s * Math.cos(tl) * cr + (-sr * b.sw + (p.sR || 0)) * s, S2 = -0.05 * s * Math.sin(tl);
    let ax0 = p.rR * s * Math.sin(p.aR) - S0, ax1 = p.yR * s - S1, ax2 = p.rR * s * Math.cos(p.aR) - S2, d = Math.hypot(ax0, ax1, ax2) || 1e-3;
    ax0 /= d; ax1 /= d; ax2 /= d; d = Math.max(0.02, Math.min(d, ua + fa - 0.001));
    const x = (ua * ua - fa * fa + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ua * ua - x * x));
    const cb = Math.cos(p.bP), B0 = Math.sin(p.bY) * cb, B1 = Math.sin(p.bP), B2 = Math.cos(p.bY) * cb;
    // (the rig's default pole (rig.js armPole: down, back, out; leaned on back where the hand lies along it), in the chest's [right, up, forward])
    const pc = (0.55 * ax0 - ax1 - 0.35 * ax2) / Math.hypot(0.55, 1, 0.35), pt = clamp01((0.45 - Math.sqrt(Math.max(0, 1 - pc * pc))) / 0.25), pf = -0.35 - 1.2 * pt * pt * (3 - 2 * pt);
    const e0 = p.eR || 0; let best = e0, bc = Infinity;
    for (let i = -12; i <= 12; i++) {
      const e = e0 + i * 0.1745, c = Math.cos(e), sn = -Math.sin(e); // (minus: right, up, forward is a left-handed frame; three's turns are right-handed in the world)
      // the rig's pole (down, back, out), turned by e about the axis (Rodrigues), made square to it
      let q0 = 0.55, q1 = -1, q2 = pf; const k = q0 * ax0 + q1 * ax1 + q2 * ax2, c0 = ax1 * q2 - ax2 * q1, c1 = ax2 * q0 - ax0 * q2, c2 = ax0 * q1 - ax1 * q0;
      q0 = q0 * c + c0 * sn + ax0 * k * (1 - c); q1 = q1 * c + c1 * sn + ax1 * k * (1 - c); q2 = q2 * c + c2 * sn + ax2 * k * (1 - c);
      const kk = q0 * ax0 + q1 * ax1 + q2 * ax2; q0 -= ax0 * kk; q1 -= ax1 * kk; q2 -= ax2 * kk; const ql = Math.hypot(q0, q1, q2) || 1;
      // the forearm: from the elbow (x along the axis, h out along the pole) to the hand (d along it)
      const f0 = ax0 * (d - x) - q0 / ql * h, f1 = ax1 * (d - x) - q1 / ql * h, f2 = ax2 * (d - x) - q2 / ql * h, fl = Math.hypot(f0, f1, f2) || 1;
      const th = Math.acos(clamp((f0 * B0 + f1 * B1 + f2 * B2) / fl, -1, 1)) * 57.3, dev = i * 10;
      const cost = Math.max(0, 45 - th) ** 2 + Math.max(0, th - 118) ** 2 + 0.03 * dev * dev;
      if (cost < bc) { bc = cost; best = e; }
    }
    m.eOff = damp(m.eOff || 0, best - e0, 30, dt); p.eR = e0 + m.eOff;
  },
  // the elbow pointed toward a direction in the chest's frame ([right, up, forward]): eR/eL, turned from the rig's own pole (rig.js solveRig)
  // about the shoulder-to-hand line, from the last solve's frame (a frame late, unseen); w blends from what the pose had
  elbowTo(P, p, k, d, w) {
    const J = P.J; if (!J || !J.neck || w <= 0) return;
    const sg = k === 'R' ? 1 : -1, r = p['r' + k], a = p['a' + k], y = p['y' + k];
    const ax = _veA.copy(J.neck).addScaledVector(J.cRt, r * Math.sin(a)).addScaledVector(J.cF, r * Math.cos(a)); ax.y += y; ax.sub(J['sh' + k]).normalize();
    const pl = armPole(J, sg, ax, _veB, true); pl.addScaledVector(ax, -pl.dot(ax)); // (the rig's own default pole, rig.js armPole)
    const dd = _veC.copy(J.cRt).multiplyScalar(d[0]).addScaledVector(J.cF, d[2]); dd.y += d[1]; dd.addScaledVector(ax, -dd.dot(ax));
    if (pl.lengthSq() < 1e-6 || dd.lengthSq() < 1e-6) return;
    const ang = Math.atan2(ax.dot(_veD.crossVectors(pl, dd)), pl.dot(dd)), cur = p['e' + k] || 0;
    p['e' + k] = cur + wrapAngle(ang - cur) * w;
  },

  // ── every frame, after the body's own update (postUpdate): the grip, the ladder's clock, the slide's exit ──
  update(P, dt) {
    if (!this.on(P)) { if (P.vGrip) P.vGrip = 0; return; }
    const m = this.st(P); if (!P.vGrip) P.vGrip = VG.SHEATH;
    // the old iai flag (the Flash's draw, a Counter's stance) hides the blade in her hand and the one at her hip: left set by a draw or a
    // stance that never finished, she fought with no sword at all, through the title too (2026-10-10, the user: "sometimes she just... has no
    // sword?? ... she sheethed it and then parried with nothing"); outside them it's never set
    if (P.sheathed && (P.state === 'free' || P.state === 'attack' || P.state === 'hurt' || P.state === 'dash' || P.state === 'slide' || P.parryWin > 0)) P.sheathed = false;
    const cutting = P.state === 'attack' || P.state === 'wheel' || P.state === 'wheelCharge' || P.state === 'iaiCharge' || P.state === 'iai' || P.state === 'gather' || P.state === 'release' || P.state === 'heroLand' || P.state === 'dive' || P.state === 'strain' || P.state === 'vThrowC' || (P.parryWin > 0) || P.guarding || Input.held('attack');
    if (cutting) m.lastCut = P.time;
    // the noto never costs a press (HQ's first condition): any attack, parry, dash or jump ends it on that frame, into the draw if it had seated;
    // the calm draw and sheathe the same, and a sprint (Step 2: never a seat's click after the press that cut it)
    if (m.tr && m.tr.how !== 'flip' && (cutting || P.state !== 'free' || !P.onGround || P.sprint || P.rush || P.rushCharge > 0 || (P.jumpCharging && P.jumpCharging()))) this.cutTr(P, m);
    // an attack begun from the scabbard is a draw (iai): her hand comes off the hilt at her hip into the cut's own contact (pose: iaiDraw)
    if (P.vGrip === VG.SHEATH && (P.state === 'attack' || P.state === 'vImpaleCharge') && !(P.parryWin > 0)) { m.iai = { at: P.time }; if (P.state === 'vImpaleCharge' || (P.attack && P.attack.key === 'vImpale')) this.koiguchi(P); }
    const threat = typeof nearestThreat === 'function' && nearestThreat(P, VM.THREAT);
    const calmNow = !cutting && !threat && P.state !== 'hurt', leaning = (m.act && m.act.k === 'lean') || P.time - (m.leanAt ?? -9) < 0.15;
    // a charged jump's take-off (for Superman's rise): the charge it had the frame before it left
    const charging = !!(P.jumpCharging && P.jumpCharging());
    if (charging) m.jc = Math.max(P.jumpCharge || 0, (P.jumpTier || 0) > 0 ? 1 : 0);
    if (P.onGround) { m.sup = false; if (!charging) m.jc = 0; } else { if (m.wasGround && P.vy > 8 && (m.jc || 0) > 0.3) m.sup = true; m.jc = 0; }
    m.wasGround = P.onGround;
    m.calm = calmNow ? m.calm + dt : 0;
    // two hands after a parry, held while she keeps fighting; ONE_HAND_AFTER without a cut, a parry or a hit and it's one hand again
    if (m.twoH && (P.time - m.lastCut > VM.ONE_HAND_AFTER || P.vGrip === VG.SHEATH)) { m.twoH = false; m.oneAt = P.time; }
    if (P.state === 'hurt') m.lastCut = P.time;
    // the grip: a cut or a parry takes the blade forward at once (the cut's own first frames are the draw: never slower, rule 6); after it,
    // back along the forearm; calm long enough, home in the scabbard. R puts it away or takes it out by hand.
    const revParry = m.parryFrom === VG.REV && P.time - (m.parryAt ?? -9) < 0.45 && P.state !== 'attack'; // (the wife's prototype: the reversed blade takes it, then spins into her two hands)
    if (m.parryFrom === VG.REV && !revParry && P.vGrip === VG.REV && P.time - (m.parryAt ?? -9) < 0.8) { m.parryFrom = 0; this.grip(P, VG.FWD, 'flip'); m.lastCut = P.time; }
    if (cutting && P.vGrip !== VG.FWD && !revParry && !(m.tr && m.tr.how === 'flip')) this.grip(P, VG.FWD, P.vGrip === VG.SHEATH ? 'snapDraw' : 'snap');
    else if (!cutting && P.vGrip === VG.FWD && !m.twoH && !m.held && P.time - m.lastCut > VM.REVERSE_AFTER && P.state === 'free' && !leaning && !m.tr) this.grip(P, VG.REV, 'flip'); // (!m.tr: without it the flip restarted every frame, its flick ~30 a second: the user's screech, 2026-10-09)
    // (no draw for a threat in sight any more: she waits in the scabbard and her first cut is the draw; FB-1222)
    else if (P.vGrip !== VG.SHEATH && !m.held && P.time - m.lastCut > VM.GRACE && P.state === 'free' && P.onGround && !m.tr && !m.act && !leaning && P.hp >= 30 && !m.story && !(P.jumpCharging && P.jumpCharging()) && !(P.rushCharge > 0) && !this.aimedAt(P)) { m.twoH = false; this.grip(P, VG.SHEATH, m.calm > VM.GRACE * 0.9 ? 'sheathe' : 'noto', true); }
    // (with the calibration walk, Beat 1: R draws into the calm forward carry and she keeps it out until R again; without, as it was)
    if (P.state === 'free' && P.onGround && !m.tr && Input.take('reload', 0.1)) this.manualDraw(P, P.vGrip === VG.SHEATH); // (on her feet: the draw's slide needs the ground under her, VCX)
    // throw c (§8): a press during the string's last cut, held a fifth of a second (in the air of its hop too), and the blade goes out and home
    if (P.state === 'attack' && P.attack && P.attack.key === 's5' && Input.held('attack') && (P.attackDownAt ?? -9) >= P.time - P.attack.t && P.time - P.attackDownAt > 0.2) { P.attackDownAt = -1; this.startThrowC(P); }
    if (m.tr) { const t0 = m.tr.u * m.tr.T; m.tr.u += dt / m.tr.T; this.trSounds(P, m.tr, t0, m.tr.u * m.tr.T); if (m.tr.swapAt !== undefined && !m.tr.swapped && m.tr.u >= m.tr.swapAt) this.swap(P, m.tr); if (m.tr.u >= 1) { if (!m.tr.swapped) this.swap(P, m.tr); if (m.tr.how === 'draw' && m.walk?.active) m.walk.events.push({ type: 'settle', side: 'L', tick: Math.round(P.time * 120), load: 0.45 }); m.tr = null; } }
    this.orbit(P, m, dt); this.pin(P, m, dt); this.load(P, m, dt); this.zanshinTick(P, m, dt);
    // for the string's branches: when the stick was last pushed forward or pulled back (a push, its rising edge), and the cut that last ended
    { const st = Input.stick(), fw = st[1] > 0.6 && Math.abs(st[0]) < 0.7, bk = st[1] < -0.6 && Math.abs(st[0]) < 0.7; if (fw && !m.fwdHeld) m.fwdAt = Time.real; if (bk && !m.bkHeld) m.backAt = Time.real; m.fwdHeld = fw; m.bkHeld = bk; }
    if (m.wasState === 'attack' && P.state !== 'attack' && m.lastAtk) { m.endKey = m.lastAtk; m.endAt = P.time; m.endMoved = Math.hypot(...Input.stick()) > 0.3; } // (ended by moving off: no pause, unless a push picks a branch)
    m.lastAtk = P.state === 'attack' && P.attack ? P.attack.key : null;
    // the idle ladder's clock: standing still, sheathed and calm
    const still = P.state === 'free' && P.onGround && Math.hypot(P.vx, P.vz) < 0.5 && !(P.anim.clip && !P.anim.done);
    if (!(still && calmNow)) { m.ladder = 0; if (m.act) this.endAct(P, m); if (!calmNow) m.leaned = false; } else if (!m.tr) m.ladder += dt;
    if (still && calmNow && !m.act && !m.tr && P.vGrip === VG.SHEATH) {
      const L = m.ladder % VM.LADDER, was = (m.ladder - dt) % VM.LADDER;
      const at = (t) => L >= t && was < t;
      if (at(VM.LEAN_AT) && !m.leaned) this.startAct(P, m, 'lean');
      else if (at(VM.HAIR_AT) && this.hairActAvailable()) this.startAct(P, m, 'hair');
      else if (at(VM.GOOFY_AT)) this.startAct(P, m, cchance(0.1) ? 'dance' : 'stretch'); // (goofy once in ten, the user: "once every 10 times or something")
    }
    if (m.act) { m.act.u += dt / m.act.T; if (m.act.u >= 1) this.endAct(P, m); }
    // the slide's exit: fast, a pop straight up into the run; slow, up through a crouch
    if (m.wasState === 'slide' && P.state !== 'slide') m.exit = { t: 0, fast: Math.hypot(P.vx, P.vz) > 6 };
    if (m.exit) { m.exit.t += dt; if (m.exit.t > 0.32 || P.state !== 'free') m.exit = null; }
    if (P === Player && P.J) this.landBrace(P);
    if (P === Player && m.rcL && !(P.coilT >= MV.RUSH_TAP) && P.state !== 'launch') this.rushCoilEnd(P, m); // (the sprint charge let go without a launch, or lost)
    if (P === Player) { this.cueTick(P, dt, 'game'); if (m.wasState === 'dash' && P.state !== 'dash') this.cue(P, m.dashAir ? 'airDash' : 'dash', 'end', m.dashCtx || {}); }
    m.wasState = P.state;
  },
  manualDraw(P, out) {
    const m = this.st(P);
    if (out) { const v2 = !!globalThis.VEE_WALK_V2; this.grip(P, v2 ? VG.FWD : VG.REV, 'draw'); if (v2) m.held = true; }
    else { m.held = false; this.grip(P, VG.SHEATH, 'sheathe'); m.calm = VM.SHEATHE_AFTER; }
  },
  // a change of grip: snap (a cut takes it, the clip does the moving), draw, sheathe, flip (forward ↔ reversed)
  grip(P, to, how, soft = false) {
    const m = this.st(P), from = P.vGrip;
    if (m.tr && m.tr.to === to && how !== 'snap' && how !== 'snapDraw') return; // (already on its way there: never restart it, nor its sound)
    if (how === 'snap' || how === 'snapDraw') { P.vGrip = to; m.tr = null; if (how === 'snapDraw') { this.drawFx(P); this.iaiKick(P, m); } return; }
    const T = how === 'draw' ? VM.DRAW_T : how === 'sheathe' ? VM.SHEATHE_T : how === 'noto' ? VM.NOTO_T : VM.FLIP_T;
    const at = how === 'draw' ? VCX.draw.grip : how === 'sheathe' ? VCX.sheathe.seat : how === 'noto' ? VCX.noto.seat : 0.5 * T; // (the blade leaves the saya at the kiri, is home at the seat)
    m.tr = { how, from, to, u: 0, T, swapAt: at / T, swapped: false, soft };
    if (how === 'flip') Sound.say('swordFlick');
  },
  swap(P, tr) {
    tr.swapped = true; P.vGrip = tr.to;
    // (the koiguchi's slit flares on each: dress.js veeKatanaStep, on the grip leaving or reaching the saya)
    if (tr.how === 'draw') { Sound.say('vDrawLock', { soft: !!tr.soft }); this.lockGlint(P, 0.14); } // the koiguchi-kiri: the mag-lock's detent let go
    if (tr.how === 'noto') { const m = this.st(P); if (P.time - (m.notoAt ?? -99) >= VM.NOTO_GAP) { m.notoAt = P.time; Sound.say('vNoto'); } this.lockGlint(P, 0.12); } // (HQ: at most one a 2.5 s; a skipped one stays silent)
    if (tr.how === 'sheathe') { Sound.say('vNoto', { soft: !!tr.soft }); this.lockGlint(P, 0.2); } // the tsuba home: the mag-lock's snick
  },
  // the calm transitions' foley off their own clocks (js/deep-vee.js): the draw's slide as the kiri ends, the calm sheathe's slide timed to
  // hand into the seat's click; the clicks are the swap's (above)
  trSounds(P, T, t0, t1) {
    const C = VCX[T.how], at = (x) => t0 < x && t1 >= x;
    if (T.how === 'draw' && at(C.kiri)) Sound.say('vDrawSlide', { soft: !!T.soft });
    if (T.how === 'sheathe' && at(C.seat - C.slide)) { Sound.say('vSheatheSlide', { soft: !!T.soft }); T.slid = true; }
  },
  // a press (or a fall, a dash) cuts a draw or a sheathe on its frame: the sheathe's slide let go with it, so no click is ever heard after
  cutTr(P, m) { const T = m.tr; m.tr = null; if (T && T.slid && Sound.deepCut) Sound.deepCut('vSheatheSlide'); },
  // a warm-white glint at the koiguchi (the mag-lock letting go or catching)
  lockGlint(P, size, sparks = 0) {
    if (!(Settings.get('motionFx') > 0) || !P.J) return; this.hip(P, P.anim.pose, _vmA, _vmB);
    FX.star(_vmA.x, _vmA.y, _vmA.z, size, { color: '#fff3e7', life: 0.1 });
    for (let i = 0; i < sparks; i++) FX.spark(_vmA.x, _vmA.y, _vmA.z, crand(-1.2, 1.2) - _vmB.x * 1.5, crand(0.4, 1.6), crand(-1.2, 1.2) - _vmB.z * 1.5, { color: '#fff3e7', life: 0.09, width: 0.01, grav: 2 });
  },
  // the iai (an attack or a parry straight from the saya): its timing untouched; a kick of the mag-gimbal (the saya snapped back and its mouth
  // tipped, VCX.KICK, VeeMove.bikiRest), the detent's click and a glint with a few warm sparks at the mouth
  iaiKick(P, m) { m.kick = { at: P.time }; Sound.say('vDrawLock'); this.lockGlint(P, 0.16, 3); },
  drawFx(P, soft) { this.hip(P, P.anim.pose, _vmA, _vmB); FX.star(_vmA.x, _vmA.y, _vmA.z, 0.5, { color: '#fff', life: 0.18 }); Sound.say('vDraw', { soft: !!soft }); }, // (soft: one she does by herself, not one the player asked for: a third of the level) // (its own sounds: the sound session's, js/deep-vee.js)
  hairActAvailable() { return Variant.is('veeHair', 'shion') || Variant.is('veeHair', 'blade'); },
  startAct(P, m, k) {
    if (k === 'hair' && !this.hairActAvailable()) return;
    m.act = { k, u: 0, T: { lean: 7.5, hair: 3.2, dance: 6.4, stretch: 3.4 }[k] };
    m.acts++;
    if (k === 'lean') { m.leaned = true; P.vGrip = VG.FWD; this.drawFx(P, true); }
  },
  endAct(P, m) { if (m.act && m.act.k === 'lean' && P.vGrip === VG.FWD) { P.vGrip = VG.SHEATH; Sound.say('vSheathe', { soft: true }); } m.act = null; },

  // ── the pose, every frame before the solve (her definition's pose hook) ──
  pose(P, p, dt) {
    if (!this.on(P)) return;
    // A hit, death or Counter can leave the throw without its catch: never leave the blade stranded in the air.
    if (P.vt && P.state !== 'vThrowC') P.vt = null;
    const m = this.st(P), a = P.anim, own = (!!a.clip && !a.done) || (!!a.overlay && (a.ovW || 0) > 0.02), v = Math.hypot(P.vx, P.vz), t = P.time; // (an upper-body overlay too: a parry on the move is one, and the layers were drawing over it)
    if (m.brake && !m.brake.done && !this.brakeLive(P)) this.cutBrake(P); // (any other input ends the brake on its frame; a finished one draws its last frame, and the stand takes its boots from it: settleFeet)
    m.breath += dt * (P.hp < 30 ? 7.5 : 2.6);
    const free = (P.state === 'free' || P.state === 'vImpaleCharge') && !own, W = m.w; // (the thrust's charge runs on her own legs)
    // each layer eased in and out (a tenth of a second), so a change of what she's doing never pops: each works on its own copy of the body's
    // pose, mixed back by its weight
    const walk = a.proc === mvVeeWalk, stride = walk || a.proc === mvVeeRun;
    const want = { idle: (free || (P.state === 'stumble' && m.ld)) && P.onGround && v < 0.8 ? 1 : 0, loco: free && P.onGround && v >= 0.8 ? 1 : 0, air: free && !P.onGround ? 1 : 0 };
    for (const k in want) W[k] = own || stride ? 0 : damp(W[k], want[k], want[k] ? 14 : 22, dt); // (a clip or an overlay takes the body at once: the animator blends from the pose as it was; a fading layer painted over a parry's first frames)
    m.fp = damp(m.fp || 0, P.sprint && free && P.onGround ? 1 : 0, 12, dt);
    // Out of the calibration walk the layers come back on a ramp that starts flat (0.3 s), so their first frame adds no
    // speed of its own on top of the animator's blend (they were held at 0 under the walk). Unset until a walk has run.
    if (stride) m.walkOff = 0; else if (m.walkOff !== undefined) m.walkOff += dt;
    const ease = m.walkOff === undefined ? 1 : sstep(0, 0.3, m.walkOff), wL = W.loco * ease, wA = W.air * ease;
    // (Beat 1 idle: out of the walk the stand's layer is whole at once, and finishIdle blends the walk's last drawn pose into it, one blend)
    if (this.tallFromWalk(P, m)) W.idle = 1;
    const wI = this.tallFromWalk(P, m) ? 1 : W.idle * ease;
    const T = m.tgt || (m.tgt = {});
    m.idleW = wI; if (wI > 0.002) { copyPose(p, T); this.idle(P, T, m, t); this.mixPose(p, T, wI); }
    m.hiltFwd = 0; P.faceSpine = 0; if (wL > 0.002) { copyPose(p, T); this.loco(P, T, m, v, t); this.mixPose(p, T, wL); m.hiltFwd *= wL; P.faceSpine *= wL; }
    if (wA > 0.002) { copyPose(p, T); this.air(P, T, m, v, t, dt); this.mixPose(p, T, wA); }
    // (the wall run's catch eased in over 0.12 s: at full weight on its first frame her hand and boot jumped 32-37 cm, fix1 2026-12-08)
    if (P.state !== 'wallrun' || own) m.wrAt = null; else if (m.wrAt == null) m.wrAt = P.time;
    m.wrW = m.wrAt == null ? 0 : Math.max(1e-4, Ease.inOutSine(clamp01((P.time - m.wrAt) / 0.12)));
    if (!m.wrW) m.wrU = null;
    if (m.wrW > 0) { const S = m.wrT || (m.wrT = {}); copyPose(p, S); this.traverse(P, S, m, v, t); this.mixTrack(p, S, m.wrW > 0.995 ? 1 : m.wrW, m.wrU || (m.wrU = { p: {}, s: {} })); }
    else if (!own && (P.state === 'grapple' || P.state === 'climb')) this.traverse(P, p, m, v, t);
    // (her slide comes in over ~0.1 s, not on its first frame: at full weight at once her arms and legs jumped into it, the hand at
    // 1,300 m/s² and the feet at 1,900, dev/tools/pop-audit.mjs, 2026-11-26)
    // (fix2 2026-12-08: the damp's first frames came in at full rate under the blend's spring, the head 16-18 cm a frame for three frames;
    // now over 0.18 s at a steady rate, a quarter of it each to speed up and slow down: down at f39 of slide_run, the head ~14 cm a frame at
    // most; the 0.24 s ease in and out read soft and late, upright over the sparks, Neon 2026-12-08)
    m.slW = P.state === 'slide' ? (() => { const u = clamp01(P.stateT / 0.18), a = 0.25, v = 1 / (1 - a); return u < a ? v * u * u / (2 * a) : u < 1 - a ? v * (u - a / 2) : 1 - v * (1 - u) * (1 - u) / (2 * a); })() : 0;
    if (P.state === 'slide') { const S = m.slT || (m.slT = {}); copyPose(p, S); this.slide(P, S, m, v, t, dt); this.mixPose(p, S, m.slW > 0.995 ? 1 : m.slW); }
    else if (P.state === 'dash' && !own) this.dash(P, p, m);
    else if (P.state === 'dive' && !own) this.dive(P, p, m, v);
    else if (P.state === 'vThrowC') this.throwPose(P, p);
    else if (P.state === 'vImpaleCharge') this.impaleCoil(P, p);
    if (free && P.onGround && P.jumpCharging && P.jumpCharging() && v < 3) this.coil(P, p, m, t, dt);
    if (m.loadL && free) this.blocks(P, p, m.loadL.c, t);
    if (m.clR && !(m.loadL && free) && !(free && P.onGround && P.jumpCharging && P.jumpCharging() && v < 3)) this.clEnd(m); // (round 7 drafts: the hold over)
    if (P.state === 'heroLand') this.heroLand(P, p);
    if (m.exit && free) this.exitSlide(P, p, m);
    this.jumpLayer(P, p, m, v, dt, free, own);
    this.flipTuck(P, p);
    // (the launch's first drive: on the stride, mvVeeRun folds it into its own line (runState burstK); its boots stay solved)
    if (m.burst) { m.burst.t += dt; const u = m.burst.t / 0.3; if (u >= 1) m.burst = null; else if (!stride) this.mixPose(p, { hy: -0.3, lean: d2r(54), hdP: -d2r(30), fRx: 0.12, fRz: 0.32, fRy: 0.24, tR: 0.3, fLx: -0.12, fLz: -0.62, fLy: 0.06, tL: 0.95, rR: 0.36, aR: d2r(150), yR: -0.4, rL: 0.3, aL: -d2r(20), yL: -0.22, grip: 0 }, 1 - Ease.inQuad(u)); } // the first step: the back leg long, the body one line
    if (m.clSnapT) this.clCarry(P, p, m, t); // (round 7 drafts: the sprint hold's pose let go over 3 frames)
    if (!(P.jumpCharging && P.jumpCharging())) { if (m.coilL && P === Player) { P.vPull = null; if (!P.vCues || !P.vCues.some(q => q.move === 'cjump' && !q.done)) P.vEyeGlow = 0; } m.coilL = null; if (P.onGround) m.coilW = 0; m.coilHeld = 0; m.coilK = 0; m.coilRum = 0; m.coilRumX = 0; m.coilFlashed = false; if (P.coilFlash) P.coilFlash = Math.max(0, P.coilFlash - dt * 30);
      if (P.coilGlow) { P.coilGlow = Math.max(0, P.coilGlow - dt * 3); } if (m.coilSnd && P === Player) Sound.coilStrain(dt, 0); m.coilSnd = false; } else m.coilSnd = true; // (the glow let go over ~0.3 s; the bed faded once)
    // sheathed under a clip (a landing, a hit): the clip's arms hold a blade that's in its scabbard, so the arms are hers (2026-10-09, the user:
    // "sometimes she's holding the two hand hold pose but there's no sword in that hand")
    if (own && P.vGrip === VG.SHEATH && !m.tr && P.state !== 'attack') { this.mixPose(p, VA.loose, 1); this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, 1); p.grip = 0; this.elbowTo(P, p, 'L', VE_PIN, 1); }
    // the walk's carry under a grip change too (the transition starts from where the hands rest, not from the walk's base arms)
    if (walk && !own && m.tr && m.tr.how === 'flip' && m.walk) { rigTorso(P, _veeTorso, p); this.walkCarry(P, p, m, _veeTorso); }
    if (m.tr && m.tr.how === 'flip') this.transition(P, p, m); // (the draw and the sheathes: VeeMove.coax, after the stride's and the stand's finish)
    // throw a (§8): at the end of the long wheel's turn she lets the hilt go, the blade turns once round her hand and she catches it
    if (P.state === 'attack' && P.attack && P.attack.key === 's4L') { const u = clamp01((P.attack.t - 0.3) / 0.16); if (u > 0 && u < 1) { p.bP += TAU * Ease.inOutSine(u); p.grip = 0; } if (u >= 1 && !P.attack.caught) { P.attack.caught = true; Sound.say('bladeCatch'); } }
    this.bladeLength(P, p, m); this.impaleFx(P, m);
    if (P.state !== 'dash') m.dashIn = false;
    if (P.state !== 'slide') { m.slideIn = 0; m.slX = undefined; }
    if (m.iai) this.iaiDraw(P, p, m);
    // the noto draws no blade trail (HQ, 2026-11-04: its flick's wedge "fills the frame and reads as an attack"): the trail emptied each frame
    // of it, and on the flick one thin glint along the blade, once
    if (m.tr && m.tr.how === 'noto') { if (P.smear) P.smear.hist.length = 0; if (!m.tr.glint && m.tr.u > 0.12 && P.J && Settings.get('motionFx') > 0) { m.tr.glint = true; FX.slashLine(P.J.haR.x, P.J.haR.y, P.J.haR.z, P.J.tip.x, P.J.tip.y, P.J.tip.z, { color: '#ffffff', width: 0.01, life: 0.08 }); } }
    if (typeof StoryPose !== 'undefined') StoryPose.hero(P, p, m, dt, own, free, v); // the story's own layers (storypose.js: Chapter 6's open guard, Chapter 7's trailing walk)
    this.wrist(P, p, m, dt);
    if (free && P.onGround && !walk && wL > 0.002 && P.state === 'free' && P.vGrip === VG.SHEATH &&
        !m.tr && !m.exit && !m.loadL && !m.story && !P.jumpCharging()) {
      rigTorso(P, _veeTorso, p);
      this.sayaHand(P, p, _veeTorso, wL, 0.02);
    }
    // out of the slide over ~0.1 s, from the last pose she was drawn in: every later layer (the stride's arms, the hand to the saya) took
    // the body on the exit frame at once (the left hand 44 cm, the head 17 cm in one frame, fix1 2026-12-08)
    // (each frame chases the new pose from the last one drawn, the hold let go over ~0.15 s: the stride's, the walk's and the stand's hand-offs
    // inside it come in as one motion, the stand's feet too, 52 cm in a frame before)
    if (P.state === 'slide') { m.slOut = m.slW; copyPose(p, m.slEnd || (m.slEnd = {})); }
    else if (m.slOut > 0.005 && m.slEnd && (P.state === 'free' || P.state === 'dash')) { m.slOut = damp(m.slOut, 0, 10, dt); this.mixNear(p, m.slEnd, m.slOut); copyPose(p, m.slEnd); }
    else m.slOut = 0;
    const ovOnly = own && !(a.clip && !a.done) && (m.brakeExit != null || !!m.settle?.own); // (out of a brake an upper-body overlay (a parry) leaves her legs where the brake left them)
    this.settleFeet(P, p, m, dt, (free || ovOnly) && P.state === 'free' && P.onGround && v < 0.8 && !m.brake && !P.guarding && !P.beamHold && !Input.held('jump') && !P.jumpCharging() && !m.loadL && !m.act && !m.exit && !m.story);
  },

  // A stop lands the feet where they were, then steps into her stance. A new input always owns the next frame.
  settleFeet(P, p, m, dt, active) {
    let s = m.settle;
    if (!active) {
      // (Beat 1 idle: a jump's press stops the settle while she still stands: the feet stay where they stand, not snapped to the stance)
      if (s && (s.active || s.hold) && this.idleV2(P)) {
        s.active = false; s.hold = true;
        for (let f = 0; f < 2; f++) { const q = s.feet[f], k = f ? 'L' : 'R'; q.step = null; this.footChannels(P, p, k, { x: q.x, y: P.y, z: q.z }); p['f' + k + 'a'] = wrapAngle(P.yaw - q.h); }
      } else if (s) { s.active = false; s.hold = false; }
      return;
    }
    if (!s) s = m.settle = { active: false, feet: [{}, {}], stance: [[0, 0, 0], [0, 0, 0]], hit: 0, stepGap: 0 };
    const ST = s.stance, sheath = P.vGrip === VG.SHEATH, tall = this.idleV2(P);
    ST[0][0] = sheath ? 0.095 : 0.13; ST[0][1] = sheath ? 0.17 : 0.24; ST[0][2] = d2r(10);
    ST[1][0] = sheath ? -0.12 : -0.16; ST[1][1] = sheath ? -0.13 : -0.2; ST[1][2] = -d2r(12);
    if (tall) { const T = sheath ? VEE_IDLE.sheath : VEE_IDLE.drawn; for (let f = 0; f < 2; f++) for (let i = 0; i < 3; i++) ST[f][i] = T[f][i]; } // (Beat 1 idle: her narrow stance)
    if (!s.active) {
      s.t = 0; s.stepGap = 0.09; s.paired = false; s.yaw = P.yaw; s.tidy = P.time - (m.runT ?? -9) < 0.1; // (tidy: the stand out of her walk or run steps its feet home, every way)
      const into = tall || (!!globalThis.VEE_WALK_V2 && this.on(P) && P.anim.proc === mvVeeRun); // (r3: a 180's release hands her to the stand a frame before the stride's proc lets go: seeded from its boots as the stand's, not from the ankles' height as a 22 cm lift)
      s.runExit = into && !!(P.J.bootR?.runHandoff || P.J.bootR?.contactZ !== undefined);
      if (s.runExit) s.stepGap = 0.16, s.tidy = true;
      for (let f = 0; f < 2; f++) { const J = f ? P.J.ftL : P.J.ftR, q = s.feet[f], k = f ? 'L' : 'R'; q.x = J.x; q.z = J.z; q.h = P.yaw - p['f' + k + 'a']; q.y0 = Math.max(0, J.y - P.y); q.step = null; q.down = true;
        // (Beat 1 idle: out of the walk's boot, the flat ankle under the point it stands on (a rolled boot keeps its ball where it is), its
        // turn, and its lift over the boot's own ankle height)
        const B = into && P.J['boot' + k], sc = P.scale || 1;
        if (B && B.treadWorld) { const pz = (B.pivotZ || 0) * sc, az = VEE_BOOT_ANKLE.z * sc, sy = Math.sin(B.yaw), cy = Math.cos(B.yaw);
          q.x = B.treadWorld.x + sy * (az - pz); q.z = B.treadWorld.z + cy * (az - pz); q.h = B.yaw;
          q.y0 = B.down === false ? Math.max(0, J.y - P.y - VEE_BOOT_ANKLE.y * sc) : 0;
          if (s.runExit) {
            const shift = _vmA.set(0, -(B.contactY || 0) * sc, pz - (B.contactZ ?? B.pivotZ) * sc).applyQuaternion(B.quaternion);
            q.x += shift.x; q.z += shift.z;
            q.y0 = Math.max(0, B.treadWorld.y + shift.y - P.y) / sc;
          }
        }
      }
    }
    s.active = true; s.hold = false; s.t += dt; s.yawRate = dt > 0 ? wrapAngle(P.yaw - s.yaw) / dt : 0; s.yaw = P.yaw;
    // (out of a brake: her stand is where the brake left her boots, the lead still welded where it bit, for a breath; then calm steps home)
    if (s.t <= dt && tall && m.brakeExit != null && Time.game - m.brakeExit < 0.1) s.tidy = true, s.ownYaw = P.yaw, s.own = s.feet.map((q) => { const r = Moves.toRoot(P, q.x, q.z, [0, 0]); return [r[0], r[1], wrapAngle(P.yaw - q.h)]; });
    else if (s.t <= dt && tall && P.time - (m.walkT ?? -9) < 0.1) { // (System C's walk stop: the catch boot stays where it caught her, the trailing one lifts and closes beside it)
      s.ownYaw = P.yaw; const r = s.feet.map((q) => Moves.toRoot(P, q.x, q.z, [0, 0])), fr = r[0][1] >= r[1][1] ? 0 : 1, bk = 1 - fr, q = s.feet[fr];
      s.own = [null, null]; s.own[fr] = [r[fr][0], r[fr][1], wrapAngle(P.yaw - q.h)];
      s.own[bk] = [r[fr][0] + ST[bk][0] - ST[fr][0], r[fr][1] - this.WALKT.stop.close, ST[bk][2]]; // (beside it, a touch behind: the stance closed, not a stride)
      s.wOwn = true; s.stepGap = this.WALKT.stop.gap;
    } else if (s.t <= dt) s.own = null;
    // (the idle lean, the director: "on idle she seems to be in a perpetual leaning state": the brake's and the walk stop's stance was held
    // for good (her boots where the stop left them, wide, the hips over them 20-58 cm ahead of her stand); now held for a breath, then her
    // calm steps home as before the brake work)
    if (s.own && s.t > (s.wOwn ? 0.25 : 0.12)) { s.own = null; s.stepGap = Math.min(s.stepGap, 0.04); }
    if (!s.own) s.wOwn = false;
    if (s.t <= dt) m.brakeExit = null;
    s.homeZ = (ST[0][1] + ST[1][1]) / 2;
    if (s.own && Math.abs(wrapAngle(P.yaw - s.ownYaw)) > 0.35) s.own = null; // (a turn on the spot: home under her again)
    if (s.own) for (let f = 0; f < 2; f++) for (let i = 0; i < 3; i++) ST[f][i] = s.own[f][i];
    if (tall) for (let f = 0; f < 2; f++) { const q = s.feet[f]; if (Math.hypot(q.x - P.x, q.z - P.z) > 1.5 * (P.scale || 1)) { const w2 = Moves.toWorld(P, ST[f][0], ST[f][1], [0, 0]); q.x = w2[0]; q.z = w2[1]; q.h = P.yaw - ST[f][2]; q.step = null; q.y0 = 0; } } // (a teleport: home at once)
    s.stepDur = s.wOwn ? this.WALKT.stop.step : tall ? VEE_IDLE.steps : null; s.stepLift = s.wOwn ? this.WALKT.stop.lift : undefined;
    if (s.own) s.tidy = true; if (tall && s.tidy && !s.own && s.t > 0.15 && s.err && Math.max(s.err[0], s.err[1]) > 0.3) s.paired = true; // (and tidied: a foot left 6-20 cm off its place (a pivot's split) steps home too, it no longer stays)
    s.overlap = tall && s.tidy && !s.wOwn ? 0.8 : 0; // (r3: a tidy's two steps home are one gather, the second lifting as the first lands, not a step, a rest and a step)
    Moves.plantFeet(P, p, s, ST, dt);
    // The flight phase may end as input is released: put that foot down before asking it to step again.
    const landing = s.runExit ? 0.16 : 0.09;
    if (s.t < landing) for (let f = 0; f < 2; f++) p['f' + (f ? 'L' : 'R') + 'y'] += s.feet[f].y0 * (1 - sstep(0, landing, s.t));
    const sw = (q) => (q.step ? 1 - sstep(0.5, 1, q.step.t / q.step.dur) : 0), swing = sw(s.feet[1]) - sw(s.feet[0]); // (r3: the weight comes back off the stance foot as the step lands, not after it: one sway, no rest at its end)
    s.weight = damp(s.weight || 0, swing, 16, dt); p.hx += s.weight * 0.025; p.pR += s.weight * 0.035;
    if (s.own || s.shiftOn) { // (her hips over where the brake left her feet, following them home if she turns)
      const z = (p.fRz + p.fLz) / 2 - s.homeZ; p.hz += z; s.shiftOn = !!s.own || Math.abs(z) > 0.01; }
  },

  // the blade that grows and shrinks (§1), made plain (2026-10-09, the user: "her blade length increases and decreases, I wish that was made
  // obvious with sfx and fx on/around the blade to convey the variable length"). Growing: a bead of light runs out along the edge to the new
  // tip, the steel's new length drawn in gold behind the tip as it goes, sparks thrown off it. Shrinking: the length it loses left hanging
  // a moment as a pale ghost, sparks pulled back toward her hand. Each its own sound (bladeGrow; bladeShrink, the sound session's).
  bladeLength(P, p, m) {
    const bk = p.bK ?? 1, last = m.lastBK ?? 1, d = bk - last, J = P.J; m.lastBK = bk;
    const dir = d > 0.004 ? 1 : d < -0.004 ? -1 : 0;
    if (dir && dir !== m.lenDir) { m.lenDir = dir; m.lenT = 0; Sound.say(dir > 0 ? 'bladeGrow' : 'bladeShrink', { k: clamp01(Math.abs(bk - 1)) }); if (J) { const at = dir > 0 ? J.haR : J.tip; FX.star(at.x, at.y, at.z, dir > 0 ? 0.32 : 0.26, { color: dir > 0 ? '#ffe2a8' : '#dfeaff', life: 0.14 }); } }
    else if (!dir) m.lenDir = 0;
    if (!J || !(Settings.get('motionFx') > 0)) { if (J) m.lenTip = null; return; }
    if (dir) {
      m.lenT = (m.lenT || 0) + 1;
      const pt = m.lenTip; if (pt) FX.slashLine(pt[0], pt[1], pt[2], J.tip.x, J.tip.y, J.tip.z, dir > 0 ? { color: '#ffd28a', width: 0.022, life: 0.18 } : { color: '#cfdcff', width: 0.016, life: 0.28 });
      if (dir > 0) { const u = clamp01(m.lenT / 6); FX.star(lerp(J.haR.x, J.tip.x, u), lerp(J.haR.y, J.tip.y, u), lerp(J.haR.z, J.tip.z, u), 0.12, { color: '#fff3c8', life: 0.06 }); }
      const tx = J.tip.x, ty = J.tip.y, tz = J.tip.z, bx = J.bDir.x, by = J.bDir.y, bz = J.bDir.z, k = dir > 0 ? crand(1.5, 4) : -crand(2, 4);
      FX.spark(tx, ty, tz, bx * k + crand(-0.8, 0.8), by * k + crand(-0.3, 1), bz * k + crand(-0.8, 0.8), { color: dir > 0 ? COL.gold : '#dfeaff', life: crand(0.12, 0.24), grav: 3 });
    }
    m.lenTip = m.lenTip || [0, 0, 0]; m.lenTip[0] = J.tip.x; m.lenTip[1] = J.tip.y; m.lenTip[2] = J.tip.z;
  },

  // standing: the grip's arms over the stance, the breath, contrapposto when sheathed; the ladder's acts over everything
  idle(P, p, m, t) {
    if (this.idleV2(P)) return this.idleTall(P, p, m, t);
    const b = Math.sin(m.breath), hurt = P.hp < 30, sheath = P.vGrip === VG.SHEATH;
    p.hy = -0.055 + b * 0.005; p.hx = -0.025; p.hz = 0; p.pR = -d2r(5); p.roll = d2r(3); p.yaw = -d2r(18); p.cYaw = d2r(12); p.lean = d2r(4); p.cLean = -0.025; p.hdP = d2r(5) - b * 0.01; p.hdY = d2r(9);
    p.fRx = sheath ? 0.095 : 0.13; p.fRz = sheath ? 0.17 : 0.24; p.fLx = sheath ? -0.12 : -0.16; p.fLz = sheath ? -0.13 : -0.2; p.fRa = d2r(10); p.fLa = -d2r(12);
    if (P.vGrip === VG.SHEATH) {
      // contrapposto: the weight on the back (left) leg, its hip up, the shoulders tilting against it; the breath lifts the chest and shoulders
      p.sR = p.sL = 0.006 + b * 0.007; p.hy += b * 0.006;
      this.mixPose(p, VA.loose, 1); p.aR += b * 0.02;
      this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, 1); p.grip = 0; this.elbowTo(P, p, 'L', VE_PIN, 1);
    } else if (m.twoH && P.vGrip === VG.FWD) {
      this.mixPose(p, VA.two, 1); p.yR += b * 0.01; p.sR = p.sL = b * 0.006;
    } else {
      this.mixPose(p, P.vGrip === VG.FWD ? VA.fwd : VA.rev, 1); p.yR += b * 0.01;
      this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.05, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.05, 0.85);
      p.sR = p.sL = b * 0.006;
    }
    if (P.guarding) this.mixPose(p, { hy: -0.13, hx: 0.015, lean: d2r(11), yaw: -d2r(22), cYaw: d2r(16), pR: 0, roll: -d2r(2), hdP: d2r(6), hdY: 0, rR: 0.32, aR: d2r(20), yR: -0.23, bY: -d2r(58), bP: d2r(34), grip: 1, fRx: 0.16, fRz: 0.26, fLx: -0.18, fLz: -0.24 }, 1);
    if (hurt) this.leanOnSword(P, p, 1, b, true);
    if (m.act) this.act(P, p, m, t, b);
  },
  // the acts of the ladder: each with its own envelope, any input ends it (update: moving or a press resets the ladder)
  act(P, p, m, t, b) {
    const A_ = m.act, u = clamp01(A_.u), env = (a, z) => Ease.inOutSine(clamp01(Math.min(u / a, (1 - u) / (1 - z))));
    if (A_.k === 'lean') this.leanOnSword(P, p, env(0.1, 0.9), b, false);
    else if (A_.k === 'hair' && Variant.is('veeHair', 'shion')) {
      const w = env(0.2, 0.76), tuck = sstep(0.3, 0.64, u);
      const cheek = [lerp(0.129, 0.154, tuck), lerp(0.204, 0.103, tuck), lerp(0.111, 0.069, tuck)];
      this.armPath(p, 'R', [null, [0.27, -0.05, 0.22], cheek], w);
      this.elbowTo(P, p, 'R', [1, -0.66, 0.26], sstep(0.4, 1, w));
      p.hdP += d2r(6) * w; p.hdY -= d2r(13) * w; p.roll += d2r(4) * w;
      p.sR += 0.016 * w; p.grip = 0;
    } else if (A_.k === 'hair' && Variant.is('veeHair', 'blade')) {
      // (the hands come up out at her sides and back over her shoulders, never through them; the tie behind her head, clear of it)
      const w = env(0.18, 0.82), f = Math.sin(t * 9) * 0.012 * sstep(0.85, 1, w);
      for (const [k, sg] of [['R', 1], ['L', -1]]) { this.armPath(p, k, [null, [sg * 0.44, -0.1, 0.16], [sg * 0.065, 0.23 + sg * f, -0.125]], w); this.elbowTo(P, p, k, [sg, 0.5, 0.35], sstep(0.55, 1, w)); }
      this.mixPose(p, { hdP: d2r(14), grip: 0, sR: 0.025, sL: 0.025 }, w);
    } else if (A_.k === 'stretch') { // the arms up over her head, the back long, up on her toes a moment, then down
      // (up out at her sides, a long reach overhead, the elbows out: they had swung through her head on the way)
      const w = env(0.25, 0.7);
      for (const [k, sg] of [['R', 1], ['L', -1]]) { this.armPath(p, k, [null, [sg * 0.5, -0.02, 0.12], [sg * 0.08, 0.47, 0.03]], w); this.elbowTo(P, p, k, [sg, 0.25, 0.05], sstep(0.6, 1, w)); }
      this.mixPose(p, { lean: -d2r(6), hdP: -d2r(14), hy: 0.02, tR: 0.35, tL: 0.35, grip: 0, sR: 0.03, sL: 0.03 }, w);
    } else if (A_.k === 'dance') this.dance(P, p, env(0.08, 0.9), t);
  },
  // the wife's idle ②: "Slight lean back to portray putting weight on the sword. Head slightly bent forward. One arm straight and on the
  // sword handle. Other arm bent at the elbow with hand placed on the sheath." The blade's point on the roof ahead of her right foot.
  leanOnSword(P, p, w, b, hurt) {
    if (w <= 0) return;
    this.mixPose(p, VA.lean, w);
    if (P.J) { const len = (P.build.blade || 1) * (p.bK ?? 1), hy = P.J.haR.y - World.groundAt(P.J.haR.x, P.J.haR.z, P.J.haR.y); p.bP = lerp(p.bP, -Math.asin(clamp(hy / len, 0, 1)), w); } // (the point on the roof, never in it)
    if (hurt) { p.lean = lerp(p.lean, d2r(14), w); p.hdP = lerp(p.hdP, d2r(26) + b * 0.06, w); p.hy = lerp(p.hy, -0.12 - Math.abs(b) * 0.02, w); }
    this.st(P).leanAt = P.time; p.sR = lerp(p.sR, 0.01 + b * (hurt ? 0.02 : 0.006), w);
    this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.03, _vmA.z + _vmB.z * 0.06, w);
    if (P.vGrip !== VG.FWD && w > 0.5) { P.vGrip = VG.FWD; this.drawFx(P, true); } // (out of the scabbard to lean on: hurt, she stays on it)
  },
  // the wife's dance: "Hips and shoulders move parallel to one another. Legs stay facing forward and barely sway with the hips. Head slightly
  // extruded forward, while chin moves closer to chest. Making neck appear shorter." The arms bent, hands up by her shoulders; the shoulders
  // up in turn; the torso rocking side to side as one block (the opposite of her contrapposto: that's why it reads silly)
  dance(P, p, w, t) {
    if (w <= 0) return;
    const ph = t * TAU * 1.7, s = Math.sin(ph), s2 = Math.abs(Math.sin(ph));
    this.mixPose(p, { hy: -0.04 + 0.012 * s2, hx: 0.05 * s, roll: d2r(14) * s, pR: d2r(13) * s, yaw: 0, cYaw: d2r(12) * s, lean: d2r(2), hdP: d2r(26), hdY: 0,
      rR: 0.23, aR: d2r(44), yR: -0.08 + 0.025 * s, rL: 0.21, aL: -d2r(48), yL: -0.04 - 0.025 * s, eR: d2r(10), eL: -d2r(10), grip: 0,
      sR: 0.035 * Math.max(0, s), sL: 0.035 * Math.max(0, -s), fRx: 0.12, fRz: 0.05, fLx: -0.12, fLz: -0.05, fRy: 0.025 * Math.max(0, s), fLy: 0.025 * Math.max(0, -s), tR: 0.18 * Math.max(0, s), tL: 0.18 * Math.max(0, -s), fRa: d2r(8), fLa: -d2r(8) }, w);
  },

  // The walk is loose; the run draws a clean diagonal; speed lowers that same line without folding the waist.
  // Hands describe the action: relaxed at a walk, sword trailing at speed, the free hand reaching into the rush.
  loco(P, p, m, v, t) {
    // HQ-2026-11-02-001: the play-camera comparison favors the approved skim; keep the redesigned ordinary run.
    const fp = m.fp || 0; if (fp > 0.999) return this.firstPass(P, p, m, v);
    let Q = null; if (fp > 0.001) { Q = m.fpT || (m.fpT = {}); copyPose(p, Q); }
    this.locoRun(P, p, m, v, t);
    if (Q) { const hf = m.hiltFwd, face = P.faceSpine; this.firstPass(P, Q, m, v); this.mixPose(p, Q, fp); m.hiltFwd = lerp(hf, m.hiltFwd, fp); P.faceSpine = lerp(face, P.faceSpine, fp); }
  },
  locoRun(P, p, m, v, t) {
    const run = sstep(1.8, 7.2, v), fast = sstep(7.2, 17, v), rush = sstep(13, 17, v), sw = Math.cos(P.runPhase || 0);
    const turn = P.anim.proc === mvRun ? 0 : clamp(-(P.turn || 0) * 0.035, -0.18, 0.18), breath = Math.sin(m.breath);
    // the gait's own rise and fall kept through the redesigned line (FB-1218, 2026-11-04: "a bit too stable, feels weird, the little bit of
    // bobbing around she used to do looked nice"): the stride's height about its running mean rides on the line's hips (the redesign set them
    // flat with a 1.6 cm sine: walk and run 5.0 and 6.2 cm before it, dev/scenarios/vee-bob.js)
    const hy0 = p.hy; m.hyAv = m.hyAv === undefined || Math.abs(hy0 - m.hyAv) > 0.25 ? hy0 : m.hyAv + (hy0 - m.hyAv) * 0.012;
    p.hy = lerp(-0.035, -0.09, run) - 0.13 * fast + (hy0 - m.hyAv) * (1 - 0.5 * fast);
    p.hz = 0.025 + 0.055 * run; p.lean = d2r(lerp(5, 40, run) + 22 * fast); p.cLean = -0.025;
    p.cYaw = -p.yaw * lerp(0.5, 0.92, run); p.roll *= lerp(0.65, 0.3, run); p.roll += turn;
    p.hdP = -Math.min(d2r(19), p.lean * 0.38); p.hdY = -p.cYaw * 0.12; P.faceSpine = run;
    p.fRx = lerp(0.085, 0.09, fast); p.fLx = -p.fRx; p.fRy *= 1 - 0.32 * fast; p.fLy *= 1 - 0.32 * fast; p.sR = p.sL = breath * 0.003;
    m.hiltFwd = P.vGrip === VG.SHEATH ? run : 0;
    if (P.vGrip === VG.SHEATH) {
      this.hip(P, p, _vmA, _vmB);
      this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, 1); this.elbowTo(P, p, 'L', VE_PIN, 1);
      this.mixPose(p, { rR: 0.16, aR: d2r(92 + 18 * sw), yR: -0.56 + 0.015 * sw, eR: -0.12, grip: 0 }, 1);
      this.handTo(P, p, 'R', _vmA.x - _vmB.x * 0.1, _vmA.y - _vmB.y * 0.1, _vmA.z - _vmB.z * 0.1, run);
      this.elbowTo(P, p, 'R', [1, -0.3, 0.25], run);
    } else {
      this.mixPose(p, P.vGrip === VG.FWD ? VA.fwd : VA.rev, 1);
      this.mixPose(p, { rR: lerp(0.5, 0.53, fast), aR: d2r(148 + 6 * fast), yR: lerp(-0.22, -0.19, fast), eR: d2r(12),
        rL: lerp(0.26, 0.36, rush), aL: d2r(lerp(-38, -22, rush)), yL: lerp(-0.26, -0.29, rush), eL: -d2r(12), grip: 0 }, run);
      if (run < 1) { p.aR += d2r(5) * sw * (1 - run); p.yR += 0.008 * sw * (1 - run); this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.05, _vmA.y + 0.03, _vmA.z + _vmB.z * 0.05, 1 - run); }
      // The blade follows the forearm at speed; its reverse grip and forward grip share a believable wrist.
      const J = P.J; if (J && run > 0) { _vmA.subVectors(J.haR, J.elR).normalize(); const by = Math.atan2(_vmA.dot(J.cRt), _vmA.dot(J.cF)), bp = Math.asin(clamp(_vmA.y, -1, 1)); p.bY += wrapAngle(by - p.bY) * run; p.bP = lerp(p.bP, bp, run); }
    }
  },

  firstPass(P, p, m, v) {
    const run = sstep(3.5, 7, v), fast = sstep(7.2, 16, v), rush = P.rush ? sstep(MV.SPRINT, MV.SPRINT + 5, v) : 0;
    p.lean += fast * d2r(14) + rush * d2r(6);
    const back = Math.max(fast, rush), two = m.twoH && P.vGrip === VG.FWD;
    m.hiltFwd = P.vGrip === VG.SHEATH ? run : 0;
    if (P.vGrip === VG.SHEATH) {
      this.hip(P, p, _vmA, _vmB);
      this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, 1); this.elbowTo(P, p, 'L', VE_PIN, 1);
      const hx = _vmA.x - _vmB.x * 0.1, hy = _vmA.y - _vmB.y * 0.1, hz = _vmA.z - _vmB.z * 0.1; // (the hilt on its axis, near the guard: 19636e9)
      this.mixPose(p, V_SPRINT.loose, 1 - run);
      if (run > 0) { this.handTo(P, p, 'R', hx, hy, hz, run); this.elbowTo(P, p, 'R', V_SPRINT.elbow, run); }
      p.grip = 0;
    } else {
      this.mixPose(p, two ? VA.two : P.vGrip === VG.FWD ? VA.fwd : VA.rev, 1); if (two) p.grip = 1 - run;
      if (!two) { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.05, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.05, 1 - run); this.elbowTo(P, p, 'L', VE_PIN, 1 - run); }
      if (run > 0) this.mixPose(p, V_SPRINT.free, run * (1 - back)); // (the free arm where its pump was centred)
      if (P.vGrip === VG.REV) { p.bP = lerp(p.bP, d2r(lerp(68, 22, back)), back); p.bY += wrapAngle(d2r(168) - p.bY) * back; }
    }
    if (back > 0) this.skim(P, p, m, v, back);
    // the neck (FB-1018, 2026-10-19: "breaking her neck"; dev/scenarios/vee-gate.js): its head tipped back 45 to 50° here; the line's rule
    // instead, the head on the spine and raised at most 23° to look down the road
    p.hdP = Math.max(p.hdP, -Math.min(d2r(23), p.lean * 0.55)); P.faceSpine = 1;
    // the blade from the hand (19636e9, FB-1004): the hilt in the fist, the blade on the forearm's line
    const J = P.J; if (J && J.elR && P.vGrip === VG.REV) {
      _vmA.subVectors(J.haR, J.elR).normalize(); const bY = Math.atan2(_vmA.dot(J.cRt), _vmA.dot(J.cF)), bP = Math.asin(clamp(_vmA.y, -1, 1));
      p.bY += wrapAngle(bY - p.bY) * back; p.bP = lerp(p.bP, bP, back);
    }
  },
  // the skim (5f61609's "the sprint": skim): low and fast, short quick steps, the reversed blade trailing as a rudder, its tip scraping sparks
  // off the roof. Legs from the gait's own feet, rescaled
  skim(P, p, m, v, w) {
    const ph = P.runPhase || 0, g = Object.assign(m.skimG || (m.skimG = {}), gaitAt(v)); g.A *= 0.85; g.lift *= 0.45;
    const R = footAt(ph, g), L = footAt(ph + Math.PI, g);
    const sheath = P.vGrip === VG.SHEATH, q = sheath ? (m.skimS || (m.skimS = {})) : (m.skimD || (m.skimD = {}));
    q.fRz = R[0]; q.fRy = R[1]; q.fLz = L[0]; q.fLy = L[1]; q.tR = clamp(-R[0] * 1.4, -0.25, 0.75); q.tL = clamp(-L[0] * 1.4, -0.25, 0.75);
    q.hy = -0.24; q.lean = d2r(26); q.hdP = -d2r(18); q.grip = 0;
    if (!sheath) Object.assign(q, V_SPRINT.drawn);
    this.mixPose(p, q, w);
    if (P.vGrip !== VG.SHEATH && P.J && w > 0.6 && Settings.get('motionFx') > 0) { const tp = P.J.tip, gy = World.groundAt(tp.x, tp.z, tp.y + 0.3); if (tp.y - gy < 0.15 && crand(0, 1) < 0.6) FX.spark(tp.x, gy + 0.02, tp.z, -P.vx * crand(0.2, 0.5), crand(1, 3), -P.vz * crand(0.2, 0.5), { color: COL.gold, life: crand(0.12, 0.3) }); }
  },

  // Traversal belongs to the same diagonal family; the grapple's anchor hand remains the solver's.
  traverse(P, p, m, v, t) {
    if (P.state === 'wallrun') {
      const roll = p.roll, hx = p.hx; this.locoRun(P, p, m, v, t); p.roll = roll; p.hx = hx;
      p.lean = Math.min(p.lean + d2r(5), d2r(58)); p.hdP = -d2r(17); P.faceSpine = 1;
    } else if (P.state === 'grapple') {
      const k = sstep(3, 18, v), sw = Math.sin(t * 2);
      p.hy = 0; p.lean = -d2r(8 + 9 * k); p.cLean = -0.035; p.roll = d2r(5) * sw; p.hdP = -d2r(10);
      p.fRx = 0.1; p.fLx = -0.1; p.fRz = 0.2 + 0.12 * k; p.fLz = -0.28; p.fRy = 0.28 + 0.1 * k; p.fLy = 0.12; p.tR = 0.2; p.tL = 0.75;
      p.rR = 0.4; p.aR = d2r(128); p.yR = -0.28; p.eR = d2r(12); p.grip = 0; p.bY = d2r(164); p.bP = -d2r(24);
    } else {
      const sw = Math.sin(P.climbPhase || 0); p.hx = sw * 0.035; p.yaw = sw * 0.08; p.cYaw = -p.yaw * 0.6; p.roll = -sw * 0.04;
      p.fRx = 0.18; p.fLx = -0.18; p.kR = d2r(16); p.kL = -d2r(16); p.hdP = -d2r(10); p.eR = d2r(20); p.eL = -d2r(20);
    }
  },

  // ── System E: jumps and landings (2026-12-07, the hub's brief after the walk and cuts). Her own take-off, air and landing over the shared
  // air proc (mvAir) and in place of the shared landing clips (A.land/landFirm/landHeavy, A.stumbleLand: movement.js onLand asks
  // ownLand first): a pre-load on the press, a drive off the floor (the boots held on it till the legs are straight, then pointed), long
  // and poised rising, a gather at the top, reaching for the floor coming down; the charged jump's release straight out of the coil's
  // depth (the 46 cm one-frame pop: the coil's weight was dropped on the take-off frame). Landing: an absorb scaled by the fall's speed,
  // a hand to the floor on a hard one, a shallow give over the stride when she lands running. Physics, timing and the air time untouched.
  // legs per kind: [x, z (forward), y (the boot's height off the root), toe] for the lead and the trailing boot at the rise, the top, the
  // fall and the reach; body [lean°, head pitch°, hy]; drive: the push's length (s); pre: the press's sink (m)
  JUMP: {
    // (round 2, B, Neon: hers, not a jogger's: the lead leg flexed ~40° (never the 90° knee-lift), the trailing one long behind, its knee
    // ~12°, the toe pointed; a gather at the top (the lead knee ~10° higher, the trailing heel swept in behind); falling, the lead boot
    // reaching down, the trailing one cocked; the sprint's descent pitched 15° (no vertical plank at 10.5 m/s))
    stand: { rise: [[0.085, 0.08, 0.1, 0.7], [-0.075, -0.18, 0.1, 1.0], [6, -3, 0.01]], top: [[0.13, 0.16, 0.2, 0.5], [-0.11, -0.26, 0.2, 0.95], [10, 4, 0.02]], // (round 3: the legs apart at the top, a gap between the trouser columns from behind)
      fall: [[0.1, 0.12, 0.08, 0.3], [-0.09, -0.2, 0.22, 0.7], [10, 14, 0]], reach: [[0.1, 0.12, 0.03, 0.12], [-0.1, -0.1, 0.08, 0.4], [12, 12, -0.01]], drive: 0.08 },
    run: { rise: [[0.08, 0.2, 0.18, 0.5], [-0.07, -0.48, 0.2, 1.0], [14, -6, 0.01]], top: [[0.13, 0.22, 0.24, 0.45], [-0.1, -0.42, 0.26, 0.95], [12, 2, 0.02]],
      fall: [[0.09, 0.16, 0.08, 0.3], [-0.08, -0.22, 0.24, 0.7], [13, 12, 0]], reach: [[0.09, 0.18, 0.04, 0.1], [-0.08, -0.14, 0.1, 0.5], [13, 10, -0.01]], drive: 0.07 },
    sprint: { rise: [[0.08, 0.24, 0.2, 0.5], [-0.07, -0.56, 0.24, 1.0], [20, -8, 0.01]], top: [[0.09, 0.26, 0.26, 0.45], [-0.04, -0.48, 0.28, 0.95], [16, 0, 0.02]],
      fall: [[0.09, 0.2, 0.08, 0.3], [-0.08, -0.26, 0.24, 0.7], [16, 10, 0]], reach: [[0.09, 0.22, 0.04, 0.1], [-0.08, -0.16, 0.1, 0.5], [15, 8, -0.01]], drive: 0.07 },
    charged: { rise: [[0.1, 0.17, 0.2, 0.45], [-0.09, -0.3, 0.04, 1.0], [8, -10, 0.02]], // (round 3: a launch stride, the lead knee cocked, the trailing stiletto long and pointed; legs glued read as a tube from behind)
      top: [[0.09, 0.16, 0.2, 0.5], [-0.05, -0.26, 0.2, 0.95], [10, 4, 0.02]],
      fall: [[0.1, 0.12, 0.08, 0.3], [-0.09, -0.2, 0.22, 0.7], [10, 14, 0]], reach: [[0.1, 0.12, 0.03, 0.12], [-0.1, -0.1, 0.08, 0.4], [12, 12, -0.01]], drive: 0.15 },
    pre: 0.055, preLean: 7, inT: 0.06, fallIn: 0.15,
    // the landing: the hips' sink (soft, hard; running), lean°, the sink's time and the recovery's (soft, hard); I: 0 at 3 m/s, 1 at the
    // knees' limit (MV.FALL_SAFE); the hard one holds its sink through the stumble and puts the free hand on the floor
    land: { drop: [0.09, 0.3], dropRun: [0.03, 0.11], lean: [12, 30], down: [0.06, 0.1], up: [0.2, 0.45], hand: 0.6 },
    // (round 2, Neon: the sink and the torso's pitch by the landing's speed, m/s → [the hips' sink under the stand, lean added (°)]: a
    // light drop 18 cm, a standing or double jump's 33 cm / 27°, a 3 m fall or the charged jump's 48 cm / 41°; hard (the knees' stumble)
    // 72 cm / 60°, the feet wide, a palm on the floor. Down in ~3.5 frames from the contact frame, never a frame up)
    sink: [[9.4, 0.17, 13], [11.3, 0.33, 22], [14.1, 0.34, 22], [15.2, 0.47, 36], [21, 0.52, 40]], hard: [0.55, 55], downT: 0.058,
    // a fall (no take-off: off an edge, out of an air action): the predatory drop, the torso pitched 18°, the lead boot reaching for
    // the floor, the trailing one cocked behind
    drop: { rise: [[0.1, 0.1, 0.06, 0.3], [-0.1, -0.2, 0.24, 0.7], [18, 10, 0]], top: [[0.1, 0.1, 0.06, 0.3], [-0.1, -0.2, 0.24, 0.7], [18, 10, 0]],
      fall: [[0.1, 0.12, 0.04, 0.25], [-0.1, -0.22, 0.24, 0.7], [18, 12, 0]], reach: [[0.1, 0.12, 0.02, 0.12], [-0.1, -0.14, 0.1, 0.45], [16, 14, -0.01]], drive: 0 },
  },
  // the landing's sink (m) and lean (°) at speed v (JUMP.sink, linear between)
  landSink(v) { const S = this.JUMP.sink; if (v <= S[0][0]) return [S[0][1], S[0][2]]; for (let i = 1; i < S.length; i++) if (v <= S[i][0]) { const a = S[i - 1], b = S[i], u = (v - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; } const z = S[S.length - 1]; return [z[1], z[2]]; },
  // the take-off's kind, from her speed and the charge it left with
  jumpKind(P, m, v) { return (m.jcL || 0) > 0.05 ? 'charged' : v > 9 ? 'sprint' : v > 3.5 ? 'run' : 'stand'; },
  jumpLayer(P, p, m, v, dt, free, own) {
    const J = this.JUMP, gy = World.groundAt(P.x, P.z, P.y + 0.1);
    // the press: a sink on the frames between it and the take-off (a held one hands over to the coil at the charge's start)
    const pressing = free && P.onGround && Input.held && Input.held('jump') && !(P.jumpCharging && P.jumpCharging());
    m.jpre = damp(m.jpre || 0, pressing ? 1 : 0, pressing ? 40 : 20, dt); m.jFree = free; m.jOwn = own; // (the sink itself: finishLand, after the stand's own finish)
    if (P.jumpCharging && P.jumpCharging()) m.jcL = Math.max(P.jumpCharge || 0, (P.jumpTier || 0) > 0 ? 1 : 0); else if (P.onGround && !m.jp) m.jcL = 0;
    // the take-off and the walk off an edge
    if (P.onGround) { if (m.jp && m.jp.t > 0.05) m.jp = null; m.jG = true; }
    else if (m.jG && free) { m.jG = false; const up = P.vy > 2, kind = up ? this.jumpKind(P, m, v) : 'fall';
      m.jp = { t: 0, kind, hy0: m.jhy ?? 0, lead: Math.cos(P.runPhase || 0) >= 0 ? 1 : -1 }; if (kind !== 'charged' && kind !== 'fall') this.takeoffFx(P, clamp01(0.25 + Math.hypot(P.vx, P.vz) / 14)); if (kind === 'charged') { this.chargeFx(P, m.jcL || 1); if (m.coilSnap && P.time - (m.coilSnapT ?? -9) < 0.1) { m.jp.snap = { ...m.coilSnap }; for (const k of ['rR', 'aR', 'yR', 'eR', 'rL', 'aL', 'yL', 'eL']) delete m.jp.snap[k]; } } m.jcL = 0; } // (round 3: the arms ripped out of the coil, not eased through her hips)
    else if (!free) m.jG = false;
    else if (!P.onGround && !m.jp) m.jp = { t: 0, kind: 'fall', hy0: 0, lead: 1, w: 0 }; // (back in the air out of an air dash or an air cut: her fall, eased in)
    const jp = m.jp;
    if (jp) jp.w = damp(jp.w ?? 1, free ? 1 : 0, 26, dt); // (an action over the jump (an air dash, an air cut) takes the body over ~5 frames, never at once)
    if (jp && !P.onGround && jp.w > 0.01) {
      jp.t += dt; const K = J[jp.kind === 'fall' ? 'drop' : jp.kind], vy = P.vy, h = Math.max(0, P.y - gy);
      const rise = jp.kind === 'fall' ? 0 : sstep(1.5, 7, vy), fall = jp.kind === 'fall' ? 1 : sstep(-1, -7, vy), top = Math.max(0, 1 - rise - fall);
      const reach = fall * (1 - sstep(0.1, 0.24, h / Math.max(1, -vy)));
      const lr = jp.lead > 0 || jp.kind === 'stand' || jp.kind === 'charged' || jp.kind === 'fall', q = {};
      const mix = (i, c) => { const n = rise + top + fall || 1, a = (rise * K.rise[i][c] + top * K.top[i][c] + fall * K.fall[i][c]) / n; return lerp(a, K.reach[i][c], reach); };
      for (const [side, i] of [['R', lr ? 0 : 1], ['L', lr ? 1 : 0]]) { const sx = side === 'R' ? 1 : -1;
        q['f' + side + 'x'] = Math.abs(mix(i, 0)) * sx; q['f' + side + 'z'] = mix(i, 1); q['f' + side + 'y'] = mix(i, 2); q['t' + side] = mix(i, 3); }
      q.lean = d2r(mix(2, 0)); q.hdP = d2r(mix(2, 1)); q.hy = mix(2, 2);
      const w = jp.kind === 'fall' ? sstep(0, J.fallIn, jp.t) : sstep(0, J.inT, jp.t) * (jp.kind === 'charged' ? 1 : 1);
      // the drive: out of the press's (or the coil's) depth, the hips eased up over the push while the boots stay on the floor till the
      // legs are straight, then leave it pointed
      // (round 2: the charged release a 3-frame ballistic spear out of the coil (Neon), fast off the floor; the others' drive as it was)
      const D = jp.kind === 'fall' ? 0 : jp.snap ? 0.1 : Math.max(K.drive, Math.abs(jp.hy0) * 0.3), E = D > 0 ? (jp.snap ? (u) => 1 - (1 - u) ** 3 : Ease.inOutSine)(clamp01(jp.t / D)) : 1; // (the spear: 7/8 of it in 3 frames, then settled into the legs' length over 3, never stopped dead)
      if (E < 1) { q.hy = lerp(jp.hy0, q.hy, E); const floor = gy - P.y + 0.02;
        for (const side of ['R', 'L']) { const fy = Math.max(floor, Math.min(q['f' + side + 'y'], lerp(q.hy, q['f' + side + 'y'], E))); q['f' + side + 'y'] = fy; q['t' + side] = lerp(0.95, q['t' + side], E) * sstep(0.03, 0.18, fy - floor); } // (the toe pointed only once the boot is off the floor: held to it, it stays flat)
        q.lean = lerp(d2r(jp.kind === 'charged' ? 30 : 10), q.lean, E); }
      this.mixPose(p, q, (E < 1 ? 1 : w) * jp.w);
      if (jp.snap && E < 1) this.mixPose(p, jp.snap, (1 - E) * jp.w); // (the whole coil stretched out of over the push, never dropped on a frame)
    } else if (jp && jp.w <= 0.01) m.jp = null;
  },
  // the double jump's flip, over the jump layer (its table would have the legs long)
  // (round 3, Neon: the double jump's flip had stove-pipe legs and the arms up like ears: a tight, whippy tuck through the turn, the knees
  // driven to her chest, the shins gathered, the hands at her shins, the head down; in over ~3 frames, opened again over the last third)
  // (round 4, Neon: the tuck's knee poles turned 40° out and the feet set under the hips spread the thighs 28-51° (a frog diamond from
  // behind), and the tuck held to 62-95% of the flip's clock while the turn (player.js, outCubic) was over by ~45%: 8 frames sat upright,
  // knees at 110°, the fists out like handlebars. Now the tuck only while she turns fast: the knees in and to her chest, the thighs
  // together and staggered (the lead knee higher), the left hand at the saya, the sword hand at her lead shin; out of it by ~280° of the
  // turn straight into her air shape (the left on the saya, the right and the blade swept back-low, the lead knee cocked, the trailing leg
  // long and pointed), handed to the jump layer's own fall over the turn's slow end)
  flipTuck(P, p) {
    const m = this.st(P); if (P.onGround || !(P.flipT > 0)) { m.ftCut = false; return; } if (P.state !== 'free') m.ftCut = true; if (m.ftCut) return; // (a flip cut (a dash, an attack) never takes the tuck back: it snapped in when the dash let go)
    const u = clamp01(P.flipT / 0.4), open = sstep(0.19, 0.34, u), k = sstep(0, 0.1, u) * (1 - sstep(0.62, 0.97, u)); if (k <= 0) return;
    const dr = P.vGrip !== VG.SHEATH, jp = m.jp, R = !jp || jp.lead > 0 || jp.kind === 'stand' || jp.kind === 'charged' || jp.kind === 'fall'; // (her lead leg: the jump layer's)
    const L = (a, b) => (R ? a : b), q = {};
    // the tuck: the feet up under her seat and in to her midline, the knee poles straight ahead (no turn: the rig's own pole is 0.25 out)
    const tk = { hy: 0.06, lean: d2r(30), hdP: d2r(28), fRx: 0.02, fLx: -0.02, fRz: L(0.26, 0.15), fLz: L(0.15, 0.26), fRy: L(0.6, 0.52), fLy: L(0.52, 0.6), tR: 0.85, tL: 0.85, kR: L(0, d2r(-30)), kL: L(d2r(30), 0), // (the trailing knee turned in more: its foot lower, the rig's pole had it 15° out)
     
      rR: 0.24, aR: d2r(26), yR: -0.42, eR: d2r(24), ...(dr ? { bY: d2r(165), bP: d2r(-40), bR: d2r(90) } : {}) };
    // the opening: her air shape, the lead knee cocked, the trailing leg long and pointed, the hips a little yawed with it
    const op = { hy: 0.02, lean: d2r(16), hdP: d2r(6), fRx: L(0.07, 0.06), fLx: L(-0.06, -0.07), fRz: L(0.22, -0.38), fLz: L(-0.38, 0.22), fRy: L(0.16, 0.12), fLy: L(0.12, 0.16), tR: L(0.35, 0.95), tL: L(0.95, 0.35), kR: 0, kL: 0 };
    for (const c in op) q[c] = lerp(tk[c], op[c], open);
    for (const c in tk) if (!(c in op)) q[c] = tk[c];
    this.mixPose(p, q, k);
    this.dropArms(P, p, k); // (the left hand at the saya through it all, the right swept back-low once open)
    if (open < 1) this.mixPose(p, { rR: tk.rR, aR: tk.aR, yR: tk.yR, eR: tk.eR, ...(dr ? { bY: tk.bY, bP: tk.bP, bR: tk.bR } : {}) }, k * (1 - open));
  },
  // after the stand's own finish (vee.js pose: finishIdle sets the stand's height whole): the press's sink and the landing's absorb
  finishLand(P, p, dt) {
    P.hemSlack = 0; if (!this.on(P)) return; const m = this.st(P), J = this.JUMP, free = m.jFree, own = m.jOwn;
    if (m.jpre > 0.002 && P.onGround) this.mixPose(p, { hy: p.hy - J.pre, lean: p.lean + d2r(J.preLean), hdP: p.hdP - d2r(J.preLean) * 0.6 }, m.jpre);
    const L = m.ld;
    if (L) { L.t += dt; const C = J.land, I = L.I, stumble = P.state === 'stumble';
      // (the stand's own height comes back when the stumble hands her to it (finishIdle): its step carried and eased out, never a pop)
      if (L.b0 != null && Math.abs(p.hy - L.b0) > 0.03) L.off = (L.off || 0) + L.b0 - p.hy; L.b0 = p.hy;
      if (L.off) { L.offV = L.offV || 0; const w = 14, j = L.offV + w * L.off; L.off = (L.off + j * dt) * Math.exp(-w * dt); L.offV = (L.offV - w * j * dt) * Math.exp(-w * dt); p.hy += L.off; if (Math.abs(L.off) < 1e-3) L.off = 0; }
      const live = (free || stumble) && P.onGround && !own; L.w = live ? 1 : damp(L.w ?? 1, 0, 30, dt);
      L.rk = L.rk == null ? (a_isStride(P) ? 1 : 0) : damp(L.rk, a_isStride(P) ? 1 : 0, 9, dt); const run = L.rk > 0.5, rk = L.rk, down = J.downT * (L.hard ? 1.2 : 1), hold = L.hard ? 0.22 : 0.03 + 0.04 * I, up = L.hard ? Math.max(0.3, (P.stumbleDur || 0.5) - down - hold + 0.3) : lerp(C.up[0], C.up[1], I); // (hard: the bottom held ~13 frames (Neon), then a slow rise through the rest of the stumble)
      const k = L.t < down ? Ease.outQuad(Math.max(L.t, 1 / 60) / down) : L.t < down + hold ? 1 : 1 - Ease.inOutSine(clamp01((L.t - down - hold) / up)); // (L.t has this frame's dt: the contact frame is already half way down; round 3: a landing half a frame into its contact frame (the double jump, the short charge) sank as one a whole frame in, or the stand's height popped the hips up 4 cm)
      if (k <= 0 && L.t > down || L.w < 0.01) m.ld = null;
      else { const kk = k * L.w, S = L.hard ? J.hard : this.landSink(L.v), D = lerp(S[0], lerp(C.dropRun[0], C.dropRun[1], I), rk), ln = d2r(S[1]) * (1 - 0.6 * rk); // (rk: into her stride, eased: the stumble's end hands her to the walk or the run)
        const h = L.hard ? 1 : 0, drawn = P.vGrip !== VG.SHEATH;
        P.hemSlack = h * kk; // (dress.js: the hem let drape while she's down)
        this.mixPose(p, { hy: p.hy - D, lean: p.lean + ln, cLean: (p.cLean || 0) + d2r(drawn ? 18 : 12) * h, hdP: p.hdP - ln * (0.75 + 0.15 * h), kR: (p.kR || 0) + d2r(10 + 6 * h) * I, kL: (p.kL || 0) - d2r(10 + 6 * h) * I,
          fRx: lerp(p.fRx, 0.25, h), fLx: lerp(p.fLx, -0.25, h), fRz: lerp(p.fRz, drawn ? -0.12 : 0.16, h), fLz: lerp(p.fLz, drawn ? 0.16 : -0.14, h) }, kk); // (hard: the feet 54 cm apart, staggered under the planted hand)
        // the arms: never reaching forward (Neon): the right out and back 20°, low; the left on the saya (a hard landing's planted hand below)
        if (!run && !L.hard) { if (drawn) this.mixPose(p, P.vGrip === VG.REV ? { rR: 0.36, aR: d2r(140), yR: -0.42, eR: d2r(18), bY: d2r(182), bP: d2r(60), bR: d2r(90) } : { rR: 0.36, aR: d2r(140), yR: -0.42, eR: d2r(18), bY: d2r(155), bP: d2r(-20), bR: d2r(90) }, kk); else this.mixPose(p, { rR: 0.24, aR: d2r(150), yR: -0.5, eR: d2r(12), grip: 0 }, kk); }
        // (round 3, Neon: landing into her run, drawn, the stride's own arm swing took the sword arm on its first beat and the katana kicked out
        // ~75-85° to her right, level, for six frames: the air's carry, swept back-down-right, held through the landing and eased into the run)
        if (run && drawn && P.vGrip === VG.FWD) { const wb = L.w * (1 - sstep(0.12, 0.32, L.t)); if (wb > 0.001) this.mixPose(p, { rR: 0.37, aR: d2r(148), yR: -0.57, eR: d2r(18), bY: d2r(158), bP: d2r(-32), bR: d2r(90) }, wb); }
        if (L.hard && P.J) { const F0 = Math.sin(P.yaw), F2 = Math.cos(P.yaw), R0 = -Math.cos(P.yaw), R2 = Math.sin(P.yaw), g = World.groundAt(P.x, P.z, P.y + 0.3), hw = kk * sstep(0, down, L.t);
          // (Neon: the palm on the concrete, 30-35 cm out to the front-side; sheathed the right (the left holds the saya), drawn the free left,
          // the katana swept back-right off the floor)
          if (drawn) { this.handTo(P, p, 'L', P.x + F0 * 0.36 - R0 * 0.13, g + 0.01, P.z + F2 * 0.36 - R2 * 0.13, hw); this.mixPose(p, { rR: 0.42, aR: d2r(150), yR: -0.22, eR: d2r(20), bY: d2r(P.vGrip === VG.REV ? 182 : 150), bP: d2r(P.vGrip === VG.REV ? 60 : -2), bR: d2r(90) }, kk); }
          else { this.handTo(P, p, 'R', P.x + F0 * 0.3 + R0 * 0.26, g + 0.03, P.z + F2 * 0.3 + R2 * 0.26, hw); p.grip = 0; } }
        if (!run && P.J && (!L.hard || !drawn)) { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, kk); } }
    }
    if (P.onGround) m.jhy = p.hy;
    // (round 2: the coil's last pose, whole, for the release to stretch out of over 3 frames: the one-frame +17.9 cm torso snap)
    if (P.onGround && m.coilW > 0.05 && P.jumpCharging && P.jumpCharging()) { const S = m.coilSnap || (m.coilSnap = {}); for (const k of COIL_KEYS) if (typeof p[k] === 'number') S[k] = p[k]; m.coilSnapT = P.time; }
  },
  // the landing's answer on the contact frame, scaled by the fall (the brakes' family): a fan of dark grit and dust off the boots, a scuff
  // ring, the floor cracked under a hard one; the camera's thump; the heel's crack and the stomp under it (Sound.pivotPlant, under the
  // pivot's own level by snd dB: soft, hard). The shared landing's dust, chips and Sound.land stay under it (movement.js onLand)
  LANDFX: { grit: [4, 18], gritR: [0.3, 0.75], crack: 0.45, thump: { v: [[9.4, 0.025], [11.3, 0.05], [14.1, 0.055], [15.2, 0.1], [21, 0.12]], hard: 0.21 }, trauma: 0.08, snd: [[0.36, 11.75], [0.47, 10.4], [0.68, 9.8], [0.72, 9.6], [1, 12.5]], sub: [[0.36, 0.4], [0.47, 0.6], [0.68, 0.9], [1, 1]], launch: 3, rel: 0 }, // (round 2: snd/sub by the fall's I, [I, dB under / stomp]: the standing landing +1.5 dB, a 3 m fall and the charged one ~+4 with more 50-90 Hz, the light and hard ones as they were)
  landFx(P, L) {
    const tab = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
    if (P !== Player) return; const C = this.LANDFX, I = L.I, x = P.x, y = World.groundAt(P.x, P.z, P.y + 0.3), z = P.z, M = FX.matter?.(x, y, z), col = M ? [M.dark, M.chips[2], '#5c5a62'] : ['#25222a', '#3a3640', '#5c5a62'];
    const own = !L.rel && !!P.J, n = own ? 0 : Math.round(lerp(C.grit[0], C.grit[1], I)); // (own: drawn on the landing's sheet, SHEETS.land)
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), vy = crand(1.1, 2.0), r = crand(C.gritR[0], C.gritR[1]) * lerp(0.6, 1, I), h = r * 22 / (2 * vy);
      FX.shard(x + Math.sin(a) * 0.08, y + 0.03, z + Math.cos(a) * 0.08, Math.sin(a) * h, vy, Math.cos(a) * h, { size: crand(0.018, 0.045) * lerp(1, 1.5, I), color: cpick(col), life: crand(0.45, 0.85), grav: 22 }); }
    if (!L.rel && !own) { // (2026-12-07, Weight as light: a hop a small toon puff; a real fall the light through the landing cracks, a hard-edged ring, her seams flicker once)
      if (I < C.crack) FX.toonDust(x, y, z, Math.round(3 + 5 * I), { spread: 0, speed: 0.7 + 2.5 * I, up: 0.2, size: [0.06, 0.1 + 0.06 * I], life: [0.18, 0.3] });
      else { FX.discharge(x, y, z, 5 + Math.round(7 * I), 0.55 + 1.0 * I, { life: 0.3 + 0.25 * I, width: 0.026 + 0.016 * I, k: 1.6 + 0.4 * I, rate: 0.012, segs: 3 + Math.round(I), r0: 0.22 });
        const m = Math.round(6 + 6 * I); for (let i = 0; i < m; i++) { const a = i / m * TAU + crand(-0.2, 0.2); FX.toonDust(x + Math.sin(a) * 0.15, y, z + Math.cos(a) * 0.15, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: 2.2 + 3 * I, up: 0.15, size: [0.07, 0.12 + 0.08 * I], life: [0.24, 0.4 + 0.1 * I] }); }
        FX.chips(x, y, z, { cold: true, dir: [0, 0.4, 0], n: Math.round(4 + 6 * I), speed: [3, 6 + 5 * I], spread: 1, size: [0.014, 0.04], hot: 0, streak: 0.3 }); this.seamFlash(P, 0.03); } }
    if (!own && I >= C.crack && P.groundCracks) P.groundCracks(x, y, z, 2 + Math.round(5 * I), 0.45 + 0.7 * I, { cold: true, color: '#d8ccbc', width: 0.018 + 0.014 * I, life: 0.6 + 0.6 * I });
    if (!L.quiet) { const T = C.thump; let A = L.hard ? T.hard : T.v[T.v.length - 1][1]; if (!L.hard) for (let i = 0; i < T.v.length; i++) if (L.v <= T.v[i][0]) { const a = T.v[i - 1] || T.v[0], b = T.v[i]; A = i ? lerp(a[1], b[1], (L.v - a[0]) / (b[0] - a[0])) : b[1]; break; }
      this.st(P).landCam = { A, hard: L.hard }; } if (L.hard) Cam.addTrauma(C.trauma); // (the thump: brakeCam's envelope, frame-exact)
    if (!L.quiet) Sound.pivotPlant(lerp(0.15, 0.9, I * I), Math.pow(10, -tab(C.snd, I) / 20), tab(C.sub, I));
  },
  // the charged jump's release (System E): the floor answers the push, the grit thrown wide and a ring, the camera punched down off it,
  // the launch's crack over the shared jumpLaunch (pivotLaunch, its level under the ultra sprint's launch)
  chargeFx(P, c) {
    if (P !== Player) return; const I = clamp01(0.6 + 0.4 * c);
    const m = this.st(P), gy = World.groundAt(P.x, P.z, P.y + 0.3); m.coilRel = I;
    // (2026-12-07, the cue sheet (SHEETS.cjump, release): the ink frame, the light through the web, the key light and the front on the real
    // clock with the sound, through the freeze; the thrown matter, the ring, the seams' drain on the game clock as it lets go)
    const L = m.coilLast || {}, tier = L.tier || 0, full = !!L.full, s = 0.3 + 0.7 * (tier > 0 || full ? 1 : clamp01((L.stage || 0) / 5)); // (s: the charge reached: a stage's hold a third of the full release)
    this.cue(P, 'cjump', 'release', { I, s, tier, full, L, x: P.x, z: P.z, gy, dk: L.dk || 0, boots: P.J ? [[P.J.ftR.x, P.J.ftR.z], [P.J.ftL.x, P.J.ftL.z]] : [[P.x, P.z]] });
    m.coilLast = null;
    Cam.addTrauma(0.06 * I);
    Sound.pivotLaunch(lerp(0.5, 0.9, I), Math.pow(10, -this.LANDFX.launch / 20)); Sound.coilRelease(I, Math.pow(10, -this.LANDFX.rel / 20));
  },
  // movement.js onLand: her own landing in place of the shared clip (true: no clip); hard, the knees' stumble (its state and time as they are)
  ownLand(P, v, hard = false) {
    if (!this.on(P)) return false; const m = this.st(P);
    m.ld = { t: 0, v, I: hard ? 1 : clamp01((v - 3) / (MV.FALL_SAFE - 3)), hard, w: 1 }; m.jp = null;
    this.landFx(P, m.ld);
    if (hard) { const pr = P.def.moves ? P.def.moves(P, procIdle) : procIdle; P.anim.setProc(pr || procIdle, 0.08); }
    return true;
  },
  // the air: rising long, a float at the top, falling open, the arms up for balance; past the knees' height the arms windmill (the fall that
  // warns, §11), desperate past the deadly height; armed for a landing slide, the tuck (§6); out of a charged jump, Superman's rise (§5)
  air(P, p, m, v, t, dt) {
    const vy = P.vy, rise = sstep(3, 8, vy), fall = sstep(-2.5, -9, vy), top = 1 - Math.max(rise, fall), stride = sstep(3, 7, v);
    const gY = World.groundAt(P.x, P.z, P.y + 0.1), drop = Math.max(0, (P.apexY ?? P.y) - gY);
    if (!m.airLead || rise > 0.6 && !m.airRising) m.airLead = Math.cos(P.runPhase || 0) >= 0 ? 1 : -1;
    m.airRising = rise > 0.6; const lead = m.airLead, right = lead > 0, jp = m.jp, jl = jp ? (jp.lead > 0 || jp.kind === 'stand' || jp.kind === 'charged' || jp.kind === 'fall' ? 1 : -1) : lead; // (jl: the jump layer's lead leg: the hips yawed ~15° with it, round 2)
    const q = {
      hy: 0.02, lean: d2r(10 + 6 * stride - 9 * fall), hdP: d2r(-4 * rise + 20 * fall), yaw: d2r(-15 * jl), cYaw: d2r(10 * jl), roll: d2r(4 * lead) * top,
      fRx: 0.095, fLx: -0.095,
      fRz: right ? 0.12 + top * 0.17 : -0.26 - top * 0.16, fRy: right ? 0.22 + top * 0.26 : 0.12 + top * 0.08,
      fLz: right ? -0.26 - top * 0.16 : 0.12 + top * 0.17, fLy: right ? 0.12 + top * 0.08 : 0.22 + top * 0.26,
      tR: right ? 0.25 + top * 0.12 : 0.75, tL: right ? 0.75 : 0.25 + top * 0.12,
      rR: 0.32 + top * 0.08, aR: d2r(112 - fall * 20), yR: -0.34 + top * 0.16 + fall * 0.1, eR: d2r(16),
      rL: 0.35 + top * 0.15, aL: -d2r(54 + top * 18), yL: -0.26 + top * 0.12 + fall * 0.14, eL: -d2r(8), grip: 0,
    };
    this.mixPose(p, q, 1);
    // (round 2, Neon: every phase her drop arms: the left hand on the saya, the right swept back-low, no bent jogging elbow; drawn, the
    // katana her run's carry, swept back-down-right ~30° (held out at 90° like a tightrope walker's pole it read as broken))
    this.dropArms(P, p, 1);
    // (round 3, Neon: the take-off reads bigger from behind: rising, the free arm swept on further back and out, the elbow long)
    if (rise > 0 && !m.sup && P.vGrip === VG.SHEATH) this.mixPose(p, { rR: 0.46, aR: d2r(150), yR: -0.5, eR: d2r(4) }, rise * 0.8);
    // Superman (§5): out of a charged jump, rising fast: dead straight, the arms down along her sides, the legs together, toes pointed
    const sup = m.sup ? sstep(1, 6, vy) : 0;
    // (round 2, Neon: "an elevator mannequin with both hands on her hips": the arms ripped back and down behind her, the body one spear)
    // (round 3, Neon: still a cylinder from behind, the hands tucked behind her back, the legs glued: both arms flung out and back in a wide V
    // (~35° off her sides), the legs split into a launch stride, the lead knee cocked ~25°, the trailing leg long and its stiletto pointed;
    // drawn, the katana flared out-right and down so it reads from the chase camera, never hidden behind her leg)
    if (sup > 0) this.mixPose(p, { lean: d2r(12), hdP: -d2r(12), yaw: -d2r(12), cYaw: d2r(12), rR: 0.5, aR: d2r(134), yR: -0.44, eR: d2r(4), rL: 0.5, aL: -d2r(134), yL: -0.44, eL: -d2r(4),
      fRz: 0.17, fLz: -0.3, fRx: 0.08, fLx: -0.07, fRy: 0.2, fLy: 0.04, tR: 0.45, tL: 0.95, bY: d2r(128), bP: d2r(-38), bR: d2r(90) }, sup);
    // the fall that warns: falling past the knees' height, the arms windmill; past the deadly height, faster, the legs kicking
    // (2026-10-10, the user: "we need some variants of freefall, she's litteraly swinging her arms, all the damn time": the windmill only
    // where it will really hurt; below it (round 2, Neon) no raised-arm \o/ variants: her drop arms, above)
    const warn = fall * sstep(VM.DEADLY - 9, VM.DEADLY - 5, drop) * (P.slideArmed ? 0 : 1), dead = sstep(VM.DEADLY - 3, VM.DEADLY + 3, drop);
    if (warn > 0) {
      m.wind += (9 + 9 * dead) * dt;
      const th = m.wind, r = 0.5, fz = r * Math.cos(th), fy = r * Math.sin(th) - 0.05, fz2 = r * Math.cos(th + Math.PI), fy2 = r * Math.sin(th + Math.PI) - 0.05; // (round her shoulder, the arm long: at 0.36 the hand came in to the shoulder and the elbow turned backwards, the arm audit)
      this.mixPose(p, { rR: Math.hypot(0.26, fz), aR: Math.atan2(0.26, fz), yR: fy, rL: Math.hypot(0.26, fz2), aL: Math.atan2(-0.26, fz2), yL: fy2, hdP: d2r(30), lean: d2r(-4) }, warn);
      if (dead > 0) { const k = Math.sin(t * 14); this.mixPose(p, { fRy: 0.2 + 0.18 * k, fLy: 0.2 - 0.18 * k, fRz: 0.1 * k, fLz: -0.1 * k }, warn * dead); }
    } else m.wind = 0;
    const reach = fall * (1 - sstep(0.1, 0.2, Math.max(0, P.y - gY) / Math.max(1, -vy)));
    if (reach > 0) this.mixPose(p, { fRz: right ? 0.23 : -0.2, fLz: right ? -0.2 : 0.23, fRy: 0.025, fLy: 0.035, tR: -0.08, tL: 0.18, hy: -0.03, lean: d2r(12), roll: 0 }, reach);
    // armed for the landing slide (§6): the knees up to her chest, a lean back, a hand reaching down for the roof
    if (P.slideArmed) this.mixPose(p, { fRy: 0.48, fLy: 0.44, fRz: 0.16, fLz: 0.04, lean: -d2r(8), hdP: d2r(18), rL: 0.24, aL: -d2r(40), yL: -0.78, tR: -0.2, tL: 0.2 }, Math.max(0.4, fall + top));
  },

  // her arms in the air (System E round 2): the left hand on the saya at the koiguchi, the right swept back-low off the torso (no jogging
  // elbow, never up); drawn, the sword arm low and back with the blade swept back-down-right 30°, her run's carry (V_SPRINT.drawn)
  dropArms(P, p, w) {
    if (P.vGrip === VG.REV) this.mixPose(p, { rR: 0.3, aR: d2r(150), yR: -0.48, eR: d2r(14), bY: d2r(182), bP: d2r(60), bR: d2r(90), grip: 0 }, w);
    else if (P.vGrip === VG.FWD) this.mixPose(p, { rR: 0.37, aR: d2r(148), yR: -0.57, eR: d2r(18), bY: d2r(158), bP: d2r(-32), bR: d2r(90), grip: 0 }, w);
    else this.mixPose(p, { rR: 0.37, aR: d2r(142), yR: -0.6, eR: d2r(10), grip: 0 }, w); // (the hand at the arm's length behind her thigh: at the waist it read as hands on hips)
    if (P.J) { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, w); this.elbowTo(P, p, 'L', VE_PIN, w); this.elbowTo(P, p, 'R', [0.25, -0.2, -1], w); } // (the elbows back, never bowed out)
  },

  // the slide (§6): the knee slide; the drop into it, the ride alive (speed, slope, steer, the ground's judder, rising as it slows), the blade's
  // tip dragging in sparks
  slide(P, p, m, v, t, dt) {
    const u = clamp01(P.stateT / 0.14), drop = Ease.outCubic(u), k = clamp01(v / 14), endk = 1 - sstep(MV.SLIDE_END + 0.5, MV.SLIDE_END + 3.5, v);
    m.bank = damp(m.bank || 0, clamp(-(m.yawRate || 0) * v * 0.012, -0.28, 0.28), 8, dt);
    m.yawRate = dt > 0 ? wrapAngle(P.yaw - (m.lastYaw ?? P.yaw)) / dt : 0; m.lastYaw = P.yaw;
    const g = World.slopeAt(P.x, P.z, P.y), downhill = Math.max(0, -(P.vx * g[0] + P.vz * g[1]) / Math.max(1, v));
    const q = {
      // the right leg out ahead along the roof, toes up; the left folded under her, on its shin; the hips low, leaning back
      hy: -0.6 + 0.12 * (1 - k) + endk * 0.1 + Math.sin(t * 37) * 0.004 * k - 0.06 * Math.sin(Math.PI * u) * (1 - u * 0.4),
      hz: -0.06, hx: -0.025, pR: d2r(6), lean: -d2r(8) - k * d2r(14) - downhill * d2r(10) + endk * d2r(12), roll: -d2r(6) + m.bank, yaw: -d2r(18), cYaw: d2r(12),
      hdP: d2r(16) + k * d2r(6), hdY: 0,
      fRx: 0.12, fRz: 0.72 + 0.04 * k, fRy: 0.035, tR: -0.3, kR: d2r(5),
      fLx: -0.2, fLz: -0.27, fLy: 0.04, tL: 0.85, kL: d2r(-18),
      // the free arm out and back for balance, the fingertips down toward the roof
      rL: 0.36, aL: -d2r(116), yL: -0.48, eL: d2r(16), grip: 0,
    };
    this.mixPose(p, q, drop);
    // the blade: forward or reversed, trailing low behind her, its tip on the roof; sheathed, her right hand pins the hilt at her hip
    if (P.vGrip === VG.SHEATH) { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'R', _vmA.x - _vmB.x * 0.12, _vmA.y + 0.03, _vmA.z - _vmB.z * 0.12, drop); }
    else {
      const len = (P.build.blade || 1) * (p.bK ?? 1), hy = P.J ? P.J.haR.y - World.groundAt(P.J.haR.x, P.J.haR.z, P.J.haR.y) : 0.4; // the tip on the roof, never through it
      this.mixPose(p, { rR: 0.38, aR: d2r(108), yR: -0.48, bY: d2r(152), bP: -Math.asin(clamp((hy - 0.025) / len, 0, 0.95)), bR: P.vGrip === VG.REV ? d2r(90) : 0, eR: d2r(20) }, drop);
    }
    // the tip on the roof: sparks off the steel, a hot scrape line behind it (its own sound: Sound.say('bladeDrag'), when it exists)
    // her real speed over the ground (not her velocity: blocked, it can read 4.5 m/s while she stands still: the drag then screeched for ever)
    const real = dt > 0 && m.slX !== undefined ? Math.hypot(P.x - m.slX, P.z - m.slZ) / dt : 0; m.slX = P.x; m.slZ = P.z;
    if (P.vGrip !== VG.SHEATH && P.J && v > 3 && real > 3 && Settings.get('motionFx') > 0) {
      const tp = P.J.tip, gy = World.groundAt(tp.x, tp.z, tp.y + 0.3);
      if (tp.y - gy < 0.12) {
        m.sparkT -= dt;
        m.dragSnd = (m.dragSnd || 0) - dt; if (m.dragSnd <= 0) { m.dragSnd = 0.1; Sound.say('bladeDrag', { v }); } // (its own sound, the sound session's: FB-508)
        if (m.sparkT <= 0) { m.sparkT = 0.03; FX.spark(tp.x, gy + 0.02, tp.z, -P.vx * crand(0.3, 0.6) + crand(-1, 1), crand(1, 3.5), -P.vz * crand(0.3, 0.6) + crand(-1, 1), { cold: true, color: COL.gold, life: crand(0.15, 0.35) }); }
        if (m.tipPt && v > 3) FX.slashLine(m.tipPt[0], gy + 0.025, m.tipPt[1], tp.x, gy + 0.025, tp.z, { cold: true, color: '#ffffff', width: 0.02, life: 0.35 });
        m.tipPt = m.tipPt || [0, 0]; m.tipPt[0] = tp.x; m.tipPt[1] = tp.z;
      } else m.tipPt = null;
    }
  },
  // out of the slide: fast, the folded leg pushes and she pops straight into the run; slow, she rises through a crouch and settles
  exitSlide(P, p, m) {
    const e = m.exit, u = clamp01(e.t / (e.fast ? 0.18 : 0.3)), w = 1 - Ease.inOutSine(u);
    if (e.fast) this.mixPose(p, { hy: -0.3, lean: d2r(30), fLz: -0.35, fLy: 0.04, tL: 0.8 }, w);
    else this.mixPose(p, { hy: -0.36, lean: d2r(18), hdP: d2r(10), fRz: 0.24, fLz: -0.2, rL: 0.38, aL: -d2r(70), yL: -0.42 }, w);
  },

  // the dash (§5): one push off the back foot, then a glide a few centimetres up, no steps: the sprinter's drive (the three photos: one line
  // from the back toe to the head, the back leg straight, the front thigh level, the arms opposite, the back arm thrown high behind her: with
  // the sword in it the blade sweeps up behind her, the user's own sketch). The backstep: leaning back as she glides away.
  // the dash's push (2026-12-07, option B): grit and dust kicked hard back off the push foot, a short pale scuff where she pushed along the
  // dash's way (any way: a side or a back dash too), fading in ~1.5 s
  // ── the cue sheets (2026-12-07, the hub's slice 1: scratch/vee_moves/fx/d1/cues.txt, with Neon's steer; d0/research.txt found every move
  // firing all of its effects on one frame, then nothing through the compression, the peak or the recovery: "spawn or despawn"). A move's
  // effects are a sheet: each cue on a beat of the move (an anchor: contact, end, stage, full, tier, release), f frames after it, on the
  // game clock (held by a hit-stop with her body) or the real one (playing through it with the sound), once or every frame for dur frames.
  // cue() fires an anchor; cueTick runs each clock (game: VeeMove.update, first; real: Player.realUpdate); cueLog what fired, for the timelines
  cueLog: [],
  cue(P, move, at, ctx = {}) {
    if (P !== Player || !P.J) return; const S = this.SHEETS[move]; if (!S) return; const Q = P.vCues || (P.vCues = []);
    this.cueLog.push([move, '@' + at]);
    for (const c of S) if (c.at === at && (!c.when || c.when(ctx))) { const q = { c, move, ctx, t: -(c.f || 0) / 60, k: 0, rf: this.rf || 0 }; Q.push(q); if (!c.f && !c.draw) this.cueRun(P, q); }
    for (let i = Q.length - 1; i >= 0; i--) if (Q[i].done) Q.splice(i, 1);
  },
  cueRun(P, q) { q.lr = this.rf;
    if (q.k === 0) { this.cueLog.push([q.move, q.c.name]); if (this.cueLog.length > 600) this.cueLog.splice(0, 300); }
    const n = q.c.dur || 1; try { q.c.fn(P, q.ctx, n > 1 ? q.k / (n - 1) : 1, q.k); } catch (e) { q.done = true; throw e; } q.k++; if (q.k >= n) q.done = true;
  },
  // draw: a cue's first frame run where the frame is drawn (Player.render, the figure just posed), not where it fired: the double jump fires
  // in movement.js before the step's solve, a frame of her tuck behind the body seen (its disc was 0.3-0.9 m under her soles, its first
  // afterimage the pose before the kick: fix 2026-12-08). ctx.place, if given, puts the cue where she is drawn, once
  cueDraw(P) { const Q = P.vCues; if (!Q) return; for (const q of Q.slice()) if (!q.done && q.c.draw && q.k === 0) { if (q.ctx.place) q.ctx.place(P, q.ctx); this.cueRun(P, q); } },
  cueTick(P, dt, clock) {
    if (clock === 'real') this.rf = (this.rf || 0) + 1; // (rf: the drawn frame, Player.realUpdate once each)
    const Q = P.vCues; if (!Q || !Q.length || !(dt > 0)) return;
    for (const q of Q.slice()) { if (q.done || (q.c.clock || 'game') !== clock || (q.c.draw && q.k === 0)) continue;
      if (q.ctx.fc && clock === 'game') { if (q.lr === this.rf || (q.k === 0 && (this.rf || 0) - q.rf < (q.c.f || 0))) continue; this.cueRun(P, q); continue; } // (fc: in drawn frames from the one it fired on, one step a drawn frame, whichever of its two 120 Hz steps: the landing and the double jump fire in movement.js before this tick)
      if (q.k > 0) this.cueRun(P, q); else { q.t += dt; if (q.t >= -1e-6) this.cueRun(P, q); } }
    for (let i = Q.length - 1; i >= 0; i--) if (Q[i].done) Q.splice(i, 1);
  },
  dashCtx(P) {
    const d = P.dashDir || [Math.sin(P.yaw), Math.cos(P.yaw)], f = P.J.ftL, gy = World.groundAt(f.x, f.z, P.y + 0.3);
    return { dx: d[0], dz: d[1], fx: f.x, fz: f.z, gy, sx: f.x, sz: f.z };
  },
  // the port between her shoulder blades (her suit's vent, the air dash's): a point a hand behind her spine, a third of the way down from her
  // neck; nothing drawn there at rest (Neon: a white core would be too few pixels)
  // the air dash's pressure disc across the dash axis at her chest, with the air bent inside it (WebGPU: SpeedFX.shock made hard; GL: a
  // plain ring, so the fallback is not empty)
  disc(P, c, r, life, rip) { const J = P.J, y = lerp(J.hip.y, J.neck.y, 0.4);
    if (FX.disc) FX.disc(P.x, y, P.z, c.dx, 0, c.dz, r, { life }); else FX.ring(P.x, y, P.z, 0.12 * r, r * 0.9, { color: '#ffffff', life, thick: 0.05 });
    if (rip) FX.ripple(P.x, y, P.z, { r0: 0.15, r1: 1.2, life: 0.13, a: 0.5 }); },
  backPort(P, out) { const J = P.J, F = J.cF || { x: Math.sin(P.yaw), z: Math.cos(P.yaw) }; out[0] = lerp(J.neck.x, J.hip.x, 0.32) - F.x * 0.12; out[1] = lerp(J.neck.y, J.hip.y, 0.32); out[2] = lerp(J.neck.z, J.hip.z, 0.32) - F.z * 0.12; return out; },
  // a needle of vapour from a port: a tapered line drawn new each frame from the port as it is (k of n frames): full in 2, then eaten
  // from the port end outward; three widths laid end to end, hard-edged, never a cloud of billboards (Neon: at an angle those bead into puffs)
  needle(P, at, dir, L, k, n) {
    const g = Math.min(1, (k + 1) / 2), e = k < 2 ? 0 : Ease.inCubic((k - 1) / (n - 1)), a0 = e * L, a1 = g * L; if (a1 - a0 < 0.02) return;
    for (let i = 0; i < 3; i++) { const u0 = lerp(a0, a1, i / 3), u1 = lerp(a0, a1, (i + 1) / 3), w = [0.02, 0.012, 0.006][i] * (1 - 0.4 * e);
      const l = FX.slashLine(at[0] + dir[0] * u0, at[1] + dir[1] * u0, at[2] + dir[2] * u0, at[0] + dir[0] * u1, at[1] + dir[1] * u1, at[2] + dir[2] * u1, { color: '#ffffff', width: w, life: 0.016, instant: true, cold: true }); l.glow = 1.5 - 0.3 * i; }
  },
  // the seams drained from her hips down to her boots over ~8 frames (the dash's and the air dash's end, the charged release): the fill falls
  // from the top, the light dimming as it goes
  seamDrain(P, I = 0.85, frames = 8) { const S = P.seam || (P.seam = { lvl: 0, fill: 0, pulse: 0, flash: 0, flashT: 0, rise: 0, dump: 0 }); S.fill = Math.max(S.fill, 1); S.lvl = Math.max(S.lvl, I); S.flash = 0; S.flashT = 0; S.flashUp = false; S.dump = frames / 60; S.dumpR = S.fill * 60 / frames; },
  // the dash's afterimages (the trail; the director on 9d6879f6: "Dash and air dash have lost a lot of their love, the blur, the afterimages"): as
  // movement.js stateDash drew them before bd9e6982, one each time the dash's clock crosses 0.022 s, in its colours. The smear is SpeedFX's own (bodyFx)
  dashGhosts(P, c, k) { if (k === 0) { P.vGhostOf = c; c.gb = -1; } if (P.vGhostOf !== c || P.state !== 'dash') return; const b = Math.floor(P.stateT / 0.022); if (b === c.gb) return; c.gb = b; // (a newer dash's cue owns them)
    FX.ghost(P, P.dodgeRewardT > 0 ? '#ffffff' : Combat.tier >= 2 ? tierColor(Combat.tier) : '#aae6ff', 0.2, 0.2); },
  seamOf(P) { return P.seam || (P.seam = { lvl: 0, fill: 0, pulse: 0, flash: 0, flashT: 0, rise: 0, dump: 0 }); },
  // the seams held by a cue for this frame (and a beat past it, so a missed frame never drops them): fill how far up her, lvl how bright
  seamSet(P, f, l) { const S = this.seamOf(P); S.cue = { f, l, until: P.time + 2.5 / 60 }; S.dump = 0; },
  // one leg's seams lit on their own for this frame (k 0 her right, 1 her left, -1 both): up to f (0 the hem, 1 the hip), I bright, a packet at
  // its front (front 0..1); over whatever the shared fill draws (dress.js seamsAt)
  seamLeg(P, k, f, I, front = 0) { const S = this.seamOf(P); S.ov = { k, f, I, front, until: P.time + 2.5 / 60 }; },
  ghostCol(P) { return P.dodgeRewardT > 0 ? '#ffffff' : Combat.tier >= 2 ? tierColor(Combat.tier) : '#aae6ff'; },
  // the double jump's kick-off point: under her soles, where the air took the push
  djCtx(P) { const J = P.J, y = Math.min(J.ftR.y, J.ftL.y) - 0.04, x = (J.ftR.x + J.ftL.x) / 2, z = (J.ftR.z + J.ftL.z) / 2; return { x, y, z, at: [x, y, z], fc: true, place: (P, c) => { if (c.placed) return; c.placed = true; const d = VeeMove.djCtx(P); c.x = d.x; c.y = d.y; c.z = d.z; c.at = d.at; } }; }, // (place: where her soles are drawn on the kick frame)
  // a landing's sheet, queued on the contact (movement.js onLand / stumble; true: it draws the landing, the shared dust and chips stand down).
  // k by the impact speed the game measures (9.4 a light drop, 11.4 a plain jump, 14.1 a double jump, 26.3 the 9 m fall); I the old landFx's
  landCue(P, v, hard) {
    if (P !== Player || !P.J) return false; const m = this.st(P); if (m.lcT === P.time && m.lctx) return true; m.lcT = P.time;
    const gy = World.groundAt(P.x, P.z, P.y + 0.3), hs = Math.hypot(P.vx, P.vz), k = clamp01((v - 8) / 18);
    const c = m.lctx = { v, k, I: hard ? 1 : clamp01((v - 3) / (MV.FALL_SAFE - 3)), hard, firm: v > 13, small: v < 6, ks: clamp01((v - MV.FALL_SAFE) / (MV.FALL_HURT - MV.FALL_SAFE)),
      x: P.x, z: P.z, gy, hs, ux: hs > 0.5 ? P.vx / hs : 0, uz: hs > 0.5 ? P.vz / hs : 0, boots: [[P.J.ftR.x, P.J.ftR.z], [P.J.ftL.x, P.J.ftL.z]], skid: null, fc: true };
    this.cue(P, 'land', 'contact', c); return true;
  },
  // through the absorb: the light climbs her from the boots toward her hips as her hips sink (by the sink this landing is due), arriving at the
  // lowest ('deep': the frame they stop sinking); then it fades from there over 10 frames, never snapped off
  landAbsorb(P, c, j) {
    if (c.small || c.end) return; const hy = P.J.hip.y - c.gy, F1 = c.k > 0.5 ? 1 : Math.min(1, 0.55 + 0.9 * c.k), L1 = 0.3 + 0.7 * c.k;
    if (j === 0) { c.h0 = hy; c.hp = hy; c.deep = -1; c.D = c.hard ? this.JUMP.hard[0] : this.landSink(c.v)[0]; }
    if (!P.onGround && j > 0) { c.end = true; if (P.seam) P.seam.cue = null; return; } // (off again before the absorb was through)
    if (c.deep < 0) { const d = c.hp - hy; c.hp = hy;
      if ((j >= 2 && d < 0.015) || j >= 40) { c.deep = j; this.cue(P, 'land', 'deep', c); } // (deep: the frame her hips stop sinking (under 1.5 cm a frame), the lowest held)
      else return this.seamSet(P, lerp(0.3, F1, clamp01((c.h0 - hy) / Math.max(0.05, c.D))), L1); }
    const i = j - c.deep; if (i > 10) { c.end = true; if (P.seam) P.seam.cue = null; return; }
    this.seamSet(P, F1, L1 * (1 - Ease.inOutSine(i / 10)));
  },
  // the landing's thrown matter, two frames behind the light: the hard grey toon dust in place of the shared soft dust (3 shapes on a small one
  // up to 12 on the 9 m fall, biggest first, low and out; with ground speed thrown on along her way), the chips the shared landing and the
  // stumble throw, the old landFx's grit (cool greys, shrinking out eased) and chips, a jump's streaks, a skid's dust and footprint
  landKick(P, c) {
    const k = c.k, I = c.I, x = c.x, y = c.gy, z = c.z, fw = c.hs > 2, af = Math.atan2(c.ux, c.uz);
    if (!c.small) {
      // (hub on 44dd9444: mass by size and life, not count: the lead shapes big and slow, low and out, the last settled by ~+30 on a jump, ~+40 on the 9 m fall)
      // (hub on 17bdd021: standing, the leads spread evenly round her (a third of a turn apart on a jump, all round on a big fall), the small ones
      // between them, each thrown out from under her; with ground speed thrown on along her way. A step darker than the light: the cracks stay the brightest)
      const n = Math.round(3 + 9 * k), m = Math.min(n, 3 + Math.round(3 * k)), Lf = 0.66 + 0.24 * k, rot = rand(0, TAU);
      for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0, s = lerp(0.3 + 0.14 * k, 0.08, Math.sqrt(u)), L = lerp(Lf, 0.34, Math.sqrt(u));
        const a = fw ? af + crand(-0.9, 0.9) : i < m ? rot + i / m * TAU + crand(-0.25, 0.25) : rot + ((i - m + 0.5) / (n - m)) * TAU + crand(-0.3, 0.3);
        FX.toonDust(x + Math.sin(a) * 0.2, y, z + Math.cos(a) * 0.2, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: (2.2 + 3 * k) * lerp(0.85, 1, u) * (fw ? 1 + c.hs * 0.04 : 1), up: 0.12, size: [s, s], life: [L * 0.92, L], color: '#5a5e64' }); }
      const C = this.LANDFX, g = Math.round(lerp(C.grit[0], C.grit[1], I));
      for (let i = 0; i < g; i++) { const a = rand(0, TAU), vy = crand(1.1, 2.0), r = crand(C.gritR[0], C.gritR[1]) * lerp(0.6, 1, I), h = r * 22 / (2 * vy);
        const q = FX.shard(x + Math.sin(a) * 0.08, y + 0.03, z + Math.cos(a) * 0.08, Math.sin(a) * h, vy, Math.cos(a) * h, { size: crand(0.018, 0.045) * lerp(1, 1.5, I), color: cpick(['#4a5058', '#5f666e', '#7a828c']), life: crand(0.45, 0.85), grav: 22 }); q.eo = 1; }
      if (I >= C.crack) FX.chips(x, y, z, { cold: true, dir: [0, 0.4, 0], n: Math.round(4 + 6 * I), speed: [3, 6 + 5 * I], spread: 1, size: [0.014, 0.04], hot: 0, streak: 0.3 });
      if (c.hard) FX.chips(x, y, z, { dir: [0, 1, 0], n: 4 + Math.round(c.ks * 6), speed: [2, 5], spread: 1.3, cold: true }); // (the stumble's)
      else if (c.firm) FX.chips(x, y, z, { dir: [0, 1, 0], n: 3 + Math.round(c.v * 0.25), speed: [2, 3 + c.v * 0.15], spread: 1.3, cold: true }); // (the shared hard landing's)
      if (I >= C.crack && k <= 0.5) P.groundCracks(x, y, z, 2 + Math.round(5 * I), 0.45 + 0.7 * I, { cold: true, color: '#b4bcc8', width: 0.018 + 0.014 * I, life: 0.6 + 0.6 * I }); // (a jump's streaks; a big one's are its web, at contact)
    }
    const S = c.skid; if (S) { const a0 = Math.atan2(S.ux, S.uz), m = 3 + Math.round(S.hs * 0.15);
      for (let i = 0; i < m; i++) { const a = a0 + crand(-0.5, 0.5); FX.toonDust(x + Math.sin(a) * 0.2, y, z + Math.cos(a) * 0.2, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: 2 + S.hs * 0.25, up: 0.12, size: [0.07, 0.12], life: [0.22, 0.35], color: '#8e9298' }); }
      P.groundCracks(x, y, z, 3, 0.35, { color: '#e8f2ff', width: 0.025, life: 0.7 }); } // (the skid's footprint, as movement.js footprint drew it)
  },
  landSkid(P, ux, uz, hs) { const c = this.st(P).lctx; if (c) c.skid = { ux, uz, hs }; }, // (a fast arrival's skid: its dust and footprint on the kick's beat)
  // the brace: the last 5 frames before the floor (from her height and fall speed under the fall's gravity) the light rises in her boots
  landBrace(P) {
    if (P.onGround || !(P.vy < -1) || !['free', 'dash', 'attack', 'launch'].includes(P.state)) return;
    const g = MV.GRAV * MV.FALL_MULT, h = P.y - World.groundAt(P.x, P.z, P.y + 0.1); if (!(h > 0.02)) return;
    const w = Math.sqrt(P.vy * P.vy + 2 * g * h), t = (w + P.vy) / g; if (t > 5 / 60 + 1e-4) return; // (w: the speed she will land at)
    const k = clamp01((w - 8) / 18), u = clamp01(1 - (t - 1 / 60) / (4 / 60)); this.seamSet(P, 0.3, (0.4 + 0.6 * k) * Ease.inOutSine(u));
  },
  // ── slice 4 (2026-12-08, the hub's scratch/vee_moves/fx/f2/cues.txt): the sprint stop, the 180 and the plain sprint's stride on their sheets
  // (SHEETS.brake, .stride, .jstop). The brake's boot on the floor this frame; a spray's way, fanned lo-hi degrees off D either side
  DUST: '#4a546a', // (the brake's, the 180's and the sprint tread's hard grey shapes in the landing dust's rendered band (e594cd2f): ~170 at the play camera, cooled against the floor lights' warmth)
  heelOf(P, b) { return P.J['boot' + b.lead]?.treadWorld || b.F[b.lead].at || b.F[b.lead].pos; },
  fanOf(D, sp, lo, hi) { const an = d2r(crand(lo, hi)) * (cchance(0.5) ? 1 : -1), c = Math.cos(an), s = Math.sin(an); return [(D[0] * c - D[1] * s) * sp, (D[1] * c + D[0] * s) * sp]; },
  // the brake's scar (scarDrag's pieces, the 180's hook) held lit from the skid, its newest (leading) end the brightest, until its turn to cool
  // comes in the residue: oldest first, a piece at a time toward her heel (rel0: the residue's first drawn frame, relN: frames it takes); then
  // white to cool grey and gone in ~18 frames. A brake cut short (a dash, a jump ...) lets it all cool at once
  scarHold(P, c) { const L = c.b.scarL; if (!L) return;
    if (c.rel0 == null && P.vm?.brake !== c.b) { c.rel0 = this.rf || 0; c.relN = 3; }
    const n = L.length, f = c.rel0 == null ? -1 : (this.rf || 0) - c.rel0;
    for (let i = 0; i < n; i++) { const q = L[i]; if (q.rel) { if (q.life < q.max * 0.42) q.color = '#c9ced6'; continue; } // (GL draws its colour: the cool grey WebGPU's glow takes)
      if (f >= 0 && f >= Math.round(i / Math.max(1, n - 1) * c.relN)) { q.rel = true; continue; }
      q.life = Math.max(q.life, q.max * 0.7); }
  },
  // ── slice 5 (2026-12-08, scratch/vee_moves/fx/g1/plan.md): the sprint stop's effects on the timeline blocks (js/fx.js FX.tl). The 180's
  // branches of SHEETS.brake are as they were. The stop's scar: each piece white for 3 frames at its leading end, then cool grey, held there till
  // the cooling front reaches it: from the oldest piece at skid +4, paced (once the bite says when the stop ends) to reach her heel ~8 frames
  // before it, each piece thinning and shortening to nothing from its oldest end as it goes (a brake cut short: all of it in 3 frames)
  SCAR5: { hold: 3, valC: [1, 1, 0.42, 'outExpo'], sizeC: [1, 1, 0.7, 'outExpo'] },
  scarCool(P, c, j) { c.sj = j; c.srf = this.rf || 0; const L = c.b.scarL; if (!L) return; const n = L.length;
    if (c.cf == null) { c.cf = 0; c.cr = 1 / 3; } // (cf: the front, in pieces from the oldest; cr: pieces a frame)
    if (P.vm?.brake !== c.b && c.cut == null) { c.cut = j; c.cr = Math.max(c.cr, (n - c.cf) / 3); } // (cut short: the rest in 3 frames)
    else if (c.cut == null && c.bj != null && !c.paced) { c.paced = true; const left = c.bj + (c.res || 25) - 8 - j; c.cr = Math.max(0.15, (n - 1 - c.cf) / Math.max(1, left)); } // (the bite: paced to her heel by end - 8)
    if (j >= 4) c.cf += c.cr;
    for (let i = 0; i < n; i++) { const q = L[i]; if (q.exit === 'shrink') continue;
      if (j >= 4 && i <= c.cf) { q.exit = 'shrink'; q.exitAt = FX.frame - q.f0; continue; } // (the front: it thins and shortens away over the life it has left)
      if (q.tl) q.life = Math.max(q.life, q.L0 * 0.45); else q.life = Math.max(q.life, q.max * 0.7); } // (held at the grey, never run out)
  },
  // speed-coupled emission (block e): a trail's throw this frame by the speed it has left, r (0..1 of its entry): the count through a fractional
  // accumulator (none under lo: a crawl throws nothing, where Math.round(x + 0.3) still did); its reach (the caller's, by r) and its life
  // falling toward a floor of 3-4 frames
  emit(acc, r, rate, lo = 0.12) { if (!(r >= lo)) { acc.n = 0; return 0; } acc.n = (acc.n || 0) + rate * Math.pow(r, 1.2); const n = Math.floor(acc.n); acc.n -= n; return n; },
  emitLife(r, top, floor = 3.5 / 60) { return lerp(floor, top, clamp01(r)); },
  // a hard grey dust lobe of the stop (its wake, its burst's, its bite's kick): grown by +4 (stepped on twos), held 2, breaking up from ~40% of
  // its life (frames: its whole life), drifting back and up as it goes
  lobe5(x, y, z, a, s, speed, frames, D, up = 0.12, rise = 1.1) { const k = crand(0.75, 1.25);
    FX.toonDust(x, y, z, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed, up, size: [s, s], life: [(frames - 6) / 60, (frames - 6) / 60], color: VeeMove.DUST,
      step: 2, rise: 4, hold: 2, sizeC: [0.35, 1, 1.12], exit: 'erode', exitAt: Math.round(frames * 0.4), drift: [-D[0] * 0.9 * k, rise * k, -D[1] * 0.9 * k] }); },
  // a stop at the jog (no brake of its own under ~7.2 m/s, ctxK: the stride and the stand take her): the scuff, a short scar, two dust shapes
  jogStop(e, D, v) { const J = e.J; let t = null; for (const k of ['R', 'L']) { const w = J['boot' + k]?.treadWorld; if (w && (!t || w.y < t.y)) t = w; } if (!t) return;
    this.cue(e, 'jstop', 'release', { x: t.x, y: World.groundAt(t.x, t.z, e.y + 0.3), z: t.z, D, k: clamp01((v - 4.5) / 2.7), fc: true }); },
  SHEETS: {
    // the plain jump (tap; very frequent: little, on the beat). launch: the light at the push foot drawn whole and the seams run down into the
    // floor over 4 frames, the hair and hems pulled down by the rise; +1 the toon kick, chips and 3 cold sparks thrown opposite the take-off, a few
    // grey flecks after her heels; at the apex the cloth's overshoot (no effect). The restored SpeedFX runs on through a sprint's jump as it does
    jump: [
      { at: 'launch', name: 'push', fn: (P, c) => { const I = c.I; for (const f of c.feet) FX.discharge(f[0], c.gy, f[1], 2 + Math.round(3 * I), 0.22 + 0.45 * I, { life: 0.13 + 0.12 * I, width: 0.02 + 0.012 * I, k: 1.8 + 0.8 * I, rate: 0.007, instant: true });
        const S = VeeMove.seamOf(P); S.fill = Math.max(S.fill, 0.45 + 0.5 * I); S.pulse = Math.max(S.pulse, 0.55 + 0.45 * I); S.dump = 4 / 60; S.dumpR = S.fill * 15; } }, // (the light leaves her through her boots as she pushes)
      { at: 'launch', name: 'cloth', dur: 3, fn: (P) => { P.clothImpulse = [0, -2.4, 0, 12]; P.vCloth = true; } },
      { at: 'launch', f: 1, name: 'kick', fn: (P, c) => { const I = c.I, n = I > 0.6 ? 4 : 3, run = c.sp > 1, a0 = Math.atan2(c.bx, c.bz);
        for (let i = 0; i < n; i++) { const s = lerp(0.11 + 0.08 * I, 0.065, i / (n - 1)), a = run ? a0 + crand(-0.45, 0.45) : i / n * TAU + crand(-0.3, 0.3); // (biggest first; standing out round her, off a run back along it)
          FX.toonDust(c.x + Math.sin(a) * 0.1, c.gy, c.z + Math.cos(a) * 0.1, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: 0.8 + 3 * I, up: 0.2, size: [s, s], life: [0.14, 0.2], color: '#8e9298' }); }
        FX.chips(c.x, c.gy, c.z, { cold: true, dir: [c.bx, 0.5, c.bz], n: Math.round(1 + 4 * I), speed: [2, 4 + 4 * I], spread: 0.6, size: [0.012, 0.03], hot: 0, streak: 0.2 });
        if (c.spk) for (let i = 0; i < 3; i++) FX.spark(c.x + crand(-0.12, 0.12), c.gy + 0.03, c.z + crand(-0.12, 0.12), (c.bx + crand(-0.8, 0.8)) * 1.2, crand(1.5, 3.5) * 1.2, (c.bz + crand(-0.8, 0.8)) * 1.2, { cold: true, color: '#ffffff', life: 0.22, grav: 18, width: 0.012, len: 0.03 }); } },
      { at: 'launch', f: 1, name: 'flecks', dur: 3, fn: (P, c, u, k) => { const h = k % 2 ? P.J.ftL : P.J.ftR; // (thin grey flecks drawn up after her heels, 10-25 cm, falling back)
        const q = FX.shard(h.x, h.y + 0.02, h.z, c.bx * 0.6 + crand(-0.3, 0.3), crand(2.1, 3.3), c.bz * 0.6 + crand(-0.3, 0.3), { size: crand(0.012, 0.02), color: '#7d848c', life: 0.3, grav: 22 }); q.eo = 1; } },
      { at: 'launch', f: 2, name: 'apex watch', dur: 90, fn: (P, c) => { if (c.ap) return; if (P.onGround) { c.ap = 1; return; } if (P.vy <= 0) { c.ap = 1; P.clothImpulse = [0, 1.8, 0, 8]; P.vCloth = true; } } }, // (the hair and hems overshoot at the top)
    ],
    // the double jump (in the air: no dust, no floor light). The air dash's family turned to point down: contact the pressure disc flat under
    // her soles, her rim lit from below for 2 frames, a needle of vapour straight down, three afterimages where she kicked from; the seams lit,
    // the cloth snapped down, a seam streak off her legs; +3 the disc's flecks hanging where the air was; the seams out before the apex
    djump: [
      { at: 'contact', name: 'disc', draw: true, fn: (P, c) => { if (FX.disc) FX.disc(c.x, c.y, c.z, 0, 1, 0, 0.9, { life: 0.12 }); else FX.ring(c.x, c.y, c.z, 0.1, 0.85, { color: '#ffffff', life: 0.12, thick: 0.035, ground: true });
        FX.ripple(c.x, c.y, c.z, { r0: 0.15, r1: 1.0, life: 0.13, a: 0.45 }); } },
      { at: 'contact', name: 'rim flash', dur: 3, fn: (P, c, u, k) => { P.vRimFlash = [1, 0.55, 0][k]; } },
      { at: 'contact', name: 'key light', dur: 2, draw: true, fn: (P, c, u, k) => FX.keyLight(c.x, c.y - 0.15, c.z, k ? 0.45 : 0.8, '#ffffff') },
      { at: 'contact', name: 'needle', dur: 8, draw: true, fn: (P, c, u, k) => VeeMove.needle(P, c.at, [0, -1, 0], 0.45, k, 8) },
      { at: 'contact', name: 'afterimages', dur: 5, draw: true, fn: (P, c, u, k) => { if (!(k % 2)) FX.ghost(P, VeeMove.ghostCol(P), 0.2, 0.2); } }, // (3, 0.033 s apart: where she kicked from)
      { at: 'contact', name: 'seams', dur: 12, fn: (P, c, u, k) => { if (k < 2) VeeMove.seamSet(P, 1, 1); else if (k < 10) VeeMove.seamSet(P, 1.3, 1 - Ease.inOutSine((k - 1) / 8)); else if (P.seam) P.seam.cue = null; } }, // (on in one frame; out up her over 8)
      { at: 'contact', f: 1, name: 'cloth', dur: 3, fn: (P) => { P.clothImpulse = [0, -4.2, 0, 30]; P.vCloth = true; } },
      { at: 'contact', f: 1, name: 'seam streak', dur: 10, fn: (P, c, u) => { const J = P.J, pts = [J.knR, J.knL, J.ftR, J.ftL].map((a, i) => [a.x, a.y + (i < 2 ? -0.1 : 0.12), a.z]), q = c.prev; c.prev = pts; if (!q) return;
        for (let i = 0; i < 4; i++) { const a = q[i], b = pts[i]; if (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 0.02) continue; const l = FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: '#ffffff', width: 0.014 * (1 - 0.7 * u), life: 0.1, instant: true }); l.glow = 2 * (1 - u); } } },
      { at: 'contact', f: 3, name: 'flecks', fn: (P, c) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + crand(-0.3, 0.3), r = crand(0.35, 0.5); // (the disc broken into hard flecks hanging at the kick-off height, gone by +18)
        const q = FX.shard(c.x + Math.sin(a) * r, c.y, c.z + Math.cos(a) * r, Math.sin(a) * 0.6, crand(-0.1, 0.2), Math.cos(a) * 0.6, { size: crand(0.016, 0.026), color: cpick(['#e8eef6', '#c4ccd6']), life: 0.25, grav: 0.5 }); q.eo = 1; } } },
    ],
    // every landing, scaled by k: contact the floor answers under both feet with the land sound (a small drop two ticks of light, a jump a
    // small star, a big fall the full web, a dent and its pock), a key light, the seams to her boots, the cloth slammed down; +1 a big one's
    // front along the floor; +2 what is thrown, hard grey toon dust low and out (forward along her way with ground speed), chips, grit, the
    // streaks; through the absorb the light climbs her from the boots to her hips, arriving at 'deep' (her hips' lowest), where a big
    // one's second beat (its cracks a step on, a curl of dust) and the web's cooling begin, the cloth overshoots and the seams fade over 10 f
    land: [
      { at: 'contact', name: 'floor', fn: (P, c) => { if (c.small) return; const k = c.k, I = c.I, x = c.x, y = c.gy, z = c.z, n0 = FX.list.length;
        if (k < 0.15) for (const f of c.boots) FX.discharge(f[0], y, f[1], 2, 0.14, { life: 0.14, width: 0.018, k: 1.5, segs: 1, r0: 0.06, instant: true });
        else { FX.discharge(x, y, z, 5 + Math.round(7 * I), 0.55 + 1.0 * I, { life: k > 0.5 ? 0.55 + 0.35 * k : 0.3 + 0.25 * I, width: 0.026 + 0.016 * I, k: 1.6 + 0.4 * I, rate: 0, segs: 3 + Math.round(I), r0: 0.22, instant: true });
          if (I >= VeeMove.LANDFX.crack) VeeMove.seamFlash(P, 0.03); }
        if (k > 0.5) { P.groundCracks(x, y, z, 2 + Math.round(5 * I), 0.45 + 0.7 * I, { cold: true, color: '#b4bcc8', width: 0.018 + 0.014 * I, life: 1.2 + 0.6 * k, instant: true });
          if (k > 0.8) P.groundCracks(x, y, z, 6, 1.6 + 0.6 * k, { cold: true, color: '#b4bcc8', width: 0.026, life: 2, instant: true });
          if (typeof Impact !== 'undefined') Impact.hit(1.5 + 3 * k, 'point', [x, y, z], [0, 0, 1], { W: 0.12 + 0.14 * k, dust: false, cold: true, ttl: k > 0.8 ? 3.5 : 1.4 }); } // (the dent; past 0.8 its pale pock stays ~3.5 s)
        const add = FX.list.slice(n0); c.web = add.filter((q) => q.glow); c.cr = add.filter((q) => q.slash && !q.glow);
        VeeMove.seamSet(P, 0.3, 0.4 + 0.6 * k); } },
      { at: 'contact', name: 'key light', dur: 2, fn: (P, c, u, j) => { if (c.k > 0.3 && !c.small) FX.keyLight(c.x, c.gy + 0.15, c.z, [0.7, 0.35][j] * (0.5 + 0.5 * c.k), '#ffffff'); } },
      { at: 'contact', name: 'cloth', dur: 3, fn: (P, c) => { if (!c.small) { P.clothImpulse = [0, -(2.5 + 4 * c.k), 0, 30]; P.vCloth = true; } } },
      { at: 'contact', name: 'absorb', dur: 56, fn: (P, c, u, j) => VeeMove.landAbsorb(P, c, j) },
      { at: 'contact', f: 1, name: 'front', fn: (P, c) => { if (c.k > 0.6) FX.ripple(c.x, c.gy + 0.05, c.z, { r0: 0.3, r1: 2 + 3 * c.k, life: 10 / 60, a: 0.3 }); } },
      { at: 'contact', f: 2, name: 'kick', fn: (P, c) => VeeMove.landKick(P, c) },
      { at: 'deep', name: 'second beat', fn: (P, c) => { if (c.k <= 0.6) return; const y = c.gy;
        const tips = (c.cr || []).filter((q) => q.life > 0.1).map((q) => ({ q, d: Math.hypot(q.x2 - c.x, q.z2 - c.z) })).sort((a, b) => b.d - a.d).slice(0, 3);
        for (const { q } of tips) { const dx = q.x2 - q.x1, dz = q.z2 - q.z1, l = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz) + crand(-0.4, 0.4), L = crand(0.25, 0.4);
          const s = FX.slashLine(q.x2, q.y2, q.z2, q.x2 + Math.sin(a) * L, q.y2, q.z2 + Math.cos(a) * L, { color: q.color, width: q.width * 0.8, life: Math.max(0.4, q.life), cold: true, instant: true }); s.glow = 1.2; }
        const kn = P.J.knR, ox = kn.x - c.x, oz = kn.z - c.z, ol = Math.hypot(ox, oz) || 1;
        FX.toonDust(kn.x, y, kn.z, 2, { dir: [ox / ol, oz / ol], spread: 0.3, speed: 1.2, up: 0.1, size: [0.06, 0.09], life: [0.3, 0.4], color: '#8e9298' }); } },
      { at: 'deep', name: 'web cools', dur: 8, fn: (P, c) => { if (c.web) for (const q of c.web) q.glow *= 0.84; } }, // (white to cool grey from here, not before)
      { at: 'deep', name: 'overshoot', fn: (P, c) => { if (!c.small) { P.clothImpulse = [0, 1.4 + 2 * c.k, 0, 8]; P.vCloth = true; } } },
    ],
    // ── slice 4. The plain sprint's strike (low, constant, quieter than the ultra sprint's): heel +0 the light at the boot drawn whole and a
    // packet of seam light up the striking leg alone, boot to hip by +3 (left and right in turn); +1 what is thrown back, a frame behind the
    // light: the toon kick, chips, the odd spark, the tread's puff (one small hard grey shape) and its spark (movement.js fastTread)
    stride: [
      { at: 'heel', name: 'light', fn: (P, c) => { for (const sd of [-1, 1]) FX.discharge(c.x, c.y, c.z, 2, 0.6 * c.k, { dir: [c.rx * sd, c.rz * sd], spread: 1.9, life: 0.15, width: 0.024, k: 2.1, rate: 0.007, r0: 0.04, instant: true }); } },
      { at: 'heel', name: 'packet', dur: 5, fn: (P, c, u, j) => VeeMove.seamLeg(P, c.leg, [0.14, 0.42, 0.72, 1, 1][j], 0.55 * c.k * [1, 1, 0.9, 0.75, 0.35][j], j < 4 ? 1 : 0) },
      { at: 'heel', f: 1, name: 'kick', fn: (P, c) => { const { x, y, z, ux, uz, rx, rz, k } = c;
        FX.toonDust(x, y, z, Math.round(1 + 1.5 * k), { dir: [ux, uz], spread: 0.45, speed: 0.8 + 0.6 * k, up: 0.7, size: [0.07, 0.12 + 0.04 * k], life: [0.13, 0.22] });
        const g = Math.round(1.5 * k); if (g > 0) FX.chips(x, y, z, { cold: true, dir: [ux, 0.38, uz], n: g, speed: [3 + 3 * k, 6 + 5 * k], spread: 0.4, size: [0.014, 0.034], hot: 0, streak: 0.3 });
        if (k > 0.85 && cchance(0.3)) FX.spark(x, y + 0.03, z, ux * crand(4, 9) + rx * crand(-1.5, 1.5), crand(0.5, 2), uz * crand(4, 9) + rz * crand(-1.5, 1.5), { cold: true, color: '#ffffff', life: crand(0.1, 0.18), grav: 9, width: 0.012, len: 0.05 });
        const t = c.tr; if (t) { FX.toonDust(t.x, t.y, t.z, 1, { dir: t.dir, spread: 0.2, speed: 1.8 + 2.4 * t.up, up: 0.26, size: [0.07, 0.09], life: [0.16, 0.22], color: VeeMove.DUST });
          for (let i = 0; i < t.n; i++) FX.spark(t.x, t.y + 0.02, t.z, t.dir[0] * crand(2, 5) + crand(-1, 1), crand(0.6, 2.2), t.dir[1] * crand(2, 5) + crand(-1, 1), { color: '#ffc68a', life: crand(0.1, 0.22), width: 0.012, len: 0.03 }); } } }, // (its colour as it was: the director rules on it)
    ],
    // the stop at the jog: the scuff and a short scar under the boot she stops on; +1 two hard grey shapes on along her way
    jstop: [
      { at: 'release', name: 'scuff', fn: (P, c) => { const { x, y, z, D, k } = c; if (typeof Impact !== 'undefined') Impact.hit(0.8 + 0.6 * k, 'line', [x + D[0] * 0.14, y, z + D[1] * 0.14], [D[0], 0, D[1]], { W: 0.024 + 0.01 * k, L: 0.12 + 0.08 * k, dust: false, cold: true, ttl: 1.2 });
        VeeMove.hotScar([x, y, z], [D[0], 0, D[1]], 0.26 + 0.14 * k, 0.022, 0.4 * k); } },
      { at: 'release', f: 1, name: 'dust', fn: (P, c) => { const a0 = Math.atan2(c.D[0], c.D[1]); for (let i = 0; i < 2; i++) { const s = [0.17, 0.11][i], a = a0 + (i ? -0.6 : 0.5);
        FX.toonDust(c.x, c.y, c.z, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: 1.6 + 1.2 * c.k, up: 0.15, size: [s, s], life: [0.35, 0.45], color: VeeMove.DUST }); } } },
    ],
    // the sprint stop and the 180 (System A's brake; its motion, its sounds and its camera as they were). Scaled by the entry speed: ck (a
    // stop between the jog and the sprint less), R (out of the ultra sprint: more spray, a longer scar, the ripple and dent at the bite).
    // release: the wind-up, the braking leg's seams climbing boot to knee with the heel sound's first grains (the hems are thrown on by the
    // speed she sheds, brakeFx); skid: the burst thrown forward off the heel, the scar starting under it (scarDrag), then the trail riding the
    // heel: the spray dying with her speed, a hard grey wake peeling off its sides, left on the floor. A stop: bite, its second beat (a star,
    // the seams to her hips), +1 the kick; deep, the hair's overshoot and the residue (the scar cooling from its oldest end, the wake
    // settling). A 180: plant (a star, the spray along the old way), the sweep round with the twist, launch (two cracks, the seams flash
    // and streak), +1 the kick, the residue
    brake: [
      { at: 'release', name: 'wind-up', dur: 6, fn: (P, c, u, j) => { if (P.vm?.brake === c.b) VeeMove.seamLeg(P, c.b.lead === 'L' ? 1 : 0, lerp(0.08, 0.5, Ease.outSine(Math.min(1, j / 5))), 0.5 * c.b.ck, 1); } },
      { at: 'skid', name: 'burst', fn: (P, c) => { const b = c.b, I = b.I, B = VeeMove.BRAKE, st = b.kind !== 'pivot', t = VeeMove.heelOf(P, b), v = b.v0, D = b.D, wide = 1 + 0.6 * I;
        const n = Math.round(lerp(B.burst[0], B.burst[1], I) * c.mul * b.ck * b.hk * (1 + 0.5 * c.R));
        if (st) { const L = c.fan = []; // (slice 5, fix 1: the fan drawn whole and held 3 frames, at the floor; on +3 it breaks into 8-10 needles from its fastest
          // ('needles'), each ~1.8x the first round's, living ~6 frames. Its dust lobes are the wake's first, a frame behind: 'burst dust')
          for (let i = 0; i < n; i++) { const w = cchance(0.6), f = w ? VeeMove.fanOf(D, v * crand(0.35, 0.85), 12, 38) : [D[0] * v * crand(0.25, 0.8) + crand(-2, 2) * wide, D[1] * v * crand(0.25, 0.8) + crand(-2, 2) * wide];
            L.push(FX.spark(t.x, t.y + 0.01, t.z, f[0], crand(0.4, 1.5), f[1], { cold: true, color: w ? cpick(['#ffffff', '#ffe2a8', '#ffb070']) : '#ffffff', life: w ? crand(0.14, 0.34) : crand(0.12, 0.3), grav: 9, len: w ? 0.07 + 0.04 * I : 0.06 + 0.04 * I, width: w ? 0.015 : 0.014,
              hold: 3, valC: [1, 1, 0, 'outExpo'], exit: 'cut', exitAt: 3 })); }
          L.sort((p, q) => Math.hypot(q.vx, q.vz) - Math.hypot(p.vx, p.vz)); L.length = Math.min(L.length, 5);
          return; }
        for (let i = 0; i < n; i++) if (st && cchance(0.6)) { const f = VeeMove.fanOf(D, v * crand(0.35, 0.85), 12, 38); FX.spark(t.x, t.y + 0.01, t.z, f[0], crand(0.8, 3.4), f[1], { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.14, 0.34), grav: 9, len: 0.07 + 0.04 * I, width: 0.015 }); }
          else FX.spark(t.x, t.y + 0.01, t.z, D[0] * v * crand(0.25, 0.8) + crand(-2, 2) * wide, crand(0.8, 3.4), D[1] * v * crand(0.25, 0.8) + crand(-2, 2) * wide, { cold: true, color: '#ffffff', life: crand(0.12, 0.3), grav: 9, len: 0.06 + 0.04 * I, width: 0.014 });
        const m = st ? 3 + Math.round(c.R) : 2, a0 = Math.atan2(D[0], D[1]); for (let i = 0; i < m; i++) { const s = lerp(0.27 + 0.06 * c.R, 0.12, i / (m - 1)) * lerp(0.6, 1, b.ck), a = a0 + (i % 2 ? 1 : -1) * crand(0.5, 1); // (the soft puff that was here: hard grey shapes, biggest first)
          FX.toonDust(t.x, t.y, t.z, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: 2.4 + 2 * I, up: 0.2, size: [s, s], life: [0.5, 0.65], color: VeeMove.DUST }); } } },
      { at: 'skid', f: 3, name: 'needles', when: (c) => c.b.kind !== 'pivot', fn: (P, c) => { const I = c.b.I; let k = 0; // (the fan's break-up: two needles from each of its 4-5 fastest, where they are, fanned apart)
        for (const p of c.fan || []) for (const g of [-1, 1]) { if (k++ >= 10) break; const an = g * crand(0.12, 0.3), co = Math.cos(an), sn = Math.sin(an), f = crand(0.85, 1.05);
          FX.spark(p.x, p.y, p.z, (p.vx * co - p.vz * sn) * f, p.vy * f, (p.vz * co + p.vx * sn) * f, { cold: true, color: '#ffffff', life: crand(4.5, 5.5) / 60, grav: 9, len: 1.44 * (0.07 + 0.04 * I), width: 0.016, hold: 1, valC: [1, 1, 0.3], exit: 'shrink' }); } } },
      { at: 'skid', f: 1, name: 'burst dust', when: (c) => c.b.kind !== 'pivot', fn: (P, c) => { const b = c.b; if (b.kind === 'pivot') return; const I = b.I, t = VeeMove.heelOf(P, b), D = b.D, a0 = Math.atan2(D[0], D[1]), m = 3 + Math.round(c.R); // (slice 5: the stop's burst lobes, a frame behind the fan: the wake's first and biggest, beside and behind the heel)
        for (let i = 0; i < m; i++) { const s = lerp(0.27 + 0.06 * c.R, 0.12, i / (m - 1)) * lerp(0.6, 1, b.ck), g = i % 2 ? 1 : -1, a = a0 + g * crand(0.5, 1), o = 0.14 + 0.6 * s;
          VeeMove.lobe5(t.x - D[1] * g * o - D[0] * 0.12, t.y, t.z + D[0] * g * o - D[1] * 0.12, a, s, 2.4 + 2 * I, Math.round(lerp(30, 24, i / (m - 1))), D, 0.2); } } },
      { at: 'skid', name: 'scar', dur: 150, fn: (P, c, u, j) => { if (c.b.kind === 'pivot') return VeeMove.scarHold(P, c); if (j === 0) c.b.scarO = VeeMove.SCAR5; VeeMove.scarCool(P, c, j); } },
      { at: 'skid', f: 1, name: 'trail', dur: 40, fn: (P, c, u, j) => { const b = c.b; if (c.tEnd || P.vm?.brake !== b || b.tz >= 0 || !(b.ph === 'in' || b.ph === 'skid')) { c.tEnd = true; return; }
        const B = VeeMove.BRAKE, I = b.I, st = b.kind !== 'pivot', sp = Math.hypot(P.vx, P.vz), r = clamp01(sp / c.vS), t = VeeMove.heelOf(P, b), D = b.D, Rx = -D[1], Rz = D[0], wide = 1 + 0.6 * I;
        if (st) { // (slice 5: the spray by the speed left, each spark drawn whole a frame and shrinking away in 4-6; none born on or after the bite's frame;
          // the wake a lobe every 2nd frame, the heel's side about, and the trailing boot's, beside and behind them, never over a boot)
          const al = P.vx * D[0] + P.vz * D[1], lost = c.alP == null ? 0 : c.alP - al; c.alP = al; const bite = lost > 0 && al - lost * 1.1 <= 0.02;
          const n = bite ? 0 : VeeMove.emit(c.spA || (c.spA = {}), r, lerp(7, 9.5, I) * b.ck * b.hk * (1 + 0.5 * c.R) * Math.pow(Math.max(r, 0.01), -0.6)), life = VeeMove.emitLife(r, 8 / 60, 6 / 60); // (fix 1: 8-10 a frame at full speed, falling as r^0.6 (the r^1.2 left the rush stop's long tail empty), 7-9 frames with the held one)
          if (bite) c.spA.n = 0;
          for (let i = 0; i < n; i++) { const w = cchance(0.6), f = w ? VeeMove.fanOf(D, Math.max(0.4, sp) * crand(0.5, 1), B.fan[0], B.fan[1]) : [D[0] * sp * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide * r, D[1] * sp * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide * r];
            FX.spark(t.x, t.y + 0.01, t.z, f[0], crand(0.5, 1.8) * (0.4 + 0.6 * r), f[1], { cold: true, color: w ? cpick(['#ffffff', '#ffe2a8', '#ffb070']) : '#ffffff', life: life * crand(0.9, 1), grav: 9, len: (w ? 0.06 : 0.05) + 0.03 * I, width: w ? 0.013 : 0.012, hold: 1, valC: [1, 1, 0.25], exit: 'shrink' }); }
          if (r > 0.08 && j > 0 && j % 2 === 0) { const sg = (j >> 1) % 2 ? 1 : -1, s = lerp(0.08, 0.26 + 0.08 * c.R, r) * lerp(0.6, 1, b.ck), o = P.J['boot' + (b.lead === 'R' ? 'L' : 'R')]?.treadWorld, fr = Math.round(lerp(18, 30, r));
            for (const [q, g, z] of [[t, sg, 1], [o, -b.sg, 0.75]]) if (q) { const sz = s * z, off = 0.14 + 0.6 * sz; VeeMove.lobe5(q.x + Rx * g * off - D[0] * 0.12, q.y, q.z + Rz * g * off - D[1] * 0.12, Math.atan2(Rx * g + D[0] * 0.2, Rz * g + D[1] * 0.2), sz, 1.6 + 2.6 * r, fr, D); } }
          VeeMove.seamLeg(P, b.lead === 'L' ? 1 : 0, 0.5, 0.5 * b.ck * (0.4 + 0.6 * r), 0); return; }
        const n = Math.round(lerp(B.sparks[0], B.sparks[1], I) / 60 * (st ? c.mul : 1) * b.ck * b.hk * 1.5 * Math.pow(r, 1.2) * (1 + 0.6 * c.R) + 0.3); // (the count and the reach the speed she has left of the skid's)
        for (let i = 0; i < n; i++) if (st && cchance(0.6)) { const f = VeeMove.fanOf(D, Math.max(0.4, sp) * crand(0.5, 1), B.fan[0], B.fan[1]); FX.spark(t.x, t.y + 0.01, t.z, f[0], crand(0.7, 2.8) * (0.4 + 0.6 * r), f[1], { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.12, 0.28) * (0.5 + 0.5 * r), grav: 9, len: 0.06 + 0.03 * I, width: 0.013 }); }
          else FX.spark(t.x, t.y + 0.01, t.z, D[0] * sp * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide * r, crand(0.6, 2.6) * (0.4 + 0.6 * r), D[1] * sp * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide * r, { cold: true, color: '#ffffff', life: crand(0.1, 0.24) * (0.5 + 0.5 * r), grav: 9, len: 0.05 + 0.03 * I, width: 0.012 });
        if (r > 0.08) { const sg = j % 2 ? 1 : -1, s = lerp(0.08, 0.26 + 0.08 * c.R, r) * lerp(0.6, 1, b.ck), o = P.J['boot' + (b.lead === 'R' ? 'L' : 'R')]?.treadWorld; // (the wake: a shape a frame off either side of the heel in turn, and the trailing boot's off its outside, out and a little on, stopping where it was born)
          for (const [q, g, z] of [[t, sg, 1], [o, -b.sg, 0.75]]) if (q) FX.toonDust(q.x + Rx * g * 0.2, q.y, q.z + Rz * g * 0.2, 1, { dir: [Rx * g + D[0] * 0.2, Rz * g + D[1] * 0.2], spread: 0.15, speed: 1.6 + 2.6 * r, up: 0.12, size: [s * z, s * z], life: [0.55 + 0.35 * r, 0.6 + 0.4 * r], color: VeeMove.DUST }); }
        VeeMove.seamLeg(P, b.lead === 'L' ? 1 : 0, 0.5, 0.5 * b.ck * (0.4 + 0.6 * r), 0); } },
      { at: 'bite', name: 'star', fn: (P, c, u, j) => { const a = c.at, b = c.b; if (c.sj != null) c.bj = c.sj + (VeeMove.rf || 0) - c.srf; // (the bite's frame on the scar's count: its pacing)
         const hd = c.sh = Math.round(4 + 2 * c.R), so = { life: 0.3 + 0.15 * c.R, width: 0.026, k: 1.9, rate: 0, segs: 2, r0: 0.08, instant: true, hold: hd, exit: 'cut', exitAt: hd }; // (fix 1: whole and white for 4 frames (6 out of the ultra sprint), then shattered into its chips)
        FX.discharge(a.x, a.y, a.z, 5 + Math.round(2 * c.R), (0.42 + 0.35 * c.R) * (0.6 + 0.4 * b.ck), so);
        if (c.R > 0.3) FX.discharge(a.x, a.y, a.z, 3 + Math.round(2 * c.R), 1.5 * c.R * (0.6 + 0.4 * b.ck), Object.assign({}, so, { dir: [b.D[0], b.D[1]], spread: 0.7, segs: 3, width: 0.03, k: 2.1 })); // (RUSH: long spikes on forward)
        if (c.R > 0.3) { FX.ripple(a.x, a.y + 0.05, a.z, { r0: 0.25, r1: 2.5 * c.R, life: 10 / 60, a: 0.32 }); if (typeof Impact !== 'undefined') Impact.hit(1.5 + 1.5 * c.R, 'point', [a.x, a.y, a.z], [0, 0, 1], { W: 0.1 + 0.06 * c.R, dust: false, cold: true, ttl: 1.6 }); } } }, // (RUSH: the ripple along the floor and its dent)
      { at: 'bite', name: 'seams', dur: 11, fn: (P, c, u, j) => VeeMove.seamLeg(P, c.b.lead === 'L' ? 1 : 0, 1, 0.75 * c.b.ck * (j < 1 ? 1 : 1 - Ease.inOutSine(j / 10)), j < 1 ? 1 : 0) }, // (the speed going into her: up to her hips, out over 10 f)
      { at: 'bite', name: 'deep watch', dur: 12, fn: (P, c, u, j) => { if (c.deep) return; const hy = P.J.hip.y; if (j > 0 && (c.hp - hy < 0.004 || j >= 8)) { c.deep = j; VeeMove.cue(P, 'brake', 'deep', c); } c.hp = hy; } }, // (deep: the frame her hips stop sinking)
      { at: 'bite', f: 1, name: 'kick', fn: (P, c) => { const b = c.b, I = b.I, D = b.D, a0 = Math.atan2(D[0], D[1]); // (slice 5: its sparks are the star's chips now, at +3)
        const m = I > 0.6 ? 4 : 3; for (let i = 0; i < m; i++) { const s = Math.min(0.14, 0.67 * lerp(0.27 + 0.05 * c.R, 0.12, i / (m - 1)) * lerp(0.6, 1, b.ck)), a = a0 + (i % 2 ? 1 : -1) * crand(0.5, 1.1); // (the bite's soft puff: hard grey shapes, forward and out; gone by bite +26. Fix 1: a third smaller, its top under ~0.25 m: below her ankle)
          const o = 0.18 + 0.7 * s; VeeMove.lobe5(c.at.x + Math.sin(a) * o, c.at.y, c.at.z + Math.cos(a) * o, a, s, 3 + 1.5 * I, Math.round(lerp(25, 19, i / (m - 1))), D, 0.04, 0.2); } } }, // (born out from the planted boot, never over it)
      { at: 'bite', f: 4, name: 'chips', dur: 3, fn: (P, c, u, j) => { if (j !== (c.sh || 4) - 4) return; const b = c.b, I = b.I, t = c.tip, D = b.D, Rx = -D[1], Rz = D[0]; // (the star's shatter on the frame its hold ends: the bite's sparks, thrown low and out from the planted foot)
        for (let i = 0, n = Math.round(lerp(20, 32, c.R) * b.ck * b.hk); i < n; i++) { const an = d2r(crand(15, 100)) * (cchance(0.5) ? 1 : -1), co = Math.cos(an), sn = Math.sin(an), v = crand(3, 6) * (0.7 + 0.5 * I) * (1 + 0.3 * c.R);
          FX.spark(t.x, t.y + 0.01, t.z, (D[0] * co + Rx * sn) * v, crand(0.3, 1.2), (D[1] * co + Rz * sn) * v, { cold: true, color: cpick(['#ffffff', '#fff2c8', '#ffd08a']), life: crand(5, 7) / 60, grav: 7, len: 2.2 * (0.08 + 0.05 * I), width: 0.026, hold: 2, valC: [1, 1, 0.3], exit: 'shrink' }); } } },
      { at: 'deep', name: 'overshoot', fn: (P, c) => { const D = c.b.D, k = 1.6 + 1.2 * c.R; P.clothImpulse = [D[0] * k, 0.6, D[1] * k, 8]; P.vCloth = true; } },
      { at: 'deep', f: 6, name: 'fall back', fn: (P, c) => { const D = c.b.D; P.clothImpulse = [-D[0] * 1.1, -0.8, -D[1] * 1.1, 8]; P.vCloth = true; } },
      { at: 'deep', name: 'residue', fn: (P, c) => { c.rel0 = VeeMove.rf || 0; c.relN = Math.max(6, (c.res || 25) - (c.deep || 1) - 17); } },
      { at: 'plant', name: 'star', fn: (P, c) => { const b = c.b, I = b.I, a = c.pat, N = b.N, B = VeeMove.BRAKE;
        FX.discharge(a.x, a.y, a.z, 6, 0.5 * (0.6 + 0.4 * b.ck), { life: 0.32, width: 0.026, k: 2, rate: 0, segs: 2, r0: 0.08, instant: true });
        for (let i = 0, n = Math.round(lerp(B.burst[0], B.burst[1], I) * (0.8 + 0.7 * I) * b.ck * b.hk); i < n; i++) FX.spark(a.x, a.y + 0.01, a.z, -N[0] * crand(2, 6) + crand(-2, 2), crand(0.8, 3), -N[1] * crand(2, 6) + crand(-2, 2), // (the plant's spray as it was: along the old way)
          { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.12, 0.28), grav: 9, len: 0.06 + 0.04 * I, width: 0.014 });
        const a0 = Math.atan2(-N[0], -N[1]); for (let i = 0; i < 3; i++) { const s = lerp(0.25, 0.12, i / 2) * lerp(0.6, 1, b.ck), h = a0 + (i % 2 ? 1 : -1) * crand(0.7, 1.1); // (its soft puff: hard grey shapes, out either side of the scar it ends)
          FX.toonDust(a.x + Math.sin(h) * 0.15, a.y, a.z + Math.cos(h) * 0.15, 1, { dir: [Math.sin(h), Math.cos(h)], spread: 0.1, speed: 2.6 + 2 * I, up: 0.2, size: [s, s], life: [0.45, 0.55], color: VeeMove.DUST }); } } },
      { at: 'plant', f: 1, name: 'sweep', dur: 3, fn: (P, c, u, j) => { const b = c.b, a = c.pat, H = c.hook, h0 = Math.atan2(b.D[0], b.D[1]), dh = H ? H.dh : wrapAngle(Math.atan2(b.N[0], b.N[1]) - h0), sg = Math.sign(dh) || 1;
        for (const i of j < 2 ? [j] : [2, 3]) { const h = h0 + dh * (i + 1) / 4, s = lerp(0.24, 0.13, i / 3) * lerp(0.6, 1, b.ck), tx = Math.sin(h + sg * Math.PI / 2), tz = Math.cos(h + sg * Math.PI / 2); // (a crescent laid round the pivot foot, a shape a frame)
          FX.toonDust(a.x + Math.sin(h) * 0.45, a.y, a.z + Math.cos(h) * 0.45, 1, { dir: [tx, tz], spread: 0.08, speed: 1.3, up: 0.1, size: [s, s], life: [0.42, 0.5], color: VeeMove.DUST });
          if (H) { let x = H.x, z = H.z; for (let q = 1; q <= 4; q++) { const hh = H.h0 + H.dh * (q - 0.5) / 4, dx = Math.sin(hh), dz = Math.cos(hh), l = 0.16 + 0.06 * H.I; // (the hook, as it was drawn at the weld, a piece a frame)
            if (q === i + 1) { if (typeof Impact !== 'undefined') Impact.hit(H.E, 'line', [x, H.y, z], [dx, 0, dz], { W: H.W * (1 - 0.08 * q), L: l, dust: false, cold: true }); const sl = VeeMove.hotScar([x, H.y, z], [dx, 0, dz], l, H.W * (1 - 0.08 * q), 0.3 * H.I); if (b.scarL) b.scarL.push(sl); }
            x += dx * l; z += dz * l; } } } } },
      { at: 'plant', f: 2, name: 'whip', fn: (P, c) => { const N = c.b.N, k = lerp(VeeMove.BRAKE.hair[0], VeeMove.BRAKE.hair[1], c.b.I) * c.b.v0 * 0.6; P.clothImpulse = [N[0] * k, 0, N[1] * k, 6]; P.vCloth = true; } }, // (the hair and hems whipped round, behind the body)
      { at: 'launch', name: 'cracks', fn: (P, c) => { const a = c.lat, N = c.b.N; FX.discharge(a.x, a.y, a.z, 2, 0.38, { dir: [-N[0], -N[1]], spread: 1.3, life: 0.26, width: 0.024, k: 2, rate: 0, segs: 2, r0: 0.05, instant: true }); VeeMove.seamFlash(P, 0.035); } },
      { at: 'launch', name: 'streak', dur: 7, fn: (P, c, u, j) => { const J = P.J, pts = [J.knR, J.knL, J.ftR, J.ftL].map((a, i) => [a.x, a.y + (i < 2 ? -0.1 : 0.12), a.z]), q = c.sq; c.sq = pts; if (!q || j === 0) return; const w = 1 - (j - 1) / 6;
        for (let i = 0; i < 4; i++) { const a = q[i], e = pts[i]; if (Math.hypot(e[0] - a[0], e[2] - a[2]) < 0.02) continue; const l = FX.slashLine(a[0], a[1], a[2], e[0], e[1], e[2], { color: '#ffffff', width: 0.014 * (0.3 + 0.7 * w), life: 0.1, instant: true }); l.glow = 2 * w; } } },
      { at: 'launch', f: 1, name: 'kick', fn: (P, c) => { const b = c.b, I = b.I, a = c.lat, N = b.N, a0 = Math.atan2(-N[0], -N[1]);
        for (let i = 0, n = Math.round((4 + 16 * I) * b.ck * b.hk); i < n; i++) FX.spark(a.x, a.y + 0.01, a.z, -N[0] * crand(2, 6) + crand(-2.5, 2.5), crand(0.6, 2.6), -N[1] * crand(2, 6) + crand(-2.5, 2.5), // (the launch's sparks, as they were)
          { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.1, 0.24), grav: 9, len: 0.05 + 0.04 * I, width: 0.013 });
        for (let i = 0; i < 3; i++) { const s = lerp(0.23, 0.11, i / 2) * lerp(0.6, 1, b.ck), h = a0 + (i ? (i % 2 ? 1 : -1) * crand(0.35, 0.7) : crand(-0.15, 0.15)); // (its soft puff: hard grey shapes back off the new way)
          FX.toonDust(a.x, a.y, a.z, 1, { dir: [Math.sin(h), Math.cos(h)], spread: 0.1, speed: 2.5 + 3 * I, up: 0.2, size: [s, s], life: [0.4, 0.5], color: VeeMove.DUST }); } } },
      { at: 'launch', name: 'residue', fn: (P, c) => { c.rel0 = VeeMove.rf || 0; c.relN = 12; } },
    ],
    // the ground dash (spammed: lean; Neon's set): contact: the floor's star, the key light, the skid line, the cloth thrown back; +1..+8 the
    // seam streak (dash()) and a light eye trail; +2 the kick; end: a small scuff, the seams draining down. The dash camera untouched
    dash: [
      { at: 'contact', name: 'seams on', fn: (P) => VeeMove.seamFlash(P, 0.17) },
      { at: 'contact', name: 'star', fn: (P, c) => { FX.discharge(c.fx, c.gy, c.fz, 7, 1.25, { dir: [-c.dx, -c.dz], spread: 2.4, life: 0.42, width: 0.034, k: 2.2, rate: 0.014, segs: 4, instant: true }); FX.discharge(c.fx, c.gy, c.fz, 3, 0.45, { life: 0.3, width: 0.026, k: 1.8, rate: 0.01, instant: true }); } },
      { at: 'contact', name: 'key light', dur: 2, fn: (P, c, u, k) => FX.keyLight(c.fx, c.gy + 0.2, c.fz, k ? 0.55 : 0.9, '#ffffff') },
      { at: 'contact', name: 'cloth', dur: 4, fn: (P, c) => { P.clothImpulse = [-c.dx * 2.2, 0, -c.dz * 2.2, 40]; P.vCloth = true; } }, // (a fixed 4-frame push, then gone in ~3: Neon)
      { at: 'contact', name: 'skid', dur: 5, fn: (P, c, u, k) => { // a crisp pale line from the push foot along the first ~1.3 m of her way, drawn as she goes, cooling
        const L = 1.3 * Ease.outCubic((k + 1) / 5), x = c.fx + c.dx * L, z = c.fz + c.dz * L, dx = x - c.sx, dz = z - c.sz, l = Math.hypot(dx, dz); if (l < 0.02) return;
        const h = FX.slashLine(c.sx, c.gy + 0.02, c.sz, x, c.gy + 0.02, z, { color: '#ffffff', width: 0.022, life: 0.32, cold: true, instant: true }); h.glow = 1.4; c.sx = x; c.sz = z; } }, // (light only, white cooling to pale and gone: the scar under it read as a dark rod, d2)
      { at: 'contact', f: 1, name: 'eye trail', dur: 10, fn: (P, c, u) => { P.vEyeTrail = 0.5 * (1 - u) ** 2; } },
      { at: 'contact', name: 'afterimages', dur: 24, fn: (P, c, u, k) => VeeMove.dashGhosts(P, c, k) }, // (trail: back 2026-12-07 as at bd9e6982^, movement.js stateDash's, every 0.022 s of the dash)
      { at: 'contact', f: 2, name: 'kick', fn: (P, c) => { FX.toonDust(c.fx - c.dx * 0.55, c.gy, c.fz - c.dz * 0.55, 3, { dir: [-c.dx, -c.dz], spread: 0.3, speed: 6, up: 0.25, size: [0.05, 0.09], life: [0.14, 0.2], color: '#8e9298' }); // (neutral grey, small, thrown clear of the star along the push, d2)
        FX.chips(c.fx, c.gy, c.fz, { cold: true, dir: [-c.dx, 0.3, -c.dz], n: 7, speed: [5, 10], spread: 0.4, size: [0.014, 0.035], hot: 0, streak: 0.4 }); } },
      { at: 'end', name: 'scuff', fn: (P, c) => { const f = P.J.ftR.y < P.J.ftL.y ? P.J.ftR : P.J.ftL, gy = World.groundAt(f.x, f.z, P.y + 0.3); if (!P.onGround) return;
        FX.toonDust(f.x, gy, f.z, 3, { dir: [c.dx, c.dz], spread: 0.5, speed: 1.6, up: 0.1, size: [0.07, 0.1], life: [0.16, 0.2], color: '#8e9298' }); } }, // (one small hard grey scuff at the plant foot, every variant, d2)
      { at: 'end', name: 'seams drain', fn: (P) => { P.vEyeTrail = 0; VeeMove.seamDrain(P, 0.85, 8); } },
    ],
    // the air dash (no floor: no dust of any kind). Contact: the pressure disc across the dash axis at her body with the air bent inside it
    // (the primary: it reads from every side), the key light on her, one needle from the port between her shoulder blades, back along the
    // dash; seams on, the cloth thrown back, the eye trail; end: the seams drain down
    airDash: [
      { at: 'contact', name: 'seams on', fn: (P) => VeeMove.seamFlash(P, 0.17) },
      { at: 'contact', name: 'disc', fn: (P, c) => VeeMove.disc(P, c, 1.1, 0.12, true) },
      { at: 'contact', f: 1, name: 'disc 2', fn: (P, c) => VeeMove.disc(P, c, 0.65, 0.1, false) }, // (a second, smaller, where she is a frame on: two rings she has passed through, depth along the line from behind)
      { at: 'contact', name: 'rim flash', dur: 3, fn: (P, c, u, k) => { P.vRimFlash = [1, 0.55, 0][k]; } }, // (her whole rim white for 2 frames: movement.js renderMove)
      { at: 'contact', name: 'key light', dur: 2, fn: (P, c, u, k) => FX.keyLight(P.x, P.y + 1.1, P.z, k ? 0.5 : 0.85, '#ffffff') },
      { at: 'contact', name: 'needle', dur: 5, fn: (P, c, u, k) => VeeMove.needle(P, VeeMove.backPort(P, c.port || (c.port = [0, 0, 0])), [-c.dx, 0, -c.dz], 0.95, k, 5) },
      { at: 'contact', name: 'cloth', dur: 3, fn: (P, c) => { P.clothImpulse = [-c.dx * 3.6, -0.6, -c.dz * 3.6, 30]; P.vCloth = true; } }, // (sharper than the ground dash's: the kick off nothing, d2)
      { at: 'contact', f: 1, name: 'eye trail', dur: 10, fn: (P, c, u) => { P.vEyeTrail = 0.6 * (1 - u) ** 2; } },
      { at: 'contact', name: 'afterimages', dur: 24, fn: (P, c, u, k) => VeeMove.dashGhosts(P, c, k) }, // (trail: back 2026-12-07 as at bd9e6982^, movement.js stateDash's, every 0.022 s of the dash)
      { at: 'end', name: 'seams drain', fn: (P) => { P.vEyeTrail = 0; VeeMove.seamDrain(P, 0.7, 8); } },
      { at: 'end', name: 'overshoot', fn: (P, c) => { P.clothImpulse = [c.dx * 2.4, 0, c.dz * 2.4, 9]; P.vCloth = true; } }, // (the hair and hems swing on past her as the dash lets go)
    ],
    // the charged jump's beats (the wind-up between them is continuous: coilGround); the release: the light and the dark on the real clock
    // (with the sound, through the freeze), what was held thrown on the game clock as the freeze lets go
    cjump: [
      { at: 'stage', name: 'stage', fn: (P, c) => { FX.sagP = Math.max(FX.sagP, 0.4); VeeMove.slivers(c.L, P, 3); VeeMove.dent(P, 0.4 + 0.25 * c.st, 0.08 + 0.025 * c.st); } },
      { at: 'full', name: 'lock', fn: (P, c) => { FX.sagP = Math.max(FX.sagP, 0.8); c.L.flare = 0.9; c.L.slHold = 4 / 60; VeeMove.dent(P, 1.8, 0.22); } },
      { at: 'tier', name: 'tier', fn: (P, c) => { FX.sagP = Math.max(FX.sagP, 0.6); VeeMove.slivers(c.L, P, 3); VeeMove.dent(P, 1.8 + 0.6 * c.tier, 0.24 + 0.03 * c.tier); } },
      // the impact frame (a tier reached): the renderer's own (webgpu/fx.js FX.impactFrame: no ink card, a lift of light, the lens pulled in,
      // the colours split, a star), its star cut to 2 frames: at its own ~0.2 s it sat white over her boots to +11 and buried the release (d2).
      // Under the same settings and budget (Ink frames off: nothing; the flash only within flashOK and the Flashes setting)
      { at: 'release', name: 'ink frame', clock: 'real', fn: (P, c) => { if (c.dk > 0) FX.darkHold(c.dk); if (c.tier < 1 || !Settings.get('inkFrames')) return;
        if (FX.flashOK()) FX.screenFlash(0.11, '#ffffff'); FX.zoomBlur(P.x, c.gy + 0.4, P.z, 0.33); FX.chroma = Math.max(FX.chroma, 0.84); FX.star(P.x, c.gy + 0.4, P.z, 0.9, { color: '#ffffff', life: 2 / 60 }); } },
      { at: 'release', name: 'seams drain', fn: (P) => { P.vPull = null; VeeMove.seamDrain(P, 1, 8); } },
      { at: 'release', name: 'scorch', fn: (P, c) => { if (typeof Impact !== 'undefined') Impact.hit(2 + 5 * c.s, 'point', [c.x, c.gy, c.z], [0, 0, 1], { W: 0.16 + 0.2 * c.s, dust: false, cold: true, ttl: 3.5 }); } }, // (her scorch: a shallow cool grey dent, gone in ~3.5 s)
      // the light through the whole web, sized by the charge reached (s: a stage's hold a small web, full the whole): white-hot for 2 frames
      // (the primary), then down to a mid glow so what is thrown at +3..+5 reads over it; drawn from a hand off her boots so her legs stay clear
      { at: 'release', f: 1, clock: 'real', name: 'light through the cracks', fn: (P, c) => { const n0 = FX.list.length; FX.real(() => { const I = c.I, s = c.s;
        for (const f of c.boots) FX.discharge(f[0], c.gy, f[1], Math.round((6 + 2 * I) * (0.5 + 0.5 * s)), (2.2 + 0.6 * I) * s, { life: 0.5, width: 0.04, k: 2.2, rate: 0.014, segs: 4, r0: 0.28, instant: true });
        P.groundCracks(P.x, c.gy, P.z, Math.round((6 + 4 * I) * (0.5 + 0.5 * s)), (1.2 + 0.8 * I) * s, { cold: true, color: '#d8ccbc', width: 0.03, life: 2.4, instant: true });
        if (s > 0.6) P.groundCracks(P.x, c.gy, P.z, 8, (2.2 + 0.6 * I) * 1.15 * s, { cold: true, color: '#d8ccbc', width: 0.034, life: 2.4, instant: true }); });
        const add = FX.list.slice(n0); c.web = add.filter((q) => q.glow); c.cracks = add.filter((q) => q.slash && !q.glow).concat(c.L && c.L.web || []); } },
      { at: 'release', f: 3, clock: 'real', name: 'web cools', dur: 3, fn: (P, c, u, k) => { if (c.web) for (const q of c.web) q.glow *= [0.55, 0.6, 0.75][k]; if (c.cracks) for (const q of c.cracks) q.life *= 0.8; } }, // (the light 2.2 -> ~0.55 and the cracks half-cooled over 3 frames: eased, never a pop; what is thrown reads over them)
      { at: 'release', f: 1, clock: 'real', name: 'key light', dur: 3, fn: (P, c, u, k) => FX.keyLight(c.x, c.gy + 0.15, c.z, [0.9, 0.5, 0.25][k] * (0.4 + 0.6 * c.s), '#ffffff') },
      { at: 'release', f: 2, clock: 'real', name: 'front', fn: (P, c) => FX.ripple(c.x, c.gy + 0.05, c.z, { r0: 0.4, r1: 1.5 + 3.5 * c.s, life: (5 + 5 * c.s) / 60, a: 0.35 + 0.25 * c.s }) },
      { at: 'release', f: 1, name: 'thrown', fn: (P, c) => { // the freeze lets go: what the coil held goes out, the hanging pebbles and the slivers first, biggest
        for (const q of FX.list) if (q.shard && Math.hypot(q.x - c.x, q.z - c.z) < 1.4 && q.y - c.gy < 0.9) { const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz) || 1, v = crand(3, 6); q.vx = dx / d * v; q.vz = dz / d * v; q.vy = crand(2, 4); q.grav = 22; }
        P.clothImpulse = [0, -5, 0, 10]; P.vCloth = true; } },
      { at: 'release', f: 1, name: 'slivers out', dur: 9, fn: (P, c, u) => VeeMove.sliversOut(c.L, P, c, u) },
      { at: 'release', f: 1, name: 'eye trail', dur: 12, fn: (P, c, u) => { P.vEyeTrail = 0.5 * (1 - u) ** 2; P.vEyeGlow = 0.4 * (1 - u); } },
      { at: 'release', f: 2, name: 'chunks', fn: (P, c) => { VeeMove.landFx(P, { I: c.I, hard: false, quiet: true, rel: true }); const I = c.I;
        for (let i = 0; i < 6 + Math.round(8 * I); i++) { const a = rand(0, TAU), r = crand(1.5, 4); FX.shard(P.x + Math.sin(a) * 0.2, c.gy + 0.05, P.z + Math.cos(a) * 0.2, Math.sin(a) * r, crand(4, 8), Math.cos(a) * r, { size: crand(0.04, 0.1), color: cpick(['#25222a', '#3a3640', '#5c5a62']), life: crand(0.7, 1.2), grav: 22 }); } } },
      { at: 'release', f: 3, name: 'chips and ring', fn: (P, c) => { const I = c.I; FX.toonDust(c.x, c.gy, c.z, Math.round(3 + 4 * c.s), { spread: 0, speed: (3 + 2 * I) * (0.5 + 0.5 * c.s), up: 0.5, size: [0.1, 0.18], life: [0.35, 0.55], color: '#8e9298' });
        if (Settings.get('motionFx') > 0) for (let i = 0, n = Math.round(6 + 10 * c.s); i < n; i++) { const a = i / n * TAU + crand(-0.1, 0.1); FX.chips(c.x + Math.sin(a) * 0.4, c.gy, c.z + Math.cos(a) * 0.4, { cold: true, dir: [Math.sin(a), 0.22, Math.cos(a)], n: 1, speed: [6 * (0.5 + 0.5 * c.s), 12 * (0.5 + 0.5 * c.s)], spread: 0.15, size: [0.015, 0.04], hot: 0, streak: 0.5 }); } } },
    ],
    // the sprint charge's beats (the wind-up between them: rushCoil). start: rushHum's start; full: rushLevel (the lock); burn: each rushBurn
    // past full. Each beat: the dark a notch down, the air pinched in, a few slivers, the hair and hems tugged back, the seams pulsed
    rcharge: [
      { at: 'start', name: 'beat 1', fn: (P, c) => { c.L.dkT = 0.1; FX.sagP = Math.max(FX.sagP, 0.3); VeeMove.rushSlivers(c.L, 2); P.clothImpulse = [-Math.sin(P.yaw) * 1.2, -0.8, -Math.cos(P.yaw) * 1.2, 8]; P.vCloth = true; } },
      { at: 'full', name: 'lock', fn: (P, c) => { c.L.dkT = 0.18; c.L.full = true; FX.sagP = Math.max(FX.sagP, 0.7); c.L.flare = 0.9; c.L.slHold = 4 / 60; VeeMove.rushSlivers(c.L, 3); VeeMove.seamFlash(P, 0.035);
        P.clothImpulse = [-Math.sin(P.yaw) * 2, -1.5, -Math.cos(P.yaw) * 2, 10]; P.vCloth = true; } },
      { at: 'burn', name: 'burn', fn: (P, c) => { c.L.dkT = 0.26; FX.sagP = Math.max(FX.sagP, 0.55); c.L.flare = Math.max(c.L.flare, 0.6); VeeMove.rushSlivers(c.L, 3); const S = P.seam; if (S) S.pulse = 1;
        P.clothImpulse = [-Math.sin(P.yaw) * 1.6, -1.2, -Math.cos(P.yaw) * 1.6, 8]; P.vCloth = true; } },
      { at: 'drop', name: 'slivers out', dur: 9, fn: (P, c) => { const sp = Math.hypot(P.vx, P.vz); VeeMove.rushSliverTick(P, c.L, World.groundAt(P.x, P.z, P.y + 0.3), sp > 0.5 ? P.vx / sp : Math.sin(P.yaw), sp > 0.5 ? P.vz / sp : Math.cos(P.yaw), 1 / 60, 3); } },
    ],
    // the ultra sprint's launch, in the charged jump release's order: frame 0 the ink frame (full only) and the seams draining; frame 1 the light
    // through the launch web, whole at once, white for 2 frames then cooling, the key light on her; frame 2 the front running out behind her (all
    // on the real clock, through the 0.07 s freeze); as it lets go the dust wall, the chips and the cloth's whip; left: the cooling web, a cold dent
    ulaunch: [
      { at: 'release', name: 'ink frame', clock: 'real', fn: (P, c) => { if (c.dk > 0) FX.darkHold(c.dk); if (!c.full || !Settings.get('inkFrames')) return;
        if (FX.flashOK()) FX.screenFlash(0.11, '#ffffff'); FX.chroma = Math.max(FX.chroma, 0.84); FX.star(P.x, c.gy + 0.4, P.z, 0.9, { color: '#ffffff', life: 2 / 60 }); } },
      { at: 'release', name: 'seams drain', fn: (P) => { P.vPull = null; P.vEyeGlow = 0; if (P.seam) { P.seam.dump = 0.1; P.seam.dumpR = 13; P.seam.flashT = 0.03; } } }, // (the stored Weight run down her legs into the floor in ~0.1 s)
      { at: 'release', name: 'dent', fn: (P, c) => { if (typeof Impact !== 'undefined') Impact.hit(2 + 4 * c.s, 'point', [c.x, c.gy, c.z], [0, 0, 1], { W: 0.16 + 0.16 * c.s, dust: false, cold: true, ttl: 3.5 }); } },
      { at: 'release', f: 1, clock: 'real', name: 'light through the cracks', fn: (P, c) => { const n0 = FX.list.length; FX.real(() => {
        P.groundCracks(c.x, c.gy, c.z, 4 + Math.round((1.4 + c.c) * 3), 1.4 + c.c, { cold: true, color: '#d8ccbc', width: 0.03, life: 2.4, instant: true });
        for (const f of c.boots) FX.discharge(f[0], c.gy, f[1], Math.round((6 + 2 * c.c) * (0.5 + 0.5 * c.s)), (2.1 + 0.9 * c.c) * c.s, { life: 0.55, width: 0.045, k: 2.4, rate: 0.016, segs: 4, r0: 0.25, instant: true }); });
        const add = FX.list.slice(n0); c.web = add.filter((q) => q.glow); c.cracks = add.filter((q) => q.slash && !q.glow); } },
      { at: 'release', f: 3, clock: 'real', name: 'web cools', dur: 3, fn: (P, c, u, k) => { if (c.web) for (const q of c.web) q.glow *= [0.55, 0.6, 0.75][k]; if (c.cracks) for (const q of c.cracks) q.life *= 0.85; } },
      { at: 'release', f: 1, clock: 'real', name: 'key light', dur: 3, fn: (P, c, u, k) => FX.keyLight(P.x, c.gy + 0.6, P.z, [0.9, 0.5, 0.25][k] * (0.4 + 0.6 * c.s), '#ffffff') },
      { at: 'release', f: 2, clock: 'real', name: 'front', fn: (P, c) => FX.ripple(c.x - c.F0 * 0.6, c.gy + 0.05, c.z - c.F2 * 0.6, { r0: 0.4, r1: 1.5 + 3 * c.s, life: (5 + 5 * c.s) / 60, a: 0.35 + 0.25 * c.s }) },
      { at: 'release', f: 2, name: 'thrown', fn: (P, c) => { // (f 2 on the game clock: the first frame after the freeze)
        FX.toonDust(c.x - c.F0 * 0.5, c.gy, c.z - c.F2 * 0.5, Math.round(3 + 3 * c.s), { dir: [-c.F0, -c.F2], spread: 0.45, speed: 7.5, up: 0.45, size: [0.12, 0.22], life: [0.35, 0.55], color: '#8e9298' }); // (the dust wall: hard grey shapes thrown back, the light showing between them)
        FX.chips(c.x, c.gy, c.z, { cold: true, dir: [-c.F0, 0.35, -c.F2], n: Math.round(6 + 6 * c.s), speed: [6, 14], spread: 0.6, size: [0.016, 0.05], hot: 0, streak: 0.5 });
        if (Settings.get('motionFx') > 0) FX.chips(c.x, c.gy, c.z, { cold: true, dir: [-c.F0, 0.5, -c.F2], n: 6, speed: [4, 9], size: [0.015, 0.045] });
        P.clothImpulse = [-c.F0 * 4.5, 0.5, -c.F2 * 4.5, 24]; P.vCloth = true; } },
      { at: 'release', f: 2, name: 'slivers out', dur: 6, fn: (P, c) => { if (c.L && c.L.sl && c.L.sl.length) VeeMove.rushSliverTick(P, c.L, c.gy, c.F0, c.F2, 1 / 60, 6); } },
    ],
  },
  // the dent under her coil: a shallow cold pock in the slab, a step deeper on each beat (the marks stack), gone with the scorch
  dent(P, E, W) { if (typeof Impact === 'undefined') return; const gy = World.groundAt(P.x, P.z, P.y + 0.3); Impact.hit(E, 'point', [P.x, gy, P.z], [0, 0, 1], { W, dust: false, cold: true, ttl: 4 }); },
  // the coil's slivers: hard-edged grey dust 0.3-0.6 m long sliding IN along the cracks to her boots, a few at a time (n: born now)
  slivers(L, P, n) { if (!L) return; const sl = L.sl || (L.sl = []), R = (0.35 + 0.28 * Math.max(2, L.stage || 0)) * 0.95 + 0.3;
    for (let i = 0; i < n && sl.length < 9; i++) { const a = crand(0, TAU), r = R * crand(0.85, 1.1); sl.push({ a, r, len: crand(0.3, 0.6), v: r / crand(0.5, 0.75) }); } },
  sliverTick(L, P, x, gy, z, dt) { const sl = L.sl; if (!sl) return; const hold = (L.slHold || 0) > 0; if (hold) L.slHold -= dt;
    for (let i = sl.length - 1; i >= 0; i--) { const q = sl[i]; if (!hold) { q.r -= q.v * dt; if (q.r <= 0.14) { q.len -= q.v * dt; q.r = 0.14; } } if (q.len <= 0.04) { sl.splice(i, 1); continue; }
      const sa = Math.sin(q.a), ca = Math.cos(q.a), h = FX.slashLine(x + sa * q.r, gy + 0.018, z + ca * q.r, x + sa * (q.r + q.len), gy + 0.018, z + ca * (q.r + q.len), { color: '#ffffff', width: 0.06, life: 0.02, instant: true, cold: true }); h.glow = 0.9; } }, // (paler and wider than a crack, d2)
  sliversOut(L, P, c, u) { const sl = L && L.sl; if (!sl) return; const k = 1 - u;
    for (const q of sl) { q.r += (2 + 10 * k) / 60; const sa = Math.sin(q.a), ca = Math.cos(q.a); if (k > 0.05) { const h = FX.slashLine(c.x + sa * q.r, c.gy + 0.018, c.z + ca * q.r, c.x + sa * (q.r + q.len * k), c.gy + 0.018, c.z + ca * (q.r + q.len * k), { color: '#ffffff', width: 0.06 * (0.4 + 0.6 * k), life: 0.02, instant: true, cold: true }); h.glow = 0.9 * k; } }
    if (u >= 1) sl.length = 0; },
  dash(P, p, m) {
    m.dashSeenT = P.time; // (a dash's last frame: the sprint's catch out of it, driveLive)
    const u = clamp01(P.stateT / 0.05), w = Ease.outCubic(u);
    if (!m.dashIn) { m.dashIn = true; m.seamPrev = null; m.dashAir = !P.onGround; if (P === Player && P.J) { m.dashCtx = this.dashCtx(P); this.cue(P, m.dashAir ? 'airDash' : 'dash', 'contact', m.dashCtx); } else this.seamFlash(P, 0.045); }
    // (the lit seams' light left behind for the dash's first ~8 frames, eased out over the last 3 (d2: it chopped off at +9); the air dash's too,
    // along its line (2026-12-07, the hub: its trail))
    this.seamStreak(P, m, P.stateT < 0.155 && (P.onGround || (P === Player && m.dashAir)), 1 - sstep(0.1, 0.155, P.stateT));
    if (P.backstep) this.mixPose(p, { hy: -0.12, hz: 0.04, lean: -d2r(18), yaw: -d2r(14), cYaw: d2r(14), hdP: d2r(12), fRx: 0.12, fRz: 0.26, fRy: 0.05, fLx: -0.13, fLz: -0.1, fLy: 0.06, tR: -0.2, tL: 0.4, rR: 0.36, aR: d2r(40), yR: -0.32, rL: 0.34, aL: -d2r(40), yL: -0.3, grip: 0 }, w);
    else {
      this.mixPose(p, {
        hy: -0.11, hz: 0.08, lean: d2r(40), roll: -d2r(4), yaw: d2r(10), cYaw: -d2r(8), hdP: -d2r(16),
        fRx: 0.11, fRz: 0.36, fRy: 0.28, tR: 0.12, kR: d2r(6), // the front thigh up, level
        fLx: -0.1, fLz: -0.56, fLy: 0.11, tL: 0.8, // the back leg straight behind, the toes pointed
        rR: 0.38, aR: d2r(148), yR: -0.27, eR: d2r(14), // the sword arm thrown back and high
        rL: 0.24, aL: -d2r(14), yL: -0.22, eL: 0, grip: 0, // the free arm forward, bent
      }, w);
      if (P.vGrip === VG.REV) this.mixPose(p, { bY: d2r(162), bP: d2r(30), bR: d2r(90) }, w);
      else if (P.vGrip === VG.FWD) this.mixPose(p, { bY: d2r(178), bP: d2r(36) }, w);
      else { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, w * 0.6); }
    }
  },

  // the dive, the coil (2026-10-10, the user: "she's still too much "standing" for a dive ... I expected it to be more a crouch down preparing to
  // impale the earth"; the coil the pass's pick of three, live 2026-10-17, the stoop and the kneel gone with the row): curled over the blade,
  // the knees tucked to her chest, both hands on the hilt at her chest, the point straight down under her. No squash anywhere (§7)
  dive(P, p, m, v) {
    const k = clamp01(-P.vy / 40), sh = Math.sin(P.time * 47) * 0.012 * k;
    const coil = { hy: 0.06 + 0.025 * k, lean: d2r(34 + 7 * k), roll: -d2r(5), yaw: -d2r(10), cYaw: d2r(10), hdP: d2r(18), hdY: 0, rR: 0.2, aR: 0, yR: -0.24 + sh, bY: 0, bP: d2r(-88), bR: 0, grip: 1,
      fRx: 0.16, fRz: 0.2, fRy: 0.48 + 0.04 * k, tR: 0.45, fLx: -0.17, fLz: -0.12, fLy: 0.3 + 0.04 * k, tL: 0.85, kR: d2r(20), kL: -d2r(20) };
    this.mixPose(p, coil, Ease.outCubic(clamp01(P.stateT / 0.1)));
  },

  // ── the charge's load, round 7 DRAFTS (2026-12-08; the director, four times: the charge must look like a body storing an inhuman amount
  // of force that grows as Weight is poured in). Dev only, Shipped the default: Try options → Charge load. Three ways the body loads over
  // the hold, each a ratchet on the charge's own stages and on every Weight tier (2-3 frames punched down and back, 1-2 of rebound, then a
  // taut creep; on full and on each tier a 3-frame over-compress held 1 frame), each tier lower, wider and more wound with diminishing
  // steps and a floor on the hips. The head and gaze locked on the line, no tremor; the tremor small and fast on the shoulders, knees and
  // hands; the planted toes still. A Coil: the torso an arrow along the line, hips back and down, the back flat, the free hand clawing for
  // the floor (jump) or reaching back (sprint). B Catapult: no hand down, a wide staggered base, the hips over the rear heel, the chest
  // counter-twisted against the pelvis, the saya clamped and the other arm cocked back. C Pounce: a low three-point (jump) or four-point
  // (sprint) set, the hips low and back, the rear leg a loaded Z, the chest up at the target, the elbows bent
  // (E: just pressed, F: full, W: Weight tier 3; past it on toward W + 29% of the F-W step at most)
  CL: {
    jump: {
      coil: { E: { hy: -0.3, hz: -0.03, lean: 36, cLean: -6, yaw: -10, cYaw: 10, roll: -2, fRx: 0.16, fRz: 0.3, fLx: -0.14, fLz: -0.48, tR: 0.08, tL: 0.6, fRa: 8, fLa: -10, kR: 12, kL: -14 },
        F: { hy: -0.48, hz: -0.11, lean: 64, cLean: -9, kR: 20, kL: -24, tR: 0.12, tL: 0.85 },
        W: { hy: -0.58, hz: -0.15, lean: 80, cLean: -11, kR: 27, kL: -31, tR: 0.3, tL: 0.92 } },
      catapult: { E: { hy: -0.3, hz: -0.06, lean: 24, cLean: -5, yaw: -12, cYaw: 16, roll: -2, fRx: 0.22, fRz: 0.34, fLx: -0.2, fLz: -0.56, tR: 0.05, tL: 0.65, fRa: 10, fLa: -14, kR: 16, kL: -18 },
        F: { hy: -0.48, hz: -0.13, lean: 50, cLean: -8, yaw: -14, cYaw: 22, kR: 22, kL: -24, tL: 0.85 },
        W: { hy: -0.57, hz: -0.17, lean: 62, cLean: -10, yaw: -16, cYaw: 30, kR: 28, kL: -30, tR: 0.22, tL: 0.98 } },
      pounce: { E: { hy: -0.36, hz: -0.08, lean: 52, cLean: -4, yaw: -8, cYaw: 8, roll: -2, fRx: 0.17, fRz: 0.16, fLx: -0.14, fLz: -0.42, tR: 0.1, tL: 0.8, fRa: 8, fLa: -12, kR: 16, kL: -18 },
        F: { hy: -0.54, hz: -0.15, lean: 84, cLean: -4, kR: 24, kL: -27, tL: 0.92 },
        W: { hy: -0.6, hz: -0.18, lean: 86, cLean: -4, kR: 30, kL: -33, tR: 0.25, tL: 0.98 } },
    },
    rush: {
      coil: { E: { hy: -0.3, hz: -0.03, lean: 36, cLean: -6, yaw: -8, cYaw: 8, roll: -2, fRx: 0.13, fRz: 0.26, fLx: -0.13, fLz: -0.5, tR: 0.15, tL: 0.8, fRa: 6, fLa: -8, kR: 8, kL: -10 },
        F: { hy: -0.45, hz: -0.11, lean: 52, cLean: -10, kR: 14, kL: -16, tL: 0.92 },
        W: { hy: -0.56, hz: -0.16, lean: 68, cLean: -12, kR: 22, kL: -24, tR: 0.3, tL: 0.98 } },
      catapult: { E: { hy: -0.3, hz: -0.06, lean: 30, cLean: -5, yaw: -12, cYaw: 16, roll: -2, fRx: 0.2, fRz: 0.3, fLx: -0.18, fLz: -0.48, tR: 0.1, tL: 0.75, fRa: 10, fLa: -14, kR: 14, kL: -16 },
        F: { hy: -0.47, hz: -0.13, lean: 46, cLean: -9, yaw: -14, cYaw: 22, kR: 20, kL: -22, tL: 0.9 },
        W: { hy: -0.57, hz: -0.18, lean: 62, cLean: -12, yaw: -16, cYaw: 30, kR: 28, kL: -30, tR: 0.28, tL: 0.98 } },
      pounce: { E: { hy: -0.36, hz: -0.06, lean: 54, cLean: -4, yaw: -6, cYaw: 6, roll: -2, fRx: 0.14, fRz: 0.2, fLx: -0.13, fLz: -0.5, tR: 0.15, tL: 0.88, fRa: 6, fLa: -8, kR: 12, kL: -14 },
        F: { hy: -0.54, hz: -0.14, lean: 84, cLean: -4, kR: 20, kL: -22, tL: 0.95 },
        W: { hy: -0.6, hz: -0.17, lean: 88, cLean: -4, kR: 27, kL: -29, tR: 0.3, tL: 0.98 } },
    },
    hyMin: -0.62, // (the floor on the hips, any tier)
    toe: 0.212,
  },
  clDraft() { const v = typeof Variant !== 'undefined' && Variant.defs.chargeLoad ? Variant.get('chargeLoad') : 'shipped'; return this.CL.jump[v] ? v : null; },
  // a tier's place past full: 1 at tier 3, diminishing, never past 1.29
  clTierK(n) { return n <= 0 ? 0 : (1 - Math.pow(0.62, n)) / (1 - Math.pow(0.62, 3)); },
  // the ratchet's shape on one notch (f: frames since it): 0 -> 1 of the step, with the punch, the rebound and the creep
  clStep(f, big) {
    if (big) { if (f < 3) return 1.3 * f / 3; if (f < 4) return 1.3; if (f < 6) return 1.3 - 0.5 * (f - 4) / 2; if (f < 24) return 0.8 + 0.2 * Ease.inOutSine((f - 6) / 18); return 1; }
    if (f < 3) return Ease.outQuad(f / 3); if (f < 5) return 1 - 0.25 * (f - 3) / 2; if (f < 23) return 0.75 + 0.25 * Ease.inOutSine((f - 5) / 18); return 1;
  },
  // the load shown: R holds the notch in flight ({a, b, t0, big}); target: the stage's (or tier's) load; creep: a slow taut sink on top
  clLoad(R, target, big, t) {
    const f = (t - R.t0) * 60, cur = R.a + (R.b - R.a) * this.clStep(f, R.big) + R.cr * Math.min(1, (t - R.t0) / 1.2);
    if (target !== R.b) { R.a = cur; R.b = target; R.t0 = t; R.big = big; R.cr = 0.035; R.n = (R.n || 0) + 1; R.nAt = t; return R.a; }
    return cur;
  },
  // the pose at load lam (0 just pressed, 1 full, 1 + clTierK(tier) past it)
  clPose(move, draft, lam, out) {
    const T = this.CL[move][draft], b = clamp01(lam), q = Math.max(0, lam - 1), E = T.E, F = T.F, W = T.W;
    for (const k in E) { const e = E[k], f = F[k] ?? e, w = W[k] ?? f, v = e + (f - e) * b + (w - f) * q; out[k] = CL_LIN.has(k) ? v : d2r(v); }
    out.hy = Math.max(this.CL.hyMin, out.hy); out.hdY = out.yaw + out.cYaw; // (the face back on the line over the hips' and chest's turn: the head's turn is the other way round, rig.js dirIn)
    // a heel lifting rolls the boot about its toe (dress.js boot: pitched about the foot's point, then set down on its lowest tread): the
    // foot's point carried on and up so the planted toe stays where it was set and the shin still meets the boot (toe: the toe's reach, m)
    const L = this.CL.toe;
    for (const k of ['R', 'L']) { const t0 = Math.max(0, E['t' + k]), t = Math.max(0, out['t' + k]), d = L * (Math.cos(t0) - Math.cos(t)), fa = out['f' + k + 'a'] || 0;
      const hx = Math.sin(fa) + (k === 'R' ? 0.12 : -0.12), hz = Math.cos(fa), hl = Math.hypot(hx, hz); // (along the boot's own heading, its toe-out too: dress.js boot)
      out['f' + k + 'x'] += d * hx / hl; out['f' + k + 'z'] += d * hz / hl; out['f' + k + 'y'] = L * Math.sin(t); }
    // the head: upright over the lean, the chin a touch down, the gaze up the line (jump: up and ahead; sprint: down the runway)
    // the head: the rig points it from the neck between the chest's line and level ahead by hdP, and the face takes 0.6 of it (rig.js
    // solveRig): -30° keeps the head carried up over the neck as she folds and the eyes ~18° up the jump's line; -10° for the sprint, the
    // head out ahead of the neck and the eyes level down the runway
    out.hdP = -d2r(move === 'jump' ? 30 : 10);
    return out;
  },
  // the tremor: value noise, rate and size up with the load (shoulders, knees, hands, m / rad); never the head, the pelvis or a planted hand
  clTremor(p, t, lam, plantR, plantL) {
    const A = sstep(0.35, 1, lam) * (1 + 0.35 * Math.max(0, lam - 1)), f = 18 + 8 * clamp01(lam - 1); if (A <= 0) return;
    const n = (s) => 0.62 * vnz(t, f, s) + 0.38 * vnz(t, f * 1.45, s + 7);
    p.sR = (p.sR || 0) + 0.0022 * A * n(11); p.sL = (p.sL || 0) + 0.0022 * A * n(12);
    p.kR += d2r(0.55) * A * n(13); p.kL += d2r(0.55) * A * n(14);
    if (!plantR) { p.yR += 0.0022 * A * n(15); p.rR += 0.0016 * A * n(16); }
    if (!plantL) { p.yL += 0.0022 * A * n(17); p.rL += 0.0016 * A * n(18); }
  },
  // the hair and cloth on a notch: thrown up and out for 2-3 frames, then pulled in tighter than before (the shipped pull scaled)
  clCloth(P, R, t, lam) {
    if (P !== Player) return; const since = t - (R.nAt ?? -9);
    if (R.n && R.n !== R.nFired) { R.nFired = R.n; const big = R.big, k = big ? 3.2 : 2; P.clothImpulse = [-Math.sin(P.yaw) * k * 0.6, k, -Math.cos(P.yaw) * k * 0.6, big ? 16 : 20]; }
    const V = P.vPull; if (!V) return; const tight = 1 + 0.25 * Math.max(0, lam - 1) + (since > 0.05 && since < 0.4 ? 0.5 * (1 - (since - 0.05) / 0.35) : 0), loose = since < 0.05 ? 0.3 : 1;
    V.g *= tight * loose; V.k *= tight * loose; if (V.pin) V.pin *= tight;
  },
  // the arms of each draft (b: the base load 0-1, q: past full, w: the weight in, gy: the floor); returns [right planted, left planted]
  clArms(P, p, m, move, draft, b, q, w, gy) {
    if (!P.J) return [false, false]; const F0 = Math.sin(P.yaw), F2 = Math.cos(P.yaw), R0 = -Math.cos(P.yaw), R2 = Math.sin(P.yaw), sh = P.vGrip === VG.SHEATH, rev = P.vGrip === VG.REV;
    const saya = () => { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, w); this.elbowTo(P, p, 'L', VE_PIN, w); };
    const plant = (side, fw, rt, el, k = 1) => { const sg = side === 'R' ? 1 : -1; this.mixPose(p, { ['r' + side]: 0.3, ['a' + side]: sg * d2r(22), ['y' + side]: -0.3 }, w); this.handTo(P, p, side, P.x + F0 * fw + R0 * rt, gy + 0.09, P.z + F2 * fw + R2 * rt, w * k); this.elbowTo(P, p, side, el, w); };
    const blade = (o) => this.mixPose(p, o, w);
    let pR = false, pL = false;
    if (draft === 'coil') {
      if (sh) { // the right hand clawing down for the floor beside the front boot, the elbow bent out and back; the saya clamped
        if (move === 'jump') this.mixPose(p, { rR: 0.3 + 0.02 * b, aR: d2r(30 - 6 * b), yR: -0.36 - 0.03 * b - 0.02 * q }, w); // (low by the front knee, clawing for the floor, the elbow bent)
        else this.mixPose(p, { rR: 0.36 + 0.06 * b, aR: d2r(150 + 12 * b + 6 * q), yR: -0.42 + 0.1 * b + 0.05 * q }, w); // (sprint: reaching back along the line)
        this.elbowTo(P, p, 'R', [0.6, 0.2, -0.8], w); saya(); p.grip = 0;
      } else { // drawn: the free left clawing down, the sword arm laid back along the line, the blade straight back off the floor
        if (move === 'jump') this.mixPose(p, { rL: 0.3 + 0.02 * b, aL: -d2r(30 - 6 * b), yL: -0.36 - 0.03 * b - 0.02 * q }, w);
        else this.mixPose(p, { rL: 0.34 + 0.06 * b, aL: -d2r(140 + 12 * b + 6 * q), yL: -0.42 + 0.1 * b + 0.05 * q }, w);
        this.elbowTo(P, p, 'L', [-0.5, 0.3, -1], w);
        blade({ rR: 0.42, aR: d2r(150 + 10 * b), yR: -0.3 + 0.08 * b, eR: d2r(18), bY: d2r(rev ? 182 : 168), bP: d2r(rev ? 50 : 18 + 10 * b), bR: d2r(90), grip: 0 }); // (the point raised as she folds: level, it ran through the rear thigh)
      }
    } else if (draft === 'catapult') {
      if (sh) { // the saya clamped at the hip; the right arm cocked back high behind the ribs, the fist coiled, winding further with the load
        saya(); this.mixPose(p, { rR: 0.22 + 0.04 * b, aR: d2r(150 + 14 * b + 6 * q), yR: -0.4 + 0.05 * b + 0.03 * q, grip: 0 }, w); this.elbowTo(P, p, 'R', [0.35, 0.15, -1], w); // (the fist back by the hip, the elbow driven back)
      } else { // drawn: the sword arm swept back wide along the launch line, the free arm cocked across under the ribs
        blade({ rR: 0.46 + 0.04 * b, aR: d2r(150 + 14 * b + 6 * q), yR: -0.3 + 0.08 * b, eR: d2r(10), bY: d2r(rev ? 186 : 176), bP: d2r(rev ? 40 : 2), bR: d2r(90), grip: 0 });
        this.mixPose(p, { rL: 0.2, aL: d2r(18 - 10 * b), yL: -0.34 + 0.04 * b }, w); this.elbowTo(P, p, 'L', [-0.4, -0.2, -1], w);
      }
    } else { // pounce: the hand(s) planted ahead under the chest, the elbows bent (jump: the right; sprint: both, drawn the free left)
      const fw = 0.36, rt = 0.18, k = m.clPk = (m.clPk || 0) + (sstep(0.15, 0.6, b) - (m.clPk || 0)) * 0.12; // (the hands come down from a cocked claw onto the floor as she drops into it, over ~0.3 s)
      if (sh) { plant('R', fw, rt, [0.9, 0.1, -0.4], k); pR = k > 0.99; if (move === 'rush') { plant('L', fw, -rt, [-0.9, 0.1, -0.4], k); pL = k > 0.99; } else saya(); p.grip = 0; }
      else { plant('L', fw, -rt, [-0.9, 0.1, -0.4], k); pL = k > 0.99; blade({ rR: 0.42, aR: d2r(140 + 10 * b), yR: -0.32 + 0.05 * b, eR: d2r(18), bY: d2r(rev ? 182 : 168), bP: d2r(rev ? 50 : 8), bR: d2r(90), grip: 0 }); }
    }
    return [pR, pL];
  },
  // the draft's whole body on the charge (move: 'jump' or 'rush'; c: the charge 0-1; tier: Weight tiers past full; st: the stage, from the
  // shipped thresholds; full: the charge topped out)
  clBody(P, p, m, move, draft, c, tier, st, nSt, t) {
    const R = m.clR || (m.clR = { a: 0, b: 0, t0: t, big: false, cr: 0, n: 0, t: t });
    const full = c >= 1, target = (full ? 1 : st / nSt * 0.9) + this.clTierK(tier), big = (full && R.b < 1) || (tier > 0 && target > R.b && R.b >= 1);
    const lam = this.clLoad(R, target, big, t), b = clamp01(lam), q = Math.max(0, lam - 1);
    const w = m.clW = Ease.outCubic(clamp01((t - R.t) / 0.1)), lift = 0.035 * Math.sin(Math.PI * w); // (into the set over 6 frames, the feet lifted and put down)
    const S = this.clPose(move, draft, lam, m.clS || (m.clS = {})); S.fRy += lift; S.fLy += lift * 0.7;
    this.mixPose(p, S, w); p.sq = lerp(p.sq ?? 1, 1, w); // (the crouch's decorative squash (rig.js, about her root) off: it slid the planted toes 1-2 cm as the charge grew)
    const gy = World.groundAt(P.x, P.z, P.y + 0.3), [pR, pL] = this.clArms(P, p, m, move, draft, b, q, w, gy);
    this.clTremor(p, t, lam, pR, pL); this.clCloth(P, R, t, lam);
    m.clLam = lam; m.clSnap = m.clSnap || {}; for (const k of COIL_KEYS) if (typeof p[k] === 'number') m.clSnap[k] = p[k]; m.clSnapT = t; m.clMove = move;
  },
  // out of the hold: the hold's last pose let go over 3 frames under whatever comes next (pose only; the launch's speed, camera, effects
  // and sound as they are). The jump's own release carry (coilSnap) runs as well
  clCarry(P, p, m, t) {
    if (!m.clSnapT || m.clMove !== 'rush') return; const u = (t - m.clSnapT) * 60; if (u > 3.5) { m.clSnapT = 0; return; }
    this.mixNear(p, m.clSnap, this.clCarryW(m, t));
  },
  clCarryW(m, t) { if (!m.clSnapT || m.clMove !== 'rush') return 0; const u = (t - m.clSnapT) * 60; return u > 3.5 ? 0 : 1 - Ease.inQuad(clamp01((u - 0.5) / 3)); },
  clEnd(m) { m.clR = null; m.clW = 0; m.clLam = 0; m.clPk = 0; },
  // Pitou's coil (§7): a deep squat, the knees wide and high, the free hand flat on the roof between her feet, the head low; the blade's point
  // stabbed into the roof beside her (forward or reversed); deeper with the charge, trembling with it
  coil(P, p, m, t, dt) {
    if (P === Player) { m.coilL = m.coilL || { stage: 0 }; this.coilGround(P, m, Math.min(1, (P.jumpCharge || 0) + (P.jumpTier || 0) * 0.3), m.coilL, dt); }
    const c = Math.max(P.jumpCharge || 0, 0) + Math.min(3, P.jumpTier || 0) * 0.12, w = 0.6 + 0.4 * clamp01(c * 2);
    // (System E round 2, Neon's Pitou test: "a polite deep squat" frozen from f64: never plateauing. The load keeps sinking her across the
    // whole hold: the charge, then the time held at full. 0-40% a fast drop into a sprinter's coil (hips ~0.6 m, 45°, the feet staggered);
    // to 85% on down to hips ~0.38 m, the torso pressed over the front thigh (~68°), the right fingertips planted (drawn: the free left);
    // past 85% the overload: the weight 10 cm forward onto the balls of her feet, the heels lifting, the head snapped up. Under it a heavy
    // 1.75 Hz breath heave, and over 80% a jagged 2-3 cm shudder; the back's Weight seams flare with it (dress.js coilGlow))
    m.coilW = damp(m.coilW ?? 0, w, 18, dt); m.coilHeld = (m.coilHeld || 0) + (c >= 1 ? dt : 0);
    const cc = clamp01(c), ld = clamp01(0.82 * Ease.outQuad(cc) + 0.18 * sstep(0, 0.35, m.coilHeld)), ov = sstep(0.85, 1, cc) * (0.5 + 0.5 * sstep(0, 0.25, m.coilHeld));
    m.coilK = ld; P.coilGlow = ld * (0.45 + 0.55 * ov) * (0.85 + 0.15 * Math.sin(t * 11));
    // (round 3, Neon: past 80% the log showed 0.0 mm side to side and no rumble: the "jagged" shudder was three sines at 1.4-3.8 Hz, a slow
    // sway. Now value noise at 17-19 Hz and ~30 Hz, side to side and up and down, growing as she holds: the shoulders ~2 cm, the camera
    // ±1.5 cm; the heave a hard 1.75 Hz pulse (the shoulders crushed down ~4-5 cm and let up), not a breath; the seams flaring with the
    // load and a one-frame flash as it tops out (dress.js coilGlow, coilFlash))
    const b0 = Math.sin(t * TAU * 1.75), br = Math.sign(b0) * Math.pow(Math.abs(b0), 0.55), sh = sstep(0.8, 1, cc) * (0.65 + 0.35 * sstep(0, 0.4, m.coilHeld));
    const jx = (0.62 * vnz(t, 19, 1) + 0.38 * vnz(t, 31, 2)) * sh, jy = (0.62 * vnz(t, 17, 3) + 0.38 * vnz(t, 29, 4)) * sh, jag = jy;
    m.coilRum = jy; m.coilRumX = jx;
    if (cc >= 1 && !m.coilFlashed) { m.coilFlashed = true; P.coilFlash = 1; } else if (P.coilFlash) P.coilFlash = Math.max(0, P.coilFlash - dt * 30);
    P.coilGlow = Math.min(1.6, P.coilGlow * (1 + 0.6 * sh) + 0.25 * sh * Math.abs(jx));
    const dr = this.clDraft(); // (round 7 drafts: the body only; the ground, light, camera and sound above and below as shipped)
    if (dr) { const jc = P.jumpCharge || 0; this.clBody(P, p, m, 'jump', dr, jc, P.jumpTier || 0, jc >= 0.95 ? 5 : jc >= 0.8 ? 4 : jc >= 0.6 ? 3 : jc >= 0.4 ? 2 : jc >= 0.2 ? 1 : 0, 5, t); if (P === Player) Sound.coilStrain(dt, ld * (0.6 + 0.4 * cc)); return; }
    this.mixPose(p, { hy: -0.4 - 0.28 * ld + 0.022 * ld * br + 0.03 * jag, hx: 0.02 * jx, hz: 0.04 + 0.1 * ov, lean: d2r(40 + 30 * ld) + d2r(2.5) * ld * br, cLean: (p.cLean || 0) + d2r(6 + 6 * ld) + d2r(3.5) * ld * br, yaw: -d2r(10), cYaw: d2r(8) - d2r(4.5) * jx, roll: -d2r(3) + d2r(4) * jy,
      hdP: d2r(4 + 16 * ld) - d2r(44) * ov, hdY: 0,
      fRx: 0.15, fRz: 0.3, fLx: -0.13, fLz: -0.34 - 0.04 * ld, fRa: d2r(8), fLa: -d2r(10), kR: d2r(14 + 12 * ld), kL: -d2r(16 + 20 * ld), tR: 0.15 + 0.45 * ov, tL: 0.7 + 0.25 * ov }, m.coilW);
    if (P.J) {
      const F0 = Math.sin(P.yaw), F2 = Math.cos(P.yaw), R0 = -Math.cos(P.yaw), R2 = Math.sin(P.yaw), gy = World.groundAt(P.x, P.z, P.y + 0.3), hk = m.coilW * sstep(0.05, 0.45, ld); // (the hand clawing down, then planted)
      const fw = 0.42 + 0.06 * ov;
      if (P.vGrip === VG.SHEATH) { // the right's fingertips on the roof ahead of the front boot, the left clamping the saya
        this.handTo(P, p, 'R', P.x + F0 * fw + R0 * 0.12, gy + 0.03, P.z + F2 * fw + R2 * 0.12, hk); p.grip = 0;
        this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, m.coilW); this.elbowTo(P, p, 'L', VE_PIN, m.coilW);
      } else { // (round 2, Neon: forward along the roof the blade ran through her right shin: the free left on the roof, the sword arm swept
        // back and out, the katana carried back-right off the floor and clear of her legs, her run's line)
        this.handTo(P, p, 'L', P.x + F0 * fw - R0 * 0.1, gy + 0.03, P.z + F2 * fw - R2 * 0.1, hk); p.grip = 0;
        if (P.vGrip === VG.REV) this.mixPose(p, { rR: 0.4, aR: d2r(140), yR: -0.3, eR: d2r(18), bY: d2r(182), bP: d2r(60), bR: d2r(90) }, m.coilW);
        else this.mixPose(p, { rR: 0.42, aR: d2r(140), yR: -0.22, eR: d2r(18), bY: d2r(150), bP: d2r(10), bR: d2r(90) }, m.coilW);
      }
    }
    if (P === Player) Sound.coilStrain(dt, ld * (0.6 + 0.4 * cc));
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
  transition(P, p, m) {
    const T = m.tr, u = clamp01(T.u);
    if (T.how === 'flip') {
      const sp = Ease.inOutSine(u), w = Math.sin(Math.PI * u);
      p.bP = lerp(p.bP, p.bP + (T.to === VG.REV ? -TAU : TAU) * sp, 1); p.rR = lerp(p.rR, 0.38, w); p.aR = lerp(p.aR, d2r(84), w); p.yR = lerp(p.yR, -0.2, w); p.grip = lerp(p.grip, 0, w); // (out at her side, above the hip: the spin clears her legs)
    }
  },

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

  // ── the standing charge (§5, settled 2026-10-09: "I love the idea of back-dash transitioning into a sprint charge, it's AWESOME!") ──
  // Standing, Shift is the backstep, the dodge, on the press as ever (a tap never waits); held past it, the backstep becomes the load: she skids
  // back and sinks into the blocks (the anticipation the opposite way), the pressure builds in her legs, the ground gives; let go and she bursts
  // forward into the same charged sprint (the same charge, the same Weight poured past full, the same break: movement.js launchRush).
  load(P, m, dt) {
    if (!m.loadL && P.state === 'dash' && P.backstep && P.onGround && Input.held('dash') && P.stateT >= 0.12) { m.loadL = { t: 0, c: 0, stage: 0, burn: 0 }; P.state = 'free'; P.stateT = 0; }
    const L = m.loadL; if (!L) return;
    if (!Input.held('dash') || P.state !== 'free' || !P.onGround) { // let go: the burst (a charge that never built is just the step back it was)
      const c = L.c; m.loadL = null; P.rushCharge = 0;
      if (P.state === 'free' && P.onGround && c > 0.12) { P.sprint = true; P.walkToggle = false; P.lostT = 0; P.launchRush(P.worldMove(Input.stick()), c); } // (launchRush fires the burst, once)
      return;
    }
    L.t += dt; P.vx *= Math.exp(-14 * dt); P.vz *= Math.exp(-14 * dt);
    if (L.t > 0.08) {
      if (L.c < 1) { L.c = Math.min(1, L.c + dt * Combat.chargeRate() / MV.RUSH_CHARGE); if (L.c >= 1) Sound.say('rushLevel', { L: 1 }); }
      else if (Combat.debt > 0) { L.burn += dt * Combat.chargeRate(); if (L.burn >= MV.RUSH_BURN_T) { L.burn = 0; Combat.debt--; P.rushBonus += MV.RUSH_GAIN; Sound.rushBurn(P.rushBonus); this.crack(P, 1.4); } }
    }
    P.rushCharge = L.c; Sound.rushHum(L.c, P.rushBonus);
    this.pressure(P, m, L.c, L, dt);
  },
  // the launch out of the blocks, made explosive (2026-10-10, the user: "the actual launch from it isn't as explosive"): the roof breaks under the
  // push, a ring of air off her, the camera punched in, an afterimage left in the blocks; her first step a full-length drive (pose: m.burst)
  burst(P, m, c) {
    m.burst = { t: 0, c }; const k = Settings.get('motionFx') || 0, gy = World.groundAt(P.x, P.z, P.y + 0.3), F0 = Math.sin(P.yaw), F2 = Math.cos(P.yaw);
    // (harder, 2026-11-04, FB-1221: "her exploding into a higher speed also feels a bit weaker": unchanged since 2026-10-10, it read weaker beside
    // the rest; the punch in and the kick back up by half, the frame's jolt (Cam's heavy-hit jolt), the speed lines out of where she's headed)
    // (2026-12-07, the director: the jump charge's effects "incredible", the sprint charge's "meh": the launch in the jump release's order, cue
    // sheet SHEETS.ulaunch: the ink frame and the seams draining, the light through the web whole, the key light, the front out behind her on the
    // real clock through the freeze; the thrown matter and the cloth's whip as it lets go; the restored ribbons, air lines, smear and echoes the
    // trail; the cooling web and a cold dent left. The camera's punch, kick and jolt where they were)
    const L = m.rcL || {}; m.rcL = null;
    this.cue(P, 'ulaunch', 'release', { c, full: c >= 0.999 || !!L.full, s: 0.3 + 0.7 * c, x: P.x, z: P.z, gy, F0, F2, L, dk: L.dk || 0, boots: P.J ? [[P.J.ftR.x, P.J.ftR.z], [P.J.ftL.x, P.J.ftL.z]] : [[P.x, P.z]] });
    Cam.punchZoom(-0.1 - 0.06 * c); Cam.kickDir(-F0, 0, -F2, 0.8 + 0.7 * c); Cam.addTrauma(0.15 + 0.1 * c);
    if (k > 0) FX.ghost(P, '#e8f2ff', 0.5, 0.3);
    Sound.say('rushBurst', { k: c });
  },
  // ── the sprint charge (hold dash at a sprint) in the charged jump's language (2026-12-07; the director: the jump charge "incredible", this
  // one "meh"): the same parts, a beat on each of its own sound's (rushHum's start, rushLevel at full, each rushBurn past it: SHEETS.rcharge),
  // and between them the wind-up driven by the charge (rushCoil, each frame of the hold: movement.js chargeCrackle)
  rushCtx(P) { const m = this.st(P); return { L: m.rcL || (m.rcL = { dk: 0, dkT: 0, sl: [], flare: 0 }) }; },
  rushCoil(P, dt) {
    if (P !== Player || !P.J || !(Settings.get('motionFx') > 0)) return; const m = this.st(P), L = m.rcL || (m.rcL = { dk: 0, dkT: 0, sl: [], flare: 0 }), c = clamp01(P.rushCharge || 0);
    const gy = World.groundAt(P.x, P.z, P.y + 0.3), sp = Math.hypot(P.vx, P.vz), fx = sp > 0.5 ? P.vx / sp : Math.sin(P.yaw), fz = sp > 0.5 ? P.vz / sp : Math.cos(P.yaw);
    // the dark a notch down on each beat (0.10 / 0.18 / 0.26: she is moving, the ceiling under the jump's), eased between
    L.dk += (L.dkT - L.dk) * (1 - Math.exp(-dt * (L.dkT > L.dk ? 30 : 8))); FX.darkHold(L.dk);
    // the air pinched in tight round her; the hair and hems drawn back and down (the jump's pull, its point a pace behind her on the floor)
    FX.sagIn = Math.max(FX.sagIn, 0.3 * c); FX.sagC = [P.x, gy + 0.6, P.z];
    P.vPull = { g: 1.1 * c, x: P.x - fx * 1.4, y: gy, z: P.z - fz * 1.4, k: 4.5 * c, ck: 3 * c, pin: 0 };
    L.flare = Math.max(0, L.flare - dt * 5); P.vEyeGlow = 0.35 * c + L.flare;
    // the running slivers: pale shards of light on the floor streaming in to her feet from ahead and the sides, a few at a time
    if (c > 0.25) { L.slT = (L.slT || 0) - dt; if (L.slT <= 0) { L.slT = 0.2 / (0.4 + c); this.rushSlivers(L, 1); } }
    this.rushSliverTick(P, L, gy, fx, fz, dt);
  },
  // the hold let go without a launch (or the sprint lost): what it held lets go in ~0.15 s
  rushCoilEnd(P, m) { const L = m.rcL; m.rcL = null; P.vPull = null; P.vEyeGlow = 0; if (L && L.sl.length) this.cue(P, 'rcharge', 'drop', { L }); },
  rushSlivers(L, n) { for (let i = 0; i < n && L.sl.length < 8; i++) { const r = crand(1.1, 1.9); L.sl.push({ a: crand(-1.6, 1.6), r, len: crand(0.3, 0.55), v: r / crand(0.3, 0.45) }); } },
  rushSliverTick(P, L, gy, fx, fz, dt, out = 0) {
    const h = Math.atan2(fx, fz), hold = (L.slHold || 0) > 0; if (hold) L.slHold -= dt;
    for (let i = L.sl.length - 1; i >= 0; i--) { const q = L.sl[i]; if (!hold) { q.r -= q.v * dt; if (q.r <= 0.18) { q.len -= q.v * dt; q.r = 0.18; } } if (out) q.len -= out * dt; if (q.len <= 0.04) { L.sl.splice(i, 1); continue; }
      const a = h + q.a, sa = Math.sin(a), ca = Math.cos(a), l = FX.slashLine(P.x + sa * q.r, gy + 0.018, P.z + ca * q.r, P.x + sa * (q.r + q.len), gy + 0.018, P.z + ca * (q.r + q.len), { color: '#ffffff', width: 0.06, life: 0.02, instant: true, cold: true }); l.glow = 0.9; }
  },
  // the pressure in her legs (§5, settled: "I like all the suggestions, especially the clothes, sound and ground giving way"): the ground cracking
  // in stages round her feet, grit hopping, the light climbing her legs; the strain is in her pose (a tremor, the knees sinking)
  pressure(P, m, c, L, dt) {
    const k = Settings.get('motionFx'); if (!(k > 0) || !P.J) return;
    const st = c >= 0.98 ? 3 : c >= 0.6 ? 2 : c >= 0.3 ? 1 : 0; if (st > L.stage) { L.stage = st; this.crack(P, 0.6 + st * 0.35); }
    L.grit = (L.grit || 0) - dt; if (L.grit <= 0) { L.grit = 0.05 / (0.3 + c); const a = crand(0, TAU), r = crand(0.15, 0.6), gy = World.groundAt(P.x, P.z, P.y + 0.3); FX.chips(P.x + Math.sin(a) * r, gy, P.z + Math.cos(a) * r, { cold: true, dir: [0, 1, 0], n: 1, speed: [0.8, 1.6 + 2 * c], size: [0.015, 0.04] }); }
  },
  // the coil's ground failing under her (System E round 2, Neon: the static orange spokes were "a battery meter"; the ultra sprint keeps
  // pressure): grit trembling on the roof from 30%, pebbles lifting off it and hanging from 60%, the slab cracking outward in concrete
  // white stage by stage (20, 40, 60, 80, 95%), each a bigger web; at full, a ring of dust pulled in to her boots every ~0.4 s
  coilGround(P, m, c, L, dt) {
    const k = Settings.get('motionFx'); if (!(k > 0) || !P.J) return; const gy = World.groundAt(P.x, P.z, P.y + 0.3), x = P.x, z = P.z;
    const st = c >= 0.95 ? 5 : c >= 0.8 ? 4 : c >= 0.6 ? 3 : c >= 0.4 ? 2 : c >= 0.2 ? 1 : 0;
    const boots = [P.J.ftR, P.J.ftL], web = (fn) => { const n0 = FX.list.length; fn(); (L.web || (L.web = [])).push(...FX.list.slice(n0)); }; // (2026-12-07: from her boots, and held lit while she holds)
    if (L.web) for (const q of L.web) if (q.life <= q.max) q.life = Math.max(q.life, q.max * (0.8 + 0.06 * Math.sin(P.time * 11))); // (breathing at the level it reached; cools only once she lets go)
    m.coilLast = L; const tier = Math.min(3, P.jumpTier || 0);
    // the wind-up (cue sheet, Neon's steer): the world dims round her, a step on each stage frame (0 .. 0.25 at full; 0.35 at tier 1, 0.45 at
    // tier 2), eased between; a short hold dims at most 0.12. The air pinches in round her, the hair and hems drawn down and in, the eyes rising
    const dk = tier >= 2 ? 0.45 : tier >= 1 ? 0.35 : [0, 0.04, 0.08, 0.12, 0.12, 0.25][st];
    L.dk = L.dk == null ? 0 : L.dk + (dk - L.dk) * (1 - Math.exp(-dt * (dk > L.dk ? 30 : 8))); FX.darkHold(L.dk);
    FX.sagIn = Math.max(FX.sagIn, 0.35 * Math.min(1, c)); FX.sagC = [x, gy + 0.1, z];
    const pc = Math.min(1, c); P.vPull = { g: 1.3 * pc, x, y: gy, z, k: 5 * pc, ck: 0, pin: 160 * pc }; // (d2: drawn down and in, clearly by full: the hair toward the floor point, the hems pinned in) L.flare = Math.max(0, (L.flare || 0) - dt * 5); P.vEyeGlow = 0.35 * Math.min(1, c) + L.flare;
    if (st >= 2) { L.slT = (L.slT || 0) - dt; if (L.slT <= 0) { L.slT = 0.22 / (0.4 + c); this.slivers(L, P, 1); } }
    this.sliverTick(L, P, x, gy, z, dt);
    if (st > L.stage) { L.stage = st; const r = 0.35 + 0.28 * st; for (const f of boots) web(() => P.groundCracks(f.x, gy, f.z, 2 + st, r * 0.85, { cold: true, color: '#d8ccbc', width: 0.016 + 0.005 * st, life: 2.6 }));
      Cam.kickDir(0, -1, 0, 0.03 + 0.02 * st); if (st < 5) this.cue(P, 'cjump', 'stage', { L, st }); else this.cue(P, 'cjump', 'full', { L, st }); }
    if (tier > (L.tier || 0)) { L.tier = tier; this.cue(P, 'cjump', 'tier', { L, tier }); }
    if (st >= 5 && !L.full) { L.full = true; // (full: the floor gives: the hanging pebbles snap down in a frame, the web jumps out once by ~40%; the trembling grit and the puff gone 2026-12-07: the slivers carry the pull in, Neon)
      for (const q of FX.list) if (q.shard && q.grav < 1 && Math.hypot(q.x - x, q.z - z) < 1.3) { q.grav = 40; q.vy = -4; q.vx *= 0.2; q.vz *= 0.2; }
      for (const f of boots) web(() => P.groundCracks(f.x, gy, f.z, 5, (0.35 + 0.28 * 5) * 1.25, { cold: true, color: '#d8ccbc', width: 0.03, life: 2.6 }));
      this.seamFlash(P, 0.035); Cam.kickDir(0, -1, 0, 0.1); } // (2026-12-07: her seams flare 2 frames as the floor gives)
    L.peb = (L.peb || 0) - dt; if (L.peb <= 0 && c > 0.6 && !L.full) { L.peb = 0.09 / c; const a = crand(0, TAU), r = crand(0.25, 0.9); // (pebbles lifting and hanging: almost no gravity)
      FX.shard(x + Math.sin(a) * r, gy + 0.02, z + Math.cos(a) * r, -Math.sin(a) * 0.08, crand(0.3, 0.7) * c, -Math.cos(a) * 0.08, { size: crand(0.02, 0.05), color: cpick(['#3a3640', '#5c5a62', '#25222a']), life: crand(0.6, 1.0), grav: 0.6 }); }
  },
  crack(P, r) { const gy = World.groundAt(P.x, P.z, P.y + 0.3); P.groundCracks(P.x, gy, P.z, 4 + Math.round(r * 3), r, { cold: true, color: '#d8ccbc', width: 0.03, life: 2.4 }); FX.dust(P.x, gy, P.z, 4, { speed: 1.5 + r, size: [0.15, 0.35] }); Cam.kickDir(0, -1, 0, 0.06 + 0.04 * r); },
  // in the blocks: the right foot ahead, the left knee near the roof behind, the hands down on the roof, low and leaning, the head down
  blocks(P, p, c, t) {
    const dr = this.clDraft(); if (dr) return this.clBody(P, p, this.st(P), 'rush', dr, c, Math.round((P.rushBonus || 0) / MV.RUSH_GAIN), c >= 0.98 ? 3 : c >= 0.6 ? 2 : c >= 0.3 ? 1 : 0, 3, t); // (round 7 drafts)
    const w = 0.7 + 0.3 * c;
    this.mixPose(p, { hy: -0.43 - 0.03 * c + Math.sin(t * 40) * 0.003 * c, hz: 0.08, lean: d2r(48 + 6 * c), yaw: -d2r(8), cYaw: d2r(8), roll: -d2r(3), hdP: d2r(8), hdY: 0,
      fRx: 0.12, fRz: 0.26, fRy: 0, tR: 0.2, fLx: -0.12, fLz: -0.46 - 0.04 * c, fLy: 0, tL: 0.95, kR: 0, kL: 0, grip: 0 }, w);
    if (!P.J) return; const F0 = Math.sin(P.yaw), F2 = Math.cos(P.yaw), R0 = -Math.cos(P.yaw), R2 = Math.sin(P.yaw), gy = World.groundAt(P.x, P.z, P.y + 0.3);
    this.handTo(P, p, 'L', P.x + F0 * 0.42 - R0 * 0.16, gy + 0.04, P.z + F2 * 0.42 - R2 * 0.16, w);
    if (P.vGrip === VG.SHEATH) this.handTo(P, p, 'R', P.x + F0 * 0.42 + R0 * 0.16, gy + 0.04, P.z + F2 * 0.42 + R2 * 0.16, w);
    else { this.handTo(P, p, 'R', P.x + F0 * 0.4 + R0 * 0.2, gy + 0.08, P.z + F2 * 0.4 + R2 * 0.2, w); this.mixPose(p, { bY: d2r(176), bP: d2r(P.vGrip === VG.REV ? 30 : 8), bR: d2r(90) }, w); } // (the blade along her arm, back past her)
  },
  // the dive's landing (§7), the coil's own: the impale; the wave and the pull-out as they are (approved). (The wife's kneel, a fist on the roof,
  // went with the dive's row, 2026-10-17: the coil was the pass's pick)
  heroLand(P, p) {
    if (P.landPhase !== 'buried' && P.landPhase !== 'charge') return;
    const w = clamp01(P.stateT / 0.06), F0 = Math.sin(P.yaw), F2 = Math.cos(P.yaw), R0 = -Math.cos(P.yaw), R2 = Math.sin(P.yaw), gy = World.groundAt(P.x, P.z, P.y + 0.3);
    // the coil lands as the impale: crouched over the blade driven into the roof between her feet, both hands on it, the head bowed
    this.mixPose(p, { hy: -0.56, hz: 0.05, lean: d2r(32), yaw: -d2r(12), cYaw: d2r(12), roll: -d2r(3), hdP: d2r(20), hdY: 0, bY: 0, bP: d2r(-88), bR: 0, grip: 1,
      fRx: 0.22, fRz: 0.28, fRy: 0, tR: 0.05, fLx: -0.23, fLz: -0.24, fLy: 0, tL: 0.55, fRa: d2r(16), fLa: -d2r(22), kR: d2r(25), kL: -d2r(28) }, w);
    if (P.J) this.handTo(P, p, 'R', P.x + F0 * 0.28, gy + 0.36, P.z + F2 * 0.28, w);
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
  render(ent) {
    const f = ent.fig; if (!f) return;
    if (ent === Player) this.ink(ent);
    const on = ent.vGrip > 0 && !ent.sheathed && ent.visible !== false;
    if (!f.vHip && on && f.weaponParts[0]) { const g = f.weaponParts[0].g.clone(true); f.vHip = g; f.group.add(g); g.children.forEach((c, i) => { c.visible = i >= 3; }); }
    if (!f.vHip) return;
    f.vHip.visible = on;
    if (!on) return;
    const sheathedNow = ent.vGrip === VG.SHEATH, hand = f.weaponParts[0];
    if (hand) hand.g.visible = !sheathedNow && hand.g.userData.hidden !== true;
    if (sheathedNow && ent.smear) ent.smear.hist.length = 0; // (no trail from a blade in its scabbard: drawn, it starts fresh, never a slab from the hip)
    const T = ent.vt; // a blade in flight (the throws): where it is, not in her hand
    if (T && T.pos && (T.ph === 'fly' || T.ph === 'dash') && Settings.get('motionFx') > 0) { FX.spark(T.pos.x, T.pos.y, T.pos.z, crand(-0.5, 0.5), crand(-0.2, 0.6), crand(-0.5, 0.5), { color: '#fff3c8', life: 0.12, grav: 0 }); FX.keyLight && FX.keyLight(T.pos.x, T.pos.y, T.pos.z, 0.35, COL.gold); }
    if (hand && T && T.ph !== 'throw') {
      hand.g.position.copy(T.pos);
      if (T.k === 'c') { _vmY.set(Math.cos(T.spin), 0, Math.sin(T.spin)); hand.g.quaternion.setFromUnitVectors(_vmZ.set(0, 1, 0), _vmY); hand.g.position.addScaledVector(_vmY, -0.45); }
      else hand.g.quaternion.setFromUnitVectors(_vmZ.set(0, 1, 0), T.dir);
      if (ent.smear) ent.smear.hist.length = 0;
    }
    const ch = f.vHip.children; for (let i = 3; i < 6; i++) ch[i].visible = sheathedNow; ch[6].visible = ch[7].visible = true; ch[0].visible = ch[1].visible = ch[2].visible = false;
    // place it: the guard at the scabbard's mouth, +y back along the scabbard, the edge up (the katana's edge is its −x)
    const p = ent.anim.pose; this.hip(ent, p, _vmA, _vmB);
    _vmY.copy(_vmB); _vmX.set(0, -1, 0).addScaledVector(_vmY, _vmY.y).normalize(); _vmZ.crossVectors(_vmX, _vmY);
    _vmM.makeBasis(_vmX, _vmY, _vmZ); f.vHip.quaternion.setFromRotationMatrix(_vmM);
    f.vHip.position.copy(_vmA).addScaledVector(_vmB, -(f.vk && typeof VEE_GRIP_Y === 'number' ? VEE_GRIP_Y : 0) * (ent.scale || 1)); f.vHip.scale.setScalar(ent.scale || 1); // (the koiguchi at the mouth: the katana's parts sit VEE_GRIP_Y up its axis, dress.js)
    const cx = ent.vm && ent.vm.cx; if (cx && hand && hand.g.visible && !T) this.coaxRender(ent, hand, cx); // (the coaxial draw and sheathe, VCX)
    // (squash about the feet: the group scales the whole figure, so the hip's piece rides with it)
  },
};
