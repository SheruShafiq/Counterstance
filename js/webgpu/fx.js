// The fight's effects on the WebGPU renderer (2026-11-22). Not the old look carried across: drawn new, at the user's word ("if its a
// webgpu thing then lets just make new and better ones"). The look they asked for: "a mix, both sharp and graphic and hot and bright",
// with the Combat Gods films as the teacher of good effects work (their timing and shapes: docs/COMBAT_GODS_VOCABULARY.md), and
// "our colors, and particles and what not should be according to our game" (the films are all white; ours are the game's own).
//
// The game goes on making effects as it always has (js/fx.js: FX.spark, FX.ring, FX.star ... into FX.list, a blade's trail in rig.js
// Smear); this draws them, so every hero and enemy gets them without a change of its own.
//  - Drawn, not blurred: crisp shapes with antialiased edges. A spark is a needle with a rounded head, a clash a four-point star, a
//    ring a thin line, dust a torn puff that shrinks into itself, a cut a solid crescent.
//  - Hot: whatever gives off light is a light in the camera's terms (Light.whiteNode, js/webgpu/light.js): a core past white, so the
//    bloom takes it, inside a halo of the effect's own colour at its pure hue. The hottest few light the world round them.
//  - Timed as drawn: a shape that is drawn (a ring, a star, a slash's line) changes on the films' frames, 24 a second, and holds
//    between (standard 6: a clash is a bloom for 1 to 2 frames, a ring for 2 to 3, dots that drift 6 to 10); what flies (sparks,
//    dots, dust) moves every frame.
//  - Colour: the caller's. Vee's warm whites and gold, Clyde's steel, the parry's cyan, a tell's red or gold, the tier colours of a
//    streak; sparks cool from white through their colour, as hot metal does.
import { Light } from './light.js';

const FILM = 24; // the films' frames a second
const HOT = 3.4; // a core, in the camera's whites: well past white, so it blooms
const HALO = 1.05; // the colour round a core
const SPARK_PX = 1.4; // a spark or a line is never drawn thinner than this many pixels (thinner breaks into dots), its light kept the same

const step = (age) => Math.floor(Math.max(0, age) * FILM + 1e-4) / FILM; // an age held on the films' frames

export const Effects = {
  installed: false, lights: [], lit: null, pxK: null,

  // once, when the renderer starts (before any place is built, so the lights a place compiles with are already there): two lights the
  // effects carry. They stay in the scene for good, dark until an effect needs them (adding a light later recompiles every material)
  setup(R) {
    const T = window.THREE;
    for (let i = 0; i < 2; i++) { const l = new T.PointLight('#ffffff', 0, 9, 2); l.castShadow = false; R.scene.add(l); this.lights.push(l); }
  },

  // each frame, before the frame is drawn
  frame(R) {
    if (!this.installed && typeof FX !== 'undefined' && FX.add_) this.install(R);
    if (!this.installed) return;
    this.lit.value = typeof FX !== 'undefined' ? FX.lit : 1;
    const cam = R.camera; this.pxK.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(1, R.renderer.domElement.height || 720);
    this.light(R);
  },

  // the burn (WGPU.warm): every effect mesh drawn once, an invisible instance where it has none
  warmOn() {
    if (!this.installed) return null;
    const keep = [];
    for (const S of [FX.add_, FX.norm_]) { keep.push([S.g, S.g.instanceCount]); if (!S.g.instanceCount) { S.at.iCol.array[3] = 0; S.at.iCol.needsUpdate = true; S.g.instanceCount = 1; } }
    const G = FX.ghostMesh; keep.push([G, G.count]); if (!G.count) G.count = 1;
    // the blades' trails: their own material from the start (it is put on at a trail's first update, which a burn's stage never runs)
    for (const s of [typeof Player !== 'undefined' && Player.smear, ...(typeof Enemies !== 'undefined' ? Enemies.list.map((e) => e.smear) : [])]) if (s && !s.gpu) { s.gpu = true; tintAttr(s.g, s.max * 2); s.mesh.material = smearMaterial(); if (s.ghost) { tintAttr(s.ghost.g, s.max * 2); s.ghost.mesh.material = smearMaterial(); } }
    if (Fans.mesh) Fans.mesh.visible = true;
    // the scars (js/webgpu/scars.js): one mark, faded to nothing, so both their draws are built before the first blow
    if (typeof Impact !== 'undefined') { if (!Impact.sys) Impact.init(); const g = Impact.sys.g; keep.push([g, g.instanceCount]); if (!g.instanceCount) { Impact.sys.at.iC.array[1] = 0; Impact.sys.at.iC.needsUpdate = true; g.instanceCount = 1; } }
    return keep;
  },
  warmOff(keep) { if (keep) for (const [o, n] of keep) { if (o.isInstancedBufferGeometry) o.instanceCount = n; else o.count = n; } },

  // the game's effects drawn by this: its two quad systems get the new materials, its upload is this one, a blade's trail is drawn here
  install(R) {
    this.installed = true;
    const TSL = window.TSL;
    this.lit = TSL.uniform(1); this.pxK = TSL.uniform(0.0015);
    FX.add_.mesh.material = quadMaterial(true, this);
    FX.norm_.mesh.material = quadMaterial(false, this);
    const gm = FX.ghostMesh.material; FX.ghostMesh.material = ghostMaterial(); gm.dispose();
    FX.sync = syncFx;
    Fans.init(R);
    if (typeof Smear !== 'undefined') { Smear.prototype.update = smearUpdate; Smear.prototype.crescent = function () { return smearUpdate.call(this, null, 0); }; }
  },

  // the light the effects give: the contact's flash (LightRig, as the game always set it) in candela, and the two strongest effects alive
  light(R) {
    const fi = typeof LightRig !== 'undefined' ? LightRig.flashI : 0;
    // (a light at the effect itself sits inside the body it struck and burns it white, as the first try did: each goes 0.6 m from the
    // effect toward the camera, where it lights the faces the camera sees round it)
    const cam = R.camera.position, toward = (x, y, z, out) => { const dx = cam.x - x, dy = cam.y - y, dz = cam.z - z, d = Math.hypot(dx, dy, dz) || 1, k = Math.min(0.6, d * 0.5) / d; out.set(x + dx * k, y + dy * k, z + dz * k); };
    if (R.flashLight) { R.flashLight.intensity = fi * 90; toward(LightRig.flashPos.x, LightRig.flashPos.y, LightRig.flashPos.z, R.flashLight.position); } // (a clash's flash: some 250 lux on what is next to it)
    let b0 = 0, b1 = 0, p0 = null, p1 = null;
    for (const p of FX.list) {
      if (!p.add || p.weld || p.vx !== undefined) continue;
      const big = p.t === T_STAR || p.t === T_RING || p.t === T_GROUND_RING || (p.t === T_GLOW && p.r > 0.08); if (!big) continue;
      const col = typeof p.color === 'string' ? linRGB(p.color) : p.color, peak = Math.max(col[0], col[1], col[2]), a = clamp01(p.life / p.max);
      const w = a * Math.min(3, peak) * Math.min(1.2, p.r || p.r1 || 0.3);
      if (w > b0) { b1 = b0; p1 = p0; b0 = w; p0 = p; } else if (w > b1) { b1 = w; p1 = p; }
    }
    const L = this.lights, put = (l, p, w) => {
      if (!p) { l.intensity = 0; return; }
      const col = typeof p.color === 'string' ? linRGB(p.color) : p.color, m = Math.max(col[0], col[1], col[2], 1e-3);
      toward(p.x, p.y, p.z, l.position); l.color.setRGB(col[0] / m, col[1] / m, col[2] / m); l.intensity = 60 * w;
    };
    put(L[0], p0, b0); put(L[1], p1, b1);
  },
};

// ── the quads: every spark, star, ring, glow, puff and line the game makes ──────────────────────────────────────────────────────────
// Each is one instance of a quad: where (iPos), a direction for one that is drawn along it (iDir), its size (iSize), colour and
// alpha (iCol: linear, past 1 for a hot one), and iMisc: its kind, its turn (a needle's: 0 pointed at both ends, 1 a spark's rounded
// head) and one more (a ring's thickness, a needle's heat, a puff's age).
function quadMaterial(additive, E) {
  const T = window.THREE, TSL = window.TSL;
  const { attribute, positionGeometry, uv, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, cameraWorldMatrix, vec2, vec3, vec4, float, normalize, cross, dot, cos, sin, select,
    Fn, If, abs, max, length, fwidth, exp, pow, mix, clamp, mx_noise_float, varying, sqrt, cubeTexture } = TSL;
  const iPos = attribute('iPos', 'vec3'), iDir = attribute('iDir', 'vec3'), iSize = attribute('iSize', 'vec2'), iCol = attribute('iCol', 'vec4'), iMisc = attribute('iMisc', 'vec3');
  const white = Light.whiteNode();
  // a needle's width: never under SPARK_PX pixels at its distance; its light spread over the wider shape (thin: the share it keeps)
  const wMin = E.pxK.mul(length(iPos.sub(cameraPosition))).mul(SPARK_PX * 0.5), wDraw = max(iSize.y, wMin), thin = varying(iSize.y.div(wDraw));
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false });
  m.blending = additive ? T.AdditiveBlending : T.NormalBlending;
  m.vertexNode = Fn(() => {
    const p = positionGeometry.xy, type = iMisc.x;
    const camR = cameraWorldMatrix.element(0).xyz, camU = cameraWorldMatrix.element(1).xyz;
    const side = normalize(cross(iDir, normalize(cameraPosition.sub(iPos))));
    const along = iPos.add(iDir.mul(p.x.mul(iSize.x))).add(side.mul(p.y.mul(wDraw)));
    const c = cos(iMisc.y), s = sin(iMisc.y);
    const q = vec2(c.mul(p.x).sub(s.mul(p.y)), s.mul(p.x).add(c.mul(p.y))).mul(iSize.x.mul(2));
    const bill = iPos.add(camR.mul(q.x)).add(camU.mul(q.y));
    const ground = iPos.add(vec3(p.x, 0, p.y).mul(iSize.x.mul(2)));
    const wp = select(type.greaterThan(4.5).and(type.lessThan(5.5)).or(type.greaterThan(8.5)), ground, select(dot(iDir, iDir).greaterThan(1e-4), along, bill));
    return cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(wp, 1)));
  })();
  // the shapes. Everything that needs a pixel's size is worked out before any branch (WGSL allows derivatives only in uniform flow)
  const shape = Fn(() => {
    const st = uv(), c = st.sub(0.5), r = length(c).mul(2), type = iMisc.x;
    const fw = fwidth(st).mul(2), px = max(fw.x, fw.y).max(1e-5); // a pixel, in the shape's units (the quad is 2 across)
    const ax = abs(c.x).mul(2), ay = abs(c.y).mul(2), star = pow(ax, 0.42).add(pow(ay, 0.42)), fwStar = fwidth(star).max(1e-5);
    const cov = (sd, w) => clamp(sd.negate().div(w).add(0.5), 0, 1); // coverage of a pixel by the inside of a signed distance
    const a = float(0).toVar(), core = float(0).toVar(), shade = float(1).toVar();
    If(type.lessThan(0.5), () => { // a glow: a white-hot point inside its colour (a clash's centre, the films' dots, a charge's light)
      const cr = clamp(float(0.03).div(iSize.x.max(1e-3)), 0.12, 0.72);
      a.assign(exp(r.mul(r).mul(-6.5)).mul(0.85)); core.assign(cov(r.sub(cr), px));
    }).ElseIf(type.lessThan(1.5), () => { // a star: four sharp points (the films' clash), the middle white-hot
      a.assign(cov(star.sub(1), fwStar).max(exp(r.mul(r).mul(-9)).mul(0.35))); core.assign(cov(r.sub(0.16), px).max(cov(star.sub(0.55), fwStar).mul(0.8)));
    }).ElseIf(type.lessThan(2.5), () => { // a puff (dust, smoke): a torn shape that shrinks into itself as it ages (the films' Puff)
      const ag = iMisc.z, sd = iSize.y.mul(0.37).add(3.1), q = c.mul(2);
      const n = mx_noise_float(vec3(q.mul(2.2), sd)).mul(0.6).add(mx_noise_float(vec3(q.mul(5.3), sd.mul(1.7))).mul(0.25));
      const f = float(1).sub(r).add(n.mul(0.55)).sub(ag.mul(0.9)).sub(ag.mul(ag).mul(0.5)).sub(0.12);
      a.assign(cov(f.negate(), px.mul(2.2))); shade.assign(mix(0.72, 1, clamp(f.mul(2.5), 0, 1)));
    }).ElseIf(type.lessThan(3.5), () => { // a disc
      a.assign(cov(r.sub(0.86), px));
    }).ElseIf(type.lessThan(5.5), () => { // a ring, standing or on the ground: a thin line, its own colour round it
      const th = iMisc.z.max(0.012), d = abs(r.sub(float(1).sub(th))).sub(th);
      a.assign(cov(d, px).max(exp(d.max(0).div(th.mul(2.5)).pow(2).negate()).mul(0.35)).mul(select(r.lessThan(1), float(1), float(0))));
      core.assign(cov(d.add(th.mul(0.45)), px).mul(0.7));
    }).ElseIf(type.lessThan(6.5), () => { // a needle: a spark (rounded head, a tail), or a line drawn in the air (pointed both ends)
      const u = st.x, head = iMisc.y.greaterThan(0.5);
      const lens = pow(float(1).sub(ax).max(0), 0.62);
      const cap = sqrt(clamp(float(1).sub(u.sub(0.8).max(0).div(0.2).pow(2)), 0, 1));
      const hw = select(head, pow(u, 0.85).mul(cap), lens);
      a.assign(cov(ay.sub(hw), fw.y)); core.assign(cov(ay.sub(hw.mul(0.4)), fw.y).mul(iMisc.z).mul(select(head, u.mul(0.8).add(0.2), float(1))));
    }).ElseIf(type.lessThan(7.5), () => { // an ember: a small hot point
      a.assign(cov(r.sub(0.5), px).max(exp(r.mul(r).mul(-5)).mul(0.45))); core.assign(cov(r.sub(0.28), px));
    }).ElseIf(type.lessThan(8.5), () => { // a palm's cloud (the films' R 4:46): a hard torn shape; it collapses and shreds as it ages
      const ag = iMisc.z, sd = iSize.y, q = c.mul(2);
      const n = mx_noise_float(vec3(q.mul(2.3), sd)).mul(0.62).add(mx_noise_float(vec3(q.mul(5.1), sd.mul(1.7))).mul(0.38));
      const f = float(1).sub(r).add(n.mul(0.85)).sub(ag.mul(ag).mul(0.75)).sub(ag.mul(0.55).mul(mx_noise_float(vec3(q.mul(7.3), sd.mul(0.9).negate())).add(0.5)));
      const th = ag.mul(0.2).add(0.1);
      a.assign(cov(th.sub(f), px.mul(1.6))); shade.assign(mix(0.74, 1, clamp(f.sub(th).div(0.4), 0, 1)));
    }).Else(() => { // a drop landed: a flat splat with a ragged edge, darker where it is thick
      const q = c.mul(2), n = mx_noise_float(vec3(q.mul(3.1), iSize.y)).mul(0.35), f = float(0.82).sub(r).add(n);
      a.assign(cov(f.negate(), px.mul(1.5))); shade.assign(mix(1, 0.6, clamp(f.mul(4), 0, 1)));
    });
    return vec3(a, core, shade);
  })();
  const col = iCol.rgb, al = iCol.a, peak = max(col.r, max(col.g, col.b)).max(1e-4), hue = col.div(peak);
  const pure = mix(vec3(dot(hue, vec3(0.2126, 0.7152, 0.0722))), hue, 1.35).max(0); // its colour at its pure hue: a light's halo, never pastel
  const needle = iMisc.x.greaterThan(5.5).and(iMisc.x.lessThan(6.5)), keep = select(needle, thin, float(1));
  if (additive) {
    m.colorNode = white.mul(peak).mul(al).mul(keep).mul(pure.mul(shape.x).mul(HALO).add(mix(pure, vec3(1), 0.82).mul(shape.y).mul(HOT)));
    m.opacityNode = float(1);
  } else {
    // what isn't a light: dust and smoke take the room's light (the place's light probe, blurred, as it reaches the side the camera sees:
    // pink and cyan in the club, the Sun's white outside); a drop of blood or ink is drawn flat in its colour, as the films draw it
    const room = cubeTexture(Light.envTexture(), normalize(cameraPosition.sub(iPos)), float(5)).rgb, type = iMisc.x;
    const lit = col.mul(room.mul(1.3).add(white.mul(0.015))), drawn = col.mul(white).mul(0.55);
    m.colorNode = select(type.greaterThan(1.5).and(type.lessThan(2.5)).or(type.greaterThan(7.5).and(type.lessThan(8.5))), lit, drawn).mul(shape.z).mul(E.lit.mul(0.8).add(0.2));
    m.opacityNode = al.mul(shape.x).mul(keep).clamp(0, 1);
  }
  return m;
}

// afterimages (FX.ghost): the limbs' copies, in their colour, as light
function ghostMaterial() {
  const T = window.THREE, TSL = window.TSL;
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  m.blending = T.AdditiveBlending; m.colorNode = TSL.vec3(0.55).mul(Light.whiteNode()); // (times each instance's colour, which carries its fade)
  return m;
}

// ── the upload: FX.list into the quads, as js/fx.js FX.sync did, with the drawn shapes held on the films' frames ───────────────────
function syncFx() {
  const F = FX, A = F.add_, N = F.norm_;
  Fans.draw(F.arcs);
  A.n = 0; N.n = 0;
  const push = (S, x, y, z, dx, dy, dz, sx, sy, col, alpha, type, rot, extra) => {
    if (S.n >= S.cap) return;
    const i = S.n++, a = S.at;
    a.iPos.array[i * 3] = x; a.iPos.array[i * 3 + 1] = y; a.iPos.array[i * 3 + 2] = z;
    a.iDir.array[i * 3] = dx; a.iDir.array[i * 3 + 1] = dy; a.iDir.array[i * 3 + 2] = dz;
    a.iSize.array[i * 2] = sx; a.iSize.array[i * 2 + 1] = sy;
    const v = typeof col === 'string' ? linRGB(col) : col; a.iCol.array[i * 4] = v[0]; a.iCol.array[i * 4 + 1] = v[1]; a.iCol.array[i * 4 + 2] = v[2];
    a.iCol.array[i * 4 + 3] = alpha;
    a.iMisc.array[i * 3] = type; a.iMisc.array[i * 3 + 1] = rot; a.iMisc.array[i * 3 + 2] = extra;
  };
  let sh = 0;
  const SM = F.shardMesh, m4 = _sm4, q = _sq, e = _se, sc = _ssc, ps = _sps;
  for (const p of F.list) {
    const a = clamp01(p.life / p.max);
    if (p.shard) {
      if (sh >= 500) continue;
      e.set(p.rx, p.ry, 0); q.setFromEuler(e); sc.setScalar(p.size * Math.min(1, a * 3)); ps.set(p.x, p.y, p.z);
      m4.compose(ps, q, sc); SM.setMatrixAt(sh, m4); { const v = linRGB(p.color); _c.setRGB(v[0], v[1], v[2], THREE.LinearSRGBColorSpace); } SM.setColorAt(sh, _c); sh++;
      continue;
    }
    const S = p.add ? A : N, aS = clamp01(1 - step(p.max - p.life) / p.max); // aS: the life left, held on the films' frames
    if (p.weld) { // welding spatter: a bead's colour is its heat (js/fx.js weldColor); a hot one is a needle with a white core
      const c = weldColor(p.T), al = Math.min(1, p.T * 4);
      if (p.t === T_GLOW) push(S, p.x, p.y, p.z, 0, 0, 0, p.glob ? p.r * (0.5 + 0.5 * p.T) : p.r, 0, c, al * (p.glob ? 0.7 + 0.3 * Math.sin((Time.game + p.seed) * 40) : 1), T_GLOW, 0, 0);
      else {
        const sp = Math.hypot(p.vx, p.vy, p.vz) || 0.001, Lz = clamp(sp * 0.03, 0.03, 0.45);
        push(S, p.x - p.vx / sp * Lz / 2, p.y - p.vy / sp * Lz / 2, p.z - p.vz / sp * Lz / 2, p.vx / sp, p.vy / sp, p.vz / sp, Lz, p.width * (0.5 + 0.5 * p.T), c, al, T_STREAK, 1, p.T);
      }
      continue;
    }
    if (p.flare) { push(S, p.x, p.y, p.z, p.dx, p.dy, p.dz, p.len * (0.6 + 0.4 * aS), p.width * aS, p.color, aS, T_STREAK, 0, 1); continue; } // (the clash's level flare: a line, drawn)
    switch (p.t) {
      case T_STREAK: {
        if (p.slash) { // a cut left in the air: drawn in fast, then it thins on the films' frames
          if (p.life > p.max) break; // (not yet: delayed)
          const u = 1 - p.life / p.max, grow = Ease.outExpo(Math.min(1, u * 5));
          const x2 = lerp(p.x1, p.x2, grow), y2 = lerp(p.y1, p.y2, grow), z2 = lerp(p.z1, p.z2, grow);
          let dx = x2 - p.x1, dy = y2 - p.y1, dz = z2 - p.z1; const L = Math.hypot(dx, dy, dz) || 0.001; dx /= L; dy /= L; dz /= L;
          push(S, (p.x1 + x2) / 2, (p.y1 + y2) / 2, (p.z1 + z2) / 2, dx, dy, dz, L, p.width * 0.8 * (0.25 + 0.75 * aS), p.color, Math.sqrt(aS), T_STREAK, 0, 0.6 + 0.4 * aS);
        } else { // a spark: a needle along its flight, its head white while it is hot, cooling into its colour
          const sp = Math.hypot(p.vx, p.vy, p.vz) || 0.001, L = Math.max(0.05, sp * p.len * 1.2);
          push(S, p.x - p.vx / sp * L / 2, p.y - p.vy / sp * L / 2, p.z - p.vz / sp * L / 2, p.vx / sp, p.vy / sp, p.vz / sp, L, p.width * 0.7 * (0.5 + 0.5 * a), p.color, Math.min(1, a * 1.6), T_STREAK, 1, a * a);
        }
        break;
      }
      case T_RING: case T_GROUND_RING: { // out fast, thinning as it goes, never a fade (the films' ring: 2 to 3 frames)
        const u = Ease[p.ease](1 - aS);
        push(S, p.x, p.y, p.z, 0, 0, 0, lerp(p.r0, p.r1, u), 0, p.color, Math.sqrt(aS), p.t, 0, p.thick * 0.7 * (0.3 + 0.7 * aS));
        break;
      }
      case T_STAR: { const s = p.r * (0.5 + 0.5 * Ease.outCubic(aS)); push(S, p.x, p.y, p.z, 0, 0, 0, s, 0, p.color, Math.sqrt(aS), T_STAR, p.rot, 0); break; }
      case T_CLOUD: push(S, p.x, p.y, p.z, 0, 0, 0, p.r, p.seed, p.color, p.alpha * Math.min(1, a / 0.08) * (p.self ? 1 : 0.25 + 0.75 * F.lit), T_CLOUD, p.rot, 1 - aS); break;
      case T_EMBER: { const fl = 0.6 + 0.4 * Math.sin((Time.game + p.seed) * 20); push(S, p.x, p.y, p.z, 0, 0, 0, p.r * 0.8, 0, p.color, a * fl, T_EMBER, 0, 0); break; }
      case T_SOFT: push(S, p.x, p.y, p.z, 0, 0, 0, p.r * 0.8, (p.seed ??= Math.random() * 40), p.color, Math.min(1, (p.alpha || 0.3) * 1.3) * Math.min(1, a * 4), T_SOFT, 0, 1 - a); break; // (a puff holds its body and shrinks, where the old one faded)
      case T_BLOB: { // a drop (ink, blood): in flight a bead drawn along its flight, landed a flat splat that stays its while
        const sp = p.vx === undefined ? 0 : Math.hypot(p.vx, p.vy, p.vz), al = Math.min(1, a * 2);
        if (p.floor && sp < 0.01 && p.y - World.groundAt(p.x, p.z, p.y + 0.3) < 0.05) push(S, p.x, p.y + 0.004, p.z, 0, 0, 0, p.r * 1.6, (p.seed ??= Math.random() * 40), p.color, al, 9, 0, 0);
        else if (sp > 1.5) { const L = Math.min(p.r * 6, p.r * 2 + sp * 0.012); push(S, p.x - p.vx / sp * L / 2, p.y - p.vy / sp * L / 2, p.z - p.vz / sp * L / 2, p.vx / sp, p.vy / sp, p.vz / sp, L, p.r * 1.6, p.color, al, T_STREAK, 1, 0); }
        else push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, al, T_BLOB, 0, 0);
        break;
      }
      default: { // a glow: drawn (held on the films' frames) unless it flies (the films' dots, a charge's motes)
        const k = p.vx === undefined ? aS : a; push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, k, p.t, p.rot || 0, 0);
      }
    }
  }
  for (const qd of F.now) push(qd.add ? A : N, qd.x, qd.y, qd.z, qd.dir ? qd.dir[0] : 0, qd.dir ? qd.dir[1] : 0, qd.dir ? qd.dir[2] : 0, qd.sx, qd.sy, qd.color, qd.alpha, qd.type, qd.type === T_STREAK ? 0 : qd.rot, qd.type === T_STREAK ? 0.8 : qd.thick);
  F.now.length = 0;
  for (const S of [A, N]) { S.g.instanceCount = S.n; for (const k in S.at) { const at = S.at[k]; at.needsUpdate = true; at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, S.n) * at.itemSize); } }
  SM.count = sh; upInst(SM, sh);
  const G = F.ghostMesh; let gi = 0;
  const up = _sup, dir = _sdir, mid = _smid;
  for (const g of F.ghosts) {
    for (const s of g.segs) {
      if (gi >= 1400) break;
      dir.subVectors(s[1], s[0]); const L = dir.length() || 0.001; dir.divideScalar(L);
      mid.addVectors(s[0], s[1]).multiplyScalar(0.5); q.setFromUnitVectors(up, dir); sc.set(s[2] * 0.8, L * 0.92, s[2] * 0.8);
      m4.compose(mid, q, sc); G.setMatrixAt(gi, m4); _c.copy(g.pure || (g.pure = pureOf(g.color))).multiplyScalar(g.alpha); G.setColorAt(gi, _c); gi++;
    }
  }
  G.count = gi; upInst(G, gi);
}

// a colour at its pure hue, its brightest channel at one (a ghost's pale tint made a light's colour)
function pureOf(c) { const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, o = c.clone(); o.r = Math.max(0, l + (c.r - l) * 1.8); o.g = Math.max(0, l + (c.g - l) * 1.8); o.b = Math.max(0, l + (c.b - l) * 1.8); return o.multiplyScalar(1 / Math.max(1e-3, o.r, o.g, o.b)); }

// ── a cut's shape: a blade's trail (rig.js Smear) and a crescent left in the air (FX.crescent) ──────────────────────────────────────
// The films' smear (standard 5, Remake 4:02+06): a solid crescent filling the blade's arc from the hilt, 1 to 3 frames and gone. Here a
// band of the arc the blade swept: the edge the tip drew a white-hot line; inside it a solid body in the cut's colour (a hero's warm
// white, warming to the streak's colour; an enemy's tell), thin at its tail and full at the blade, a crescent with a hard inner edge.
// Each vertex carries u (0 the oldest of the arc, 1 the blade now), v (0 the hilt, 1 the edge) and k (how strong) in 'color', and its
// colour in 'tint'.
let smearMat = null;
function smearMaterial() {
  if (smearMat) return smearMat;
  const T = window.THREE, TSL = window.TSL, { attribute, vec3, float, fwidth, pow, clamp, mix, smoothstep, max } = TSL;
  const d = attribute('color', 'vec3'), tint = attribute('tint', 'vec3'), u = d.x, v = d.y, k = d.z;
  const fv = fwidth(v).max(1e-5), fu = fwidth(u).max(1e-5);
  const cov = (sd, w) => clamp(sd.negate().div(w).add(0.5), 0, 1);
  const inner = float(1).sub(pow(u.max(0), 0.6).mul(0.8)); // the crescent's inner edge: at the tip at its tail, most of the blade at its head
  const body = cov(inner.sub(v), fv).mul(cov(float(0.03).sub(u), fu));
  const across = clamp(v.sub(inner).div(float(1).sub(inner).max(0.02)), 0, 1); // 0 at the crescent's inner edge, 1 at the tip's
  const bodyCol = mix(tint.mul(vec3(1, 0.5, 0.22)), tint, smoothstep(0, 0.6, across)).mul(mix(0.3, 0.95, across.mul(across))); // (a warmer, deeper fringe inside: a hot cut, not a sheet of paper)
  const rim = cov(float(1).sub(u.mul(0.05).add(0.025)).sub(v), fv).mul(smoothstep(0, 0.45, u));
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false });
  m.blending = T.AdditiveBlending;
  m.colorNode = Light.whiteNode().mul(k).mul(bodyCol.mul(body).mul(max(float(0.55), u).mul(1.15)).add(mix(tint, vec3(1), 0.78).mul(rim).mul(HOT)));
  m.opacityNode = float(1);
  return (smearMat = m);
}
function tintAttr(g, n) { let t = g.getAttribute('tint'); if (!t) { t = new window.THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(window.THREE.DynamicDrawUsage); g.setAttribute('tint', t); } return t; }

// rig.js Smear.update, drawn here: the same history (the hilt and the tip each frame of the last tenth of a second), the same gate (the
// blade moving against the body: running doesn't smear, swinging does), the same growth with the streak (rig.js: held longer, its body
// warming to the tier's colour, a ghost arc past the tip from about 8 parries); the shape is the material's
function smearUpdate(color, streak = 0) {
  const H = this.hist, n = H.length;
  if (!this.gpu) { this.gpu = true; this.mesh.material = smearMaterial(); if (this.ghost) this.ghost.mesh.material = smearMaterial(); }
  let sp = 0;
  for (let i = 1; i < n; i++) sp += Math.hypot((H[i].tx - H[i].bx) - (H[i - 1].tx - H[i - 1].bx), (H[i].ty - H[i].by) - (H[i - 1].ty - H[i - 1].by), (H[i].tz - H[i].bz) - (H[i - 1].tz - H[i - 1].bz));
  const k = clamp01((sp - 0.6) / 1.6);
  if (color) this.color.set(color);
  const sc = this.hero && typeof Settings !== 'undefined' ? Settings.get('trailStreak') : 0, g = (this.glow = this.hero ? Math.min(1.5, streakGlow(streak) * sc) : 0);
  this.keep = 0.09 + 0.06 * g;
  this.tint.copy(this.hero ? _bone : this.color); if (this.hero) this.tint.lerp(this.color, Math.min(1, g));
  // the sweep now: from where the tip (against the body) last turned back, so a cut and the blade's return don't fold into a zigzag; a
  // smooth curve through its samples (Catmull-Rom), all the trail's slots along it, so a fast cut is an arc and not a few straight sides
  let s0 = 0;
  for (let i = n - 2; i >= 1; i--) {
    const ax = (H[i].tx - H[i].bx) - (H[i - 1].tx - H[i - 1].bx), ay = (H[i].ty - H[i].by) - (H[i - 1].ty - H[i - 1].by), az = (H[i].tz - H[i].bz) - (H[i - 1].tz - H[i - 1].bz);
    const bx = (H[i + 1].tx - H[i + 1].bx) - (H[i].tx - H[i].bx), by = (H[i + 1].ty - H[i + 1].by) - (H[i].ty - H[i].by), bz = (H[i + 1].tz - H[i + 1].bz) - (H[i].tz - H[i].bz);
    if (ax * bx + ay * by + az * bz < 0) { s0 = i; break; }
  }
  const P = this.pos, C = this.col, Tn = tintAttr(this.g, this.max * 2).array, kk = k * (1 + 0.15 * g), m = n - s0;
  for (let i = 0; i < this.max; i++) {
    const u = i / (this.max - 1), sf = s0 + u * Math.max(0, m - 1), j = Math.max(s0, Math.min(n - 2, Math.floor(sf))), t = sf - j;
    const a = H[Math.max(s0, j - 1)], b = H[j], c = H[Math.min(n - 1, j + 1)], d = H[Math.min(n - 1, j + 2)];
    if (!b || !c) { for (let q = 0; q < 6; q++) P[i * 6 + q] = q % 3 === 1 ? -99 : 0; continue; }
    const tx = cr(a.tx, b.tx, c.tx, d.tx, t), ty = cr(a.ty, b.ty, c.ty, d.ty, t), tz = cr(a.tz, b.tz, c.tz, d.tz, t), hx = cr(a.hx, b.hx, c.hx, d.hx, t), hy = cr(a.hy, b.hy, c.hy, d.hy, t), hz = cr(a.hz, b.hz, c.hz, d.hz, t);
    P[i * 6] = lerp(tx, hx, 0.97); P[i * 6 + 1] = lerp(ty, hy, 0.97); P[i * 6 + 2] = lerp(tz, hz, 0.97);
    P[i * 6 + 3] = tx; P[i * 6 + 4] = ty; P[i * 6 + 5] = tz;
    C[i * 6] = u; C[i * 6 + 1] = 0; C[i * 6 + 2] = kk; C[i * 6 + 3] = u; C[i * 6 + 4] = 1; C[i * 6 + 5] = kk;
    for (let q = 0; q < 2; q++) { Tn[i * 6 + q * 3] = this.tint.r; Tn[i * 6 + q * 3 + 1] = this.tint.g; Tn[i * 6 + q * 3 + 2] = this.tint.b; }
  }
  this.g.attributes.position.needsUpdate = true; this.g.attributes.color.needsUpdate = true; this.g.attributes.tint.needsUpdate = true;
  this.mesh.visible = k > 0.01 && m >= 3;
  const G = this.ghost; if (!G) return;
  const e = clamp01((g - 0.6) / 0.25), lag = 3; G.mesh.visible = this.mesh.visible && e > 0.01 && n > lag + 2; if (!G.mesh.visible) return;
  const GT = tintAttr(G.g, this.max * 2).array;
  for (let i = 0; i < this.max; i++) {
    const h = H[Math.min(n - 1 - lag, Math.max(0, i - (this.max - n + lag)))], u = clamp01((i - (this.max - n + lag)) / (n - 1 - lag));
    G.pos[i * 6] = lerp(h.hx, h.tx, 0.9); G.pos[i * 6 + 1] = lerp(h.hy, h.ty, 0.9); G.pos[i * 6 + 2] = lerp(h.hz, h.tz, 0.9);
    G.pos[i * 6 + 3] = lerp(h.hx, h.tx, 1.2); G.pos[i * 6 + 4] = lerp(h.hy, h.ty, 1.2); G.pos[i * 6 + 5] = lerp(h.hz, h.tz, 1.2);
    const kg = k * e * 0.5; G.col[i * 6] = u; G.col[i * 6 + 1] = 0; G.col[i * 6 + 2] = kg; G.col[i * 6 + 3] = u; G.col[i * 6 + 4] = 1; G.col[i * 6 + 5] = kg;
    for (let j = 0; j < 2; j++) { GT[i * 6 + j * 3] = this.tint.r; GT[i * 6 + j * 3 + 1] = this.tint.g; GT[i * 6 + j * 3 + 2] = this.tint.b; }
  }
  G.g.attributes.position.needsUpdate = true; G.g.attributes.color.needsUpdate = true; G.g.attributes.tint.needsUpdate = true;
}
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const _bone = { r: 1, g: 0.9, b: 0.8, isColor: true }; // (replaced by the real colour at the first update: COL.bone, linear)

// FX.crescent (a charged cut's arc, Clyde's kick, the dancers' fans): the same shape on a fan from a fifth of the radius to the tip,
// drawn in over its sweep (one of the films' frames at most), held, gone. One mesh for all of them (FX keeps at most 13).
const Fans = {
  N: 24, MAX: 14, mesh: null,
  init(R) {
    const T = window.THREE, V = this.MAX * (this.N + 1) * 2, g = new T.BufferGeometry();
    const at = (n) => new T.BufferAttribute(new Float32Array(V * n), n).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', at(3)); g.setAttribute('color', at(3)); g.setAttribute('tint', at(3));
    const idx = []; for (let a = 0; a < this.MAX; a++) for (let i = 0; i < this.N; i++) { const o = (a * (this.N + 1) + i) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setIndex(idx); g.setDrawRange(0, 0);
    this.g = g; this.mesh = new T.Mesh(g, smearMaterial()); this.mesh.frustumCulled = false; R.fxGroup.add(this.mesh);
    _bone.r = linRGB(COL.bone)[0]; _bone.g = linRGB(COL.bone)[1]; _bone.b = linRGB(COL.bone)[2];
  },
  draw(arcs) {
    if (!this.g) return;
    const P = this.g.attributes.position.array, C = this.g.attributes.color.array, Tn = this.g.attributes.tint.array, N = this.N; let na = 0;
    for (const A of arcs) {
      if (na >= this.MAX) break;
      const end = clamp01(A.t / Math.max(1e-3, A.sweep)), k = A.alpha * (A.life > CG.SMEAR_OUT ? 1 : clamp01(A.life / CG.SMEAR_OUT)), col = linRGB(A.tint), r0 = A.r * 0.2;
      for (let i = 0; i <= N; i++) {
        const u = i / N, ang = A.a * end * u, cs = Math.cos(ang), sn = Math.sin(ang), o = (na * (N + 1) + i) * 6;
        for (let j = 0; j < 2; j++) {
          const rr = j ? A.r : r0, b = o + j * 3;
          P[b] = A.c[0] + (A.u[0] * cs + A.v[0] * sn) * rr; P[b + 1] = A.c[1] + (A.u[1] * cs + A.v[1] * sn) * rr; P[b + 2] = A.c[2] + (A.u[2] * cs + A.v[2] * sn) * rr;
          C[b] = u; C[b + 1] = j; C[b + 2] = k; Tn[b] = col[0]; Tn[b + 1] = col[1]; Tn[b + 2] = col[2];
        }
      }
      na++;
    }
    this.g.setDrawRange(0, na * N * 6); this.mesh.visible = na > 0;
    if (na) for (const k of ['position', 'color', 'tint']) this.g.attributes[k].needsUpdate = true;
  },
};
