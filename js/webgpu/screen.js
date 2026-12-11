// The screen's own effects on the WebGPU renderer (2026-11-22): what the old post shader drew over the whole frame (js/render.js
// PostShader), made new for the new look, as the fight's effects were (js/webgpu/fx.js; the user: "make new and better ones", "a mix,
// both sharp and graphic and hot and bright"). The game writes the same numbers it always did (R.render: R.post.uniforms, FX.impact);
// this reads them each frame. Two halves:
//  - in the scene's light, before the bloom: a flash is light added over the frame in its colour, so it blooms; the films' dark frame
//    (standard 7: one frame at about a quarter) takes the world's light down and leaves what is hot
//  - on the finished picture: the ink frames (the films' white-out, negative, red frame and strobe: FX.impactFrame), the Cut-in's cards
//    (FX.cutIn, the default since FB-1175: a black card with only the hot thing lit, ink cards drawn from the frame's own depth and
//    light), speed lines, the hurt's red, the drained colour of a read dodge or a death, a flood, the gather's dark, a line of light
// Not here yet (WGPU.missing): the shockwave's ripple, the zoom and whip blurs, the lights' trails at speed, the world split, the
// chromatic fringe, the murk and the grain.
import { Light } from './light.js';
import { SpeedFX } from './speedfx.js';

const lin = (hex) => new window.THREE.Color(hex); // (a THREE.Color holds linear values: what the picture is composed in before sRGB)

export const Screen = {
  U: null, tones: new Map(),

  setup(W) {
    this.W = W;
    const T = window.THREE, { uniform, uniformArray } = window.TSL, V2 = (x, y) => new T.Vector2(x, y);
    this.U = {
      flash: uniform(0), flashCol: uniform(lin('#ffffff')), dim: uniform(0),
      impact: uniform(0), impC: uniform(V2(0.5, 0.5)), impCol: uniform(lin('#8ff4ff')), seed: uniform(0), ang: uniform(0), style: uniform(0), speckle: uniform(1),
      aspect: uniform(1.7), res: uniform(V2(1280, 720)), time: uniform(0), grain: uniform(0),
      shock: uniform(0), shockR: uniform(0), shockC: uniform(V2(0.5, 0.5)), chroma: uniform(0), split: uniform(0), splitAng: uniform(0), splitC: uniform(V2(0.5, 0.5)), splitN: uniform(1),
      blur: uniform(0), blurC: uniform(V2(0.5, 0.5)), streak: uniform(0), streakC: uniform(V2(0.5, 0.5)), hole: uniform(V2(0.5, 0.5)), holeR: uniform(0.12), whip: uniform(V2(1, 0)), whipA: uniform(0),
      speed: uniform(0), lines: uniform(1), speedC: uniform(V2(0.5, 0.5)), speedCol: uniform(lin('#dff6ff')), gather: uniform(0), flood: uniform(0), floodCol: uniform(lin('#b0101e')), grey: uniform(0), red: uniform(0), vig: uniform(0.55), edge: uniform(0), edgeCol: uniform(lin('#ffffff')),
      sag: uniform(0), sagC: uniform(V2(0.5, 0.5)), // (Vee's coil: the lights sag toward her, FX.sag)
      rip: uniformArray(Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 0)), 'vec4'), // (the air bent by the effects' shocks: js/webgpu/fx.js Effects.ripples)
      line: uniform(0), lineY: uniform(0.5), lineCol: uniform(lin('#ffe6b0')),
      cut: uniform(0), cutBlack: uniform(0), pol: uniform(0), cutZ: uniform(5), near: uniform(0.1), far: uniform(1200), tanV: uniform(V2(0.6, 0.35)), upV: uniform(new T.Vector3(0, 1, 0)), ink: uniform(lin('#000000')), paper: uniform(lin('#ffffff')), hue: uniform(lin('#ff8000')),
    };
    // (the grade's cold teal shadows, the WebGL post's murk, are not drawn here: the user, 2026-11-23, "Leave it off")
  },

  // each frame, after R.render has written its numbers and before the frame is drawn
  frame(R, W) {
    const P = R.post.uniforms, U = this.U, T = window.THREE;
    U.flash.value = P.uFlash.value; U.flashCol.value.copy(P.uFlashCol.value); U.dim.value = P.uDim.value;
    U.impact.value = P.uImpact.value; U.impC.value.copy(P.uImpactC.value); U.impCol.value.copy(P.uImpactCol.value); U.seed.value = P.uSeed.value; U.ang.value = P.uAccentAng.value; U.style.value = P.uImpStyle.value; U.speckle.value = P.uSpeckle.value;
    U.aspect.value = P.uAspect.value; U.res.value.copy(P.uRes.value); U.time.value = P.uTime.value; U.grain.value = P.uGrain.value;
    { const src = typeof FX !== 'undefined' && FX.ripples || [], A = U.rip.array; for (let i = 0; i < A.length; i++) { const q = src[i]; if (q) A[i].set(q[0], q[1], q[2], q[3]); else A[i].w = 0; } }
    U.sag.value = typeof FX !== 'undefined' ? FX.sag : 0; if (U.sag.value > 0 && R.toUV) { const c = R.toUV(FX.sagC[0], FX.sagC[1], FX.sagC[2]); U.sagC.value.set(c[0], c[1]); }
    U.shock.value = P.uShock.value; U.shockR.value = P.uShockR.value; U.shockC.value.copy(P.uShockC.value); U.chroma.value = P.uChroma.value;
    U.split.value = P.uSplit.value; U.splitAng.value = P.uSplitAng.value; U.splitC.value.copy(P.uSplitC.value); U.splitN.value = P.uSplitN.value;
    U.blur.value = P.uBlur.value; U.blurC.value.copy(P.uBlurC.value); U.streak.value = P.uStreak.value; U.streakC.value.copy(P.uStreakC.value); U.hole.value.copy(P.uHole.value); U.holeR.value = P.uHoleR.value;
    U.whip.value.copy(P.uWhip.value); U.whipA.value = P.uWhipA.value;
    U.speed.value = P.uSpeed.value; U.speedC.value.copy(P.uSpeedC.value);
    U.lines.value = typeof Player !== 'undefined' && SpeedFX.ownsLines(Player) ? 0 : 1; // (Vee's rush draws its lines as air in the world: js/webgpu/speedfx.js airLines)
    const goldRush = typeof Player !== 'undefined' && Player.hero === 'vee' && (Player.rushBonus || 0) > 0;
    U.speedCol.value.set(goldRush ? '#ffe08c' : '#dff6ff');
    U.gather.value = P.uGather.value; U.flood.value = P.uFlood.value; U.floodCol.value.copy(P.uFloodCol.value);
    U.edge.value = typeof FX !== 'undefined' ? Math.min(1, FX.edge || 0) : 0; if (U.edge.value > 0) U.edgeCol.value.set(FX.edgeColor || '#ffffff');
    U.grey.value = P.uGrey.value; U.red.value = P.uRed.value; U.vig.value = P.uVig.value; U.line.value = P.uLine.value; U.lineY.value = P.uLineY.value; U.lineCol.value.copy(P.uLineCol.value);
    U.cut.value = P.uCut.value; U.cutBlack.value = P.uCutBlack.value; U.pol.value = P.uPol.value;
    U.near.value = R.camera.near; U.far.value = R.camera.far; // (the scene camera's: in this pass cameraNear and cameraFar are the full-screen quad's)
    { const ty = Math.tan((R.camera.fov * Math.PI) / 360) / (R.camera.zoom || 1); U.tanV.value.set(ty * R.camera.aspect, ty); U.upV.value.set(0, 1, 0).transformDirection(R.camera.matrixWorldInverse); } // (a surface's slope, from the depth)
    const im = typeof FX !== 'undefined' ? FX.impact : null;
    if (U.cut.value > 0.5 && im) { // the Cut-in's card: its two tones from the moment's hue, and how far the contact is (what is behind it gets the spikes)
      const t = this.tonesOf(im.color); U.ink.value.copy(t[0]); U.paper.value.copy(t[1]); U.hue.value.copy(t[2]);
      const v = new T.Vector3(im.x, im.y, im.z).applyMatrix4(R.camera.matrixWorldInverse); U.cutZ.value = Math.max(0.5, -v.z);
    }
  },

  // the moment's two tones, as the Cut-in has them (ZZZ: cyan on near-black, cream on burnt orange, white on black for a plain one):
  // ink, the hue's own near-black; paper, its palest; and the hue itself, for a card that flips
  tonesOf(hex) {
    let t = this.tones.get(hex); if (t) return t;
    const T = window.THREE, S = T.SRGBColorSpace, h = {}; lin(hex).getHSL(h, S);
    t = [new T.Color().setHSL(h.h, h.s, 0.05, S), new T.Color().setHSL(h.h, h.s * 0.7, 0.9, S), new T.Color().setHSL(h.h, Math.max(0.75, h.s), 0.55, S)];
    this.tones.set(hex, t); return t;
  },

  // in the scene's light (HDR), before the bloom
  hdr(lit) {
    const { vec3, dot, mix, smoothstep, float } = window.TSL, U = this.U, white = Light.whiteNode();
    const l = dot(lit.rgb, vec3(0.2126, 0.7152, 0.0722)).div(white);
    return lit.rgb.mul(mix(float(1).sub(U.dim), 1, smoothstep(1.5, 4, l))).add(U.flashCol.mul(white).mul(U.flash).mul(0.7));
  },

  // The picture moved (2026-11-23, carried across from the WebGL post): read from the finished picture as a texture, at a place moved by the
  // world split (everything one side of a cut slides along it, a seam of light on the cut) and a shockwave's ring (the picture bent outward
  // in a band), with the chromatic fringe (red and blue apart toward the edges), the zoom blur toward a blow, the lights' trails at speed
  // (only what is bright, smeared toward where you go, outside the hole round the hero) and a whip pan's smear. pic: a texture node
  ldr0(pic) {
    const TSL = window.TSL, U = this.U, { Fn, If, vec2, vec3, vec4, float, screenUV, length, normalize, exp, cos, sin, dot, smoothstep, abs, mix, clamp, fract, min } = TSL;
    SpeedFX.legSetup(R);
    const streakClear = this.clearOfHero;
    return Fn(() => {
      const asp = vec2(U.aspect, 1), p = vec2(screenUV.x, screenUV.y.oneMinus()).toVar(), seam = float(0).toVar(); // (p: up the screen, as the game's points are)
      const at = (q) => pic.sample(vec2(q.x, q.y.oneMinus())).rgb;
      If(U.split.greaterThan(0), () => {
        for (let i = 0; i < 3; i++) If(float(i).lessThan(U.splitN), () => {
          const ang = U.splitAng.add(i * 0.5).sub(U.splitN.sub(1).mul(0.25)), dir = vec2(cos(ang), sin(ang)), nrm = vec2(dir.y.negate(), dir.x);
          const c = U.splitC.add(vec2(0, float(i).sub(U.splitN.sub(1).mul(0.5)).mul(0.12))), side = dot(p.sub(c).mul(asp), nrm).toVar();
          If(side.greaterThan(0), () => { p.subAssign(dir.mul(U.split.mul(0.06)).div(asp)); });
          seam.addAssign(smoothstep(0, U.split.mul(0.01).add(0.004), abs(side)).oneMinus().mul(U.split));
        });
      });
      If(U.shock.greaterThan(0), () => {
        const d = p.sub(U.shockC).mul(asp), z = length(d).sub(U.shockR).div(0.035);
        p.subAssign(normalize(d.add(1e-5)).div(asp).mul(exp(z.mul(z).negate())).mul(U.shock).mul(0.03));
      });
      // the sag (Vee's coil, FX.sag): the picture drawn in toward a point a little, tight round it (the lights sag toward her)
      If(U.sag.greaterThan(0.001), () => { const d = p.sub(U.sagC).mul(asp), dl = length(d); p.addAssign(d.div(asp).mul(exp(dl.div(0.2).pow(2).negate()).mul(U.sag).mul(0.05))); });
      // the air a shock goes through, bent: each ripple a band round its centre that pushes the picture outward, wider as it grows
      for (let i = 0; i < 6; i++) { const q = U.rip.element(i); If(q.w.greaterThan(0), () => {
        const d = p.sub(q.xy).mul(asp), w = q.z.mul(0.18).add(0.012), z = length(d).sub(q.z).div(w);
        p.subAssign(normalize(d.add(1e-5)).div(asp).mul(exp(z.mul(z).negate())).mul(q.w).mul(w).mul(0.9));
      }); }
      const col = vec3(0).toVar();
      If(U.chroma.greaterThan(0), () => { const o = p.sub(0.5).mul(U.chroma.mul(0.012)); col.assign(vec3(at(p.add(o)).r, at(p).g, at(p.sub(o)).b)); }).Else(() => { col.assign(at(p)); });
      col.assign(SpeedFX.legBlur(p, col, pic, this.W.sceneDepth)); // (Vee's legs at a sprint, blurred along their own swing)
      If(U.blur.greaterThan(0), () => { const acc = col.toVar(); for (let i = 1; i < 10; i++) acc.addAssign(at(p.add(U.blurC.sub(p).mul(U.blur.mul(0.016 * i))))); col.assign(acc.div(10)); });
      // speed's tunnel (the rush): outside the hole round the hero the world itself stretched toward where they go, buildings, towers and
      // floor lines alike, more the farther out, and what is lit leaving a trail of light. 16 taps along the line to streakC, each pixel's
      // first a different share of a step on (interleaved gradient noise): fewer, all in step, read as eight ghost copies of every edge
      If(U.streak.greaterThan(0), () => {
        // (the hole taller than it is wide and generously protecting Vee even on steep pitch or hard supersonic carve banking)
        const hr = U.holeR.mul(1.38);
        const k = U.streak.mul(smoothstep(hr, hr.mul(2.05), length(p.sub(U.hole).mul(asp).mul(vec2(1, 0.62))))).toVar();
        // (never longer than toward a point 1.2 screen heights off: seen from the side the vanishing point lies far off the screen)
        const to = U.streakC.sub(p), dir = to.mul(min(float(1.25).div(length(to.mul(asp)).max(1e-5)), 1)).mul(k.mul(0.19)).toVar();
        const jit = fract(fract(dot(p.mul(U.res), vec2(0.06711056, 0.00583715))).mul(52.9829189)).toVar(), acc = vec3(0).toVar(), hi = vec3(0).toVar(), sum = float(0).toVar();
        for (let i = 0; i < 16; i++) {
          const u = jit.add(i).div(16), w = u.mul(-0.65).add(1), c = at(clamp(p.add(dir.mul(u)), 0.001, 0.999)).toVar();
          acc.addAssign(c.mul(w)); sum.addAssign(w); hi.addAssign(c.mul(smoothstep(0.60, 1.15, dot(c, vec3(0.2126, 0.7152, 0.0722)))).mul(w));
        }
        col.assign(mix(col, acc.div(sum), clamp(k.mul(0.84), 0, 0.88)));
        col.addAssign(hi.mul(k.mul(0.11)));
      });
      // the sag's light: what is bright round the point smeared in toward it (each pixel takes the bright from farther out), tight round her
      If(U.sag.greaterThan(0.001), () => {
        const d = p.sub(U.sagC), dl = length(d.mul(asp)), k = U.sag.mul(exp(dl.div(0.32).pow(2).negate())).toVar(), hi = vec3(0).toVar();
        for (let i = 1; i <= 10; i++) { const c = at(clamp(p.add(d.mul(k.mul(0.022 * i))), 0.001, 0.999)); hi.addAssign(c.mul(smoothstep(0.55, 1.1, dot(c, vec3(0.2126, 0.7152, 0.0722)))).mul(1 - i / 11)); }
        col.addAssign(hi.mul(k.mul(0.09)));
      });
      const clearOf = streakClear(p);
      // speed: the picture streaked away from where you go, as a camera moving fast blurs it (strongest at the edges, none at its centre)
      If(U.blur.lessThanEqual(0).and(U.speed.greaterThan(0)), () => { const acc = col.toVar(), k = U.speed.mul(0.012).mul(smoothstep(0.08, 0.6, length(p.sub(U.speedC).mul(asp)))).mul(clearOf); for (let i = 1; i < 8; i++) acc.addAssign(at(p.add(U.speedC.sub(p).mul(k.mul(i))))); col.assign(acc.div(8)); });
      If(U.blur.lessThanEqual(0).and(U.whipA.greaterThan(0)), () => { const acc = col.toVar(), off = U.whip.mul(U.whipA.mul(0.05)); for (let i = 1; i < 10; i++) acc.addAssign(at(p.add(off.mul(i / 10 - 0.5)))); col.assign(acc.div(10)); });
      col.addAssign(vec3(1, 0.94, 0.82).mul(seam.mul(1.5)));
      return vec4(col, 1);
    })();
  },

  // 0 on the running hero, 1 away from them (only while the run's streaks say where they are): speed lines and blur keep off their body
  clearOfHero: (p) => { const { vec2, length, select, smoothstep, float } = window.TSL, U = Screen.U, hr = U.holeR.mul(1.2); return select(U.streak.greaterThan(0), smoothstep(hr, hr.mul(2.1), length(p.sub(U.hole).mul(vec2(U.aspect, 0.62)))), float(1)); },

  // on the finished picture (linear, 0 to 1, before sRGB)
  ldr(col, depthNode) {
    const TSL = window.TSL, U = this.U;
    const { Fn, If, vec2, vec3, vec4, float, screenUV, dot, cross, mix, smoothstep, clamp, length, abs, atan, sin, cos, fract, floor, max, min, exp, step, select, perspectiveDepthToViewZ } = TSL;
    const PI2 = 6.283185;
    const h1 = (x) => fract(sin(x.mul(127.1).add(U.seed)).mul(43758.5453));
    const h2 = (v) => fract(sin(dot(v, vec2(12.9898, 78.233)).add(U.seed)).mul(43758.5453));
    const vnoise = (x) => { const i = floor(x), f = fract(x); return mix(h1(i), h1(i.add(1)), f.mul(f).mul(float(3).sub(f.mul(2)))); };
    const lum = (c) => dot(c, vec3(0.2126, 0.7152, 0.0722));
    return Fn(() => {
      const p = vec2(screenUV.x, screenUV.y.oneMinus()), asp = vec2(U.aspect, 1); // (p: up the screen, as the game's screen points are)
      const c = vec3(col.rgb).toVar();
      const toward = (C) => p.sub(C).mul(asp);
      const speedLines = (C, inner, dens) => { const d = toward(C), r = length(d), n = vnoise(atan(d.y, d.x).mul(dens)), reach = n.oneMinus().mul(0.35).add(inner); return smoothstep(0.62, 0.9, n).mul(smoothstep(reach, reach.add(0.25), r)); };
      const speckle = (C, scale, thr, nearOnly) => { // (the WebGL post's speckle: each cell of a grid may hold one drop, its edge uneven)
        const q = p.mul(asp).mul(scale), cell = floor(q), cc = C.mul(asp).mul(scale); let s = float(0);
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const id = cell.add(vec2(i, j)), h = h2(id), near = smoothstep(0, scale * 0.4, length(id.sub(cc))).oneMinus();
          const on = step(near.mul(-0.08).add(thr), h).mul(nearOnly ? step(0.25, near) : 1);
          const pos = id.add(vec2(h2(id.add(3.1)), h2(id.add(7.7)))), dir = pos.sub(cc).add(1e-4).normalize(), off = q.sub(pos), along = dot(off, dir);
          const tail = select(along.lessThan(0), near.mul(2).add(2.2), float(1)), lo = vec2(along.div(tail), dot(off, vec2(dir.y.negate(), dir.x))), an = atan(lo.y, lo.x);
          const rr = h2(id.add(11.3)).mul(0.28).add(0.1).mul(sin(an.mul(3).add(h.mul(40))).mul(0.12).add(sin(an.mul(7).add(h.mul(90))).mul(0.07)).add(1));
          s = max(s, smoothstep(rr.mul(0.8), rr, length(lo)).oneMinus().mul(on)); }
        return s; };
      const star = (C, size) => { const q = abs(toward(C)).div(size); return max(smoothstep(0, q.x.oneMinus().mul(0.13).add(0.006), q.y).oneMinus().mul(step(q.x, 1)), smoothstep(0, q.y.oneMinus().mul(0.13).add(0.006), q.x).oneMinus().mul(step(q.y, 1))); };
      // the gather (the Counter's): everything but the brightest goes dark and warm
      c.assign(mix(c, c.mul(vec3(1.05, 0.85, 0.7)).mul(0.55), U.gather.mul(smoothstep(0.6, 1.4, lum(c)).oneMinus())));
      // a flood: the world one colour for a beat (hurt, a kill, a Counter), what is bright surviving it
      c.assign(mix(c, U.floodCol.mul(lum(c).mul(1.4).add(0.18)), U.flood.mul(smoothstep(0.7, 1.3, lum(c)).oneMinus())));
      // a read dodge's, or a death's, drained colour
      c.assign(mix(c, vec3(lum(c).mul(1.1)), U.grey));
      // the hurt's red at the edges (a blow taken; low health's heartbeat), and the view closing (the G of a hard climb, a death)
      const r0 = length(toward(vec2(0.5, 0.5)));
      c.assign(mix(c, vec3(0.42, 0.006, 0.02), U.red.mul(smoothstep(0.3, 1.0, r0)).mul(0.85)));
      c.assign(mix(c, U.edgeCol.mul(1.4), U.edge.mul(smoothstep(0.5, 0.95, r0)))); // a flash at the edges only (FX.edgeFlash): the middle stays clear
      c.assign(c.mul(clamp(U.vig.sub(0.55), 0, 1).mul(smoothstep(0.25, 0.95, r0)).oneMinus()));
      // speed lines: in loose groups at the frame's sides and corners, flowing rather than ticking, never over the hero or the middle (the user,
      // 2026-12-03: "toned down just a bit and done more intelligently"); how strong is the run's to say (movement.js veeSlip)
      If(U.speed.mul(U.lines).greaterThan(0.01), () => {
        const sk = clamp(U.speed, 0, 1), dc = toward(U.speedC), rr = length(dc), up = U.upV.xy.div(length(U.upV.xy).max(1e-3)), an = atan(dot(dc, up), dot(dc, vec2(up.y, up.x.negate()))); // (round from the world's level, not the frame's: the camera banks with her turn and the lines banked with it)
        // Anisotropic edge weight: crisp along outer corners & sides, 65% softer directly above head / straight on tarmac
        const sideBias = abs(cos(an)).mul(0.62).add(0.38);
        // Organic kinetic gust clusters so lines breathe in sharp groups rather than a uniform 360° wall
        const gust = smoothstep(0.26, 0.84, vnoise(an.mul(5.8).add(U.time.mul(2.1))));
        const flowA = U.time.mul(5.4), flowB = U.time.mul(3.1);
        const fine = vnoise(an.mul(104).add(flowA)), bold = vnoise(an.mul(42).sub(flowB));
        const innerR = mix(float(0.72), float(0.52), sk);
        const reachF = fine.oneMinus().mul(0.24).add(innerR), reachB = bold.oneMinus().mul(0.28).add(innerR.add(0.06));
        const maskF = smoothstep(0.76, 0.96, fine).mul(smoothstep(reachF, reachF.add(0.22), rr));
        const maskB = smoothstep(0.80, 0.97, bold).mul(smoothstep(reachB, reachB.add(0.24), rr)).mul(mix(float(0.35), float(1.0), gust));
        const inkMask = smoothstep(0.72, 0.92, vnoise(an.mul(62).add(flowB.mul(1.2)))).mul(smoothstep(innerR.add(0.10), innerR.add(0.36), rr)).mul(gust);
        const w = sk.mul(sideBias).mul(this.clearOfHero(p));
        c.assign(mix(c, c.mul(0.78), inkMask.mul(w).mul(0.26)));
        c.assign(c.add(U.speedCol.mul(maskF.mul(0.44).add(maskB.mul(0.56))).mul(w)));
      });
      // a line of light across the whole frame (the Kagura strike): a core a couple of pixels thick and its glow
      const dy = abs(p.y.sub(U.lineY)).mul(U.res.y);
      c.assign(c.add(U.lineCol.mul(exp(dy.mul(dy).div(-2)).mul(1.6).add(exp(dy.div(-14)).mul(0.35))).mul(U.line)));
      // film grain, in the dark only (Settings → Grain, off by default)
      c.addAssign(h2(p.mul(U.res).add(fract(U.time.mul(13)).mul(97))).sub(0.5).mul(U.grain).mul(smoothstep(0, 0.5, lum(c)).oneMinus()));
      If(U.cut.greaterThan(0.5), () => {
        // ── the Cut-in's cards ──
        const d = toward(U.impC), r = length(d);
        If(U.cutBlack.greaterThan(0.5), () => { // the black card: nothing but the hot thing at the contact
          const g = exp(r.mul(-16)).mul(1.3).add(star(U.impC, 0.2)).add(speedLines(U.impC, 0.05, 40).mul(exp(r.mul(-5))).mul(0.8));
          c.assign(U.paper.mul(clamp(g, 0, 1)));
        }).Else(() => { // an ink card: the scene in two tones, its contours from its own depth, its dark hatched toward the contact
          const px = vec2(1.6).div(U.res).mul(max(1, U.res.y.div(900)));
          const z = (o) => perspectiveDepthToViewZ(depthNode.sample(screenUV.add(o)).r, U.near, U.far).negate();
          const zc = z(vec2(0)), e = float(0).toVar(), OFF = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]], zs = OFF.map((o) => z(vec2(o[0], o[1]).mul(px)));
          zs.forEach((zn) => e.assign(max(e, smoothstep(0.03, 0.09, abs(zn.sub(zc)).div(min(zn, zc).max(0.01))))));
          // the surface's slope from its depth (a floor is hatched into a moire, so floors get their contours only)
          const at = (o, zz) => vec3(p.x.add(o[0]).mul(2).sub(1).mul(U.tanV.x), p.y.sub(o[1]).mul(2).sub(1).mul(U.tanV.y), -1).mul(zz);
          const n = cross(at([px.x, 0], zs[0]).sub(at([px.x.negate(), 0], zs[1])), at([0, px.y], zs[2]).sub(at([0, px.y.negate()], zs[3]))).normalize();
          const flat = smoothstep(0.7, 0.88, abs(dot(n, U.upV)));
          // hatching where a surface turns from a light up and to the left (its normal from the depth, turned to face the eye): the shadow
          // side of a figure in lines, its lit side paper. (By how dark the picture was, a dark suit was hatched all over into a dot screen,
          // the user, 2026-11-23: the impact frames "don't look great")
          const far = smoothstep(22, 60, zc).oneMinus(), ang = atan(d.y, d.x), nf = select(n.z.lessThan(0), n.negate(), n), sl = dot(nf, vec3(-0.45, 0.6, 0.65).normalize());
          const l1 = smoothstep(0.12, 0.26, abs(fract(ang.mul(110)).sub(0.5))).oneMinus(), l2 = smoothstep(0.12, 0.26, abs(fract(p.x.mul(U.res.x).sub(p.y.mul(U.res.y)).div(6)).sub(0.5))).oneMinus();
          const near = smoothstep(1, 2.5, abs(zc.sub(U.cutZ)).div(U.cutZ.max(1)).mul(4)).oneMinus(); // (only round the blow: the whole dark club hatched was a moire)
          const hatch = smoothstep(-0.05, 0.18, sl).oneMinus().mul(l1).add(smoothstep(-0.55, -0.35, sl).oneMinus().mul(l2)).mul(far).mul(near).mul(flat.oneMinus());
          const k = ang.div(PI2).add(0.5).mul(34), hh = h2(vec2(floor(k), 0)), len = hh.mul(0.45).add(0.22);
          const spike = step(0.4, hh).mul(step(abs(fract(k).sub(0.5)), smoothstep(0.06, len, r).oneMinus().mul(0.2))).mul(step(0.06, r));
          const back = max(step(U.cutZ.add(3), zc).mul(spike), smoothstep(U.cutZ.add(1.5), U.cutZ.add(8), zc).mul(speedLines(U.impC, 0.22, 70)).mul(0.9));
          const m = clamp(max(max(e.mul(far), hatch), max(back, star(U.impC, 0.2))), 0, 1);
          c.assign(mix(U.paper, select(U.pol.greaterThan(0.5), U.hue, U.ink), m));
        });
      }).ElseIf(U.impact.greaterThan(0.5), () => {
        // ── the ink frames ── (R.render hides the world for 1 to 4: what is left is the figures; where anything was drawn, its depth says)
        const d = toward(U.impC), r = length(d), a = atan(d.y, d.x), st = U.style;
        const fig = step(perspectiveDepthToViewZ(depthNode.sample(screenUV).r, U.near, U.far).negate(), U.far.mul(0.95));
        // the lines, by the blow: a burst of spikes (the parry's), a cut along the blade, a drop raining onto it, rings
        const lines = float(0).toVar();
        If(st.lessThan(0.5), () => {
          lines.assign(speedLines(U.impC, 0.16, 110)); // (many fine lines of uneven reach, as the WebGL frame: forty fat spokes read as a diagram)
        }).ElseIf(st.lessThan(1.5), () => {
          const ad = vec2(cos(U.ang), sin(U.ang)), nd = vec2(ad.y.negate(), ad.x), across = dot(d, nd), along = dot(d, ad);
          lines.assign(smoothstep(0.55, 0.85, vnoise(across.mul(140))).mul(smoothstep(0.02, 0.1, abs(along))).mul(smoothstep(0.25, 0.7, abs(across)).oneMinus()));
        }).ElseIf(st.lessThan(2.5), () => {
          const n = vnoise(d.x.mul(120)), len = n.oneMinus().mul(0.6).add(0.15);
          const rain = smoothstep(0.66, 0.74, n).mul(step(0, d.y)).mul(smoothstep(0.04, 0.12, d.y)).mul(smoothstep(len, len.add(0.2), d.y).oneMinus());
          lines.assign(max(rain, smoothstep(0.004, 0.009, abs(d.y.add(0.01))).oneMinus().mul(smoothstep(0.3, 0.9, abs(d.x)).oneMinus())));
        }).Else(() => {
          lines.assign(smoothstep(0.8, 0.92, fract(r.mul(9).sub(U.seed))).mul(smoothstep(0.45, 0.7, vnoise(a.mul(18).add(r.mul(5))))).mul(smoothstep(0.08, 0.14, r)));
        });
        // the spatter: a few big throws, fine droplets near the blow, teardrops whose tails point back at it (Settings → Speckle)
        const spat = max(speckle(U.impC, 16, 0.975, false), speckle(U.impC, 50, 0.95, true)).mul(U.speckle);
        lines.assign(max(lines.mul(0.95), spat));
        const paper = vec3(0.93, 0.91, 0.87), ink = vec3(0.0037, 0.0034, 0.006), hue = U.impCol, md = U.impact;
        const ad = vec2(cos(U.ang), sin(U.ang)), acc = smoothstep(0.003, 0.007, abs(dot(d, vec2(ad.y.negate(), ad.x)))).oneMinus(); // (the blow's own line through the contact, in its colour)
        If(md.lessThan(1.5), () => { // ink on paper: the figures black on paper barely touched by the moment's hue, the lines ink
          c.assign(mix(mix(mix(mix(paper, hue, 0.04), ink, fig), ink, lines), hue, acc.mul(0.35)));
        }).ElseIf(md.lessThan(2.5), () => { // the strobe's other frame: paper figures on ink, the lines lit in the moment's colour
          c.assign(mix(mix(hue.mul(0.03), paper, fig), hue, lines));
        }).ElseIf(md.lessThan(3.5), () => { // a colour card: the films' red frame, white figures on the deep colour
          c.assign(mix(mix(mix(hue, ink, fig), paper, lines), paper, acc)); // (the WebGL card's: the world one flat colour, the figures ink, the lines white)
        }).ElseIf(md.lessThan(4.5), () => { // the black card: dark, and the hot thing at the contact
          c.assign(hue.mul(clamp(exp(r.mul(-16)).mul(1.3).add(star(U.impC, 0.18)), 0, 1)));
        }).Else(() => { // the negative: the world kept, its light turned inside out
          // (inverted as the picture is seen, sRGB, and back, at a third of white: a whole bright frame was a flash, not a negative)
          c.assign(clamp(c, 0, 1).pow(1 / 2.2).oneMinus().pow(2.2).mul(0.3));
        });
      });
      return vec4(c, 1);
    })();
  },
};
