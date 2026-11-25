// The figures on WebGPU: the void look of js/dress.js's ShadowShader (the heroes and their clothes) and js/render.js's InkShader (the
// enemies), written as native node materials that do the same sums. The bodies are black voids that take no light. A crisp rim at the
// outline, lit from a fixed moon and the fires (LightRig), keeps a breath of the cloth's colour. The suits carry their drawn lines and the
// sheet's stars, and a flash shows who they are for a moment. Nothing here is lit by the place: the user (2026-11-25) wanted the WebGL look
// back exactly, "pure black void bodies, the crisp white rim at the outline, the suit lines and stars as they were". The 2026-11-21 port
// had turned the void into lit, glossy grey.
// The sums are in the old picture's units, where 1 is white on screen, and are scaled at the end by the camera's white
// (Light.whiteNode), as every unlit thing of the old game is (boot.js).
import * as T from 'three/webgpu';
import { Fn, reference, materialReference, normalWorldGeometry, faceDirection, positionWorld, cameraPosition, output, select, smoothstep, dot, vec2, vec3, vec4, float, mix, uv, fwidth, sin, cos, max, abs, exp, step, length, attribute, uniformArray, Loop, atan, mod, fract, floor, clamp, min, dFdx, dFdy, int, pow, normalize } from 'three/tsl';
import { Light } from './light.js';

const cloneUniforms = (src) => { const out = {}; for (const [k, u] of Object.entries(src || {})) { const v = u && u.value; out[k] = { value: v && v.isTexture ? v : v && typeof v.clone === 'function' ? v.clone() : Array.isArray(v) ? v.map((x) => (x && x.clone ? x.clone() : x)) : v }; } return out; };
const COPY = ['side', 'transparent', 'depthWrite', 'depthTest', 'blending', 'fog', 'alphaTest'];

// a body's arrays made in another realm (the suits' aPar and aRest, where each vertex lies on the body: dress.js) are typed arrays WebGPU's
// vertex formats don't recognise (it matches them by constructor): copied into this page's own, once, before the first draw that reads them
function native(g) {
  if (!g || g.userData.native) return; g.userData.native = true;
  for (const a of Object.values(g.attributes)) { const C = a.array && globalThis[a.array.constructor.name]; if (C && ArrayBuffer.isView(a.array) && !(a.array instanceof C)) a.array = new C(a.array); }
}

export class FigureMaterial extends T.MeshBasicNodeMaterial {
  constructor(params = {}, kind = 'ink') {
    super();
    this.uniforms = params.uniforms || {}; this.kind = kind; this.isFigure = true;
    for (const k of COPY) if (params[k] !== undefined) this[k] = params[k];
    // (the game edits some figures' shader text after making them, js/dress.js: the looks below are read from those edits)
    this.vertexShader = params.vertexShader || ''; this.fragmentShader = params.fragmentShader || ''; this.defines = { ...(params.defines || {}) };
  }
  copy(source) { super.copy(source); this.uniforms = cloneUniforms(source.uniforms); this.kind = source.kind; return this; }
  // the nodes are made at the first draw, from the uniforms as the game left them (Lit.shader and dress.js's SHADE replace some after
  // the material is made: a node made at once would read the old ones)
  setup(builder) { if (!this.made) this.make(); native(builder.geometry); return super.setup(builder); }
  make() {
    this.made = true;
    const U = this.uniforms, cast = this.userData.castBody, fs = this.fragmentShader || '', ink = this.kind === 'ink';
    // Cast bodies share a shader graph. Read the uniforms of the person being drawn so a hit lights only that person.
    const r = (name, type, fallback) => !U[name] ? fallback : cast ? materialReference('uniforms.' + name + '.value', type) : reference('value', type, U[name]);
    const f = (name, v) => r(name, 'float', float(v));
    // what the game's edits to the old shader text ask for (dress.js): the sheet's narrow white contour, its stars, the hair's root fading
    // to the scalp, look B's head taking the suit's look where it is sewn onto the neck, the ribbon
    const sheet = fs.includes('band = 1.0 - smoothstep(0.75, 2.0, px)'), stars = fs.includes('sheetStars'), ribbon = fs.includes('vRibbonUV') && U.uRibbonT;
    const rootK = U.uScalp && fs.includes('vHairRoot') ? +((/\(uSheen \+ root \* ([\d.]+)\)/.exec(fs) || [])[1] || 0) : null, sewn = !!U.uBandLo2;
    const white = Light.whiteNode(), lit = f('uLit', 1), W = positionWorld;
    const n = ink ? normalWorldGeometry : normalWorldGeometry.mul(faceDirection); // (an open garment's inside is in its own shadow, not all edge)
    const V = cameraPosition.sub(W).normalize(), nv = dot(n, V), edge = float(1).sub(nv.clamp(0, 1));
    const moonDir = r('uMoonDir', 'vec3', vec3(-0.45, 0.75, -0.5).normalize()), fireDir = r('uFireDir', 'vec3', vec3(0.2, -0.6, 0.75).normalize());
    const moon = dot(n, moonDir).mul(0.75).add(0.35).clamp(0, 1), fire = dot(n, fireDir.negate()).mul(1.2).sub(0.1).clamp(0, 1);
    const toF = r('uFlashPos', 'vec3', vec3(0, -100, 0)).sub(W), fd = toF.length(), fdot = dot(n, toF.div(fd)), flashI = f('uFlashI', 0), flashC = r('uFlashColor', 'color', vec3(1));
    const base = r('uBase', 'color', vec3(0.004)), rim = r('uRim', 'color', vec3(1)), hit = f('uHit', 0);
    const top = float(1).sub(smoothstep(0.55, 0.95, n.y).mul(0.6));
    let col, band;
    if (ink) { // js/render.js InkShader: the enemies
      band = smoothstep(0.64, 0.9, edge).mul(top);
      col = base.mul(moon.mul(0.4).add(0.8)).add(rim.mul(f('uRimI', 1)).mul(band).mul(moon.mul(moon).add(0.1))).add(vec3(1, 0.36, 0.14).mul(band).mul(fire).mul(0.7)).mul(lit);
      col = col.add(flashC.mul(flashI.mul(fdot.mul(0.8).add(0.2).clamp(0, 1)).div(fd.mul(fd).mul(0.6).add(1))).mul(band.mul(1.4).add(0.04)));
    } else { // js/dress.js ShadowShader: the heroes, their clothes, the cast
      const st = sewn ? smoothstep(0.45, 1, attribute('aW', 'vec3').z) : null, both = (k, v) => (sewn ? mix(f(k, v), f(k + '2', v), st) : f(k, v)); // (look B's head: its own look at 0, the suit's at 1, by the sewn weight)
      const bLo = both('uBandLo', 0.64), bHi = both('uBandHi', 0.9), bSide = both('uBandSide', 0), rimI = both('uRimI', 1);
      let alb = r('uAlbedo', 'color', vec3(0.53)), sheen = both('uSheen', 0);
      const fabric = cast ? attribute('aCol', 'vec3') : null; if (fabric) { alb = alb.mul(fabric); sheen = sheen.add(attribute('aFinish', 'float')); }
      let albCol = alb; if (rootK !== null) { const root = smoothstep(0.78, 1, uv().y); albCol = mix(alb, r('uScalp', 'color', alb), root); sheen = sheen.add(root.mul(rootK)); }
      if (sheet) { const q = max(nv, 0).mul(max(nv, 0)); band = float(1).sub(smoothstep(0.75, 2, q.div(max(fwidth(q), 1e-5)))); } // (the sheet's narrow contour: about a pixel and a half wide at any distance)
      else { const lo = bLo.add(bSide.mul(float(1).sub(moon)).mul(0.45)); band = smoothstep(lo, lo.add(bHi.sub(bLo)), edge).mul(top); } // (bandSide: the suits' rim wide on the lit side, tapering to points on the far one)
      col = mix(base, albCol, f('uHint', 0).add(f('uKeep', 0))).mul(moon.mul(0.4).add(0.8)); // the dark, with a breath of the colour
      const l = dot(alb, vec3(0.3, 0.59, 0.11)), rimA = alb.mul(max(l, 0.25).div(max(l, 0.001))).mul(1.7).add(0.04), rimK = rimI.mul(f('uRimB', 1)).mul(band), tint = f('uTint', 1);
      if (sheet) col = col.add(mix(vec3(0.8, 0.84, 0.88), rim, tint.oneMinus()).mul(rimK).mul(moon.mul(0.35).add(0.65))).add(vec3(0.12).mul(band).mul(fire));
      else col = col.add(mix(rim, rimA, f('uRimMix', 0.65).mul(tint)).mul(rimK).mul(moon.mul(moon).add(0.3))).add(vec3(1, 0.36, 0.14).mul(band).mul(fire).mul(0.7));
      const h = normalize(moonDir.add(V)), nh = dot(n, h);
      if (U.uGloss) col = col.add(vec3(0.9, 0.92, 1).mul(f('uGloss', 0)).mul(smoothstep(0.93, 0.975, nh)).mul(0.6)); // patent leather: one tiny hard highlight
      col = col.add(vec3(0.82, 0.86, 1).mul(sheen).mul(pow(nh.clamp(0, 1), 14).add(edge.mul(edge).mul(moon).mul(0.15)))); // the heads' soft sheen that shows their planes
      col = col.mul(lit); // lights out takes them, as it takes the world
      if (this.kind === 'suit' && U.uL0) { const m = suitMarks(U, r, stars); col = col.add(r('uLineCol', 'color', vec3(1)).mul(m.lines).mul(f('uLineI', 0.6)).mul(lit).mul(stars ? 0.6 : 1)); if (m.stars) col = col.add(vec3(0.65, 0.72, 0.85).mul(m.stars).mul(lit)); }
      col = col.add(flashC.mul(flashI.div(fd.mul(fd).mul(0.6).add(1))).mul(alb.mul(f('uShow', 0.28)).mul(smoothstep(0.1, 0.32, fdot)).add(band.mul(1.4).add(0.04).mul(fdot.mul(0.8).add(0.2).clamp(0, 1))))); // a flash shows who they are, for a moment
    }
    if (U.uVein) { // the tier's veins: red threads crawling under the skin
      const vn = abs(sin(W.x.mul(7).add(sin(W.y.mul(11).add(f('uVeinT', 0).mul(1.5))).mul(1.6))).mul(sin(W.z.mul(9).add(W.y.mul(5)))));
      col = col.add(vec3(1, 0.16, 0.22).mul(f('uVein', 0)).mul(smoothstep(0, 0.06, vn).oneMinus()).mul(band.add(0.4)));
    }
    col = mix(col, vec3(1), hit.mul(band.mul(0.85).add(0.15))); // the hit's white, at the edge most
    if (!ink && ribbon) col = col.add(ribbonMarks(r, f, lit));
    if (cast) col = col.add(attribute('aCol', 'vec3').mul(attribute('aEm', 'float')).mul(2.4).mul(lit.mul(0.6).add(0.4))); // the cast's own small lights
    this.colorNode = col.mul(white);
    this.opacityNode = f('uAlpha', 1);
    // the impact frames: the figure as one flat colour, nothing else (render.js)
    if (U.uFlat) this.outputNode = select(f('uFlat', 0).greaterThan(0.5), vec4(r('uFlatColor', 'color', vec3(0)), 1), output);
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

// What the suits carry (js/dress.js SUIT_FS and the sheet's stars), from the same uniforms the game writes: the data lines, razor streaks
// round the limbs with a packet of light running along each; Clyde's traces, straight runs and sharp bends on his body seen flat, round
// pads at their ends; the sheet's sparse stars, about a pixel at any distance. Each in the old picture's units, before the light is cut.
function suitMarks(U, r, stars) {
  const PI = Math.PI, W = positionWorld, P = attribute('aPar', 'vec4'), Rs = attribute('aRest', 'vec4');
  const px = max(length(fwidth(W)).mul(0.8), 1e-5), pc = max(length(fwidth(Rs.xy)).mul(0.75), 1e-5);
  const L0 = uniformArray(U.uL0.value, 'vec4'), L1 = uniformArray(U.uL1.value, 'vec4'), Len = r('uLen', 'vec4', vec4(0.5)), T = r('uLineT', 'float', float(0)), TI = r('uTI', 'float', float(1));
  const part = P.x, sAlong = P.y, rad = max(length(P.zw), 0.01), th = atan(P.w, P.z);
  const lenOf = (pt) => select(pt.lessThan(0.5), Len.x, select(pt.lessThan(1.5), Len.w, select(pt.lessThan(3.5), Len.y, Len.z)));
  const lines = Fn(() => { const acc = float(0).toVar(); // (loops only run inside a function's own stack)
    Loop({ start: int(0), end: r('uLN', 'int', int(0)), type: 'int', condition: '<' }, ({ i }) => {
      const a = L0.element(i), b = L1.element(i), pt = floor(b.x.add(0.5)), on = step(abs(part.sub(pt)), 0.02), Ln = lenOf(pt);
      const d0 = mod(th.sub(a.y).add(PI), 2 * PI).sub(PI), p = vec2(sAlong.sub(a.x).mul(Ln), d0.mul(rad)), q = vec2(a.z.sub(a.x).mul(Ln), a.w.sub(a.y).mul(rad));
      const h = clamp(dot(p, q).div(max(dot(q, q), 1e-8)), 0, 1), d = length(p.sub(q.mul(h))), w = b.y.mul(0.5);
      const k = smoothstep(w, w.add(px), d).oneMinus().mul(min(1, b.y.div(px))), tip = smoothstep(0, 0.12, h).mul(smoothstep(0.88, 1, h).oneMinus());
      const dash = select(b.w.greaterThan(0.5), step(0.22, fract(h.mul(b.w).add(b.z))), float(1)), x = fract(h.sub(T).sub(b.z)).sub(0.5).mul(8);
      acc.assign(max(acc, k.mul(tip).mul(dash).mul(exp(x.mul(x).negate()).mul(1.6).add(1)).mul(on)));
    });
    const tr = float(0).toVar();
    if (U.uT0) {
      const T0 = uniformArray(U.uT0.value, 'vec4'), T1 = uniformArray(U.uT1.value, 'vec4'), TP = uniformArray(U.uTP.value, 'vec4'), TK = r('uTK', 'float', float(2.5)), pp = Rs.xy, sd = Rs.z;
      Loop({ start: int(0), end: r('uTN', 'int', int(0)), type: 'int', condition: '<' }, ({ i }) => {
        const a = T0.element(i), b = T1.element(i), side = step(1e-9, b.x.mul(sd)), q = a.zw.sub(a.xy), L = length(q);
        const h = clamp(dot(pp.sub(a.xy), q).div(max(L.mul(L), 1e-10)), 0, 1), d = length(pp.sub(a.xy).sub(q.mul(h))), w = b.y.mul(0.0005);
        const k = smoothstep(w, w.add(pc), d).oneMinus().mul(min(1, w.mul(2).div(pc))), x = fract(b.z.add(h.mul(L)).mul(TK).sub(T)).sub(0.5).mul(9);
        tr.assign(max(tr, k.mul(exp(x.mul(x).negate()).mul(1.8).add(1)).mul(b.w).mul(side)));
      });
      Loop({ start: int(0), end: r('uTPN', 'int', int(0)), type: 'int', condition: '<' }, ({ i }) => {
        const c = TP.element(i), side = step(1e-9, c.w.mul(sd)), rr = abs(c.z), d = length(pp.sub(c.xy)), w = 0.00055;
        const ring = smoothstep(w, pc.add(w), abs(d.sub(rr))).oneMinus().mul(min(1, float(2 * w).div(pc))), disc = smoothstep(rr, rr.add(pc), d).oneMinus();
        tr.assign(max(tr, select(c.z.greaterThan(0), ring, disc).mul(1.25).mul(side)));
      });
      tr.assign(tr.mul(TI).mul(step(0.5, Rs.w)).mul(select(r('uTN', 'int', int(0)).greaterThan(0), float(1), float(0))));
    }
    return max(select(r('uLN', 'int', int(0)).greaterThan(0), acc, float(0)), tr);
  })();
  let st = null;
  if (stars) { // the sheet's sparse stars
    const pt = floor(part.add(0.5)), Ln = lenOf(pt);
    const uvS = vec2(sAlong.mul(Ln), th.mul(rad)).mul(65), dx = dFdx(uvS), dy = dFdy(uvS), cell = floor(uvS), fr = fract(uvS);
    const h = fract(sin(dot(cell, vec2(127.1, 311.7)).add(pt.mul(71.7))).mul(43758.5453)), c = vec2(fract(h.mul(17.13)), fract(h.mul(47.37))).mul(0.6).add(0.2), d = fr.sub(c);
    const det = dx.x.mul(dy.y).sub(dx.y.mul(dy.x)), area = max(abs(det), 1e-6), rs = fract(h.mul(31.7)).mul(0.09).add(0.07);
    const scr = vec2(d.x.mul(dy.y).sub(d.y.mul(dy.x)), d.y.mul(dx.x).sub(d.x.mul(dx.y))).div(select(abs(det).greaterThan(1e-6), det, float(1e-6)));
    const radius = min(0.85, rs.div(area.sqrt())), dotL = smoothstep(max(0, radius.sub(0.5)), radius.add(0.5), length(scr)).oneMinus();
    st = step(0.958, h).mul(dotL).mul(min(1, rs.mul(rs).mul(PI).div(area))).mul(smoothstep(0.03, 0.12, abs(part.sub(pt))).oneMinus()).mul(TI);
  }
  return { lines, stars: st };
}

// the ribbon (dress.js ribbonPattern): a rose thread through a tiny star pattern, a wave running along it, a steady lit core
function ribbonMarks(r, f, lit) {
  const PI = Math.PI, ru = uv(), rp = vec2(ru.x.mul(4), ru.y.mul(92)), cell = floor(rp), h = fract(sin(dot(cell, vec2(127.1, 311.7))).mul(43758.5453)), rpx = max(length(fwidth(rp)), 0.001);
  const star = step(0.92, h).mul(smoothstep(0.1, rpx.add(0.1), length(fract(rp).sub(0.5))).oneMinus()).mul(min(1, float(0.2).div(rpx)));
  const re = abs(sin(ru.x.mul(2 * PI))), thread = smoothstep(0.035, max(fwidth(re), 0.001).add(0.035), re).oneMinus(), ring = f('uRibbonRing', 0);
  const along = mix(ru.y, ru.x, ring), wv = max(0, abs(fract(along.sub(f('uRibbonT', 0))).sub(0.5)).mul(2).oneMinus()).pow(10);
  const rose = mix(vec3(0.85, 0.035, 0.22), vec3(1, 0.86, 0.95), smoothstep(0.6, 1, wv)), across = mix(abs(cos(ru.x.mul(2 * PI))), abs(ru.y.mul(2).sub(1)), ring);
  return rose.mul(thread.mul(wv.mul(0.8).add(0.16)).add(star.mul(wv.mul(0.45).add(0.24)))).mul(f('uRibbonI', 1)).mul(lit)
    .add(vec3(2.4, 0.55, 1).mul(across.mul(across).oneMinus().mul(0.28).add(0.72)).mul(f('uRibbonGlow', 1)).mul(lit));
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
