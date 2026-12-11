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
// the hand on the scabbard: its elbow back along her side, a little out (the chest's frame, [right, up, forward]). eL −60° had tucked it into
// her waist (the arm audit, 2026-10-09: 7 cm from her spine); straight out, it read as a hand on her hip from behind (2026-10-09, earlier)
const VE_PIN = [-0.3, -0.35, -0.88], K_RUM = 0.036; // (K_RUM: the coil's overload rumble on the camera, m)
// value noise, -1..1: a fresh random level every 1/f s, eased between (the overload's shudder: jagged, never a sine's sway; deterministic in t)
const vnz = (t, f, sd) => { const x = t * f, i = Math.floor(x), u = x - i, h = (k) => { const v = Math.sin(k * 127.1 + sd * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }, e = u * u * (3 - 2 * u); return h(i) + (h(i + 1) - h(i)) * e; };
const COIL_KEYS = ['hx', 'hy', 'hz', 'lean', 'cLean', 'roll', 'yaw', 'cYaw', 'hdP', 'hdY', 'fRx', 'fRz', 'fRy', 'fLx', 'fLz', 'fLy', 'fRa', 'fLa', 'kR', 'kL', 'tR', 'tL', 'rR', 'aR', 'yR', 'eR', 'rL', 'aL', 'yL', 'eL', 'bY', 'bP', 'bR', 'grip']; // (the coil's pose, carried into the release: System E round 2)
const CL_LIN = new Set(['hy', 'hz', 'fRx', 'fRz', 'fLx', 'fLz', 'tR', 'tL']); // (the charge load's table (VeeMove.CL): its metres and plain numbers; the rest degrees)
const _veA = new THREE.Vector3(), _veB = new THREE.Vector3(), _veC = new THREE.Vector3(), _veD = new THREE.Vector3(); // (elbowTo's own: it runs between a hip() and the use of its result)
const _vbU = new THREE.Vector3(), _vbR = new THREE.Vector3(), _vbF = new THREE.Vector3(), _vbG = new THREE.Vector3(), _vbM = new THREE.Vector3(); // (biki's own)
const _vcJ0 = newJoints(), _vcJ1 = newJoints(), _vcC = new THREE.Vector3(), _vcL = new THREE.Vector3(), _vcD = new THREE.Vector3(), _vcS = new THREE.Vector3(), _vcM = new THREE.Vector3(), _vcY = new THREE.Vector3(),
  _vcX = new THREE.Vector3(), _vcH = new THREE.Vector3(), _vcB = new THREE.Vector3(), _vcK = new THREE.Vector3(), _vcQ = new THREE.Vector3(), _vcW = new THREE.Vector3(), _vcLt = new THREE.Vector3(), _vcX2 = new THREE.Vector3(); // (coax's own)
const _vkQ = new THREE.Quaternion(), _vkE = new THREE.Euler(), _vkO = new THREE.Vector3(), _vkR = new THREE.Vector3(), _vkL = new THREE.Vector3(), _vkU = new THREE.Vector3(), _vkF = new THREE.Vector3(); // (the brake's own)
const _vmH = new THREE.Vector3(), _vmP0 = [0, 0, 0], _vmP1 = [0, 0, 0], _vmP2 = [0, 0, 0], _vmP3 = [0, 0, 0], _vmA = new THREE.Vector3(), _vmB = new THREE.Vector3(), _vmM = new THREE.Matrix4(), _vmX = new THREE.Vector3(), _vmY = new THREE.Vector3(), _vmZ = new THREE.Vector3(), _vmO = [0, 0, 0];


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
    // (the speed vault, vee-air.js svPose, and half a second out of it: the hurdle under the saya's middle as well as its tip, so it lies over the
    // box's edge and top as she passes, never through them; every other state as it was)
    if (typeof World !== 'undefined' && e.mantle && e.mantle.phys && (e.state === 'mantle' || e.time - (e.svLandAt ?? -9) < 0.5)) {
      const L = 1.02 * s; let need = -1;
      for (const u of [0.1, 0.2, 0.3, 0.55, 0.8, 1]) { const px = mouth.x + dir.x * L * u, pz = mouth.z + dir.z * L * u, gy = World.groundAt(px, pz, Math.max(mouth.y + 0.25, e.mantle.y1 + 0.05)); need = Math.max(need, (gy + 0.1 - mouth.y) / (L * u)); } // (r3: probed from over the top, 10 cm clear: the scabbard's own thickness; r5: near the mouth too, where it crosses the near edge)
      if (e.vGrip !== VG.SHEATH && need > 0.6) need = Math.min(0.995, need + 0.17); // (r5, drawn: ~10 deg more lift over a tall top, the saya not on her belt's keeper)
      if (dir.y < need) { dir.y = Math.min(e.vGrip !== VG.SHEATH ? 0.995 : 0.96, need); const hz = Math.sqrt(Math.max(0.01, 1 - dir.y * dir.y)) / Math.max(1e-4, Math.hypot(dir.x, dir.z)); dir.x *= hz; dir.z *= hz; }
    }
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
      else if (at(VM.HAIR_AT)) this.startAct(P, m, 'hair');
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
  startAct(P, m, k) {
    m.act = { k, u: 0, T: { lean: 7.5, hair: 3.2, dance: 6.4, stretch: 3.4 }[k] };
    m.acts++;
    if (k === 'lean') { m.leaned = true; P.vGrip = VG.FWD; this.drawFx(P, true); }
  },
  endAct(P, m) { if (m.act && m.act.k === 'lean' && P.vGrip === VG.FWD) { P.vGrip = VG.SHEATH; Sound.say('vSheathe', { soft: true }); } m.act = null; },

  // ── the parry bench's upper body (Variant 'parry' B; player.js benchDeflect): a press or a deflect over her movement leaves her legs and hips
  // to it (the air, the dash, the slide, the wall run, the dive draw on), then lays the parry's arms, chest and head on top, last, the chest
  // and head turned toward the blow (her heading kept) and the contact frame held 33 ms (50 ms for a heavy)
  // her deflect while she moves (pass 2, 2026-12-11): the blade swept forward across her path to the blow's side, from behind it, through the
  // contact in front of her, out the far side. Light: a fast one-handed flick, the free arm flung back. Heavy: both hands, wound high over the
  // shoulder, a much bigger diagonal cross held 50 ms at contact. A blow on her left takes the backhand (the mirror). hit: the contact key
  benchSweep(heavy, side) {
    const k = (heavy ? 'h' : 'l') + (side < 0 ? 'L' : 'R'), C = this._sweeps || (this._sweeps = {}); if (C[k]) return C[k];
    const L = clip(0.3, [
      K(0.016, PD({ cYaw: 18, hdY: 8, rR: 0.34, aR: 108, yR: -0.2, bY: 152, bP: 10, bR: 80, rL: 0.3, aL: -40, yL: -0.4, grip: 0, lY: 0, lP: -30 }), 'outQuad'),
      K(0.04, PD({ cYaw: -6, hdY: 16, rR: 0.62, aR: 12, yR: -0.1, bY: 30, bP: -4, bR: 80, rL: 0.32, aL: -72, yL: -0.28, grip: 0, lY: 0, lP: -30 }), 'snap', 1),
      K(0.12, PD({ cYaw: -20, hdY: 6, rR: 0.52, aR: -50, yR: -0.14, bY: -98, bP: 8, bR: 80, rL: 0.32, aL: -86, yL: -0.3, grip: 0, lY: 0, lP: -30 }), 'outQuad', 0.5),
      K(0.3, PD({ cYaw: -10, hdY: 0, rR: 0.42, aR: -30, yR: -0.3, bY: -60, bP: 0, bR: 60, rL: 0.3, aL: -60, yL: -0.4, grip: 0, lY: 0, lP: -30 }), 'inOutSine'),
    ]);
    L.hit = 0.04;
    const H = clip(0.42, [
      K(0.02, PD({ cYaw: 36, hdY: -6, hdP: -6, rR: 0.24, aR: 62, yR: 0.26, bY: 166, bP: 50, bR: 30, rL: 0.24, aL: 46, yL: 0.22, grip: 1, lY: 0, lP: -30 }), 'outQuad'),
      K(0.05, PD({ cYaw: -4, hdY: 10, hdP: 6, rR: 0.54, aR: 8, yR: -0.02, bY: 30, bP: 34, bR: 30, rL: 0.48, aL: 4, yL: -0.04, grip: 1, lY: 0, lP: -30 }), 'snap', 1),
      K(0.17, PD({ cYaw: -40, hdY: 4, hdP: 10, rR: 0.56, aR: -64, yR: -0.36, bY: -122, bP: -22, bR: 30, rL: 0.48, aL: -52, yL: -0.38, grip: 1, lY: 0, lP: -30 }), 'outQuad', 0.5),
      K(0.42, PD({ cYaw: -20, hdY: 0, hdP: 4, rR: 0.44, aR: -40, yR: -0.36, bY: -80, bP: -10, bR: 20, rL: 0.4, aL: -40, yL: -0.4, grip: 0.7, lY: 0, lP: -30 }), 'inOutSine'),
    ]);
    H.hit = 0.05;
    const c = heavy ? H : L, out = side < 0 ? { ...c, keys: c.keys.map((q) => ({ ...q, p: mirrorPose(q.p) })) } : c;
    return (C[k] = out);
  },
  // ── the parry bench's throw-down (movement.js startTumble; pass 2): slammed down on her left side and skidding feet first along her line,
  // the hips a hand off the floor, the left forearm braced and the blade arm out behind; from a rush (k over a half) a tucked forward roll
  // in the middle of the skid; at the end she gets a hand and a knee under her and pushes up. Her whole pose while it lasts (the legs'
  // targets too), then 0.18 s eased back into whatever comes next. The skid's length is her speed's (0.55 of it, braking 26 m/s²)
  TUMBLE: (() => {
    const SKID = PD({ hy: -0.73, hz: -0.05, lean: -40, roll: -55, yaw: 6, cYaw: -8, hdP: 22, hdY: 10, rR: 0.46, aR: 96, yR: 0.02, bY: 160, bP: 8, bR: 30, rL: 0.4, aL: -96, yL: -0.36, grip: 0, lY: 0, lP: -30, fRx: 0.2, fRz: 0.86, fRy: 0, fLx: -0.06, fLz: 0.62, fLy: 0, sq: 0.94 });
    const SLAM = PD({ hy: -0.78, lean: -46, roll: -62, hdP: 30, sq: 0.88 }, SKID);
    const TUCK = PD({ hy: -0.28, hz: 0, lean: 80, roll: 0, yaw: 0, cYaw: 0, hdP: 55, hdY: 0, rR: 0.2, aR: 20, yR: -0.18, bY: 175, bP: 20, rL: 0.2, aL: -20, yL: -0.18, fRx: 0.12, fRz: 0.2, fRy: 0.38, fLx: -0.12, fLz: 0.16, fLy: 0.36, sq: 0.88 }, SKID);
    const UP = PD({ hy: -0.48, hz: 0.04, lean: 34, roll: -8, yaw: -6, cYaw: 0, hdP: 8, hdY: 0, rR: 0.42, aR: 70, yR: -0.3, bY: 150, bP: -10, rL: 0.34, aL: -40, yL: -0.5, fRx: 0.16, fRz: 0.3, fRy: 0, fLx: -0.15, fLz: -0.24, fLy: 0, sq: 1 }, SKID);
    return { SKID, SLAM, TUCK, UP };
  })(),
  // a clean parry from the ground (player.js benchDeflect): the deflect is instant and she is free at once; the picture rises: the blade swept
  // up from low behind her through the blow as she comes off the floor, on her feet in ~0.18 s, the blade high, then back to guard
  benchRise() {
    return this._rise || (this._rise = clip(0.42, [
      K(0.04, PD({ hy: -0.5, hz: 0.02, lean: 30, yaw: -14, cYaw: -10, hdP: 4, hdY: 8, rR: 0.36, aR: 104, yR: -0.48, bY: 160, bP: -30, bR: 60, rL: 0.32, aL: -50, yL: -0.5, grip: 0, lY: 0, lP: -30, fRx: 0.16, fRz: 0.3, fLx: -0.15, fLz: -0.24, sq: 0.94 }), 'outQuad'),
      K(0.09, PD({ hy: -0.28, hz: 0.06, lean: 12, yaw: 6, cYaw: 8, hdP: -2, hdY: 4, rR: 0.56, aR: 24, yR: -0.02, bY: 36, bP: 44, bR: 60, rL: 0.3, aL: -70, yL: -0.36, grip: 0, lY: 0, lP: -30, fRx: 0.15, fRz: 0.24, fLx: -0.15, fLz: -0.2 }), 'snap', 1),
      K(0.18, PD({ hy: -0.04, hz: 0.04, lean: -4, yaw: 18, cYaw: 16, hdP: -6, hdY: 0, rR: 0.5, aR: -24, yR: 0.42, bY: -40, bP: 72, bR: 60, rL: 0.3, aL: -80, yL: -0.3, grip: 0, lY: 0, lP: -30, fRx: 0.14, fRz: 0.2, fLx: -0.15, fLz: -0.18 }), 'outCubic', 0.5),
      K(0.42, A.STANCE, 'inOutSine', 0.5),
    ]));
  },
  benchTumble(P, p, dt) {
    if (!this.on(P)) return; const m = this.st(P), T = this.TUMBLE;
    if (P.state === 'stumble' && P.tumble) {
      const u = P.stateT, D = P.stumbleDur || 0.75, k = clamp((P.tumble.sp - 9.5) / 21.5, 0, 1), q = m.tumP || (m.tumP = basePose());
      if (P.tumble.at == null) P.tumble.at = Time.real; const rt = Time.real - P.tumble.at; // (the slam on the real clock: she's driven down through the blow's own hit-pause)
      lerpPose(T.SLAM, T.SKID, sstep(0.02, 0.12, u), q);
      if (k > 0.5 && u >= 0.1 && u < 0.36) { const r = (u - 0.1) / 0.26, tk = sstep(0, 0.25, r) * (1 - sstep(0.75, 1, r)); lerpPose(q, T.TUCK, tk, q); q.flip = sstep(0.15, 0.85, r) * Math.PI * 2; } // (a rush: a tucked roll through the middle of the skid)
      const up = clamp01((u - (D - 0.2)) / 0.2); if (up > 0) lerpPose(q, T.UP, sstep(0, 1, up), q);
      if (rt < 0.07) lerpPose(p, q, sstep(0, 0.07, rt), p); else copyPose(q, p); // (the first frames: from where the blow found her)
      m.tumOut = 0.18; m.tumLast = copyPose(p, m.tumLast || {});
      // where she touches: grit and dust off the hip and the braced forearm while she's still sliding, a few sparks from the blade's tip
      const v = Math.hypot(P.vx, P.vz);
      if (v > 1.2 && P.onGround && P.J && !(q.flip > 0.3 && q.flip < 6)) { const n = v * dt * 2.2; for (const j of [P.J.hip, P.J.elL]) if (Math.random() < n) FX.dust(j.x, P.y + 0.03, j.z, 1, { dir: [-P.vx / v, -P.vz / v], speed: 1 + v * 0.12, size: [0.16, 0.34], life: [0.25, 0.5], up: 0.3 });
        if (Math.random() < v * dt * 0.8) FX.chips(P.J.hip.x, P.y + 0.04, P.J.hip.z, { dir: [-P.vx / v, 0.4, -P.vz / v], n: 2, speed: [1, 2 + v * 0.15], spread: 0.6, cold: true });
        if (v > 5 && P.J.tip.y < P.y + 0.12 && Math.random() < v * dt * 0.6) FX.burst(P.J.tip.x, P.y + 0.02, P.J.tip.z, 3, { dir: [-P.vx / v, 0.3, -P.vz / v], spread: 0.5, speed: [2, 5], colors: ['#fff', '#ffd9a8'], life: [0.08, 0.2], grav: 14 }); }
      return;
    }
    if (m.tumOut > 0 && m.tumLast) { m.tumOut = Math.max(0, m.tumOut - dt); lerpPose(p, m.tumLast, sstep(0, 0.18, m.tumOut), p); } // (eased out into what she does next)
  },
  benchOn(P) { const a = P.anim; return !!(P.benchOv && a.overlay === P.benchOv && (a.ovW || 0) > 0.02 && benchParry()); },
  benchTop(P, p) {
    if (!this.on(P) || !this.benchOn(P)) return;
    const a = P.anim, ov = a.overlay, k0 = ov.hit ?? ov.keys[0].t, held = P.time - (P.benchAt ?? -9) < 1 ? P.benchHold || 0 : 0;
    const t = a.ovT <= k0 ? a.ovT : a.ovT < k0 + held ? k0 : a.ovT - held;
    const T = this._benchT || (this._benchT = basePose()); Animator.evalClip(ov, Math.min(t, ov.dur), a.ovStart, T, a.cvOv);
    const aim = P.benchAim || 0; if (aim) { T.cYaw = (T.cYaw || 0) + aim * 0.6; T.hdY = (T.hdY || 0) + aim * 0.3; }
    lerpPose(p, T, a.ovW, p, UPPER);
  },
  // ── the pose, every frame before the solve (her definition's pose hook) ──
  pose(P, p, dt) {
    if (!this.on(P)) return;
    // A hit, death or Counter can leave the throw without its catch: never leave the blade stranded in the air.
    if (P.vt && P.state !== 'vThrowC') P.vt = null;
    const m = this.st(P), a = P.anim, own = (!!a.clip && !a.done) || (!!a.overlay && (a.ovW || 0) > 0.02 && !this.benchOn(P)), v = Math.hypot(P.vx, P.vz), t = P.time; // (an upper-body overlay too: a parry on the move is one, and the layers were drawing over it)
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
    if (m.clR && !(m.loadL && free) && !(free && P.onGround && P.jumpCharging && P.jumpCharging() && v < 3)) this.clEnd(m); // (the charge's hold over)
    if (P.state === 'heroLand') this.heroLand(P, p);
    if (m.exit && free) this.exitSlide(P, p, m);
    this.jumpLayer(P, p, m, v, dt, free, own);
    this.flipTuck(P, p);
    // (the launch's first drive: on the stride, mvVeeRun folds it into its own line (runState burstK); its boots stay solved)
    if (m.burst) { m.burst.t += dt; const u = m.burst.t / 0.3; if (u >= 1) m.burst = null; else if (!stride) this.mixPose(p, { hy: -0.3, lean: d2r(54), hdP: -d2r(30), fRx: 0.12, fRz: 0.32, fRy: 0.24, tR: 0.3, fLx: -0.12, fLz: -0.62, fLy: 0.06, tL: 0.95, rR: 0.36, aR: d2r(150), yR: -0.4, rL: 0.3, aL: -d2r(20), yL: -0.22, grip: 0 }, 1 - Ease.inQuad(u)); } // the first step: the back leg long, the body one line
    if (m.clSnapT) this.clCarry(P, p, m, t); // (the sprint charge's hold pose let go over 3 frames)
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
    if ((P.state === 'mantle' && P.mantle && P.mantle.phys) || (P.state === 'free' && this.on(P))) this.vaultLayer(P, p, m, dt); // (the speed vault, vee-air.js; the mantle draws its own clip)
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
    else if (A_.k === 'hair') {
      const w = env(0.2, 0.76), tuck = sstep(0.3, 0.64, u);
      const cheek = [lerp(0.129, 0.154, tuck), lerp(0.204, 0.103, tuck), lerp(0.111, 0.069, tuck)];
      this.armPath(p, 'R', [null, [0.27, -0.05, 0.22], cheek], w);
      this.elbowTo(P, p, 'R', [1, -0.66, 0.26], sstep(0.4, 1, w));
      p.hdP += d2r(6) * w; p.hdY -= d2r(13) * w; p.roll += d2r(4) * w;
      p.sR += 0.016 * w; p.grip = 0;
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
  transition(P, p, m) {
    const T = m.tr, u = clamp01(T.u);
    if (T.how === 'flip') {
      const sp = Ease.inOutSine(u), w = Math.sin(Math.PI * u);
      p.bP = lerp(p.bP, p.bP + (T.to === VG.REV ? -TAU : TAU) * sp, 1); p.rR = lerp(p.rR, 0.38, w); p.aR = lerp(p.aR, d2r(84), w); p.yR = lerp(p.yR, -0.2, w); p.grip = lerp(p.grip, 0, w); // (out at her side, above the hip: the spin clears her legs)
    }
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
    if (ent.smear && ent.state === 'mantle' && ent.mantle && ent.mantle.phys) ent.smear.hist.length = 0; // (nor from one carried through the speed vault: no cut, 2026-12-10)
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
