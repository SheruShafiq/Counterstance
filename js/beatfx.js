// ─── Counterstance · the films' charge beats (CS-239, FB-1002, 2026-10-19) ───
// The user, FB-1002: "I also want to improve fx, like Vee's energy particles and what not, or charging things, they are all very basic and
// simple". The films charge by the world answering, not by streams of particles (docs/COMBAT_GODS_VOCABULARY.md; RESEARCH "Jhanzou's
// Combat Gods", part 9), so each serious beat (js/beats.js) gets one of their three, one flourish at a time:
//   Fist Close (II 6:53): a full charge. The light closes on the grip hand and the fist bursts (short rays, two arcs up the forearm), then
//     holds a tiny white-hot core in an amber halo, three licks of flame rising off it, the outline amber and the floor lit from the hand,
//     until it's let go; arcs on alternate film frames for the first half second. Before the full, the hand warms a level at a time. On top
//     of the charge's own sparks and level stars, never instead (HQ, 2026-10-21: from behind, her hand is in front of her, so in its place the
//     full charge read less than today)
//   Flare-up (R 2:29+05 to 2:30+23): the Counter's charge. The world drops, a pillar falls onto the hero, a dome at the feet, and it becomes
//     a flame aura: tongues drawn just behind the body, so the body stays black inside an outline of fire, each lick rising and dying on its
//     own short cycle, its tip curling and thinning (HQ, 2026-10-21: straight even blades read as a crown of spikes); held, then an ember while the
//     charge goes on, and only an ember beside a Counter's own sign (the Star's, the Thunderclap's: approved, kept as they are). Clyde's charge
//     is its own sign (the coming Counter's guns drinking the light, the Sun Gun's among them: approved), so on him the pillar and the dome only.
//   Catch (R 4:45): after a heavy parry on a streak of 5+ (its own look first, untouched: rules 1 to 3), and a boss's or a heavy's kill. The
//     body holds a glow, pinpoint glints twinkle on the limbs and drift slowly off; no pulse, no light of its own.
// Real time, no freeze, no slow motion (rules 2, 4). Each a scale in Settings (rule 10): at 0 the beat is gone and what it replaced is back
// exactly (the gather's pull and its level wash); production 0 until the user approves. The drawing is three FX calls a frame with a handful of points, so a partner sees them on
// their screen (rule 11); the dark and the key light stay the hero's own (HQ, 2026-10-19).
'use strict';

const BEAT_T = { // the films' timings, in seconds of real time (their frames are 24 a second)
  CLOSE: 2 / 24, BURST: 2 / 24, PULSE: 0.5, // Fist Close: the light closes in 2 frames, bursts for 2, arcs on alternate frames for half a second
  START: 5 / 24, DROP: 0.5, FLOOR: 0.4, PILLAR: 2 / 24, DOME: 2 / 24, RISE: 4 / 24, HOLD: 40 / 24, FADE: 9 / 24, EMBER: 0.5, // Flare-up: after the stance's own sweep (its trail), the drop and the pillar together
  CATCH_AT: 0.2, CATCH: 0.8, GLINTS: 22, RIM: 0.3, // Catch: after the parry's own colour frame, the glow and its glints
};
const BEAT_AMBER = '#ffb347', BEAT_HOT = '#fff3dc';
// The aura's anchors: a joint and its tongue's length (m): short at the feet, tall over the shoulders and the head (the film's flame
// is widest at the base and leaps above the head)
const AURA_AT = [['ftL', 0.35, 0.06], ['ftR', 0.35, 0.06], ['hip', 0.6, 0.18], ['elL', 0.7, 0.06], ['elR', 0.7, 0.06], ['shL', 1.0, 0.1], ['shR', 1.0, 0.1], ['head', 1.35, 0.1]];
const LIMBS = [['shL', 'elL'], ['elL', 'haL'], ['shR', 'elR'], ['elR', 'haR'], ['hpL', 'knL'], ['knL', 'ftL'], ['hpR', 'knR'], ['knR', 'ftR'], ['head', 'hip'], ['shL', 'shR']];
const LIMB_OF = { elbowDn: [2, 3], fist: [3], kneeUp: [4, 5, 6, 7], kickOff: [5, 7], chop: [2, 3], flick: [3], slap: [3], bolt: [3], palm: [3], bar: [1, 3], arm: [0, 1, 2, 3], elbow: [2, 3], knee: [4, 5, 6, 7], sole: [5, 7], kick: [5, 7], bigkick: [7], stamp: [5, 7] }; // (Clyde's parrying limb, clyde.js Limbs: his glints start there, so the lit limb stays the brightest)

const BeatFX = {
  k(kind) { if (!DEV_HOST) return 0; const v = Settings.get(kind === 'fist' ? 'beatFist' : kind === 'flare' ? 'beatFlare' : 'beatCatch'); return v > 0 ? v : 0; }, // (localhost until the user approves: production unchanged, AGENTS §2)
  // the parts a beat replaces (vee.js, player.js) ask here, so at 0 they come back exactly
  replaces(kind, P) { // (not the draw's sparks and level stars: the Fist Close goes on top of them, so a full charge reads more than today, never less: HQ's gate, 2026-10-21)
    if (kind === 'pull') return this.k('flare') > 0 && !!P && !this.own(P) && !this.signed(P, true); // the gather's generic pull and its level wash
    return false;
  },
  // a hero whose Counter's charge is its own sign (Clyde: the coming Counter's gun braced, drinking the light, clyde.js): the pillar and the dome
  // land on him and feed it, with no aura over it (one flourish at a time)
  own(P) { return !!(P.def && P.def.gather); },
  // a Counter whose own sign is lit or coming: the Star's blade, the Thunderclap's dark (approved: kept whole)
  signed(P, ever = false) {
    const form = P.gatherForm || (P.bfx && P.bfx.flare && P.bfx.flare.form);
    return form === 'star' || (form === 'thunder' && !ever);
  },
  tint(P, form) {
    if (P.def && P.def.gather && typeof GUN_SPECIALS !== 'undefined') { const S = GUN_SPECIALS[GUN_COUNTERS[form] || form]; if (S) return S.color; }
    const T = (P.def && P.def.gatherTint && P.def.gatherTint(form)) || (typeof GATHER_TINT !== 'undefined' && GATHER_TINT[form]);
    return T ? T.main : COL.gold;
  },
  // what a hero's own screen keeps to itself: the world's dark and the light from the hand (HQ: the partner may be mid-fight)
  mine(fn) { const N = typeof Net !== 'undefined' ? Net : null; if (N) N.muted++; try { fn(); } finally { if (N) N.muted--; } },
  // how near this screen's camera is (the play camera's 4 m is 1): the pinpoints keep their size on the screen, so up close a glint is still
  // a glint, not a white shape across the body (HQ's 0.7 m, 2026-10-21)
  near(x, y, z, lo = 0.2) { return clamp((Math.hypot(x - Cam.pos.x, y - Cam.pos.y, z - Cam.pos.z) - 0.4) / 3.6, lo, 1); },
  // a point on a limb, chosen at random (cosmetic: crand)
  // an arc of light from a to b, jagged (Player.bolt's shape on the cosmetic stream: it drew from the game's, so the Fist Close changed the
  // fight's dice; the check 'beats: the FX')
  arc(x0, y0, z0, x1, y1, z1, { color, width, life, jag, n }) {
    let px = x0, py = y0, pz = z0;
    for (let i = 1; i <= n; i++) { const u = i / n, j = i < n ? jag : 0, qx = lerp(x0, x1, u) + crand(-j, j), qy = lerp(y0, y1, u) + crand(-j, j) * 0.6, qz = lerp(z0, z1, u) + crand(-j, j); FX.slashLine(px, py, pz, qx, qy, qz, { color, width, life }); px = qx; py = qy; pz = qz; }
  },
  onLimb(J, i, out) { const L = LIMBS[i], a = J[L[0]], b = J[L[1]], u = crand(0, 1); out[0] = lerp(a.x, b.x, u); out[1] = lerp(a.y, b.y, u); out[2] = lerp(a.z, b.z, u); return out; },

  on(kind, P, o) {
    const B = P.bfx || (P.bfx = { fist: null, flare: null, cat: null, last: Time.real }), J = P.J;
    if (kind === 'charge' && o.fx !== false && this.k('fist') > 0 && J) {
      B.fist = { t: 0, burst: false, pf: -1 }; const h = J.haR, k = this.k('fist'), nr = this.near(h.x, h.y, h.z, 0.12);
      FX.ring(h.x, h.y, h.z, 0.75 * k * nr, 0.03, { color: BEAT_AMBER, life: BEAT_T.CLOSE, thick: 0.07, ease: 'inCubic' }); // the light closes on the fist (amber: the level-3 star beside it is the moment's white)
      Sound.beatFist();
    } else if (kind === 'gather' && this.k('flare') > 0) {
      B.flare = { t: -BEAT_T.START, form: o.form, col: this.tint(P, o.form), drop: false, pillar: false, dome: false, out: -1, surge: 0, lv: 0 };
      Sound.beatFlare(BEAT_T.START);
    } else if ((kind === 'catch' || kind === 'kill') && this.k('catch') > 0 && J) {
      B.cat = { t: 0, n: 0, limb: kind === 'catch' && o.body ? P.limb : null };
      if (kind === 'kill') Sound.beatCatch(o.boss ? 0.45 : BEAT_T.CATCH_AT); // (never on a parry: its sound stays alone, Ashina's ring: rule 3, HQ 2026-10-19; a boss's kill hushes the mix for 0.35 s first: game.js)
    }
  },

  // once a frame (Beat.tick): what lasts
  tick(P, w) {
    const B = P.bfx; if (!B && !(w.cur && w.lv >= 1 && this.k('fist') > 0)) return;
    const b = B || (P.bfx = { fist: null, flare: null, cat: null, last: Time.real }), dt = clamp(Time.real - b.last, 0, 0.1); b.last = Time.real;
    const J = P.J; if (!J || !P.visible) { if (b.flare) Sound.beatFlareEnd(true); b.fist = b.flare = b.cat = null; return; }
    this.fist(P, b, w, dt); this.flare(P, b, dt); this.catchGlow(P, b, dt);
  },
  fist(P, b, w, dt) {
    const k = this.k('fist'), C = w.cur, h = P.J.haR;
    if (!(k > 0) || !C || C.fx === false) { b.fist = null; return; }
    const F = b.fist;
    if (!F) { if (w.lv >= 1) FX.beatHand(h.x, h.y, h.z, 0.18 * Math.min(2, w.lv) * k, 0, 0.35); return; } // before the full: the hand warms a level at a time
    F.t += dt;
    if (!F.burst && F.t >= BEAT_T.CLOSE) { // the fist bursts
      F.burst = true; const e = P.J.elR, nr = this.near(h.x, h.y, h.z);
      // (no white star of its own: the charge's level-3 star, kept, marks the moment in white, and the rays are amber, so the frame's white stays today's)
      FX.impactLines(h.x, h.y, h.z, { n: 9, len: [0.4 * k * nr, 0.95 * k * nr], life: BEAT_T.BURST, width: 0.014 * nr, r0: 0.1 * nr, color: '#ffb347' }); F.rimT = Time.real; // (long enough to show past her body from behind)
      for (let i = 0; i < 2; i++) this.arc(h.x, h.y, h.z, e.x + crand(-0.06, 0.06), e.y + crand(-0.06, 0.06), e.z + crand(-0.06, 0.06), { color: cpick(['#ffe6b0', '#ffffff']), width: 0.014 * nr, life: 0.07, jag: 0.12 * nr, n: 4 });
    }
    if (F.t < BEAT_T.CLOSE) return;
    // held: the white-hot core in its halo; the arcs on alternate film frames, half a second (the Pulse: under the flashes setting)
    const w1 = Math.min(1, (F.t - BEAT_T.CLOSE) / 0.12), fp = this.fpts || (this.fpts = [0, 0, 0, 0.42, 0.05]); fp[0] = h.x; fp[1] = h.y; fp[2] = h.z;
    const body = !!(P.def && P.def.deflect); FX.beatHand(h.x, h.y, h.z, k, w1, body ? 0.35 : 0.45); if (!body) FX.beatAura(fp, k * w1, BEAT_AMBER, Time.real, 1); // the fist burns: three licks of flame up off it (from behind, they rise past her outline where the hand itself is hidden)
    const f = Math.floor((F.t - BEAT_T.CLOSE) * 24);
    if (F.t - BEAT_T.CLOSE < BEAT_T.PULSE && f % 2 === 0 && f !== F.pf && Settings.get('flashes') >= 0.5) { F.pf = f; const e = P.J.elR; this.arc(h.x, h.y, h.z, lerp(h.x, e.x, 0.8), lerp(h.y, e.y, 0.8), lerp(h.z, e.z, 0.8), { color: '#ffe6b0', width: 0.01 * this.near(h.x, h.y, h.z), life: 1 / 24, jag: 0.1, n: 3 }); }
    // the floor lit from the hand, the hero's own; any parry takes the light back at once (rule 3)
    if (FX.dark <= 0 && P.time - (P.lastParryAt ?? -9) > 0.6 && !(P.def && P.def.deflect)) this.mine(() => FX.keyLight(h.x, h.y, h.z, 0.55 * k, BEAT_AMBER)); // (not Clyde's: his loading throws its own light, and on his white suit at 0.7 m it pushed the frame past today's white)
  },
  flare(P, b, dt) {
    const F = b.flare; if (!F) return;
    const k = this.k('flare'); if (!(k > 0)) { b.flare = null; Sound.beatFlareEnd(true); return; }
    F.t += dt; const J = P.J, x = P.x, y = P.y, z = P.z;
    if (!F.drop && F.t >= 0) { F.drop = true; if (Settings.get('flashes') > 0 && FX.flashOK()) this.mine(() => { FX.blackout(BEAT_T.DROP * k); FX.darkLift = Math.max(FX.darkLift, lerp(1, BEAT_T.FLOOR, k)); }); } // the world drops: the countering hero's own, a full-frame darkening (at most 3 a second with the rest: FX.flashOK)
    if (!F.pillar && F.t >= 1 / 24) { F.pillar = true; // one frame later, the pillar falls
      FX.slashLine(x, y + 30, z, x, y, z, { color: '#ffffff', width: 0.03 * k, life: BEAT_T.PILLAR });
      FX.slashLine(x, y + 30, z, x, y, z, { color: F.col, width: 0.12 * k, life: BEAT_T.PILLAR });
    }
    if (!F.dome && F.t >= 2 / 24) { F.dome = true; // it lands: a dome at the feet (a ring standing on the ground: its lower half is under it)
      FX.ring(x, y + 0.05, z, 0.3, 1.5 * k, { color: '#fff3dc', life: BEAT_T.DOME * 1.5, thick: 0.04 });
      FX.ring(x, y + 0.04, z, 0.4, 1.8 * k, { color: F.col, life: BEAT_T.DOME * 2, thick: 0.12, ground: true });
    }
    const t0 = 2 / 24, gather = P.state === 'gather';
    if (!gather && F.out < 0) F.out = F.t; // the Counter strikes (or it's let go): the aura goes out
    if (F.out >= 0 && F.t - F.out > BEAT_T.FADE) { b.flare = null; Sound.beatFlareEnd(); return; }
    if (F.t < t0) return;
    if (this.own(P)) return; // (his own sign from here: the pillar fed his guns)
    if (gather && P.gatherLevel > F.lv) { F.lv = P.gatherLevel; F.surge = 0.2; } F.surge = Math.max(0, F.surge - dt); // each level: the flame leaps
    let a = Ease.outCubic(clamp01((F.t - t0) / BEAT_T.RISE)); // it rises from the feet
    const settle = clamp01((F.t - t0 - BEAT_T.HOLD) / BEAT_T.FADE), ember = this.signed(P) ? BEAT_T.EMBER : lerp(1, BEAT_T.EMBER, settle);
    a *= Math.min(ember, 1) + F.surge * 1.5; if (F.out >= 0) a *= 1 - clamp01((F.t - F.out) / BEAT_T.FADE);
    const len = 0.45 + 0.55 * Math.min(1.3, a / Math.max(0.01, k)); // (the length follows the flame; the light falls slower, so an ember still reads)
    if (a <= 0.01) return;
    const pts = this.pts || (this.pts = new Array(AURA_AT.length * 5));
    for (let i = 0; i < AURA_AT.length; i++) { const j = J[AURA_AT[i][0]] || J.hip; pts[i * 5] = j.x; pts[i * 5 + 1] = j.y; pts[i * 5 + 2] = j.z; pts[i * 5 + 3] = AURA_AT[i][1]; pts[i * 5 + 4] = AURA_AT[i][2]; }
    FX.beatAura(pts, a * k, F.col, Time.real, len);
    FX.quad(T_GROUND_RING, x, y + 0.03, z, F.col, Math.min(0.3, 0.22 * a * k), 0.85, { thick: 1 }); // the pool of it on the ground
    if (FX.dark <= 0 || F.t < BEAT_T.DROP) this.mine(() => FX.keyLight(x, y + 1, z, 0.55 * a * k, F.col));
  },
  catchGlow(P, b, dt) {
    const C = b.cat; if (!C) return;
    const k = this.k('catch'); if (!(k > 0)) { b.cat = null; return; }
    C.t += dt; if (C.t < BEAT_T.CATCH_AT) return;
    const u = (C.t - BEAT_T.CATCH_AT) / BEAT_T.CATCH; if (u >= 1) { b.cat = null; return; }
    const J = P.J, a = (1 - Ease.inQuad(u)) * k, q = this.q || (this.q = [0, 0, 0]);
    // the glints: twenty-two over the first 0.45 s (Clyde's from the limb that took it first), each a twinkle that drifts off
    const want = Math.min(BEAT_T.GLINTS, Math.ceil(BEAT_T.GLINTS * Math.min(1, u * BEAT_T.CATCH / 0.45)));
    for (; C.n < want; C.n++) {
      const pool = C.limb && LIMB_OF[C.limb] && C.n < 6 ? LIMB_OF[C.limb] : null, i = pool ? cpick(pool) : crandi(0, LIMBS.length - 1); this.onLimb(J, i, q);
      const cx = Cam.pos.x - q[0], cy = Cam.pos.y - q[1], cz = Cam.pos.z - q[2], cl = Math.hypot(cx, cy, cz) || 1; q[0] += cx / cl * 0.06; q[1] += cy / cl * 0.06; q[2] += cz / cl * 0.06; // on the skin, the side we see
      const ox = q[0] - P.x, oz = q[2] - P.z, ol = Math.hypot(ox, oz) || 1, s = crand(0.15, 0.5), nr = this.near(q[0], q[1], q[2]);
      FX.star(q[0], q[1], q[2], crand(0.08, 0.14) * k * nr, { color: '#ffffff', life: crand(0.06, 0.12), rot: crand(0, 1) });
      FX.spark(q[0], q[1], q[2], ox / ol * s, crand(0.2, 0.6), oz / ol * s, { color: cpick(['#fff1c8', '#ffd890', BEAT_HOT]), life: crand(0.4, 0.8), width: 0.03 * nr, len: 0.004, grav: 0, drag: 1.5 });
    }
    const pts = this.gpts || (this.gpts = new Array(AURA_AT.length * 5));
    for (let i = 0; i < AURA_AT.length; i++) { const j = J[AURA_AT[i][0]] || J.hip; pts[i * 5] = j.x; pts[i * 5 + 1] = j.y; pts[i * 5 + 2] = j.z; pts[i * 5 + 3] = AURA_AT[i][1]; pts[i * 5 + 4] = AURA_AT[i][2]; }
    FX.beatGlow(pts, a);
  },
  // the hero's rim, warmed while the Catch glows (Player.render)
  // (to the screen as well: up close the rim's band covers the body. None on a hero who parries with the body, Clyde: his lit limb is the
  // parry's sign, approved, and on his white suit the rim went gold-white at 0.7 m, 7.6 to 17% of the frame white, 2026-10-21)
  rim(P) {
    const B = P.bfx; if (!B || (P.def && P.def.deflect)) return 0; let r = 0; const near = clamp((Math.hypot(P.x - Cam.pos.x, P.y + 1.2 - Cam.pos.y, P.z - Cam.pos.z) - 0.4) / 3.6, 0.45, 1);
    if (B.cat && B.cat.t >= BEAT_T.CATCH_AT) r = (1 - Ease.inQuad(clamp01((B.cat.t - BEAT_T.CATCH_AT) / BEAT_T.CATCH))) * this.k('catch');
    if (B.fist && B.fist.rimT) r = Math.max(r, (0.5 + 0.4 * (1 - clamp01((Time.real - B.fist.rimT) / BEAT_T.RIM))) * this.k('fist')); // the fist's burst runs through her outline, then it stays warm from the hand while held
    return r * near;
  },
};

// The drawing, as FX calls (a partner's machine replays them: net.js captures every FX function), each a handful of numbers a frame
const _bfxR = new THREE.Vector3();
function bfxHash(n) { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); } // (a lick's height and bend for its cycle: the same on every machine, no random draw)
Object.assign(FX, {
  // the fist: a white-hot core and its amber halo; w the warm-up (0) or the held fist (1)
  beatHand(x, y, z, k, w, lo = 0.6) {
    if (k <= 0.005) return;
    const near = clamp((Math.hypot(x - Cam.pos.x, y - Cam.pos.y, z - Cam.pos.z) - 0.3) / 3.7, lo, 1); // (to the screen, but up close the fist itself has to read as lit: the films' insert; Clyde's smaller, on his white suit)
    if (w > 0) this.quad(T_GLOW, x, y, z, BEAT_HOT, Math.min(0.9, 0.9 * k) * w, 0.06 * near); // (white-hot only at its very heart)
    this.quad(T_GLOW, x, y, z, BEAT_AMBER, Math.min(0.6, (0.22 + 0.2 * w) * k), (0.16 + 0.3 * w) * near); // (amber, wide enough to show past her hip from behind: the hand itself is hidden there)
  },
  // the aura: licks of flame up both edges of the silhouette (x, y, z, length, the body's half width there: pts in fives), from this
  // screen's camera, so it's the outline from wherever it's seen; set a little behind the body so the body hides its middle. Fire, not
  // blades (HQ, 2026-10-21: even straight tongues read as a crown of spikes): two licks to an edge, each on its own short cycle (0.35 to
  // 0.6 s, out of step with its twin), shooting up fast and dying slower, as tall as its cycle draws (uneven: 55 to 120%), its tip a
  // second piece that curls out (or back) and thins as it dies; smooth, never stepped (rule 8). A hot core in the tall ones up top. Their
  // width keeps to the screen (near: the play camera's 4 m is 1): close up they thin to licks round the outline, never a wash over the
  // frame (HQ's 0.7 m, 2026-10-21: at full width the frame went 17 to 26% white, today's gather 5%)
  beatAura(pts, a, col, t, len = 1) {
    if (a <= 0.01) return;
    const cam = Cam.pos, r = Cam.right(_bfxR), al = Math.min(0.75, 0.6 * Math.sqrt(a)), wa = Math.min(1, a * 1.6);
    for (let i = 0, n = pts.length / 5; i < n; i++) {
      const x = pts[i * 5], y = pts[i * 5 + 1], z = pts[i * 5 + 2], h = pts[i * 5 + 3], hw = pts[i * 5 + 4], top = h >= 1, head = i === n - 1 && n > 1;
      let bx = x - cam.x, bz = z - cam.z; const bl = Math.hypot(bx, bz) || 1; bx = bx / bl * 0.12; bz = bz / bl * 0.12;
      const near = clamp((Math.hypot(bl, y - cam.y) - 0.4) / 3.6, 0.15, 1), an = al * (0.55 + 0.45 * near);
      for (let sd = head ? -1.5 : -1; sd <= 1.5; sd += head ? 1.5 : 2) { // (two edges; the head a third lick, up the middle)
        for (let q = 0; q < 2; q++) {
          const id = i * 7 + sd * 2 + q * 3 + 11, c = t * (1.65 + 1.2 * bfxHash(id)) + bfxHash(id + 5) + q * 0.5, cyc = Math.floor(c), p = c - cyc;
          const rise = p < 0.28 ? Ease.outCubic(p / 0.28) : 1, die = p < 0.28 ? 1 : 1 - Ease.inQuad((p - 0.28) / 0.72);
          const L = h * len * (head && sd === 0 ? 1.15 : 1) * (0.55 + 0.65 * bfxHash(id * 3 + cyc)) * rise * (0.6 + 0.4 * die), wd = (0.07 + 0.05 * h) * wa * near * (0.35 + 0.65 * die);
          if (L < 0.03) continue;
          const lean = (0.12 + 0.12 * bfxHash(id + cyc)) * Math.sign(sd), curl = lean + (bfxHash(id * 7 + cyc) > 0.35 ? 1 : -0.7) * Math.sign(sd || 1) * (0.25 + 0.9 * p); // (the tip bends further as the lick rises: out, or now and then back)
          let dx = r.x * lean, dy = 1, dz = r.z * lean; let dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
          const ex = x + r.x * Math.sign(sd) * hw + bx, ez = z + r.z * Math.sign(sd) * hw + bz, L0 = L * 0.62, al1 = an * (0.45 + 0.55 * die);
          this.quad(T_STREAK, ex + dx * L0 * 0.5, y + dy * L0 * 0.5, ez + dz * L0 * 0.5, col, al1, L0, { dir: [dx, dy, dz], sy: wd });
          if (top && q === 0) this.quad(T_STREAK, ex + dx * L0 * 0.42, y + dy * L0 * 0.42, ez + dz * L0 * 0.42, BEAT_HOT, al1 * 0.6 * near, L0 * 0.6, { dir: [dx, dy, dz], sy: wd * 0.35 });
          const tx = ex + dx * L0 * 0.8, ty = y + dy * L0 * 0.8, tz = ez + dz * L0 * 0.8; let cx = r.x * curl, cy = 1, cz = r.z * curl; dl = Math.hypot(cx, cy, cz); cx /= dl; cy /= dl; cz /= dl;
          const L1 = L * 0.5; this.quad(T_STREAK, tx + cx * L1 * 0.5, ty + cy * L1 * 0.5, tz + cz * L1 * 0.5, col, an * die, L1, { dir: [cx, cy, cz], sy: wd * 0.55 }); // the tip, thinner, curling
        }
      }
    }
  },
  // the Catch's glow: a soft halo round the body (behind it, so only the outline shows)
  beatGlow(pts, a) {
    if (a <= 0.01) return;
    const cam = Cam.pos;
    for (let i = 0, n = pts.length / 5; i < n; i++) {
      const x = pts[i * 5], y = pts[i * 5 + 1], z = pts[i * 5 + 2]; let bx = x - cam.x, bz = z - cam.z; const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl; const near = clamp((bl - 0.4) / 3.6, 0.25, 1);
      this.quad(T_GLOW, x + bx * 0.14, y, z + bz * 0.14, BEAT_AMBER, Math.min(0.35, 0.22 * a) * (0.6 + 0.4 * near), 0.3 * near);
    }
  },
});
Beat.fx = BeatFX; Beat.listen((kind, P, o) => BeatFX.on(kind, P, o));
Beat.tick((P, w) => BeatFX.tick(P, w));
