// Proof A6: the test page. Vee, a floor, and a man to cut down. It plays the clips the move tool bakes (clips/<name>.glb and
// clips/<name>.json) and nothing else: no pose here is written by hand. Clips face +X; the page turns each figure to where it faces.
// The exchange (2026-11-17): cut, cut, kill. He staggers from the first cut, loses his sword and drops to his knees from the
// second, and the third press is the hidden strike with its impact frames, played on him where he kneels.
// The movement's answer (2026-11-17): she drives off from a stand, plants and slides to a stop, plants and comes round on a
// hard turn back, leans into the run and into a turn; each foot is heard and raises dust; the camera trails her a little.
// URL switches for checking: ?view=side|front (a fixed camera), ?play=<clip> (loop one clip on the spot), ?sheet=<clip>.
import * as THREE from 'three';
import { GLTFLoader } from './lib/loaders/GLTFLoader.js';
import { Fx } from './fx.js';
import { Sound } from './sound.js';
import { realClip, mirrored } from './realclip.js';
import { Hands } from './hands.js';
import { Soft } from './soft.js';
import { Life } from './life.js';

const HELD = 24;                                                     // the films' rate: held frames, the stroke, the kill's graphic frames
const HER_CLIPS = ['idle', 'run', 'stop', 'slash1', 'slash2', 'flurry', 'thrust', 'wheel', 'fall', 'backstep', 'kill'];
const HIS_CLIPS = ['him_idle', 'him_recoil1', 'him_recoil2', 'him_pierced', 'him_fall', 'him_kneel', 'him_death'];
const CLYDE_CLIPS = ['c_idle', 'c_blast', 'c_guard', 'c_stop', 'c_swing', 'c_hurt', 'c_air', 'c_land', 'c_dash', 'c_wait', 'c_blast_d', 'c_swing_d', 'c_air_d', 'c_plunge', 'c_ram'];   // Clyde's own, written from scratch (tools/add_clyde_poses.py)
const Q = new URLSearchParams(location.search);
const TUNE = { camDist: 4.2, camSide: 0.55, camAim: 1.35, fov: 58, turn: 14, accel: 40, reach: 2.4, hitstop: 0.09, lunge: 0.5, runSpeed: 4.4,
               killGap: 1.35, killRange: 3.6, killFov: 36,
               burst: 0.3, burstTime: 0.3, stopTime: 0.22, stopFrom: 2.6, pivotTime: 0.14, turnBrake: 0.1, turnRound: 0.16,
               sprintSpeed: 6.4, rush: 5.2, rushBleed: 1.5, jumpV: 10, doubleV: 12, gravity: 30, jumpLaunch: 0.016, airAccel: 18,
               dashSpeed: 20, dashTime: 0.15, dashCool: 0.28, parryWindow: 0.15, parryGrace: 0.07, parryRust: 0.38, parryStop: 0.09, glintLead: 0.42, foeFights: true, foeGuards: false, foeReach: 2.5, foeWind: 0.75, stagger: 0.55,
               flipTime: 0.5, cutCarry: 7, cutDrag: 6, airReach: 1.7, slideBoost: 3.2, slideCap: 8.5, slideMin: 2.4, slideEnd: 2.0, slideDrag: 0.9, camLag: 9, runFov: 4, foeHp: 90, wheelTime: 0.2, hop: 0.42,
               pairHp: 36, mendTime: 5, pinTime: 4.5, crossTime: 0.24, clydeSpeed: 3.3, blastReach: 7.5, blastCool: 0.9, landReach: 3.4, lineReach: 3.6, slots: 2, stopWindow: 0.2, swingReach: 3.0, lifeMax: 10, veeOut: 4, emptyOpen: 0.45, boltSpeed: 14, boltNear: 5, boltFar: 18, arcReach: 6 };
// Her ground string: six cuts in the old build's order (js/veemove.js, settled by the user 2026-10-09): the draw, the return, a
// flurry of five, the thrust, the wheel, the fall. dmg is the old attack table's, and he has TUNE.foeHp of it: when it is gone
// his sword is beaten out of his hands and he goes down for the kill. next: the cut a press brings after it. push: how hard it
// drives him back. stop: how long the world holds, against a plain cut's. step: she moves in only this long before it lands
// (the rest of the wind-up she stands). most: the furthest she will go to reach him. close: how near him she stops.
const CUTS = {
  slash1: { next: 'slash2', dmg: 12 },
  slash2: { next: 'flurry', dmg: 12, air: 1.15 },
  flurry: { next: 'thrust', dmg: 5, push: 1.3, stop: 0.35, shake: 0.07, blood: 9, most: 2.2, close: 1.3, reach: 1.9, loud: 0.6, air: 0.75 },
  thrust: { next: 'wheel', dmg: 15, push: 11, stop: 1.5, shake: 0.2, blood: 30, step: 0.07, most: 2.4, free: 1.2, close: 1.1, reach: 2.9, loud: 1.25, air: 1.3, into: 0.07 },
  wheel: { next: 'fall', dmg: 14, push: 5.5, stop: 1.1, shake: 0.16, blood: 30, most: 1.8, free: 0.3, close: 1.2, round: true, reach: 2.6, loud: 1.1, air: 1.4, into: 0.06 },
  fall: { next: 'slash1', dmg: 30, push: 2.5, stop: 1.8, shake: 0.3, blood: 50, most: 2.2, free: 0.8, reach: 2.7, loud: 1.5, air: 1.5, into: 0.08 },
};
// the kill's film frames after the coil, as the judged video ran them but shorter (that one: 1, 1, 11, 1, 7, 22, 1)
const BEATS = [['streak', 1], ['invert', 1], ['hold', 5], ['dark', 1], ['strobe', 4], ['red', 8], ['cutline', 1]];
const FILM_TOTAL = BEATS.reduce((a, b) => a + b[1], 0);
const WORLD_BG = 0x4a3d38;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
Object.assign(renderer.domElement.style, { position: 'fixed', left: '0', top: '0', zIndex: '1' });   // keep the size the renderer set
document.body.appendChild(renderer.domElement);
const fx = new Fx();
const sound = new Sound();

const scene = new THREE.Scene();
scene.background = new THREE.Color(WORLD_BG);
scene.fog = new THREE.Fog(WORLD_BG, 18, 60);
const camera = new THREE.PerspectiveCamera(TUNE.fov, innerWidth / innerHeight, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xfff0e0, 0x3a2c28, 1.1));
const sun = new THREE.DirectionalLight(0xffe6cc, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0xbfd4ff, 1.6);             // from ahead of her, so the black suit has an edge
scene.add(rim, rim.target);

const ground = new THREE.Group();                                    // everything that is the world and not a figure: hidden in the graphic frames
scene.add(ground);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x8a6f62, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
const grid = new THREE.GridHelper(400, 200, 0x5c4a42, 0x7a6257);     // two-metre squares, so travel can be read
grid.position.y = 0.002;
ground.add(floor, grid);

const S = { yaw: 0, vel: new THREE.Vector3(), state: 'idle', t: 0, buffered: null, hitDone: false, whooshed: false, stepped: false, hitstop: 0, shake: 0,
            camYaw: 0, camPitch: 0.2, killCam: 0, fovKick: 0, move: new THREE.Vector3(), flashes: true, kill: null, spark: null, kills: 0,
            burst: 0, pivot: 0, idleFor: 0, stopV: 0, pitch: 0, roll: 0, pitchV: 0, rollV: 0, yawWas: 0, speedWas: 0, speedK: 0, camAt: new THREE.Vector3(),
            y: 0, vy: 0, air: false, airJumps: 0, airDash: 0, sprint: false, slow: 0, charge: 0, shiftT: 0, rushV: 0, jump: null, dash: null, cool: 0, slideCool: 0, camY: 0, flip: 0, cutV: 0, cutHold: false, pre: 0, hang: 0, airCuts: 0, parryWin: 0, parryRust: 0, caught: false, parries: 0, hurts: 0, hitN: 0, stepD: 0.5, home: 0, spin: 0, hopped: false };
const newF = () => ({ state: 'idle', t: 0, hits: 0, vel: new THREE.Vector3(), yaw: Math.PI, sw: null, swHome: null, headOff: false, bled: 0, thuds: [], cool: 1.5, atk: null, glint: 0, pending: 0, hp: 90, spares: 0, downBy: null });
let F = newF();                                                      // the man whose turn it is, or the one she is dealing with (see bind)

// --- a figure: a model, its clips, one current and one fading out ------------------------------------------------------------------
const meta = {};
class Actor {
  constructor(model) {
    this.root = new THREE.Group();                                   // where it stands and which way it faces (yaw about Y)
    this.root.add(model);
    scene.add(this.root);
    this.model = model;
    this.mixer = new THREE.AnimationMixer(model);
    this.actions = {}; this.cur = null; this.curT = 0; this.prev = null; this.prevT = 0; this.fade = 0; this.fadeDur = 0;
    this.meshes = []; this.skinned = []; this.bones = {};
    model.traverse((o) => {
      if (o.isBone) this.bones[o.name] = o;
      if (o.isSkinnedMesh) this.skinned.push(o);
      if (o.isMesh) { this.meshes.push(o); o.castShadow = true; o.frustumCulled = false; if (o.material) o.material.envMapIntensity = 0.4; }
    });
    model.updateMatrixWorld(true);
    this.pelvisY = this.bones.pelvis ? this.bones.pelvis.getWorldPosition(new THREE.Vector3()).y : 1;   // how high the hips stand at rest: what a clip made on another body is fitted by
    this.k = 1;
  }
  add(name, clip) {
    if (Math.abs(this.k - 1) > 0.015) clip = fitClip(clip, this.k);
    const a = this.mixer.clipAction(clip);
    a.play(); a.setEffectiveTimeScale(0); a.setEffectiveWeight(0);
    this.actions[name] = a;
  }
  weightNow() { const p = this.fadeDur > 0 ? Math.min(1, this.fade / this.fadeDur) : 1; return this.out && this.out.length ? (this.u0 || 0) + (1 - (this.u0 || 0)) * p : 1; }
  enter(name, fade) {
    if (this.multi) {                                                // (Clyde) what is showing goes on showing as it fades, however many clips that is: a pose never jumps because a third clip came in while two were still changing over
      const u = this.weightNow(), out = (this.out || []).map((o) => ({ ...o, w: o.w * (1 - u) }));
      if (this.cur) out.push({ name: this.cur, t: this.curT, w: u });
      const again = out.find((o) => o.name === name);
      this.u0 = again ? again.w : 0;
      this.out = out.filter((o) => o.name !== name && o.w > 0.004);
      const sum = this.out.reduce((t, o) => t + o.w, 0);
      if (sum > 0) for (const o of this.out) o.w /= sum; else this.u0 = 1;
    }
    if (this.cur) { this.prev = this.cur; this.prevT = this.curT; }
    this.cur = name; this.curT = 0; this.fade = 0; this.fadeDur = fade;
  }
  done() { return this.curT >= (meta[this.cur].frames - 1) / meta[this.cur].fps; }
  clock(name, t) { const m = meta[name], dur = (m.frames - 1) / m.fps; return m.loop ? t % dur : Math.min(t, dur); }
  pose(dt, stepped) {
    this.fade += dt;
    if (this.multi) {
      const wc = this.weightNow();
      for (const n in this.actions) this.actions[n].setEffectiveWeight(0);
      this.actions[this.cur].time = this.clock(this.cur, this.curT); this.actions[this.cur].setEffectiveWeight(wc);
      if (wc < 1) for (const o of this.out) { this.actions[o.name].time = this.clock(o.name, o.t); this.actions[o.name].setEffectiveWeight(o.w * (1 - wc)); }
      else { this.out = []; this.prev = null; }
      this.mixer.update(0);
      return;
    }
    const w = this.prev && this.fadeDur > 0 ? Math.min(1, this.fade / this.fadeDur) : 1;
    for (const n in this.actions) this.actions[n].setEffectiveWeight(0);
    let t = this.clock(this.cur, this.curT);
    if (stepped && !meta[this.cur].loop) t = Math.floor(t * HELD + 1e-4) / HELD;   // held frames: a pose stays until the next one, as drawn
    this.actions[this.cur].time = t;
    this.actions[this.cur].setEffectiveWeight(w);
    if (w < 1) { this.actions[this.prev].time = this.clock(this.prev, this.prevT); this.actions[this.prev].setEffectiveWeight(1 - w); } else this.prev = null;
    this.mixer.update(0);
  }
}
let her, foe, hero, hands, hisHands, soft, life;                                                   // hero = her.root
function fitClip(clip, k) {                                            // a clip made on Vee's body, for one with longer or shorter legs: the hips' place is scaled, so the feet still meet the floor
  const c = clip.clone();
  for (const t of c.tracks) if (/pelvis\.position$/.test(t.name)) t.values = t.values.map((v) => v * k);
  return c;
}
// The pair: a first test of COMBAT.md §7 (2026-11-19), "alone, neither of them can end anything". Clyde here is a stand-in: her
// own model made broader, her clips, a slab where the sword was. V is the crossing: they trade places, you stay where you are
// and the body in your hands changes. Whoever put a man down cannot finish him; the other can. ?pair=0 is the page as it was.
const PAIR = { on: Q.get('pair') !== '0', who: 'vee', cross: null, life: 10, out: 0, open: 0, note: '', noteT: 0, finished: 0, worn: 0, deaths: 0, unanswered: 0, turned: 0, loaded: 0 };
const CL = { yaw: Math.PI * 0.5, vel: new THREE.Vector3(), state: 'idle', t: 0, cool: 0, guard: false, fired: false, y: 0, vy: 0, air: false, fell: 0, stop: 0, dashCool: 0, stops: 0, want: null, charged: false, rock: false, armed: true, did: false };
const BLANK = { attack: false, back: false, jump: false, jumpHeld: false, slide: false, parry: false, dashHeld: false, cross: false, guard: false };
let clyde = null, clydeHands = null;
let seams = [], spareBits = [];
const loose = [];
// Several men at once (2026-11-19). The page was written for one man. Rather than rewrite it, one man at a time is "bound":
// F, foe, hisHands, seams and spareBits point at him while his turn is taken, and at the one being dealt with the rest of the time.
const enemies = [];
let cur = null, wave = -1, REF_Y = 1;
function bind(e) { if (!e || e === cur) return e; cur = e; F = e.F; foe = e.A; hisHands = e.hands; seams = e.seams; spareBits = e.spares; return e; }
const KINDS = {
  plain: { guards: true, spares: 0 },                                                                                   // the page as it was: one man, on Vee's body (?pair=0)
  taken: { hp: 24, guards: false, spares: 1, wind: 0.6, speed: 1.5, cool: 0.5, tint: [1.0, 0.36, 0.30] },                // townsfolk: quick, no guard, in numbers
  guard: { hp: 36, guards: true, spares: 2, throws: true, tint: [0.62, 0.66, 0.82] },                                                 // the licensed: he guards his front
  driven: { hp: 70, guards: false, spares: 2, wind: 1.05, speed: 0.8, scale: 1.16, armour: true, heavy: true, tint: [0.62, 0.22, 0.18] },   // a body driven too hard: her cuts do not stop his swing, and his blow is weight
};
const K = () => (cur ? cur.kind : KINDS.plain);
const POOL = PAIR.on ? [['taken', './models/npc_casual.glb'], ['taken', './models/npc_ponytail.glb'], ['taken', './models/npc_suitw.glb'], ['guard', './models/npc_suitm.glb'], ['driven', './models/judge.glb']] : [['plain', './vee.glb']];
const WAVES = PAIR.on ? [[3], [0, 1], [0, 1, 3], [4], [0, 1, 2, 4], [0, 2, 3, 4]] : [[0]];   // which of the pool come, wave by wave; after the last, round again from the second

const loader = new GLTFLoader();
const got = {};                                                      // bytes in so far, by file: the wait before the first picture says how far it is
const load = (url) => new Promise((ok, no) => loader.load(url, ok, (e) => {
  got[url] = e.loaded;
  const el = document.getElementById('load');
  if (el) el.textContent = `Loading… ${(Object.values(got).reduce((a, b) => a + b, 0) / 1048576).toFixed(0)} MB of about 45`;
}, no));
const FINGER = /^(index|middle|ring|pinky|thumb)_0/;
function tidy(clip, name) {                                          // start at zero; keep turns, the hips' place, and any part the clip moves freely
  const t0 = Math.min(...clip.tracks.map((t) => t.times[0]));
  const loc = new Set(['pelvis.position', ...(meta[name].loc || []).map((b) => b + '.position')]);
  clip.tracks = clip.tracks.filter((t) => (t.name.endsWith('.quaternion') || loc.has(t.name)) && !FINGER.test(t.name));   // the fingers are the page's (hands.js)
  const done = new Set();                                            // tracks share one array of times: shift each array once
  for (const t of clip.tracks) { if (done.has(t.times)) continue; done.add(t.times); for (let i = 0; i < t.times.length; i++) t.times[i] -= t0; }
  clip.name = name;
  clip.resetDuration();
  return clip;
}
const P = (v) => new THREE.Vector3(v[0], v[2], -v[1]);               // Blender (x, y, z up) to here (x, y up, z)

// --- the white stroke on a cut: shapes along the blade's path, a film frame each ---------------------------------------------------
const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false, toneMapped: false });
const strokes = {};
function ribbon(pairs) {                                             // a strip from pairs of points (outer edge, inner edge)
  const pos = [], idx = [];
  for (const [a, b] of pairs) pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
  for (let k = 0; k < pairs.length - 1; k++) idx.push(2 * k, 2 * k + 1, 2 * k + 3, 2 * k, 2 * k + 3, 2 * k + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, white);
  m.visible = false; m.frustumCulled = false;
  hero.add(m);
  return m;
}
function buildStroke(name, st) {
  const tip = st.tip.map(P), inner = st.inner.map(P), N = tip.length - 1;
  const shape = (u0, u1, width) => {
    const k0 = Math.round(u0 * N), k1 = Math.round(u1 * N), pairs = [];
    for (let k = k0; k <= k1; k++) {
      const v = (k - k0) / Math.max(1, k1 - k0), w = Math.pow(Math.sin(Math.PI * v), 0.6) * (1 - 0.3 * v) * width;
      pairs.push([tip[k], tip[k].clone().lerp(inner[k], w)]);
    }
    return ribbon(pairs);
  };
  strokes[name] = { frame: st.frame, shapes: [shape(0, 0.5, 1), shape(0, 1, 1), shape(0.35, 1, 0.7), shape(0.6, 1, 0.42), shape(0.8, 1, 0.18)] };
}
// the kill's crescent: designed, not simulated (a5's strike_scene.py). Out of the coil at her left hip, level through his neck,
// round her right and down into the blade where it ends. One whole shape for the first frame, then five that thin and shorten.
const crescents = [];
let cutA, cutB, ring;
function spline(keys, u) {
  const n = keys.length - 1, x = Math.min(u * n, n - 1e-6), i = Math.floor(x), t = x - i;
  const p0 = keys[Math.max(i - 1, 0)], p1 = keys[i], p2 = keys[i + 1], p3 = keys[Math.min(i + 2, n)], o = new THREE.Vector3();
  for (const c of ['x', 'y', 'z']) o[c] = 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t * t * t);
  return o;
}
function buildCrescent() {
  const [[h0], [h4, t4]] = meta.kill.blade, nk = meta.him_kneel.neck;
  const n = [TUNE.killGap - nk[0], -nk[1], nk[2]];                   // his neck, seen from where she stands
  const TIP = [h0, [0.80, 0.60, n[2] - 0.02], [n[0] + 0.05, n[1], n[2] + 0.02], [1.00, -0.62, n[2] + 0.06], [0.45, -1.15, n[2] - 0.05], t4].map(P);
  const HILT = [h0, [0.45, 0.28, 1.00], [0.60, -0.08, 1.05], [0.42, -0.38, 1.08], [0.10, -0.52, 1.05], h4].map(P);
  const N = 56, shape = (keep, width) => {
    const pairs = [];
    for (let k = Math.round((1 - keep) * N); k <= N; k++) {
      const u = k / N, tip = spline(TIP, u), hilt = spline(HILT, u), w = Math.pow(Math.sin(Math.PI * u), 0.6) * (1 - 0.45 * u) * width;
      pairs.push([tip, tip.clone().lerp(hilt, 0.5 * w)]);
    }
    return ribbon(pairs);
  };
  crescents.push(shape(1, 1));
  [1.0, 0.8, 0.55, 0.3, 0.12].forEach((w, i) => crescents.push(shape(1 - 0.17 * i, w)));
  cutA = spline(TIP, 0.4 - 0.03); cutB = spline(TIP, 0.4 + 0.03);     // the cut's line where it crosses his neck
  ring = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, fog: false, toneMapped: false, depthWrite: false }));
  ring.position.y = 0.02; ring.visible = false;
  hero.add(ring);
}

// The string's other strokes are designed, as the kill's crescent is: each from where the blade is before a cut and where it is
// after (the clip's own blade at those frames, written beside it by the move tool), bowed out through where he stands.
function arcShapes(TIP, HILT, plan, N = 44) {                          // plan: [from, to, width] along the path, one shape each
  return plan.map(([u0, u1, width]) => {
    const pairs = [], k0 = Math.round(u0 * N), k1 = Math.round(u1 * N);
    for (let k = k0; k <= k1; k++) {
      const v = (k - k0) / Math.max(1, k1 - k0), tip = spline(TIP, k / N), w = Math.pow(Math.sin(Math.PI * v), 0.6) * (1 - 0.3 * v) * width;
      pairs.push([tip, tip.clone().lerp(spline(HILT, k / N), 0.5 * w)]);
    }
    return ribbon(pairs);
  });
}
function buildString() {
  const blades = (name) => meta[name].blade.map(([h, t]) => { const H = P(h); return [H, H.clone().lerp(P(t), SIZE.blade / SIZE.bladeWas)]; });   // [hilt, tip] in her own space: x ahead, y up, z her right
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  if (meta.flurry?.blade) {                                           // five crescents, corner to corner, each gone in a sixth of a second
    const b = blades('flurry');
    strokes.flurry = meta.flurry.play.hits.map((mk, k) => {
      const [h0, t0] = b[k], [h1, t1] = b[k + 1], tm = t0.clone().lerp(t1, 0.5), hm = h0.clone().lerp(h1, 0.5);
      tm.x = 1.4; tm.z *= 0.6; hm.x = 0.75; hm.z *= 0.6;
      return { frame: meta.flurry.marks[mk], shapes: arcShapes([t0, tm, t1], [h0, hm, h1], [[0, 1, 0.85], [0.25, 1, 0.6], [0.55, 1, 0.36], [0.8, 1, 0.16]]) };
    });
  }
  if (meta.thrust?.blade) {                                           // the thrust: a white lance along the blade's line, through him and on
    const [, [h, t]] = blades('thrust'), d = t.clone().sub(h).normalize(), a = h.clone().addScaledVector(d, -0.7), L = 3.4;
    const up = V3(0, 1, 0), side = d.clone().cross(up).normalize();
    const lance = (u0, width, r) => {
      const g = new THREE.Group(), rg = new THREE.Mesh(new THREE.RingGeometry(r * (1 - 0.22 * width), r, 40), white);   // seen from behind her the lance is only a point: a ring opens round where it goes in
      rg.position.copy(h).addScaledVector(d, 0.62); rg.quaternion.setFromUnitVectors(V3(0, 0, 1), d); rg.frustumCulled = false;
      g.add(rg);
      for (const n of [up, side]) {
        const pairs = [];
        for (let k = 0; k <= 14; k++) {
          const v = k / 14, p = a.clone().addScaledVector(d, (u0 + (1 - u0) * v) * L), w = 0.05 * width * Math.min(1, v * 6) * (1 - v) ** 0.7;
          pairs.push([p.clone().addScaledVector(n, w), p.clone().addScaledVector(n, -w)]);
        }
        const r = ribbon(pairs);
        r.visible = true; g.add(r);
      }
      g.visible = false; hero.add(g);
      return g;
    };
    strokes.thrust = { frame: meta.thrust.marks.hit, shapes: [lance(0, 1, 0.2), lance(0.25, 0.8, 0.42), lance(0.5, 0.55, 0.62), lance(0.72, 0.3, 0.8), lance(0.88, 0.15, 0.95)] };
  }
  if (meta.wheel?.blade) {                                            // the wheel: a ring at the blade's height, from the wind, through him, once round her, to where her arm ends
    const [[, tw], [, tm], [, te]] = blades('wheel'), ang = (v) => Math.atan2(-v.z, v.x);
    const R = Math.hypot(tm.x, tm.z), y = tm.y, a0 = ang(tw), a1 = ang(te) - 2 * Math.PI;
    const arc = (u0, u1, width, N = 56) => {
      const pairs = [];
      for (let k = 0; k <= N; k++) {
        const v = k / N, a = a0 + (a1 - a0) * (u0 + (u1 - u0) * v), w = Math.pow(Math.sin(Math.PI * v), 0.6) * (1 - 0.3 * v) * width;
        pairs.push([V3(R * Math.cos(a), y, -R * Math.sin(a)), V3((R - 0.42 * w) * Math.cos(a), y - 0.04 * w, -(R - 0.42 * w) * Math.sin(a))]);
      }
      return ribbon(pairs);
    };
    strokes.wheel = { frame: meta.wheel.marks.hit, shapes: [arc(0, 0.3, 1), arc(0, 0.62, 1), arc(0.25, 0.9, 0.85), arc(0.5, 1, 0.6), arc(0.75, 1, 0.3)] };
  }
  if (meta.fall?.blade) {                                             // the fall: from behind her head, over, and down through him to the floor
    const [[h0, t0], [h1]] = blades('fall');
    const TIP = [t0.clone().add(V3(0, 0.3, 0)), V3(0.3, 2.75, 0), V3(1.3, 2.3, 0), V3(1.85, 1.2, 0), V3(1.6, 0.08, 0)];
    const HILT = [h0.clone().add(V3(0, 0.3, 0)), V3(0.25, 2.0, 0.05), V3(0.65, 1.6, 0.08), V3(0.8, 1.05, 0.12), h1];
    const cut = arcShapes(TIP, HILT, [[0, 1, 1], [0.15, 1, 0.9], [0.4, 1, 0.65], [0.62, 1, 0.4], [0.82, 1, 0.18]]);   // whole from the first: the world holds on this one, and the cut must be seen to have come down
    const line = arcShapes(TIP, HILT, [[0.1, 1, 0.07]])[0];              // and the cut is left hanging in the air a moment: a thin bright line (the old build's zanshin)
    strokes.fall = { frame: meta.fall.marks.hit, shapes: [...cut, ...Array(7).fill(line)] };
  }
}

// --- him: the same body, dressed apart, and made so the head can leave it ------------------------------------------------------------
function dressFoe(A, tint = [1.0, 0.34, 0.30], glow = true) {           // a stand-in body is tinted to be told from her; a body of his own is left as it is
  for (const o of A.meshes) {
    const m = o.material.clone();
    m.color.multiply(new THREE.Color(...tint));
    if (glow && m.emissive) m.emissive = new THREE.Color(0x240303);
    if (o.isSkinnedMesh && m.side !== THREE.DoubleSide) {              // the inside of him, where a cut opens it, is dark red
      m.side = THREE.DoubleSide;
      m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tif ( ! gl_FrontFacing ) diffuseColor.rgb = vec3( 0.30, 0.01, 0.02 );'); };
    }
    o.material = m;
  }
}
// Sizes under trial (the user, 2026-11-20: "Vee needs her moveset redone based off of a much much longer sword, and Clyde's
// thing ... is a bit short on length"; and of him, "Actual Clyde will be alot more muscular"). First guesses, theirs to change:
// her blade 1.7 m from its guard (it was 0.75; she stands about 1.5 m), his slab 2.6 m overall (GUN.len; it was 1.9), and
// the test body's chest, shoulders and arms larger by SIZE.bulk with his head left as it was. Her moves are not remade for it.
const SIZE = { blade: 1.7, bladeWas: 0.75, guard: -0.05, bulk: 1.22 };
function longBlade(sw) {                                               // her sword's mesh, drawn out from its guard to the tip
  sw.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry = o.geometry.clone();
    const p = o.geometry.attributes.position, k = SIZE.blade / SIZE.bladeWas;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < SIZE.guard - 0.01) p.setZ(i, SIZE.guard + (z - SIZE.guard) * k); }
    p.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); o.frustumCulled = false;
  });
}
function bulk(A) {                                                     // a broader build on the slim test body: the chest and all it carries, but not his head
  if (!A.own) return;
  A.bones.spine_03.scale.multiplyScalar(SIZE.bulk); A.bones.neck_01.scale.multiplyScalar(1 / SIZE.bulk);
  A.bones.spine_02.scale.multiplyScalar(1.06); A.bones.spine_03.scale.multiplyScalar(1 / 1.06);
}
function dressClyde(A) {                                               // the stand-in's gun: a slab the size of a door where the sword sat, in the same grip
  const sw = clydeHands.sword, parts = [];
  sw.traverse((o) => { if (o.isMesh) parts.push(o); });
  A.meshes = A.meshes.filter((o) => !parts.includes(o));
  for (const o of parts) { o.material = new THREE.MeshBasicMaterial({ visible: false }); o.castShadow = false; }
  if (!A.own) for (const o of A.meshes) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(0.42, 0.55, 0.95)); }   // a cold blue cast, so he is told from her at a glance
  // The gun, after the concept the user chose (research/combat/clyde-weapon-concepts, r3): a greatsword whose blade is a blunt
  // slab nearly as wide as a door, with three ports in its far edge. A hilt for both hands, a crossguard, rails down both faces
  // for when it is stood up, and a window in each face that shows what it holds. Its body turns about the hilt (the page's part).
  const gun = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x1a1c21, roughness: 0.55, metalness: 0.65 });
  const add = (geo, x, y, z, mat = steel) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.frustumCulled = false; gun.add(m); A.meshes.push(m); return m; };
  const mid = -(GUN.near + GUN.far) / 2, long = GUN.far - GUN.near;
  const slab = add(new THREE.BoxGeometry(GUN.thick * 2, GUN.half * 2, long), 0, 0, mid);
  A.edge = new THREE.LineSegments(new THREE.EdgesGeometry(slab.geometry), new THREE.LineBasicMaterial({ color: 0xe9eef7, fog: false }));
  A.edge.position.copy(slab.position); gun.add(A.edge);
  const dark = new THREE.MeshBasicMaterial({ color: 0x030304 });
  for (const y of [-0.3, 0, 0.3]) {                                     // three ports in its far edge
    add(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 18).rotateX(Math.PI / 2), 0, y, -GUN.far - 0.03);
    add(new THREE.CircleGeometry(0.09, 18).rotateY(Math.PI), 0, y, -GUN.far - 0.082, dark).castShadow = false;
  }
  add(new THREE.CylinderGeometry(0.024, 0.024, 0.66, 10).rotateX(Math.PI / 2), 0, 0, -0.1);   // the hilt, his hands on it
  add(new THREE.BoxGeometry(0.075, 0.075, 0.07), 0, 0, 0.25);                                  // its pommel
  add(new THREE.BoxGeometry(0.08, 0.56, 0.07), 0, 0, -GUN.near + 0.035);                       // the crossguard
  A.win = new THREE.MeshBasicMaterial({ color: 0x050607, fog: false });                         // what it holds, seen
  for (const x of [-1, 1]) {
    for (const y of [-GUN.grip, 0, GUN.grip]) add(new THREE.CylinderGeometry(0.016, 0.016, long - 0.2, 8).rotateX(Math.PI / 2), x * GUN.hold, y, mid);
    add(new THREE.BoxGeometry(0.012, 0.16, long - 0.5), x * (GUN.thick + 0.004), GUN.grip / 2, mid, A.win).castShadow = false;
    add(new THREE.BoxGeometry(0.012, 0.16, long - 0.5), x * (GUN.thick + 0.004), -GUN.grip / 2, mid, A.win).castShadow = false;
  }
  sw.add(gun);
  A.gun = gun; A.roll = 0; A.fix = new THREE.Quaternion(); A.slide = 0; A.back = 0; A.carryW = 0;
  A.rail = { on: gun, at: new THREE.Vector3(0, GUN.grip, 0.035), line: new THREE.Vector3(0, 0, -1) };   // where his left hand has it when it is stood up
  clydeHands.near = 1.2; clydeHands.plain = true; clydeHands.take = 8;                                               // his left hand takes hold from further off than a hand takes a sword's handle: the clips only bring it near
}
const GUN = { near: 0.42, far: 2.52, half: 0.475, thick: 0.08, grip: 0.26, hold: 0.115, len: 2.6 };   // from his right hand: where the slab begins and ends; half its width and thickness; the rails either side of its middle, and off its face; to the ports' ends
const FACE = { guard: 'front', stop: 'front' };                        // how its body is turned: lying flat (as it is carried, fired and swung), or its face to the front
const Z1 = new THREE.Vector3(0, 0, 1);
// --- Where it is (2026-11-20). The user, of the build before this: "it still falls apart when he jumps or dashes, it's not
// consistent, the switches in poses and body movement and weapon position is so rapid and unnautral". Until now a pose said where
// the slab pointed, so every change of pose threw 2.6 m of it from one place to another in a picture or two (measured: up to 9,000
// degrees a second). Now it has a place of its own.
// On the ground (LIE) it lies where it was last put: its far edge stays where it is and follows only as he pulls it, so it trails
// him as he walks and stays where it is when he turns; his right arm is carried to its hilt, wherever that is about him.
// In a blow, the guard and the air a pose says where it points, as before, but it starts from where it is: what is between the
// two is kept and let go of over a time that fits how far it has to come (SWING), and from behind him it comes round his right.
const LIE = new Set(['idle', 'walk', 'hurt', 'dig', 'dash', 'take']);
const SWING = 9, YANK = 3.4;                                          // radians a second: the fastest a change of pose brings it round, and the fastest he turns while he has to haul it round with him
const D2R = Math.PI / 180, PELVIS = 1.0;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// his right hand's place for where it lies about him (degrees round from straight ahead, his left positive): forward, to his left, up, in the body's own measure
const HOLD = [[-180, [-0.32, -0.21, 1.045]], [-90, [-0.08, -0.36, 1.07]], [0, [0.106, -0.227, 1.053]], [95, [0.17, -0.05, 1.12]], [125, [-0.30, -0.13, 1.08]], [180, [-0.32, -0.21, 1.045]]];
const LIM = [95 * D2R, 125 * D2R];                                     // it cannot lie between these on his left: his own body is there. It is hauled round with him instead
function holdAt(beta) {
  const d = beta / D2R;
  for (let i = 0; i < HOLD.length - 1; i++) if (d <= HOLD[i + 1][0]) {
    const [a0, p0] = HOLD[i], [a1, p1] = HOLD[i + 1];
    let u = Math.max(0, Math.min(1, (d - a0) / (a1 - a0))); u = u * u * (3 - 2 * u);
    return p0.map((v, k) => v + (p1[k] - v) * u);
  }
  return HOLD[0][1];
}
function gunMode() {
  if (PAIR.cross) return PAIR.cross.from === 'clyde' ? 'lie' : 'clip';  // a crossing: leaving, it is dragged after him; coming in, it is over his head as the clip has it
  if (FACE[CL.state]) return 'front';
  return LIE.has(CL.state) ? 'lie' : 'clip';
}
function gunStep(dt, live = dt) {                                     // the gun's own part in what he does: the page's, not the clips'. live: no time passes for it while the world holds
  if (!CL.armed) return;
  const sw = clydeHands.sword, gun = clyde.gun, T = THREE, size = clyde.root.scale.x, k = Math.min(1, 18 * dt);
  const up = new T.Vector3(0, 1, 0), f = dirOf(CL.yaw), left = dirOf(CL.yaw + Math.PI / 2), root = clyde.root.position;
  const gs = sw.getWorldScale(new T.Vector3()).x;                       // how large the slab itself is drawn: it hangs from his hand, and his chest and arms were made larger (bulk), so it is larger than he is
  const mode = gunMode(), face = mode === 'front' ? 'front' : 'flat', Lfar = GUN.far * gs;
  const dirYP = (y, p) => new T.Vector3(Math.cos(y) * Math.cos(p), Math.sin(p), -Math.sin(y) * Math.cos(p));
  const fresh = clyde.gdir == null || clyde.rearm;
  if (mode === 'lie' && clyde.mode !== 'lie') {                         // it comes to lie the way it is pointing now (stood up, that is in front of him)
    clyde.lie = fresh ? (clyde.lie ?? CL.yaw) : Math.abs(clyde.gp) < 1.2 ? clyde.gy : CL.yaw;
    clyde.farP = null;
  }
  // On the ground: his hand goes to its hilt, wherever that is about him.
  clyde.carryW = fresh ? (mode === 'lie' ? 1 : 0) : clyde.carryW + ((mode === 'lie' ? 1 : 0) - clyde.carryW) * Math.min(1, 10 * live);
  sw.updateWorldMatrix(true, false);
  const axisClip = new T.Vector3(0, 0, -1).applyQuaternion(sw.getWorldQuaternion(new T.Quaternion()));   // where the clip has it pointing, before his arm is carried anywhere
  if (clyde.carryW > 0.003 && clyde.lie != null) {
    const h = holdAt(wrap(clyde.lie - CL.yaw)), w = clyde.carryW;
    const low = Math.min(0.05, (world(clyde.bones.pelvis).y - root.y) / size - PELVIS);       // he is lower than he stands: so is his hand
    const to = root.clone().addScaledVector(f, h[0] * size).addScaledVector(left, h[1] * size); to.y = root.y + (h[2] + low) * size;
    const hand = clyde.bones.hand_r, Hn = hand.getWorldPosition(new T.Vector3()), Qh = hand.getWorldQuaternion(new T.Quaternion());
    const want = dirYP(clyde.lie, -Math.asin(Math.min(1, Math.max(0.05, to.y) / Lfar)));
    const Qw = new T.Quaternion().setFromUnitVectors(axisClip, want).multiply(Qh);                   // and his hand is turned to lie along it
    clydeHands.carry('r', Hn.lerp(to, w), Qh.clone().slerp(Qw, w));
    sw.updateWorldMatrix(true, false);
  }
  const Qs = sw.getWorldQuaternion(new T.Quaternion()), inv = Qs.clone().invert(), at = sw.getWorldPosition(new T.Vector3());
  const axis0 = new T.Vector3(0, 0, -1).applyQuaternion(Qs), hgt = Math.max(0.05, at.y);
  // Where it should point: as a direction always (Tv), and as round (yt) and up-or-down (pt) when it can be said so.
  let yt = null, pt = null, Tv;
  if (mode === 'lie') {
    const R = Math.sqrt(Math.max(0.04, Lfar * Lfar - hgt * hgt));
    if (!clyde.farP) clyde.farP = new T.Vector3(at.x + Math.cos(clyde.lie) * R, 0, at.z - Math.sin(clyde.lie) * R);
    const d = clyde.farP.clone().sub(at).setY(0);
    if (d.lengthSq() > 1e-4) clyde.lie = yawOf(d);                     // its far edge stays where it is; the slab turns about it as his hand moves
    const moved = clyde.rootWas && live > 0 ? root.clone().sub(clyde.rootWas).setY(0).length() / live : 0;
    let b = wrap(clyde.lie - CL.yaw);
    if (CL.state === 'dash' && CL.ram) clyde.lie = turn(clyde.lie, CL.yaw, 9 * live);          // driven before him: it is kept to the way he goes
    else if (CL.state === 'walk' && moved > 0.6 && Math.abs(b) < 100 * D2R) clyde.lie -= 3.6 * Math.min(1, moved / TUNE.clydeSpeed) * live;   // walking toward it: he swings it out round his right side, and it falls in behind him
    b = wrap(clyde.lie - CL.yaw);
    if (b > LIM[0] && b < LIM[1]) clyde.lie = CL.yaw + (b < (LIM[0] + LIM[1]) / 2 ? LIM[0] : LIM[1]);   // against his own body: it is hauled round with him
    clyde.beta = wrap(clyde.lie - CL.yaw);
    const farWas = clyde.farP.clone();
    clyde.farP.set(at.x + Math.cos(clyde.lie) * R, 0, at.z - Math.sin(clyde.lie) * R);
    const slid = live > 0 ? farWas.distanceTo(clyde.farP) / live : 0;
    if (slid > 0.8 && Math.random() < Math.min(0.9, slid / 7)) puff(clyde.farP.clone(), 0.6, 0.35);   // dragged: its far edge over the ground
    yt = clyde.lie; pt = -Math.asin(Math.min(1, hgt / Lfar)); Tv = dirYP(yt, pt);
  } else if (mode === 'front') {
    yt = CL.yaw; pt = -1.471; Tv = dirYP(yt, pt);                       // stood on its ports with its hilt in the air, tipped a little at the man
  } else {
    const c = clipDir(clyde.cur, clyde.curT);                           // as the clip itself has it (not the pose he is still changing out of), about the way he will be facing (he may still be turning to it)
    Tv = c ? c.applyAxisAngle(up, CL.face ?? CL.yaw) : axisClip.clone();
    if (Math.hypot(Tv.x, Tv.z) > 0.3) { yt = yawOf(Tv); pt = Math.asin(Tv.y); }
  }
  clyde.rootWas = root.clone();
  // From where it is: what is between that and where it should be is kept, and let go of.
  const key = mode + (mode === 'clip' ? ':' + clyde.cur : ''), G = clyde.gdir;
  if (fresh || !G) { clyde.off = null; clyde.rearm = false; }
  else if (key !== clyde.modeKey) {
    const rate = mode === 'lie' ? 6 : mode === 'front' ? 8 : clyde.mode === 'front' ? 7 : SWING, least0 = mode === 'lie' ? 0.12 : 0.07, fall = mode === 'lie';
    if (yt != null && Math.hypot(G.x, G.z) > 0.3) {
      let oy = wrap(yawOf(G) - yt); if (oy > LIM[1]) oy -= 2 * Math.PI;   // from behind him it comes round his right side
      const gp0 = Math.asin(G.y), op = gp0 - pt;
      clyde.off = { yp: true, y: oy, p: op, t: 0, k: 1, fall, dur: Math.max(least0, Math.min(0.4, Math.hypot(oy * Math.cos((gp0 + pt) / 2), op) / rate)) };
    } else clyde.off = { yp: false, q: new T.Quaternion().setFromUnitVectors(Tv, G), t: 0, k: 1, fall, dur: Math.max(least0, Math.min(0.4, Tv.angleTo(G) / rate)) };
  }
  clyde.modeKey = key; clyde.mode = mode;
  let axis = Tv.clone();
  const o = clyde.off;
  if (o) {
    o.t += live;
    const u = Math.min(1, o.t / o.dur), base = o.fall ? 1 - u * u : 1 - u * u * (3 - 2 * u);   // let down onto the ground, it gathers speed as it falls
    if (u >= 1 || base <= 0) clyde.off = null;
    else {
      if (o.yp && yt == null) { o.yp = false; o.q = new T.Quaternion().setFromUnitVectors(Tv, G); o.k = 1 / base; }   // the clip is taking it over the top, where "round" means nothing: what is left is kept as a plain turn
      const w = base * o.k;
      axis = o.yp ? dirYP(yt + o.y * w, pt + o.p * w) : Tv.clone().applyQuaternion(new T.Quaternion().slerp(o.q, w));
    }
  }
  // Stood up, his hands have it by the rails, as high on it as they are off the ground; and its far edge is never under the ground.
  const pitch0 = Math.asin(Math.max(-1, Math.min(1, axis.y)));
  let slide = 0, back = 0;
  const onPorts = GUN.len - hgt / gs / Math.max(0.2, Math.sin(-pitch0));       // how far up it his hands are when its ports are on the ground at this lean
  if (face === 'front') { back = GUN.hold; clyde.slide = Math.max(0, Math.min(GUN.far - 0.2, onPorts)); }   // (not eased: it is as far up it as keeps its ports on the ground, at every lean on the way up)
  else clyde.slide = Math.max(0, Math.min(clyde.slide, onPorts));               // let down from standing, his hands come down it to the hilt only as fast as it falls: its ports stay on the ground
  clyde.back += (back - clyde.back) * k;
  const reach = ((face === 'front' || clyde.slide > 0.01 ? GUN.len : GUN.far) - clyde.slide) * gs, least = -Math.asin(Math.min(1, hgt / reach));
  const grounded = !CL.air && pitch0 <= least + 0.012;
  if (pitch0 < least && !CL.air) axis = dirYP(Math.hypot(axis.x, axis.z) > 0.05 ? yawOf(axis) : (yt ?? CL.yaw), least);
  const farY = hgt + reach * axis.y;
  if (grounded && !clyde.grounded && clyde.wasUp > 0.4 && PAIR.who === 'clyde' && live > 0) {   // coming down onto the ground from high enough is heard and seen
    sound.thud(0.8); S.shake = Math.max(S.shake, 0.06);
    const m = at.clone().addScaledVector(axis, reach).setY(0); for (let j = 0; j < 4; j++) puff(m.clone().add(new T.Vector3((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5)), 0.9, 0.5);
  }
  clyde.wasUp = grounded ? 0 : Math.max(clyde.wasUp || 0, farY);
  clyde.grounded = grounded; clyde.gdir = axis.clone(); clyde.gp = Math.asin(Math.max(-1, Math.min(1, axis.y)));
  if (Math.hypot(axis.x, axis.z) > 0.05) clyde.gy = yawOf(axis); else clyde.gy ??= CL.yaw;
  clyde.fix.setFromUnitVectors(new T.Vector3(0, 0, -1), axis.clone().applyQuaternion(inv).normalize());
  // Which way its body is turned about that line: its width is always level. Lying, that is flat on the ground; stood up, it is
  // across him. One rule for both, so it does not roll on its way up or down (a door let fall lands on its face).
  const Qf = Qs.clone().multiply(clyde.fix), line = new T.Vector3(0, 0, -1).applyQuaternion(Qf);
  const want = new T.Vector3().crossVectors(up, line);
  if (want.lengthSq() < 0.004) want.set(f.z, 0, -f.x);
  want.addScaledVector(line, -want.dot(line));
  if (want.lengthSq() > 1e-3) {
    const w2 = want.normalize().applyQuaternion(Qf.clone().invert());
    let d = Math.atan2(-w2.x, w2.y) - clyde.roll;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(d) > Math.PI / 2) d -= Math.sign(d) * Math.PI;      // it is the same slab either way up: the nearer of the two
    clyde.roll += d;                                                 // (kept level exactly: a slab that lags as it is swung round puts a corner in the ground)
  }
  gun.quaternion.copy(clyde.fix).multiply(new T.Quaternion().setFromAxisAngle(Z1, clyde.roll));
  // Where his hands have it: by the hilt, or (stood up) by the rails on the face toward him.
  const xw = new T.Vector3(1, 0, 0).applyQuaternion(gun.quaternion).applyQuaternion(Qs);
  const b = new T.Vector3((xw.dot(f) < 0 ? 1 : -1) * clyde.back, 0, -clyde.slide);
  gun.position.copy(b).applyQuaternion(gun.quaternion).negate();
  clyde.rail.at.set(b.x, 0.14, b.z + 0.035);                           // beside his right hand, as near as his short arms reach
  clydeHands.handle = face === 'front' ? clyde.rail : null;           // his left hand: on a rail beside his right, or on the hilt below it as on a sword's
  if (!CL.air) for (let pass = 0; pass < 2; pass++) {                  // whatever way it is turned just now, no corner of its far edge is under the ground
    gun.updateWorldMatrix(true, false);
    let low = 9;
    for (const y of [-GUN.half, GUN.half]) for (const x of [-0.12, 0.12]) for (const z of [-GUN.far, -GUN.len]) low = Math.min(low, new T.Vector3(x, y, z).applyMatrix4(gun.matrixWorld).y);   // (its ports are rounder than it is thick, and stand out past its end)
    if (low > -0.004) break;
    const now = new T.Vector3(0, 0, -1).applyQuaternion(clyde.fix).applyQuaternion(Qs), across = new T.Vector3().crossVectors(now, up);
    if (across.lengthSq() < 1e-4) break;
    const lift = new T.Quaternion().setFromAxisAngle(across.normalize(), Math.asin(Math.min(1, -low / Math.max(0.4, (GUN.far - clyde.slide) * gs))));
    clyde.fix.premultiply(inv.clone().multiply(lift).multiply(Qs));
    gun.quaternion.copy(clyde.fix).multiply(new T.Quaternion().setFromAxisAngle(Z1, clyde.roll));
    gun.position.copy(b).applyQuaternion(gun.quaternion).negate();
  }
  clyde.win.color.setHex(CL.charged ? 0x7fd8ff : CL.rock ? 0x8a5a36 : 0x050607);   // what it holds
}
function muzzle(back = 0) {                                             // the gun's far end, in the world
  clyde.gun.updateWorldMatrix(true, false);
  return new THREE.Vector3(0, 0, -GUN.len + back).applyMatrix4(clyde.gun.matrixWorld);
}
// --- thrown: it leaves his hands, goes through whoever is in its way, and lies where it lands until he walks to it ---------------
const TH = { vel: new THREE.Vector3(), t: 0, landed: true, hit: new Set() };
function throwGun() {
  const gun = clyde.gun, f = dirOf(CL.yaw), big = gun.getWorldScale(new THREE.Vector3()).x;   // as large in the air as it was in his hand
  scene.attach(gun);
  gun.position.copy(clyde.root.position).addScaledVector(f, 0.9).setY(1.15);
  gun.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), f).multiply(new THREE.Quaternion().setFromAxisAngle(Z1, Math.PI / 2));   // flat, ports first
  gun.scale.setScalar(big);
  TH.vel.copy(f).multiplyScalar(21); TH.t = 0; TH.landed = false; TH.hit.clear();
  CL.armed = false; CL.charged = false; CL.rock = false; clydeHands.handle = null;
  sound.whoosh(1.6); sound.spin(1.2); S.shake = 0.2;
  say('Thrown. No gun, no guard: fists, until he has it again.');
}
function gunFlies(dt) {
  if (CL.armed) return;
  const gun = clyde.gun, was = cur;
  const middle = () => new THREE.Vector3(0, 0, -(GUN.near + GUN.far) / 2).applyMatrix4(gun.matrixWorld);
  if (!TH.landed) {
    TH.t += dt;
    if (TH.t > 0.3) TH.vel.y -= 16 * dt;
    TH.vel.x *= 1 - 0.9 * dt; TH.vel.z *= 1 - 0.9 * dt;
    gun.position.addScaledVector(TH.vel, dt);
    gun.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), 17 * dt);
    gun.updateMatrixWorld(true);
    const c = middle(), away = TH.vel.clone().setY(0).normalize();
    for (const e of enemies) {                                         // whoever it meets: put down, and a man already down is ended
      if (TH.hit.has(e) || ['gone', 'dead', 'out'].includes(e.F.state) || e.A.root.position.distanceTo(c.clone().setY(0)) > 1.25) continue;
      TH.hit.add(e); bind(e);
      clydeHits(away, 13); S.shake = Math.max(S.shake, 0.3);
    }
    if (gun.position.y < 0.14 || TH.t > 1.1) {
      TH.landed = true; gun.position.y = 0.1;
      gun.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), away).multiply(new THREE.Quaternion().setFromAxisAngle(Z1, Math.PI / 2));
      sound.slam(); S.shake = Math.max(S.shake, 0.3);
      for (let j = 0; j < 9; j++) puff(c.clone().setY(0).add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 0, (Math.random() - 0.5) * 1.6)), 1.1, 0.6);
    }
  } else if (PAIR.who === 'clyde' && !PAIR.cross && !CL.air && clyde.root.position.distanceTo(middle().setY(0)) < 2.0) takeGun(true);
  bind(was);
}
function takeGun(seen) {                                                // it is in his hands again, lying the way it lay
  const gun = clyde.gun;
  gun.updateWorldMatrix(true, false);
  const mid = new THREE.Vector3(0, 0, -(GUN.near + GUN.far) / 2).applyMatrix4(gun.matrixWorld).sub(clyde.root.position).setY(0);
  clyde.lie = seen && mid.lengthSq() > 0.01 ? yawOf(mid) : CL.yaw; clyde.rearm = true; clyde.mode = null; clyde.farP = null;
  clydeHands.sword.add(gun);
  gun.position.set(0, 0, 0); gun.quaternion.identity(); gun.scale.setScalar(1);
  CL.armed = true; TH.landed = true;
  if (seen) { clydeEnter('take', 'c_land', 0.12); sound.thud(0.9); say('He has it again.'); }
}
function splitHead(A) {                                                // each mesh in two: what the head carries, and the rest
  const head = A.bones.head, headBones = new Set();
  head.traverse((b) => { if (b.isBone) headBones.add(b); });
  A.stumps = new Map();                                                // the body keeps a stand-in for the head's bones, fixed to the neck
  head.traverse((b) => {
    if (!b.isBone) return;
    const s = new THREE.Bone();
    s.position.copy(b.position); s.quaternion.copy(b.quaternion); s.scale.copy(b.scale);
    (A.stumps.get(b.parent) || b.parent).add(s);
    A.stumps.set(b, s);
  });
  for (const o of [...A.skinned]) {
    const g = o.geometry, sk = o.skeleton, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, idx = g.index.array;
    const isHead = sk.bones.map((b) => headBones.has(b)), hw = new Float32Array(si.count);
    for (let v = 0; v < si.count; v++) for (let k = 0; k < 4; k++) if (isHead[si.getComponent(v, k)]) hw[v] += sw.getComponent(v, k);
    const hi = [], bi = [];
    for (let t = 0; t < idx.length; t += 3) (hw[idx[t]] >= 0.5 && hw[idx[t + 1]] >= 0.5 && hw[idx[t + 2]] >= 0.5 ? hi : bi).push(idx[t], idx[t + 1], idx[t + 2]);
    if (!hi.length) continue;
    const part = (ix) => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(ix); return n; };
    const hm = new THREE.SkinnedMesh(part(hi), o.material);
    hm.position.copy(o.position); hm.quaternion.copy(o.quaternion); hm.scale.copy(o.scale);
    hm.castShadow = true; hm.frustumCulled = false; hm.name = o.name + '_head';
    o.parent.add(hm);
    hm.bind(sk, o.bindMatrix);
    const rigid = si.clone(), hb = sk.bones.indexOf(head);              // a body whose neck is shared between head and shoulders (the jam's are): once the head is off, every bit of it goes with the head, or it is drawn out between the two
    for (let v = 0; v < si.count; v++) if (hw[v] >= 0.5) for (let k = 0; k < 4; k++) if (!isHead[si.getComponent(v, k)]) rigid.setComponent(v, k, hb);
    hm.geometry.setAttribute('skinIndex', si); hm.userData.neck = [si, rigid];
    A.meshes.push(hm); A.skinned.push(hm);
    o.geometry = part(bi);
    o.bind(new THREE.Skeleton(sk.bones.map((b) => A.stumps.get(b) || b), sk.boneInverses.map((m) => m.clone())), o.bindMatrix);
  }
}
function silhouettes(A) {                                              // a flat stand-in for every material, for the graphic frames
  for (const o of A.meshes) {
    const m = o.material, cut = !!m.map && (m.alphaTest > 0 || m.transparent);
    const s = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, toneMapped: false, side: m.side, map: cut ? m.map : null, alphaTest: cut ? (m.alphaTest || 0.3) : 0 });
    if (cut) s.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n\tdiffuseColor.a *= texture2D( map, vMapUv ).a;\n#endif'); };
    o.userData.lit = m; o.userData.sil = s;
  }
}

async function boot() {
  const body = (url) => load(url).then((g) => [g, true]).catch(() => load('./vee.glb').then((g) => [g, false]));   // a body that is not there yet: Vee's stands in
  const [a, c, ...bs] = await Promise.all([load('./vee.glb'), PAIR.on ? body('./models/clyde.glb') : null, ...POOL.map(([, url]) => body(url))]);
  her = new Actor(a.scene); hero = her.root;
  REF_Y = her.pelvisY;
  hands = new Hands(her);                                             // measured now, while she stands at rest
  silhouettes(her);
  bs.forEach(([b, own], i) => {                                        // the men: each his own body, hands, cuts on him, spares and state
    const kind = KINDS[POOL[i][0]], A = new Actor(b.scene);
    A.own = own && !!kind.tint;                                        // a body from the jam, his own; not Vee's standing in
    A.headRest = [A.bones.head.position.clone(), A.bones.head.quaternion.clone()];   // where his head sits on his neck, at rest
    A.k = A.pelvisY / REF_Y;
    if (kind.scale) { A.root.scale.setScalar(kind.scale); A.root.updateMatrixWorld(true); }
    const e = { A, F: newF(), hands: new Hands(A), seams: [], spares: [], kind, name: POOL[i][0] };
    dressFoe(A, A.own ? [1, 1, 1] : kind.tint, !A.own); splitHead(A); silhouettes(A);
    A.model.traverse((o) => { if (!A.sword && o.name.toLowerCase().startsWith('sword')) A.sword = o; });
    if (kind.throws && A.sword) A.sword.traverse((o) => { if (o.isMesh && o.material.emissive) { o.material.emissive = new THREE.Color(0x58b6ff); o.material.emissiveIntensity = 1.4; } });   // the licensed carry power in the blade: it is lit, and it is what he throws
    enemies.push(e);
  });
  bind(enemies[0]);
  if (c) {                                                            // Clyde: his own body from the jam when it is there; else Vee's, made broader, stands in
    clyde = new Actor(c[0].scene); clyde.own = c[1]; clyde.multi = true;
    clyde.k = clyde.pelvisY / REF_Y;
    clyde.root.scale.setScalar(clyde.own ? 1.12 : 1.16);               // the jam's Clyde is a slim man in a coat: a little larger here, to be the heavy one of the two
    clyde.root.updateMatrixWorld(true);
    clydeHands = new Hands(clyde);
    dressClyde(clyde); silhouettes(clyde);
  }
  longBlade(hands.sword);
  hands.sword.traverse((o) => { if (o.isMesh) swordGlow.push(o); });   // her blade can be lit when it carries something
  life = new Life(her, hands);                                        // breath, her head, steps that differ, a sword with weight (life.js)
  soft = new Soft(her);                                               // her hair and trouser legs get weight of their own (soft.js)
  for (const o of her.skinned) { soft.wear(o.userData.lit); soft.wear(o.userData.sil); }
  const clipOf = {};
  for (const name of [...HER_CLIPS, ...HIS_CLIPS]) {
    const [g, m] = await Promise.all([load(`./clips/${name}.glb`), fetch(`./clips/${name}.json`).then((r) => r.json())]);
    meta[name] = m;
    clipOf[name] = tidy(g.animations[0], name);
    if (m.stroke) buildStroke(name, m.stroke);
  }
  for (const name of HER_CLIPS) her.add(name, clipOf[name]);
  for (const e of enemies) for (const name of HIS_CLIPS) e.A.add(name, clipOf[name]);
  // Her run and her start, straight from a real person's capture (realclip.js). ?oldrun=1 keeps the first run, to see one beside the other.
  if (!Q.has('oldrun')) {
    let lift;
    for (const name of ['run', 'start', 'stop', 'sprint', 'jump', 'air', 'dash', 'slide', 'walk', 'parry', 'deflect']) {
      const data = await fetch(`./clips/real_${name}.json`).then((r) => r.json());
      for (const d of name === 'stop' ? [data, mirrored(data)] : [data]) {      // the stop begins on the left foot; its mirror, on the right
        const made = realClip(her, hands, d, lift);
        lift = made.lift;
        meta[d.name] = made.meta;
        her.add(d.name, made.clip);
      }
    }
  }
  buildCrescent();
  buildString();
  for (const name of ['run', 'start', 'stop', 'stop_m', 'sprint']) if (meta[name]) findSteps(name);
  // The cuts in the air: each ground cut as it is from the hips up (so its white stroke still lies on the blade), with her legs
  // as they are in a jump, drawn up and then let down. The old build's air string began the same way, on the first cut.
  if (meta.air) for (const [name, from] of [['aircut', 'slash1'], ['aircut2', 'slash2']]) {
    const src = her.actions[from].getClip(), air = her.actions.air.getClip(), LEG = /^(thigh|calf|foot)_[lr]\.quaternion$/;
    const f0 = meta.air.marks.apex * 4, f1 = meta.air.marks.open * 4;
    const tracks = src.tracks.filter((t) => !LEG.test(t.name)).map((t) => t.clone());
    for (const t of air.tracks) if (LEG.test(t.name)) tracks.push(new THREE.QuaternionKeyframeTrack(t.name, [0, src.duration], [...t.values.slice(f0, f0 + 4), ...t.values.slice(f1, f1 + 4)]));
    meta[name] = { ...meta[from], name, air: true };
    her.add(name, new THREE.AnimationClip(name, -1, tracks));
    if (strokes[from]) strokes[name] = strokes[from];
  }
  // The man fights back with what there is: he comes on at a real walk, his cut is her own first cut, and when she is struck she
  // reels as he does when he is cut (both wear the same skeleton, so every clip fits either of them).
  if (meta.walk && meta.parry) {
    for (const e of enemies) { e.A.add('walk', her.actions.walk.getClip()); e.A.add('him_cut', her.actions.slash1.getClip()); }
    meta.him_cut = { ...meta.slash1, name: 'him_cut' };
    her.add('hurt', clipOf.him_recoil1); meta.hurt = { ...meta.him_recoil1, name: 'hurt' };
  }
  if (clyde) {                                                        // he wears her clips (the same skeleton), fitted to his height, and she can kneel as the men do
    for (const name of CLYDE_CLIPS) {                                  // his own moves: none of them hers
      const [gl, m] = await Promise.all([load(`./clips/${name}.glb`), fetch(`./clips/${name}.json`).then((r) => r.json())]);
      meta[name] = m; clyde.add(name, tidy(gl.animations[0], name));
    }
    let liftC;
    for (const name of ['c_walk', 'c_shuffle']) {                      // and his gaits, from a real man's strides (realclip.js), his hands kept on the gun
      const made = realClip(clyde, clydeHands, await fetch(`./clips/real_${name}.json`).then((r) => r.json()), liftC);
      liftC = made.lift; meta[name] = made.meta; clyde.add(name, made.clip);
    }
    her.add('kneel', clipOf.him_kneel); meta.kneel = { ...meta.him_kneel, name: 'kneel' };
    bulk(clyde);                                                      // after his gaits are fitted: fitting puts a body back as it was made
    for (const n of ['c_blast', 'c_blast_d', 'c_swing', 'c_swing_d', 'c_air', 'c_air_d', 'c_land', 'c_plunge']) dirTab[n] = dirTable(n);   // (read once: in a blow the slab goes by the clip itself, not by a pose still changing over)
    yawTab.c_blast_d = yawsOf(dirTab.c_blast_d);
  }
  document.getElementById('load').remove();
  enter('idle', 0);
  for (const e of enemies) { bind(e); foeEnter('idle', 'him_idle', 0); retire(); }   // nobody yet: the first wave comes with the first step
  if (clyde) {
    PAIR.life = TUNE.lifeMax;
    TUNE.foeGuards = true;                                              // the ones who guard do (G turns it off): she has to parry them or get behind them; his blast breaks a guard
    clyde.enter('c_idle', 0); clyde.root.position.set(-3, 0, 5.5);
  }
  const solo = Q.get('play');
  if (solo || Q.get('sheet')) { wave = 0; spawn(enemies[0], 0, 1); foe.root.position.set(4, 0, 0); F.yaw = Math.PI; }
  if (solo) (solo.startsWith('him_') ? foe : her).enter(solo, 0);
  renderer.setAnimationLoop(frame);
}

function enter(name, fade) {
  if (S.state === 'fall' && !S.air && S.y > 0.02) { S.air = true; S.vy = 0; }   // knocked out of the falling cut's hop: she drops from where she was
  her.enter(name, fade);
  S.state = name; S.t = 0; S.hitDone = false; S.whooshed = false; S.buffered = null; S.hitN = 0; S.spin = 0; S.hopped = false;
}
const frameOf = (name, t) => Math.floor(t * meta[name].fps + 1e-4) + 1;        // the clip's frame, counting from 1 as the move files do
const timeOfMark = (name, mark, plus = 0) => (meta[name].marks[mark] - 1) / meta[name].fps + plus;
function showStroke() {                                                // a clip has one stroke, or several (the flurry: one for each of its cuts)
  for (const n in strokes) for (const st of [].concat(strokes[n])) st.shapes.forEach((s) => (s.visible = false));
  for (const st of [].concat(strokes[her.cur] || [])) {               // each: its shapes, a film frame (1/24 s) apiece, from its hit
    const k = Math.floor((her.curT - (st.frame - 1) / meta[her.cur].fps) * HELD + 1e-4);
    if (k >= 0 && k < st.shapes.length) st.shapes[k].visible = true;
  }
}

// --- the run's answer: where each foot comes down, the drive off a stand, the lean ---------------------------------------------------
const stepsOf = {};                                                  // clip: [[time in the clip, that foot's bone]], read from the clip itself
function findSteps(name) {
  const m = meta[name], n = m.frames - 1, h = { foot_l: [], foot_r: [] }, steps = (stepsOf[name] = []);
  if (m.contact) {                                                   // a real capture says when each foot comes down
    for (const s of ['l', 'r']) for (let i = 1; i < m.contact[s].length; i++) if (m.contact[s][i] && !m.contact[s][i - 1]) steps.push([i / m.fps, her.bones['foot_' + s]]);
    return steps.sort((a, b) => a[0] - b[0]);
  }
  for (const k in her.actions) her.actions[k].setEffectiveWeight(0);
  her.actions[name].setEffectiveWeight(1);
  for (let i = 0; i < n; i++) {
    her.actions[name].time = i / m.fps;
    her.mixer.update(0);
    her.root.updateMatrixWorld(true);
    for (const f in h) h[f].push(her.bones[f].getWorldPosition(new THREE.Vector3()).y);
  }
  for (const f in h) {                                               // a foot is down from the frame its ankle comes within 2.5 cm of its lowest
    const lo = Math.min(...h[f]) + 0.025;
    let last = -99;
    for (let i = 0; i < n; i++) if (h[f][i] <= lo && h[f][(i + n - 1) % n] > lo && i - last > 12) { steps.push([i / m.fps, her.bones[f]]); last = i; }
  }
  steps.sort((a, b) => a[0] - b[0]);
}
function nextFoot() {                                                // which of her feet comes down next in the run
  const st = stepsOf.run, dur = (meta.run.frames - 1) / meta.run.fps, t = her.cur === 'run' ? her.curT % dur : 0;
  const nx = st.find((s) => s[0] > t) || st[0];
  return nx[1] === her.bones.foot_l ? 'l' : 'r';
}
function footfall(bone) {
  const k = Math.min(1.2, S.vel.length() / TUNE.runSpeed);
  puff(world(bone).setY(0), 0.3 * k, 0.1);
  sound.step(k, S.sprint);
  life.onStep();
}
function pushOff(fade = 0.09) {                                       // into the run: on a foot that has just come down, with a burst of speed
  enter('run', meta.start ? Math.max(fade, 0.13) : fade);
  if (meta.start) her.cur = 'start';                                  // a real person's first steps from a stand; the run takes over where they end
  her.curT = meta.start ? 0 : stepsOf.run.length ? stepsOf.run[0][0] : 0;
  S.burst = TUNE.burstTime; S.pivot = 0; S.idleFor = 0;
  sound.push(1);
  puff(hero.position.clone().addScaledVector(fwd(), -0.25), 0.9); puff(hero.position, 0.6);
}
function leanStep(dt) {                                               // forward with her speed and when she drives off, back when she slows, into a turn
  const v = S.vel.dot(fwd()), run = S.state === 'run', d = Math.max(dt, 1e-3);
  const acc = (v - S.speedWas) / d, rate = Math.atan2(Math.sin(S.yaw - S.yawWas), Math.cos(S.yaw - S.yawWas)) / d;
  S.speedWas = v; S.yawWas = S.yaw;
  const pitch = run || (S.state === 'stop' && meta.stop.real) ? (meta.run.real ? Math.max(-0.08, Math.min(0.09, acc * 0.005)) : 0.08 * Math.max(0, v) / TUNE.runSpeed + Math.max(-0.1, Math.min(0.2, acc * 0.012))) : 0;   // a real run, and a real start, have their own lean
  const roll = run ? Math.max(-0.3, Math.min(0.3, -rate * v * 0.012)) : 0;
  const lean = pitch + (S.state === 'dash' ? 0.2 : 0) + (S.sprint && run ? 0.05 + 0.12 * S.charge : 0) + (S.air && S.vy < 0 && S.state === 'jump' && !S.flip ? -0.3 : 0);   // a dash and a coiling rush lean further
  S.pitchV += (121 * (lean - S.pitch) - 11 * S.pitchV) * d; S.pitch += S.pitchV * d;      // on springs, so she swings a little past and settles
  S.rollV += (100 * (roll - S.roll) - 10 * S.rollV) * d; S.roll += S.rollV * d;
  S.speedK += (Math.min(2.6, S.vel.length() / TUNE.runSpeed) - S.speedK) * Math.min(1, 4 * dt);
}
// Her free hand by what she is doing; it closes on the handle by itself when it comes to it (hands.js). His sword hand opens when the sword is beaten out of it.
const FREE_HAND = { idle: 'relax', run: 'cup', start: 'cup', sprint: 'cup', jump: 'splay', air: 'splay', aircut: 'cup', aircut2: 'cup', parry: 'cup', deflect: 'cup', hurt: 'splay', dash: 'cup', slide: 'splay', stop_m: 'splay', stop: 'splay', backstep: 'splay', slash1: 'cup', slash2: 'cup', flurry: 'cup', thrust: 'cup', wheel: 'cup', fall: 'cup', kill: 'relax' };
function handStep(dt) {
  hands.oneHand = ['run', 'stop', 'backstep', 'jump', 'land', 'dash', 'slide'].includes(S.state);   // a real run brings her hands near each other; that is not a two-handed hold
  hands.update(dt, FREE_HAND[her.cur] || 'relax');
  for (const e of enemies) if (e.F.state !== 'gone') e.hands.update(dt, 'relax', e.F.sw || e.F.state === 'dead' || e.F.state === 'out' ? 'relax' : null);
  if (clydeHands) { clydeHands.after = () => gunStep(dt, S.hitstop > 0 ? 0 : dt); clydeHands.oneHand = !CL.armed || ['throw', 'punch'].includes(CL.state) || (clyde.mode === 'lie' && Math.abs(clyde.beta ?? 0) > 1.15) || clyde.cur === 'c_dash' || (clyde.cur === 'c_air_d' && clyde.curT < 0.3); clydeHands.update(dt, CL.armed ? 'cup' : 'cup'); }
}
let spineWas = null;                                                // the spine as the clip left it: the player only rewrites a bone when the clip moves it
function leanUndo() { if (spineWas) { her.bones.spine_01.quaternion.copy(spineWas); spineWas = null; } }
function leanPose() {                                                 // part on the whole body, the rest in the spine, so the feet stay near the floor
  const fl = -S.flip, mid = 0.95;                                     // a flip turns her about her middle, not about her feet
  her.model.rotation.set(S.roll * 0.55, S.spin, -S.pitch * 0.35 + fl);
  her.model.position.set(mid * Math.sin(fl), mid * (1 - Math.cos(fl)), 0);
  if (S.spin) { const pz = -0.17, c = Math.cos(S.spin), s = Math.sin(S.spin); her.model.position.x -= s * pz; her.model.position.z += pz - c * pz; }   // the wheel: about her left foot, the one her weight is on
  if (Math.abs(S.roll) + Math.abs(S.pitch) < 1e-4) return;
  const sp = her.bones.spine_01;
  spineWas = sp.quaternion.clone();
  const r = new THREE.Vector3(Math.sin(S.yaw), 0, Math.cos(S.yaw));
  const R = new THREE.Quaternion().setFromAxisAngle(fwd(), S.roll * 0.45).multiply(new THREE.Quaternion().setFromAxisAngle(r, -S.pitch * 0.65));
  const pq = sp.parent.getWorldQuaternion(new THREE.Quaternion());
  sp.quaternion.premultiply(pq.clone().invert().multiply(R).multiply(pq));
}

// --- input -----------------------------------------------------------------------------------------------------------------
const keys = new Set(), pressed = new Set();
addEventListener('keydown', (e) => { sound.start(); if (!e.repeat) pressed.add(e.code); keys.add(e.code); });
addEventListener('keyup', (e) => keys.delete(e.code));
// The mouse: grabbed where the browser allows it (left button cuts, moving looks). Where it does not (the app's own pane),
// hold the right button and drag to look; the left button still cuts.
let dragging = false;
const locked = () => document.pointerLockElement === renderer.domElement;
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.domElement.addEventListener('mousedown', (e) => {
  sound.start();
  if (e.button === 2) { if (locked()) pressed.add('Parry'); else dragging = true; return; }   // the right button parries where the mouse is held by the page; where it is not, it looks (K parries)
  if (e.button !== 0) return;
  if (locked() || S.noLock) pressed.add('Attack');
  else Promise.resolve(renderer.domElement.requestPointerLock?.()).then(() => { if (!locked()) S.noLock = true; }).catch(() => { S.noLock = true; pressed.add('Attack'); });
});
addEventListener('mouseup', (e) => { if (e.button === 2) dragging = false; });
addEventListener('mousemove', (e) => {
  if (!locked() && !dragging) return;
  S.camYaw -= e.movementX * 0.0026;
  S.camPitch = Math.min(1.2, Math.max(-0.3, S.camPitch + e.movementY * 0.0022));
});
const padWas = {};
function readInput(dt) {
  let x = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), y = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
  let attack = pressed.has('Attack') || pressed.has('KeyJ'), back = pressed.has('ShiftLeft') || pressed.has('ShiftRight');
  const jumpKey = pressed.has('Space'), slideKey = pressed.has('KeyC'), parryKey = pressed.has('KeyK') || pressed.has('Parry');   // read now: the presses are cleared before this function ends
  const look = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);          // the arrow keys also turn the camera
  S.camYaw -= look * 2.4 * dt;
  S.camPitch = Math.min(1.2, Math.max(-0.3, S.camPitch + ((keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)) * 1.4 * dt));
  const pad = navigator.getGamepads?.().find((p) => p);
  let padJump = false, padSlide = false, padParry = false, padCross = false;
  const crossKey = pressed.has('KeyV'), digKey = pressed.has('KeyE'), hurlKey = pressed.has('KeyQ');
  let padDig = false, padHurl = false;
  if (pad) {
    padCross = !!pad.buttons[3]?.pressed && !padWas[3]; padWas[3] = !!pad.buttons[3]?.pressed;
    padDig = !!pad.buttons[4]?.pressed && !padWas[4]; padWas[4] = !!pad.buttons[4]?.pressed;      // LB
    padHurl = !!pad.buttons[6]?.pressed && !padWas[6]; padWas[6] = !!pad.buttons[6]?.pressed;    // LT
    const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v);
    x += dz(pad.axes[0]); y -= dz(pad.axes[1]);
    S.camYaw -= dz(pad.axes[2]) * 2.6 * dt;
    S.camPitch = Math.min(1.2, Math.max(-0.3, S.camPitch + dz(pad.axes[3]) * 1.8 * dt));
    const edge = (i) => { const d = pad.buttons[i]?.pressed, e = d && !padWas[i]; padWas[i] = d; return e; };
    const a = edge(2), b = edge(7);
    padJump = edge(0); padSlide = edge(1); padParry = edge(5);
    if (a || b) sound.start();
    attack = a || attack; back = b || back;
  }
  if (pressed.has('KeyT')) S.stepped = !S.stepped;
  if (pressed.has('KeyF')) S.flashes = !S.flashes;
  if (pressed.has('KeyM')) sound.mute(!sound.muted);
  if (pressed.has('KeyH')) TUNE.foeFights = !TUNE.foeFights;         // he fights back, or only stands there (to try cuts on a still man)
  if (pressed.has('KeyB')) { TUNE.foeHp = TUNE.foeHp > 30 ? 24 : 90; F.hp = TUNE.foeHp; }   // how much he takes: the whole string, or two cuts as it was
  if (pressed.has('KeyG')) TUNE.foeGuards = !TUNE.foeGuards;         // he guards his front, as the old build's men do: parry him or get round him
  if (pressed.has('KeyN')) sound.set = sound.set === 'fal' ? 'made' : 'fal';   // the two sets of sounds, to hear one beside the other
  if (pressed.has('KeyR')) { if (PAIR.on) pairReset(); else { resetHer(); restart(); } }
  pressed.clear();
  const f = new THREE.Vector3(Math.cos(S.camYaw), 0, -Math.sin(S.camYaw)), r = new THREE.Vector3(Math.sin(S.camYaw), 0, Math.cos(S.camYaw));
  S.move.copy(f).multiplyScalar(y).addScaledVector(r, x);
  if (S.move.lengthSq() > 1) S.move.normalize();
  return { attack, back, jump: jumpKey || padJump, jumpHeld: keys.has('Space') || !!pad?.buttons[0]?.pressed, slide: slideKey || padSlide, parry: parryKey || padParry,
    dashHeld: keys.has('ShiftLeft') || keys.has('ShiftRight') || !!pad?.buttons[7]?.pressed,
    cross: crossKey || padCross, guard: keys.has('KeyK') || !!pad?.buttons[5]?.pressed, dig: digKey || padDig, hurl: hurlKey || padHurl };
}
function resetHer() {
  Object.assign(S, { y: 0, vy: 0, air: false, sprint: false, charge: 0, shiftT: 0, rushV: 0, jump: null, dash: null, cool: 0, slideCool: 0, flip: 0, cutV: 0, pre: 0, hang: 0, airCuts: 0, parryWin: 0, parryRust: 0, caught: false, parries: 0, hurts: 0 });
  hero.position.set(0, 0, 0); S.yaw = 0; S.camYaw = 0; S.vel.set(0, 0, 0); S.kill = null; S.pivot = 0; S.burst = 0; S.camAt.copy(hero.position);
  enter('idle', 0.1);
}

// --- the game ------------------------------------------------------------------------------------------------------------------
const dirOf = (yaw) => new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
const yawOf = (d) => Math.atan2(-d.z, d.x);
const fwd = () => dirOf(S.yaw);
const turn = (from, want, most) => { const d = Math.atan2(Math.sin(want - from), Math.cos(want - from)); return from + Math.sign(d) * Math.min(Math.abs(d), most); };
const toFoe = () => foe.root.position.clone().sub(hero.position).setY(0);
const world = (bone) => bone.getWorldPosition(new THREE.Vector3());
const canKill = () => ((F.state === 'recoil2' && F.sw) || F.state === 'fall' || F.state === 'kneel') && toFoe().length() < TUNE.killRange;   // (the pair's first test locked this to men Clyde had put down; played twice 2026-11-19 and taken out: "why can't Vee just slice his head off while she's at it")
const lead = () => (PAIR.on && PAIR.who === 'clyde' ? clyde.root : hero);                           // the body in your hands
const toFoeFrom = (root) => foe.root.position.clone().sub(root.position).setY(0);
const say = (text) => { PAIR.note = text; PAIR.noteT = 3; };
const gone = () => F.state === 'dead' || F.state === 'out' || F.state === 'gone';                                              // killed, or worn out and lying there

function foeEnter(state, clip, fade) { F.state = state; F.t = 0; foe.enter(clip, fade); }
function startCut(name, fade = 0.04, pre = 0) {
  if (canKill() && !S.air) return startKill();
  const from = S.state, v = S.vel.length(), to = toFoe(), C = CUTS[name];   // a cut faces him when he is close (and from further off, the faster she comes), else where she is pushed
  const near = F.state !== 'dead' && to.length() < 4.5 + 0.25 * v, tHit = timeOfMark(name, (meta[name].play.hits || ['hit'])[0]);
  if (near) S.yaw = yawOf(to);
  else if (S.move.lengthSq() > 0.04) S.yaw = yawOf(S.move);
  S.cutV = from === 'run' || from === 'dash' || from === 'slide' ? Math.min(TUNE.cutCarry, v) : 0;   // the speed she comes in with goes into the cut (the old build's dash cut and slide cut: "carry")
  S.cutHold = near && S.cutV > 0;                                     // with him ahead she keeps that speed right up to the cut, so she arrives on him and not short of him
  S.stepD = C.free ?? TUNE.lunge; S.home = 0;                         // how far she steps in before it lands, with nobody ahead of her
  if (CUTS[from] && near) {                                           // the next cut of a string, when he has been driven out of its reach: she goes in after him
    if (C.most) {                                                     // the new cuts: she closes on him as the cut comes, as far as it takes (he may still be sliding back)
      S.home = C.most;
      if (tHit < 0.08 && to.length() - (C.close ?? 1.5) > 0.15) pre = Math.max(pre, 0.05);   // one that lands at once waits a moment for her to get there
    } else if (tHit < 0.08) {                                         // cut two: she darts in first (a string that already reaches is left exactly as it was)
      const short = to.length() - 0.17 - (TUNE.reach - 0.02);
      if (short > 0 && short < 0.8) { pre = Math.max(pre, 0.05); S.cutV = (short + 0.3) / 0.05; S.cutHold = true; }
    }
  }
  S.sprint = false; S.pre = pre; S.flip = 0;
  if (S.cutV > 3) sound.skid(0.6);
  enter(name, fade);
}
function hit(name = S.state, k = 0, force = false, only = null) {     // a cut of hers arriving (k: which, in a cut of several): it meets every man in its way. True when it landed on any. only: one man (the crossing's line)
  const was = cur;
  let any = false;
  const got = [];
  for (const e of only ? [only] : enemies) { if (e.F.state === 'gone') continue; bind(e); if (hitOne(name, k, force)) { any = true; got.push(e); } }
  if (S.charged && got.length) {                                       // power she turned rides this cut: it jumps to every other man near the one it met
    S.charged = false;
    const at0 = world(got[0].A.bones.spine_03);
    for (const e of enemies) {
      if (got.includes(e) || e.F.sw || e.F.downBy || !['idle', 'recoil1', 'recoil2', 'pierced', 'walk', 'wind', 'follow', 'stagger'].includes(e.F.state)) continue;   // men on their feet
      if (e.A.root.position.distanceTo(got[0].A.root.position) > TUNE.arcReach) continue;
      bind(e);
      if (hitOne(name, k, 'arc')) arcTo(at0, world(e.A.bones.spine_03));
    }
    sound.clash(); S.shake = Math.max(S.shake, 0.3);
  }
  bind(was);
  return any;
}
function hitOne(name, k, force) {                                      // the cut on the man now bound. force: she cut through him on her way (the crossing); 'arc': power off her blade reached him (a guard does not turn it)
  const C = CUTS[name] || CUTS.slash1, to = toFoe(), d = to.length();
  to.normalize();
  if (PAIR.on && F.downBy === 'vee' && ['recoil2', 'fall', 'kneel'].includes(F.state)) return cutDowned(C, to, d, force);   // the pair: her cuts keep landing on a man she has cut down; they cannot end him
  if (PAIR.on && F.downBy === 'clyde' && ['fall', 'kneel'].includes(F.state)) {   // and any cut of hers that reaches a man he threw down ends him (from the air too, where the kill's own sequence cannot begin)
    if (!force && (d > (C.reach ?? TUNE.reach) + 0.3 || (!C.round && to.dot(fwd()) < 0.3))) return false;
    finishByVee();
    return true;
  }
  if (F.sw || !['idle', 'recoil1', 'recoil2', 'pierced', 'walk', 'wind', 'follow', 'stagger'].includes(F.state)) {
    if (PAIR.on && !gone() && d < (C.reach ?? TUNE.reach) && to.dot(fwd()) > 0.3) PAIR.unanswered++;      // a press that reached him and did nothing: the review counts these, and there should be none
    return false;
  }
  if (!force && (d > (C.reach ?? TUNE.reach) || (!C.round && to.dot(fwd()) < 0.3))) return false;
  if (force !== 'arc' && TUNE.foeGuards && K().guards && (F.state === 'idle' || F.state === 'walk') && to.dot(dirOf(F.yaw)) < -0.25) {   // he guards his front: her cut is thrown off, and his answer is coming
    S.hitstop = 0.06; S.shake = 0.12; S.spark = { t: 0.08, at: foe.sword.localToWorld(new THREE.Vector3(0, 0, -0.4)) };
    sound.clash();
    enter('deflect', 0.03); S.vel.copy(to).multiplyScalar(-2.4);
    F.cool = Math.min(F.cool, 0.15);
    return false;
  }
  F.hp -= F.state === 'stagger' ? 999 : C.dmg;                        // reeling from a parry he is open: one cut is enough
  const down = F.hp <= 0, stop = C.stop ?? 1, right = new THREE.Vector3(Math.sin(S.yaw), 0, Math.cos(S.yaw));
  const hard = !!K().armour && !down && F.state !== 'stagger';        // a body driven too hard: a cut that does not put him down does not stop his swing
  if (!hard) { F.atk = null; F.glint = 0; F.cool = Math.max(F.cool, 0.45); }   // and it is a moment before he can think of cutting back
  S.hitstop = Math.min(0.2, TUNE.hitstop * stop * (down ? 1.4 : 1)); S.shake = Math.max(C.shake ?? 0.13, down ? 0.2 : 0); S.fovKick = stop < 0.5 ? 0.35 : 1;
  if (!hard) F.yaw = yawOf(to.clone().negate());                      // he takes it facing her
  F.vel.copy(to).multiplyScalar((C.push ?? (down ? 6.5 : 5)) * (hard ? 0.15 : 1));   // and is driven back on his feet
  if (name === 'wheel') F.vel.addScaledVector(right, 2.5);            // (the wheel carries him round with it)
  const way = name === 'slash1' ? -1 : name === 'slash2' || name === 'wheel' ? 1 : name === 'flurry' ? [-1, 1, 1, -1, 1][k] : 0;   // the way the blade was going across him, by her right
  const at = world(foe.bones.spine_03), side = right.clone().multiplyScalar(way || (Math.random() < 0.5 ? -1 : 1));
  S.spark = { t: 0.075, at };
  bleed(at, C.blood ?? (down ? 46 : 26), side.clone().multiplyScalar(way ? 1 : 0.3).add(to.clone().multiplyScalar(0.5)), 3.2, 0.7, 0.5);
  if (name === 'thrust') bleed(at.clone().addScaledVector(to, 0.2), 44, to, 6.5, 0.2, 0.22);   // the point comes out of his back: a line of it on the floor behind him
  if (name === 'thrust') { sound.stab(1.1); sound.hit(0.5); } else sound.hit((C.loud ?? 1) * (down ? 1.2 : 1));
  if (stop >= 1) sound.skid();
  if (PAIR.on) addSeam(at, to, way);                                  // her cut stays on him as a white line
  if (down) {                                                         // the cut that finishes him: his sword goes, and he goes down
    F.downBy = 'vee';
    F.hits = 2; dropSword(to, side);
    if (name === 'fall') foeEnter('fall', 'him_fall', 0.04); else foeEnter('recoil2', 'him_recoil2', F.state === 'recoil2' ? 0 : 0.02);
  } else if (hard) F.hits = 1;                                        // he takes it and comes on
  else if (name === 'thrust') foeEnter('pierced', 'him_pierced', 0.02);
  else {                                                              // thrown the way the blade went; a cut of the flurry, the other way from the last
    const r = name === 'slash1' ? 'recoil1' : name === 'slash2' || name === 'wheel' ? 'recoil2' : F.state === 'recoil1' ? 'recoil2' : 'recoil1';
    F.hits = 1; foeEnter(r, 'him_' + r, F.state === r ? 0 : 0.02);
  }
  return true;
}
// The falling cut comes down whether or not he is under it: dust thrown up along its line, and the floor scored where it ended.
const scars = [];
function slam() {
  const f = fwd(), at = hero.position.clone().setY(0);
  for (let k = 0; k < 7; k++) puff(at.clone().addScaledVector(f, 0.5 + 0.3 * k).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5)), 0.9, 0.6);
  sound.slam();
  const g = new THREE.BufferGeometry();                               // a long thin wedge: a hand wide where the blade met the floor, to nothing
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.022, 0, 0, 0.022, 2.1, 0, 0], 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x1c1310, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  m.position.copy(at).addScaledVector(f, 1.25).setY(0.006); m.rotation.y = S.yaw;
  ground.add(m); scars.push({ m, t: 0 });
  if (scars.length > 6) ground.remove(scars.shift().m);
}
function scarStep(dt) {
  for (const s of scars) { s.t += dt; s.m.material.opacity = 0.85 * Math.max(0, Math.min(1, (14 - s.t) / 3)); }
  while (scars.length && scars[0].t > 14) ground.remove(scars.shift().m);
}
function startKill() {
  const dir = toFoe().negate().normalize();                           // from him to her
  S.kill = { dir, from: hero.position.clone(), struck: false, film: 0, released: false, tRel: 0, seed: 1 + Math.floor(Math.random() * 9999), look: '', e: cur };
  S.yaw = yawOf(dir.clone().negate());
  enter('kill', 0.06);
  F.t = 0;
  sound.coil();
}
function release() {                                                  // the world comes back, and what was done to him shows
  S.kills++;
  foeEnter('dead', 'him_death', 0);
  F.bled = 0; F.thuds = [[0.62, 1], [0.95, 0.6]];
  sound.release();
  if (PAIR.on) gain();                                                // the pair: any finish gives Life back, whoever makes it
}

// --- the rest of her movement: sprint and rush, jump and double jump, dash, knee slide --------------------------------------
// The rules and numbers are the old build's (js/movement.js), with speeds brought down to this page's run (4.4 m/s where the
// old run was 7.2). What moves her body: real strides where a person can do the thing (the sprint; the sink, drive, flight
// and landing of a jump), and one held pose where nobody can (a dash that glides; a knee slide that goes on for metres).
function intoRun(fade) {                                              // straight into the run or the sprint, already at speed
  enter('run', fade);
  if (S.sprint) her.cur = 'sprint';
  her.curT = 0; S.pivot = 0; S.idleFor = 0;
}
function beginStop(v) {
  S.sprint = false; S.rushV = 0;
  S.stopV = v; sound.skid(0.4);
  const foot = nextFoot();
  enter('stop', 0.12);
  her.cur = foot === 'r' ? 'stop' : 'stop_m';
  S.stopRate = Math.max(1.3, Math.min(2.2, v / meta.stop.play.nat[0]));
}
function startJump() {                                                // Space down: she sinks; she leaves when it is let go (held, the jump is charged)
  const running = S.vel.length() > 2.2 || S.move.lengthSq() > 0.04;   // at a run, or with a direction held, there is no sinking: one last step and a drive off one foot
  S.jump = { phase: running ? 'launch' : 'coil', run: running, hold: 0, c: 0, v0: 0, ct: 0, t: 0, f: meta.air.marks.takeoff };
  enter('jump', 0.07);
  if (running) { her.cur = 'air'; her.curT = 0; }
}
function takeoff(v, keep) {
  const J = S.jump || (S.jump = { c: 0 });
  J.phase = 'air'; J.v0 = v; J.second = false;
  J.flip = keep ? 0 : null;                                           // the second jump is a flip (the user: "should be a flip ... not just a secondary vertical elevation")
  if (!keep) J.f = meta.air.marks.takeoff; else if (J.f == null) J.f = meta.air.marks.apex;
  if (her.cur !== 'air') { her.enter('air', 0.12); her.curT = J.f / meta.air.fps; }   // every flight is the running jump's: knees up at the top, legs let down
  S.air = true; S.vy = v;
  if (!keep) { S.airJumps = 0; S.airDash = 0; S.airCuts = 0; S.flip = 0; }
  if (keep) sound.airJump(); else sound.jump();
  puff(hero.position, 0.9); puff(hero.position.clone().addScaledVector(fwd(), -0.2), 0.7);
}
function land() {
  sound.land(Math.min(1.3, 0.5 - S.vy / 20));                         // harder the faster she came down
  S.y = 0; S.air = false; S.vy = 0;
  for (let k = 0; k < 4; k++) puff(hero.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6)), 0.8);
  S.flip = 0; S.airCuts = 0; S.hang = 0;
  if (S.jump) S.jump.flip = null;
  if (S.state === 'aircut') {                                         // she comes down in the middle of a cut: it is finished on the ground, from where it had got to
    const g = her.cur === 'aircut2' ? 'slash2' : 'slash1', t = her.curT;
    her.enter(g, 0.08); her.curT = t; S.state = g; S.pre = 0; S.hitN = S.hitDone ? 1 : 0; S.stepD = 0;
    S.cutV = Math.min(TUNE.cutCarry, S.vel.length()); S.cutHold = F.state !== 'dead' && toFoe().length() < 5;   // and what she was moving at in the air goes into it
    return;
  }
  if (S.state !== 'jump') return;
  if (S.move.lengthSq() > 0.04 && S.vel.length() > 2) return intoRun(0.16);   // she lands running
  her.enter('jump', 0.07); her.curT = meta.jump.marks.land / meta.jump.fps;   // or soaks it up and stands, as he did
  S.state = 'land'; S.t = 0; S.sprint = false;
}
function startDash() {
  S.flip = 0; if (S.jump) S.jump.flip = null;
  const dir = S.move.lengthSq() > 0.04 ? S.move.clone().normalize() : fwd();
  S.dash = { t: 0, dir, pre: S.vel.length(), air: S.air };
  S.yaw = yawOf(dir); S.cool = TUNE.dashCool + TUNE.dashTime; S.vy = 0;
  enter('dash', 0.045);
  sound.dash();
  for (let k = 0; k < 3; k++) puff(hero.position.clone().addScaledVector(dir, -0.2 * k), 0.8);
}
function fallAgain(fade, frame) {                                     // back to plain falling, from a dash or a cut in the air
  enter('jump', fade); her.cur = 'air';
  if (!S.jump) S.jump = { c: 0 };
  Object.assign(S.jump, { phase: 'air', v0: TUNE.jumpV, f: frame, flip: null });
  her.curT = frame / meta.air.fps;
}
function startAirCut() {                                              // a cut in the air: the first, then the second (the old build's air string has four; these two are what exists)
  S.airCuts++;
  const to = toFoe();
  if (to.length() < 4.5 && F.state !== 'dead') S.yaw = yawOf(to); else if (S.move.lengthSq() > 0.04) S.yaw = yawOf(S.move);
  S.flip = 0; if (S.jump) S.jump.flip = null;
  S.hang = 0; S.cutV = 0; S.pre = 0;
  enter('aircut', 0.06);
  if (S.airCuts % 2 === 0) her.cur = 'aircut2';
}
function startSlide() {
  const v = S.vel.length();
  S.vel.setLength(S.slideCool > 0 ? v : Math.max(v, Math.min(TUNE.slideCap, v + TUNE.slideBoost)));
  S.slideCool = 2; S.sprintWas = S.sprint;
  enter('slide', 0.12);
  sound.skid(1);
}
function moreMoves(dt, input, moving) {                               // true when she is in one of these and it has been dealt with
  const mk = meta.jump.marks, fps = meta.jump.fps, ma = meta.air.marks, clamp = (x) => Math.max(0, Math.min(1, x));
  if (S.state === 'jump') {
    const J = S.jump;
    if (J.phase === 'coil') {                                         // sinking: a little for a tap, all the way for a full charge
      J.hold += dt;
      J.c = clamp((J.hold - 0.2) / 0.6);
      J.ct += ((0.4 + 0.6 * J.c) * mk.deep / fps - J.ct) * Math.min(1, 16 * dt);
      her.curT = J.ct;
      if (!S.sprint) S.vel.multiplyScalar(Math.max(0, 1 - 12 * dt));   // planted, unless she is sprinting
      if (!input.jumpHeld) { J.phase = 'launch'; J.t = 0; }
    } else if (J.phase === 'launch') {                                // the drive up: his, done in a twentieth of the time
      J.t += dt;
      const u = Math.min(1, J.t / (J.run ? TUNE.jumpLaunch : 0.016));   // from a stand she has already sunk: she leaves on the next picture
      her.curT = J.run ? u * ma.takeoff / fps : J.ct + (mk.takeoff / fps - J.ct) * u * u;   // at a run: his last step and drive
      if (u >= 1) takeoff(TUNE.jumpV * (1 + 0.35 * J.c) * (S.sprint ? 1.15 : 1));
    } else {                                                          // in the air
      if (moving) {                                                   // she can steer, never faster than she was going
        const cap = Math.max(S.vel.length(), 0.85 * TUNE.runSpeed);
        S.vel.addScaledVector(S.move, TUNE.airAccel * dt);
        if (S.vel.length() > cap) S.vel.setLength(cap);
        if (S.vel.lengthSq() > 1) S.yaw = turn(S.yaw, yawOf(S.vel), 9 * dt);
      }
      if (input.jump && S.airJumps < 1) {                             // the second jump: straight up off nothing, and round to where the stick points
        S.airJumps++;
        if (moving) S.vel.copy(S.move).setLength(Math.max(S.vel.length(), 0.9 * TUNE.runSpeed));   // she comes round to it in the air; she is not snapped round
        takeoff(TUNE.doubleV, true);
      }
      if (input.back && S.airDash < 1 && S.cool <= 0) { S.airDash++; startDash(); return true; }
      if (input.attack && S.airCuts < 2 && meta.aircut) { startAirCut(); return true; }
      // which moment of his flight she is in goes by how fast she is rising or falling, so any height of jump fits
      if (J.flip != null) {                                           // the flip: knees drawn up, once round forward, done by the top of the jump
        J.flip += dt;
        const u = clamp(J.flip / TUNE.flipTime);
        S.flip = 2 * Math.PI * u * u * (3 - 2 * u);
        if (u >= 1) { J.flip = null; S.flip = 0; }
      }
      // Falling: first she opens out of the fold; she only reaches for the floor in the last sixth of a second before it, however
      // far she has to fall. (Going by her speed alone, a long fall was spent held in the reach, bent over like a bow.)
      const gFall = TUNE.gravity * 1.3, toFloor = S.vy >= 0 ? 9 : (S.vy + Math.sqrt(S.vy * S.vy + 2 * gFall * Math.max(0, S.y))) / gFall;
      const open = ma.apex + ((ma.open ?? ma.apex + 7) - ma.apex) * clamp(-S.vy / (0.5 * TUNE.jumpV)), reach = clamp(1 - toFloor / 0.17);
      const f = J.flip != null ? ma.apex
        : S.vy > 0 ? ma.takeoff + (ma.apex - ma.takeoff) * clamp(1 - S.vy / J.v0) : open + (ma.land - 2 - open) * reach * reach * (3 - 2 * reach);
      J.f += (f - J.f) * Math.min(1, 16 * dt);
      her.curT = J.f / fps;
    }
    return true;
  }
  if (S.state === 'aircut') {
    const name = her.cur, mm = meta[name], tHit = timeOfMark(name, 'hit'), tCancel = timeOfMark(name, 'arrive', mm.play.cancel_after_arrive ?? 0.08), tRec = timeOfMark(name, 'recover');
    if (input.attack) S.buffered = 'cut';
    S.vel.multiplyScalar(Math.max(0, 1 - 2.5 * dt));
    S.hang = Math.max(0, S.hang - dt);
    if (!S.whooshed && S.t >= tHit - 0.05) { S.whooshed = true; sound.whoosh(name === 'aircut2' ? 1.15 : 1); }
    if (!S.hitDone && S.t >= tHit) {                                  // a cut that lands holds her where she is; a miss falls (the old build's rule)
      S.hitDone = true;
      if (S.y < TUNE.airReach && hit(name === 'aircut2' ? 'slash2' : 'slash1')) { S.hang = 0.45; S.vy = Math.max(S.vy, 0.15); }
    }
    if (S.t >= tCancel) {
      if (input.jump && S.airJumps < 1) {                             // out of it: the flip, a dash, or the next cut
        S.airJumps++;
        if (moving) S.vel.copy(S.move).setLength(Math.max(S.vel.length(), 0.9 * TUNE.runSpeed));
        fallAgain(0.1, ma.apex); takeoff(TUNE.doubleV, true);
        return true;
      }
      if (input.back && S.airDash < 1 && S.cool <= 0) { S.airDash++; startDash(); return true; }
      if (S.buffered === 'cut' && S.airCuts < 2) { startAirCut(); return true; }
    }
    if (S.t >= tRec) fallAgain(0.16, ma.open ?? ma.apex);
    return true;
  }
  if (S.state === 'land') {
    S.vel.multiplyScalar(Math.max(0, 1 - 10 * dt));
    if (input.attack) { startCut('slash1'); return true; }
    if (input.jump) { startJump(); return true; }
    if (moving && S.t > 0.08) { pushOff(0.14); return true; }
    if (her.curT >= (meta.jump.frames - 1) / fps - 0.3) enter('idle', 0.3);
    return true;
  }
  if (S.state === 'dash') {                                           // a glide: no steps, a held drive, a few centimetres off the floor
    const D = S.dash;
    D.t += dt;
    if (input.attack) D.cut = true;                                   // a cut asked for in the dash comes out of the end of it, carried by it
    S.vel.copy(D.dir).multiplyScalar(Math.max(TUNE.dashSpeed, D.pre + 4));
    if (Math.random() < 0.7 && !D.air) puff(hero.position.clone().addScaledVector(D.dir, -0.3), 0.5);
    if (D.t >= TUNE.dashTime) {
      if (D.air || S.air) {                                           // back into the fall
        S.vel.setLength(Math.max(0.75 * TUNE.sprintSpeed, D.pre));
        S.air = true;
        if (D.cut && S.airCuts < 2) startAirCut(); else fallAgain(0.1, ma.apex);
      } else if (D.cut) startCut('slash1');
      else if (moving) { S.sprint = true; S.slow = 0; S.vel.setLength(TUNE.sprintSpeed); intoRun(0.14); }   // a dash with the stick held ends in the sprint
      else beginStop(Math.min(S.vel.length(), TUNE.sprintSpeed));
    }
    return true;
  }
  if (S.state === 'slide') {
    let v = S.vel.length();
    v -= Math.max(v, TUNE.slideMin) * TUNE.slideDrag * dt;            // no clock: it runs down by drag
    if (moving) S.yaw = turn(S.yaw, yawOf(S.move), 0.9 * dt);
    S.vel.copy(fwd()).multiplyScalar(Math.max(0, v));
    if (Math.random() < 0.8) puff(hero.position.clone().addScaledVector(fwd(), 0.5), 0.35 + 0.08 * v, 0.2);
    if (input.jump) { S.vel.setLength(Math.max(1.05 * v, 1.25 * TUNE.runSpeed)); enter('jump', 0.1); her.cur = 'air'; S.jump = { c: 0 }; takeoff(TUNE.jumpV * 1.05); return true; }
    if (input.attack) { startCut('slash2', 0.1, 0.09); return true; }   // the slide cut: the rising second cut, and the slide's speed goes into it (the old build's slideCut)
    if (input.back && S.cool <= 0) { startDash(); return true; }
    if ((input.slide && S.t > 0.12) || v < TUNE.slideEnd) {
      if (moving && v > 1.5) { S.sprint = S.sprintWas && v > 0.8 * TUNE.runSpeed; intoRun(0.18); }   // a quick pop back into the run
      else { S.sprint = false; enter('idle', 0.3); }                 // or a slow rise to a stand
    }
    return true;
  }
  return false;
}
// --- the parry, and the man who fights back ------------------------------------------------------------------------------
// The old build's rules (js/combat.js): a press opens a window of 0.15 s; a blow that arrives in it is parried; a press up to
// 0.07 s after a blow has landed still reads it; a press that catches nothing, or a second press inside an open window, locks
// the parry for 0.38 s; a catch gives it straight back. A parry costs him his footing, never his health: he staggers for
// 0.55 s, and what she does with that is the reward. His blade glints 0.42 s before it lands.
function parryStep(dt, input) {
  if (S.parryWin > 0) { S.parryWin -= dt; if (S.parryWin <= 0 && !S.caught) S.parryRust = TUNE.parryRust; }
  else if (S.parryRust > 0) S.parryRust -= dt;
  if (input.parry) tryParry();
  const was = cur;
  for (const e of enemies) if (e.F.pending > 0) { e.F.pending -= dt; if (e.F.pending <= 0) { bind(e); herHit(); } }   // a blow landed and nothing answered it in time
  bind(was);
}
function tryParry() {
  if (S.air || S.y > 0.02 || ['kill', 'hurt', 'dash', 'slide', 'jump', 'land', 'aircut'].includes(S.state)) return;   // on her feet, for now
  if (S.parryRust > 0) return;
  if (S.parryWin > 0) { S.parryWin = 0; S.parryRust = TUNE.parryRust; return; }
  S.parryWin = TUNE.parryWindow; S.caught = false; S.sprint = false;
  const to = toFoe();
  if (to.length() < 6 && !gone()) S.yaw = yawOf(to);                   // she turns to him
  enter('parry', 0.04);
  const was = cur;
  for (const e of enemies) if (e.F.pending > 0) { bind(e); parried(); }   // a hair late: it still reads (and one parry answers every blow arriving with it)
  bind(was);
}
function parried() {
  const to = toFoe().normalize();
  S.caught = true; S.parryWin = 0; S.parryRust = 0; S.parries++;
  F.pending = 0; F.atk = null; F.glint = 0;
  S.yaw = yawOf(to);
  S.hitstop = TUNE.parryStop; S.shake = 0.16; S.fovKick = 0.6;
  S.spark = { t: 0.09, at: hands.sword.localToWorld(new THREE.Vector3(0, 0, -0.45)) };   // where the blades meet
  sound.clash();
  enter('deflect', 0.03);
  S.vel.copy(to).multiplyScalar(K().heavy ? -8 : -1.6);                // it drives her back a little, and him more (a weight she turns still throws her)
  F.vel.copy(to).multiplyScalar(5);
  foeEnter('stagger', 'him_recoil1', 0.02);
}
function herHit() {
  if (S.state === 'kill') return;
  const from = toFoe().negate().normalize();                           // from him to her
  S.hurts++; S.sprint = false; S.parryWin = 0; S.flip = 0;
  S.hitstop = 0.08; S.shake = 0.22;
  const at = world(her.bones.spine_03);
  S.spark = { t: 0.075, at };
  bleed(at, 18, from, 3, 0.6, 0.5);
  sound.hit(1.1);
  enter('hurt', 0.03);
  S.yaw = yawOf(from.clone().negate());                                // she takes it facing him
  S.vel.copy(from).multiplyScalar(5);
  if (PAIR.on && PAIR.who === 'vee' && !PAIR.cross) {                   // the pair: a blow that lands takes her out for a while, and he crosses in
    if (hurt(K().heavy ? 5 : 3)) return;                                // it costs her more than it costs him, and she stays in your hands (the user, 2026-11-20: one hit taking her out "is not what I meant with her having less life")
  }
}
function foeStrike() {                                                 // his blade arrives: what it meets
  if (PAIR.on && PAIR.cross) return;                                   // nothing lands in the blur of a crossing
  if (PAIR.on && PAIR.who === 'clyde') return clydeStruck();
  const to = toFoe(), d = to.length();                                 // from her to him
  if (d > TUNE.foeReach || to.normalize().dot(dirOf(F.yaw)) > -0.35 || S.y > 1.1 || S.state === 'kill') return;   // out of reach, behind him, or over it
  if (S.state === 'backstep' && S.t < 0.22) return;                    // the backstep's dodge (the old build's 0.16 s, with the step's start)
  if (S.parryWin > 0) return parried();
  F.pending = TUNE.parryGrace;
}
function foeThink(dt, to, want) {                                     // to: from him to whoever is in your hands. He turns to them, walks them down, and cuts when in reach and it is his turn
  const k = K(), d = to.length(), fights = TUNE.foeFights && meta.walk && !F.sw && S.state !== 'kill';
  F.yaw = turn(F.yaw, want, (fights ? 6 : 3) * dt);
  F.cool -= dt;
  if (!fights) { if (F.state === 'walk') foeEnter('idle', 'him_idle', 0.25); return; }
  const off = Math.abs(Math.atan2(Math.sin(want - F.yaw), Math.cos(want - F.yaw))), free = attacking() < TUNE.slots;
  if (free && d < TUNE.foeReach - 0.3 && F.cool <= 0 && off < 0.5) {
    F.atk = { t: 0, glinted: false };
    return foeEnter('wind', 'him_cut', 0.14);
  }
  if (k.throws && PAIR.on && d > TUNE.boltNear && d < TUNE.boltFar && F.cool <= 0 && off < 0.4 && bolts.length < 2) {   // from range he throws power: licensed, and catchable
    F.atk = { t: 0, glinted: false, bolt: true };
    return foeEnter('wind', 'him_cut', 0.14);
  }
  const hold = free || F.cool > 0 ? TUNE.foeReach - 0.5 : TUNE.foeReach + 0.9;   // while others are cutting, he waits a step further off
  if (d > hold) {
    if (F.state !== 'walk') foeEnter('walk', 'walk', 0.22);
    foe.root.position.addScaledVector(dirOf(F.yaw), meta.walk.play.speed * (k.speed ?? 1) * dt);
  } else if (F.state === 'walk') foeEnter('idle', 'him_idle', 0.25);
}
function foeCut(dt, to) {                                              // his cut: a slow lift that can be read, a glint, then it comes down fast
  const A = F.atk, hitT = timeOfMark('him_cut', 'hit'), T = TUNE.foeWind * (K().wind ?? 1);
  if (F.state === 'wind') {
    A.t += dt;
    const u = Math.min(1, A.t / T), k = u / 0.7;
    foe.curT = hitT * (u < 0.7 ? 0.55 * k * k * (3 - 2 * k) : 0.55 + 0.45 * ((u - 0.7) / 0.3) ** 2);
    if (u < 0.6) F.yaw = turn(F.yaw, yawOf(to), 4 * dt);              // he follows her until he commits
    else if (!A.bolt && to.length() > 1.7) foe.root.position.addScaledVector(dirOf(F.yaw), 2.2 * dt);   // then steps into it
    if (!A.glinted && A.t >= T - TUNE.glintLead) { A.glinted = true; F.glint = 0.37; sound.glint(); }
    if (u >= 1) { sound.whoosh(0.9); F.state = 'follow'; F.t = 0; if (A.bolt) throwBolt(); else foeStrike(); }
  } else if (foe.curT >= timeOfMark('him_cut', 'recover')) { F.cool = (A.bolt ? 2.4 : K().cool ?? 0.9) + Math.random() * 0.9; F.atk = null; foeEnter('idle', 'him_idle', 0.25); }
}
// --- the pair: a stand-in Clyde, the crossing, men who mend, and only the other can finish (COMBAT.md §7; a first test) ---------
function spareMake() {                                                 // his spares, where they can be seen: pale limbs strapped at his hips. Each is one mend
  for (const b of spareBits) b.parent?.remove(b);
  spareBits.length = 0;
  const p = world(foe.bones.pelvis), r = new THREE.Vector3(Math.sin(F.yaw), 0, Math.cos(F.yaw)), back = dirOf(F.yaw).multiplyScalar(-0.1);
  for (let k = 0; k < F.spares; k++) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 3, 8), new THREE.MeshStandardMaterial({ color: 0xe6dccb, roughness: 0.7, emissive: 0x2a2620 }));
    m.position.copy(p).addScaledVector(r, (k % 2 ? -1 : 1) * 0.22).add(back).add(new THREE.Vector3(0, -0.16, 0));
    m.castShadow = true;
    scene.add(m); foe.bones.pelvis.attach(m);
    spareBits.push(m);
  }
}
const spareShow = () => spareBits.forEach((m, k) => (m.visible = k < F.spares));
function addSeam(at, to, way) {                                        // where she cut him: a thin white line that stays on his body
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.022), white);
  m.position.copy(at).addScaledVector(to, -0.17).add(new THREE.Vector3(0, (Math.random() - 0.5) * 0.3, 0));
  m.lookAt(hero.position.x, m.position.y, hero.position.z);
  m.rotateZ((way || (Math.random() < 0.5 ? -1 : 1)) * (0.35 + Math.random() * 0.6));
  scene.add(m); foe.bones.spine_03.attach(m);
  seams.push(m);
  if (seams.length > 8) { const old = seams.shift(); old.parent?.remove(old); }
}
function clearSeams() { for (const m of seams) m.parent?.remove(m); seams.length = 0; }
function cutDowned(C, to, d, force) {                                  // her cut on a man she has already cut down. It lands like any cut; on his knees it takes a spare off his belt
  if (!force && (d > (C.reach ?? TUNE.reach) + 0.3 || (!C.round && to.dot(fwd()) < 0.3))) return false;
  const right = new THREE.Vector3(Math.sin(S.yaw), 0, Math.cos(S.yaw)), way = Math.random() < 0.5 ? -1 : 1, side = right.multiplyScalar(way);
  const at = world(foe.bones.spine_03);
  S.hitstop = Math.min(0.12, TUNE.hitstop * (C.stop ?? 1) * 0.8); S.shake = Math.max(C.shake ?? 0.1, 0.1); S.fovKick = 0.6;
  S.spark = { t: 0.075, at };
  bleed(at, C.blood ?? 22, side.clone().add(to.clone().multiplyScalar(0.5)), 3.2, 0.7, 0.5);
  sound.hit((C.loud ?? 1) * 0.9);
  addSeam(at, to, way);
  F.vel.copy(to).multiplyScalar(Math.min(4, C.push ?? 3));
  return true;
}
function loseSpare(side) {                                             // a spare, off his belt: it flies as his sword did, and it is one mend fewer (and one less to take from him)
  F.spares--;
  const m = spareBits.splice(F.spares, 1)[0];
  if (!m) return;
  scene.attach(m);
  loose.push({ m, t: 0, landed: false, vel: side.clone().multiplyScalar(2.6).add(new THREE.Vector3(0, 4.4, 0)).addScaledVector(dirOf(F.yaw), -1.2), axis: new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.3, Math.random() - 0.5).normalize() });
  sound.clang();
}
function looseStep(dt) {
  for (const L of loose) {
    L.t += dt;
    if (L.landed) continue;
    L.vel.y -= 9.8 * dt;
    L.m.position.addScaledVector(L.vel, dt);
    L.m.rotateOnWorldAxis(L.axis, 11 * dt);
    if (L.m.position.y < 0.06 && L.vel.y < 0) { L.landed = true; L.m.position.y = 0.06; sound.thud(0.5); }
  }
  while (loose.length && loose[0].t > 9) scene.remove(loose.shift().m);
}
function wearOut() {                                                   // nothing left to mend with: he is out of this fight, alive, and nothing is gained
  PAIR.worn++;
  say('Worn out: he has nothing left to mend with. Nothing gained.');
  F.downBy = null; F.atk = null; F.glint = 0;
  foeEnter('out', 'him_death', 0.06); F.thuds = [[0.62, 1], [0.95, 0.6]];
}
const bolts = [], arcs = [];
const boltMat = new THREE.MeshBasicMaterial({ color: 0xcfeeff, fog: false, toneMapped: false });
function throwBolt() {                                                 // the man now bound lets go of it: straight at whoever is in your hands, fast, and never anywhere else
  const from = foe.sword ? foe.sword.localToWorld(new THREE.Vector3(0, 0, -0.6)) : world(foe.bones.hand_r);
  const at = lead().position.clone().setY((lead() === hero ? S.y : CL.y) + 1.15);
  const m = new THREE.Group(), head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), boltMat), tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.5), boltMat);
  tail.position.z = -0.8; m.add(head, tail);
  m.position.copy(from); scene.add(m);
  bolts.push({ m, v: at.sub(from).normalize().multiplyScalar(TUNE.boltSpeed), by: cur, t: 0, wait: null });
  sound.glint();
}
function arcTo(a, b) {                                                 // power jumping from one place to another: a jagged white line, a few frames
  const pts = [];
  for (let i = 0; i <= 9; i++) pts.push(a.clone().lerp(b, i / 9).add(i % 9 ? new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5) : new THREE.Vector3()));
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false }));
  scene.add(l); arcs.push({ l, t: 0.14 });
}
function boltsStep(dt) {
  for (const a of arcs) a.t -= dt;
  while (arcs.length && arcs[0].t <= 0) scene.remove(arcs.shift().l);
  const was = cur;
  for (const B of bolts) {
    B.t += dt;
    B.m.position.addScaledVector(B.v, dt);
    B.m.lookAt(B.m.position.clone().add(B.v));
    if (B.wait != null) {                                              // it has reached her and nothing met it: a press a hair late still reads, as with a blade
      B.wait -= dt;
      if (lead() !== hero || S.state === 'kill') B.dead = true;
      else if (S.parryWin > 0) { B.dead = true; turnBolt(); }
      else if (B.wait <= 0) { B.dead = true; bind(B.by); herHit(); }
      continue;
    }
    const L = lead(), d = B.m.position.clone().sub(L.position);
    if (PAIR.cross || Math.hypot(d.x, d.z) > 0.65 || Math.abs(d.y - 1.1) > 1.1) { if (B.t > 3) B.dead = true; continue; }
    B.dead = true;
    if (L === hero) {
      if (S.parryWin > 0) turnBolt();
      else if (S.state !== 'kill') { B.dead = false; B.wait = TUNE.parryGrace; B.m.visible = false; }
    } else if (CL.stop > 0 || CL.guard) {                               // he stops it: it loads the gun
      CL.charged = true; CL.stop = 0; PAIR.loaded++;
      S.hitstop = 0.06; S.shake = 0.16; S.spark = { t: 0.09, at: world(clyde.bones.hand_r) };
      sound.clash(); sound.glint();
      say('Stopped. The gun is loaded with it: the next blast forks wide.');
    } else {
      if (hurt(1)) break;
      S.hitstop = 0.06; S.shake = 0.18; sound.hit(0.9);
      if (CL.state !== 'blast' && !CL.air) clydeEnter('hurt', 'c_hurt', 0.03);
    }
  }
  for (let i = bolts.length - 1; i >= 0; i--) if (bolts[i].dead) { scene.remove(bolts[i].m); bolts.splice(i, 1); }
  bind(was);
  for (const o of swordGlow) o.material.emissive?.setHex(S.charged ? 0x9fdcff : 0x000000);    // what they carry shows: her blade lit, his gun's edge lit
  if (clyde && clyde.edge) clyde.edge.material.color.setHex(CL.charged ? 0x7fe0ff : 0xe9eef7);
}
const swordGlow = [];
function turnBolt() {                                                  // she turns it: it rides her blade into her next cut
  S.caught = true; S.parryWin = 0; S.parryRust = 0; S.parries++; S.charged = true; PAIR.turned++;
  S.hitstop = TUNE.parryStop; S.shake = 0.16; S.fovKick = 0.6;
  S.spark = { t: 0.09, at: hands.sword.localToWorld(new THREE.Vector3(0, 0, -0.45)) };
  sound.clash(); sound.glint();
  enter('deflect', 0.03);
  say('Turned. It rides her blade: the next cut that lands jumps to every man near.');
}
function gain() {                                                      // a finish: the only thing that gives Life back, whoever makes it (the user, 2026-11-19). What mends them is what he still carried
  const n = 1 + F.spares;
  PAIR.life = Math.min(TUNE.lifeMax, PAIR.life + n); PAIR.finished++;
  say(`Finished. Life +${n}: 1, and ${F.spares} for the spares he still carried.`);
}
function hurt(n) {                                                     // true when that was the last of their Life: the room again
  PAIR.life -= n;
  if (PAIR.life > 0) return false;
  PAIR.deaths++;
  pairReset();
  say('Life gone. The room again.');
  return true;
}
function pairReset() {
  Object.assign(PAIR, { who: 'vee', cross: null, life: TUNE.lifeMax, out: 0, open: 0 });
  resetHer();
  CL.vel.set(0, 0, 0); CL.yaw = Math.PI * 0.5; CL.cool = 0; CL.y = 0; CL.vy = 0; CL.air = false; CL.stop = 0; CL.want = null; CL.rock = false;
  if (!CL.armed) takeGun(false);
  clyde.root.position.set(-3, 0, 5.5);
  CL.face = null; CL.ram = false; clyde.lie = CL.yaw; clyde.rearm = true; clyde.mode = null; clyde.farP = null;
  clydeEnter('idle', 'c_idle', 0.1);
  restart();
}
function mendStep() {                                                  // on his knees and left alone
  if (F.downBy === 'clyde') {                                          // thrown down, not cut: he gets up as he was
    if (F.t > TUNE.pinTime) { F.downBy = null; F.hits = 0; F.cool = 0.8; takeSword(); foeEnter('idle', 'him_idle', 0.5); }
  } else if (F.t > TUNE.mendTime) {
    if (F.spares > 0) {                                                // a spare goes on, and he is whole again
      F.spares--; spareShow(); clearSeams();
      F.downBy = null; F.hits = 0; F.hp = K().hp ?? TUNE.foeHp; F.cool = 0.8;
      takeSword(); foeEnter('idle', 'him_idle', 0.5);
      say(`He mends. Spares left: ${F.spares}.`);
    } else wearOut();
  }
}
function finishByClyde(away) {                                         // his blow on a man who is down: it takes him apart along her lines if she left any (here: every seam bursts, and the head goes)
  for (const s of seams) bleed(s.getWorldPosition(new THREE.Vector3()), 36, away, 6, 1.1, 0.8);
  bleed(world(foe.bones.spine_03), 150, away, 7, 1.0, 0.9);
  S.hitstop = 0.16; S.shake = 0.35; S.fovKick = 1;
  sound.hit(1.6); sound.slam();
  F.vel.copy(away).multiplyScalar(9);
  S.kills++;
  foeEnter('dead', 'him_death', 0); F.bled = 0; F.thuds = [[0.62, 1], [0.95, 0.6]];
  gain();
}
function finishByVee() {                                               // her line through a man he put down: the head
  S.hitstop = 0.14; S.shake = 0.3; S.fovKick = 1;
  sound.hit(1.4);
  S.kills++;
  foeEnter('dead', 'him_death', 0); F.bled = 0; F.thuds = [[0.62, 1], [0.95, 0.6]];
  gain();
}
function clydeEnter(state, clip, fade, from = 0) { CL.state = state; CL.t = 0; clyde.enter(clip, fade); clyde.curT = from; }
function clydeHits(away, speed, landing = false) {                     // a blow of his reaching the man. True when it ended him or put him down
  const down = ['recoil2', 'fall', 'kneel'].includes(F.state);
  if (down) { finishByClyde(away); return true; }                       // his blast on a man who is down ends him, whoever put him there
  if (landing) {                                                       // his landing shoves a standing man off and breaks his cut; it does not put him down (or two crossings would kill anyone)
    S.hitstop = 0.05; sound.hit(0.9);
    F.atk = null; F.glint = 0; F.pending = 0; F.cool = Math.max(F.cool, 0.7);
    F.yaw = yawOf(away.clone().negate());
    F.vel.copy(away).multiplyScalar(speed);
    foeEnter('recoil1', 'him_recoil1', 0.02);
    return false;
  }
  if (TUNE.foeGuards && (F.state === 'idle' || F.state === 'walk')) sound.clash();   // his guard, broken
  S.hitstop = 0.07; sound.hit(1.3);
  F.atk = null; F.glint = 0; F.pending = 0; F.hits = 0;
  F.yaw = yawOf(away.clone().negate());
  F.vel.copy(away).multiplyScalar(speed);
  F.downBy = 'clyde';                                                  // thrown down and pinned: hers to end
  foeEnter('fall', 'him_fall', 0.04);
  return true;
}
function blast() {                                                     // the gun's load, straight ahead; the recoil carries him back
  const f = dirOf(CL.yaw), to = toFoeFrom(clyde.root), d = to.length();
  CL.vel.copy(f).multiplyScalar(-4);
  S.shake = 0.3; S.fovKick = 1; S.spark = { t: 0.09, at: muzzle(-0.1) };
  sound.blast();
  for (let k = 0; k < 8; k++) puff(clyde.root.position.clone().addScaledVector(f, 0.9 + 0.75 * k), 1.1, 0.7);
  const was = cur, wide = CL.charged, heavy = !wide && CL.rock;        // what it holds goes back out: power he stopped forks wide and far; ground he dug up is one heavy shot, straight, that ends a man on his feet
  if (wide) { CL.charged = false; S.shake = 0.45; sound.clash(); }
  if (heavy) { CL.rock = false; S.shake = 0.55; sound.slam(); CL.vel.addScaledVector(f, -3); for (let j = 0; j < 10; j++) puff(muzzle().setY(0).addScaledVector(f, 0.8 * j), 1.3, 0.5); }
  for (const e of enemies) {                                           // every man in its cone
    bind(e);
    const t2 = toFoeFrom(clyde.root), d2 = t2.length();
    if (gone() || d2 > TUNE.blastReach * (wide ? 1.7 : heavy ? 1.6 : 1) || t2.clone().normalize().dot(f) < (wide ? 0.3 : heavy ? 0.93 : 0.8)) continue;
    if (wide) arcTo(clyde.root.position.clone().addScaledVector(f, 1.6).setY(1.15), world(foe.bones.spine_03));
    clydeHits(t2.normalize(), heavy ? 14 : 9);
    if (heavy && !gone()) clydeHits(t2.normalize(), 14);
  }
  bind(was);
}
function clydeStruck() {                                               // the man's blade arriving on him
  const to = toFoeFrom(clyde.root), d = to.length();                   // from Clyde to the man
  if (d > TUNE.foeReach + 0.25 || to.clone().normalize().dot(dirOf(F.yaw)) > -0.35) return;
  const from = to.clone().negate().normalize();
  if (CL.y > 1.1) return;                                               // over it
  if (CL.stop > 0 && to.clone().normalize().dot(dirOf(CL.yaw)) > 0) {    // the stop, on time: the blow dies on him and the weapon is torn out of the man's hand
    S.hitstop = 0.11; S.shake = 0.22; S.fovKick = 0.7; sound.clash(); sound.hit(0.8);
    S.spark = { t: 0.09, at: world(clyde.bones.hand_r) };
    F.atk = null; F.glint = 0; F.pending = 0; F.hits = 2;
    dropSword(to.clone().normalize(), new THREE.Vector3(-to.z, 0, to.x).normalize());
    F.downBy = 'clyde';
    F.vel.copy(to).normalize().multiplyScalar(3);
    foeEnter('recoil2', 'him_recoil2', 0.02);                           // disarmed, he goes down by himself
    CL.stop = 0; CL.stops++;
    clydeEnter('stop', 'c_stop', 0.02);
    return;
  }
  if (CL.guard && to.clone().normalize().dot(dirOf(CL.yaw)) > 0.2) {    // on the gun: it stops there, and he gives a little ground
    S.hitstop = 0.06; S.shake = 0.14; sound.clash();
    S.spark = { t: 0.08, at: world(clyde.bones.hand_r) };
    CL.vel.copy(from).multiplyScalar(2.2);
    return;
  }
  if (hurt(K().heavy ? 2 : 1)) return;
  S.hitstop = 0.07; S.shake = 0.2; sound.hit(1.0);
  bleed(world(clyde.bones.spine_03), 12, from, 3, 0.6, 0.5);
  CL.vel.copy(from).multiplyScalar(2.5);
  if (CL.state !== 'blast') clydeEnter('hurt', 'c_hurt', 0.12);         // he takes it and keeps going: a blast already begun still fires
}
function punch() {                                                     // a fist the size of a head: a man on his feet reels, a man who is down is ended. It guards nothing
  const was = cur, f = dirOf(CL.yaw);
  let any = false;
  for (const e of enemies) {
    bind(e);
    const t2 = toFoeFrom(clyde.root);
    if (gone() || t2.length() > 2.1 || t2.clone().normalize().dot(f) < 0.3) continue;
    const away = t2.normalize(); any = true;
    if (['recoil2', 'fall', 'kneel'].includes(F.state)) { finishByClyde(away); continue; }
    S.hitstop = 0.06; sound.hit(1.2);
    F.atk = null; F.glint = 0; F.pending = 0; F.hp -= 12;
    F.yaw = yawOf(away.clone().negate()); F.vel.copy(away).multiplyScalar(4.5);
    if (F.hp <= 0) { F.downBy = 'clyde'; F.hits = 2; dropSword(away, new THREE.Vector3(-away.z, 0, away.x)); foeEnter('recoil2', 'him_recoil2', 0.02); }
    else { foeEnter('stagger', 'him_recoil1', 0.02); F.t = 0.2; }
  }
  if (any) S.shake = Math.max(S.shake, 0.16); else sound.whoosh(0.8);
  bind(was);
}
function swing() {                                                     // the gun swung all round him: a man on his feet is thrown open (hers to cut down in one); a man who is down is ended
  const was = cur;
  S.shake = 0.25; sound.spin(1.1);
  for (let k = 0; k < 10; k++) puff(clyde.root.position.clone().add(new THREE.Vector3(Math.cos(k * 0.63) * 1.6, 0, Math.sin(k * 0.63) * 1.6)), 1, 0.5);
  for (const e of enemies) {
    bind(e);
    const t2 = toFoeFrom(clyde.root);
    if (gone() || t2.length() > TUNE.swingReach) continue;
    const away = t2.normalize();
    if (['recoil2', 'fall', 'kneel'].includes(F.state)) { finishByClyde(away); continue; }
    S.hitstop = 0.08; sound.hit(1.4); sound.clash();
    F.atk = null; F.glint = 0; F.pending = 0; F.hits = 0;
    F.yaw = yawOf(away.clone().negate());
    F.vel.copy(away).multiplyScalar(6);
    foeEnter('stagger', 'him_recoil1', 0.02);
    F.t = -0.6;                                                         // open a good deal longer than her parry leaves him
  }
  bind(was);
}
function meteor(big) {                                                 // he comes down: from high enough, the landing is a blow all round him
  clydeEnter('land', 'c_land', 0.05);
  CL.vel.multiplyScalar(0.3);
  if (!big) { sound.thud(0.8); return; }
  S.shake = 0.35; S.fovKick = 1; sound.slam();
  for (let k = 0; k < 14; k++) puff(clyde.root.position.clone().setY(0).add(new THREE.Vector3(Math.cos(k * 0.45) * 1.5, 0, Math.sin(k * 0.45) * 1.5)), 1.3, 0.7);
  const was = cur;
  for (const e of enemies) {
    bind(e);
    const t2 = toFoeFrom(clyde.root);
    if (!gone() && t2.length() < TUNE.landReach) clydeHits(t2.normalize(), 8);
  }
  bind(was);
}
function clydeFoot(s) {
  const k = Math.min(1, CL.vel.length() / TUNE.clydeSpeed), at = world(clyde.bones['foot_' + s]).setY(0);
  for (let j = 0; j < 3; j++) puff(at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4)), 0.7 * k, 0.35);
  if (PAIR.who !== 'clyde') return;
  sound.thud(0.45 * k); S.shake = Math.max(S.shake, 0.045 * k);
}
const slabYaw = () => (!CL.armed ? CL.yaw : clyde.mode === 'lie' && clyde.lie != null ? clyde.lie : clyde.gy != null && Math.abs(clyde.gp) < 1.2 ? clyde.gy : CL.yaw);   // which way the slab points now, seen from above
const fromB = (yaw) => { let b = wrap(slabYaw() - yaw); if (b > LIM[1]) b -= 2 * Math.PI; return b; };   // where it lies about him once he faces that way: 0 ahead, below 0 round his right side (from behind him on his left, the long way)
function clydeIdle() {                                                 // how he stands: over it when it lies in front of him; else as he stopped, with it behind or beside him
  if (!CL.armed) return 'c_idle';
  return Math.abs(wrap(slabYaw() - CL.yaw)) > (clyde.cur === 'c_wait' ? 0.85 : 1.1) ? 'c_wait' : 'c_idle';
}
const crosses = (lo, hi, lim) => lim + 2 * Math.PI * Math.ceil((lo - lim) / (2 * Math.PI) + 1e-9) < hi;
function clydeTurn(want, rate, dt) {                                   // he turns. With the slab against him on his left he has to haul it round with him, and that is slower
  let d = wrap(want - CL.yaw), most = rate * dt;
  if (CL.armed && clyde.mode === 'lie' && clyde.lie != null) {
    const b = wrap(clyde.lie - CL.yaw), hits = (dd) => (dd > 0 ? crosses(b - dd, b, LIM[1]) : crosses(b, b - dd, LIM[0]));
    if (Math.abs(d) > 2.6) { const other = d > 0 ? d - 2 * Math.PI : d + 2 * Math.PI; if (hits(d) && !hits(other)) d = other; }   // right about: the way that keeps it on his right
    if ((d > 0 && b >= LIM[1] - 0.02 && b < LIM[1] + 0.16) || (d < 0 && b > LIM[0] - 0.16 && b <= LIM[0] + 0.02)) most = Math.min(most, YANK * dt);
  }
  CL.yaw += Math.sign(d) * Math.min(Math.abs(d), most);
}
const yawTab = {}, dirTab = {};
function dirTable(name) {                                              // where a clip has the slab pointing, picture by picture, about him (as if he faced along x)
  const A = clyde, m = meta[name], out = [];
  for (const n in A.actions) A.actions[n].setEffectiveWeight(0);
  A.actions[name].setEffectiveWeight(1);
  for (let i = 0; i < m.frames; i++) {
    A.actions[name].time = i / m.fps; A.mixer.update(0);
    clydeHands.r.turnWrist(1); A.root.updateMatrixWorld(true);
    out.push(new THREE.Vector3(0, 0, -1).transformDirection(clydeHands.sword.matrixWorld).applyAxisAngle(new THREE.Vector3(0, 1, 0), -A.root.rotation.y));
    clydeHands.r.undo();
  }
  A.actions[name].setEffectiveWeight(0);
  return out;
}
function clipDir(name, t) {
  const tab = dirTab[name];
  if (!tab) return null;
  const x = Math.max(0, Math.min(tab.length - 1, clyde.clock(name, t) * meta[name].fps)), i = Math.floor(x), j = Math.min(tab.length - 1, i + 1);
  return tab[i].clone().lerp(tab[j], x - i).normalize();
}
const yawsOf = (tab) => { let last = null; return tab.map((d) => { const y = Math.atan2(-d.z, d.x); return (last = last == null ? (y > LIM[1] ? y - 2 * Math.PI : y) : last + wrap(y - last)); }); };   // round from straight ahead, his left above 0; what begins behind him counted round his right
function startAt(name, b) {                                            // the picture of a clip that begins at the drag at which it has the slab where it lies now: from beside him there is less of it to do
  const tab = yawTab[name], last = Math.max(0, meta[name].marks.hit - 9);
  let i = 0;
  while (i < last && tab[i] < b - 0.06) i++;
  return i / meta[name].fps;
}
function clydeStep(dt, input, mv) {                                    // Clyde in your hands: heavy on his feet, thrown about by his own gun
  CL.t += dt; CL.cool = Math.max(0, CL.cool - dt); CL.stop = Math.max(0, CL.stop - dt); CL.dashCool = Math.max(0, CL.dashCool - dt);
  const gait = meta[clyde.cur]?.real;                                   // a gait from real strides: its legs keep pace with the ground (he is drawn a tenth larger than the stride was made)
  clyde.curT += dt * (gait ? Math.min(1.5, Math.max(0.45, CL.vel.length() / (meta[clyde.cur].play.speed * clyde.root.scale.x))) : 1);
  const to = toFoeFrom(clyde.root), free = PAIR.open <= 0, moving = mv.lengthSq() > 0.04;
  if (CL.face != null) {                                                // he turns to what he is doing over a few pictures, not in one
    const d = wrap(CL.face - CL.yaw), most = (CL.state === 'dash' ? 14 : 22) * dt;
    CL.yaw += Math.sign(d) * Math.min(Math.abs(d), most);
    if (Math.abs(d) <= most) CL.face = null;
  }
  const f = dirOf(CL.yaw);
  let drive = false;
  CL.guard = false;
  CL.foot ||= { l: 1, r: 1 };
  if (gait && clyde.cur === 'c_walk') {                                 // each foot of his walk coming down is heard and seen
    const m = meta.c_walk, fr = Math.floor(clyde.clock('c_walk', clyde.curT) * m.fps) % (m.frames - 1);
    for (const s of 'lr') { const on = m.contact[s][fr]; if (on && !CL.foot[s]) clydeFoot(s); CL.foot[s] = on; }
  }
  for (const k of ['attack', 'slide', 'jump', 'back']) if (input[k]) CL.want = { k, t: 0.5 };   // a press is kept through whatever he is in the middle of (a landing, a blow taken, the end of a blast), for half a second
  if (CL.want && (CL.want.t -= dt) <= 0) CL.want = null;
  const act = (k) => !!CL.want && CL.want.k === k && !(CL.want = null);   // true once: the press is spent
  const wants = (k) => !!CL.want && CL.want.k === k;
  gunFlies(dt);
  if (!CL.armed && CL.want && CL.want.k !== 'attack') { CL.want = null; say('No gun: fists only. Walk to it.'); }   // a press is answered, even when the answer is no
  if (!CL.armed && (input.dig || input.hurl || input.parry)) say('No gun: fists only. Walk to it.');
  if (CL.state === 'dig') {                                             // E: he drives it into the ground where it lies, and it comes up full
    if (!CL.did && CL.t >= 0.2) { CL.did = true; CL.rock = true; CL.charged = false; sound.slam(); S.shake = 0.25; const m = muzzle().setY(0); for (let j = 0; j < 9; j++) puff(m.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 1.2)), 1.2, 0.6); say('Loaded with ground: the next blast is one heavy shot.'); }
    if (CL.t > 0.5) clydeEnter('idle', clydeIdle(), 0.25);
  } else if (CL.state === 'throw') {                                    // Q: wound up and let go
    if (!CL.did && clyde.curT >= timeOfMark(clyde.cur, 'hit') - 1 / 60) { CL.did = true; throwGun(); }
    if (clyde.done()) clydeEnter('idle', 'c_idle', 0.15);
  } else if (CL.state === 'punch') {                                    // no gun: his fists
    if (!CL.did && CL.t >= 0.07) { CL.did = true; punch(); }
    if (CL.t > 0.34) clydeEnter('idle', 'c_idle', 0.12);
  } else if (CL.air) {                                                  // thrown up by a blast at the ground: he steers a little, and comes down as a blow
    CL.vy -= TUNE.gravity * dt; CL.y += CL.vy * dt; CL.fell = Math.max(CL.fell, CL.y);
    if (moving) { CL.vel.lerp(mv.clone().multiplyScalar(TUNE.clydeSpeed * 1.7), Math.min(1, 2.5 * dt)); CL.yaw = turn(CL.yaw, yawOf(mv), 5 * dt); }
    drive = true;
    if (CL.y <= 0 && CL.vy < 0) { CL.y = 0; CL.vy = 0; CL.air = false; meteor(CL.fell > 1.2); }
  } else if (CL.state === 'hurt') { if (clyde.done()) clydeEnter('idle', clydeIdle(), 0.2); }
  else if (CL.state === 'stop') { if (CL.t > 0.3) clydeEnter('idle', clydeIdle(), 0.2); }
  else if (CL.state === 'arrive' || CL.state === 'land' || CL.state === 'take') { if (CL.t > 0.45) clydeEnter('idle', clydeIdle(), 0.25); }
  else if (CL.state === 'blast') {
    if (!CL.fired && clyde.curT >= timeOfMark(clyde.cur, 'hit') - 1 / 60) { CL.fired = true; blast(); }   // the picture the kick is on him
    if (clyde.done()) clydeEnter('idle', clydeIdle(), 0.15);
  } else if (CL.state === 'swing') {
    if (!CL.fired && clyde.curT >= timeOfMark(clyde.cur, 'hit') - 1 / 60) { CL.fired = true; swing(); }
    if (clyde.done()) clydeEnter('idle', clydeIdle(), 0.18);
  } else if (CL.state === 'dash') {
    drive = true; CL.vel.multiplyScalar(Math.max(0, 1 - 5 * dt));
    if (CL.t > 0.3) { clydeEnter('idle', clydeIdle(), 0.22); CL.ram = false; }
  } else if (!CL.armed) {                                               // without it: he walks, and he hits
    if (free && wants('attack') && act('attack')) { if (to.length() < 5 && !gone()) CL.face = yawOf(to); CL.did = false; clydeEnter('punch', 'c_stop', 0.05); }
    else {
      if (moving) { drive = true; CL.yaw = turn(CL.yaw, yawOf(mv), 9 * dt); CL.vel.lerp(mv.clone().multiplyScalar(TUNE.clydeSpeed * 1.15), Math.min(1, 10 * dt)); }
      const st = drive ? 'walk' : 'idle', clip = drive ? 'c_walk' : 'c_idle';
      if (CL.state !== st || clyde.cur !== clip) clydeEnter(st, clip, 0.18);
    }
  } else if (free && input.dig) {                                       // E: dig up a load, where it lies
    CL.did = false; CL.vel.multiplyScalar(0.2); clydeEnter('dig', 'c_land', 0.1);
  } else if (free && input.hurl) {                                      // Q: throw it
    if (to.length() < 14 && !gone()) CL.face = yawOf(to);
    CL.did = false; CL.vel.multiplyScalar(0.2); clydeEnter('throw', fromB(CL.face ?? CL.yaw) > -0.9 ? 'c_swing' : 'c_swing_d', 0.08);
  } else if (free && CL.cool <= 0 && wants('attack') && act('attack')) {   // the blast, from where the slab lies
    const aim = to.length() < 9 && !gone() ? yawOf(to) : CL.yaw, b = fromB(aim);   // he turns to the man, as she does. The slab does not turn with him: turned to face it he can fire at once, and from behind him it has to be hauled round first
    CL.face = aim; CL.fired = false; CL.dropped = false; CL.cool = TUNE.blastCool;
    if (b > -0.9) clydeEnter('blast', 'c_blast', 0.1);
    else clydeEnter('blast', 'c_blast_d', 0.1, startAt('c_blast_d', b));
  } else if (free && wants('slide') && act('slide')) {                 // C: the gun swung all round him
    CL.fired = false; CL.vel.multiplyScalar(0.3);
    clydeEnter('swing', fromB(CL.yaw) > -0.9 ? 'c_swing' : 'c_swing_d', 0.08);
  } else if (free && wants('jump') && act('jump')) {                   // Space: a blast at the ground throws him up, from where the slab lies; in the air he hauls it over his head and comes down with it
    CL.air = true; CL.vy = 10; CL.y = 0.01; CL.fell = 0;
    if (moving) CL.vel.copy(mv).multiplyScalar(TUNE.clydeSpeed * 1.8);
    sound.blast(0.75); S.shake = 0.2; S.fovKick = 0.6;
    for (let k = 0; k < 8; k++) puff(clyde.root.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 0, (Math.random() - 0.5) * 1.6)), 1.2, 0.6);
    clydeEnter('jump', Math.abs(wrap(slabYaw() - CL.yaw)) < 1.2 ? 'c_air' : 'c_air_d', 0.07);
    drive = true;
  } else if (free && CL.dashCool <= 0 && wants('back') && act('back')) {   // Shift: thrown along. The slab stays as it lies: behind the way he goes it comes after him, ahead of it he drives it before him
    const dir = moving ? mv.clone().normalize() : f;
    const bd = wrap(slabYaw() - yawOf(dir));                            // where the slab will lie about him once he faces the way he is thrown
    CL.ram = bd > -1.3 && bd < LIM[1] + 0.04;                           // ahead of him, or on his left where it cannot come round behind him: he drives it before him. Else it comes after him
    CL.face = yawOf(dir); CL.vel.copy(dir).multiplyScalar(16); CL.dashCool = 0.7;
    sound.blast(0.65); S.shake = 0.18;
    for (let k = 0; k < 6; k++) puff(clyde.root.position.clone().addScaledVector(dir, -0.5 - 0.5 * k), 1.1, 0.6);
    clydeEnter('dash', CL.ram ? 'c_ram' : 'c_dash', 0.08);
    drive = true;
  } else {
    if (free && input.parry) CL.stop = TUNE.stopWindow;                 // K, pressed as the blow lands: the stop. Held: the guard
    CL.guard = free && input.guard;
    if (moving) {
      drive = true;
      clydeTurn(yawOf(mv), 6.5, dt);
      CL.vel.lerp(mv.clone().multiplyScalar(CL.guard ? 1.3 : TUNE.clydeSpeed), Math.min(1, (CL.guard ? 10 : 4.5) * dt));   // he gathers way as a weight does
    }
    const st = CL.guard ? 'guard' : drive ? 'walk' : 'idle', clip = CL.guard ? (drive ? 'c_shuffle' : 'c_guard') : drive ? 'c_walk' : clydeIdle();
    if (CL.state !== st || clyde.cur !== clip) {
      const near = Math.abs(wrap(slabYaw() - CL.yaw)) < 0.9;             // the slab is in front of him already
      if (st === 'guard' && CL.state !== 'guard') CL.plant = near ? 0.1 : 0.2;   // the gun is coming up onto its heel
      clydeEnter(st, clip, st === 'guard' ? (CL.state === 'guard' ? 0.12 : near ? 0.09 : 0.2) : CL.state === 'guard' ? 0.16 : 0.26);
    }
    if (CL.plant > 0 && (CL.plant -= dt) <= 0) { sound.thud(0.9); S.shake = Math.max(S.shake, 0.08); for (let k = 0; k < 5; k++) puff(clyde.root.position.clone().addScaledVector(f, 0.55).add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 0, (Math.random() - 0.5) * 0.7)), 0.9, 0.5); }   // and it is down
  }
  if (!drive) CL.vel.multiplyScalar(Math.max(0, 1 - 9 * dt));
  if (CL.state === 'blast' && CL.vel.lengthSq() > 1 && Math.random() < 0.6) puff(clyde.root.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4)), 0.7, 0.4);   // the kick drives him back on his planted feet: they skid
  if (CL.guard && drive && Math.random() < 0.25) puff(clyde.root.position.clone().addScaledVector(f, 0.55), 0.5, 0.3);   // the gun's heel dragged over the ground
  clyde.root.position.addScaledVector(CL.vel, dt);
  clyde.root.position.y = CL.y;
  for (const e of enemies) {                                           // he does not walk through any of them
    if (['gone', 'dead', 'out', 'fall', 'kneel'].includes(e.F.state) || CL.y > 1) continue;   // (he steps over a man who is down)
    const off = clyde.root.position.clone().sub(e.A.root.position).setY(0), gap = off.length();
    if (gap < 0.85 && gap > 1e-4) clyde.root.position.addScaledVector(off, (0.85 - gap) / gap);
  }
}
function crossStart(forced) {                                          // V: they trade places. forced: she was struck, and he comes in for her
  if (PAIR.cross) return;
  if (!forced) {
    if (PAIR.out > 0) return say('She is still down. No crossing yet.');
    if (PAIR.who === 'vee' ? (S.state === 'kill' || S.state === 'hurt' || S.air || S.y > 0.02) : (CL.state === 'hurt' || CL.air)) return;
  }
  const other = PAIR.who === 'vee' ? clyde.root : hero;
  PAIR.cross = { t: 0, a: lead().position.clone().setY(0), b: other.position.clone().setY(0), from: PAIR.who, forced };
  PAIR.open = 0;
  S.vel.set(0, 0, 0); S.sprint = false; S.buffered = null; CL.vel.set(0, 0, 0); CL.face = null;
  if (meta.dash && !forced) her.enter('dash', 0.03);
  if (PAIR.who === 'vee') { const way = PAIR.cross.a.clone().sub(PAIR.cross.b); if (way.lengthSq() > 0.09) CL.face = yawOf(way); }   // coming in: the slab is brought over for the way he will be facing, not swung about with him as he turns to it
  clyde.enter(PAIR.who === 'vee' ? 'c_plunge' : 'c_dash', 0.07); clyde.curT = 0;   // coming in, the slab is over his head and coming down; leaving, it is dragged after him
  sound.whoosh(1.4);
}
function crossStep(dt) {
  const X = PAIR.cross;
  X.t += dt;
  const u = Math.min(1, X.t / TUNE.crossTime), e = u * u * (3 - 2 * u);
  const leaving = X.from === 'vee' ? hero : clyde.root, coming = X.from === 'vee' ? clyde.root : hero;
  const ab = X.b.clone().sub(X.a), L = ab.length();
  const side = L > 0.3 ? new THREE.Vector3(-ab.z, 0, ab.x).multiplyScalar(0.6 * Math.sin(Math.PI * u) / L) : new THREE.Vector3();   // they pass each other a little apart
  leaving.position.lerpVectors(X.a, X.b, e).add(side);
  coming.position.lerpVectors(X.b, X.a, e).sub(side);
  if (L > 0.3) { const y = yawOf(ab); if (X.from === 'vee') { S.yaw = y; CL.yaw = turn(CL.yaw, y + Math.PI, 25 * dt); } else { CL.yaw = turn(CL.yaw, y, 25 * dt); S.yaw = y + Math.PI; } }
  her.curT += dt; clyde.curT += dt * 2;
  puff(leaving.position, 0.8); puff(coming.position, 0.8);
  if (u >= 1) crossEnd();
}
function crossEnd() {
  const X = PAIR.cross;
  PAIR.cross = null;
  hero.position.copy(X.from === 'vee' ? X.b : X.a); clyde.root.position.copy(X.from === 'vee' ? X.a : X.b);
  PAIR.who = X.from === 'vee' ? 'clyde' : 'vee';
  bind(focus(cur));
  const to = toFoeFrom(lead()), d = to.length(), alive = !gone();
  let did = false;
  S.vel.set(0, 0, 0); S.y = 0; S.vy = 0; S.air = false; S.sprint = false; CL.vel.set(0, 0, 0);
  const was = cur;
  if (PAIR.who === 'clyde') {                                           // he lands, and it hits all round him
    if (alive && d < 9) CL.face = yawOf(to);                            // he turns to the man as he lands, over a few pictures
    clydeEnter('arrive', 'c_land', 0.05);
    S.shake = 0.3; S.fovKick = 1; sound.slam();
    for (let k = 0; k < 12; k++) puff(X.a.clone().add(new THREE.Vector3(Math.cos(k * 0.524) * 1.3, 0, Math.sin(k * 0.524) * 1.3)), 1.2, 0.6);
    for (const e of enemies) {
      bind(e);
      const t2 = toFoeFrom(clyde.root);
      if (!gone() && t2.length() < TUNE.landReach && clydeHits(t2.normalize(), 7, true)) did = true;
    }
    enter('idle', 0.12);                                                // she is the one holding the far side now
    if (PAIR.out > 0) her.enter('kneel', 0.15);
  } else {                                                              // she arrives along a line, and what stood on it is cut
    const path = X.a.clone().sub(X.b), L = path.length() || 1;
    path.multiplyScalar(1 / L);
    S.yaw = alive && d < 6 ? yawOf(to) : yawOf(path);
    enter('thrust', 0.02);
    her.curT = S.t = timeOfMark('thrust', 'hit'); S.hitN = 1; S.whooshed = true; S.home = 0; S.stepD = 0; S.pre = 0; S.cutV = 0; S.cutHold = false;
    sound.whoosh(1.3);
    for (const e of enemies) {
      bind(e);
      if (gone()) continue;
      const rel = foe.root.position.clone().sub(X.b).setY(0), along = rel.dot(path), offLine = rel.addScaledVector(path, -along).length();
      if (!((along > 0 && along < L + 2.6 && offLine < 1.3) || toFoe().length() < TUNE.lineReach)) continue;
      if (['fall', 'kneel'].includes(F.state) || (F.state === 'recoil2' && F.sw)) { finishByVee(); did = true; }
      else if (hitOne('thrust', 0, true)) did = true;
    }
    clydeEnter('idle', clydeIdle(), 0.25);                               // he is the one holding the far side now
  }
  bind(focus(was));
  if (!did && !X.forced) { PAIR.open = TUNE.emptyOpen; say('An empty crossing: nothing was prepared here. Open for a beat.'); }
}
function pairStep(dt, input) {
  if (S.state === 'kill') return update(dt, input);                    // her kill runs on its own clock, as before
  PAIR.out = Math.max(0, PAIR.out - dt); PAIR.open = Math.max(0, PAIR.open - dt); PAIR.noteT = Math.max(0, PAIR.noteT - dt);
  if (input.cross && !PAIR.cross) crossStart(false);
  if (PAIR.cross) return crossStep(dt);
  if (PAIR.who === 'vee') {
    update(dt, PAIR.open > 0 ? { ...input, attack: false, parry: false, jump: false, slide: false, back: false } : input);
    clyde.curT += dt;                                                   // he holds the far side: for now he stands there, and turns to the man
    if (clyde.cur !== clydeIdle() && CL.t > 0.3) clydeEnter('idle', clydeIdle(), 0.3);
    CL.t += dt;
    if (!gone()) clydeTurn(yawOf(toFoeFrom(clyde.root)), 3, dt);
  } else {
    clydeStep(dt, input, S.move.clone());
    her.curT += dt;                                                     // she holds the far side, or is down and mending
    const want = PAIR.out > 0 ? 'kneel' : 'idle';
    if (her.cur !== want) her.enter(want, 0.25);
    if (PAIR.out <= 0 && !gone()) S.yaw = turn(S.yaw, yawOf(toFoe()), 3 * dt);
  }
}
function update(dt, input) {
  const m = meta[S.state], yawWas = S.yaw;
  S.t += dt;
  const tWas = her.curT;
  const mc = meta[her.cur], pace = mc.play?.nat ? mc.play.nat[Math.min(mc.play.nat.length - 1, Math.floor(her.clock(her.cur, her.curT) * mc.fps))] : mc.play?.speed;
  const braking = mc.real && (her.cur === 'stop' || her.cur === 'stop_m');
  her.curT += dt * (braking ? S.stopRate : S.state === 'run' ? Math.min(her.cur === 'start' ? 3 : her.cur === 'sprint' ? 1.75 : 1.6, Math.max(0.5, S.vel.length() / pace)) : S.state === 'land' ? 1.5 : 1);   // the run's legs keep pace with the ground
  if ((S.state === 'run' || braking) && S.vel.length() > 0.8 && stepsOf[her.cur]) {   // each foot as it comes down
    const dur = (mc.frames - 1) / mc.fps, a = mc.loop ? tWas % dur : tWas, b = mc.loop ? her.curT % dur : her.curT;
    for (const [t, bone] of stepsOf[her.cur]) if (a <= b ? t > a && t <= b : t > a || t <= b) footfall(bone);
  }
  if (her.cur === 'start' && her.curT >= (mc.frames - 1) / mc.fps) { her.enter(S.sprint ? 'sprint' : 'run', 0.12); her.curT = 0; }   // the start ends on the foot the run begins on
  const moving = S.move.lengthSq() > 0.04, speed = S.sprint ? TUNE.sprintSpeed : TUNE.runSpeed;
  S.cool = Math.max(0, S.cool - dt); S.slideCool = Math.max(0, S.slideCool - dt);
  if (S.state === 'idle' || S.state === 'run') {
    if (input.attack) { S.sprint = false; return startCut('slash1'); }
    if (input.jump && meta.jump) return startJump();
    if (input.slide && meta.slide && S.vel.length() > TUNE.slideMin) return startSlide();
    if (S.sprint && S.state === 'run') {                              // Shift while she sprints: a tap is a dash, a hold coils a rush and letting go breaks it
      if (input.dashHeld) { S.shiftT += dt; S.charge = Math.max(0, Math.min(1, (S.shiftT - 0.15) / 0.9)); }
      else if (S.shiftT > 0) {
        const c = S.charge, held = S.shiftT;
        S.shiftT = 0; S.charge = 0;
        if (held <= 0.15 && moving && S.cool <= 0) return startDash();
        if (c > 0) {                                                  // the break: she explodes forward, and it bleeds away slowly
          S.vel.copy(fwd()).multiplyScalar(Math.max(S.vel.length(), TUNE.sprintSpeed + TUNE.rush * (0.25 + 0.75 * c)));
          S.fovKick = 1; sound.rush();
          for (let k = 0; k < 5; k++) puff(hero.position.clone().addScaledVector(fwd(), -0.3 * k), 1);
        }
      }
    } else if (input.back) {
      if (moving && meta.dash && S.cool <= 0) return startDash();     // Shift with the stick: a dash, and it ends in the sprint
      if (!moving) return enter('backstep', 0.03);
    }
    if (S.state === 'run' && meta.sprint) {                           // the sprint is lost when she slows for a moment
      S.slow = S.sprint && S.vel.length() < 0.8 * TUNE.runSpeed ? S.slow + dt : 0;
      if (S.slow > 0.12) S.sprint = false;
      if (her.cur === 'run' && S.sprint) { const half = (meta.run.frames - 1) / meta.run.fps / 2, ph = (her.curT % half) / half; her.enter('sprint', 0.2); her.curT = ph * (meta.sprint.frames - 1) / meta.sprint.fps; }
      else if (her.cur === 'sprint' && !S.sprint) { const ds = (meta.sprint.frames - 1) / meta.sprint.fps, ph = (her.curT % ds) / ds; her.enter('run', 0.25); her.curT = ph * (meta.run.frames - 1) / meta.run.fps / 2; }
    }
    if (moving) {
      const want = yawOf(S.move), off = Math.abs(Math.atan2(Math.sin(want - S.yaw), Math.cos(want - S.yaw)));
      S.idleFor = 0;
      if (S.state === 'idle') pushOff();
      else if (S.pivot <= 0 && off > 2.0 && S.vel.length() > 3) {       // a hard turn back: she plants, comes round on the spot and drives off again
        S.pivot = meta.stop.real ? TUNE.turnBrake + TUNE.turnRound : TUNE.pivotTime; S.burst = 0;
        if (meta.stop.real) { her.enter(nextFoot() === 'r' ? 'stop' : 'stop_m', 0.07); S.stopRate = 2.2; S.pivotFrom = S.yaw; S.pivotLow = false; }   // a real braking step first
        sound.skid(0.7);
        for (let k = 0; k < 3; k++) puff(hero.position.clone().addScaledVector(fwd(), 0.35), 0.7);
      }
      const piv = S.pivot > 0;
      if (piv) {
        S.pivot -= dt;
        if (meta.stop.real && !S.pivotLow && S.pivot <= TUNE.turnRound) { S.pivotLow = true; her.enter('start', 0.22); her.curT = 0; }   // she comes round already low, into the drive
        if (S.pivot <= 0) { S.burst = TUNE.burstTime; sound.push(0.8); puff(hero.position, 0.8); }
      }
      S.burst = Math.max(0, S.burst - dt);
      if (piv && meta.stop.real) {                                       // she holds her line while she brakes, then comes round eased, not at one rate
        const u = Math.max(0, Math.min(1, 1 - S.pivot / TUNE.turnRound)), d = Math.atan2(Math.sin(want - S.pivotFrom), Math.cos(want - S.pivotFrom));
        S.yaw = S.pivotFrom + d * u * u * (3 - 2 * u);
      } else S.yaw = turn(S.yaw, want, (piv ? 30 : TUNE.turn) * dt);
      const top = speed * Math.min(1, S.move.length()) * (piv ? 0.25 : 1 + TUNE.burst * S.burst / TUNE.burstTime);
      const vNow = S.vel.length();
      if (vNow > top + 0.3 && !piv) S.vel.copy(fwd()).multiplyScalar(Math.max(top, vNow - TUNE.rushBleed * dt));   // speed above her gait (a rush) is kept, and only bleeds away
      else if (meta.run.real) S.vel.copy(fwd()).multiplyScalar(vNow + (top - vNow) * Math.min(1, TUNE.accel * dt / speed));   // she goes the way she faces: no drifting sideways through a turn
      else S.vel.lerp(fwd().multiplyScalar(top), Math.min(1, TUNE.accel * (S.burst > 0 ? 2 : 1) * dt / speed));   // off a start she is quicker than her run, then settles to it
    } else {
      S.idleFor += dt; S.pivot = 0; S.burst = 0;
      const v = S.vel.length();
      if (S.state === 'run' && v > TUNE.stopFrom) {                   // from speed she plants and slides; from less she only stands
        if (S.idleFor > 0.05) {
          if (!meta.stop.real) { S.stopV = v; sound.skid(0.85); return enter('stop', 0.07); }
          return beginStop(v);                                            // the real stop begins with a foot coming down: the one of hers that is about to
        }
      } else {
        S.vel.multiplyScalar(Math.max(0, 1 - 14 * dt));
        S.sprint = false;
        if (S.state === 'run') enter('idle', 0.16);
      }
    }
  } else if (S.state === 'stop') {
    if (input.attack) return startCut('slash1');
    if (input.jump && meta.jump) return startJump();
    if (input.back) return moving && meta.dash && S.cool <= 0 ? startDash() : enter('backstep', 0.03);
    if (meta.stop.real) {                                               // a real stop: she is moved at the speed his steps were taken at, so her feet hold the ground
      const mk = meta[her.cur], end = (mk.frames - 1) / mk.fps;
      S.vel.copy(fwd()).multiplyScalar(mk.play.nat[Math.min(mk.frames - 1, Math.floor(her.curT * mk.fps))] * S.stopRate * (her.curT < end ? 1 : 0));
      if (moving && S.t > 0.05) return pushOff(0.1);
      if (her.curT >= end - 0.3) return enter('idle', 0.3);            // his last third of a second is a stand: hers eases into her own
      return;
    }
    const u = Math.min(1, S.t / TUNE.stopTime);
    S.vel.copy(fwd()).multiplyScalar(S.stopV * (1 - u) ** 2);
    if (u < 1 && Math.random() < 0.7) puff(hero.position.clone().addScaledVector(fwd(), 0.5), 0.4 + 0.5 * (1 - u), 0.25);
    if (moving && S.t > 0.05) return pushOff(0.08);
    if (S.t >= (m.frames - 1) / m.fps) return enter('idle', 0.05);
  } else if (S.state === 'parry' || S.state === 'deflect') {
    S.vel.multiplyScalar(Math.max(0, 1 - 12 * dt));
    if (input.attack && (S.state === 'deflect' || S.t > 0.1)) return startCut('slash1');   // her answer: straight out of the parry
    if (input.jump && meta.air && S.t > 0.12) return startJump();
    if (input.back && S.t > 0.08) return moving && meta.dash && S.cool <= 0 ? startDash() : enter('backstep', 0.03);
    if (S.state === 'parry' && S.parryWin <= 0 && S.t > TUNE.parryWindow + 0.1) return moving ? pushOff(0.12) : enter('idle', 0.16);
    if (S.state === 'deflect' && S.t > 0.34) return moving ? pushOff(0.12) : enter('idle', 0.2);
  } else if (S.state === 'hurt') {
    S.vel.multiplyScalar(Math.max(0, 1 - 8 * dt));
    if (S.t > 0.32 && input.attack) return startCut('slash1');
    if (S.t > 0.3 && moving && !S.air) return pushOff(0.14);
    if (S.t > 0.5 && !S.air) return enter('idle', 0.2);
  } else if (meta.air && moreMoves(dt, input, moving)) {
    // sprint, jump, dash and slide: below
  } else if (CUTS[S.state]) {
    const C = CUTS[S.state], hits = m.play.hits || ['hit'];           // most cuts land once; the flurry, five times
    if (S.pre > 0) { S.pre -= dt; S.t = 0; her.curT = 0; }           // coming up out of a slide, or darting in after him: the cut waits a moment
    const tHit = timeOfMark(S.state, hits[0]), tCancel = timeOfMark(S.state, 'arrive', m.play.cancel_after_arrive ?? 0.08), tRec = timeOfMark(S.state, 'recover');
    const hop = S.state === 'fall' && S.t < tHit;                     // off the ground in the falling cut: nothing else until she is down
    if (input.attack) S.buffered = 'cut';
    if (input.jump) S.buffered = 'jump';
    if (input.back && !hop) { if (moving && meta.dash && S.cool <= 0) return startDash(); S.buffered = 'back'; }   // a dash breaks a cut off at any moment (the old build's rule)
    const gap = F.state === 'dead' ? 99 : toFoe().length(), ready = !(S.pre > 0), tStep = C.step ? Math.max(0, tHit - C.step) : 0;
    if (!(S.cutHold && S.t < tHit + 0.1)) S.cutV *= Math.exp(-TUNE.cutDrag * dt);   // what she came in with dies away as she cuts (at once, when nobody is ahead of her)
    const tLast = timeOfMark(S.state, hits[hits.length - 1]), tNext = timeOfMark(S.state, hits[Math.min(S.hitN, hits.length - 1)]);
    const homing = S.home > 0 && gap < 99 && S.t < tLast;             // closing on him: to be there by the next time the blade lands
    const stepV = homing ? Math.min(S.home, Math.max(0, gap - (C.close ?? 1.5))) / Math.max(tNext - S.t, dt) : S.t < tHit ? S.stepD / Math.max(tHit - tStep, 0.05) : 0;
    let v = Math.max(S.cutV > 0.3 ? S.cutV : 0, S.t >= tStep ? Math.min(26, stepV) : 0);   // and the step in before the cut lands
    if (gap < 99) v = Math.min(v, Math.max(0, gap - (C.close ?? 1.5)) / Math.max(dt, 1e-3));   // never into him
    S.vel.copy(fwd()).multiplyScalar(v);
    if (homing) { S.home = Math.max(1e-6, S.home - v * dt); S.yaw = yawOf(toFoe()); }   // and she stays on him until it lands
    if ((S.cutV > 1.5 || v > 6) && Math.random() < 0.7) puff(hero.position.clone().addScaledVector(fwd(), 0.4), 0.5, 0.2);
    if (S.state === 'wheel') {                                        // the wheel: the whole of her turns once to her right, fast out of the cut and easing home
      const u = (S.t - timeOfMark('wheel', 'spin')) / TUNE.wheelTime;
      S.spin = u > 0 && u < 1 ? -2 * Math.PI * (1 - (1 - u) ** 2) : 0;
      if (S.spin && Math.random() < 0.8) puff(hero.position.clone().addScaledVector(dirOf(S.yaw + S.spin), 0.7), 0.55, 0.2);
    }
    if (S.state === 'fall') {                                         // the fall: a hop that has her back on the floor as the cut lands
      const t0 = timeOfMark('fall', 'hop'), u = (S.t - t0) / (tHit - t0);
      S.y = u > 0 && u < 1 ? TUNE.hop * 4 * u * (1 - u) : 0;
      if (!S.hopped && u > 0) { S.hopped = true; sound.push(0.9); puff(hero.position, 0.8); }
    }
    if (ready && !S.whooshed && S.t >= tHit - 0.05) { S.whooshed = true; if (S.state === 'wheel') sound.spin(); else sound.whoosh(C.air ?? 1); }
    while (ready && S.hitN < hits.length && S.t >= timeOfMark(S.state, hits[S.hitN])) {
      const k = S.hitN++;
      if (k > 0) sound.whoosh(0.72 + 0.06 * k);
      if (S.state === 'fall') slam();
      hit(S.state, k);
    }
    if (S.t >= tCancel && S.buffered === 'cut') return startCut(C.next, C.into ?? 0.04);
    if (S.t >= tCancel && S.buffered === 'jump' && meta.air) return startJump();   // a jump takes her out of a cut once it has landed
    if (S.t >= tCancel && S.buffered === 'back') return enter('backstep', 0.03);
    if (S.t >= tRec && moving) return pushOff(0.12);
    if (S.t >= (m.frames - 1) / m.fps) return enter('idle', 0.08);
  } else if (S.state === 'backstep') {
    if (input.attack) S.buffered = 'cut';
    const t0 = timeOfMark('backstep', 'go'), u = S.t - t0 - m.play.burst;       // a burst, then a glide that dies away
    const k = S.t < t0 ? 0 : u < 0 ? 1 : Math.max(0, 1 - u / m.play.glide) ** 2;
    S.vel.copy(fwd()).multiplyScalar(m.play.speed * k);
    if (k > 0.05 && Math.random() < 0.6) puff(hero.position.clone().addScaledVector(fwd(), 0.25), 0.5 + k);
    if (S.t >= timeOfMark('backstep', 'recover') && S.buffered === 'cut') return startCut('slash1');
    if (S.t >= timeOfMark('backstep', 'recover') && moving) return pushOff(0.12);
    if (S.t >= (m.frames - 1) / m.fps) return enter('idle', 0.08);
  } else if (S.state === 'kill') {
    const K = S.kill, tS = timeOfMark('kill', 'strike');
    const spot = foe.root.position.clone().addScaledVector(K.dir, TUNE.killGap), u = Math.min(1, S.t / 0.16);
    hero.position.lerpVectors(K.from, spot, 1 - (1 - u) ** 2);          // she is in front of him at once: the step is not shown, only its dust
    if (u < 1 && Math.random() < 0.8) puff(hero.position, 0.7);
    S.vel.set(0, 0, 0);
    if (!K.struck && her.curT >= tS - 1 / 60) { K.struck = true; her.curT = tS - 1 / 60 - 1e-3; sound.strike(); }
    else if (K.struck && !K.released) {
      K.film += dt;
      her.curT = K.film * HELD < 1 ? tS - 1 / 60 - 1e-3 : tS + K.film - 1 / HELD;   // the coil is held for the streak; after it she is already done
      if (K.film * HELD >= FILM_TOTAL) { K.released = true; release(); }
    }
    if (K.released) {
      K.tRel += dt;
      if (K.tRel > 0.6 && moving) { S.kill = null; return pushOff(0.15); }
      if (K.tRel > 1.3) { S.kill = null; return enter('idle', 0.25); }
    }
    return;
  }
  if (S.air && S.state !== 'dash') {                                  // the old build's fall: heavier coming down, a short hang at the top
    S.vy -= TUNE.gravity * (S.vy < 0 ? 1.3 : 1) * (Math.abs(S.vy) < 2.2 ? 0.72 : 1) * (S.state === 'aircut' && S.hang > 0 ? 0.12 : 1) * dt;
    S.y += S.vy * dt;
    if (S.y <= 0 && S.vy < 0) land();
  }
  const turned = Math.atan2(Math.sin(S.yaw - yawWas), Math.cos(S.yaw - yawWas)), mt = meta[her.cur];
  if (Math.abs(turned) > 1e-4 && mt?.contact && !S.air && (S.state === 'run' || S.state === 'stop')) {   // a turn swings her about the foot that is on the ground, so that foot does not slide
    const i = Math.min(mt.frames - 1, Math.floor(her.clock(her.cur, her.curT) * mt.fps)), side = mt.contact.l[i] ? 'l' : mt.contact.r[i] ? 'r' : null;
    if (side) {
      const foot = world(her.bones['ball_' + side]), rel = hero.position.clone().sub(foot).setY(0).applyAxisAngle(new THREE.Vector3(0, 1, 0), turned);
      hero.position.x = foot.x + rel.x; hero.position.z = foot.z + rel.z;
    }
  }
  hero.position.addScaledVector(S.vel, dt);
  hero.position.y = S.y + (S.state === 'dash' && !S.air ? 0.04 : 0);
  for (const e of enemies) {                                          // she does not walk through any of them
    if (e.F.state === 'gone' || e.F.state === 'dead') continue;
    const d = hero.position.clone().sub(e.A.root.position).setY(0), gap = d.length();
    if (gap < 0.7 && gap > 1e-4) {
      hero.position.addScaledVector(d, (0.7 - gap) / gap);
      S.vel.addScaledVector(d, -Math.min(0, S.vel.dot(d)) / (gap * gap));   // and loses the speed that carried her into him
    }
  }
}
const held = () => S.kill && S.kill.struck && !S.kill.released;      // the graphic frames: the world waits
function updateFoe(dt) {
  if (held()) return;
  const was = cur;
  for (const e of enemies) { if (e.F.state === 'gone') continue; bind(e); updateFoeOne(dt); }
  spread();
  bind(was);
  waveStep();
  bind(focus(was));
}
function updateFoeOne(dt) {
  F.t += dt; foe.curT += dt * (F.state === 'walk' ? (K().speed ?? 1) : 1);
  const to = toFoeFrom(lead()).negate(), want = yawOf(to);           // from him to whoever is in your hands
  if (F.state === 'idle' || F.state === 'walk') foeThink(dt, to, want);
  else if (F.state === 'wind' || F.state === 'follow') foeCut(dt, to);
  else if (F.state === 'stagger') { if (F.t > TUNE.stagger) { F.cool = 0.5 + Math.random() * 0.5; foeEnter('idle', 'him_idle', 0.2); } }
  else if (F.state === 'recoil1') { if (foe.done()) { F.hits = 0; foeEnter('idle', 'him_idle', 0.18); } }
  else if (F.state === 'recoil2') {                                   // thrown open: with his sword gone he goes down; with it, he gathers himself
    if (foe.done()) { if (F.sw) foeEnter('fall', 'him_fall', 0); else if (F.t > 0.42) { F.hits = 0; foeEnter('idle', 'him_idle', 0.3); } }
  } else if (F.state === 'pierced') { if (foe.done()) { F.hits = 0; foeEnter('idle', 'him_idle', 0.2); } }
  else if (F.state === 'fall') { if (foe.done()) foeEnter('kneel', 'him_kneel', 0.05); }
  else if (F.state === 'kneel') {
    if (S.state === 'kill') { if (Math.abs(Math.atan2(Math.sin(want - F.yaw), Math.cos(want - F.yaw))) < 1.3) F.yaw = turn(F.yaw, want, 5 * dt); }
    else if (PAIR.on) mendStep();
    else if (F.t > 6) { F.hits = 0; F.hp = Math.round(0.4 * TUNE.foeHp); takeSword(); foeEnter('idle', 'him_idle', 0.5); }      // left alone, he gets up, with less in him
  } else if (F.state === 'out') {                                       // worn out: he lies where he fell, and another comes
    while (F.thuds.length && F.t >= F.thuds[0][0]) sound.thud(F.thuds.shift()[1]);
    if (F.t > 3.2) retire();
  } else if (F.state === 'dead') {
    if (!F.headOff && F.t >= 3 / 60) { F.headOff = true; headLoose(foe, true); }
    const neck = world(foe.bones.neck_01), right = new THREE.Vector3(Math.sin(S.yaw), 0, Math.cos(S.yaw));
    if (F.bled === 0 && F.t >= 0.04) { F.bled = 1; bleed(neck, 150, right, 5.2, 0.75, 1.0); }
    else if (F.bled >= 1 && F.bled < 9 && F.t >= 0.04 + F.bled / HELD) { F.bled++; bleed(neck, 16, right, 3, 0.4, 0.9); bleed(world(foe.bones.head), 4, right, 1, 1.2, 0.5); }
    while (F.thuds.length && F.t >= F.thuds[0][0]) sound.thud(F.thuds.shift()[1]);
    if (F.t > 5) retire();
  }
  foe.root.position.addScaledVector(F.vel, dt);
  if (F.vel.length() > 0.9 && Math.random() < 0.6) puff(foe.root.position, 0.6);
  F.vel.multiplyScalar(Math.max(0, 1 - 9 * dt));
  if (F.sw) {                                                         // his sword, beaten out of his hand
    const sw = foe.sword;
    if (!F.sw.landed) {
      F.sw.vel.y -= 9.8 * dt;
      sw.position.addScaledVector(F.sw.vel, dt);
      sw.rotateOnWorldAxis(F.sw.axis, 13 * dt);
      if (sw.position.y < 0.05 && F.sw.vel.y < 0) { F.sw.landed = true; sw.position.y = 0.05; sound.clang(); }
    }
  }
}
function dropSword(to, side) {
  if (F.sw || !foe.sword) return;
  const sw = foe.sword;
  F.swHome = { parent: sw.parent, p: sw.position.clone(), q: sw.quaternion.clone(), s: sw.scale.clone() };
  scene.attach(sw);
  F.sw = { vel: to.clone().multiplyScalar(2.2).addScaledVector(side, 2.6).setY(4.6), axis: new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.3, Math.random() - 0.5).normalize(), landed: false };
}
function takeSword() {
  if (!F.sw) return;
  const sw = foe.sword, h = F.swHome;
  h.parent.add(sw);
  sw.position.copy(h.p); sw.quaternion.copy(h.q); sw.scale.copy(h.s);
  F.sw = null;
}
function headLoose(A, off) { for (const o of A.skinned) if (o.userData.neck) o.geometry.setAttribute('skinIndex', o.userData.neck[off ? 1 : 0]); }   // the head's own share of the neck: with him, or gone with the head
function retire() {                                                    // the man now bound leaves the floor: killed and lain a while, or worn out
  takeSword();
  F.state = 'gone'; F.atk = null; F.glint = 0; F.pending = 0;
  foe.root.visible = false; foe.root.position.set(9999, 0, 0);
  for (const b of spareBits) b.parent?.remove(b);
  spareBits.length = 0;
  clearSeams();
}
function spawn(e, n, of) {                                             // one of the pool comes in: ahead of whoever is in your hands, the n-th of `of`, spread to the sides
  bind(e);
  takeSword();
  headLoose(foe, false);
  Object.assign(F, { headOff: false, hits: 0, hp: e.kind.hp ?? TUNE.foeHp, cool: 1.2 + Math.random() * 0.8 + 0.6 * n, atk: null, glint: 0, pending: 0, spares: PAIR.on ? e.kind.spares ?? 0 : 0, downBy: null, bled: 0 });
  F.vel.set(0, 0, 0);
  const yaw0 = PAIR.on && PAIR.who === 'clyde' ? CL.yaw : S.yaw;
  const dir = dirOf(yaw0 + (of > 1 ? (n / (of - 1) - 0.5) * 1.4 : wave > 0 ? (Math.random() - 0.5) * 2 : 0));
  const at = lead().position.clone().setY(0).addScaledVector(dir, wave > 0 ? 8 + Math.random() * 3 : 5);
  foe.root.visible = true; foe.root.position.copy(at);
  F.yaw = yawOf(dir.clone().negate());
  foeEnter('idle', 'him_idle', 0);
  for (let k = 0; k < 6; k++) puff(at, 1);
  foe.root.rotation.y = F.yaw; foe.pose(0, false); foe.root.updateMatrixWorld(true);
  if (PAIR.on) spareMake();
}
function waveStep() {                                                 // when the floor is empty, the next of them come
  if (enemies.some((e) => e.F.state !== 'gone')) return;
  wave++;
  const list = WAVES[wave < WAVES.length ? wave : WAVES.length > 1 ? 1 + ((wave - 1) % (WAVES.length - 1)) : 0];
  list.forEach((i, n) => spawn(enemies[i], n, list.length));
}
function restart() {                                                  // everyone off the floor; the waves begin again
  const was = cur;
  for (const e of enemies) { bind(e); retire(); }
  bind(was);
  wave = -1;
  for (const B of bolts) scene.remove(B.m);
  bolts.length = 0; S.charged = false; CL.charged = false;
}
const attacking = () => enemies.filter((e) => e.F.state === 'wind' || e.F.state === 'follow').length;
function spread() {                                                   // they do not stand inside one another
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j];
    if (['gone', 'dead', 'out'].includes(a.F.state) || ['gone', 'dead', 'out'].includes(b.F.state)) continue;
    const d = a.A.root.position.clone().sub(b.A.root.position).setY(0), g = d.length();
    if (g < 0.95 && g > 1e-4) { d.multiplyScalar(0.5 * (0.95 - g) / g); a.A.root.position.add(d); b.A.root.position.sub(d); }
  }
}
function focus(keep) {                                                // the man being dealt with: near, in front, and most of all the one about to cut
  if (S.state === 'kill' && S.kill && S.kill.e) return S.kill.e;
  const L = lead().position, f = PAIR.on && PAIR.who === 'clyde' ? dirOf(CL.yaw) : fwd();
  let best = null, score = 1e9;
  for (const e of enemies) {
    if (['gone', 'dead', 'out'].includes(e.F.state)) continue;
    const to = e.A.root.position.clone().sub(L).setY(0), d = to.length();
    const sc = d - 2.2 * Math.max(0, to.normalize().dot(f)) - (e.F.state === 'wind' ? 1.5 : 0) - (e === keep ? 0.4 : 0);
    if (sc < score) { score = sc; best = e; }
  }
  return best || keep || cur;
}

// --- a soft dark patch under each figure, so neither floats. Her real shadow is kept; his is often missing: the 3D library
// stops drawing a figure's shadow a couple of metres to one side of where the sun is aimed (not found why, 2026-11-17).
let blobTex = null;
function blobStep() {
  if (!blobTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(18,10,8,0.55)'); g.addColorStop(0.6, 'rgba(18,10,8,0.28)'); g.addColorStop(1, 'rgba(18,10,8,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    blobTex = new THREE.CanvasTexture(c);
  }
  for (const A of [her, clyde, ...enemies.map((e) => e.A)]) {
    if (!A) continue;
    if (!A.blob) { A.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); ground.add(A.blob); }
    A.blob.visible = A.root.visible;
    if (!A.root.visible) continue;
    const p = world(A.bones.pelvis);
    A.blob.position.set(p.x, 0.004, p.z);
    A.blob.scale.setScalar(1.1 + 0.5 * Math.max(0, 1 - p.y));          // wider when the body is low
  }
}

// --- dust: flat discs on the floor that spread and fade ----------------------------------------------------------------------------
const dust = [];
const dustGeo = new THREE.CircleGeometry(0.5, 20);
function puff(at, size, spread = 0.5) {
  let d = dust.find((x) => x.life <= 0);
  if (!d) {
    if (dust.length >= 60) return;
    d = { mesh: new THREE.Mesh(dustGeo, new THREE.MeshBasicMaterial({ color: 0xd8c8bc, transparent: true, depthWrite: false })), life: 0 };
    d.mesh.rotation.x = -Math.PI / 2;
    ground.add(d.mesh);
    dust.push(d);
  }
  d.life = 1; d.size = size * (0.5 + Math.random() * 0.5);
  d.mesh.position.set(at.x + (Math.random() - 0.5) * spread, 0.01 + Math.random() * 0.01, at.z + (Math.random() - 0.5) * spread);
}
function dustStep(dt) {
  for (const d of dust) {
    d.life = Math.max(0, d.life - dt * 2.2);
    d.mesh.visible = d.life > 0;
    d.mesh.scale.setScalar(d.size * (1.6 - d.life));
    d.mesh.material.opacity = 0.35 * d.life;
  }
}
// --- blood: drops that fly and fall, and stay where they land ------------------------------------------------------------------------
const DROPS = 300, STAINS = 500, drops = [];
const dropMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0x9a0d16 }), DROPS);
const stainMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5c080c, transparent: true, opacity: 0.92, depthWrite: false }), STAINS);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V3 = new THREE.Vector3(), ZAX = new THREE.Vector3(0, 0, 1);
let stainAt = 0;
for (let i = 0; i < DROPS; i++) { drops.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0 }); dropMesh.setMatrixAt(i, ZERO); }
for (let i = 0; i < STAINS; i++) stainMesh.setMatrixAt(i, ZERO);
dropMesh.frustumCulled = stainMesh.frustumCulled = false;
ground.add(dropMesh, stainMesh);
function bleed(at, n, dir, speed, spread, up) {                       // n drops from a point, mostly along dir, thrown upward
  const d = dir.clone().setY(0).normalize(), s = new THREE.Vector3(-d.z, 0, d.x);
  for (const q of drops) {
    if (n <= 0) break;
    if (q.on) continue;
    n--;
    const a = (Math.random() + Math.random() - 1) * spread * 1.6, v = (0.3 + 0.7 * Math.random()) * speed;
    q.on = true; q.r = 0.007 + Math.random() * 0.014;
    q.p.copy(at);
    q.v.copy(d).multiplyScalar(Math.cos(a) * v).addScaledVector(s, Math.sin(a) * v * 0.8).setY((0.25 + Math.random() * 0.9) * v * 0.55 * up);
  }
}
function bloodStep(dt) {
  drops.forEach((q, i) => {
    if (!q.on) return dropMesh.setMatrixAt(i, ZERO);
    q.v.y -= 9.8 * dt;
    q.p.addScaledVector(q.v, dt);
    if (q.p.y <= 0.012) {
      q.on = false;
      const r = q.r * (3 + Math.random() * 5);
      M4.compose(V3.set(q.p.x, 0.006 + stainAt * 1e-5, q.p.z), Q4.identity(), new THREE.Vector3(r, 1, r * (0.7 + Math.random() * 0.6)));
      stainMesh.setMatrixAt(stainAt, M4);
      stainAt = (stainAt + 1) % STAINS;
      stainMesh.instanceMatrix.needsUpdate = true;
      return dropMesh.setMatrixAt(i, ZERO);
    }
    const sp = q.v.length();
    Q4.setFromUnitVectors(ZAX, V3.copy(q.v).multiplyScalar(1 / Math.max(sp, 1e-4)));
    M4.compose(q.p, Q4, V3.set(q.r, q.r, q.r * (1.5 + sp * 0.9)));
    dropMesh.setMatrixAt(i, M4);
  });
  dropMesh.instanceMatrix.needsUpdate = true;
}

// --- the kill's look, a film frame at a time ----------------------------------------------------------------------------------------
function beatNow() {
  if (!held()) return null;
  let f = Math.floor(S.kill.film * HELD + 1e-4);
  for (const [name, n] of BEATS) { if (f < n) return [name, f]; f -= n; }
  return null;
}
function screen(v) { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * innerWidth, (-p.y * 0.5 + 0.5) * innerHeight]; }
let lookKey = '', fxDirty = false;
function look(b) {
  const key = b ? b[0] + b[1] + (S.flashes ? '' : 'q') : '';
  if (key === lookKey) return;
  lookKey = key;
  let sil = null, bg = WORLD_BG, inv = false, cres = -1, ringI = -1, draw = null, figs = true;
  if (b) {
    const [name, i] = b;
    if (name === 'streak') draw = 'streak';
    else if (name === 'invert') { inv = S.flashes; cres = 0; }
    else if (name === 'hold') { cres = 1 + i; ringI = i; }
    else if (name === 'dark') draw = 'dark';
    else if (name === 'cutline') draw = 'cutline';
    else if (name === 'red') { sil = 0xffffff; bg = null; draw = 'red'; }
    else if (!S.flashes) { sil = 0x78787c; bg = 0x060608; draw = 'calm'; }          // flashes off: the strobe is one steady dark frame
    else {
      const v = [0, 1, 2, 5][i];
      draw = 'strobe' + v;
      if (v === 0) { sil = 0x0a0a0c; bg = 0xfafaf8; } else if (v === 1) { sil = 0xebebeb; bg = 0x060608; } else if (v === 2) { sil = 0x0c0c0e; bg = null; } else { sil = 0; bg = 0x060608; figs = false; }
    }
    if (name === 'strobe' || name === 'red') sound.tick(i);
    if (name === 'red' && i === 0) sound.red();
  }
  const graphic = sil !== null;
  ground.visible = !graphic;
  scene.background = bg === null ? null : new THREE.Color(bg);
  for (const A of [her, clyde, ...enemies.map((e) => e.A)]) {
    if (!A) continue;
    for (const o of A.meshes) { o.material = graphic ? o.userData.sil : o.userData.lit; if (graphic) o.material.color.setHex(sil); o.visible = figs; }
  }
  for (const e of enemies) {                                           // what is not a figure's own surface waits outside the graphic frames
    e.spares.forEach((m, k) => (m.visible = !graphic && k < e.F.spares));
    for (const m of e.seams) m.visible = !graphic;
  }
  for (const L of loose) L.m.visible = !graphic;
  if (clyde) clyde.edge.visible = !graphic;
  renderer.domElement.style.filter = inv ? 'invert(1)' : '';
  crescents.forEach((c, k) => (c.visible = k === cres));
  ring.visible = ringI >= 0;
  if (ringI >= 0) { ring.scale.setScalar(0.35 + 0.28 * ringI); ring.material.opacity = 0.6 * (1 - ringI / 6); }
  if (draw) {
    const n = screen(world(foe.bones.neck_01)), a = screen(hero.localToWorld(cutA.clone())), c = screen(hero.localToWorld(cutB.clone()));
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    fx.draw(draw, b[1], n, [(c[0] - a[0]) / L, (c[1] - a[1]) / L], innerHeight / 720, S.kill.seed);
    fxDirty = true;
  } else if (fxDirty) { fx.clear(); fxDirty = false; }
}

const clock = new THREE.Clock();
const stateEl = document.getElementById('state'), noteEl = document.getElementById('note');
function sheet(name) {                                               // ?sheet=<clip>&n=8&view=side|front|back|play: n frames of one clip in one picture (&from=&to= for a stretch of it, frames counted from 0)
  document.getElementById('hud').style.display = 'none';
  const A = name.startsWith('him_') ? foe : her, other = A === her ? foe : her;
  const m = meta[name], n = +(Q.get('n') || (m.loop ? 8 : m.frames)), cols = Math.min(n, +(Q.get('cols') || 8)), rows = Math.ceil(n / cols);
  const w = Math.floor(innerWidth / cols), h = Math.floor(innerHeight / rows), view = Q.get('view') || 'side';
  const eye = { side: [0.1, 1.05, 2.7], front: [2.7, 1.2, 0.4], back: [-2.7, 1.45, 0.8], play: [-3.2, 1.9, 1.3] }[view];
  const f0 = +(Q.get('from') || 0), f1 = +(Q.get('to') || 0);
  renderer.setScissorTest(true);
  camera.aspect = w / h; camera.fov = 50; camera.updateProjectionMatrix();
  camera.position.set(...eye); camera.lookAt(0.1, 0.95, 0);
  other.root.visible = false;
  A.root.position.set(0, 0, 0); A.root.rotation.y = 0;
  sun.position.set(-6, 12, 5); sun.target.position.set(0, 0, 0); rim.position.set(8, 5, -4);
  A.cur = name; A.prev = null;
  for (let i = 0; i < n; i++) {
    A.curT = (f1 ? f0 + i * (f1 - f0) / Math.max(1, n - 1) : m.loop ? i * (m.frames - 1) / n : i * Math.max(1, Math.floor(m.frames / n))) / m.fps;
    hands.undo(); hisHands.undo();
    A.pose(0, false);
    A.root.updateMatrixWorld(true);
    (A === her ? hands : hisHands).update(9, A === her ? FREE_HAND[name] || 'relax' : 'relax');
    if (A === her) showStroke();
    A.skinned.forEach((o) => { o.skeleton.frame = -1; });          // the renderer poses a skeleton once a frame: ask again per tile
    const x = (i % cols) * w, y = innerHeight - (Math.floor(i / cols) + 1) * h;
    renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
    renderer.render(scene, camera);
  }
  stateEl.textContent = `${name}: ${n} of ${m.frames} frames, ${view}`;
}
function frame() {
  if (Q.get('sheet')) return sheet(Q.get('sheet'));
  if (S.paused) return;                                               // testing: the page is stepped by hand
  tick(Math.min(clock.getDelta(), 0.05));
}
const kept = { attack: false, back: false, jump: false, slide: false, cross: false, parry: false };   // presses made while the world holds
function tick(dt) {                                                  // one step of the game and one picture (also called by hand when testing)
  const input = readInput(dt);
  const solo = Q.get('play');
  if (!solo) bind(focus(cur));                                        // the man being dealt with, for everything of hers that asks about "him"
  const hers = !PAIR.on || (PAIR.who === 'vee' && !PAIR.cross && PAIR.open <= 0);   // the pair: her parry answers only while she is the one in your hands
  if (!solo && meta.parry) parryStep(dt, hers ? input : BLANK);      // the parry is read every frame, even while the world holds (the old build's rule)
  if (solo) { const A = solo.startsWith('him_') ? foe : her; A.curT += dt; if (!meta[solo].loop && A.curT > (meta[solo].frames + 20) / meta[solo].fps) A.curT = 0; }
  else if (S.hitstop > 0) {                                           // the world holds for a moment when a cut lands
    S.hitstop -= dt;
    for (const k in kept) if (input[k] && (k !== 'parry' || !hers)) kept[k] = true;   // a press made in the hold is not lost: it is read the moment the world moves again (her parry is read in the hold itself)
  } else {
    for (const k in kept) if (kept[k]) { input[k] = true; kept[k] = false; }
    if (PAIR.on) pairStep(dt, input); else update(dt, input);
    updateFoe(dt); leanStep(dt);
  }
  sound.slide(S.state === 'slide' ? Math.min(1, 0.25 + S.vel.length() / 7) : 0);
  sound.air(S.state === 'run' || S.state === 'stop' ? Math.min(1, S.vel.length() / TUNE.runSpeed) : 0);
  hero.rotation.y = S.yaw;
  for (const e of enemies) { e.A.root.rotation.y = e.F.yaw; e.A.model.position.x = S.hitstop > 0 && e === cur ? (Math.random() - 0.5) * 0.05 : 0; }   // the one struck shudders while the world holds
  if (clyde) clyde.root.rotation.y = CL.yaw;
  dustStep(dt); scarStep(held() ? 0 : dt); bloodStep(held() ? 0 : dt);
  if (PAIR.on) { looseStep(held() ? 0 : dt); boltsStep(held() || S.hitstop > 0 ? 0 : dt); }
  hands.undo(); for (const e of enemies) e.hands.undo(); if (clydeHands) clydeHands.undo(); life.undo(); leanUndo();           // taken off in the reverse of the order they were put on
  her.pose(dt, S.stepped); for (const e of enemies) if (e.F.state !== 'gone') e.A.pose(dt, false); if (clyde) clyde.pose(dt, false);   // dt here only moves the blend between two clips
  leanPose();
  const live = held() ? 0 : dt, him = !gone() && !F.headOff;
  life.body(live, { state: CUTS[S.state] || ['aircut', 'parry', 'deflect', 'hurt'].includes(S.state) ? 'slash1' : S.state, yaw: S.yaw, speed: Math.min(1, S.vel.length() / TUNE.runSpeed), pitch: S.pitch, roll: S.roll, watch: him && !S.spin ? world(foe.bones.head) : null, armSwing: meta.run.real ? 0 : 1 });
  handStep(dt);
  life.blade_(live);
  for (const e of enemies) if (e.F.state === 'out') { const h = e.A.bones.head; h.position.copy(e.A.headRest[0]); h.quaternion.copy(e.A.headRest[1]); }   // worn out, not killed: he goes down the way the killed do, but his head stays on him
  for (const e of enemies) if (!e.F.headOff && e.F.state !== 'gone') for (const [b, s] of e.A.stumps) { s.position.copy(b.position); s.quaternion.copy(b.quaternion); }
  showStroke();
  scene.updateMatrixWorld();
  soft.update(live, S.vel);
  blobStep();

  // The kill is seen from where the judged video's camera stood: behind her right shoulder, higher and tighter, him to her right.
  const view = Q.get('view'), inKill = S.state === 'kill' && (!S.kill.released || S.kill.tRel < 0.8);
  if (inKill) { S.camYaw = turn(S.camYaw, S.yaw + 0.3, 5 * dt); S.camPitch += (0.2 - S.camPitch) * Math.min(1, 5 * dt); }   // so the hand-back to the following camera is short
  S.killCam += ((inKill ? 1 : 0) - S.killCam) * Math.min(1, (inKill ? 10 : 3) * dt);
  S.fovKick = Math.max(0, S.fovKick - dt * 7);
  const wide = TUNE.fov + TUNE.runFov * S.speedK;                    // a little wider at a run
  camera.fov = wide + (TUNE.killFov - wide) * S.killCam - 2.5 * S.fovKick; camera.aspect = (innerWidth || 1280) / (innerHeight || 720); camera.updateProjectionMatrix();   // (a hidden window has no size)
  const f = dirOf(S.camYaw), r = new THREE.Vector3(Math.sin(S.camYaw), 0, Math.cos(S.camYaw));
  const lp = PAIR.cross ? PAIR.cross.a : lead().position.clone().setY(0), ly = lead() === hero ? S.y : CL.y;   // the camera stays with whoever is in your hands; through a crossing it stays where you stood
  if (S.camAt.distanceTo(lp) > 3) S.camAt.copy(lp);
  S.camAt.lerp(lp, 1 - Math.exp(-TUNE.camLag * dt));                   // the camera trails her: she pulls ahead off a start and it settles on a stop
  S.camY += (ly - S.camY) * Math.min(1, 7 * dt);                       // the camera rises with a jump, a little behind her
  const aim = S.camAt.clone().addScaledVector(r, TUNE.camSide).setY(TUNE.camAim + 0.6 * S.camY);
  const hf = fwd(), hr = new THREE.Vector3(Math.sin(S.yaw), 0, Math.cos(S.yaw));
  const kEye = hero.position.clone().addScaledVector(hf, -3.4).addScaledVector(hr, 1.3).setY(1.9), kAim = hero.position.clone().addScaledVector(hf, 0.6).addScaledVector(hr, 0.05).setY(0.95);
  if (view === 'side') { camera.position.copy(lp).add(new THREE.Vector3(0.9, 1.1, 5.2)); camera.lookAt(lp.x + 0.9, 1.0, lp.z); }
  else if (view === 'front') { camera.position.copy(lp).add(new THREE.Vector3(4.6, 1.3, 0.6)); camera.lookAt(lp.x, 1.0, lp.z); }
  else {
    camera.position.copy(aim).addScaledVector(f, -TUNE.camDist * Math.cos(S.camPitch)).setY(TUNE.camAim + 0.6 * S.camY + TUNE.camDist * Math.sin(S.camPitch));
    camera.position.lerp(kEye, S.killCam);
    if (S.shake > 0) { S.shake -= dt; camera.position.x += (Math.random() - 0.5) * 0.07; camera.position.y += (Math.random() - 0.5) * 0.07; }
    camera.lookAt(aim.lerp(kAim, S.killCam));
  }
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  look(beatNow());
  if (S.hitstop <= 0 && enemies.some((e) => e.F.glint > 0)) {         // the warning: a star on a blade, swelling and gone, before it lands
    fx.clear();
    fxDirty = false;
    for (const e of enemies) {
      if (!(e.F.glint > 0) || !e.A.sword) continue;
      e.F.glint -= dt;
      const k = Math.sin(Math.PI * Math.min(1, 1 - e.F.glint / 0.37));
      if (e.F.glint > 0) { fx.star(fx.over, screen(e.A.sword.localToWorld(new THREE.Vector3(0, 0, -0.55))), '#fff', 150 * k, 60 * k, innerHeight / 720); fxDirty = true; }
    }
  }
  if (S.spark && !held()) {                                          // a cut landing: one white glint where it bit, two frames
    S.spark.t -= dt;
    fx.clear();
    if (S.spark.t > 0) { fx.spark(screen(S.spark.at), innerHeight / 720); fxDirty = true; } else { S.spark = null; fxDirty = false; }
  }
  sun.position.copy(lp).add(new THREE.Vector3(-6, 12, 5));
  sun.target.position.copy(lp);
  rim.position.copy(lp).add(new THREE.Vector3(8, 5, -4));
  rim.target.position.copy(lp);
  renderer.render(scene, camera);
  if (noteEl) { noteEl.textContent = PAIR.on && PAIR.noteT > 0 ? PAIR.note : ''; noteEl.style.opacity = Math.min(1, PAIR.noteT / 0.4); }
  const pairLine = PAIR.on ? `in your hands: ${PAIR.who === 'vee' ? 'Vee' : clyde.own ? 'Clyde' : 'Clyde (a stand-in)'}${S.charged ? '   her blade carries power' : ''}${CL.charged ? '   his gun holds power' : CL.rock ? '   his gun holds ground' : ''}${CL.armed ? '' : '   NO GUN'}   Life ${Math.max(0, PAIR.life)} of ${TUNE.lifeMax}   his spares ${F.spares}   finished ${PAIR.finished}   worn out ${PAIR.worn}${PAIR.out > 0 ? '   Vee is down for ' + PAIR.out.toFixed(1) + ' s' : ''}\n` : '';
  stateEl.textContent = pairLine + `${S.state}  frame ${Math.min(frameOf(her.cur, her.curT), meta[her.cur].frames)}/${meta[her.cur].frames}   him: ${F.state}\n${S.stepped ? '24-frame look' : 'smooth'}  ${S.vel.length().toFixed(1)} m/s   flashes ${S.flashes ? 'on' : 'off'}   parried ${S.parries}  struck ${S.hurts}  he ${TUNE.foeFights ? 'fights' : 'stands'}${TUNE.foeGuards ? ', guards' : ''}, has ${Math.max(0, F.hp)} of ${K().hp ?? TUNE.foeHp}   sound ${sound.muted ? 'off' : sound.set === 'fal' && sound.loaded ? 'on, new (fal)' : 'on, old (made here)'}`;
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
window.__game = { S, get F() { return F; }, enemies, bolts, arcs, bind, focus, KINDS, get wave() { return wave; }, get cur() { return cur; }, restart, meta, CUTS, strokes, keys, pressed, GUN, enter, tick, startKill, hit, stepsOf, TUNE, PAIR, CL, get seams() { return seams; }, get spareBits() { return spareBits; }, spawn, crossStart, pairReset, get clyde() { return clyde; }, get clydeHands() { return clydeHands; }, get her() { return her; }, get foe() { return foe; }, get hero() { return hero; }, sound, fx, THREE, renderer, scene, camera, get hands() { return hands; }, get hisHands() { return hisHands; }, get soft() { return soft; }, get life() { return life; } };
boot().catch((e) => { document.getElementById('load').textContent = 'Could not load: ' + e.message; console.error(e); });
