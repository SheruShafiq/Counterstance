// ─── Counterstance 3D · the crowd ───────────────────────────────────────────
'use strict';

// a boss is a boss on every machine and to every path that asks (HQ, 2026-10-30: Hal's kind is the brute's, so cfg.boss alone missed him and
// Vee's blink took his whole life in co-op): Boss.attach's definition, the spawn's flag (the guest's copy has it too) or the kind's own
function isBoss(e) { return !!(e && (e.boss || (e.opts && e.opts.boss) || (e.cfg && e.cfg.boss))); }

const E_CLIPS = {
  H: A.eStrike(A.R_WIND_H, A.R_STRIKE_H, A.R_FOLLOW_H, A.R_STANCE, 0.08, 0.55),
  S: A.eStrike(A.R_WIND_S, A.R_STRIKE_S, A.R_FOLLOW_S, A.R_STANCE, 0.08, 0.55),
  T: A.eStrike(A.R_THRUST_W, A.R_THRUST, A.R_THRUST, A.R_STANCE, 0.06, 0.6),
  BSLAM: A.eStrike(A.B_WIND, A.B_SLAM, A.B_SLAM_F, A.B_STANCE, 0.1, 0.9),
  BSWEEP: A.eStrike(A.B_WIND_S, A.B_SWEEP, A.B_SWEEP_F, A.B_STANCE, 0.1, 0.7),
  D: A.D_CUTS.map((p, i) => A.eStrike(A.D_CUTS[(i + 3) % 4], p, A.D_CUTS[(i + 1) % 4], A.D_STANCE, 0.035, 0.2)),
  NJAB: A.N_JAB_C, NF1: A.N_CROSS_C, NF2: A.N_HOOK_C, NF3: A.N_PALM_C, // Noor's hands (boss.js 'noor': the jab, the flurry's cross, hook and palm heel)
  STAGGER: clip(0.6, [K(0.05, A.STAGGER, 'snap'), K(0.3, P({ hz: A.STAGGER.hz - 0.05 }, A.STAGGER), 'outCubic'), K(0.6, A.R_STANCE)]),
  FLINCH: clip(0.3, [K(0.04, A.FLINCH, 'snap'), K(0.3, A.R_STANCE, 'outCubic')]),
  BROKEN: clip(0.5, [K(0.08, A.STAGGER, 'snap'), K(0.5, A.BROKEN, 'outBack')]),
  G_FIRE: clip(0.3, [K(0.03, A.G_RECOIL, 'snap'), K(0.3, A.G_AIM, 'outCubic')]),
  G_BFIRE: clip(0.085, [K(0.02, P({ hz: A.G_BRACE.hz - 0.04, bP: A.G_BRACE.bP + 0.1 }, A.G_BRACE), 'snap'), K(0.085, A.G_BRACE, 'outCubic')]),
  C_THROW: clip(0.35, [K(0.06, A.C_THROW, 'snap', 1), K(0.35, A.C_CAST, 'outCubic')]),
};
// anticipation: snap most of the way into the wind-up, then keep coiling like a spring until release
const windClip = (pose, dur) => clip(dur, [K(dur * 0.45, pose, 'outCubic'), K(dur, P({ hz: pose.hz - 0.05, hy: pose.hy - 0.03, lean: pose.lean - 0.06, yR: pose.yR + 0.04, bP: pose.bP + 0.08 }, pose), 'inSine')]);

const PIERCE_CHANCE = { ronin: 0.14, brute: 0.3, duelist: 0.3 }; // how often a single blow is parry-only
// The guard (GDD 8; the user, 2026-09-26: "my wife's mashing her way through the game"): these block basic
// cuts that come at their front while they aren't busy. Three blocked in quick succession and they throw you
// off and counter at once.
const _tellR = new THREE.Vector3(), _tellU = new THREE.Vector3(); // (the clearer tells' diamond, in the camera's plane)
// a tell's colour, one for the glint, its trail and the parry teach's ring (FB-975: an enemy's trail keeps its tell's colour; the thinking
// room, 2026-11-05: the parry-only blow glinted magenta and trailed crimson). Clearer tells: 0 Classic, 1 Clear (the default), 2 Every shape
const tellPierceCol = () => (+Settings.get('tellShape') > 0 ? '#ff4dff' : '#ff1030');
const tellCol = (e) => (e.atk && e.atk.pierce ? tellPierceCol() : e.glintHeavy || (e.atk && e.atk.def && e.atk.def.hits[0].weight === 'heavy') ? COL.gold : +Settings.get('tellShape') > 0 ? '#ffffff' : COL.red);
const ALIEN_RIM = '#5dffb0'; // the aliens' own light (a placeholder until the redesign)
// Blood is red, even theirs (the user, 2026-10-01: "keep the blood red not green"): dark at the core, a hot red where the light catches it, near-black where it pools
const BLOOD = '#2a0306', BLOOD_HI = '#ff2a3a', BLOOD_POOL = '#3a050a';
const GUARDS = { ronin: 1, duelist: 1, dancer: 1, brute: 1 };
const GUARD_COUNTER = {
  ronin: { wind: A.R_WIND_H, hits: [{ t: 0.36, clip: 'H', st: 0.07, dmg: 14, weight: 'medium', range: 3.2, half: 70, lunge: 11, yOff: 0.3 }], end: 0.95 },
  brute: { wind: A.B_WIND_S, hits: [{ t: 0.5, clip: 'BSWEEP', st: 0.08, dmg: 18, weight: 'heavy', range: 3.4, half: 90, lunge: 5, yOff: 0 }], end: 1.2 },
  dancer: { wind: A.D_WIND, hits: [{ t: 0.3, clip: 'D1', st: 0.035, dmg: 10, weight: 'light', range: 2.6, half: 80, lunge: 6, yOff: 0.15 }, { t: 0.42, clip: 'D2', st: 0.035, dmg: 10, weight: 'light', range: 2.6, half: 80, lunge: 3, yOff: -0.1 }], end: 0.95 },
};
GUARD_COUNTER.duelist = GUARD_COUNTER.ronin;
// t = seconds from start · range metres · half = half-angle of the arc (deg) · yOff = contact height vs chest
const MELEE = {
  slash: { wind: A.R_WIND_H, hits: [{ t: 0.72, clip: 'H', st: 0.08, dmg: 12, weight: 'light', range: 2.3, half: 60, lunge: 6, yOff: 0.35 }], end: 1.25 },
  combo: { wind: A.R_WIND_H, hits: [
    { t: 0.72, clip: 'H', st: 0.08, dmg: 10, weight: 'light', range: 2.3, half: 60, lunge: 6, yOff: 0.35 },
    { t: 1.02, clip: 'S', st: 0.08, dmg: 10, weight: 'light', range: 2.4, half: 80, lunge: 5, yOff: 0 },
    { t: 1.32, clip: 'H', st: 0.08, dmg: 12, weight: 'light', range: 2.4, half: 60, lunge: 7, yOff: 0.35 },
  ], end: 1.9 },
  thrust: { wind: A.R_THRUST_W, hits: [{ t: 0.8, clip: 'T', st: 0.06, dmg: 14, weight: 'medium', range: 3.2, half: 30, lunge: 13, yOff: 0 }], end: 1.35 },
  slam: { wind: A.B_WIND, hits: [{ t: 1.05, clip: 'BSLAM', st: 0.1, dmg: 26, weight: 'heavy', range: 3.2, half: 50, lunge: 4, yOff: 0.5, wave: true }], end: 1.9, armor: true },
  sweep: { wind: A.B_WIND_S, hits: [
    { t: 0.95, clip: 'BSWEEP', st: 0.1, dmg: 20, weight: 'heavy', range: 3.4, half: 90, lunge: 5, yOff: 0 },
    { t: 1.75, clip: 'BSLAM', st: 0.1, dmg: 24, weight: 'heavy', range: 3.2, half: 50, lunge: 4, yOff: 0.5, wave: true },
  ], end: 2.5, armor: true },
};
function hundredCuts(n) {
  const hits = [];
  for (let i = 0; i < n; i++) hits.push({ t: 0.62 + i * 0.088, clip: 'D' + (i % 4), st: 0.035, dmg: 5, weight: 'light', range: 2.2, half: 80, lunge: 1.2, yOff: [0.4, -0.1, 0.15, -0.35][i % 4] });
  return { wind: A.D_WIND, hits, end: 0.62 + n * 0.088 + 0.5, flurry: true };
}

// A small pool of blade smears for enemies (at most 6 extra draw calls)
const EnemySmears = {
  free: [], made: 0,
  take() { if (this.free.length) return this.free.pop(); if (this.made >= 6) return null; this.made++; return new Smear('#ffffff', 18); },
  give(s) { s.hist.length = 0; s.mesh.visible = false; this.free.push(s); },
};
const ETYPES = {
  ronin: { build: 'ronin', hp: 60, posture: 3, speed: 4.2, scale: 1, rim: '#ff3a55', stance: A.R_STANCE, weapon: 'katana', acc: ['kasa'], rope: { at: 'hip', n: 6, seg: 0.1, w0: 0.1, w1: 0.03, col: '#b3122b' } },
  gunner: { build: 'gunner', hp: 40, posture: 2, speed: 3.6, scale: 1, rim: '#ff5a3a', stance: A.G_STANCE, weapon: 'rifle', acc: ['cap'], ranged: true, rope: { at: 'hip', n: 5, seg: 0.14, w0: 0.28, w1: 0.18, col: '#0b0a10' } },
  brute: { build: 'brute', hp: 220, posture: 4, speed: 2.4, scale: 1.25, rim: '#ffb040', stance: A.B_STANCE, weapon: 'club', acc: ['horns'], rope: { at: 'hip', n: 5, seg: 0.12, w0: 0.26, w1: 0.1, col: '#3a1010' } },
  dancer: { build: 'dancer', hp: 80, posture: 3, speed: 7, scale: 1, rim: '#ff3aa0', stance: A.D_STANCE, weapon: 'twin', acc: ['mask'], rope: { at: 'head', n: 12, seg: 0.09, w0: 0.1, w1: 0.02, col: '#c01840' } },
  caster: { build: 'caster', hp: 55, posture: 2, speed: 3, scale: 1, rim: '#ff8a2a', stance: A.C_STANCE, weapon: 'none', acc: ['halo', 'robe'], ranged: true, fly: true },
  // Kagerō: a named swordsman built around barrages. Every tool the crowd has, in one body.
  duelist: { build: 'ronin', hp: 560, posture: 7, speed: 6, scale: 1.12, rim: '#f4e2b0', stance: A.R_STANCE, weapon: 'katana', acc: ['kasa'], boss: true, rope: { at: 'head', n: 12, seg: 0.1, w0: 0.12, w1: 0.03, col: '#e8dcc0' } },
  // The One Cut (GDD 9, the one-hit boss): every blow kills. The big ones are slow and obvious; one is
  // very quick and comes at a random moment. Parry that one and it's worth a hundred parries.
  herald: { build: 'ronin', hp: 3200, posture: 10, speed: 3.4, scale: 1.45, rim: '#dff0ff', stance: A.R_STANCE, weapon: 'katana', acc: ['kasa'], boss: true, rope: { at: 'head', n: 14, seg: 0.12, w0: 0.14, w1: 0.03, col: '#f4f8ff' } },
};
const HERALD = {
  cleave: { wind: A.R_WIND_H, hits: [{ t: 1.55, clip: 'H', st: 0.1, dmg: 999, weight: 'heavy', range: 3.2, half: 75, lunge: 9, yOff: 0.3 }], end: 2.5, obvious: true },
  reap: { wind: A.R_WIND_S, hits: [{ t: 1.35, clip: 'S', st: 0.1, dmg: 999, weight: 'heavy', range: 3.6, half: 110, lunge: 6, yOff: 0 }], end: 2.3, obvious: true },
  quick: { wind: A.R_THRUST_W, hits: [{ t: 0.26, clip: 'T', st: 0.04, dmg: 999, weight: 'medium', range: 3.8, half: 35, lunge: 18, yOff: 0, jackpot: true }], end: 0.9 },
};
// the duelist's cross: five fast cuts from alternating sides, one read
const CROSS = { wind: A.R_WIND_S, hits: [0, 1, 2, 3, 4].map((i) => ({ t: 0.66 + i * 0.13, clip: i % 2 ? 'H' : 'S', st: 0.06, dmg: 9, weight: i === 4 ? 'medium' : 'light', range: 2.6, half: 70, lunge: 3, yOff: i % 2 ? 0.35 : 0 })), end: 0.66 + 5 * 0.13 + 0.6 };

// ── the parry bench's duelist (Variant 'parry' B, Station 10; 2026-12-11): two attacks with no glint, read from the body alone. Each starts
// in four phases: a setup that breaks the silhouette (15-16 frames), an apex held nearly still while the weight sinks, a release that starts
// slow and lands fast (the contact key's own pace, rig.js 'snap'; the hips lead the blade by 2-3 frames on the chain), contact. A small cue
// at the apex and the swing's steel with the release (runAttack); never begun while off camera (think)
const benchDuel = () => benchParry() && Game.mode === 'playground' && Game.pgStation === 9;
const BENCH = (() => {
  // (pass 2: coiled wide over the right shoulder, the body turned away and the head kept on her, the blade laid back off the vertical: a
  // shape against the sky, not a thin upright line on the background's own verticals)
  const OVH_APEX = PD({ hy: -0.08, lean: -14, yaw: -38, cYaw: -24, hdY: 34, hdP: -6, rR: 0.3, aR: 62, yR: 0.42, bY: 150, bP: 10, bR: 40, rL: 0.26, aL: 36, yL: 0.36, grip: 1, fRx: 0.16, fRz: -0.32, fLx: -0.16, fLz: 0.36 });
  const OVH_SINK = PD({ hy: -0.14, lean: -11, hdP: -3 }, OVH_APEX);
  const X1_APEX = PD({ hy: -0.12, lean: -6, yaw: -62, cYaw: -38, hdY: 46, rR: 0.44, aR: 132, yR: 0.06, bY: 175, bP: 18, bR: 80, rL: 0.3, aL: 60, yL: -0.3, grip: 0.8, fRx: 0.2, fRz: -0.28, fLx: -0.2, fLz: 0.32 });
  const X1_SINK = PD({ hy: -0.16, lean: -4, yaw: -64 }, X1_APEX);
  const X2_APEX = PD({ hy: -0.06, lean: -16, yaw: 8, cYaw: 10, hdP: -8, rR: 0.12, aR: 0, yR: 0.52, bY: 180, bP: 52, rL: 0.12, aL: 0, yL: 0.48, grip: 1 }, A.R_WIND_H);
  const X3_APEX = PD({ hy: -0.14, lean: -6, yaw: -56, cYaw: -32, hdY: 40, rR: 0.42, aR: 126, yR: 0.02, bY: 172, bP: 14 }, A.R_WIND_S);
  // a release (and, mid-string, its own short setup and hold first): st is the clip's lead before contact, rel the release alone
  const blow = (setup, hold, apex, sink, rel, strike, follow, chain, dur) => {
    const keys = []; if (setup > 0) keys.push(K(setup, apex, 'outCubic')); if (hold > 0) keys.push(K(setup + hold, sink, 'inOutSine'));
    const c = setup + hold + rel; keys.push(K(c, strike, 'snap', chain), K(c + 0.12, follow, 'outCubic'), K(dur, A.R_STANCE)); return clip(dur, keys);
  };
  // the opening (pass 2): thrown wide open for the whole second, the weight back on the heels, the sword arm flung out and up behind, the
  // other arm out the far side, the chest square to her and the head knocked back; sagging a little, then back to guard only at the end
  const OPEN = PD({ hy: -0.1, hz: -0.18, lean: -34, yaw: 10, cYaw: 8, hdP: -34, rR: 0.42, aR: 122, yR: 0.38, bY: 165, bP: 38, bR: 20, rL: 0.4, aL: -112, yL: 0.18, grip: 0, fRx: 0.16, fRz: 0.16, fLx: -0.18, fLz: -0.38 });
  E_CLIPS.BOPEN = clip(1.0, [K(0.05, OPEN, 'snap'), K(0.82, PD({ hy: -0.16, hz: -0.2, lean: -30, hdP: -26, yR: 0.3, yL: 0.1 }, OPEN), 'linear'), K(1.0, A.R_STANCE, 'inOutSine')]);
  const wind = (setup, hold, apex, sink) => clip(setup + hold, [K(setup, apex, 'outCubic'), K(setup + hold, sink, 'inOutSine')]);
  const H = { range: 2.7, half: 75 };
  // pass 3: every hit of the cross has a wind-up you can see. After a contact: 50 ms of follow-through, a 130 ms setup to its own apex, a
  // near-still hold (150 ms before hit 2, 220 ms before hit 3) with its apex cue, then a 150 ms release with the steel's bite: contacts
  // 480 and 550 ms apart, the same every time (a deflect's freeze holds the blade, never the clock: freezeFor). The Tuning row Wind-up
  // pace (benchPace) stretches every setup and hold, never a release; the clips are rebuilt when it changes
  const FT = 0.05, REL = 0.15;
  const build = (p) => {
    const s2 = 0.13 * p, h2 = 0.15 * p, s3 = 0.13 * p, h3 = 0.22 * p;
    Object.assign(E_CLIPS, {
      BX1: blow(0, 0, null, null, REL, A.R_STRIKE_S, A.R_FOLLOW_S, 1, 0.5),
      BX2: blow(s2, h2, X2_APEX, PD({ hy: -0.1 }, X2_APEX), REL, A.R_STRIKE_H, A.R_FOLLOW_H, 1, s2 + h2 + REL + 0.29),
      BX3: blow(s3, h3, X3_APEX, PD({ hy: -0.17 }, X3_APEX), REL, A.R_STRIKE_S, A.R_FOLLOW_S, 1, s3 + h3 + REL + 0.48),
      BOVH: blow(0, 0, null, null, 0.15, A.R_STRIKE_H, A.R_FOLLOW_H, 0.8, 0.75),
    });
    const t1 = (0.25 + 0.2) * p + REL, t2 = t1 + FT + s2 + h2 + REL, t3 = t2 + FT + s3 + h3 + REL, to = (0.27 + 0.45) * p + 0.15;
    return {
      cross: { bench: true, name: 'cross', windClip: wind(0.25 * p, 0.2 * p, X1_APEX, X1_SINK), hits: [
        { ...H, t: t1, clip: 'BX1', st: REL, rel: REL, ap: 0.25 * p, dmg: 10, weight: 'light', lunge: 5, yOff: 0 },
        { ...H, t: t2, clip: 'BX2', st: s2 + h2 + REL, rel: REL, ap: t2 - REL - h2, hold: [t2 - REL - h2, t2 - REL], dmg: 10, weight: 'light', lunge: 4, yOff: 0.35 },
        { ...H, t: t3, clip: 'BX3', st: s3 + h3 + REL, rel: REL, ap: t3 - REL - h3, hold: [t3 - REL - h3, t3 - REL], dmg: 16, weight: 'medium', lunge: 5, yOff: 0 },
      ], end: t3 + 0.75 },
      overhead: { bench: true, name: 'overhead', windClip: wind(0.27 * p, 0.45 * p, OVH_APEX, OVH_SINK), hits: [
        { ...H, t: to, clip: 'BOVH', st: 0.15, rel: 0.15, ap: 0.27 * p, dmg: 28, weight: 'heavy', lunge: 6.5, yOff: 0.4, half: 60 },
      ], end: to + 0.8 },
    };
  };
  let pace = 1, defs = build(1);
  const now = () => { const p = typeof Tune !== 'undefined' ? Tune.get('benchPace') || 1 : 1; if (p !== pace) { pace = p; defs = build(p); } return defs; };
  return { get cross() { return now().cross; }, get overhead() { return now().overhead; } };
})();

// The dock hand lets the weight of the tool cross the body. The reactor guard presents the loaded left sleeve.
// Keep these on the existing strike clock: glints, dodge, posture and both players' parries all use the same hit.
const CUTTER_REST = PD({ hy: -0.045, yaw: -10, cYaw: 14, rR: 0.29, aR: 65, yR: -0.42, bY: 41, bP: -38, rL: 0.24, aL: -47, yL: -0.32, fRx: 0.14, fRz: -0.11, fLx: -0.14, fLz: 0.14 });
const CUTTER_LOAD = PD({ hy: -0.13, hx: 0.09, hz: -0.06, yaw: 18, cYaw: 22, lean: -6, hdY: -22, sR: 0.06, rR: 0.39, aR: 106, yR: 0.09, bY: 132, bP: 54, rL: 0.34, aL: -30, yL: -0.15 }, CUTTER_REST);
const CUTTER_PULL = PD({ hy: -0.12, hz: 0.23, lean: 18, yaw: -12, cYaw: -14, rR: 0.52, aR: -16, yR: -0.18, bY: -46, bP: -8, rL: 0.28, aL: -95, yL: -0.24, fLz: 0.27, tR: 16 }, CUTTER_REST);
const CUTTER_END = PD({ hx: -0.09, hz: 0.14, cYaw: -38, rR: 0.36, aR: -34, yR: -0.46, bY: -93, bP: -36, hdP: 9 }, CUTTER_PULL);
const CUTTER_BACK = PD({ hy: -0.06, hz: 0.14, yaw: 18, cYaw: 14, lean: 10, rR: 0.51, aR: 24, yR: -0.08, bY: 28, bP: 32, rL: 0.22, aL: -60, yL: -0.34 }, CUTTER_REST);
const BRACE_REST = PD({ hy: -0.075, lean: 8, yaw: -12, cYaw: -12, rR: 0.24, aR: 44, yR: -0.22, rL: 0.34, aL: -27, yL: -0.07, eL: 46, fRx: 0.21, fRz: -0.14, fLx: -0.2, fLz: 0.18, bK: 0 });
const BRACE_LOAD = PD({ hy: -0.19, hx: 0.075, hz: -0.095, lean: 16, yaw: 4, cYaw: 18, hdP: -8, sL: 0.08, rL: 0.23, aL: -76, yL: -0.04, eL: 65, rR: 0.31, aR: 12, yR: -0.18 }, BRACE_REST);
const BRACE_DRIVE = PD({ hz: 0.27, hx: -0.07, hy: -0.13, lean: 27, yaw: -20, cYaw: -18, rL: 0.53, aL: -21, yL: -0.06, eL: 33, rR: 0.3, aR: 74, yR: -0.31, fLz: 0.29, fRz: -0.26, tR: 20 }, BRACE_REST);
const BRACE_SPENT = PD({ hz: 0.24, hy: -0.21, lean: 34, rL: 0.45, aL: -37, yL: -0.38, hdP: 12, sL: -0.04 }, BRACE_DRIVE);
const BRACE_CHECK = PD({ hy: -0.09, hz: 0.14, yaw: 12, cYaw: 14, rR: 0.56, aR: 12, yR: -0.12, rL: 0.25, aL: -55, yL: -0.08, fLz: 0.24, tR: 12 }, BRACE_REST);
// An empty-handed customer reaches with both palms, then has to catch their weight on the front foot.
const HANDS_REST = PD({ hy: -0.035, lean: 11, hdP: -5, rR: 0.21, aR: 47, yR: -0.5, rL: 0.25, aL: -40, yL: -0.34, fRx: 0.12, fRz: -0.13, fLx: -0.14, fLz: 0.15, grip: 0, bK: 0 });
const HANDS_LOAD = PD({ hz: -0.07, hy: -0.09, lean: -3, hdP: 10, rR: 0.27, aR: 48, yR: -0.18, rL: 0.28, aL: -52, yL: -0.12 }, HANDS_REST);
const HANDS_PUSH = PD({ hz: 0.22, lean: 22, hy: -0.095, rR: 0.55, aR: 17, yR: -0.14, rL: 0.5, aL: -20, yL: -0.18, fLz: 0.32, tR: 16 }, HANDS_REST);
const HANDS_FALL = PD({ hz: 0.20, hy: -0.14, lean: 29, hdP: 17, rR: 0.42, aR: 31, yR: -0.41, rL: 0.28, aL: -65, yL: -0.35 }, HANDS_PUSH);
Object.assign(E_CLIPS, {
  CUT: A.eStrike(CUTTER_LOAD, CUTTER_PULL, CUTTER_END, CUTTER_REST, 0.11, 0.69),
  RETURN: A.eStrike(CUTTER_END, CUTTER_BACK, CUTTER_LOAD, CUTTER_REST, 0.085, 0.57),
  DRIVE: A.eStrike(BRACE_LOAD, BRACE_DRIVE, BRACE_SPENT, BRACE_REST, 0.14, 0.91),
  CHECK: A.eStrike(BRACE_REST, BRACE_CHECK, BRACE_REST, BRACE_REST, 0.065, 0.41),
  PUSH: A.eStrike(HANDS_LOAD, HANDS_PUSH, HANDS_FALL, HANDS_REST, 0.10, 0.70),
});
const DOCK_PULL = { wind: CUTTER_LOAD, hits: [{ t: 0.78, clip: 'CUT', st: 0.11, dmg: 15, weight: 'medium', range: 1.76, half: 48, lunge: 8.4, yOff: 0.34 }], end: 1.46 };
const DOCK_RETURN = { wind: CUTTER_LOAD, hits: [DOCK_PULL.hits[0], { t: 1.25, clip: 'RETURN', st: 0.085, dmg: 11, weight: 'light', range: 1.67, half: 69, lunge: 3, yOff: 0.08 }], end: 1.82 };
const REACTOR_DRIVE = { wind: BRACE_LOAD, hits: [{ t: 0.92, clip: 'DRIVE', hand: 'L', st: 0.14, dmg: 24, weight: 'heavy', range: 1.1, half: 32, lunge: 9.6, yOff: 0.18 }], end: 1.85, armor: true };
const REACTOR_CHECK = { wind: BRACE_REST, hits: [{ t: 0.44, clip: 'CHECK', hand: 'R', st: 0.065, dmg: 12, weight: 'medium', range: 1.0, half: 64, lunge: 4, yOff: 0.25 }], end: 0.95 };
const CUSTOMER_PUSH = { wind: HANDS_LOAD, hits: [{ t: 0.61, clip: 'PUSH', hand: 'R', st: 0.10, dmg: 9, weight: 'light', range: 0.94, half: 45, lunge: 6.2, yOff: 0.12 }], end: 1.27 };
const WORKER_COMBAT = {
  ronin: { stance: CUTTER_REST, near: DOCK_RETURN, far: DOCK_PULL, close: 1.38, reach: 2.25, stride: 0.96 },
  brute: { stance: BRACE_REST, near: REACTOR_CHECK, far: REACTOR_DRIVE, close: 1.26, reach: 2.07, stride: 0.78 },
  customer: { stance: HANDS_REST, near: CUSTOMER_PUSH, far: CUSTOMER_PUSH, close: 1.1, reach: 1.52, stride: 0.88 },
};

class Enemy {
  constructor(type, x, z, opts = {}) {
    const base = opts.cfg ? { ...ETYPES[type], ...opts.cfg } : ETYPES[type];
    const cfg = Cast.takenConfig(base, type, opts.resident);
    this.worker = TOMBAUGH_WORKERS && !opts.alien && !opts.boss && !opts.bossId && !opts.simple && !opts.cfg ? WORKER_COMBAT[cfg.unarmed ? 'customer' : type] : null;
    this.type = type; this.cfg = cfg; this.opts = opts;
    this.x = x; this.y = 0; this.z = z; this.vx = 0; this.vy = 0; this.vz = 0;
    this.scale = cfg.scale; this.r = 0.38 * cfg.scale; this.h = 1.8 * cfg.scale;
    this.build = BUILD[cfg.build]; this.stancePose = this.worker ? this.worker.stance : cfg.stance;
    this.yaw = Math.atan2(Player.x - x, Player.z - z);
    this.anim = new Animator(); copyPose(this.stancePose, this.anim.pose); this.anim.setProc(procEnemyIdle, 0.001);
    this.J = newJoints();
    this.fig = Cast.figure(this.build, { rim: cfg.rim, weapon: cfg.weapon, accessories: cfg.acc, bindPose: this.worker && A.CAST_REST }, cfg, type); // (the cast's person when the option is on and it has one: cast.js)
    this.hp = cfg.hp * (opts.hpMult || 1) * Tune.get('enemyHp'); this.maxHp = this.hp;
    if (type === 'duelist' && benchDuel()) { this.bench = true; this.hp = this.maxHp = 240; } // (the parry bench's duelist: BENCH)
    this.faction = opts.alien ? 'alien' : 'hacked'; // who they are: townsfolk the aliens hacked, or the aliens themselves (STORY v2, kills)
    if (opts.elite) { this.elite = true; this.hp *= opts.boss ? 1 : 2.2; this.maxHp = this.hp; this.scale *= opts.boss ? 1.25 : 1.12; this.r *= opts.boss ? 1.25 : 1.12; this.h *= opts.boss ? 1.25 : 1.12; } // arcade: gold-rimmed, tougher
    this.frenzy = !!opts.frenzy;
    this.posture = 0; this.postureMax = cfg.posture + (this.elite ? 2 : 0);
    this.alive = true; this.state = 'spawn'; this.stateT = 0;
    this.onGround = false; this.cooldown = rand(0.6, 1.4) + (opts.delay || 0);
    this.seed = rand(0, 100); this.side = chance(0.5) ? 1 : -1; this.time = 0; this.runPhase = 0;
    this.atk = null; this.glintT = 0; this.glintHeavy = false; this.hitFlash = 0; this.frozenT = 0; this.shownHpT = 0;
    this.attackCount = 0; this.simple = !!opts.simple;
    // a spawn stands on the floor it's meant for: the ground nearest its height (opts.y, or the level the nearest hero stands on), never
    // the top surface over the spot (HQ, 2026-10-29: the club's lesson swordsman spawned at x -18 on the balcony, 4.8 m over Vee on the floor)
    const gy = World.groundAt(x, z, (opts.y ?? Enemies.level(x, z)) + 1.2); this.hoverY = gy + 4.5; this.leash = opts.leash || null;
    if (cfg.rope && !(typeof CastFigure !== 'undefined' && this.fig instanceof CastFigure)) { const ro = cfg.rope; // (the cast's people wear their own clothes, no sash or ribbon: cast.js)
      this.rope = new Rope3(ro.n, ro.seg, x, 1, z); this.ribbon = new Ribbon(ro.n, ro.w0 * cfg.scale, ro.w1 * cfg.scale, ro.col); }
    this.spawnMode = opts.spawn || (cfg.fly ? 'fade' : 'drop');
    if (this.spawnMode === 'drop') { this.y = gy + 13; this.vy = -6; } else this.y = gy;
    if (cfg.fly) { this.y = this.hoverY; this.fadeT = 0; }
    solveRig(this, this.J);
  }
  get center() { return [this.x, this.y + (this.tumble && this.tumble.lie > 0.5 ? 0.35 : 1.1) * this.scale, this.z]; } // (lying: its middle is down by the roof, bodies.js)
  // who this one is going for: the nearer hero (co-op, net.js); alone, always the player
  get P() { return this.tgt && Net.connected ? this.tgt : Player; }
  strikeTo(s) {
    const to = Net.coverTarget(this.P); // co-op cover: a partner carrying a Wall beside you takes it for you
    if (to !== this.P) {
      const w = to === Partner ? Partner : Player, o = to === Partner ? Player : Partner;
      s.x += w.x - o.x; s.y += w.y - o.y; s.z += w.z - o.z; // it meets the covering blade, not the one it was aimed at
      FX.slashLine(w.x, w.y + 1.2, w.z, o.x, o.y + 1.2, o.z, { color: '#ff8fb0', width: 0.04, life: 0.25 });
      FX.word('COVERED', o.x, o.y + 2.4, o.z, 'COVERED', { size: 14, color: '#ff8fb0', life: 0.7, pop: 1.3 }); Sound.coverClang();
    }
    return to === Player ? Combat.strike(s) : Net.strikeRemote(this, s, to); // (to my partner, or in the arcade for six another seat's body: seats.js)
  }
  get pan() { return panOf(this.x, this.z); }
  freezeFor(t) { // (a bench attack's clock runs on through it, only in a follow-through and ending before the next wind-up: the blade holds, the rhythm doesn't)
    const at = this.state === 'attack' && this.atk; if (at && at.def.bench) { const c = at.def.hits[at.played - 1], n = at.def.hits[at.played]; if (c && at.t < c.t - 1e-6) t = 0; else if (n) t = Math.min(t, n.t - n.st - at.t); } // (never inside a wind-up)
    this.frozenT = Math.max(this.frozenT, t);
  }
  shake(t, a, air = false) { if (!(t > 0)) return; this.shakeT = this.shakeMax = t; this.shakeA = a * (this.state === 'guard' ? 0.5 : 1); this.shakeAir = air; }
  distTo(P) { return Math.hypot(P.x - this.x, P.z - this.z); }

  update(dt) {
    if (!this.alive) return;
    if (this.remote) return Net.drive(this, dt); // a puppet of the host's enemy (co-op guest)
    if ((this.tgtT = (this.tgtT || 0) - dt) <= 0 && this.state !== 'attack') { this.tgtT = 0.4; this.tgt = Net.nearestHero(this); }
    this.time += dt; this.stateT += dt;
    this.glintT = Math.max(0, this.glintT - dt); this.hitFlash = Math.max(0, this.hitFlash - dt * 5); this.shownHpT = Math.max(0, this.shownHpT - dt);
    if (this.frozenT > 0) { this.frozenT -= dt; if (this.state === 'attack' && this.atk && this.atk.def.bench) this.atk.t += dt; this.animate(0); return; }
    if (this.thr) this.takeThrow(); // a hit's throw: off their feet, or a shove (bodies.js)
    this.cooldown -= dt;
    if (this.state !== 'broken' && this.state !== 'stagger') this.posture = Math.max(0, this.posture - dt * 0.18);
    switch (this.state) {
      case 'spawn': this.stateSpawn(dt); break;
      case 'idle': this.think(dt); break;
      case 'attack': this.runAttack(dt); break;
      case 'stagger': case 'hitstun': this.brake(dt, 16); if (this.stateT > this.stunDur && (this.onGround || this.cfg.fly)) this.toIdle(); break; // launched: helpless until they land
      case 'broken':
        this.brake(dt, 20);
        if (chance(dt * 6)) FX.star(this.x + rand(-0.3, 0.3), this.y + 2.2 * this.scale, this.z + rand(-0.3, 0.3), 0.3, { color: this.cfg.rim, life: 0.4 });
        if (this.stateT > 1.9) { this.posture = 0; this.toIdle(); }
        break;
      case 'flung': this.stateFlung(dt); break; // bodies.js: thrown, lying, getting up, splatted on a wall
      case 'downed': this.stateDowned(dt); break;
      case 'rising': this.stateRising(dt); break;
      case 'splat': this.stateSplat(dt); break;
    }
    if (!this.noPhys) this.physics(dt);
    this.animate(dt);
  }
  toIdle() { this.state = 'idle'; this.stateT = 0; this.atk = null; this.anim.setProc(procEnemyIdle, 0.15); }
  brake(dt, k) { const s = Math.hypot(this.vx, this.vz), ns = Math.max(0, s - k * dt); if (s > 0) { this.vx *= ns / s; this.vz *= ns / s; } }
  face(x, z, rate, dt) { this.yaw += wrapAngle(Math.atan2(x - this.x, z - this.z) - this.yaw) * Math.min(1, rate * dt); }

  physics(dt) {
    if (this.cfg.fly) {
      this.groundedT = Math.max(0, (this.groundedT || 0) - dt);
      const hoverTo = this.groundedT > 0 ? World.groundAt(this.x, this.z, this.y + 1) + (this.groundedT < 0.8 ? (0.8 - this.groundedT) * 5 : 0) : this.hoverY; // downed: on the ground, then rising back up
      if (this.state !== 'spawn') this.vy = this.groundedT > 2.9 ? this.vy : (hoverTo + (this.groundedT > 0 ? 0 : Math.sin(this.time * 1.4 + this.seed) * 0.2) - this.y) * (this.groundedT > 0 ? 8 : 3);
      this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
      [this.x, this.z] = World.clampInside(this.x, this.z, 1);
      if (this.leash) this.keepIn();
      return;
    }
    this.vy = Math.max(-32, this.vy - 30 * dt);
    // never lunge through the player
    const P = this.P, gap = 0.95 * this.scale, pdx = P.x - this.x, pdz = P.z - this.z, pd = Math.hypot(pdx, pdz);
    if (pd < gap + 0.8 && Math.abs(P.y - this.y) < 1.5 && P.state !== 'dead') {
      const vn = (this.vx * pdx + this.vz * pdz) / (pd || 1);
      if (vn > 0) { const allow = Math.max(0, (pd - gap) / dt); if (vn > allow) { const k = (vn - allow) / (pd || 1); this.vx -= pdx * k; this.vz -= pdz * k; } }
    }
    const b = { x: this.x, y: this.y, z: this.z, vx: this.vx, vy: this.vy, vz: this.vz, r: this.r, h: this.h, step: this.onGround && this.vy <= 0.5 }; // (grounded: steps up a lip, World.STEP)
    const pvy = this.vy;
    const res = World.moveBody(b, dt);
    this.x = b.x; this.y = b.y; this.z = b.z; this.vx = b.vx; this.vy = b.vy; this.vz = b.vz;
    if (this.leash && !(this.inBody && this.inBody())) this.keepIn(); // (a thrown body isn't kept to its room: off a roof is off the roof, GDD 3.6)
    const was = this.onGround; this.onGround = res.ground; this.wallN = res.wall ? res.wallN : null;
    if (this.onGround && !was && pvy < -8) { FX.dust(this.x, this.y, this.z, 8 * this.scale, { speed: 3 }); FX.chips(this.x, this.y, this.z, { dir: [0, 1, 0], n: Math.min(10, 2 + Math.round(-pvy * 0.3)), speed: [2, 3 - pvy * 0.15], spread: 1.3 }); /* a body slammed into the roof chips it */ Sound.land(false, this.scale > 1.1 ? 24 : 10); if (this.scale > 1.1) Cam.addTrauma(0.2); FX.ring(this.x, this.y + 0.03, this.z, 0.2, 1.6 * this.scale, { color: this.cfg.rim, life: 0.3, thick: 0.05, ground: true }); }
  }

  // In a level each enemy belongs to its room: it never steps off the roof it was sent to.
  keepIn() {
    const L = this.leash, m = this.r + 0.2;
    if (this.x < L.x0 + m) { this.x = L.x0 + m; if (this.vx < 0) this.vx = 0; }
    if (this.x > L.x1 - m) { this.x = L.x1 - m; if (this.vx > 0) this.vx = 0; }
    if (this.z < L.z0 + m) { this.z = L.z0 + m; if (this.vz < 0) this.vz = 0; }
    if (this.z > L.z1 - m) { this.z = L.z1 - m; if (this.vz > 0) this.vz = 0; }
  }

  stateSpawn(dt) {
    if (this.spawnMode === 'fade') {
      this.fadeT += dt;
      if (chance(dt * 40)) { const a = rand(0, TAU); FX.spark(this.x + Math.cos(a) * 1.2, this.y + 1 + rand(-0.5, 0.5), this.z + Math.sin(a) * 1.2, -Math.cos(a) * 4, 0, -Math.sin(a) * 4, { color: COL.ember, life: 0.3, grav: 0 }); }
      if (this.fadeT > 0.8) { this.toIdle(); FX.ring(this.x, this.y + 1, this.z, 0.2, 1.6, { color: COL.ember, life: 0.3 }); Sound.fireball({ pan: this.pan }); }
      return;
    }
    if (this.spawnMode === 'walk') { this.toIdle(); return; }
    if (this.onGround) { this.toIdle(); this.cooldown = Math.max(this.cooldown, 0.5); FX.ink(this.x, this.y + 0.1, this.z, 12, { dir: [0, 1, 0], spread: 2.6, speed: [1, 4] }); }
  }

  // ── AI ─────────────────────────────────────────────────────────────────────
  think(dt) {
    const P = this.P;
    if (P.state === 'dead') { this.brake(dt, 10); Combat.releaseToken(this); return; }
    const d = this.distTo(P), dy = P.y - this.y;
    this.face(P.x, P.z, 8, dt);
    if (this.type === 'gunner') return this.thinkGunner(dt, d, dy);
    if (this.type === 'caster') return this.thinkCaster(dt, d, dy);
    const T = this.type;
    if (T === 'herald') { // the one that comes without warning: at a random moment, whenever you're in reach
      if (this.quickAt === undefined) this.quickAt = this.time + rand(3, 7);
      if (this.time >= this.quickAt && d < 4.6 && this.onGround && Math.abs(dy) < 1.2) { this.quickAt = this.time + rand(4, 10); return this.startMelee(HERALD.quick); }
    }
    const reach = this.bench ? 2.5 : this.worker ? this.worker.reach * this.scale : T === 'brute' ? 2.8 : T === 'herald' ? 3 : T === 'dancer' || T === 'duelist' ? 7 : 2.1;
    const ready = this.cooldown <= 0 && d < 14;
    let token = false;
    if (ready) token = Combat.requestToken(this, 'melee');
    else if (this.cooldown > 0.4) Combat.releaseToken(this);
    const sp = this.cfg.speed * Tune.get('enemySpeed');
    if (token) {
      if (dy > 1.4 && d < 6 && this.onGround && T !== 'brute') { // leap up to the player's roof
        this.vy = Math.sqrt(2 * 30 * (dy + 1.2)); const t = this.vy / 30 * 1.6; this.vx = (P.x - this.x) / t; this.vz = (P.z - this.z) / t; this.onGround = false;
        FX.dust(this.x, this.y, this.z, 4, { speed: 2 }); return;
      }
      // speed as hierarchy (Imai: who can outrun the camera tells you who matters): an elite swordsman or brute doesn't walk
      // the last few metres, it's simply there, already winding up (the glint keeps its timing)
      if (this.elite && (T === 'ronin' || T === 'brute') && d > reach + 1.2 && d < 9 && Math.abs(dy) < 1.2 && this.onGround && !this.remote) {
        const ux = (P.x - this.x) / d, uz = (P.z - this.z) / d, tx = P.x - ux * (reach - 0.2), tz = P.z - uz * (reach - 0.2);
        if (!World.solidAt(tx, this.y + 1, tz)) { const x0 = this.x, z0 = this.z; this.brake(dt, 20); this.pickAttack(reach); if (this.atk && this.atk.def) this.atk.blink = { t: 0, x0, z0, x1: tx, z1: tz }; return; }
      }
      if (this.boss && d > reach && Boss.far(this, d, dt)) return; // (a phase boss's charge, from far enough: boss.js)
      if (d > reach || Math.abs(dy) > 1.2) { this.steer(P.x - this.x, P.z - this.z, sp * 1.15, dt); this.walk(dt); return; }
      this.brake(dt, 20);
      if (this.bench && !this.onCamera()) return; // (the bench's duelist never starts a blow you can't see)
      this.pickAttack(d);
    } else {
      // hold a readable ring around the player and drift sideways on it
      const R0 = (T === 'brute' ? 5.5 : 4.2) + (this.seed % 1) * 2.2;
      const rx = (this.x - P.x) / (d || 1), rz = (this.z - P.z) / (d || 1);
      const radial = clamp((R0 - d) * 1.4, -sp, sp);
      let tx = rx * radial - rz * this.side * sp * 0.35, tz = rz * radial + rx * this.side * sp * 0.35;
      if (chance(dt * 0.25)) this.side *= -1;
      this.steer(tx, tz, Math.min(sp, Math.hypot(tx, tz)), dt);
      this.walk(dt);
    }
    this.separate(dt);
  }
  steer(dx, dz, speed, dt) {
    const L = Math.hypot(dx, dz) || 1;
    this.want = [dx / L, dz / L]; // intent, for the rooftop hop: a wall zeroes velocity every step
    this.vx = approach(this.vx, dx / L * speed, 30 * dt); this.vz = approach(this.vz, dz / L * speed, 30 * dt);
  }
  walk(dt) {
    if (this.onGround && this.wallN && !this.cfg.fly) { // hop onto rooftops in the way
      const nx = this.wallN[0], nz = this.wallN[1];
      if (this.want && this.want[0] * -nx + this.want[1] * -nz > 0.5) {
        const px = this.x - nx * 0.6, pz = this.z - nz * 0.6;
        const top = World.groundAt(px, pz);
        if (top > this.y + 0.3 && top - this.y < 6) { this.vy = Math.sqrt(2 * 30 * (top - this.y + 0.8)); this.onGround = false; FX.dust(this.x, this.y, this.z, 4, { speed: 2 }); }
      }
    }
    const s = Math.hypot(this.vx, this.vz);
    if (s > 0.4) {
      let rate = Math.PI * s / 1.36;
      if (this.worker) { const side = Math.abs(-Math.cos(this.yaw) * this.vx + Math.sin(this.yaw) * this.vz) / s;
        this.stepScale = this.worker.stride * (1 - 0.55 * side); rate = gaitRate(s / (this.scale * this.stepScale)); }
      this.runPhase += rate * dt; this.anim.setProc(procEnemyWalk, 0.15);
    }
    else this.anim.setProc(procEnemyIdle, 0.2);
  }
  separate(dt) {
    for (const o of Enemies.list) {
      if (o === this || !o.alive || o.cfg.fly) continue;
      const dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz), m = (this.r + o.r) * 1.6;
      if (d < m && Math.abs(this.y - o.y) < 1) { const k = (m - d) / (d || 1) * 3 * dt; this.x += dx * k; this.z += dz * k; }
    }
  }
  onCamera() { const c = R.camera; if (!c) return true; c.updateMatrixWorld(); _tellR.set(this.x, this.y + 1.1 * this.scale, this.z).project(c); return _tellR.z < 1 && Math.abs(_tellR.x) < 0.92 && Math.abs(_tellR.y) < 0.92; }
  pickAttack(d) {
    if (this.bench) return this.startMelee(chance(0.55) ? BENCH.cross : BENCH.overhead); // (the parry bench: its two attacks only)
    if (this.boss && Boss.pick(this, d)) return; // a phase boss's move, its tell first (boss.js)
    if (this.worker) return this.startMelee(d < this.worker.close * this.scale ? this.worker.near : this.worker.far);
    const T = this.type, wave = Game.wave;
    if (T === 'ronin') {
      const opts = [['slash', 3]];
      if (!this.simple) { opts.push(['combo', wave >= 2 ? 3 : 0]); if (d > 1.2) opts.push(['thrust', 1.2]); }
      return this.startMelee(MELEE[weighted(opts)]);
    }
    if (T === 'brute') return this.startMelee(MELEE[chance(0.55) ? 'slam' : 'sweep']);
    if (T === 'herald') return this.startMelee(chance(0.5) ? HERALD.cleave : HERALD.reap);
    if (T === 'dancer') { if (this.attackCount % 2 === 0 || chance(0.4)) return this.startHundred(); return this.startBlink(); }
    if (T === 'duelist') {
      const late = this.hp < this.maxHp * 0.5; // the second half: faster, longer, heavier
      if (d > 3) return chance(0.5) ? this.startBlink(late) : this.startHundred(late ? 20 : 14);
      const move = weighted([['combo', 3], ['thrust', 1.5], ['cross', late ? 3 : 1.5], ['hundred', late ? 2 : 1]]);
      if (move === 'hundred') return this.startHundred(late ? 20 : 14);
      return this.startMelee(move === 'cross' ? CROSS : MELEE[move]);
    }
  }

  // ── melee runner ───────────────────────────────────────────────────────────
  startMelee(def) {
    this.state = 'attack'; this.stateT = 0; this.attackCount++; this.glintHand = def.hits[0].hand;
    const barrage = def.hits.length >= 3 ? Combat.newBarrage(this, def.hits.length, 'melee') : null;
    // Parry-only blows (GDD 4.4): some single blows can't be guarded, only parried. You learn them from a very
    // subtle sound as the wind-up starts and a wind-up that sinks deeper and coils harder than usual.
    const pierce = !def.bench && (def.obvious || (!this.simple && !def.flurry && def.hits.length <= 2 && chance((PIERCE_CHANCE[this.type] || 0) + (this.elite ? 0.12 : 0))));
    this.atk = { def, t: 0, played: 0, next: 0, glinted: def.bench ? def.hits.length : 0, locked: false, barrage, pierce, sw: 0, lg: 0, ap: 0 }; // (a bench attack: no glint)
    if (typeof ParryTeach !== 'undefined') ParryTeach.mark(this, this.atk); // the parry taught on this blow, if it's one to teach (parryteach.js)
    this.anim.play(def.windClip || windClip(def.wind, def.hits[0].t - def.hits[0].st), 1);
    if (pierce) Sound.pierceTell({ pan: this.pan });
  }
  runAttack(dt) {
    const at = this.atk;
    if (!at) { this.toIdle(); return; }
    if (at.custom) return at.custom(dt);
    const def = at.def, P = this.P;
    at.t += dt * (at.teach && at.next === 0 ? at.teach.k : 1); // (co-op's teach: a slower wind-up up to the cut, parryteach.js)
    if (at.teach) ParryTeach.blow(this, at);
    const first = def.hits[0], lead = first.weight === 'heavy' ? GLINT_LEAD_HEAVY : GLINT_LEAD;
    // an elite too fast for the camera: it closes the distance in a blink at the start of its wind-up
    if (at.blink) { const b = at.blink; b.t += dt; const u = Math.min(1, b.t / 0.1); this.x = lerp(b.x0, b.x1, Ease.outCubic(u)); this.z = lerp(b.z0, b.z1, Ease.outCubic(u)); this.vx = this.vz = 0;
      if (!b.fx) { b.fx = true; Sound.say('enemyDash', { pan: this.pan }); FX.slashLine(b.x0, this.y + 1, b.z0, b.x1, this.y + 1, b.z1, { color: this.elite ? '#ffcf5a' : '#f4e2b0', width: 0.05, life: 0.22 }); }
      if (b.t - (b.g ?? -1) > 0.025) { b.g = b.t; FX.ghost(this, this.elite ? '#ffcf5a' : '#f4e2b0', 0.35, 0.2); }
      if (u >= 1) at.blink = null; }
    if (!at.locked) this.face(P.x, P.z, 12, dt);
    if (at.t >= first.t - lead) at.locked = true;
    for (let i = at.glinted; i < def.hits.length; i++) {
      const h = def.hits[i], ld = h.weight === 'heavy' ? GLINT_LEAD_HEAVY : GLINT_LEAD;
      if (at.t >= h.t - ld) {
        if (i === 0 || (!def.flurry && def.hits.length < 5)) { this.glintHand = h.hand; this.glint(h.weight === 'heavy', i === 0 ? 1 : 0.55); }
        at.glinted = i + 1;
        if (def.flurry && i === 0) Game.onBarrageTell(this);
      } else break;
    }
    while (at.played < def.hits.length && at.t >= def.hits[at.played].t - def.hits[at.played].st) {
      const h = def.hits[at.played];
      this.anim.play(E_CLIPS[h.clip] || E_CLIPS.D[+h.clip[1]], 1);
      if (!def.bench) { this.vx = Math.sin(this.yaw) * h.lunge; this.vz = Math.cos(this.yaw) * h.lunge;
        Sound.enemySwing({ pan: this.pan, heavy: h.weight === 'heavy' }); }
      at.played++;
    }
    if (def.bench) { // (the bench: a small cue at the apex, the lunge and the swing's steel with the release)
      const H = def.hits;
      while (at.ap < H.length && (H[at.ap].ap === undefined || at.t >= H[at.ap].ap)) { if (H[at.ap].ap !== undefined) Sound.enemyApex({ pan: this.pan, heavy: H[at.ap].weight === 'heavy' }); at.ap++; }
      while (at.lg < H.length && at.t >= H[at.lg].t - H[at.lg].rel) { const h = H[at.lg]; this.vx = Math.sin(this.yaw) * h.lunge; this.vz = Math.cos(this.yaw) * h.lunge; at.lg++; }
      while (at.sw < H.length && at.t >= H[at.sw].t - H[at.sw].rel) { Sound.enemyBite({ pan: this.pan, heavy: H[at.sw].weight === 'heavy' }); at.sw++; } // (steel, not air: audio.js enemyBite)
    }
    while (at.next < def.hits.length && at.t >= def.hits[at.next].t) {
      const h = def.hits[at.next];
      const idx = at.barrage ? Combat.emit(at.barrage) : 0;
      this.resolveHit(h, idx, at);
      at.next++;
      if (this.state !== 'attack') return;
    }
    this.brake(dt, 40);
    if (at.next >= def.hits.length && at.t >= def.end) this.endAttack();
  }
  inArc(P, range, half) {
    const dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz);
    if (d - P.r > range * this.scale) return false;
    if (P.y > this.y + 2.2 * this.scale || P.y + P.hurtH() < this.y - 0.3) return false;
    if (d < 0.6) return true;
    return (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d > Math.cos(d2r(half));
  }
  resolveHit(h, idx, at) {
    const P = this.P;
    if (h.wave) this.pendingWave = { x: this.x + Math.sin(this.yaw) * 2.2 * this.scale, z: this.z + Math.cos(this.yaw) * 2.2 * this.scale, y: this.y };
    const under = P.state === 'slide' && (h.yOff || 0) >= 0.3 && h.weight !== 'heavy' && !benchParry(); // a high cut passes over a slide (not on the parry bench)
    if (under && this.inArc(P, h.range, h.half)) FX.word('UNDER', P.x, P.y + 1.4, P.z, 'UNDER', { size: 16, color: '#cfefff', life: 0.6, pop: 1.3 });
    if (under || !this.inArc(P, h.range, h.half) || P.state === 'dead') {
      if (h.wave) this.spawnWave();
      if (h.weight === 'heavy') { const p = this.contactJoint(h.hand); Cam.addTrauma(0.2); FX.dust(p.x, this.y, p.z, 8, { speed: 3 }); }
      return;
    }
    const dx = this.x - P.x, dz = this.z - P.z, L = Math.hypot(dx, dz) || 1;
    this.strikeTo({
      src: this, kind: 'melee', weight: h.weight, dmg: h.dmg,
      x: P.x + dx / L * 0.5, y: P.y + 1.2 + (h.yOff || 0), z: P.z + dz / L * 0.5,
      fx: this.x, fy: this.y + 1.2 * this.scale, fz: this.z,
      barrage: at.barrage, index: idx, pierce: !!at.pierce, teach: !!at.teach,
      onParry: (info) => this.onParried(info, h),
      onHit: () => { if (h.wave) this.spawnWave(); }, onBlock: () => { if (h.wave) this.spawnWave(); }, onDodge: () => { if (h.wave) this.spawnWave(); },
    });
  }
  spawnWave() {
    if (!this.pendingWave) return;
    const w = this.pendingWave; this.pendingWave = null;
    Threats.groundWave(w.x, w.y, w.z, this);
    if(TownStructure.active&&!this.remote)TownStructure.hit(w.x,w.y,w.z,2.4,4); // a brute can open the floor and start a collapse

    Cam.addTrauma(0.3); Sound.say('waveDrop', { pan: this.pan });
    FX.dust(w.x, w.y, w.z, 16, { speed: 5 }); FX.burst(w.x, w.y + 0.1, w.z, 16, { dir: [0, 1, 0], spread: 1.4, speed: [3, 8], colors: [COL.gold, '#fff'], life: [0.1, 0.4] });
  }
  endAttack() {
    if (this.atk && this.atk.barrage) Combat.finish(this.atk.barrage);
    this.atk = null;
    this.cooldown = this.type === 'brute' ? rand(1.6, 2.6) : this.type === 'dancer' ? rand(1.8, 2.8) : this.type === 'duelist' ? (this.hp < this.maxHp * 0.5 ? rand(0.5, 1) : rand(0.9, 1.6)) : rand(1.1, 2.2);
    if (this.simple) this.cooldown += 0.8;
    if (this.frenzy) this.cooldown *= 0.45; // arcade FRENZY: no breath between blows
    if (this.boss) this.cooldown *= Boss.cool(this); // (a phase boss breathes less each phase: boss.js)
    this.cooldown /= Math.max(0.2, Tune.get('aggression'));
    Combat.releaseToken(this);
    this.toIdle();
  }
  cancelAttack() {
    if (!this.atk) return;
    if (this.atk.barrage) Combat.finish(this.atk.barrage);
    if (this.atk.onCancel) this.atk.onCancel();
    this.atk = null; this.pendingWave = null;
    Combat.releaseToken(this);
    this.cooldown = Math.max(this.cooldown, 1.2);
  }
  glint(heavy, strength = 1) {
    this.glintT = 0.32 * strength + 0.05; this.glintHeavy = heavy; this.glintStr = strength;
    Sound.say('glintEnemy', { pan: this.pan, heavy });
    if (strength >= 1) HUD.edgeWarn(this, heavy);
  }
  contactJoint(hand) { return hand === 'L' ? this.J.haL : hand === 'R' ? this.J.haR : this.J.tip; }
  glintPoint() {
    if (this.type === 'caster') return [(this.J.haR.x + this.J.haL.x) / 2, (this.J.haR.y + this.J.haL.y) / 2, (this.J.haR.z + this.J.haL.z) / 2];
    const p = this.contactJoint(this.glintHand); return [p.x, p.y, p.z];
  }

  // ── consequences ───────────────────────────────────────────────────────────
  onParried(info, h) {
    if (!this.alive) return;
    if (h && h.jackpot) this.jackpot();
    const p = this.contactJoint(h && h.hand); FX.burst(p.x, p.y, p.z, 6, { speed: [2, 6], colors: ['#fff', this.cfg.rim], life: [0.1, 0.2] });
    const at = this.atk, hi = benchParry() && at && at.def && h ? at.def.hits.indexOf(h) : -1; // (the bench: a blow deflected in the late grace is counted as itself, not as the one after it)
    const more = hi >= 0 ? hi < at.def.hits.length - 1 : !!(at && at.def && at.next < at.def.hits.length - 1); // custom attacks (blink, volleys) are single blows
    // A parry costs them posture, never health (the user, 2026-09-25): the Weight is the reward,
    // and damage comes from attacks and Counters. The prototype's recoil chip is gone.
    this.hitFlash = 0.2;
    if (benchParry() && !info.caught) { // (the bench: no posture, no break; a string's last blow or a heavy one, deflected, leaves them open 1 s)
      if (more) { this.vx -= Math.sin(this.yaw) * (info.heavy ? 2.4 : 1.2); this.vz -= Math.cos(this.yaw) * (info.heavy ? 2.4 : 1.2); return; }
      if (this.bench || info.heavy || (at && at.def && at.def.hits.length > 1)) { this.stagger(1.0, info.heavy ? 6 : 5); if (this.bench) this.anim.play(E_CLIPS.BOPEN, 1); if (info.heavy) this.shake(0.18, 0.12); return; } // (pass 2: knocked 1.1 m on the brake, in her reach; the open pose held the whole second)
      this.stagger(0.55, 5); return;
    }
    this.posture += info.heavy ? 2 : 1;
    if (info.caught && !(this.posture >= this.postureMax && !more)) { this.freezeFor(0.58); this.vx = this.vz = 0; return; } // the Catch (Clyde, "C, from the films", FB-1035): the weapon held dead still in his hands through the hold (R 4:44, 14 frames), no stagger; his shove rocks it after
    // mid-string the string doesn't stop — the blow just rebounds and the next one comes
    if (more && !info.heavy) { this.vx -= Math.sin(this.yaw) * 1.2; this.vz -= Math.cos(this.yaw) * 1.2; return; }
    if (this.posture >= this.postureMax && !more) { this.breakPosture(false); return; }
    this.stagger(info.heavy ? 0.85 : 0.55, info.heavy ? 7 : 5);
  }
  guardUp() { return this.alive && !!GUARDS[this.type] && !this.simple && this.state === 'idle' && this.onGround && this.frozenT <= 0; }
  guards(att) { // does this one's guard meet a cut from att? (its front, ±75°)
    if (!(this.remote ? this.netGuard : this.guardUp())) return false;
    const dx = att.x - this.x, dz = att.z - this.z, d = Math.hypot(dx, dz) || 1;
    return (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d > Math.cos(d2r(75));
  }
  blocked(from) { // the host: a blocked cut (from = Player, or Partner for the guest's)
    if (!this.alive) return;
    this.hitFlash = Math.max(this.hitFlash, 0.25); this.shownHpT = 2.5;
    this.posture = Math.min(this.postureMax - 0.05, this.posture + 0.45); // the guard wears, but a guard alone never opens them
    this.yaw += wrapAngle(Math.atan2(from.x - this.x, from.z - this.z) - this.yaw) * 0.6;
    this.vx -= Math.sin(this.yaw) * 1.4; this.vz -= Math.cos(this.yaw) * 1.4;
    if (this.time - (this.blockAt ?? -9) > 1.3) this.blockN = 0;
    this.blockAt = this.time; this.blockN = (this.blockN || 0) + 1;
    if (this.blockN < 3) return;
    this.blockN = 0; // mashed: thrown off, and the counter comes at once
    if (from === Partner) Net.send('ev', { t: 'defl', fx: r3(this.x), fz: r3(this.z) }); else Player.deflected(this.x, this.z);
    this.tgt = from; this.tgtT = 1.2; this.cancelAttack(); this.cooldown = 0;
    this.startMelee(this.bench ? BENCH.cross : this.worker ? this.worker.near : GUARD_COUNTER[this.type] || GUARD_COUNTER.ronin);
    Sound.guardCounter({ pan: this.pan });
  }
  jackpot() { // the one-hit boss's quick cut, parried: a hundred parries' worth (to whoever read it)
    const c = this.center, to = this.P;
    if (to === Partner) Net.send('ev', { t: 'gift', n: 100 }); else Combat.debt += 100;
    FX.impactFrame(c[0], c[1], c[2], { dur: 0.2, mode: 'parry', color: COL.gold }); FX.zoomBlur(c[0], c[1], c[2], 0.8);
    FX.text(to.x, to.y + 2.8, to.z, 'READ · +100 WEIGHT', { size: 28, color: COL.gold, life: 2, pop: 2.2, cheer: true });
    FX.ring(to.x, to.y + 0.05, to.z, 0.4, 7, { color: COL.gold, life: 0.8, thick: 0.1, ground: true });
    Sound.jackpot(); Cam.addTrauma(0.7);
    this.cooldown = Math.max(this.cooldown, 2); this.posture = Math.min(this.postureMax, this.posture + 4); // it reels
  }
  stagger(dur, knock) {
    this.cancelAttack();
    this.state = 'stagger'; this.stateT = 0; this.stunDur = dur;
    this.vx = -Math.sin(this.yaw) * knock; this.vz = -Math.cos(this.yaw) * knock;
    this.anim.play(E_CLIPS.STAGGER, 0.6 / dur);
    Sound.stagger({ pan: this.pan });
  }
  breakPosture() {
    if (!this.alive) return;
    if (benchParry()) { this.posture = 0; return; } // (the parry bench: no broken state, no finisher; the code kept for Shipped)
    this.cancelAttack();
    this.state = 'broken'; this.stateT = 0; this.posture = this.postureMax;
    this.vx = -Math.sin(this.yaw) * 5; this.vz = -Math.cos(this.yaw) * 5;
    this.anim.play(E_CLIPS.BROKEN, 1);
    Sound.stagger({ pan: this.pan }); Sound.postureBreak({ pan: this.pan });
    FX.ring(this.x, this.y + 1.1 * this.scale, this.z, 0.2, 1.8, { color: this.cfg.rim, life: 0.4, thick: 0.06 });
    FX.impactLines(this.x, this.y + 1.1 * this.scale, this.z, { n: 14, len: [0.6, 1.6], flat: true, life: 0.2, r0: 0.4, color: COL.gold });
    for (let i = 0; i < 10; i++) FX.shard(this.x, this.y + 1.2 * this.scale, this.z, rand(-3, 3), rand(1, 4), rand(-3, 3), { size: rand(0.03, 0.07), color: COL.gold, life: 0.6 }); // the guard shatters
    FX.word('OPEN', this.x, this.y + 2.4 * this.scale, this.z, 'OPEN', { size: 20, color: COL.gold, life: 1.1 });
  }
  takeHit(h) {
    if (!this.alive || (this.state === 'spawn' && this.spawnMode === 'fade')) return;
    // a guest's hit carries its own streak bonus (added before it travels; the host adds none to it)
    if (this.remote) { h = { ...h, dmg: h.dmg * Combat.dmgBonus() }; Net.forwardHit(this, h); this.hitFlash = 1; this.shownHpT = 2.5; Net.muted++; try { dmgNumber(this, h.dmg * (this.netBroken ? 2 : 1), h.kind, this.netBroken); } finally { Net.muted--; } return; } // the host decides what it does (the number is shown here at once)
    this.lastHitBy = h.partner ? 'partner' : 'self'; // whose blow it was (co-op: a serious kill's beat is the killer's, beats.js)
    if (typeof Synergy !== 'undefined' && Synergy.on) h = Synergy.hit(this, h); // (co-op synergy: a handoff, or its catch: synergy.js)
    if (h.breakGuard && GUARDS[this.type] && !this.simple && this.state === 'idle' && this.onGround) this.breakPosture(); // level 3 (FB-020): a raised guard shatters under it (held still by the combo or not)
    const broken = this.state === 'broken';
    if (h.kind === 'yank') return this.yanked(h);
    if (h.kind === 'grounded') { // out of the sky: down it comes, and the damage is taken there
      this.knockDown();
      if (h.dmg > 0) { this.hp -= h.dmg; this.hitFlash = 1; this.shownHpT = 2.5; dmgNumber(this, h.dmg, 'grounded', false); if (this.hp <= 0) this.die(h); }
      return;
    }
    const dm = h.dmg * (broken ? 2 : 1) * (h.kind === 'release' && Net.merged() ? 1.5 : 1) * Tune.get('playerDmg') * (Net.muted ? 1 : Combat.dmgBonus());
    this.hp -= dm; this.hitFlash = 1; this.shownHpT = 2.5;
    dmgNumber(this, dm, h.kind, broken, h);
    const [dx, dz] = h.dir || [0, 1]; const L = Math.hypot(dx, dz) || 1;
    FX.ink(this.x, this.y + 1.1 * this.scale, this.z, broken ? 16 : 8, { dir: [dx / L, 0.3, dz / L], spread: 1.2, speed: [2, 7] });
    if (broken && !h.light) { Time.freeze(0.06); FX.star(this.x, this.y + 1.1, this.z, 1.4, { color: COL.gold, life: 0.25 }); Cam.addTrauma(0.2); } // (light: one round of a stream; 22 a second each holding the world 60 ms froze Clyde's Dome 60% of the time, 2026-10-03)
    if (this.hp <= 0) { this.die(h); return; }
    this.hitY = h.y ?? null; const thr = h.throw || Reactive.throwFor(this, h, dx / L, dz / L); // (Reactive everything: a hit with no throw of its own may have one, bodies.js)
    const benchOpen = this.bench && this.state === 'stagger' && benchParry(); // (the bench's opening: her cuts land in it and it stays open its whole second, in her reach)
    if (thr && !benchOpen) this.addThrow(thr); // (resolved with the step's others: a flight or a shove, bodies.js)
    if (this.inBody && this.inBody()) return this.bodyHit(h, dx / L, dz / L);
    this.hitSpring(h, dx / L, dz / L); // where it landed: the head snaps back, the chest rocks, a knee gives
    const committed = this.state === 'attack' && this.atk && (this.atk.locked || (this.atk.def && this.atk.def.armor));
    if (h.kind === 'burst' && committed) return;
    if (committed && h.power < 1.4) { this.vx += dx / L; this.vz += dz / L; return; } // the blade is coming regardless — answer it
    if (h.kind === 'recoil') return;
    if (benchOpen) { this.vx += dx / L * 0.8; this.vz += dz / L * 0.8; if (h.kind !== 'finisher') Sound.enemyHit({ pan: this.pan }); return; }
    if (broken) { this.vx = dx / L * 2; this.vz = dz / L * 2; this.anim.playOverlay(E_CLIPS.FLINCH); this.hitFlash = 1; this.x += dx / L * 0.06; this.z += dz / L * 0.06; return; } // opened: the body still answers every cut
    this.cancelAttack();
    this.state = 'hitstun'; this.stateT = 0; this.stunDur = 0.22 + h.power * 0.12;
    this.vx = dx / L * 4.5 * h.power / this.scale; this.vz = dz / L * 4.5 * h.power / this.scale;
    if (h.launch && !this.cfg.fly) { this.vy = h.launch / this.scale; this.onGround = false; }
    this.anim.play(E_CLIPS.FLINCH, 1);
    { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), side = (dx / L) * c - (dz / L) * s; this.twist = (side >= 0 ? 1 : -1) * (0.2 + 0.1 * Math.min(2, h.power || 1)); } // twisted away from the cut
    if (h.kind !== 'finisher') Sound.enemyHit({ pan: this.pan });
  }
  knockDown() { // a flyer, cut or pulled out of the air: it hits the ground and stays there a while
    if (!this.cfg.fly) return;
    this.cancelAttack(); this.groundedT = 3.2; this.vy = -16;
    this.state = 'stagger'; this.stateT = 0; this.stunDur = 1.3;
    this.anim.play(E_CLIPS.STAGGER, 0.5);
    const gy = World.groundAt(this.x, this.z);
    FX.word('DOWNED', this.x, gy + 2.6, this.z, 'DOWNED', { size: 16, color: '#ffd9a0', life: 0.9, pop: 1.4 });
    Sound.flyerDown({ pan: this.pan });
  }
  yanked(h) { // grappled by a hero (GDD 1.9): flies to the point in front of them and lands helpless
    this.yankedAt = Time.real; this.caught = false; // (the catch window runs to its arrival, set below)
    if (this.cfg.fly) this.knockDown(); // a flyer comes down with it
    this.cancelAttack();
    const dx = h.to[0] - this.x, dz = h.to[1] - this.z, d = Math.hypot(dx, dz) || 1;
    const v = Math.sqrt(32 * d), T = v / 16; // the hit-stun brakes at 16 m/s²: it comes to rest right there
    this.vx = dx / d * v; this.vz = dz / d * v; this.vy = Math.min(9, 15 * T); this.onGround = false;
    this.state = 'hitstun'; this.stateT = 0; this.stunDur = T + 0.55; this.hitFlash = 0.6; this.yankUntil = Time.real + T + 0.45;
    this.anim.play(E_CLIPS.FLINCH, 1);
  }
  die(h) {
    if (!this.alive) return;
    this.diedIn = this.state; this.alive = false; this.cancelAttack(); this.state = 'dead';
    Combat.releaseToken(this); Combat.stats.kills++;
    const [cx, cy, cz] = this.center;
    const [dx, dz] = h.dir || [0, 1]; const L = Math.hypot(dx, dz) || 1;
    const brutal = h.brutal ?? (h.kind === 'finisher' && this.faction === 'alien'); // an alien, finished: torn apart (corpse)
    if (Net.host_ && this.netId) Net.send('ev', { t: 'die', id: this.netId, dir: [dx / L, dz / L], b: brutal ? 1 : 0, k: this.lastHitBy === 'partner' ? 1 : 0 }); // (k: the guest's own kill)
    FX.ink(cx, cy, cz, 30, { dir: [dx / L, 0.4, dz / L], spread: 1.6, speed: [3, 10], size: [0.03, 0.1] });
    if (brutal) { // the ichor: a burst out of both cuts, a spray along the swing, and the roof painted where it lands
      FX.ink(cx, cy, cz, 90, { dir: [dx / L, 0.7, dz / L], spread: 1.2, speed: [5, 18], size: [0.04, 0.16], color: BLOOD, accent: BLOOD_HI });
      FX.ink(cx, cy, cz, 50, { dir: [-dx / L, 0.9, -dz / L], spread: 1.6, speed: [3, 10], size: [0.03, 0.12], color: BLOOD, accent: BLOOD_HI });
      FX.glow(cx, cy, cz, 2.6, BLOOD_HI, 0.35);
      const gy = World.groundAt(this.x, this.z, this.y + 0.5);
      // the blood (the impact system's stain kind, 2026-10-26: FB-006, FB-852): a pool under it, and splashes along the cut that run up any wall
      // they meet (the same draws from the game's random stream as before, so nothing else moves)
      { const sz = rand(1.3, 1.8); Impact.blood([this.x, gy + 0.5, this.z], [0, -1, 0], Math.pow((sz / 2 - 0.12) / 0.3, 3)); }
      for (let i = 0; i < 4; i++) { const d = rand(1.5, 4.5), a = Math.atan2(dx, dz) + rand(-0.5, 0.5), sz = rand(0.25, 0.6); Impact.blood([this.x + Math.sin(a) * d, gy + 0.5, this.z + Math.cos(a) * d], [Math.sin(a), 0, Math.cos(a)], 1 + sz * 4); } // the spray, along the cut
    }
    FX.glow(cx, cy, cz, 1.6, this.cfg.rim, 0.25);
    const blade = h.kind === 'slash' || h.kind === 'finisher' || h.kind === 'dive', boss = isBoss(this);
    if (h.kind !== 'finisher') Sound.enemyDeath({ pan: this.pan });
    if (blade) Sound.killConfirm({ pan: this.pan });
    const serious = Beat.big(this);
    if (serious && this.lastHitBy !== 'partner') Beat.fire('kill', Player, { e: this, boss }); // a serious beat (beats.js): never an ordinary kill, and never the partner's (theirs fires on their machine: net.js)
    Time.freeze(HITS.kill.freeze(blade)); if (serious) FX.killBlink(); // (its answers: the per-hit table, hits.js) // (Combat Gods' one dark frame, a serious kill's only: FB-1001, HQ 2026-10-19)
    const cut = Reactive.blade(h); // (Reactive everything: every kill but a blade's leaves the whole body; a blade's comes apart, flung by what threw it)
    if (!boss && !cut) Enemies.bodyCorpse(this, h, [dx / L, dz / L]); // killed by force: the whole body flies (bodies.js); a blade's kill comes apart
    else Enemies.corpse(this, [dx / L, dz / L], boss ? 0.55 : 0.16, brutal, cut ? Reactive.throwFor(this, h, dx / L, dz / L) : null);
    if (boss) Game.bossKill(this, h, [dx / L, dz / L]);
    if (this.ribbon) this.ribbon.dispose();
    Game.onEnemyKilled(this);
    if (Player.def.onKill) Player.def.onKill(Player, this); // (the heavy: shells back, heavy.js)
  }

  // A mercy kill (a finisher on one of the hacked townsfolk): no split, no blood. The hack leaves them (a thread of
  // light drawn up out of them, the glow going out), and the body gives way and is laid down.
  putDown(dir) {
    if (!this.alive) return;
    this.alive = false; this.cancelAttack(); this.state = 'dead';
    Combat.releaseToken(this); Combat.stats.kills++;
    if (Net.host_ && this.netId) Net.send('ev', { t: 'die', id: this.netId, dir, soft: 1 });
    Enemies.putDown(this, dir);
    if (this.ribbon) this.ribbon.dispose();
    Game.onEnemyKilled(this);
  }

  // ── gunner ─────────────────────────────────────────────────────────────────
  thinkGunner(dt, d, dy) {
    const P = this.P, sp = this.cfg.speed * Tune.get('enemySpeed');
    const los = World.losClear(this.x, this.y + 1.5, this.z, P.x, P.y + 1.2, P.z);
    const desired = 11 + (this.seed % 1) * 4;
    let tx = 0, tz = 0;
    const ux = (P.x - this.x) / (d || 1), uz = (P.z - this.z) / (d || 1);
    if (!los) { tx = ux - uz * this.side; tz = uz + ux * this.side; } // find a firing line
    else if (d < 6) { tx = -ux; tz = -uz; }
    else if (d > desired + 4) { tx = ux; tz = uz; }
    else { tx = -uz * this.side * 0.4; tz = ux * this.side * 0.4; }
    if (Math.hypot(tx, tz) > 0.01) this.steer(tx, tz, sp * (d < 6 ? 1.1 : 0.8), dt); else this.brake(dt, 10);
    this.walk(dt); this.separate(dt);
    if (this.cooldown <= 0 && d < 24 && los && Combat.requestToken(this, 'ranged')) {
      const wantBarrage = (this.opts.barrageFirst && this.attackCount === 0) || this.attackCount % 3 === 2 || (Game.wave >= 6 && chance(0.35));
      if (wantBarrage) this.startVolley(); else this.startShot();
    }
  }
  aimDir(from) { const P = this.P; const dx = P.x - from[0], dy = P.y + 1.2 - from[1], dz = P.z - from[2], L = Math.hypot(dx, dy, dz) || 1; return [dx / L, dy / L, dz / L]; }
  muzzle() { return [this.J.tip.x, this.J.tip.y, this.J.tip.z]; }
  startShot() {
    this.state = 'attack'; this.stateT = 0; this.attackCount++;
    this.anim.play(windClip(A.G_AIM, 0.3), 1);
    const at = { t: 0, fired: false, aim: null };
    at.custom = (dt) => {
      at.t += dt; this.brake(dt, 20);
      if (at.t < 0.55) { this.face(this.P.x, this.P.z, 14, dt); at.aim = this.aimDir(this.muzzle()); this.aiming = at; }
      if (at.t >= 0.55 && !at.glinted) { at.glinted = true; this.glint(false, 0.8); }
      if (at.t >= 0.82 && !at.fired) {
        at.fired = true; this.aiming = null;
        const m = this.muzzle();
        Threats.bullet(m[0], m[1], m[2], at.aim, this, null, 0);
        this.anim.play(E_CLIPS.G_FIRE, 1); Sound.gunshot({ pan: this.pan });
        FX.glow(m[0], m[1], m[2], 0.7, COL.ember, 0.08); FX.burst(m[0], m[1], m[2], 8, { dir: at.aim, spread: 0.5, speed: [4, 10], colors: [COL.gold], life: [0.05, 0.15] });
      }
      if (at.t >= 1.3) this.endAttack();
    };
    this.atk = { custom: at.custom, onCancel: () => { this.aiming = null; } };
  }
  startVolley() {
    this.state = 'attack'; this.stateT = 0; this.attackCount++;
    const n = Game.wave >= 8 ? 16 : Game.wave >= 5 ? 14 : 12;
    const barrage = Combat.newBarrage(this, n, 'ranged');
    this.anim.play(windClip(A.G_BRACE, 0.4), 1);
    const CH = 1.25, IV = 0.085;
    Sound.barrageCharge({ pan: this.pan, dur: CH });
    Game.onBarrageTell(this);
    const at = { t: 0, shots: 0, glinted: false };
    at.custom = (dt) => {
      at.t += dt; this.brake(dt, 30);
      if (at.t < CH - 0.1) this.face(this.P.x, this.P.z, 14, dt);
      this.volleyCharge = clamp01(at.t / CH);
      if (at.t >= CH - GLINT_LEAD * 0.9 && !at.glinted) { at.glinted = true; this.glint(false, 1); }
      while (at.shots < n && at.t >= CH + at.shots * IV) {
        const m = this.muzzle(), a = this.aimDir(m);
        const s = 0.035; a[0] += rand(-s, s); a[1] += rand(-s, s) * 0.5; a[2] += rand(-s, s);
        Threats.bullet(m[0], m[1], m[2], a, this, barrage, Combat.emit(barrage));
        this.anim.play(E_CLIPS.G_BFIRE, 1); Sound.gunshot({ pan: this.pan });
        FX.glow(m[0], m[1], m[2], 0.5, COL.ember, 0.05);
        at.shots++;
      }
      if (at.shots >= n) { this.volleyCharge = 0; Combat.finish(barrage); }
      if (at.t >= CH + n * IV + 0.6) this.endAttack();
    };
    this.atk = { custom: at.custom, barrage, onCancel: () => { this.volleyCharge = 0; } };
  }

  // ── dancer ─────────────────────────────────────────────────────────────────
  startHundred(count) {
    const P = this.P;
    const n = count || (Game.wave >= 9 ? 16 : Game.wave >= 7 ? 14 : 12);
    if (benchParry()) return this.startMelee(hundredCuts(n)); // (the parry bench: no blink to her side or behind her)
    // blink to the player's side — sometimes behind them
    const a = P.yaw + (chance(0.45) ? Math.PI : (chance(0.5) ? 1 : -1) * Math.PI / 2) + rand(-0.3, 0.3);
    let tx = P.x + Math.sin(a) * 1.7, tz = P.z + Math.cos(a) * 1.7;
    [tx, tz] = World.clampInside(tx, tz, 0.6);
    FX.ghost(this, this.cfg.rim, 0.6, 0.3);
    FX.slashLine(this.x, this.y + 1.1, this.z, tx, P.y + 1.1, tz, { color: this.cfg.rim, width: 0.04, life: 0.2 });
    this.x = tx; this.z = tz; this.y = P.onGround ? P.y : World.groundAt(tx, tz, P.y + 0.5); this.vy = 0;
    this.yaw = Math.atan2(P.x - this.x, P.z - this.z);
    FX.ring(this.x, this.y + 1, this.z, 1.4, 0.1, { color: this.cfg.rim, life: 0.25 });
    Sound.dash();
    this.startMelee(hundredCuts(n));
  }
  startBlink(heavy = false) {
    this.state = 'attack'; this.stateT = 0; this.attackCount++;
    this.anim.play(windClip(A.D_WIND, 0.5), 1);
    const at = { t: 0 }, HIT = 0.72;
    at.custom = (dt) => {
      at.t += dt; this.brake(dt, 20);
      const P = this.P;
      if (at.t < HIT - GLINT_LEAD) this.face(P.x, P.z, 12, dt);
      if (at.t >= HIT - GLINT_LEAD && !at.glinted) { at.glinted = true; this.glint(heavy, 1); const d = this.distTo(P) + 2; at.tx = this.x + Math.sin(this.yaw) * d; at.tz = this.z + Math.cos(this.yaw) * d; }
      if (at.t >= HIT - 0.06 && !at.dashed) {
        at.dashed = true; at.x0 = this.x; at.z0 = this.z;
        [at.tx, at.tz] = World.clampInside(at.tx, at.tz, 0.6);
        for (let i = 0; i < 5; i++) { this.x = lerp(at.x0, at.tx, i / 5); this.z = lerp(at.z0, at.tz, i / 5); solveRig(this, this.J); this.fig.update(this.J, this); FX.ghost(this, this.cfg.rim, 0.4, 0.3); }
        this.x = at.tx; this.z = at.tz;
        FX.slashLine(at.x0, this.y + 1.1, at.z0, this.x, this.y + 1.1, this.z, { color: this.cfg.rim, width: 0.06, life: 0.3 });
        this.anim.play(E_CLIPS.D[0], 1);
        if (segDist2D(at.x0, at.z0, this.x, this.z, P.x, P.z) < 1 && Math.abs(P.y - this.y) < 1.6) {
          this.yaw = Math.atan2(P.x - this.x, P.z - this.z);
          this.strikeTo({ src: this, kind: 'melee', weight: heavy ? 'heavy' : 'medium', dmg: heavy ? 22 : 14, x: P.x, y: P.y + 1.2, z: P.z, fx: at.x0, fy: this.y + 1.2, fz: at.z0, onParry: (info) => this.onParried(info, {}) });
        }
      }
      if (at.t >= 1.3 && this.state === 'attack') this.endAttack();
    };
    this.atk = { custom: at.custom };
  }

  // ── caster ─────────────────────────────────────────────────────────────────
  thinkCaster(dt, d) {
    const P = this.P, sp = this.cfg.speed * Tune.get('enemySpeed'), desired = 10 + (this.seed % 1) * 3;
    const ux = (P.x - this.x) / (d || 1), uz = (P.z - this.z) / (d || 1);
    let tx = -uz * this.side * 0.5, tz = ux * this.side * 0.5;
    if (d < desired - 2) { tx -= ux; tz -= uz; } else if (d > desired + 3) { tx += ux; tz += uz; }
    this.steer(tx, tz, sp, dt);
    if (P.onGround) this.hoverT = P.y + 4.2; // it floats above where you stand, not where you jump to: cutting at it can't carry you both up forever
    this.hoverY = damp(this.hoverY, Math.max(World.groundAt(this.x, this.z, this.y) + 3, this.hoverT ?? this.hoverY), 1, dt);
    this.anim.setProc(procEnemyIdle, 0.3);
    if (this.cooldown <= 0 && d < 24 && Combat.requestToken(this, 'ranged')) { if (this.attackCount % 2 === 1 || chance(0.25)) this.startBeam(); else this.startFireballs(); }
  }
  hands() { return [(this.J.haR.x + this.J.haL.x) / 2, (this.J.haR.y + this.J.haL.y) / 2, (this.J.haR.z + this.J.haL.z) / 2]; }
  startFireballs() {
    this.state = 'attack'; this.stateT = 0; this.attackCount++;
    this.anim.play(windClip(A.C_CAST, 0.5), 1);
    const n = 3, barrage = Combat.newBarrage(this, n, 'ranged');
    const at = { t: 0, thrown: 0 };
    at.custom = (dt) => {
      at.t += dt; this.brake(dt, 10); this.face(this.P.x, this.P.z, 10, dt);
      this.castGlow = clamp01(at.t / 0.8);
      if (at.t >= 0.8 - GLINT_LEAD && !at.glinted) { at.glinted = true; this.glint(false, 1); }
      while (at.thrown < n && at.t >= 0.8 + at.thrown * 0.32) {
        const h = this.hands(), a = this.aimDir(h), side = (at.thrown - 1) * 0.35;
        a[0] += -a[2] * side; a[2] += a[0] * side;
        Threats.fireball(h[0], h[1], h[2], a, this, barrage, Combat.emit(barrage));
        this.anim.play(E_CLIPS.C_THROW, 1); Sound.fireball({ pan: this.pan });
        at.thrown++;
      }
      if (at.thrown >= n) { Combat.finish(barrage); this.castGlow = 0; }
      if (at.t >= 0.8 + n * 0.32 + 0.6) this.endAttack();
    };
    this.atk = { custom: at.custom, barrage, onCancel: () => { this.castGlow = 0; } };
  }
  startBeam() {
    this.state = 'attack'; this.stateT = 0; this.attackCount++;
    this.anim.play(windClip(A.C_BEAM, 0.6), 1);
    const CH = 1.3, DUR = 1.35, TICK = 0.075, ticks = Math.floor(DUR / TICK);
    const barrage = Combat.newBarrage(this, ticks, 'ranged');
    Sound.beamCharge({ pan: this.pan, dur: CH });
    Game.onBarrageTell(this);
    const at = { t: 0, dir: null, beam: null };
    at.custom = (dt) => {
      at.t += dt; this.brake(dt, 10);
      const h = this.hands();
      if (at.t < CH - 0.35) { this.face(this.P.x, this.P.z, 10, dt); at.dir = this.aimDir(h); }
      this.beamAim = at.t < CH ? { p: h, dir: at.dir, charge: at.t / CH } : null;
      if (at.t >= CH - GLINT_LEAD && !at.glinted) { at.glinted = true; this.glint(false, 1); }
      if (at.t >= CH && !at.beam) { at.beam = Threats.beam(this, h, at.dir, DUR, TICK, barrage); Sound.beamFire({ pan: this.pan, dur: DUR }); }
      if (at.beam) at.beam.p = h;
      if (at.t >= CH + DUR) Combat.finish(barrage);
      if (at.t >= CH + DUR + 0.6) this.endAttack();
    };
    this.atk = { custom: at.custom, barrage, onCancel: () => { this.beamAim = null; if (at.beam) at.beam.dead = true; } };
  }

  // ── animation & rendering ─────────────────────────────────────────────────
  animate(dt) {
    const at = this.atk;
    if (!this.remote) this.anim.update(dt, this); // a puppet's pose comes from the host
    if (!this.remote && at && at.pierce && at.def && at.t < at.def.hits[0].t) { // the parry-only wind-up: lower, further back, more
      const k = Math.sin(clamp01(at.t / at.def.hits[0].t) * Math.PI * 0.5), p = this.anim.pose;
      p.hy = (p.hy || 0) - 0.12 * k; p.lean = (p.lean || 0) - 0.14 * k; p.bP = (p.bP || 0) + 0.12 * k; p.yR = (p.yR || 0) + 0.1 * k;
      if (dt > 0 && this.J.tip && (at.wispT = (at.wispT || 0) - dt) <= 0) { // dark wisps drawn in to the blade: a blow the guard won't stop
        at.wispT = 0.06; const tp = this.contactJoint(this.glintHand), a = rand(0, TAU), r = 0.8;
        FX.spark(tp.x + Math.cos(a) * r, tp.y + rand(-0.4, 0.4), tp.z + Math.sin(a) * r, -Math.cos(a) * r / 0.12, 0, -Math.sin(a) * r / 0.12, { color: '#5a0018', life: 0.12, grav: 0, drag: 0, width: 0.03, len: 0.03, add: false });
      }
    }
    if (this.boss) Boss.pose(this, this.anim.pose, dt); // (a phase boss's grip on the one it holds: boss.js)
    if (!this.bodyJoints(dt)) solveRig(this, this.J); // (with a hit's rock on top: bodies.js)
    if (this.rope) {
      const J = this.J, at = this.cfg.rope.at === 'head' ? J.head : J.hip;
      let ax = at.x - J.cF.x * 0.12, ay = at.y + (this.cfg.rope.at === 'head' ? 0.04 : -0.05), az = at.z - J.cF.z * 0.12; if (this.turned()) [ax, ay, az] = this.bodyPoint(ax, ay, az); // (on the turned body, bodies.js)
      this.rope.update(ax, ay, az, dt || 0.0001, { gravity: this.cfg.rope.at === 'head' ? 6 : 14, wind: [World.wind * 3 - this.vx * 2, 0, -this.vz * 2], drag: 0.07, flutter: 8 + Math.hypot(this.vx, this.vz), time: this.time + this.seed, floor: this.y + 0.03 });
    }
  }
  render() {
    const f = this.fig;
    this.sqFx = Time.real - (this.sqAt ?? -9) < 0.075 ? 0.72 : 1;
    if (this.cfg.fly && this.state === 'spawn') { f.setVisible(this.fadeT > 0.1 && Math.random() < this.fadeT); }
    else f.setVisible(true);
    f.update(this.J, this);
    { const now = Time.real, dtr = now - (this.shakeLast ?? now); this.shakeLast = now; // the hit's tremble: side to side (up and down in the air), on real time, decaying over the hold
      if (this.shakeT > 0 && this.alive) {
        this.shakeT -= dtr; const k = Math.max(0, this.shakeT / this.shakeMax), off = ((Math.floor(now * 60) & 1) ? 1 : -1) * this.shakeA * k * Settings.get('shake');
        if (this.shakeAir) f.group.position.y += off; else { const r = Cam.right(_v1); f.group.position.x += r.x * off; f.group.position.z += r.z * off; }
      } }
    { // twisted away from the cut: rotate the figure about its own feet (the group sits at the world origin), absolute, decaying
      const now = Time.real, dtt = Math.min(0.05, now - (this.twistT ?? now)); this.twistT = now;
      const t = this.twist || 0; f.group.rotation.y = t;
      if (t) { const c = Math.cos(t), sn = Math.sin(t), px = this.x, pz = this.z; f.group.position.x += px - (c * px + sn * pz); f.group.position.z += pz - (-sn * px + c * pz); this.twist *= Math.exp(-dtt * 12); if (Math.abs(this.twist) < 0.005) this.twist = 0; } }
    this.bodyRender(); // thrown, lying, getting up: turned about its hips (bodies.js)
    // the enemy's blade leaves a smear while it swings (gold for heavy, crimson for a parry-only blow); a kind can say none (cfg.smear false: Noor's hands drew a sword's fan, 2026-10-29; Hal keeps his, FB-1076)
    const benchWind = this.atk && this.atk.def && this.atk.def.bench && this.atk.t < this.atk.def.hits[0].t - this.atk.def.hits[0].rel; // (the bench's setup and hold: read from the body, no trail until the release)
    if (this.state === 'attack' && this.alive && this.J.tip && this.cfg.smear !== false && !(this.worker && this.type === 'brute') && !benchWind) {
      if (!this.smear) this.smear = EnemySmears.take();
      if (this.smear) { this.smear.push(this.J.haR, this.J.tip, this, this.time); const at = this.atk; this.smear.update(at && at.pierce ? tellPierceCol() : at && at.def && at.def.hits && at.def.hits[0].weight === 'heavy' ? COL.gold : mixHex(this.cfg.rim, '#000000', 0.4)); }
    } else if (this.smear) { EnemySmears.give(this.smear); this.smear = null; }
    if (this.ribbon) this.ribbon.update(this.rope.pts);
    f.setRim(this.hitFlash > 0 ? '#ffffff' : this.state === 'broken' ? COL.gold : this.faction === 'alien' ? ALIEN_RIM : this.elite ? '#ffcf5a' : this.cfg.rim, 1 + this.hitFlash + (this.elite ? 0.6 : 0) + (this.faction === 'alien' ? 0.5 : 0));
    f.setHit(this.hitFlash * 0.6);
    // glint: the promise that something is about to land
    if (this.glintT > 0) {
      const p = this.glintPoint(), u = this.glintT / (0.32 * (this.glintStr || 1) + 0.05);
      // Settings → Comfort → Tell size and Clearer tells (the accessibility audit, 2026-11-04: the light and the heavy looked alike in the
      // frame, the parry-only slit a third of the star, and red is Vee's own colour). Clearer: the light white, the heavy gold with a ring
      // round it, the parry-only a magenta diamond; a shape for each, so no colour has to be told apart
      // (the heavy's ring only at Every shape: at 176 to 200 px across it haloed the head and shoulders the slam's wind-up is read on, and the
      // gold star is ΔE 64 from the white one without it, 31 for tritanopes; the thinking room, 2026-11-05)
      const tz = Settings.get('tellSize') || 1, ts = +Settings.get('tellShape'), clear = ts > 0;
      const col = this.glintHeavy ? COL.gold : clear ? '#ffffff' : COL.red, size = (this.glintHeavy ? 1.3 : 0.9) * (this.glintStr || 1) * (0.3 + 0.7 * Math.sin(u * Math.PI)) * tz;
      if (this.atk && this.atk.pierce) { // parry-only: a vertical crimson slit, not the white star
        if (clear) { _tellR.setFromMatrixColumn(R.camera.matrixWorld, 0); _tellU.setFromMatrixColumn(R.camera.matrixWorld, 1); const r = 0.42 * size, pts = [_tellU, _tellR, _tellU, _tellR].map((v, i) => [p[0] + v.x * r * (i < 2 ? 1 : -1), p[1] + v.y * r * (i < 2 ? 1 : -1), p[2] + v.z * r * (i < 2 ? 1 : -1)]);
          for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: '#ff4dff', width: 0.05 * tz, life: 0.02 }); }
          FX.glow(p[0], p[1], p[2], size * 0.3, '#ff4dff', 0.02); // (small: frozen by the parry's teach at full, a bigger glow bloomed over the diamond's lines)
        } else { FX.slashLine(p[0], p[1] - 0.28 * size, p[2], p[0], p[1] + 0.28 * size, p[2], { color: '#ff1030', width: 0.03 * tz, life: 0.02 }); FX.glow(p[0], p[1], p[2], size * 0.6, '#ff1030', 0.02); }
      } else if (clear) { // (a small white glow, so the light's star stays a star; the heavy's star gold, in a gold ring)
        FX.star(p[0], p[1], p[2], size, { color: this.glintHeavy ? COL.gold : '#ffffff', life: 0.02, rot: this.time * 2 }); FX.glow(p[0], p[1], p[2], size * (this.glintHeavy ? 0.6 : 0.35), col, 0.02);
        if (this.glintHeavy && ts > 1) FX.ring(p[0], p[1], p[2], 0.75 * size, 0.75 * size, { color: COL.gold, life: 0.02, thick: 0.2 });
      } else { FX.star(p[0], p[1], p[2], size, { color: '#ffffff', life: 0.02, rot: this.time * 2 }); FX.glow(p[0], p[1], p[2], size * 0.8, col, 0.02); }
    }
    if (this.aiming) { const m = this.muzzle(), a = this.aiming.aim; FX.slashLine(m[0], m[1], m[2], m[0] + a[0] * 30, m[1] + a[1] * 30, m[2] + a[2] * 30, { color: '#ff3048', width: 0.012, life: 0.02 }); }
    if (this.volleyCharge > 0) {
      const m = this.muzzle(), c = this.volleyCharge;
      FX.ring(m[0], m[1], m[2], 0.7 - c * 0.45, 0.7 - c * 0.45, { color: COL.red, life: 0.02, thick: 0.15 });
      FX.glow(m[0], m[1], m[2], 0.4 + c * 0.5, COL.red, 0.02);
    }
    if (this.castGlow > 0 || this.beamAim) {
      const g = this.beamAim ? this.beamAim.charge : this.castGlow, J = this.J;
      FX.glow(J.haR.x, J.haR.y, J.haR.z, 0.2 + g * 0.4, COL.ember, 0.02); FX.glow(J.haL.x, J.haL.y, J.haL.z, 0.2 + g * 0.3, COL.ember, 0.02);
    }
    if (this.beamAim && this.beamAim.dir) { const b = this.beamAim, p = b.p, d = b.dir; FX.slashLine(p[0], p[1], p[2], p[0] + d[0] * 30, p[1] + d[1] * 30, p[2] + d[2] * 30, { color: COL.ember, width: 0.01 + b.charge * 0.03, life: 0.02 }); }
  }
  dispose() { this.fig.dispose(); if (this.ribbon) this.ribbon.dispose(); }
}

function weighted(opts) {
  const tot = opts.reduce((s, o) => s + o[1], 0);
  let r = rand(0, tot);
  for (const o of opts) { r -= o[1]; if (r <= 0) return o[0]; }
  return opts[0][0];
}

// ─── damage numbers (GDD 3.8, pillar 11): on by default, and allowed to become absurd ─────
// Plain up to 99,999; then K, M, B, T; past that, scientific (a big enough Counter can deal 1.2e13).
function fmtDmg(n) {
  n = Math.round(n);
  if (n < 1e5) return n.toLocaleString('en-US');
  for (const [v, s] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (n >= v && n < v * 1000) return (n / v).toFixed(n / v < 10 ? 2 : n / v < 100 ? 1 : 0) + s;
  return n.toExponential(1).replace('+', '');
}
// Hits that land on one enemy in quick succession add up into one number (a flurry reads as a total).
function dmgNumber(e, dmg, kind, broken, h) {
  if (!Settings.get('dmgNumbers') || !(dmg > 0)) return;
  const counter = !['slash', 'reflect', 'hazard', 'blast', 'bolt', 'recoil', 'iai', 'ability', 'grounded', 'finisher', 'shot', 'impact'].includes(kind); // (Clyde's rounds and a body's impacts were shown as Counters, gold and CTR, 2026-10-07)
  // a broken guard no longer turns the number yellow (its gold ×2 says it), and Clyde's blasts (h.gun) aren't the environment's: 2026-10-07,
  // "so many yellow numbers on each shotgun shot"
  const env = !(h && h.gun) && (kind === 'hazard' || kind === 'blast' || kind === 'bolt');
  const col = counter ? COL.gold : kind === 'reflect' ? COL.cyan : kind === 'ability' ? '#d8b8ff' : kind === 'finisher' ? '#ffe08a' : env ? '#ffb070' : '#f4efe4', rank = (c) => (c === COL.gold ? 3 : c === '#f4efe4' ? 0 : 1);
  const size = (n) => (counter ? 28 : 21) + 5 * Math.log10(Math.max(1, n));
  const t = e.numT;
  // adds up, and slams again: the same colour within 0.45 s, and anything at all within 0.15 s (a blast's pellets are one number per enemy,
  // whatever happened inside it), the strongest colour kept
  if (t && HUD.texts.includes(t) && (t.color === col ? t.life > t.max - 0.45 : Time.real - (t.lastHit || 0) < 0.15)) { t.sum += dmg; t.hits = (t.hits || 1) + 1; t.str = fmtDmg(t.sum); t.size = size(t.sum); t.life = t.max; t.vy = Math.max(t.vy, 60); t.lastHit = Time.real; if (rank(col) > rank(t.color)) t.color = col; if (broken) t.tag = '×2'; return; }
  const c = e.center;
  const code = counter ? 'CTR' : kind === 'reflect' ? 'RET' : kind === 'ability' ? 'ABL' : kind === 'finisher' ? 'FIN' : env ? 'ENV' : '';
  const nt = FX.text(c[0] + rand(-0.3, 0.3), c[1] + 0.8 * e.scale, c[2] + rand(-0.3, 0.3), fmtDmg(dmg), { size: size(dmg), color: col, life: counter ? 1.5 : 1.1, vy: counter ? 150 : 120, num: true, tag: broken ? '×2' : '', code });
  if (nt) { nt.sum = dmg; nt.lastHit = Time.real; e.numT = nt; nt.follow = e; nt.fo = [nt.x - c[0], nt.y - c[1], nt.z - c[2]]; } // (it follows the body: HUD.update)
}

// ─── the crowd & the dead ───────────────────────────────────────────────────
const Enemies = {
  list: [], corpses: [],
  reset() { for (const e of this.list) e.dispose(); for (const c of this.corpses) c.dispose(); this.list.length = 0; this.corpses.length = 0; if (typeof Net !== 'undefined') Net.remote.clear(); }, // co-op: the guest's puppets go too, and come back from the next snapshot
  // the level a spawn at (x, z) is meant for: the standing ground of the nearest hero (Player, the partner in co-op); with none, any height
  level(x, z) {
    let b = null, d = Infinity; for (const h of [Player, typeof Partner !== 'undefined' && Partner.here ? Partner : null]) { if (!h || !isFinite(h.y)) continue; const k = Math.hypot(h.x - x, h.z - z); if (k < d) { d = k; b = h; } }
    return b ? World.groundAt(b.x, b.z, b.y + 0.1) : 1e9;
  },
  spawn(type, x, z, opts) {
    const bd = opts && opts.bossId && Boss.defs[opts.bossId]; if (bd && bd.cfg) opts = { ...opts, cfg: bd.cfg };
    const e = new Enemy(type, x, z, opts);
    if (Net.guest_ && !(opts && opts.remote)) { e.alive = false; e.dispose(); return e; } // co-op: the host's enemies are the only enemies
    e.netId = opts && opts.netId || Net.nextId++; if (TOMBAUGH_WORKERS && e.fig instanceof CastFigure && !e.fig.castOpts?.vseed) e.fig.vseed = e.netId * 7919;
    this.list.push(e); if (opts && opts.bossId) Boss.attach(e, opts.bossId); return e;
  },
  update(dt) {
    for (const e of this.list) { e.update(dt); if (!e.remote) Breakables.bodyCheck(e); if (e.boss) Boss.tick(e, dt); }
    Boss.frame(dt); // (one held in a phase boss's grip, on this machine) // a body sent flying breaks what it hits (CS-121)
    this.list = this.list.filter((e) => e.alive);
    this.updateCorpses(dt);
    Props.update(dt); // the clutter shoved, thrown or kicked (bodies.js)
  },
  // The dead fall apart even while a Counter holds the world (game.js), so a kill made during it lands in the shot,
  // not all at once when it ends (the user, 2026-09-29: "the dead bodies appear out of no where right after the counter animation finishes")
  updateCorpses(dt) {
    Phys.frame(dt); // (the engine's physics world, when a switch has it: js/physworld.js)
    for (let i = this.corpses.length - 1; i >= 0; i--) { const c = this.corpses[i]; c.update(dt); if (c.t > c.life) { c.dispose(); this.corpses.splice(i, 1); } }
    // A body right beside the lens steps out of the picture (the audit, 2026-10-02: the dead stay now, and one the camera came to
    // rest beside filled a corner of the screen). Only the dead: a live one there is a threat you need to see.
    const cp = Cam.pos; if (cp) for (const c of this.corpses) { const near = Math.hypot((c.x ?? 0) - cp.x, (c.z ?? 0) - cp.z) < 1.6 && cp.y - (c.gy ?? c.y ?? 0) < 2.6; if (near !== !!c.hidden) { c.hidden = near; for (const g of c.groups || []) g.visible = !near; } }
    // the dead stay where they fell (CS-167); past Settings → "Bodies that stay" (12), the one farthest from the hero is cleared
    const keep = Math.round(Settings.get('bodies')); while (this.corpses.length > keep && this.corpses.length) { let fi = 0, fd = -1; this.corpses.forEach((c, i) => { const d = Math.hypot((c.x ?? Player.x) - Player.x, (c.z ?? Player.z) - Player.z); if (d > fd) { fd = d; fi = i; } }); this.corpses[fi].dispose(); this.corpses.splice(fi, 1); }
  },
  render() { for (const e of this.list) e.render(); for (const e of this.list) if (!e.alive && e.smear) { EnemySmears.give(e.smear); e.smear = null; } },
  // cut the figure in two along a plane through the chest and let the halves fall apart
  // The body of a mercy kill: the knees go, the head bows for a beat, and it falls on its side (across the line from the
  // one who cut it, so it reads from behind the hero), rests on the ground, and goes as pale motes rising out of it.
  // (The user, 2026-10-01: it "turned 180 degrees, clipped through the ground and disappeared": it used to tip back
  // toward the hero and then sink through the roof.) Moved about its own feet, never about the world's origin.
  putDown(e, dir) {
    const g = e.fig.group, c = e.center, feet = new V3(e.x, e.y, e.z);
    g.updateMatrix(); const base = g.matrix.clone(); g.matrixAutoUpdate = false;
    const side = (e.seed || 0.5) > 0.5 ? 1 : -1, axis = new V3(dir[0], 0, dir[1]).normalize(); // to their left or right
    Sound.mercyRelease(); // the thread drawn out of them: a breath, and something leaving
    FX.slashLine(c[0], c[1] + 0.4, c[2], c[0], c[1] + 2.4, c[2], { color: '#cfefff', width: 0.02, life: 0.6 });
    for (let i = 0; i < 10; i++) FX.ember(c[0] + rand(-0.2, 0.2), c[1] + rand(0, 0.7), c[2] + rand(-0.2, 0.2), { vy: rand(1.2, 2.6), life: rand(0.7, 1.4), color: '#cfefff' });
    // (killed in the air, the body first falls to the ground and is put down there: it knelt and lay where it died, in the air, 2026-11-23,
    // the user: "I killed a guy mid air and the body just stayed there")
    const gy = World.groundAt(e.x, e.z, e.y + 0.5), air = { y: e.y, vy: Math.min(0, e.vy || 0), down: e.y - gy < 0.05 };
    const self = { t: 0, life: Infinity, landed: false, x: e.x, z: e.z, gy, groups: [g] }; // it stays (the user, 2026-10-02: "the actual fading away from the world, don't bother... just let the body be there")
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), fwd = new V3(-dir[1], 0, dir[0]).normalize();
    const T1 = new THREE.Matrix4(), T2 = new THREE.Matrix4().makeTranslation(-feet.x, -feet.y, -feet.z), Rm = new THREE.Matrix4(), S = new THREE.Matrix4();
    self.update = (dt) => {
      if (!air.down) { air.vy -= 22 * dt; air.y += air.vy * dt; if (air.y <= gy) { air.y = gy; air.down = true; FX.dust(e.x, gy + 0.05, e.z, 6, { speed: 1.5, up: 0.4 }); } m.makeTranslation(0, air.y - feet.y, 0).multiply(base); g.matrix.copy(m); g.matrixWorldNeedsUpdate = true; return; }
      if (self.t > 2) return; // lying still: nothing left to move
      self.t += dt; const t = self.t;
      const kneel = 0.34 * Ease.outCubic(clamp01(t / 0.3)); // the knees go
      const bow = 0.35 * Ease.inOutSine(clamp01((t - 0.15) / 0.35)); // the head goes down
      const fall = 1.48 * Ease.inQuad(clamp01((t - 0.75) / 0.5)); // then over, onto the side: gravity, not a slow tilt
      const fp = clamp01((t - 0.75) / 0.5); // how far over it is
      if (!self.landed && t >= 1.25) { self.landed = true; Sound.mercyFall(); FX.dust(e.x + axis.z * side * 0.9, feet.y + 0.05, e.z - axis.x * side * 0.9, 6, { speed: 1.2, up: 0.4 }); }
      const go = 0; // (it used to thin out of the world after 4.6 s, squashed flat: CS-167)
      q.setFromAxisAngle(fwd, -bow); q2.setFromAxisAngle(axis, fall * side); q2.multiply(q);
      Rm.makeRotationFromQuaternion(q2); const k = 1 - Ease.inCubic(go);
      S.makeScale(1, Math.max(0.001, k), 1);
      T1.makeTranslation(feet.x, gy - kneel * (1 - fp) + 0.16 * fp, feet.z); // kneeling, it sinks onto its knees; lying, it rests on the roof, not in it
      m.copy(T1).multiply(Rm).multiply(S).multiply(T2).multiply(base);
      g.matrix.copy(m); g.matrixWorldNeedsUpdate = true;
      e.fig.setRim(e.cfg.rim, Math.max(0.05, 1 - t / 0.5)); e.fig.dimAccessories(Math.max(0.03, 1 - t / 0.5)); // the glow goes out, the hat's too (CS-049)
      if (e.fig.shadow) e.fig.shadow.visible = go < 0.3;
    };
    self.dispose = () => { R.actors.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); };
    this.corpses.push(self);
  },
  // brutal (an alien finished, GDD 3.5; the user, 2026-09-29: "feel free to make it brutalar, as brutal as you can"):
  // a second cut across the first, four pieces flung hard, ichor pumping out of them and pooling on the roof
  corpse(e, dir, hold = 0.1, brutal = false, push = null) { // (push: the throw of the blow that killed them, Reactive everything)
    const g0 = e.fig.group;
    g0.updateMatrixWorld(true);
    const c = e.center, cp = new V3(c[0], c[1], c[2]);
    // cutting plane: contains the swing direction and a random tilt
    const swing = new V3(dir[0], 0, dir[1]).normalize();
    const tilt = rand(-0.8, 0.8);
    const n = new V3(-swing.z, 0, swing.x).multiplyScalar(Math.sin(tilt)).add(new V3(0, Math.cos(tilt), 0)).normalize();
    const n2 = brutal ? new V3().crossVectors(n, new V3(0, 1, 0)).add(new V3(0, rand(-0.4, 0.4), 0)).normalize() : null; // the second cut, across the first
    const signs = brutal ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1], [-1]], fling = brutal ? 2.2 : 1;
    const halves = [];
    signs.forEach((sg, pi) => {
      const grp = pi === 0 ? g0 : g0.clone(true); if (pi) R.actors.add(grp);
      const locals = [new THREE.Plane().setFromNormalAndCoplanarPoint(n.clone().multiplyScalar(sg[0]), cp)];
      if (n2) locals.push(new THREE.Plane().setFromNormalAndCoplanarPoint(n2.clone().multiplyScalar(sg[1]), cp));
      const mats = [];
      grp.traverse((o) => {
        if (!o.material || o === e.fig.shadow) return;
        if (pi) { o.material = o.material.clone(); if (o.material.uniforms) inkMats.push(o.material); }
        o.material.clippingPlanes = locals.map(() => new THREE.Plane());
        mats.push(o.material);
      });
      if (pi) grp.traverse((o) => { if (o.geometry === e.fig.shadow.geometry) o.visible = false; });
      const out = n.clone().multiplyScalar(sg[0] * 1.5); if (n2) out.addScaledVector(n2, sg[1] * 1.5);
      const v = new V3(swing.x * 2 * sg[0] + out.x, 2 + rand(0, 2), swing.z * 2 * sg[0] + out.z).multiplyScalar(fling); if (brutal) v.y = rand(4, 9);
      if (push) { v.x += push[0] * 0.6; v.y += push[1] * 0.4; v.z += push[2] * 0.6; }
      halves.push({ grp, locals, mats, v, w: new V3(rand(-3, 3), rand(-2, 2), rand(-3, 3)).multiplyScalar(fling), off: new V3(), rot: new THREE.Quaternion(), pivot: cp.clone(), pooled: 0 });
    });
    e.fig.shadow.visible = false;
    const self = { t: 0, life: Infinity, hold, halves, groups: halves.map((h) => h.grp), rim: e.cfg.rim, cp, gy: World.groundAt(cp.x, cp.z, e.y + 0.5), brutal, x: cp.x, z: cp.z }; // the pieces stay where they land (CS-167, the user: "still suffers the same 'Squeezing away into nothing problem'")
    self.update = (dt) => {
      if (self.t > self.hold + 3) return; // settled: they lie there, costing nothing
      self.t += dt;
      if (!self.seamed && self.t > self.hold) { // the seam opens: a white line along the cut, then the halves part
        self.seamed = true;
        FX.slashLine(cp.x - swing.x * 0.9, cp.y, cp.z - swing.z * 0.9, cp.x + swing.x * 0.9, cp.y, cp.z + swing.z * 0.9, { color: '#fff', width: 0.03, life: 0.25 });
        for (let i = 0; i < 6; i++) FX.ember(cp.x + rand(-0.4, 0.4), cp.y + rand(-0.2, 0.2), cp.z + rand(-0.4, 0.4), { vy: rand(1, 3), life: rand(0.4, 0.9), color: self.rim });
      }
      for (const h of halves) {
        if (self.t > self.hold) {
          h.v.y -= 22 * dt; h.off.addScaledVector(h.v, dt);
          if (h.pivot.y + h.off.y < self.gy + 0.3) {
            if (self.brutal && h.pooled < 2 && Math.abs(h.v.y) > 1.5) { h.pooled++; const sz = rand(0.5, 0.9); Impact.blood([h.pivot.x + h.off.x, self.gy + 0.3, h.pivot.z + h.off.z], [0, -1, 0], Math.pow(Math.max(0.05, sz / 2 - 0.12) / 0.3, 3)); } // where it lands, it pools (the stain kind)
            h.off.y = self.gy + 0.3 - h.pivot.y; h.v.y *= -0.25; h.v.x *= 0.6; h.v.z *= 0.6; h.w.multiplyScalar(0.5);
          }
          const dq = new THREE.Quaternion().setFromEuler(new THREE.Euler(h.w.x * dt, h.w.y * dt, h.w.z * dt)); h.rot.premultiply(dq);
          if (chance(dt * 25) && self.t < self.hold + 0.6) FX.ink(h.pivot.x + h.off.x, h.pivot.y + h.off.y, h.pivot.z + h.off.z, 1, { speed: [0.5, 2], size: [0.02, 0.05] });
          if (self.brutal && self.t < self.hold + 1.4 && chance(dt * 40)) { const px = h.pivot.x + h.off.x, py = h.pivot.y + h.off.y, pz = h.pivot.z + h.off.z; FX.ink(px, py, pz, 2, { dir: [rand(-1, 1), 1, rand(-1, 1)], spread: 0.6, speed: [2, 6], size: [0.03, 0.08], color: BLOOD, accent: BLOOD_HI }); } // it keeps pumping
        }
        // transform: rotate about the cut point, then offset
        const m = new THREE.Matrix4().makeTranslation(h.pivot.x + h.off.x, h.pivot.y + h.off.y, h.pivot.z + h.off.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(h.rot)).multiply(new THREE.Matrix4().makeTranslation(-h.pivot.x, -h.pivot.y, -h.pivot.z));
        h.grp.matrixAutoUpdate = false; h.grp.matrix.copy(m); h.grp.matrixWorldNeedsUpdate = true;
        for (let k = 0; k < h.locals.length; k++) { const wp = h.locals[k].clone().applyMatrix4(m); for (const mt of h.mats) mt.clippingPlanes[k].copy(wp); }
        const fade = 1; // (the pieces used to shrink to nothing over their last 0.6 s: CS-167)
        if (fade < 1) { h.grp.scale.setScalar(1); h.grp.matrix.multiply(new THREE.Matrix4().makeTranslation(h.pivot.x, h.pivot.y, h.pivot.z).multiply(new THREE.Matrix4().makeScale(fade, fade, fade)).multiply(new THREE.Matrix4().makeTranslation(-h.pivot.x, -h.pivot.y, -h.pivot.z))); if (chance(dt * 30)) FX.ember(h.pivot.x + h.off.x, h.pivot.y + h.off.y, h.pivot.z + h.off.z, { color: self.rim, life: 0.8 }); }
        // the cut face glows for a moment
        if (self.t < 0.3) FX.glow(h.pivot.x + h.off.x, h.pivot.y + h.off.y, h.pivot.z + h.off.z, 0.5, '#ffffff', 0.02);
      }
    };
    self.dispose = () => {
      for (const h of halves) { R.actors.remove(h.grp); h.grp.traverse((o) => { if (o.material) { const i = inkMats.indexOf(o.material); if (i >= 0) inkMats.splice(i, 1); } }); }
      e.fig.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    };
    this.corpses.push(self);
  },
};
