// The figures on WebGPU (2026-11-21): the heroes' and the cast's look carried across from its WebGL shaders (js/render.js InkShader,
// js/dress.js ShadowShader and the suits' SUIT_FS) as one lit material. What the old look meant is kept: a dark body with a breath of its
// colour (the game's own numbers: uBase, uAlbedo, uHint, uKeep), a crisp rim at the outline (uBandLo/Hi, uRimI), a flash that shows who
// they are, the hit's white, the fade (uAlpha), the impact frames' flat colour (uFlat). What changes is where the light comes from: the
// old rim was lit by a fixed moon and fire; this one is the colour of the room behind the figure (the place's light probe), and the body
// takes the place's real lights like everything else. The game goes on writing the same uniforms: nothing in it changes.
// Not carried across yet (WGPU.missing): the suits' drawn lines, the veins, the heads' sheen, the patent-leather highlight.
import * as T from 'three/webgpu';
import { reference, normalWorld, positionWorld, cameraPosition, cubeTexture, output, select, smoothstep, dot, vec2, vec3, vec4, float, mix, uv, fwidth, sin, cos, max, abs, exp, step, length } from 'three/tsl';
import { Light } from './light.js';

const cloneUniforms = (src) => { const out = {}; for (const [k, u] of Object.entries(src || {})) { const v = u && u.value; out[k] = { value: v && v.isTexture ? v : v && typeof v.clone === 'function' ? v.clone() : Array.isArray(v) ? v.map((x) => (x && x.clone ? x.clone() : x)) : v }; } return out; };
const COPY = ['side', 'transparent', 'depthWrite', 'depthTest', 'blending', 'fog', 'alphaTest'];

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
  setup(builder) { if (!this.made) this.make(); return super.setup(builder); }
  make() {
    this.made = true;
    const U = this.uniforms, r = (name, type, fallback) => (U[name] ? reference('value', type, U[name]) : fallback);
    const base = r('uBase', 'color', vec3(0.004)), lit = r('uLit', 'float', float(1)), white = Light.whiteNode();
    this.colorNode = this.kind === 'ink' ? base : mix(base, r('uAlbedo', 'color', base), r('uHint', 'float', float(0)).add(r('uKeep', 'float', float(0))).min(1));
    // the rim: a crisp band at the outline, as bright as the room behind it and its colour (the probe, a little blurred, in the direction
    // the surface faces), tinted by the figure's own rim; a faint line in its own colour even against the dark, so a shape always closes
    const N = normalWorld, V = cameraPosition.sub(positionWorld).normalize(), edge = float(1).sub(dot(N, V).clamp(0, 1));
    const band = smoothstep(r('uBandLo', 'float', float(0.64)), r('uBandHi', 'float', float(0.9)), edge).mul(float(1).sub(smoothstep(0.55, 0.95, N.y).mul(0.6)));
    const rimC = r('uRim', 'color', vec3(1)), room = cubeTexture(Light.envTexture(), N, float(4)).rgb;
    let glow = band.mul(r('uRimI', 'float', float(1))).mul(room.mul(rimC).mul(1.8).add(rimC.mul(white).mul(0.06))).mul(lit);
    // a flash shows who they are, for a moment (render.js LightRig: where it is, its colour, how strong)
    const toF = r('uFlashPos', 'vec3', vec3(0, -100, 0)).sub(positionWorld), fd = toF.length();
    const flash = r('uFlashI', 'float', float(0)).div(fd.mul(fd).mul(0.6).add(1));
    glow = glow.add(r('uFlashColor', 'color', vec3(1)).mul(flash).mul(band.mul(1.4).add(0.04)).mul(dot(N, toF.div(fd)).mul(0.8).add(0.2).clamp(0, 1)).mul(white));
    // the hit: a white-hot rim that fades (enemies.js: a blow sets it full and it falls over a fifth of a second); and for the first of the
    // films' frames of a full blow the whole body flat white, below (2026-11-22, the new effects: the white held over the whole body for
    // that fifth of a second read as a figure lit from inside, where the films' white figure is a single frame)
    const hit = r('uHit', 'float', float(0));
    glow = glow.add(vec3(1).mul(hit).mul(band.mul(1.6).add(0.03)).mul(white));
    this.emissiveNode = glow;
    this.opacityNode = r('uAlpha', 'float', float(1));
    // the impact frames: the figure as one flat colour, nothing else (render.js)
    let out = output;
    if (U.uHit) out = select(hit.greaterThan(0.47), vec4(vec3(1.2).mul(white), 1), out); // (0.47: a full blow's flash, one film frame into its fall; the player's i-frame blink, 0.35, never)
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
  // (the game's shaders are constants of its own scripts, js/render.js and js/dress.js, loaded before any figure is made)
  const fs = p.fragmentShader, ink = typeof InkShader !== 'undefined' ? InkShader : null, shade = typeof ShadowShader !== 'undefined' ? ShadowShader : null, suit = typeof SUIT_FS !== 'undefined' ? SUIT_FS : null;
  if (ink && fs === ink.fragmentShader) return new FigureMaterial(p, 'ink');
  if (shade && fs === shade.fragmentShader) return new FigureMaterial(p, 'shade');
  if (suit && fs === suit) { window.WGPU && WGPU.miss('js/dress.js SUIT_FS', "the suits' drawn lines (the cloth is carried across)"); return new FigureMaterial(p, 'suit'); }
  return null;
}
