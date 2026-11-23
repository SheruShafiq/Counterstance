// The figures on WebGPU (2026-11-21): the heroes' and the cast's look carried across from its WebGL shaders (js/render.js InkShader,
// js/dress.js ShadowShader and the suits' SUIT_FS) as one lit material. What the old look meant is kept: a dark body with a breath of its
// colour (the game's own numbers: uBase, uAlbedo, uHint, uKeep), a crisp rim at the outline (uBandLo/Hi, uRimI), a flash that shows who
// they are, the hit's white, the fade (uAlpha), the impact frames' flat colour (uFlat). What changes is where the light comes from: the
// old rim was lit by a fixed moon and fire; this one is the colour of the room behind the figure (the place's light probe), and the body
// takes the place's real lights like everything else. The game goes on writing the same uniforms: nothing in it changes.
// Not carried across yet (WGPU.missing): the suits' drawn lines, the veins, the heads' sheen, the patent-leather highlight.
import * as T from 'three/webgpu';
import { Fn, reference, normalWorld, positionWorld, cameraPosition, cubeTexture, output, select, smoothstep, dot, vec2, vec3, vec4, float, mix, uv, fwidth, sin, cos, max, abs, exp, step, length, attribute, uniformArray, Loop, atan, mod, fract, floor, clamp, min, dFdx, dFdy, int } from 'three/tsl';
import { Light } from './light.js';

const cloneUniforms = (src) => { const out = {}; for (const [k, u] of Object.entries(src || {})) { const v = u && u.value; out[k] = { value: v && v.isTexture ? v : v && typeof v.clone === 'function' ? v.clone() : Array.isArray(v) ? v.map((x) => (x && x.clone ? x.clone() : x)) : v }; } return out; };
const COPY = ['side', 'transparent', 'depthWrite', 'depthTest', 'blending', 'fog', 'alphaTest'];

// a body's arrays made in another realm (the suits' aPar and aRest, where each vertex lies on the body: dress.js) are typed arrays WebGPU's
// vertex formats don't recognise (it matches them by constructor): copied into this page's own, once, before the first draw that reads them
function native(g) {
  if (!g || g.userData.native) return; g.userData.native = true;
  for (const a of Object.values(g.attributes)) { const C = a.array && globalThis[a.array.constructor.name]; if (C && ArrayBuffer.isView(a.array) && !(a.array instanceof C)) a.array = new C(a.array); }
}

export class FigureMaterial extends T.MeshStandardNodeMaterial {
  constructor(params = {}, kind = 'ink') {
    super();
    this.uniforms = params.uniforms || {}; this.kind = kind; this.roughness = 0.5; this.metalness = 0; this.isFigure = true;
    for (const k of COPY) if (params[k] !== undefined) this[k] = params[k];
    // (the game edits some figures' shader text after making them, js/dress.js: the hair's fade at the root. Kept, so the edits land;
    // WebGPU never compiles them)
    this.vertexShader = params.vertexShader || ''; this.fragmentShader = params.fragmentShader || ''; this.defines = { ...(params.defines || {}) };
  }
  copy(source) { super.copy(source); this.uniforms = cloneUniforms(source.uniforms); this.kind = source.kind; return this; }
  // the nodes are made at the first draw, from the uniforms as the game left them (Lit.shader and dress.js's SHADE replace some after
  // the material is made: a node made at once would read the old ones)
  setup(builder) { if (!this.made) this.make(); native(builder.geometry); return super.setup(builder); }
  make() {
    this.made = true;
    const U = this.uniforms, r = (name, type, fallback) => (U[name] ? reference('value', type, U[name]) : fallback);
    const base = r('uBase', 'color', vec3(0.004)), lit = r('uLit', 'float', float(1)), white = Light.whiteNode();
    this.colorNode = this.kind === 'ink' ? base : mix(base, r('uAlbedo', 'color', base), r('uHint', 'float', float(0)).add(r('uKeep', 'float', float(0))).min(1));
    // the rim: a crisp band at the outline, as bright as the room behind it and its colour (the probe, a little blurred, in the direction
    // the surface faces), tinted by the figure's own rim; a faint line in its own colour even against the dark, so a shape always closes
    const N = normalWorld, V = cameraPosition.sub(positionWorld).normalize(), edge = float(1).sub(dot(N, V).clamp(0, 1));
    const fs = this.fragmentShader || '', sheet = fs.includes('band = 1.0 - smoothstep(0.75, 2.0, px)'); // (the game edits the old shader's text for its looks: read here for what they ask)
    const nv = dot(N, V).max(0), q2 = nv.mul(nv), sheetBand = smoothstep(0.75, 2, q2.div(fwidth(q2).max(1e-5))).oneMinus(); // (the sheet's narrow white contour, dress.js sheetWhiteMaterial)
    const band = sheet ? sheetBand : smoothstep(r('uBandLo', 'float', float(0.64)), r('uBandHi', 'float', float(0.9)), edge).mul(float(1).sub(smoothstep(0.55, 0.95, N.y).mul(0.6)));
    const rimC = r('uRim', 'color', vec3(1)), room = cubeTexture(Light.envTexture(), N, float(4)).rgb;
    let glow = band.mul(r('uRimI', 'float', float(1))).mul(room.mul(rimC).mul(1.8).add(rimC.mul(white).mul(0.06))).mul(lit);
    // a flash shows who they are, for a moment (render.js LightRig: where it is, its colour, how strong)
    const toF = r('uFlashPos', 'vec3', vec3(0, -100, 0)).sub(positionWorld), fd = toF.length();
    const flash = r('uFlashI', 'float', float(0)).div(fd.mul(fd).mul(0.6).add(1));
    glow = glow.add(r('uFlashColor', 'color', vec3(1)).mul(flash).mul(band.mul(1.4).add(0.04)).mul(dot(N, toF.div(fd)).mul(0.8).add(0.2).clamp(0, 1)).mul(white));
    // the hit: a white-hot rim that fades and the body a touch whiter (enemies.js: a blow sets it full and it falls over a fifth of a
    // second), as the WebGL figure has it. (The whole body flat white for its first tenth of a second, 2026-11-22, lit every struck enemy
    // up as a glowing silhouette: the user, 2026-11-23, "none of our existing FX work really works anymore ... out of place and weird")
    const hit = r('uHit', 'float', float(0));
    glow = glow.add(vec3(1).mul(hit.mul(hit)).mul(band.mul(0.9).add(0.08)).mul(white)); // (falling as its square: the blow's white is its first frames, the body dark again by the next beat)
    glow = glow.add(bodyMarks(this, U, r, band, lit, white, fs));
    this.emissiveNode = glow;
    this.opacityNode = r('uAlpha', 'float', float(1));
    // the ink's law where the place asks for it (Light.inkNode: the club): the light on the body rolled off toward a thirtieth of the camera's
    // white, its own glow (rim, flash, hit, marks) kept whole
    if (this.kind === 'ink' || this.kind === 'shade') { const L = white.mul(0.03), on = output.rgb.sub(glow).max(0); this.inkOut = vec4(mix(output.rgb, on.div(on.div(L).add(1)).add(glow), Light.inkNode()), output.a); }
    // the impact frames: the figure as one flat colour, nothing else (render.js)
    let out = this.inkOut || output;
    if (U.uFlat) out = select(r('uFlat', 'float', float(0)).greaterThan(0.5), vec4(r('uFlatColor', 'color', vec3(0)), 1), out);
    if (out !== output) this.outputNode = out;
  }
}

// The heroes' eyes (js/dress.js HeroFigure, the face's eye patches): an almond between two lids (open, tilt, the lower lid's lift, how
// wide), a bright core, a hot middle, a faint glow round it; the same shapes from the same uniforms (HeroFigure.EYES' expressions write
// them), lit as the camera sees a glowing thing. The patch outside the almond is the head's dark.
const EYE = 'uniform float uOpen, uTilt, uLow, uSide, uW, uSheet;';
function eyeMaterial(p) {
  const U = p.uniforms || {}, r = (n, t, f) => (U[n] ? reference('value', t, U[n]) : f);
  const M = +((/\* ([\d.]+) \/ uSize/.exec(p.vertexShader || '') || [])[1] || 1); // (the patch's half-size, baked into the old shader's text)
  const m = new T.MeshBasicNodeMaterial(); m.uniforms = U; m.vertexShader = p.vertexShader; m.fragmentShader = p.fragmentShader; m.isFigure = true;
  const vP = uv().mul(2).sub(1).mul(M).div(r('uSize', 'float', float(1))), shift = r('uShift', 'vec2', vec2(0)), side = r('uSide', 'float', float(1)), W = r('uW', 'float', float(1));
  const open = r('uOpen', 'float', float(0.42)), tilt = r('uTilt', 'float', float(0)), low = r('uLow', 'float', float(0)), sheet = r('uSheet', 'float', float(0));
  const x0 = vP.x.sub(shift.x).mul(side).div(W), y0 = vP.y.sub(shift.y), a = tilt.mul(0.28), turn = sheet.greaterThan(0.5);
  const x = select(turn, x0.mul(cos(a)).add(y0.mul(sin(a))), x0), y = select(turn, x0.negate().mul(sin(a)).add(y0.mul(cos(a))), y0);
  const w = max(0, float(1).sub(x.mul(x))), sw = w.sqrt(), flat = float(1).sub(sheet);
  const top = open.mul(w).add(tilt.mul(flat).mul(0.3).mul(x).mul(sw)), bot = open.mul(-0.78).mul(w).add(low.mul(open).mul(1.4).mul(w)).add(tilt.mul(flat).mul(0.08).mul(x).mul(w));
  const d = max(max(y.sub(top), bot.sub(y)), abs(x).sub(1)), aa = fwidth(d).mul(1.2).add(0.004), lids = step(0.004, top.sub(bot));
  const core = float(1).sub(smoothstep(aa.negate(), aa, d)).mul(lids);
  const glow = exp(max(d, 0).mul(-70)).mul(0.04).mul(lids).mul(float(1).sub(smoothstep(0.6, 1, max(abs(vP.x), abs(vP.y)).div(M))));
  const hx = x.sub(shift.x.mul(side).mul(2.2).div(W)), hot = core.mul(float(1).sub(smoothstep(0, 0.5, length(vec2(hx.mul(0.8), y.sub(top.add(bot).mul(0.5)).div(max(0.05, top.sub(bot))).mul(2))))));
  m.colorNode = r('uCol', 'color', vec3(1)).mul(core.mul(0.84).add(glow.mul(core)).add(hot.mul(0.35))).mul(Light.whiteNode()).mul(1.4);
  return m;
}

// a WebGL shader material the figures make (makeInk, makeShadow, the eyes) becomes its lit equal; anything else is left to the stand-in (boot.js)
export function translate(p) {
  if (!p || !p.fragmentShader) return null;
  if (p.fragmentShader.startsWith(EYE)) return eyeMaterial(p);
  if (typeof CONSOLE_UI !== 'undefined' && p.fragmentShader === CONSOLE_UI.fragmentShader) return consoleMaterial(p);
  // (the game's shaders are constants of its own scripts, js/render.js and js/dress.js, loaded before any figure is made)
  const fs = p.fragmentShader, ink = typeof InkShader !== 'undefined' ? InkShader : null, shade = typeof ShadowShader !== 'undefined' ? ShadowShader : null, suit = typeof SUIT_FS !== 'undefined' ? SUIT_FS : null;
  if (ink && fs === ink.fragmentShader) return new FigureMaterial(p, 'ink');
  if (shade && fs === shade.fragmentShader) return new FigureMaterial(p, 'shade');
  if (suit && fs === suit) { window.WGPU && WGPU.miss('js/dress.js SUIT_FS', "the suits' drawn lines (the cloth is carried across)"); return new FigureMaterial(p, 'suit'); }
  return null;
}

// What the old shaders drew on the bodies (2026-11-22, the user: "still missing the FX work on Vee and Clyde's bodies ... the patterns
// on their bodies"), from the same uniforms the game writes (js/dress.js): the suits' data lines and Clyde's traces with the light
// running along them, the sheet's sparse stars, the tier's veins, the ribbon's thread. As light, in the camera's whites.
function bodyMarks(mat, U, r, band, lit, white, fs) {
  let out = vec3(0);
  const PI = Math.PI, W = positionWorld;
  if (mat.kind === 'suit' && U.uL0) {
    const P = attribute('aPar', 'vec4'), Rs = attribute('aRest', 'vec4');
    const px = max(length(fwidth(W)).mul(0.8), 1e-5), pc = max(length(fwidth(Rs.xy)).mul(0.75), 1e-5);
    const L0 = uniformArray(U.uL0.value, 'vec4'), L1 = uniformArray(U.uL1.value, 'vec4'), Len = r('uLen', 'vec4', vec4(0.5)), T = r('uLineT', 'float', float(0)), TI = r('uTI', 'float', float(1));
    const part = P.x, sAlong = P.y, rad = max(length(P.zw), 0.01), th = atan(P.w, P.z);
    const lenOf = (pt) => select(pt.lessThan(0.5), Len.x, select(pt.lessThan(1.5), Len.w, select(pt.lessThan(3.5), Len.y, Len.z)));
    const acc = Fn(() => { const acc = float(0).toVar(); // (loops only run inside a function's own stack)
    Loop({ start: int(0), end: r('uLN', 'int', int(0)), type: 'int', condition: '<' }, ({ i }) => { // the data lines: razor streaks round the limbs, a packet of light running along each
      const a = L0.element(i), b = L1.element(i), pt = floor(b.x.add(0.5)), on = step(abs(part.sub(pt)), 0.02), Ln = lenOf(pt);
      const d0 = mod(th.sub(a.y).add(PI), 2 * PI).sub(PI), p = vec2(sAlong.sub(a.x).mul(Ln), d0.mul(rad)), q = vec2(a.z.sub(a.x).mul(Ln), a.w.sub(a.y).mul(rad));
      const h = clamp(dot(p, q).div(max(dot(q, q), 1e-8)), 0, 1), d = length(p.sub(q.mul(h))), w = b.y.mul(0.5);
      const k = smoothstep(w, w.add(px), d).oneMinus().mul(min(1, b.y.div(px))), tip = smoothstep(0, 0.12, h).mul(smoothstep(0.88, 1, h).oneMinus());
      const dash = select(b.w.greaterThan(0.5), step(0.22, fract(h.mul(b.w).add(b.z))), float(1)), x = fract(h.sub(T).sub(b.z)).sub(0.5).mul(8);
      acc.assign(max(acc, k.mul(tip).mul(dash).mul(exp(x.mul(x).negate()).mul(1.6).add(1)).mul(on)));
    });
    if (U.uT0) { // Clyde's traces ("like tech patterns"): straight runs and sharp bends on his body seen flat, round pads at their ends
      const T0 = uniformArray(U.uT0.value, 'vec4'), T1 = uniformArray(U.uT1.value, 'vec4'), TP = uniformArray(U.uTP.value, 'vec4'), TK = r('uTK', 'float', float(2.5)), pp = Rs.xy, sd = Rs.z, has = step(0.5, Rs.w);
      Loop({ start: int(0), end: r('uTN', 'int', int(0)), type: 'int', condition: '<' }, ({ i }) => {
        const a = T0.element(i), b = T1.element(i), side = step(1e-9, b.x.mul(sd)), q = a.zw.sub(a.xy), L = length(q);
        const h = clamp(dot(pp.sub(a.xy), q).div(max(L.mul(L), 1e-10)), 0, 1), d = length(pp.sub(a.xy).sub(q.mul(h))), w = b.y.mul(0.0005);
        const k = smoothstep(w, w.add(pc), d).oneMinus().mul(min(1, w.mul(2).div(pc))), x = fract(b.z.add(h.mul(L)).mul(TK).sub(T)).sub(0.5).mul(9);
        acc.assign(max(acc, k.mul(exp(x.mul(x).negate()).mul(1.8).add(1)).mul(b.w).mul(side).mul(has).mul(TI)));
      });
      Loop({ start: int(0), end: r('uTPN', 'int', int(0)), type: 'int', condition: '<' }, ({ i }) => {
        const c = TP.element(i), side = step(1e-9, c.w.mul(sd)), rr = abs(c.z), d = length(pp.sub(c.xy)), w = 0.00055;
        const ring = smoothstep(w, pc.add(w), abs(d.sub(rr))).oneMinus().mul(min(1, float(2 * w).div(pc))), disc = smoothstep(rr, rr.add(pc), d).oneMinus();
        acc.assign(max(acc, select(c.z.greaterThan(0), ring, disc).mul(1.25).mul(side).mul(has).mul(TI)));
      });
    }
      return acc;
    })();
    const stars = fs.includes('sheetStars');
    out = out.add(r('uLineCol', 'color', vec3(1)).mul(acc).mul(r('uLineI', 'float', float(0.6))).mul(stars ? 0.6 : 1));
    if (stars) { // the sheet's sparse stars: tiny points of light scattered on the suit, about a pixel at any distance
      const pt = floor(part.add(0.5)), Ln = lenOf(pt);
      const uvS = vec2(sAlong.mul(Ln), th.mul(rad)).mul(65), dx = dFdx(uvS), dy = dFdy(uvS), cell = floor(uvS), f = fract(uvS);
      const h = fract(sin(dot(cell, vec2(127.1, 311.7)).add(pt.mul(71.7))).mul(43758.5453)), c = vec2(fract(h.mul(17.13)), fract(h.mul(47.37))).mul(0.6).add(0.2), d = f.sub(c);
      const det = dx.x.mul(dy.y).sub(dx.y.mul(dy.x)), area = max(abs(det), 1e-6), rs = fract(h.mul(31.7)).mul(0.09).add(0.07);
      const scr = vec2(d.x.mul(dy.y).sub(d.y.mul(dy.x)), d.y.mul(dx.x).sub(d.x.mul(dx.y))).div(select(abs(det).greaterThan(1e-6), det, float(1e-6)));
      const radius = min(0.85, rs.div(area.sqrt())), dotL = smoothstep(max(0, radius.sub(0.5)), radius.add(0.5), length(scr)).oneMinus();
      const st = step(0.958, h).mul(dotL).mul(min(1, rs.mul(rs).mul(PI).div(area))).mul(smoothstep(0.03, 0.12, abs(part.sub(pt))).oneMinus()).mul(TI);
      out = out.add(vec3(0.65, 0.72, 0.85).mul(st));
    }
  }
  if (U.uVein) { // the tier's veins: red threads crawling under the skin
    const vn = abs(sin(W.x.mul(7).add(sin(W.y.mul(11).add(r('uVeinT', 'float', float(0)).mul(1.5))).mul(1.6))).mul(sin(W.z.mul(9).add(W.y.mul(5)))));
    out = out.add(vec3(1, 0.16, 0.22).mul(r('uVein', 'float', float(0))).mul(smoothstep(0, 0.06, vn).oneMinus()).mul(band.add(0.4)));
  }
  if (fs.includes('vRibbonUV') && U.uRibbonT) { // the ribbon: a rose thread through a tiny star pattern, a wave running along it, a lit core
    const ru = uv(), rp = vec2(ru.x.mul(4), ru.y.mul(92)), cell = floor(rp), h = fract(sin(dot(cell, vec2(127.1, 311.7))).mul(43758.5453)), rpx = max(length(fwidth(rp)), 0.001);
    const star = step(0.92, h).mul(smoothstep(0.1, rpx.add(0.1), length(fract(rp).sub(0.5))).oneMinus()).mul(min(1, float(0.2).div(rpx)));
    const re = abs(sin(ru.x.mul(2 * PI))), thread = smoothstep(0.035, max(fwidth(re), 0.001).add(0.035), re).oneMinus(), ring = r('uRibbonRing', 'float', float(0));
    const along = mix(ru.y, ru.x, ring), wv = max(0, abs(fract(along.sub(r('uRibbonT', 'float', float(0)))).sub(0.5)).mul(2).oneMinus()).pow(10);
    const rose = mix(vec3(0.85, 0.035, 0.22), vec3(1, 0.86, 0.95), smoothstep(0.6, 1, wv)), across = mix(abs(cos(ru.x.mul(2 * PI))), abs(ru.y.mul(2).sub(1)), ring);
    out = out.add(rose.mul(thread.mul(wv.mul(0.8).add(0.16)).add(star.mul(wv.mul(0.45).add(0.24)))).mul(r('uRibbonI', 'float', float(1))));
    out = out.add(vec3(2.4, 0.55, 1).mul(across.mul(across).oneMinus().mul(0.28).add(0.72)).mul(r('uRibbonGlow', 'float', float(1))));
  }
  return out.mul(lit).mul(white);
}

// Clyde's console (js/dress.js CONSOLE_UI, the user's pick): a frame, a ring at the wrist end filling with the Weight, his log scrolling, a
// cursor blinking, the glass between lit a little; in his white, out with every parry; a screen, so it gives off light
function consoleMaterial(p) {
  const U = p.uniforms || {}, r = (n, t, f) => (U[n] ? reference('value', t, U[n]) : f);
  const m = new T.MeshBasicNodeMaterial({ side: T.DoubleSide, fog: true }); m.uniforms = U; m.vertexShader = p.vertexShader; m.fragmentShader = p.fragmentShader; m.isFigure = true;
  m.polygonOffset = true; m.polygonOffsetFactor = -2;
  const S = r('uSize', 'vec2', vec2(0.038, 0.086)), fill = r('uFill', 'float', float(0)), t = r('uT', 'float', float(0)), pos = uv().mul(S), px = max(length(fwidth(pos)), 1e-5);
  const hash = (n) => fract(sin(n.mul(12.9898)).mul(43758.5453));
  const qf = abs(pos.sub(S.mul(0.5))).sub(S.mul(0.5).sub(0.0022));
  let a = smoothstep(0.0006, px.add(0.0006), abs(max(qf.x, qf.y))).oneMinus().mul(0.7);
  const d = pos.sub(vec2(S.x.mul(0.5), S.y.mul(0.22))), R = S.x.mul(0.3), rr = length(d), ang = fract(atan(d.x, d.y).div(2 * Math.PI).add(1));
  a = max(a, smoothstep(0.0016, px.add(0.0016), abs(rr.sub(R))).oneMinus().mul(select(ang.lessThan(fill), float(1), float(0.2))));
  a = max(a, smoothstep(R.mul(0.32), R.mul(0.32).add(px), rr).oneMinus().mul(fill.mul(0.6).add(0.4)));
  const row = 0.0036, y0 = S.y.mul(0.45), y1 = S.y.sub(0.0045), sc = t.mul(0.0024), yy = pos.y.sub(y0).add(mod(sc, row));
  const inside = step(y0, pos.y).mul(step(pos.y, y1)).mul(step(0.0045, pos.x)).mul(step(pos.x, S.x.sub(0.0045)));
  const k = floor(yy.div(row)).sub(floor(sc.div(row))), fy = fract(yy.div(row)), x = pos.x.sub(0.0045).div(S.x.sub(0.009)), len = hash(k.mul(1.7)).mul(0.65).add(0.3);
  const on = step(x, len).mul(step(0.2, fract(x.mul(floor(hash(k.mul(3.1)).mul(3)).add(2)).add(hash(k))))).mul(smoothstep(0.25, 0.4, abs(fy.sub(0.5))).oneMinus());
  a = max(a, inside.mul(on).mul(hash(k.mul(7.3)).mul(0.45).add(0.45)).mul(smoothstep(y1.sub(0.005), y1, pos.y).oneMinus()));
  const e = max(vec2(0.0045, y0.sub(0.0034)).sub(pos), pos.sub(vec2(0.0075, y0.sub(0.001))));
  a = max(a, smoothstep(0, px, max(e.x, e.y)).oneMinus().mul(step(0.5, fract(t.mul(1.6)))));
  m.colorNode = r('uCol', 'color', vec3(1)).mul(a.add(0.11)).mul(r('uLit', 'float', float(1))).mul(Light.whiteNode()).mul(1.3);
  return m;
}
