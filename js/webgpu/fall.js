// The fall onto Tombaugh (design sheet 6, redrawn for one dome 2026-11-22: https://claude.ai/artifact/3Wjpcfc8QBxXm26V5HYjXc), on the
// WebGPU renderer, behind ?gpu=1. The title's Pluto gives way to it; it ends in Pod Row's street on the two lit windows, where the
// prologue's windows take over (js/descent.js hands its build, its frames, its street and its end to this on this renderer).
// One dive west from 42 km, a single move (js/webgpu/campath.js: the user, 2026-11-23, of the first cut: "it just jolts around with no
// clear cinematic path"): out of the limb's framing, down through the gate's ring standing on the ice, over the port at the shore's foot
// and the shore's blocks, over the dome's east rim and the dead strip's sign, past the Heart's radiator crown, through the glass and down
// Pod Row's street onto the two windows. Pluto as it is: js/webgpu/pluto.js; what was built on it: js/webgpu/tombaugh.js; the street:
// js/webgpu/podrow.js. Everything from the fall is in the town's map frame (Plan.TOWN), in a group turned and placed so that Pod Row's
// street is the set's frame (its origin before the two homes, -z up the street, north-west).
import { Light } from './light.js';
import { Sprites } from './sprites.js';
import { CamPath, KeyPath } from './campath.js';
import { REGION, SUN, WHITE, BASE, shoreX, terrain, ground, sky, veils, light } from './pluto.js';
import { Tombaugh } from './tombaugh.js';
import { PodRow } from './podrow.js';
import * as Globe from './globe.js';
import { route4, HIT as HIT4 } from './route4.js';
import { PASS } from './terrainjs.js';
import { TitleGPU } from './title.js';

const R2 = Math.SQRT1_2, deg = Math.PI / 180;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (a, b, c, d) => (x) => sstep(a, b, x) * (1 - sstep(c, d, x));

// a smooth curve through values at times that never overshoots between them (Fritsch and Carlson)
function mono(ts, ys) {
  const n = ts.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, ts[i + 1] - ts[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (ts[i + 1] - ts[i - 1])) / ((2 * ts[i + 1] - ts[i] - ts[i - 1]) / d[i - 1] + (ts[i + 1] + ts[i] - 2 * ts[i - 1]) / d[i]);
  return (t) => {
    if (t <= ts[0]) return ys[0]; if (t >= ts[n - 1]) return ys[n - 1];
    let i = 0; while (t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], s = (t - ts[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}

// ?fall=2: the minute as directed 2026-11-26 (the review session, approved by the user): one move of about 60 s from the press, the title's
// dive 14 s of it (js/title.js), the fall the other 46, landing on seven composed pictures on the music's beats, the height falling by a
// steady ratio; no choice at the window (you choose who to walk as at the chapel's doors, after the life flash). A rough cut: no new art
const FALL2 = typeof location !== 'undefined' && /[?&]fall=2/.test(location.search);
export const Fall = {
  T: FALL2 ? 53 : 17, F2: FALL2, DIVE: FALL2 ? 7 : 3, // (?fall=2, round four: the cut to the fall in totality at 7.0 s, at rest by 56: js/webgpu/route4.js)
  // (the fall's length; the title's dive before it, from the press)
  // the set's frame (Pod Row's street) from the map's and back: a quarter turn west of north, Pod Row at its origin
  toSet(mx, mz) { const P = Plan.TOWN.pod, dx = mx - P[0], dz = mz - P[1]; return [(dx - dz) * R2, (dx + dz) * R2]; },
  toMap(sx, sz) { const P = Plan.TOWN.pod; return [(sx + sz) * R2 + P[0], (sz - sx) * R2 + P[1]]; },
  // Pod Row: the rehearsal's own, when the page made one (its lights the same objects, so every program made for them is the frame's: three
  // keys a shader to its lights' identities, and an identical street built again compiled every one of them again), else built
  street(M) {
    const P = this.pre; if (!P || M.rehearsal || !P.G) { PodRow.build(M); return; }
    M.root.add(P.G); for (const [k, v] of Object.entries(P.f)) if (k !== 'dv' && k !== 'sel' && k !== 'picked' && k !== 'T') M.f[k] = v;
    for (const x of P.extras) { M.extras.push(x); if (x.fig && x.fig.group && R.actors) R.actors.add(x.fig.group); } P.G = null;
  },
  capturePod(M) { PodRow.capture(M); }, get pod() { return PodRow; }, // (and the street itself, for a check) // (for a check that skips the hold: dev/fall-stills.mjs)

  // The fall and the street compiled behind the page's own loading screen, when the page opens, not after New Game (the user, 2026-11-23:
  // "why are we loading a game mid fall to begin with ... preload this stuff at landing loading"). The windows' memory is built as the story
  // builds it (Pod Row with the mothers, then the fall), held through the same batches as New Game's hold, then put away without being freed:
  // three keeps every shader and pipeline it made, so New Game's own build finds them all made and its hold is a few frames.
  // progress(k): 0 to 1. Resolves when done (or at its cap: the page never waits on it longer than that)
  rehearse(progress = () => {}, cap = 90000) {
    const THREE = window.THREE, t0 = performance.now();
    const M = { def: { id: 'windows' }, t: 0, root: new THREE.Group(), O: new THREE.Vector3(0, 400, 0), kids: [], extras: [], done: false, doneT: 0, f: { sel: 0, picked: null, T: 0 }, rehearsal: true };
    R.scene.add(M.root);
    try { this.street(M); this.build(M).fall = true; } catch (e) { console.error('rehearsal', e); return this.unrehearse(M), Promise.resolve(); }
    const D = M.f.dv; D.rehearsal = true; if (D.load) D.load.style.display = 'none'; D.flash.style.display = 'none';
    // (2026-12-09, perf slice 2: every pipeline asked for side by side, as main.js PlaceWarm does for a place, rather than each frame
    // waiting on its own one after another: 27.6 s of the director's laptop's first load. An object whose pipeline isn't made yet is not
    // drawn; all of them made before the street's probe is taken and again at the end, then one whole frame drawn the frame's own way)
    const be = R.renderer.backend, make = be && be.isWebGPUBackend ? be.createRenderPipeline : null, pend = []; let seen = 0;
    if (make) be.createRenderPipeline = function (ro, promises) { return make.call(this, ro, promises || pend); };
    const drain = async () => { while (pend.length > seen) { const k = pend.length; await Promise.all(pend.slice(seen, k)).catch(() => {}); seen = k; } };
    return new Promise((done) => {
      const step = async () => {
        try {
          if (make && D.batch && D.shown >= D.batch.length && (D.capN || 0) < 2) await drain(); // (the probe sees all of the street)
          for (const x of M.extras) x.update(1 / 60);
          this.tick(M, 0, 1 / 60); PodRow.tick(M, 0);
          const c = Cam.cine, cam = R.camera; if (c) { cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.fov = ((typeof Settings !== 'undefined' && Settings.get('fov')) || 58) + c.fovAdd; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
          WGPU.frame(R); progress(D.progress || 0);
        } catch (e) { console.error('rehearsal', e); D.warm = false; }
        if (D.warm && performance.now() - t0 < cap) { requestAnimationFrame(step); return; }
        if (make) { await drain(); be.createRenderPipeline = make; try { WGPU.frame(R); } catch (e) { console.error('rehearsal', e); } }
        window.__rehLights = Fall.litNow(); this.shelve(M); progress(1); done();
      };
      requestAnimationFrame(step);
    });
  },
  // (dev: the lights a frame would draw with, by kind and where: what the shaders are compiled for)
  litNow() { const out = []; R.scene.traverseVisible((o) => { if (o.isLight) { let q = o.parent, path = []; while (q && path.length < 3) { path.push(q.name || q.type); q = q.parent; } out.push(o.type + (o.castShadow ? '*' : '') + ' < ' + path.join(' < ')); } }); return out.sort(); },
  // the rehearsal kept for New Game, off the scene: the world as it was, the street, the fall and the mothers waiting for street() and build()
  shelve(M) {
    try { this.end(M); this.restore(M); } catch (e) { /* as far as it got */ }
    const S = this.S; this.pre = { S, G: M.f.podRow, f: M.f, extras: M.extras }; this.S = null;
    for (const o of [M.root, S && S.root, M.f.podRow]) if (o && o.parent) o.parent.remove(o);
    for (const x of M.extras) { const g = x.fig && x.fig.group; if (g && g.parent) g.parent.remove(g); } Cam.cine = null;
  },
  // the rehearsal put away: off the scene, the world as it was; nothing freed, so its programs stay made
  unrehearse(M) { try { this.leave(M); } catch (e) { /* as far as it got */ } if (M.root.parent) M.root.parent.remove(M.root); for (const x of M.extras) { const g = x.fig && x.fig.group; if (g && g.parent) g.parent.remove(g); } Cam.cine = null; },
  // what the street's probe must not see: the fall's planet and town, drawn for the fall's camera (their lights stay: a light hidden is a
  // new set of lights, and every material in the street would compile again for it)
  capHide() { const S = this.S; if (!S) return []; if (S.capHide) return S.capHide; const out = [], walk = (g) => { for (const c of g.children) { if (c.isLight) continue; let lit = false; c.traverse((o) => { if (o.isLight) lit = true; }); if (lit) walk(c); else out.push(c); } }; walk(S.root); return (S.capHide = out); },
  tickStreet(M, t) { this.keepHidden(M); PodRow.tick(M, t); },

  build(M) {
    { const P = this.pre; if (P && P.S && !M.rehearsal) { this.pre = null; this.S = P.S; P.S.M = M; M.root.add(P.S.root); this.adopting = true; const D = this.hold(M); this.adopting = false; D.adopted = true; return D; } } // (the rehearsal's fall: above)
    const THREE = window.THREE, TSL = window.TSL, { uniform } = TSL, O = M.O;
    const root = new THREE.Group(); root.name = 'fall'; root.position.copy(O); M.root.add(root);
    const [hx, hz] = this.toSet(0, 0), map = new THREE.Group(); map.position.set(hx, 0, hz); map.rotation.y = -Math.PI / 4; root.add(map);
    const sunW = new THREE.Vector3((SUN[0] - SUN[2]) * R2, SUN[1], (SUN[0] + SUN[2]) * R2);
    const U = { starK: uniform(1), time: uniform(0), cam: uniform(new THREE.Vector3()), pxK: uniform(0.001), g: uniform(REGION.g), sun: uniform(new THREE.Vector3(...SUN)), sunW: uniform(sunW), center: uniform(new THREE.Vector2()), ring: uniform(new THREE.Vector4()), haze: uniform(1) };
    const S = this.S = { M, root, map, U, statics: [] };

    // ── the way down, in the map's frame (x east, y the height, z south) ──
    const st = M.f.stage, sFov = st && st.fov != null ? st.fov : -6, sp = st ? st.pos : [0.5, 2.2, 9], sl = st ? st.look : [0, 4.2, -8], end = this.toMap(sp[0], sp[2]), look = this.toMap(sl[0], sl[2]), lookY = sl[1], endY = sp[1], p12 = this.toMap(0, sp[2] + 85), p13 = this.toMap(0, sp[2] + 32), base = (typeof Settings !== 'undefined' && Settings.get('fov')) || 58, G = REGION.gate;
    const WAY = [
      [52000, 42000, 6000], // 30 km east of the gate, 42 km up: the limb high in the frame, the gate on the ice below it, the shore beyond
      [37000, 19000, -2400],
      [G.x + 400, 4400, G.z - 5300], // through the gate's ring, 2.3 km inside its north arc (its inner face in the Sun, sweeping past)
      [16000, 2800, -3200],
      [11300, 1500, -700], // past the port (on the right): the lander coming down, the tanker venting
      [6400, 1350, -150], // over the shore's blocks, backlit, their shadows reaching toward us
      [3200, 1050, 450], // over the crawler on its road, the shore's top
      [1650, 820, -60], // the dome's east rim, the dead strip's sign below
      [420, 700, -300], // past the Heart's radiator crown (on the left)
      [-150, 660, -330],
      [-420, 560, -480], // turning north-west down the dome's face: through the glass
      [-625, 300, -625], // diving down Pod Row's street
      [p12[0], 40, p12[1]], // pulling out over the street
      [p13[0], 10, p13[1]],
      [end[0], endY, end[1]], // in the street between the two windows (the windows' own first shot, js/prologue.js)
    ];
    const T = this.T, groundAt = (x, z) => (Math.hypot(x, z) < 1700 ? 0 : BASE(x, z)); let lens = null;
    // (its look smoothed over half a second: at 0.22 s the aims' blending in and out still swayed the turn by 1 to 4 deg/s a few times a
    // second, the camera's 'wibble wobble', the user, 2026-11-23)
    S.path = CamPath({
      points: WAY, T, hMin: 35, ahead: 1.4, smooth: 0.9, look: [look[0], lookY, look[1]], endFov: () => base + sFov,
      height: (p) => p.y - groundAt(p.x, p.z),
      // the pace against the height: easing out of the title's still, a little quicker into the dome, braking to a stop at the windows
      // (the drop spread over the first seven seconds, a long glide down through the haze: ramped in 2.6 s, 28 km to 9 km went by in a
      // second and a half, "one second I'm in Pluto's stratosphere and next I'm above Tombaugh", the user, 2026-11-23)
      rate: (t) => (0.22 + 0.78 * sstep(0.5, 7.5, t)) * (1 - 0.25 * bump(T - 7, T - 5.5, T - 4, T - 2.6)(t)) * (1 - sstep(T - 2.2, T, t)) ** 1.2, // (slower, not quicker, through the turn down the dome's face into the street: quicker, the view swung 46°/s for two seconds, 2026-11-26)
      // what the shot is about, beat by beat (each eased in and out over a second or so)
      aims: ({ times: t }) => [
        { at: [G.x, G.cy, G.z], w: (x) => 0.6 * (1 - sstep(t[2] - 1.6, t[2] - 0.7, x)) }, // the gate, until we're in its ring
        { at: [G.x, G.cy + 1800, G.z - 7400], w: (x) => 0.4 * bump(t[2] - 1.2, t[2] - 0.6, t[2] + 0.1, t[2] + 0.7)(x), cone: [35, 70] }, // its arc as it sweeps past
        { at: [REGION.port[0], REGION.plain + 40, REGION.port[1]], w: (x) => 0.35 * bump(t[4] - 1.8, t[4] - 0.7, t[4] + 0.3, t[4] + 1.2)(x) },
        { at: [2985, -240, 960], w: (x) => 0.22 * bump(t[6] - 1.2, t[6] - 0.4, t[6] + 0.2, t[6] + 0.9)(x) }, // the crawler
        { at: [Plan.TOWN.dead[0] + 60, 30, Plan.TOWN.dead[1] + 10], w: (x) => 0.3 * bump(t[7] - 1.0, t[7] - 0.4, t[7] - 0.1, t[7] + 0.5)(x) }, // the sign
        { at: [0, 770, 0], w: (x) => 0.5 * bump(t[7] - 0.3, t[7] + 0.4, t[8] - 0.2, t[9] + 0.6)(x) }, // the Heart's crown, as we pass it (let go over a second, into the street's aim)
        { at: [Plan.TOWN.chapel[0], 40, Plan.TOWN.chapel[1] - 50], w: (x) => 0.2 * bump(t[8] + 0.3, t[9] + 0.2, t[10], t[10] + 0.9)(x) }, // the chapel's antennas (Storyboard beat 2), a glance eased in and out over a second each
        { at: [look[0], lookY, look[1]], w: (x) => sstep(t[9], t[12], x) }, // the street's head between the windows, from the dive on (taken up as the crown is let go)
      ],
      pitchBias: (t) => 24 * deg * (1 - sstep(0.6, 4.4, t)), // (the opening: the limb, its haze and the black sky in the frame's top third, as the title's dive comes down into it, then down onto the gate)
      yawBias: (t, tt) => -10 * deg * bump(tt[3], tt[4], tt[6], tt[7])(t), // (the Sun brought into the frame's left over the shore)
      // the lens: long at the top of the fall, wider through the gate and over the town, widest in the dive, the windows' own at the end
      fov: (t, tt) => (lens || (lens = mono([0, tt[2], tt[4], tt[7], tt[9], tt[11], T - 0.6, T], [40, 50, 50, 54, 58, 62, base + sFov, base + sFov])))(t),
    });
    if (FALL2) { S.path = this.path4(sp, sl, base + sFov); PASS.z0 = this.R4.zc; } // (the pass through the shore's peaks on the route's own line)
    S.beats = S.path.times; if (FALL2) while (S.beats.length < 16) S.beats.push(T);

    // ── Pluto, and what was built on it ──
    const GR = terrain(TSL), gr = ground(map, U, GR); S.ground = gr.mesh; S.strip = gr.strip;
    const sk = sky(map, U); S.hor = sk.hor; S.follow = sk.follow; S.sunSp = sk.follow[2];
    // (?fall=2: the haze round the whole of Pluto, seen from space: the title's own (js/webgpu/title.js limb), round this Pluto's centre, so
    // at the cut in totality the two scenes draw the same ring; it gives way to the sky's band as the camera comes down into the haze)
    if (FALL2) { const hm = TitleGPU.limb(); hm.fog = false; const h = new THREE.Mesh(new THREE.SphereGeometry(1.08 * REGION.R, 96, 64), hm); h.frustumCulled = false; h.renderOrder = -95; map.add(h); S.halo = h; }
    S.veils = veils(map, U, GR, gr.geo); for (const v of S.veils) v.visible = false; // (the haze is far too thin to see from inside a layer: its crossings are heard, js/introsound.js, not seen)
    S.light = light(map, [Plan.TOWN.pod[0], 0, Plan.TOWN.pod[1]]);
    const put = (o, x, y, z) => { o.position.set(x, y, z); o.userData.y0 = y; o.frustumCulled = false; map.add(o); S.statics.push(o); return o; };
    const keep = (x, z) => { const [sx, sz] = this.toSet(x, z); return Math.abs(sx) < 72 && sz > -270 && sz < 345; }; // (Pod Row and its street: built by podrow.js)
    const lights = Sprites({ lit: (p) => GR.sunVis(p.xz, p.y) }), dyn = Sprites();
    S.region = Tombaugh.build({ group: map, U, GR, lights, dyn, put, keep, times: { port: S.beats[4] } });
    const lm = lights.build(U); lm.renderOrder = 30; map.add(lm); const dm = dyn.build(U); dm.renderOrder = 31; map.add(dm); S.lm = lm; S.dm = dm;
    map.traverse((o) => { o.frustumCulled = false; }); // (all of it drawn from the first frame: every shader compiled under the black, none mid-fall)
    return this.hold(M);
  },

  // ?fall=2, round four: the minute's one move (js/webgpu/route4.js), made once for the stage it ends on, in the planet frame; the title
  // draws it to the cut (cam4), the fall from there (path4: the camera in the map frame round its own foot, its Sun and its sky)
  r4(sp, sl, endFov) {
    const key = [sp, sl, endFov].join('|'); if (this.R4 && this.R4key === key) return this.R4;
    const e = this.toMap(sp[0], sp[2]), l = this.toMap(sl[0], sl[2]);
    this.R4 = route4({ end: [e[0], sp[1], e[1]], look: [l[0], sl[1], l[1]], endFov, domeY: (r) => Plan.domeY(r), gate: REGION.gate, sun: SUN }); this.R4key = key; return this.R4;
  },
  cam4(t) { return this.R4 ? this.R4.planet(t) : null; },
  path4(sp, sl, endFov) {
    const R4 = this.r4(sp, sl, endFov), D = this.DIVE, V = window.THREE.Vector3, c = {};
    return { T: this.T, R4, times: Object.values(HIT4).map((h) => Math.max(0, h - D)),
      sample(t, out = {}) { R4.local(t + D, c); out.pos = (out.pos || new V()).set(c.x, c.y, c.z); out.dir = (out.dir || new V()).set(...c.dir); out.up = (out.up || new V()).set(...c.up); out.fov = c.fov; out.roll = 0; out.speed = c.speed; out.sun = c.sun; out.sky = c.sky; out.sunUp = c.sunUp; return out; },
      stats() { return {}; } };
  },
  // ?fall=2's height law, in press-time seconds (the title's dive reads it too, js/title.js): above the ground under the camera, falling by
  // one ratio, eased in from the title's rest over its first seconds (tau 1.3 s), 2,700 km at the press to 250 m at the glass (34.0 s), then
  // a gentler ratio under the glass to eye height, at rest by 56 s
  hOut(t) { const tau = 1.3, k = Math.log(2.7e6 / 250) / (34 - tau); return 2.7e6 * Math.exp(-k * (t - tau * (1 - Math.exp(-t / tau)))); },
  height2(t) { return t <= 34 ? this.hOut(t) : 250 * Math.exp((-Math.log(250 / 5.8) / 22) * (Math.min(t, 56) - 34)); },
  // ?fall=2's route (the review, 2026-11-26, round two: the route only; the eclipse's ring, the peaks, the raking light and the grade are
  // another session's). Where the camera is: timed waypoints, one per landing, the way between them spaced by the height law, so the
  // speed over the height is one even value between landings and dips to a third of it for about a second at each (an arrival). What it
  // looks at: its own keys, on the cue's hit points (20.0 the ring, 25.0 the spark, 34.0 the net through the lens, 47 the two homes in
  // view, 50.3 walking pace, at rest by 56). The Sun, low in the south-west, stays on the frame's left from the plain to the glass
  route2(M, groundAt, look, lookY, sp, base, sFov) {
    const D = this.DIVE, G = REGION.gate, m = (sx, sz) => this.toMap(sx, sz), stp = (sx, sz) => m(sx, sz), Lk = (() => { const [x, z] = m(-3.6, -12.8); return [x, 6.2, z]; })();
    // (the ground under the camera, with the shore's blocks on it, smooth across the shore: a hard edge here moved the camera 2.5 km in
    // one frame at 26.7 s)
    const sst = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    const gr = (x, z) => { const e = x - shoreX(z); return groundAt(x, z) + 3300 * sst(-500, 700, e) * sst(9000, 6800, e); }; // (the shore's peaks, up to 3 km since round two: js/webgpu/pluto.js blocks)
    const H = (t) => this.height2(t);
    // the waypoints [t, [x, z], landing?]: the way between two timed ones may bend through untimed ones
    // (timed only where it must be: the swap, the glass at 34.0, rest at 56; between, one even pace over the height, so the landings
    // fall where the pace puts them along the way, and the looks, keyed by time, land on their subjects)
    const W = [
      [14, [334000, -193000], 0], [null, [170000, -140000]], [null, [70000, -95000]], /* (round three: north of the line from the gate to the Sun, so the low Sun is ahead and the gate out of frame) */ // (2: from the swap in the limb's glow, the plain, north of the gate)
      [null, [45000, -12000]], // (3: the ring far off to the south-west, standing against the low Sun's haze; passed beside, never through)
      [null, [28000, -15000]], [null, [14000, -6000]], // (4: the spark: the town one warm light across the ice)
      [null, [5200, -1500]], // (4: the dome, a grazing view)
      [null, [1900, -760]], [34.0, [1150, -640], 0], // (5: the dome fills the frame, the net rushes up and passes the lens at 34.0)
      [null, [450, -420]], [null, [-480, -480]], // (6: the town, past the Heart, one bank onto Pod Row's line)
      [null, stp(-2, 70)], // (7: the two homes come into view)
      [null, stp(-8, 26)], [56, stp(sp[0], sp[2]), 0], [60, stp(sp[0], sp[2]), 0], // (walking pace, then at rest)
    ], LAND = [20.0, 25.0, 29.4, 42, 47];
    // each timed stretch: its polyline by length, the progress by the integral of height x (1 - 2/3 of a bump round each landing)
    const timed = W.map((w, i) => [w, i]).filter(([w]) => w[0] != null), keys = [], DT = 0.25, cum = new Map();
    const pace = (t) => { let f = 1; for (const l of LAND) f -= 0.67 * Math.exp(-(((t - l) / 0.55) ** 2)); return Math.max(0.2, f) * H(t) * (1 - 0.85 * sst(49.8, 50.8, t)) * (0.17 + 0.83 * sst(14, 16.5, t)); }; // (an arrival at each landing; walking pace from 50.3; out of the title's slower pace at the swap)
    const at = (t) => {
      let j = 0; while (j < timed.length - 2 && t > timed[j + 1][0][0]) j++;
      const [[t0], i0] = timed[j], [[t1], i1] = timed[j + 1], pts = W.slice(i0, i1 + 1).map((w) => w[1]);
      const seg = []; let Ltot = 0; for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(l); Ltot += l; }
      const tab = cum.get(j) || cum.set(j, (() => { const n = Math.ceil((t1 - t0) / 0.005), c = new Float64Array(n + 1); for (let k = 0; k < n; k++) c[k + 1] = c[k] + pace(t0 + ((k + 0.5) / n) * (t1 - t0)); return c; })()).get(j);
      const q = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) * (tab.length - 1), qi = Math.min(tab.length - 2, Math.floor(q)), A = tab[qi] + (tab[qi + 1] - tab[qi]) * (q - qi), Atot = tab[tab.length - 1]; // (the pace's integral, tabulated finely once: counted coarsely, it rippled the speed every half second)
      let d = Ltot * (Atot > 0 ? A / Atot : 0); for (let k = 0; k < seg.length; k++) { if (d <= seg[k] || k === seg.length - 1) { const u = seg[k] > 0 ? Math.min(1, d / seg[k]) : 0; return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u]; } d -= seg[k]; }
      return pts[pts.length - 1]; };
    // what it looks at, and the lens
    const LK = [
      [14, [-136000, -78000, -22000], 40], // (into the limb's glow, toward the Sun's side)
      [17, [-25000, -7000, -80000], 46], [18.9, [-70000, -6000, -45000], 46], /* (2: PIA19948's own picture: the shore's peaks on the right, the plain on the left, the Sun ahead behind the haze) */ // (2: the plain and the shore's mountains, the ring out of frame to the left)
      [20.0, [G.x, G.cy - 1500, G.z], 36], [20.9, [G.x, G.cy - 1500, G.z], 38], /* (3: the ring a third of the frame high, so 16 km reads) */ // (3: the ring, landed on the cue's chord)
      [22.4, [0, -1000, -6000], 48], [25.0, [0, 400, 0], 34], [26.2, [0, 400, 0], 34], /* (4: the dome a little larger at the hold) */ // (4: the spark, then the dome)
      [28.6, [-14600, -1200, 4000], 46], [29.9, [-14600, -1200, 4000], 46],
      [32.0, [300, 260, -420], 54], [34.0, [-200, 60, -620], 58], // (5: the dome filling the frame, the net through the lens at 34.0)
      [39, [-150, -20, -430], 60], [42, [-900, 5, -900], 58], [44.5, [-760, 4, -760], 56], // (6)
      [47, Lk, 54], [50.3, Lk, base + sFov], [60, [look[0], lookY, look[1]], base + sFov], // (7: the two homes; at rest)
    ];
    const lt = LK.map((k) => k[0]), lx = mono(lt, LK.map((k) => k[1][0])), ly = mono(lt, LK.map((k) => k[1][1])), lz = mono(lt, LK.map((k) => k[1][2])), lf = mono(lt, LK.map((k) => k[2]));
    // (the height over the highest ground of the next 2.5 s of the way, so the camera rises over the shore's mountains before it reaches
    // them, and the town is seen over them, not hidden behind)
    const ahead = (t) => { let g = -1e9; for (let u = t; u <= Math.min(56, t + 2.5); u += 0.25) { const [x, z] = at(u); g = Math.max(g, gr(x, z)); } return g; };
    for (let t = 14; t <= 60 + 1e-9; t += DT) { const [x, z] = at(Math.min(t, 59.999)), y = t >= 56 ? sp[1] : Math.max(gr(x, z), t > 34 ? gr(x, z) : ahead(t)) + H(t); keys.push({ t: t - D, p: [x, y, z], look: [lx(t), ly(t), lz(t)], fov: lf(t) }); }
    return KeyPath({ keys, ground: gr, smooth: 0.45 });
  },

  // the hold over the fall's first pose while its programs are made (New Game's, or the rehearsal's)
  hold(M) {
    // what the frame needs while the fall is on: the world's own things hidden, no fog, a far camera, the plain's exposure, no room's light
    const D = M.f.dv = { ready: true, fall: true, warm: true, warm0: performance.now(), released: false, hide: [], far: R.camera.far, near: R.camera.near, fog: [World.fogDensity, World.fogDensityTarget], ev: Light.ev, crossed: new Set(), glass: false };
    const holds = (o) => { let q = M.root; while (q) { if (q === o) return true; q = q.parent; } return false; }; // (the world's group is shown again by every R.render: what is in it is hidden one by one)
    for (const g of [R.scene, R.world]) for (const o of g ? g.children : []) if (o !== R.world && o !== R.actors && !holds(o) && o.visible) { o.visible = false; D.hide.push(o); } // (the actors stay: the mothers in their windows, js/webgpu/podrow.js)
    D.env = R.scene.environment; R.scene.environment = null;
    // (the fight's effects out of the scene for the fall: their group shows itself again every frame, just before the draw, so hiding it
    // couldn't keep it out, and it was drawn through the fall, its shaders compiled for the fall's lights: a 2 to 3 s stall in the title's
    // dive, 2026-11-23. Back with the world, restore())
    if (R.fxGroup && R.fxGroup.parent) { D.fxParent = R.fxGroup.parent; D.fxParent.remove(R.fxGroup); }
    // (the street too, drawn whole under the hold, so none of it compiles mid-fall when it first comes into view; culled again after)
    // (adopted from the rehearsal: its programs made, its buffers on the GPU, its probe taken; nothing to draw whole or in batches, so the
    // hold's frames under the title's dive cost a fall frame's, not a whole town's drawn twice)
    const adopted = !!this.adopting;
    D.unculled = []; if (!adopted) M.root.traverse((o) => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) { o.frustumCulled = false; D.unculled.push(o); } });
    // the hold's batches: everything the fall and the street draw, hidden, then shown a few at a time, a batch a frame, so each frame compiles
    // only a few shaders. The page answers between them (all at once, its first frame held the page 5 to 10 s, the title frozen over it), and
    // what is shown of the whole is the hold's honest progress, its percentage on the screen (the user, 2026-11-23: one loading screen, with
    // a percentage). The mothers are left out: their figures show and hide their own parts (js/cast.js)
    D.batch = []; if (!adopted) M.root.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible) D.batch.push(o); }); for (const o of D.batch) o.visible = false; D.shown = 0; D.step = 4; if (adopted) D.capN = 2;
    R.camera.far = FALL2 ? 1.3e6 : 5.2e5; World.fogDensity = World.fogDensityTarget = 0; if (R.bg) { D.bg = R.bg.clone(); R.bg.setRGB(0, 0, 0); } Light.ev = REGION.ev;
    // (New Game: the title's Pluto is held over the game while the shaders compile, then dissolves into the fall; without it, black)
    D.titled = typeof Title !== 'undefined' && Title.covers && Title.covers();
    D.flash = document.createElement('div'); D.flash.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;background:#000;opacity:' + (D.titled ? 0 : 1); document.body.appendChild(D.flash);
    D.holds = holds; D.hidden = new Set(D.hide);
    D.load = document.createElement('div'); D.load.style.cssText = 'position:fixed;left:0;right:0;bottom:7vh;z-index:2147483000;text-align:center;font:400 12px/1 "JetBrains Mono","SFMono-Regular",Menlo,Consolas,monospace;letter-spacing:.04em;color:rgba(242,241,236,.62);pointer-events:none;transition:opacity .5s;text-shadow:0 0 8px rgba(0,0,0,.9);opacity:0'; D.load.textContent = '$ preparing the fall   0%'; document.body.appendChild(D.load);
    D.ro = document.createElement('div'); D.ro.style.cssText = 'position:fixed;left:34px;top:28px;z-index:41;font:13px/1.6 "Chivo Mono",ui-monospace,Menlo,monospace;color:#f2f1ec;letter-spacing:.06em;white-space:pre;opacity:0;pointer-events:none;text-shadow:0 0 6px rgba(0,0,0,.8)'; document.body.appendChild(D.ro);
    return D;
  },

  // the fall's first frame, for the title's dive to end on (js/title.js): where (the map's metres, x east, z south, the altitude), which way
  // it looks (the map's frame), its field of view
  // (the path is in the map's frame already: it was put through toMap as if it were the set's, and the title's dive ended 45° off the
  // fall's heading and 40 km from its place, so the dissolve turned the whole view, 2026-11-26)
  startPose() { return this.pose(0); },
  // the fall's camera at any time t of it, for the title's dive to fly the same move (js/title.js): before 0, the first second's motion
  // carried back in a straight line, so the dive arrives on the path at the path's own speed and keeps on it through the dissolve
  pose(t) {
    const S = this.S || (this.pre && this.pre.S); if (!S || !S.path) return null; const P = S.path;
    if (t >= 0) { const s = P.sample(Math.min(t, P.T), {}); return { x: s.pos.x, z: s.pos.z, alt: s.pos.y, dir: [s.dir.x, s.dir.y, s.dir.z], fov: s.fov, speed: s.speed }; }
    const a = P.sample(0, {}), b = P.sample(0.1, {}), k = t / 0.1, alt = a.pos.y * Math.exp(Math.log(b.pos.y / a.pos.y) * k);
    return { x: a.pos.x + (b.pos.x - a.pos.x) * k, z: a.pos.z + (b.pos.z - a.pos.z) * k, alt, dir: [a.dir.x, a.dir.y, a.dir.z], fov: a.fov, speed: a.speed, lnRate: Math.log(b.pos.y / a.pos.y) / 0.1 };
  },
  // the fall's own clock while it plays (null while it is held or not there): the title's dive reads it to stay on the same camera
  // the camera as drawn this frame (R.camera, after the game's own camera has had it), in globe.js's planet frame: a check's eyes
  // (dev/newgame-film.mjs --log, dev/tools/camcheck.mjs). null while the fall is held or over
  camLog() {
    const S = this.S, M = typeof Prologue !== 'undefined' && Prologue.M, D = M && M.f && M.f.dv; if (!S || !D || !D.fall || D.warm || D.ended) return null;
    const c = R.camera, O = M.O, w = c.position, [x, z] = this.toMap(w.x - O.x, w.z - O.z), alt = w.y - O.y, toM = (v) => [(v.x + v.z) * R2, v.y, (v.z - v.x) * R2];
    const f = toM(new window.THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion)), u = toM(new window.THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion));
    return { k: 'fall', t: M.t, p: Globe.toPlanet(x, alt, z), f: Globe.dirToPlanet(f, x, z), u: Globe.dirToPlanet(u, x, z), fov: c.fov, map: [x, alt, z] };
  },
  clock() { const M = typeof Prologue !== 'undefined' && Prologue.M, D = M && M.f && M.f.dv; return D && D.fall && !D.warm && !D.ended ? M.t : null; },

  // whether the fall is still held while its shaders compile (the title keeps covering it until it is not: js/title.js)
  warming() { const M = typeof Prologue !== 'undefined' && Prologue.M, D = M && M.f && M.f.dv; return !!(D && D.fall && D.warm); }, // (Prologue is the page's own const, not a property of window)

  // ?fall=2: the world round the camera's own foot (js/webgpu/globe.js): the Sun where it stands from there (the disc black till it breaks
  // the limb at 10.0 s), the sky turned with it, the haze round the whole of Pluto from space giving way to the sky's band below 150 km, no
  // stars in the eclipse's exposure; the town and the gate shown once they are over the horizon (bent round a far camera they stood in the sky)
  space(S, U, s, p, D) {
    const THREE = window.THREE, alt = p.y, [sx, sy, sz] = s.sun; U.sun.value.set(sx, sy, sz); U.sunW.value.set((sx - sz) * R2, sy, (sx + sz) * R2);
    const m = (S.skyM || (S.skyM = new THREE.Matrix4())).makeBasis(new THREE.Vector3(...s.sky[0]), new THREE.Vector3(...s.sky[1]), new THREE.Vector3(...s.sky[2])), q = (S.skyQ || (S.skyQ = new THREE.Quaternion())).setFromRotationMatrix(m);
    for (const o of S.follow) o.quaternion.copy(q);
    if (S.sunSp && !D.warm) S.sunSp.visible = s.sunUp > -0.0004; // (never while held: what is hidden then is never compiled, and compiles when it shows)
    const space = Math.min(1, Math.max(0, (alt - 60000) / 90000)), sp = space * space * (3 - 2 * space); U.haze.value = 1 - sp; U.starK.value = 1 - sp;
    if (S.halo) { S.halo.position.set(p.x, -REGION.R, p.z); const hu = S.halo.material.uniforms; hu.sun.value.copy(U.sunW.value); hu.k.value = WHITE * this.haloGain * sp; if (!D.warm) S.halo.visible = sp > 0.001; }
    const far = !D.warm && Math.hypot(p.x, p.z) > Math.sqrt(2 * REGION.R * Math.max(1, alt)) + 60000; if (far !== S.farOff) { S.farOff = far; for (const o of S.statics) o.visible = !far; if (S.strip) S.strip.visible = !far; /* (the shore's strip, bent round a camera a thousand km off, lay across the eclipse as a black band) */ if (S.lm) S.lm.visible = !far; if (S.dm) S.dm.visible = !far; }
  },
  haloGain: 1, // (the fall's ring against the title's at the cut, matched by frames: dev/shots/f2/r4)
  // each frame of the fall (descent.js tick): held on its first pose under black until the shaders are compiled, then the move
  tick(M, t, dt) {
    const S = this.S, D = M.f.dv; if (!S || !D) return;
    if (D.warm) { // (a frame that compiles is long: when four in a row are short, the shaders are in, and the clock starts)
      M.t = 0; t = 0; const now = performance.now(), gap = D.wLast ? now - D.wLast : 999; D.wLast = now; D.wN = (D.wN || 0) + 1; D.wFast = gap < 70 && D.wN > 2 ? (D.wFast || 0) + 1 : 0;
      // (the GPU's own word: in Chrome the frame's CPU side is quick while the GPU still compiles behind it, and the hold ended early,
      // the stall landing in the fall, the user, 2026-11-23. Each frame asks the GPU when its work is done; five quick answers in a row)
      const dev = R.renderer.backend && R.renderer.backend.device;
      // the next batch shown: more after a quick frame (nothing compiled), fewer after a slow one
      if (D.shown < D.batch.length) { D.step = gap < 40 ? Math.min(64, D.step * 2) : gap > 250 ? Math.max(2, D.step >> 1) : D.step; for (let k = 0; k < D.step && D.shown < D.batch.length; k++) D.batch[D.shown++].visible = true; }
      else if ((D.capN || 0) < 2) { D.capN = (D.capN || 0) + 1; PodRow.capture(M); M.root.traverse((o) => { if (o.isLight && o.castShadow) o.shadow.needsUpdate = true; }); /* (the static shadows drawn, all of it there) */ D.gpuFast = 0; D.gpuBest = null; } // (its quickest frame measured again with all of it shown: measured while most of it was hidden, a full frame was never near it, and the hold sat at 90% till its cap, the user's Mac, 2026-11-23) // (the street's light probe, with all of it there; twice, so it sees its own light)
      // the dive's score made ready a step a frame (its hall's echo, a second of it a step; its noises): made at the fall's first frame, it held it
      if (typeof IntroSound !== 'undefined' && typeof Sound !== 'undefined' && Sound.ctx) { try { if (!D.hallIt) { D.hallIt = IntroSound.hallSteps(Sound.ctx); IntroSound.noise(Sound.ctx, 'white'); IntroSound.noise(Sound.ctx, 'brown'); } else if (!D.hallDone) D.hallDone = D.hallIt.next().done; } catch (e) { D.hallDone = true; } }
      const ready = D.shown >= D.batch.length && (D.capN || 0) >= 2, diving = typeof Title !== 'undefined' && Title.diving && Title.diving();
      // (its percentage shown only if the hold outlasts the title's dive by a second and a half: under the dive it is the dive)
      D.covered = !!(D.adopted && diving && !(Title.diveLeft && Title.diveLeft() < 0.5)); /* (drawn under the title's own picture for the dive's last half second: the first frames drawn of it are slower, and land there, unseen) */ // (the rehearsal's, nothing left to make: not drawn at all while the title's dive covers it, js/descent.js R.render; drawn under it, every frame cost the dive)
      if (D.titled) { if (diving) D.loadAt = 0; else if (!D.loadAt) D.loadAt = now + 1500; D.load.style.opacity = !diving && now > D.loadAt ? '1' : '0'; }
      D.progress = Math.min(0.99, 0.85 * (D.shown / Math.max(1, D.batch.length)) + 0.05 * Math.min(2, D.capN || 0) / 2 + 0.1 * Math.min(1, (ready ? D.gpuFast || 0 : 0) / 5));
      if (now - D.warm0 > 1500 && D.load.style.opacity === '0' && !D.loadShown) { D.loadShown = true; D.load.style.opacity = '1'; } // (only a hold that runs long says so: the page's one loading screen did the fall already, rehearse, so New Game's hold is a few frames and shows no second loader)
      D.load.textContent = '$ preparing the fall ' + String(Math.floor(D.progress * 100)).padStart(3) + '%';
      if (dev && !D.gpuAsk) { const t1 = performance.now(); D.gpuAsk = dev.queue.onSubmittedWorkDone().then(() => { const lat = performance.now() - t1; D.gpuBest = Math.min(D.gpuBest || 1e9, lat); D.gpuFast = lat < Math.max(45, D.gpuBest * 1.6) && D.wN > 2 ? (D.gpuFast || 0) + 1 : 0; D.gpuAsk = null; }); }
      // (quick by this machine's own measure: near the quickest frame it has drawn. A Mac's GPU at its screen's resolution may never draw the
      // street in 45 ms, so the hold only ever ended by its cap, the compiling still going: the 5 s freeze over the Sun, the user, 2026-11-23.
      // The cap waits for quick frames too; only past a minute does it let go regardless)
      // (the rehearsal's, its programs all made: two quick frames will do, or a second and a half; under the title's dive the GPU drew both
      // and on a busy machine five quick frames in a row never came, the fall held 14 s after the dive, 2026-11-23)
      if (ready && !diving && !D.readyAt) D.readyAt = now; const adoptedOk = D.adopted && D.readyAt && ((D.gpuFast || 0) >= 2 || now - D.readyAt > 12000); /* (the GPU's own word that the fall draws quickly, not a second and a half's guess: on the user's Mac in Chrome, 2026-11-26, the fall let go while its GPU still compiled and froze 10 s; held, the title's picture stays up instead) */
      if ((ready && !diving && (adoptedOk || (dev ? (D.gpuFast || 0) >= 5 : D.wFast >= 4) || (now - D.warm0 > 15000 && D.wFast >= 4 && (!dev || (D.gpuFast || 0) >= 2)))) || now - D.warm0 > 60000) { for (const o of D.batch) o.visible = true; D.load.textContent = '$ preparing the fall 100%'; D.load.style.opacity = '0'; D.warm = false; D.covered = false; D.warmMs = Math.round(now - D.warm0); for (const o of D.unculled) o.frustumCulled = true; { const tf = typeof Title !== 'undefined' && Title.fallT ? Title.fallT() : null; if (tf > 0 && tf < this.T - 3) { M.t = t = tf; } } /* (the title's dive flew on along the fall's path while this was held: the fall starts where the dive is, js/title.js) */ if (typeof IntroSound !== 'undefined' && !D.rehearsal) { IntroSound.start(); const T = IntroSound.title && IntroSound.title(); if (T) T.duck(false); } }
      D.flash.style.opacity = D.titled ? '0' : '1';
    } else {
      if (!D.released) { D.released = true; if (typeof Title !== 'undefined' && Title.release) Title.release(); } // (the title's Pluto dissolves into the dive)
      if (D.batch && D.shown < D.batch.length) { for (const o of D.batch) o.visible = true; D.shown = D.batch.length; D.load.style.opacity = '0'; M.root.traverse((o) => { if (o.isLight && o.castShadow) o.shadow.needsUpdate = true; }); } // (the hold ended some other way, a test's or a skip's: all of it shown)
      D.flash.style.opacity = D.glassT != null ? String(Math.max(0, 0.3 - (t - D.glassT) * 1.2)) : D.titled ? '0' : String(Math.max(0, 1 - t / 0.8));
    }
    this.frame(M, t, D);
  },

  // the world at time t of the fall: the camera, the uniforms, the curve, what moves
  frame(M, t, D) {
    const S = this.S, U = S.U, O = M.O, THREE = window.THREE, s = S.path.sample(t, S.cs || (S.cs = {})), p = s.pos, alt = p.y;
    U.time.value = t; U.cam.value.copy(p); U.center.value.set(p.x, p.z);
    if (FALL2 && s.sun) this.space(S, U, s, p, D);
    S.ground.position.set(p.x, 0, p.z); for (const v of S.veils) v.position.set(p.x, 0, p.z); for (const o of S.follow) o.position.copy(p);
    U.pxK.value = (2 * Math.tan((s.fov * deg) / 2)) / Math.max(1, R.h || innerHeight);
    for (const o of S.statics) { const cx = o.userData.cx ?? o.position.x, cz = o.userData.cz ?? o.position.z; o.position.y = o.userData.y0 - ((cx - p.x) ** 2 + (cz - p.z) ** 2) / (2 * REGION.R); }
    const gnd = Math.hypot(p.x, p.z) < 1700 ? 0 : BASE(p.x, p.z), above = Math.max(1, alt - gnd);
    S.hor.value = -Math.acos(REGION.R / (REGION.R + above + Math.max(0, gnd - REGION.plain)));
    S.region.tick(t);
    R.scene.environment = null; Light.probeDue = false; Light.probeAgain = 0; Light.ev = REGION.ev; // (no place's light probe or exposure on the fall)
    // (a place the game streams in ahead while the fall plays, the next one, is hidden too, with its lights, until the fall is over)
    for (const g of [R.scene, R.world]) if (g) for (const o of g.children) if (o.visible && o !== R.world && o !== R.actors && !D.holds(o)) { o.visible = false; if (!D.hidden.has(o)) { D.hide.push(o); D.hidden.add(o); } } // (every frame: a thing that shows itself again, the fight's effects' group, was drawn through the fall, its shaders compiled for the fall's lights, the dive's 3 s stall, 2026-11-23)
    // the camera, in the set's frame and the world's
    const [sx, sz] = this.toSet(p.x, p.z), d = s.dir, w = new THREE.Vector3(O.x + sx, O.y + alt, O.z + sz), dirW = new THREE.Vector3((d.x - d.z) * R2, d.y, (d.x + d.z) * R2);
    Cam.cine = { menu: true, k: 1e4, pos: w, look: w.clone().addScaledVector(dirW, 100), fovAdd: s.fov - ((typeof Settings !== 'undefined' && Settings.get('fov')) || 58), roll: s.roll };
    if (s.up) Cam.cine.up = new THREE.Vector3((s.up.x - s.up.z) * R2, s.up.y, (s.up.x + s.up.z) * R2); // (?fall=2: its own up, so the eclipse can look straight down)
    if (S.halo) { const hu = S.halo.material.uniforms; S.halo.updateMatrixWorld(); hu.cam.value.copy(w); S.halo.getWorldPosition(hu.centre.value); hu.rad.value = REGION.R; }
    R.camera.near = Math.max(0.1, Math.min(60, above * 0.004)); R.camera.far = FALL2 ? Math.max(1.3e6, REGION.R * 2.2 + alt) : 5.2e5; R.camera.updateProjectionMatrix();
    if (D.warm) return;
    // (the street's light probe taken again once the fall is under way, a face a frame, six times over (each sees the last one's light on the walls; two left the old probe's glare in it): PodRow.captureStep.
    // Taken under the hold, at the page's load, or in the fall's first frames it held NaN and infinities, read back (the street a white glare
    // or a black gap all the way down, 2026-11-26); its surfaces read the frame camera's planes (PodRow.captureStep). After the frame is drawn, never inside it)
    if (t > 1 && (D.podCaps || 0) < 6 && !D.capQ) { if (!D.capStarted) { D.capStarted = true; PodRow.recapture(); } D.capQ = true; queueMicrotask(() => { D.capQ = false; if (!D.ended && PodRow.captureStep(M, this.capHide())) D.podCaps = (D.podCaps || 0) + 1; }); }
    // the haze's layers crossed (a breath in the score); through the glass (a ring of light across the panes, the glass's ring in the score)
    // (?fall=2: none of the dive's noises, the bursts, the glass's swish, the wind: "whatever hiss plays while heading to and inside the dome" is "a mess", the user, 2026-11-26. The title's own voice carries it)
    for (const h of REGION.layers) if (alt < h && !D.crossed.has(h)) { D.crossed.add(h); if (typeof IntroSound !== 'undefined' && !FALL2) IntroSound.burst(); }
    { const r = Math.hypot(p.x, p.z);
      if (!D.glass && r < Plan.TOWN.R && alt < Plan.domeY(r)) { D.glass = true; D.glassT = t; S.ring = [w.x, w.z]; if (typeof IntroSound !== 'undefined' && !FALL2) IntroSound.glass(); }
      if (D.glass) { const k = t - D.glassT; U.ring.value.set(S.ring[0], S.ring[1], 4 + 260 * k, Math.max(0, 1 - k * 0.8)); } }
    const rel = Math.min(1, s.speed / Math.max(30, above * 0.9)); if (typeof IntroSound !== 'undefined' && !FALL2) IntroSound.dive(t, alt, rel, 0, t > S.beats[12] - 1.2);
    // the readouts (the title's code): the year rolling back as we fall, the height, the speed; then the date and the place
    { const yr = 7755.42 - 19.72 * Math.min(1, t / (this.T - 4)), km = alt / 1000; D.ro.textContent = t < this.T - 3.2 ? `t   = ${yr.toFixed(4)} y` : '7735-09-14 02:40:12\nTOMBAUGH · POD ROW';
      D.ro.style.opacity = String(Math.min(1, Math.max(0, (t - 2.8) / 0.7)) * (t < this.T - 2 ? 0.85 : Math.max(0, 0.85 - (t - (this.T - 2))))); }
  },

  // the fall's end: its readouts gone, the score lands. Everything else stays as the fall set it (the world hidden with its lights, the
  // far camera, the exposure) until the windows' memory is over: bringing the world's lights back changes the light every material is
  // built for, and every one of them compiled again at once, a 12.7 s freeze the moment the street appeared (2026-11-23)
  end(M) {
    const D = M.f && M.f.dv; if (!D || D.ended) return; D.ended = true; if (typeof IntroSound !== 'undefined' && !D.rehearsal) IntroSound.land();
    for (const e of [D.flash, D.ro, D.load]) if (e) e.remove(); R.camera.near = D.near; R.camera.updateProjectionMatrix();
  },
  // each frame of the street after the fall: the world kept hidden (a place streamed in meanwhile too), the exposure the fall's
  keepHidden(M) {
    const D = M.f && M.f.dv; if (!D || !D.fall || D.restored) return; Light.ev = REGION.ev;
    if (D.ended && !D.air) { D.air = true; D.fogColor = World.fogColor.clone(); World.fogColor.setRGB(2.5, 2.55, 2.8); /* (neutral, faintly cool: warm, it tinted the whole street gold) */ World.fogDensity = World.fogDensityTarget = 0.0045; } // (the street's air: 70 kPa under the glass, steam and dust in it, a warm haze down the street) R.scene.environment = null; Light.probeDue = false; Light.probeAgain = 0;
    for (const g of [R.scene, R.world]) if (g) for (const o of g.children) if (o.visible && o !== R.world && o !== R.actors && !D.holds(o)) { o.visible = false; if (!D.hidden.has(o)) { D.hide.push(o); D.hidden.add(o); } } // (every frame: a thing that shows itself again, the fight's effects' group, was drawn through the fall, its shaders compiled for the fall's lights, the dive's 3 s stall, 2026-11-23)
  },
  // the windows' memory over (under its fade): the world back as it was
  restore(M) {
    const D = M.f && M.f.dv; if (!D || D.restored) return; D.restored = true; if (D.fxParent && R.fxGroup && !R.fxGroup.parent) D.fxParent.add(R.fxGroup); R.camera.far = D.far; R.camera.near = D.near; R.camera.updateProjectionMatrix();
    [World.fogDensity, World.fogDensityTarget] = D.fog; if (D.fogColor) World.fogColor.copy(D.fogColor); if (D.bg && R.bg) R.bg.copy(D.bg); for (const o of D.hide) o.visible = true; D.hide = []; Light.ev = Light.env ? Light.env.ev : D.ev; if (D.env) R.scene.environment = D.env; else if (Light.env) Light.probeDue = true;
  },
  leave(M) { this.end(M); const S = this.S; if (S && S.root.parent) S.root.parent.remove(S.root); this.S = null; this.restore(M); },
};
