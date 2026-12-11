// The figures on WebGPU: the void look of js/dress.js's ShadowShader (the heroes and their clothes) and js/render.js's InkShader (the
// enemies), written as native node materials that do the same sums. The bodies are black voids that take no light. A crisp rim at the
// outline, lit from a fixed moon and the fires (LightRig), keeps a breath of the cloth's colour. The suits carry their drawn lines and the
// sheet's stars, and a flash shows who they are for a moment. Nothing here is lit by the place: the user (2026-11-25) wanted the WebGL look
// back exactly, "pure black void bodies, the crisp white rim at the outline, the suit lines and stars as they were". The 2026-11-21 port
// had turned the void into lit, glossy grey.
// The sums are in the old picture's units, where 1 is white on screen, and are scaled at the end by the camera's white
// (Light.whiteNode), as every unlit thing of the old game is (boot.js).
import * as T from 'three/webgpu';
import { Fn, If, texture, reference, uniform, normalWorldGeometry, faceDirection, positionWorld, cameraPosition, cameraProjectionMatrix, modelViewMatrix, output, select, smoothstep, dot, vec2, vec3, vec4, float, mix, uv, fwidth, sin, cos, max, abs, exp, step, length, attribute, uniformArray, Loop, atan, mod, fract, floor, clamp, min, dFdx, dFdy, int, pow, normalize, cross, positionGeometry, positionLocal, normalWorld, time } from 'three/tsl';
import { Light } from './light.js';

// the club slice's figure law (?slice=club, 2026-11-28; dev/targets/club_fight_close.jpg): every enemy a Taken shade, smooth slate-charcoal
// with a crisp white rim and the overload's electric blue crackling through it; the heroes' rim crisper and whiter
const SLICE = typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search);

const cloneUniforms = (src) => { const out = {}; for (const [k, u] of Object.entries(src || {})) { const v = u && u.value; out[k] = { value: v && v.isTexture ? v : v && typeof v.clone === 'function' ? v.clone() : Array.isArray(v) ? v.map((x) => (x && x.clone ? x.clone() : x)) : v }; } return out; };
const OWN_NODES = new Set(['colorNode', 'opacityNode', 'outputNode']); // (the nodes make() sets)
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
    if (SLICE && !this.uniforms.uTaken) this.uniforms.uTaken = { value: kind === 'ink' ? 1 : 0 }; // (the slice: 1 on a Taken body, js/webgpu/fx.js marks the enemies')
    for (const k of COPY) if (params[k] !== undefined) this[k] = params[k];
    // its look (js/dress.js sets these before the first draw): sheet, the narrow white contour; stars, the sheet's sparse stars on a suit;
    // rootK, the hair cap's roots fading to the scalp (uScalp) with that much more sheen. The ribbon and look B's sewn head are known by
    // their uniforms (uRibbonT; uBandLo2 and the rest)
    this.look = { ...(params.look || {}) };
  }
  copy(source) { super.copy(source); this.uniforms = cloneUniforms(source.uniforms); this.kind = source.kind; this.look = { ...source.look }; return this; }
  // the nodes are made at the first draw, from the uniforms as the game left them (Lit.shader and dress.js's SHADE replace some after
  // the material is made: a node made at once would read the old ones)
  setup(builder) { if (!this.made) this.make(builder.geometry); native(builder.geometry); return super.setup(builder); }
  // The program's key (2026-11-30). NodeMaterial keys a program by hashing its nodes, but ours are only made in setup(), after the render
  // object has taken its key: every FigureMaterial hashed the same empty graph, so all of them (whatever their kind, look or uniforms) got
  // the first one's built graph, its reference() nodes bound to the first material's uniform objects. The key is now the graph's shape
  // (what make() branches on), and the graph reads each value from the material being drawn (r below), so one program serves every
  // material of a shape with each one's own values. Nodes set from outside make() still key by their own identity, as NodeMaterial's do.
  customProgramCacheKey() {
    const U = this.uniforms || {}, look = this.look || {}, sig = [this.type, this.kind, this.userData.castBody ? 'cast' : '', SLICE ? 'slice' : '', look.sheet ? 'sheet' : '', look.stars ? 'stars' : '', look.rootK != null ? 'root' + look.rootK : '', look.cableEdge || '', look.print ? 'print' : ''];
    for (const k of Object.keys(U).sort()) { const v = U[k] && U[k].value; sig.push(Array.isArray(v) ? k + '[' + v.length + ']' : k); }
    for (const { property, childNode } of this._getNodeChildren()) if (!OWN_NODES.has(property) && !(U.uInkHull && property === 'positionNode')) sig.push(property + ':' + childNode.getCacheKey(true));
    return sig.join('|');
  }
  make(geo) {
    this.made = true;
    const U = this.uniforms, cast = this.userData.castBody, look = this.look, ink = this.kind === 'ink';
    // Every value comes from the material being drawn (the graph is shared by every FigureMaterial of its shape: customProgramCacheKey),
    // or, when that is a plain override material, from the body's own; this material's slot if neither has it
    const src = ({ object, material }, name) => (material && material.uniforms && material.uniforms[name]) || (object && object.material && object.material.uniforms && object.material.uniforms[name]);
    const r = (name, type, fallback) => {
      const slot = U[name]; if (!slot) return fallback;
      return uniform(slot.value, type).onObjectUpdate((frame) => (src(frame, name) || slot).value);
    };
    // the suits' line and trace tables, the same way (a table of the same length only: the program's arrays have this one's)
    const arr = (name, type) => { const slot = U[name], n = slot.value.length; return uniformArray(slot.value, type).onObjectUpdate(function (frame) { const s = src(frame, name); this.array = s && Array.isArray(s.value) && s.value.length === n ? s.value : slot.value; }); };
    const f = (name, v) => r(name, 'float', float(v));
    if (U.uInkHull) {
      this.positionNode = positionGeometry.add(attribute('normal', 'vec3').mul(f('uInkHull', 0)));
      this.colorNode = vec3(0.001, 0.001, 0.002).mul(Light.whiteNode());
      return;
    }
    const sheet = !!look.sheet, stars = !!look.stars, ribbon = !!U.uRibbonT, rootK = U.uScalp && look.rootK != null ? look.rootK : null, sewn = !!U.uBandLo2;
    const white = Light.whiteNode(), lit = f('uLit', 1), W = positionWorld;
    const n = ink ? normalWorldGeometry : normalWorldGeometry.mul(faceDirection); // (an open garment's inside is in its own shadow, not all edge)
    const V = cameraPosition.sub(W).normalize(), nv = dot(n, V), edge = float(1).sub(nv.clamp(0, 1));
    const moonDir = r('uMoonDir', 'vec3', vec3(-0.45, 0.75, -0.5).normalize()), fireDir = r('uFireDir', 'vec3', vec3(0.2, -0.6, 0.75).normalize());
    const moon = dot(n, moonDir).mul(0.75).add(0.35).clamp(0, 1), fire = dot(n, fireDir.negate()).mul(1.2).sub(0.1).clamp(0, 1);
    const toF = r('uFlashPos', 'vec3', vec3(0, -100, 0)).sub(W), fd = toF.length(), fdot = dot(n, toF.div(fd)), flashI = f('uFlashI', 0), flashC = r('uFlashColor', 'color', vec3(1));
    const base = r('uBase', 'color', vec3(0.004)), rim = r('uRim', 'color', vec3(1)), hit = f('uHit', 0);
    const top = float(1).sub(smoothstep(0.55, 0.95, n.y).mul(0.6));
    let col, band;
    if (SLICE && (ink || cast)) { // the slice's Taken (every enemy, and the cast's bodies: in the slice's fight they are the Taken), 2026-11-28 (the
      // second pass, after review against dev/targets/club_fight_close.jpg): solid and lit as volumes, the coat's slate over the dark-matte
      // suit and head (the cast's own colours, js/cast.js CAST.taken), a key from above, the bar's amber from the side and the floor's from
      // below; a crisp but soft white rim; the eyes and the implant blazing blue (aEm); the overload's veins branching across the dark parts
      const ns = n.normalize(), nvs = dot(ns, V), es = float(1).sub(nvs.clamp(0, 1)); // (the geometry's normal, as the rest of the figures take it: three's skinned normalWorld drew these bodies all edge)
      const aC = cast ? attribute('aCol', 'vec3') : vec3(0.14, 0.15, 0.16), alb = aC.mul(aC), em = cast ? attribute('aEm', 'float') : float(0); // (the cast's colours are the sheet's hex as written, sRGB: squared, near enough linear)
      const key = dot(ns, vec3(-0.25, 0.85, 0.45).normalize()).mul(0.5).add(0.5), amber = dot(ns, vec3(-0.85, 0.1, -0.5).normalize()).clamp(0, 1), under = ns.y.negate().clamp(0, 1);
      band = smoothstep(0.7, 0.96, es).mul(key.mul(0.6).add(0.4));
      col = alb.mul(key.mul(key).mul(2.8).add(0.32)).add(alb.mul(vec3(1, 0.55, 0.24)).mul(amber.mul(0.6).add(under.mul(0.25))));
      col = col.add(vec3(0.9, 0.94, 1).mul(band).mul(0.26)).add(vec3(1, 0.55, 0.2).mul(smoothstep(0.7, 0.95, es)).mul(amber).mul(0.12)).mul(lit);
      col = col.add(flashC.mul(flashI.mul(dot(ns, toF.div(fd)).mul(0.8).add(0.2).clamp(0, 1)).div(fd.mul(fd).mul(0.6).add(1)).min(1.5)).mul(band.mul(1.2))); // (a clash's flash on the rim only: the body stays a shade, as the target's clashing Taken)
      // the overload (a Taken body only), on the suit and the head, not the coat: jagged veins in the body's own frame (they ride the limb),
      // a trunk and its finer branches, in patches, crackling (a vein's light runs and drops out). Jagged: the line's phase jumps from one
      // small cell to the next, as lightning's path does
      const dark = float(1).sub(smoothstep(0.016, 0.03, dot(alb, vec3(0.3, 0.59, 0.11)))), tk = f('uTaken', 0);
      const h3 = (c) => fract(sin(dot(c, vec3(127.1, 311.7, 74.7))).mul(43758.5453));
      const q = positionGeometry.mul(7), jag = h3(floor(q.mul(2.6))).mul(0.9), q2 = positionGeometry.mul(15), jag2 = h3(floor(q2.mul(2.2)).add(5.3)).mul(1.1);
      const trunk = smoothstep(0.075, 0.0, abs(sin(q.x.mul(1.3).add(q.y.mul(2.3)).add(q.z.mul(0.8)).add(jag))));
      const twig = smoothstep(0.06, 0.0, abs(sin(q2.x.mul(-1.7).add(q2.y.mul(1.1)).add(q2.z.mul(1.9)).add(jag2)))).mul(step(0.45, h3(floor(q2.mul(0.7)).add(1.7))));
      const patch = smoothstep(0.35, 0.6, h3(floor(q.mul(0.5)).add(3.1)));
      const vein = max(trunk, twig.mul(0.7)).mul(patch).mul(dark).mul(tk);
      const crack = step(0.4, sin(time.mul(13).add(q.y.mul(2.1)).add(q.x)).mul(0.5).add(0.5).mul(sin(time.mul(4.1).add(q.z.mul(2.7))).mul(0.5).add(0.5)).add(0.28));
      col = col.add(vec3(0.3, 0.62, 1).mul(vein).mul(crack.mul(0.75).add(0.25)).mul(2.6).mul(lit.mul(0.7).add(0.3)));
      // the eyes and the implant: the overload's blue, blazing, a flicker in it
      col = col.add(aC.mul(em).mul(sin(time.mul(23).add(positionGeometry.y.mul(40))).mul(0.12).add(1)).mul(5).mul(lit.mul(0.5).add(0.5)));
    } else if (ink) { // js/render.js InkShader: the enemies
      band = smoothstep(0.64, 0.9, edge).mul(top);
      col = base.mul(moon.mul(0.4).add(0.8)).add(rim.mul(f('uRimI', 1)).mul(band).mul(moon.mul(moon).add(0.1))).add(vec3(1, 0.36, 0.14).mul(band).mul(fire).mul(0.7)).mul(lit);
      col = col.add(flashC.mul(flashI.mul(fdot.mul(0.8).add(0.2).clamp(0, 1)).div(fd.mul(fd).mul(0.6).add(1))).mul(band.mul(1.4).add(0.04)));
    } else { // js/dress.js ShadowShader: the heroes, their clothes, the cast
      const st = sewn ? smoothstep(0.45, 1, attribute('aW', 'vec3').z) : null, both = (k, v) => (sewn ? mix(f(k, v), f(k + '2', v), st) : f(k, v)); // (look B's head: its own look at 0, the suit's at 1, by the sewn weight)
      const bLo = both('uBandLo', 0.64), bHi = both('uBandHi', 0.9), bSide = both('uBandSide', 0), rimI = both('uRimI', 1);
      let alb = r('uAlbedo', 'color', vec3(0.53)), sheen = both('uSheen', 0);
      const fabric = cast ? attribute('aCol', 'vec3') : null; if (fabric) { alb = alb.mul(fabric); if (geo && geo.getAttribute('aFinish')) sheen = sheen.add(attribute('aFinish', 'float')); } // (a finish only where the cast's geometry carries one)
      let albCol = alb; if (rootK !== null) { const root = smoothstep(0.78, 1, uv().y); albCol = mix(alb, r('uScalp', 'color', alb), root); sheen = sheen.add(root.mul(rootK)); }
      if (sheet) {
        const q = max(nv, 0).mul(max(nv, 0));
        band = float(1).sub(smoothstep(0.75, 2, q.div(max(fwidth(q), 1e-5))));
        if (U.uFootBand) {
          const cut = f('uFootBand', 0.29);
          const footEdge = smoothstep(cut, cut.add(0.055), abs(nv)).oneMinus();
          band = max(band, footEdge.mul(smoothstep(0.006, 0.035, positionGeometry.y)));
        }
        if (U.uSheetW) {
          // A broader silver edge on the limbs, with a much narrower band on the face and trunk.
          const width = f('uSheetW', 0);
          const chart = U.uMaskScale ? null : attribute('aRest', 'vec4');
          const trunk = chart ? smoothstep(0.20, 0.29, abs(chart.x)).oneMinus().mul(smoothstep(1.02, 1.18, chart.y)) : null;
          const cut = chart ? width.mul(mix(0.97, 0.46, trunk)) : width;
          const facing = abs(dot(normalize(n), V));
          const grazing = smoothstep(cut, cut.add(0.045), facing).oneMinus();
          const shoulder = chart ? smoothstep(1.53, 1.69, chart.y).mul(smoothstep(0.34, 0.41, abs(chart.x)).oneMinus()) : float(0);
          band = max(band, grazing.mul(shoulder.mul(0.995).oneMinus()));
        }
      }
      else { const lo = bLo.add(bSide.mul(float(1).sub(moon)).mul(0.45)); band = smoothstep(lo, lo.add(bHi.sub(bLo)), edge).mul(top); } // (bandSide: the suits' rim wide on the lit side, tapering to points on the far one)
      col = mix(base, albCol, f('uHint', 0).add(f('uKeep', 0))).mul(moon.mul(0.4).add(0.8)); // the dark, with a breath of the colour
      const l = dot(alb, vec3(0.3, 0.59, 0.11)), rimA = alb.mul(max(l, 0.25).div(max(l, 0.001))).mul(1.7).add(0.04), rimK = rimI.mul(f('uRimB', 1)).mul(band), tint = f('uTint', 1);
      if (SLICE) col = col.add(vec3(0.94, 0.96, 1).mul(rimK).mul(1.35).mul(moon.mul(0.3).add(0.75))).add(vec3(1, 0.5, 0.18).mul(band).mul(fire).mul(0.3)); // (the slice: a crisp white Fresnel rim, every hero)
      else if (sheet) col = col.add(mix(vec3(0.8, 0.84, 0.88), rim, tint.oneMinus()).mul(rimK).mul(moon.mul(0.35).add(0.65))).add(vec3(0.12).mul(band).mul(fire));
      else col = col.add(mix(rim, rimA, f('uRimMix', 0.65).mul(tint)).mul(rimK).mul(moon.mul(moon).add(0.3))).add(vec3(1, 0.36, 0.14).mul(band).mul(fire).mul(0.7));
      const h = normalize(moonDir.add(V)), nh = dot(n, h);
      if (U.uGloss) col = col.add(vec3(0.9, 0.92, 1).mul(f('uGloss', 0)).mul(smoothstep(0.93, 0.975, nh)).mul(0.6)); // patent leather: one tiny hard highlight
      col = col.add(vec3(0.82, 0.86, 1).mul(sheen).mul(pow(nh.clamp(0, 1), 14).add(edge.mul(edge).mul(moon).mul(0.15)))); // the heads' soft sheen that shows their planes
      col = col.mul(lit); // lights out takes them, as it takes the world
      if (look.cableEdge) {
        // Subtle screen-antialiased edge outline on each flat Shion hair cable (and cut shell hems / crown panel seams) so dark
        // overlapping layers separate cleanly from every angle, including straight behind where Fresnel is near zero.
        const cUv = uv(), edgeCol = r('uCableEdgeCol', 'color', vec3(0.80, 0.83, 0.96)), edgeK = f('uCableEdge', 0.42);
        const shadeK = moon.mul(0.32).add(0.68).mul(lit);
        // (v8: black hair's own gloss, as anime draws it: a soft sheet of light where the surface tilts up toward the eye, sharpening into a
        // band (the 'angel ring'), so the plates' camber, the arch's rims and the bangs' faces show their shape in the dark; the sculpted
        // shell's and plates' only, uGlossK its strength)
        if (look.cableEdge === 'panel') { const hk = dot(n, normalize(V.add(vec3(0, 0.9, 0))));
          col = col.add(vec3(0.78, 0.82, 0.9).mul(f('uGlossK', 0.0)).mul(smoothstep(0.6, 0.93, hk).mul(0.05).add(smoothstep(0.9, 0.978, hk).mul(0.95))).mul(shadeK)); }
        else if (look.cableEdge === 'shell') {
          // (v8.1, the crown: that gloss on the round dome was one round wet-latex spot. Now anime's hair band: lit where the surface tilts up
          // a set amount toward the eye's own up (nu, against up as the view sees it), so on the crown a narrow level arc across the head,
          // fading out as the surface turns away (nv); a breath of the soft sheet under it)
          const vUp = normalize(vec3(0, 1, 0).sub(V.mul(V.y)).add(vec3(0, 1e-4, 0))), nu = dot(n, vUp), nv = dot(n, V);
          const ring = smoothstep(0.4, 0.45, nu).mul(float(1).sub(smoothstep(0.5, 0.555, nu))).mul(smoothstep(0.25, 0.6, nv));
          col = col.add(vec3(0.78, 0.82, 0.9).mul(f('uGlossK', 0.0)).mul(ring.mul(0.7).add(smoothstep(0.15, 0.6, nu).mul(smoothstep(0.3, 0.8, nv)).mul(0.03))).mul(shadeK));
        }
        if (look.cableEdge === 'cable') {
          // (a cable, dress.js CABLE_RING: uv.x 0 / 0.5 / 1 its two side walls, its bevels to 0.125 off them; uv.y 0..0.86 down it, its cut
          // end's bevel and cap above 0.86.) A hairline just past the bevel, about a pixel at any distance (fwidth), a narrow dark crease inside
          // it so the cable on top lifts off the one under it, and the same hairline round the cut end
          // (2026-12-01: only that hairline where the bevel meets the face, not the whole side wall and bevel: from the side the 6 mm walls lit
          // up as broad grey bands, slats; the wall itself stays the cable's black, lit only by the rim)
          const dSide = min(abs(cUv.x.sub(0.5)), min(cUv.x, float(1).sub(cUv.x)));
          const aw = max(fwidth(dSide), float(0.0008)), lineEnd = float(0.1265);
          const sideLine = float(1).sub(smoothstep(aw.mul(0.55), aw.mul(1.35), abs(dSide.sub(lineEnd.sub(aw.mul(0.6))))));
          const crease = smoothstep(lineEnd, lineEnd.add(aw.mul(0.8)), dSide).mul(float(1).sub(smoothstep(lineEnd.add(aw.mul(1.2)), lineEnd.add(max(aw.mul(3.2), float(0.006))), dSide)));
          const hW = max(fwidth(cUv.y).mul(1.2), float(0.0015));
          const hemLine = smoothstep(float(0.858).sub(hW), float(0.858), cUv.y);
          // (the back cables root at the crown's apex (2026-12-01, single-mass pass): their hairlines softer over the top of the head, where
          // seven converge, so the crown reads as one hood and not a scribble, full strength by the back of the skull)
          const rootFade = smoothstep(float(0.004), float(0.03), cUv.y).mul(smoothstep(float(0.02), float(0.13), cUv.y).mul(0.55).add(0.45));
          const mask = max(sideLine.mul(rootFade), hemLine);
          col = col.mul(float(1).sub(crease.mul(0.42).mul(rootFade))).add(edgeCol.mul(edgeK).mul(mask).mul(shadeK));
        } else if (look.cableEdge === 'panel') {
          // (v8, a sculpted plate, dress.js PANEL_RING: uv.x 0..1 across each face, its bevels and walls just outside; uv.y down it, its line
          // over the head to 0.1, its fall to 0.85, its cut's rings from 0.9.) A restrained bevel catch, about a pixel, only where the bevel
          // meets the face, a soft dark crease just inside it so a plate lifts off the one under it; both faint over the crown (18%, full by
          // just under the nape) so the crown reads as one head of hair; the cut's face full
          const dE = min(cUv.x, float(1).sub(cUv.x)), aw = max(fwidth(dE), float(0.0005));
          const lip = smoothstep(aw.mul(-0.45), float(0), dE).mul(float(1).sub(smoothstep(aw.mul(0.7), aw.mul(1.7), dE)));
          const crease = smoothstep(aw.mul(1.4), aw.mul(2.4), dE).mul(float(1).sub(smoothstep(aw.mul(2.8), max(aw.mul(6), float(0.035)), dE)));
          const crown = smoothstep(float(0.055), float(0.13), cUv.y).mul(0.82).add(0.18);
          const hW = max(fwidth(cUv.y).mul(1.2), float(0.002)), hem = smoothstep(float(0.9).sub(hW), float(0.9), cUv.y);
          col = col.mul(float(1).sub(crease.mul(0.38).mul(crown))).add(edgeCol.mul(edgeK).mul(max(lip.mul(crown).mul(0.62), hem)).mul(shadeK));
        } else {
          const eW = max(fwidth(cUv.x).mul(1.4), float(0.032));
          const hemLine = float(1).sub(smoothstep(float(0.0), eW, cUv.x));
          // (v8.1: uv.y under 1 marks a fine warm-white accent, 1 - uv.y its strength (dress.js shionHairShell: the bangs' lips along their
          // V-partings, the curtains' front edges, the temple lock's top lip): a line about a pixel wide just inside the cut edge's outline)
          const sel = float(1).sub(cUv.y).clamp(0, 1), lw = max(fwidth(cUv.x).mul(0.9), float(0.018));
          const lip = float(1).sub(smoothstep(lw.mul(0.45), lw.mul(1.35), abs(cUv.x.sub(0.2))));
          col = col.add(edgeCol.mul(edgeK).mul(hemLine).mul(shadeK)).add(vec3(1.0, 0.95, 0.9).mul(f('uAccentK', 0.0)).mul(lip).mul(sel).mul(shadeK));
        }
      }
      if (U.uComb) {
        const lock = abs(fract(uv().x.mul(f('uComb', 12))).sub(0.5));
        const thread = smoothstep(0.477, 0.497, lock).mul(smoothstep(0.16, 0.6, uv().y));
        const sweep = uv().y.add(lock.mul(0.052));
        const shine = smoothstep(0.58, 0.61, sweep).mul(smoothstep(0.69, 0.74, sweep).oneMinus());
        col = col.add(vec3(0.035, 0.04, 0.052).mul(shine).mul(lit));
        col = col.add(vec3(0.17, 0.19, 0.22).mul(thread).mul(lit));
      }
      if (U.uGloveEdge) {
        const finger = step(f('uGloveEdge', 0.087), positionGeometry.y.add(positionGeometry.x.mul(0.42)));
        col = mix(col, vec3(0.43, 0.49, 0.55).mul(smoothstep(0.18, 0.73, nv).mul(mix(0.38, 1, smoothstep(-0.015, 0.003, positionGeometry.z.negate())))).mul(lit), finger);
      }
      if (U.uClydeInk) {
        const face = !!U.uMaskScale, rest = face ? positionGeometry.mul(r('uMaskScale', 'vec3', vec3(1))) : attribute('aRest', 'vec4');
        const x = face ? atan(abs(rest.x), max(rest.z, 0.001)).mul(41) : abs(rest.x).mul(418);
        const y = float(face ? 151 : 1028).sub(rest.y.mul(418));
        const back = face ? float(0) : step(0, rest.z.negate()).mul(256);
        const st = vec2(x.min(243).add(back), y.clamp(0, 1023)).div(vec2(512, 1024));
        const inkValue = texture(U.uClydeInk.value, st).r;
        const mask = face ? smoothstep(0, 0.037, rest.z).mul(step(y, 211))
          : smoothstep(0.14, 0.33, abs(rest.z)).mul(step(191, y));
        let paint = inkValue.mul(inkValue).mul(1.15).mul(mask);
        if (!face) {
          // Taper the wrap at the biceps and traps where the planar marks would stretch around the side.
          const arm = smoothstep(150, 164, x).mul(smoothstep(435, 458, y).oneMinus());
          const neck = smoothstep(28, 39, x).mul(smoothstep(56, 71, x).oneMinus()).mul(smoothstep(232, 247, y).oneMinus());
          paint = paint.mul(mix(1, smoothstep(0.47, 0.68, abs(rest.z)), max(arm, neck)));
          const pit = smoothstep(86, 102, x).mul(smoothstep(116, 135, x).oneMinus())
            .mul(smoothstep(277, 300, y)).mul(smoothstep(350, 388, y).oneMinus());
          col = col.mul(pit.mul(0.99).oneMinus());
        }
        col = max(col, vec3(0.84, 0.92, 1).mul(paint).mul(lit));
        // A fine ink contour keeps adjacent white planes separate at the elbow and jaw.
        col = col.mul(smoothstep(0.04, 0.24, abs(dot(normalize(n), V))).mul(0.9).add(0.1));
      }
      if (look.print && geo && geo.getAttribute('aPrint')) col = col.add(hairPrint(r('uPrintCol', 'color', vec3(1, 0.953, 0.906)), lit));
      if (this.kind === 'suit' && U.uL0) { const m = suitMarks(U, r, stars, arr); col = col.add(r('uLineCol', 'color', vec3(1)).mul(m.lines).mul(f('uLineI', 0.6)).mul(lit).mul(stars ? 0.6 : 1)); if (m.stars) col = col.add(vec3(0.65, 0.72, 0.85).mul(m.stars).mul(lit)); }
      col = col.add(flashC.mul(flashI.div(fd.mul(fd).mul(0.6).add(1))).mul(alb.mul(f('uShow', 0.28)).mul(smoothstep(0.1, 0.32, fdot)).add(band.mul(1.4).add(0.04).mul(fdot.mul(0.8).add(0.2).clamp(0, 1))))); // a flash shows who they are, for a moment
    }
    if (U.uVein) { // the tier's veins: red threads crawling under the skin
      const vn = abs(sin(W.x.mul(7).add(sin(W.y.mul(11).add(f('uVeinT', 0).mul(1.5))).mul(1.6))).mul(sin(W.z.mul(9).add(W.y.mul(5)))));
      col = col.add(vec3(1, 0.16, 0.22).mul(f('uVein', 0)).mul(smoothstep(0, 0.06, vn).oneMinus()).mul(band.add(0.4)));
    }
    col = mix(col, vec3(1), hit.mul(band.mul(0.85).add(SLICE ? 0.03 : 0.15))); // the hit's white, at the edge most (the slice: at the edge only, the body stays a shade)
    if (!ink && ribbon) col = col.add(ribbonMarks(r, f, lit));
    if (cast && !SLICE) col = col.add(attribute('aCol', 'vec3').mul(attribute('aEm', 'float')).mul(2.4).mul(lit.mul(0.6).add(0.4))); // the cast's own small lights
    this.colorNode = col.mul(white);
    this.opacityNode = f('uAlpha', 1);
    // the impact frames: the figure as one flat colour, nothing else (render.js)
    if (U.uFlat) this.outputNode = select(f('uFlat', 0).greaterThan(0.5), vec4(r('uFlatColor', 'color', vec3(0)), 1), output);
  }
}

// Vee's hair prints (v8.3, 2026-12-02; the user's circuit-hair reference): fine circuit-board traces, straight runs with 45 deg kinks, each
// end a small hollow round pad, glowing in her body prints' warm-white. Drawn from js/dress.js's aPrint (x across the plate from its
// middle, + toward the face on a curtain; y along it; both metres; z which print; w how strong) as a signed distance, antialiased by its
// own screen rate (fwidth) so the lines and rings stay a crisp pixel or so wide close up and fade to a faint thread far off, never
// shimmering. Each print: [line half width, pad radius, pad ring half width, polylines, pads] (metres)
const PRINTS = {
  // 1: her right front blade, up from its cut: a long trace from a pad high on the blade's back half, down, a 45 deg kink toward her face,
  // on down to a pad just over the cut; a short branch on the back half lower down, pad to pad (the reference's two traces)
  1: [0.00028, 0.00115, 0.00026, [[[-0.0034, 0.086], [-0.0034, 0.058], [0.0012, 0.0534], [0.0012, 0.012]], [[-0.0040, 0.040], [-0.0040, 0.026], [-0.0022, 0.0242], [-0.0022, 0.012]]],
    [[-0.0034, 0.086], [0.0012, 0.012], [-0.0040, 0.040], [-0.0022, 0.012]]],
  // 2: her left front blade, the echo: one shorter trace, kinking the other way
  2: [0.00026, 0.00105, 0.00024, [[[0.0010, 0.052], [0.0010, 0.036], [-0.0026, 0.0324], [-0.0026, 0.014]]], [[0.0010, 0.052], [-0.0026, 0.014]]],
  // 3: a chest ribbon, down from its root: a micro-trace from a pad under the curtain's cut, a jog, then straight on into its clamp
  3: [0.00055, 0.0019, 0.00048, [[[0.0045, 0.06], [0.0045, 0.15], [0, 0.1545], [0, 0.40]]], [[0.0045, 0.06]]],
  // 4: the centre back plate, down from the nape: a spine down its middle from a pad at the shoulder blades, two branches stepping out
  // at 45 deg and on down either side to their pads, a hollow node on the spine between them, its foot a pad over the cut
  4: [0.0006, 0.0030, 0.00055, [[[0, 0.105], [0, 0.315]], [[0, 0.165], [0.016, 0.181], [0.016, 0.255]], [[0, 0.165], [-0.016, 0.181], [-0.016, 0.255]]],
    [[0, 0.105], [0, 0.315], [0.016, 0.255], [-0.016, 0.255], [0, 0.225]]],
  // 5: the pair beside it: a short line pad to pad, low on each
  5: [0.0005, 0.0026, 0.0005, [[[0, 0.19], [0, 0.255]]], [[0, 0.19], [0, 0.255]]],
};
function printDist(p, [lw, pr, pw, lines, pads]) {
  let dl = float(1);
  for (const L of lines) for (let i = 0; i < L.length - 1; i++) {
    const [ax, ay] = L[i], [bx, by] = L[i + 1], dx = bx - ax, dy = by - ay, pa = p.sub(vec2(ax, ay)), h = clamp(dot(pa, vec2(dx, dy)).div(dx * dx + dy * dy), 0, 1);
    dl = min(dl, length(pa.sub(vec2(dx, dy).mul(h))));
  }
  let ring = float(1);
  for (const [cx, cy] of pads) { const dc = length(p.sub(vec2(cx, cy))); dl = max(dl, float(pr).sub(dc)); ring = min(ring, abs(dc.sub(pr)).sub(pw)); } // (a line stops at its pad's ring: the pad stays hollow)
  return { d: min(dl.sub(lw), ring), lw };
}
function hairPrint(printCol, lit) {
  const a = attribute('aPrint', 'vec4'), p = a.xy, kind = a.z;
  let d = float(1), lw = float(0.0003);
  for (const k of Object.keys(PRINTS).reverse()) { const P = printDist(p, PRINTS[k]), on = abs(kind.sub(Number(k))).lessThan(0.5); d = select(on, P.d, d); lw = select(on, float(P.lw), lw); }
  const aa = max(fwidth(d), float(1e-6)).mul(0.75), px = max(fwidth(p.x), fwidth(p.y));
  // (the coverage, then thinned as a line falls under a pixel, never all the way out: a faint thread at play distance)
  const cov = float(1).sub(smoothstep(aa.negate(), aa, d)).mul(clamp(lw.mul(3).div(max(px, 1e-6)), 0.3, 1));
  return printCol.mul(cov).mul(a.w).mul(lit.mul(0.7).add(0.3)).mul(1.45);
}

// The heroes' eyes (js/dress.js HeroFigure, the face's eye patches): an almond between two lids (open, tilt, the lower lid's lift, how
// wide), a bright core, a hot middle, a faint glow round it; the same shapes from the same uniforms (HeroFigure.EYES' expressions write
// them), lit as the camera sees a glowing thing. The patch outside the almond is the head's dark.
// M: the patch's half-size, in the almond's units
function eyeMaterial(U, M = 1, params = {}) {
  const r = (n, t, f) => (U[n] ? reference('value', t, U[n]) : f);
  const m = new T.MeshBasicNodeMaterial(params); m.uniforms = U; m.isFigure = true;
  const vP = uv().mul(2).sub(1).mul(M).div(r('uSize', 'float', float(1))), side = r('uSide', 'float', float(1));
  const color = r('uCol', 'color', vec3(1));
  if (U.uAccent) {
    // The head-local plane lets these detached marks carry past the temple.
    // The eye itself stays on the skin and is still occluded by the head and fringe.
    const accent = Fn(() => {
      const x = vP.x.mul(side).toVar(), y = vP.y.toVar();
      const slash = r('uSlash', 'float', float(0)), twinkle = r('uTwinkle', 'float', float(0));
      const start = float(1.38), end = float(3.76);
      const run = clamp(x.sub(start).div(end.sub(start)), 0, 1).toVar();
      const halfHeight = max(0, sin(run.sqrt().mul(Math.PI))).pow(0.84).mul(float(0.035).add(slash.mul(0.026)));
      const beam = max(abs(y.sub(0.075)).sub(halfHeight), max(start.sub(x), x.sub(end))).toVar();
      const beamAA = clamp(fwidth(beam).mul(0.55), 0.003, 0.085).toVar();
      const beamMask = float(1).sub(smoothstep(beamAA.negate(), beamAA, beam));

      const scale = float(0.60).add(twinkle.mul(0.40));
      const star = vec2(x.sub(1.34), y.sub(0.67)).div(scale).toVar();
      const angle = float(0.32).sub(twinkle.mul(0.24));
      const px = abs(star.x.mul(cos(angle)).add(star.y.mul(sin(angle)))).toVar();
      const py = abs(star.y.mul(cos(angle)).sub(star.x.mul(sin(angle)))).toVar();
      const cross = min(px.mul(4.5).add(py.mul(13)), px.mul(15).add(py.mul(3.2))).sub(1).toVar();
      const starAA = clamp(fwidth(cross).mul(0.55), 0.014, 0.30).toVar();
      const starMask = float(1).sub(smoothstep(starAA.negate(), starAA, cross));
      return color.mul(beamMask.mul(slash).mul(1.55).add(starMask.mul(twinkle).mul(1.45)));
    })();
    m.colorNode = accent.mul(Light.whiteNode());
    return m;
  }
  const shift = r('uShift', 'vec2', vec2(0)), W = r('uW', 'float', float(1));
  const open = r('uOpen', 'float', float(0.42)), tilt = r('uTilt', 'float', float(0)), low = r('uLow', 'float', float(0)), sheet = r('uSheet', 'float', float(0));
  const x0 = vP.x.sub(shift.x).mul(side).div(W), y0 = vP.y.sub(shift.y), a = tilt.mul(0.28), turn = sheet.greaterThan(0.5);
  const x = select(turn, x0.mul(cos(a)).add(y0.mul(sin(a))), x0), y = select(turn, x0.negate().mul(sin(a)).add(y0.mul(cos(a))), y0);
  const w = max(0, float(1).sub(x.mul(x))), sw = w.sqrt(), flat = float(1).sub(sheet);
  const top = open.mul(w).add(tilt.mul(flat).mul(0.3).mul(x).mul(sw)), bot = open.mul(-0.78).mul(w).add(low.mul(open).mul(1.4).mul(w)).add(tilt.mul(flat).mul(0.08).mul(x).mul(w));
  const d = max(max(y.sub(top), bot.sub(y)), abs(x).sub(1)), aa = fwidth(d).mul(1.2).add(0.004), lids = step(0.004, top.sub(bot));
  const core = float(1).sub(smoothstep(aa.negate(), aa, d)).mul(lids);
  const glow = exp(max(d, 0).mul(-70)).mul(0.04).mul(lids).mul(float(1).sub(smoothstep(0.6, 1, max(abs(vP.x), abs(vP.y)).div(M))));
  const hx = x.sub(shift.x.mul(side).mul(2.2).div(W)), hot = core.mul(float(1).sub(smoothstep(0, 0.5, length(vec2(hx.mul(0.8), y.sub(top.add(bot).mul(0.5)).div(max(0.05, top.sub(bot))).mul(2))))));
  const almond = color.mul(core.mul(0.84).add(glow.mul(core)).add(hot.mul(0.35)));
  m.colorNode = almond.mul(Light.whiteNode()).mul(1.4);
  if (U.uStyle) {
    const blink = r('uBlink', 'float', float(0)), smile = r('uSmile', 'float', float(0));
    const brow = r('uBrow', 'float', float(0)), hurt = r('uHurt', 'float', float(0)), shock = r('uShock', 'float', float(0));
    const comedic = r('uComedic', 'float', float(0)), clench = r('uClench', 'float', float(0)), sweat = r('uSweat', 'float', float(0));
    const asym = r('uAsym', 'float', float(0));
    const brilliance = r('uBrilliance', 'float', float(1)), flare = r('uFlare', 'float', float(0));
    const scale = r('uScale', 'vec2', vec2(1)), offset = r('uOffset', 'vec2', vec2(0)), jitter = r('uJitter', 'vec2', vec2(0));
    const alert = r('uAlert', 'float', float(0)), strain = r('uStrain', 'float', float(0));
    const blade = Fn(() => {
      // These coordinates run from the tear duct to the temple on both eyes.
      const gaze = shift.x.mul(side).div(W).toVar();
      const gazeFollow = float(1).sub(max(comedic, max(hurt, shock)).mul(0.86));
      const sx = vP.x.sub(offset.x).mul(side).sub(shift.x.mul(side).mul(0.32).mul(gazeFollow)).div(scale.x).toVar();
      const sy = vP.y.sub(offset.y).sub(shift.y.mul(0.34).mul(gazeFollow)).div(scale.y).toVar();
      const xx = sx.mul(cos(a)).add(sy.mul(sin(a))).div(W).toVar();
      const yy = sy.mul(cos(a)).sub(sx.mul(sin(a))).toVar();
      const x = clamp(xx, -1, 1).toVar();
      const span = max(0, float(1).sub(x.mul(x))).toVar();
      // Both arcs land on the same chord and carry more fullness toward the temple.
      const chord = x.mul(W).mul(float(0.03).add(brow.mul(0.15)));
      const aperture = max(0, open.sub(asym.mul(0.085))).toVar();
      const upperHeight = aperture.mul(float(0.76).sub(brow.mul(0.52)).add(smile.mul(0.54))).toVar();
      const lowerHeight = mix(aperture.mul(low.mul(0.42).sub(0.64)), upperHeight.mul(0.55), smile);
      // (v8.3, 2026-12-02, the user: "a little too vertically narrow? Look at the Alien X reference images, or one of the older Vee designs":
      // the Alien-X almond, (1 - x)^a (1 + x)^b, a crisp narrow inner corner, both lids fullest toward the outer third, the upper arched
      // more than the lower, tapering to a sharp point at the temple; each peak 1, so HEAD_SHEET's opening sets the height)
      const alien = (a, b) => { const xs = (b - a) / (a + b), peak = Math.pow(1 - xs, a) * Math.pow(1 + xs, b); return pow(max(float(1).sub(x), 0), a).mul(pow(max(x.add(1), 0), b)).div(peak); };
      // (2026-12-06, the face pick: at rest a fuller upper lid over a shallow lower one (upper 1.14 times the lower, was 0.65), corners
      // eased; the exponents blend back to the v8.3 Alien-X blade by the brow, so focus, strain and rage keep the needle corners)
      const bK = clamp(brow, 0, 1);
      const alienN = (a, b) => { const xs = b.sub(a).div(a.add(b)), peak = pow(float(1).sub(xs), a).mul(pow(xs.add(1), b)); return pow(max(float(1).sub(x), 0), a).mul(pow(max(x.add(1), 0), b)).div(peak); };
      const upper = chord.add(mix(alienN(mix(float(0.78), float(1.0), bK), mix(float(1.02), float(1.45), bK)).mul(upperHeight), min(span.mul(0.36), 0.077), sweat)).toVar();
      const lower = chord.add(alienN(mix(float(0.92), float(1.1), bK), mix(float(1), float(1.25), bK)).mul(lowerHeight)).toVar();

      // Keep the corners pinned while the upper lid sweeps down and the lower lid rises slightly.
      const gap = upper.sub(lower).toVar();
      const seam = lower.add(gap.mul(0.06)).toVar();
      const topLid = mix(upper, seam, blink).toVar(), bottomLid = mix(lower, seam, blink).toVar();
      const opening = topLid.sub(bottomLid).toVar();
      const edge = max(max(yy.sub(topLid), bottomLid.sub(yy)), abs(xx).sub(1)).toVar();
      // The arms meet at the inner corner and taper to points at the temple.
      const arm = abs(yy).div(0.65).toVar();
      const armX = arm.mul(float(1.43).add(arm.mul(0.13))).sub(0.77);
      const taper = clamp(float(1).sub(arm), 0, 0.25).mul(4);
      const chevron = max(abs(xx.sub(armX)).sub(taper.mul(0.26)).mul(0.42), abs(yy).sub(0.65));
      const expressionEdge = mix(edge, chevron, comedic).toVar();
      const feather = clamp(fwidth(expressionEdge).mul(0.64), 0.002, mix(0.035, 0.10, comedic)).toVar();
      const coverage = float(1).sub(smoothstep(feather.negate(), feather, expressionEdge));
      const lens = coverage.mul(mix(smoothstep(0, 0.032, opening), 1, comedic)).toVar();
      const height = clamp(yy.sub(bottomLid).div(max(0.012, opening)), 0, 1).toVar();

      // A broad white core follows the gaze inside the warm, uniformly lit blade.
      const coreX = xx.sub(clamp(gaze.mul(0.70), -0.49, 0.49)).toVar();
      const coreY = height.sub(0.50).sub(shift.y.mul(0.31)).toVar();
      const hotCore = exp(coreX.mul(coreX).mul(-2.4).sub(coreY.mul(coreY).mul(6.5))).mul(brilliance);
      // (v8.3, the user: "I do wish they had a bit of a glow": a near-pure white, just over the bloom's threshold at its edge so the whole
      // almond glows softly, the core white-hot; the old warm cream at 0.9 never reached the bloom and read flat matte)
      const pure = mix(color, vec3(color.r), 0.8);
      const body = pure.mul(float(1.0).add(hotCore.mul(0.5).mul(sweat.oneMinus())));

      const center = upperHeight.add(lowerHeight).mul(0.5).mul(cos(a));
      const beamY = abs(sy.sub(center).sub(strain.mul(0.21))).toVar();
      const beamAA = fwidth(beamY).mul(0.7).add(0.002).toVar();
      const beam = float(1).sub(smoothstep(float(0.023).sub(beamAA), float(0.023).add(beamAA), beamY));
      const halo = abs(edge.sub(0.095)).toVar();
      const haloAA = clamp(fwidth(edge).mul(0.56), 0.004, 0.08).toVar();
      const haloMask = float(1).sub(smoothstep(float(0.019).sub(haloAA), float(0.019).add(haloAA), halo))
        .mul(smoothstep(0.02, 0.24, xx)).mul(float(1).sub(smoothstep(0.82, 1.02, xx))).mul(alert);
      const expression = body.add(color.mul(beam.mul(flare.add(strain.mul(0.64))))).mul(lens).add(color.mul(haloMask));

      const ink = (d, limit = 0.11) => {
        const aa = clamp(fwidth(d).mul(0.63), 0.003, limit).toVar();
        return float(1).sub(smoothstep(aa.negate(), aa, d));
      };

      // The temple lifts while the inner corners pinch down. The closed
      // side keeps a taut crease and a small fold where the brow pulls in.
      const hurtX = sx.div(W).toVar();
      const hx = clamp(hurtX, -1, 1).toVar();
      const hurtSpan = float(1).sub(hx.mul(hx)).toVar();
      const hurtChord = hx.mul(mix(0.40, 0.56, clench)).add(clench.mul(0.04)).toVar();
      const hurtUpper = hurtChord.add(hurtSpan.mul(mix(0.12, 0.066, clench))).toVar();
      const hurtLower = hurtChord.sub(hurtSpan.mul(mix(0.25, 0.052, clench)).mul(float(1).add(hx.mul(0.46)))).toVar();
      const hurtEdge = max(max(sy.sub(hurtUpper), hurtLower.sub(sy)), abs(hurtX).sub(1)).toVar();
      const pinchX = hurtX.add(0.62).toVar();
      const pinchY = sy.sub(hurtChord).sub(0.21).sub(pinchX.mul(0.57));
      const pinchEdge = abs(pinchX).mul(2.9).add(abs(pinchY).mul(13)).sub(0.78).toVar();
      const wince = color.mul(ink(hurtEdge).mul(0.98).add(ink(pinchEdge, 0.28).mul(clench).mul(0.63)));

      // One filled blade. Both lids run to the same sharp corners, with a
      // steeper arch toward the temple and a slightly different lift per eye.
      const shockX = sx.sub(jitter.x).div(W.mul(float(1).add(side.mul(0.035)))).toVar();
      const shockY = sy.sub(jitter.y).toVar();
      const qx = clamp(shockX, -1, 1).toVar();
      const shockSpan = float(1).sub(qx.mul(qx)).toVar();
      const shockChord = qx.mul(0.24);
      const topArc = shockSpan.mul(float(0.67).add(qx.mul(0.36)).add(side.mul(0.030)));
      const bottomArc = shockSpan.mul(float(0.49).add(qx.mul(0.28)));
      const shockEdge = max(max(shockY.sub(shockChord.add(topArc)), shockChord.sub(bottomArc).sub(shockY)), abs(shockX).sub(1)).toVar();
      const startled = color.mul(ink(shockEdge).mul(1.13));
      // (v8.3: a soft luminous feather just outside each shape's edge on the void face, a crisp bright lip fading into a few mm of aura,
      // gone with the lids as they close; the reference eyes' gentle glow, not a blurry blob)
      const aura = (d, k = 1) => { const o = max(d, 0); return color.mul(exp(o.mul(-46)).mul(0.18).add(exp(o.mul(-13)).mul(0.11)).mul(smoothstep(0, 0.004, d)).mul(k)); };
      return mix(mix(expression.add(aura(expressionEdge, mix(smoothstep(0, 0.06, opening), 1, comedic))), wince.add(aura(hurtEdge)), hurt), startled.add(aura(shockEdge)), shock);
    })();
    m.colorNode = select(r('uStyle', 'float', float(0)).greaterThan(0.5), blade, almond.mul(1.4))
      .mul(Light.whiteNode());
  }
  return m;
}

// Floating marks use one shared material. The head supplies the origin, while
// the quad's offsets and size are in camera space so head turn and scale can't skew the ink.
const MANPU = Object.freeze({ shock: 0, alert: 1, rage: 2, smirk: 3, hurt: 4, sweat: 5 });
let floatingManpu;
function manpuMaterial() {
  if (floatingManpu) return floatingManpu;
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, alphaTest: 0.001 });
  const value = (key, initial) => uniform(initial).onObjectUpdate(({ object }) => object.userData.manpu[key]);
  const anchor = value('anchor', new T.Vector3()), size = value('size', 1);
  const kind = value('kind', 0), age = value('age', 0), strength = value('strength', 0), side = value('side', 1);
  const center = modelViewMatrix.mul(vec4(0, 0, 0, 1)).xyz;
  // Bring the ink in front of the hair while preserving its projected gap and size.
  const depth = max(center.z.negate(), 0.01), pull = min(anchor.z, depth.mul(0.28));
  const xy = center.xy.add(anchor.xy).add(positionLocal.xy.mul(size.mul(0.88)));
  m.vertexNode = cameraProjectionMatrix.mul(vec4(xy.mul(float(1).sub(pull.div(depth))), center.z.add(pull), 1));

  const rgb = (hex) => {
    const c = new T.Color(hex);
    return vec3(c.r, c.g, c.b);
  };
  const core = rgb('#fff3e4').mul(1.07), ink = rgb('#0c0b10');
  // Signed distance to an authored outline, including the re-entrant bolt and
  // sparkle corners. Use segment distance for a uniform ink border around the points.
  const polygon = (p, points) => {
    const nearest = float(16).toVar(), inside = float(0).toVar();
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i], [nx, ny] = points[(i + 1) % points.length];
      const dx = nx - x, dy = ny - y, edge = vec2(dx, dy), from = p.sub(vec2(x, y)).toVar();
      const delta = from.sub(edge.mul(clamp(dot(from, edge).div(dx * dx + dy * dy), 0, 1))).toVar();
      nearest.assign(min(nearest, dot(delta, delta)));
      if (dy !== 0) {
        const crossing = p.y.greaterThanEqual(Math.min(y, ny)).and(p.y.lessThan(Math.max(y, ny)))
          .and(from.x.lessThan(from.y.mul(dx / dy)));
        inside.assign(select(crossing, inside.oneMinus(), inside));
      }
    }
    return nearest.sqrt().mul(float(1).sub(inside.mul(2)));
  };
  const rotate = (p, angle) => vec2(dot(p, vec2(Math.cos(angle), Math.sin(angle))), dot(p, vec2(-Math.sin(angle), Math.cos(angle))));
  const bolt = [[0, 0], [0.45, 0.12], [0.39, 0.024], [0.93, 0.065], [0.48, -0.15], [0.54, -0.043]];
  const tick = [[0, 0], [0.48, 0.052], [0.60, 0.014], [0.48, -0.028]];
  const star = [[0, 0.72], [0.13, 0.13], [0.55, 0], [0.13, -0.13], [0, -0.72], [-0.13, -0.13], [-0.55, 0], [-0.13, 0.13]];
  const rays = (p, points, strokes) => strokes.reduce((edge, [x, y, angle, scale]) => {
    const q = rotate(p.sub(vec2(x, y)), angle).div(scale).toVar();
    return min(edge, polygon(q, points).mul(scale));
  }, float(2));

  const mark = Fn(() => {
    const p = uv().mul(2).sub(1).toVar();
    const distance = float(2).toVar(), sheen = float(1).toVar(), detail = float(2).toVar();
    If(kind.equal(MANPU.shock), () => {
      const spread = smoothstep(0, 0.15, age).mul(0.16).add(0.84);
      const q = vec2(p.x.mul(side), p.y).div(spread).toVar();
      distance.assign(rays(q, bolt, [[-0.64, -0.30, 1.49, 1.13], [-0.43, -0.44, 0.66, 1.45], [-0.37, -0.60, 0.10, 1.17]]).mul(spread));
    }).ElseIf(kind.equal(MANPU.alert), () => {
      const q = rotate(p, -0.19).toVar();
      const bar = polygon(q, [[-0.11, 0.72], [0.18, 0.72], [0.10, -0.25], [-0.08, -0.25], [-0.15, 0.61]]);
      const point = polygon(q, [[0.008, -0.39], [0.145, -0.53], [0.008, -0.67], [-0.13, -0.53]]);
      distance.assign(min(bar, point));
    }).ElseIf(kind.equal(MANPU.rage), () => {
      const q = abs(rotate(p, 0.19)).sub(vec2(0.56)).toVar();
      const corner = abs(length(q).sub(0.39));
      const ends = min(length(q.add(vec2(0.39, 0))), length(q.add(vec2(0, 0.39))));
      distance.assign(select(max(q.x, q.y).lessThan(0), corner, ends).sub(0.090));
    }).ElseIf(kind.equal(MANPU.smirk), () => {
      const glint = (x, y, k, phase, hollow = false) => {
        const s = sin(age.mul(15).add(phase)).mul(0.17).add(0.86).mul(k).toVar();
        const edge = polygon(rotate(p.sub(vec2(x, y)), -0.13).div(s).toVar(), star);
        return (hollow ? max(edge, edge.negate().sub(0.10)) : edge).mul(s);
      };
      distance.assign(min(glint(-0.19, -0.08, 0.98, 0), min(glint(0.48, 0.46, 0.50, -1.9, true), glint(0.51, -0.45, 0.32, -3.1))));
    }).ElseIf(kind.equal(MANPU.hurt), () => {
      const q = vec2(p.x.mul(side), p.y).toVar();
      distance.assign(rays(q, tick, [[-0.56, 0.12, 0.59, 1.95], [-0.45, -0.13, 0.22, 2.25], [-0.43, -0.36, -0.16, 1.77]]));
    }).Else(() => {
      // A round base tapering to a small tip, with a short reflected arc.
      const q = rotate(p, -0.28).add(vec2(0, 0.20)).toVar();
      const base = vec2(abs(q.x), q.y).toVar(), h = 0.91, r = 0.36, tip = 0.018;
      const b = (r - tip) / h, a = Math.sqrt(1 - b * b);
      const axial = dot(base, vec2(-b, a)).toVar();
      distance.assign(select(axial.lessThan(0), length(base).sub(r),
        select(axial.greaterThan(a * h), length(base.sub(vec2(0, h))).sub(tip), dot(base, vec2(a, b)).sub(r))));
      const arc = q.sub(vec2(-0.02, -0.02)).toVar();
      detail.assign(max(abs(length(arc).sub(0.22)).sub(0.045), max(arc.x.negate().add(0.035), arc.y.add(0.05))));
      sheen.assign(smoothstep(-0.30, 0.63, q.y).mul(0.24).add(0.76));
    });
    const aa = clamp(fwidth(distance).mul(0.65), 0.002, 0.16).toVar();
    const coverage = (edge) => smoothstep(aa.negate(), aa, edge).oneMinus();
    const fill = coverage(distance);
    const halo = coverage(distance.sub(max(0.060, aa.mul(0.78))));
    const paper = select(kind.equal(MANPU.shock), vec3(1.12), core);
    const white = mix(paper.mul(sheen), ink.mul(1.8), coverage(detail).mul(0.94));
    return vec4(mix(ink, white, fill.div(max(halo, 0.001)).clamp(0, 1)).mul(Light.whiteNode()), halo.mul(strength));
  })();
  m.colorNode = mark.rgb;
  m.opacityNode = mark.a;
  return floatingManpu = m;
}

// The figures' materials as the game makes them (js/render.js makeInk, js/dress.js makeShadow and the eyes and the console): kind 'ink'
// (the enemies), 'shade' (the heroes, their clothes, the cast), 'suit' (the suits, their lines); U the uniforms the game writes
export const Figures = {
  ink: (U, params = {}) => new FigureMaterial({ ...params, uniforms: U }, 'ink'),
  shade: (U, params = {}, lines = false) => new FigureMaterial({ ...params, uniforms: U }, lines ? 'suit' : 'shade'),
  eye: eyeMaterial, manpu: manpuMaterial, manpuKinds: MANPU, console: consoleMaterial, patrons, slice: SLICE,
};

// The slice's patrons (?slice=club, 2026-11-28; dev/targets/club_fight_close.jpg): people who stand where they are, as faceless shades: a
// smooth dark-matte body in a draped slate coat, a hood or a wrap over the head, no face, the white rim at their outline; two eyes and the
// implant's node behind the ear. state 'civil': themselves, the eyes a dim warm amber; 'taken': a blazing electric blue. One draw for all
// of them (an instance each); spots: [[x, y, z, yaw]]
function patronGeometry() {
  const parts = [], add = (g, part, M) => { if (M) g.applyMatrix4(M); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.setAttribute('aPart', new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(part), 1)); parts.push(g.index ? g : (() => { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); return g; })()); };
  const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
  // the coat: shoulders to below the knee, flaring, a wrap at the collar
  add(new T.LatheGeometry([[0.001, 0.32], [0.29, 0.34], [0.26, 0.62], [0.22, 0.98], [0.235, 1.3], [0.2, 1.43], [0.1, 1.5], [0.001, 1.52]].map(([r, y]) => new T.Vector2(r, y)), 14), 0, M(0, 0, 0, 0, 0, 0, 1, 1, 0.78));
  for (const s of [-1, 1]) {
    add(new T.CylinderGeometry(0.068, 0.058, 0.46, 8), 0, M(s * 0.1, 0.23, 0)); // (the shins below the coat)
    add(new T.CylinderGeometry(0.062, 0.05, 0.7, 8), 0, M(s * 0.25, 1.06, 0.02, 0.05, 0, s * 0.09)); // (an arm, hanging)
  }
  add(new T.SphereGeometry(0.115, 14, 10), 0, M(0, 1.64, 0.005, 0, 0, 0, 0.92, 1.1, 1)); // the head, no face
  add(new T.SphereGeometry(0.155, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), 0, M(0, 1.6, -0.025, -0.25, 0, 0, 1, 1.08, 1)); // the hood
  for (const s of [-1, 1]) add(new T.SphereGeometry(0.014, 6, 4), 1, M(s * 0.036, 1.655, 0.098, 0, 0, 0, 1.5, 0.75, 0.6)); // the eyes
  add(new T.TorusGeometry(0.024, 0.006, 4, 16), 1, M(0.106, 1.635, -0.03, 0, Math.PI / 2, 0)); // the implant's node behind the right ear
  return mergeParts(parts);
}
function mergeParts(list) {
  const out = new T.BufferGeometry();
  for (const n of ['position', 'normal', 'aPart']) { const s = list[0].attributes[n].itemSize, arr = new Float32Array(list.reduce((a, g) => a + g.attributes[n].count * s, 0)); let at = 0; for (const g of list) { arr.set(g.attributes[n].array, at); at += g.attributes[n].array.length; } out.setAttribute(n, new T.BufferAttribute(arr, s)); }
  const idx = []; let base = 0; for (const g of list) { const I = g.index.array; for (let i = 0; i < I.length; i++) idx.push(I[i] + base); base += g.attributes.position.count; }
  out.setIndex(idx); return out;
}
function patrons(spots, state = 'civil') {
  const g = patronGeometry(), m = new T.MeshBasicNodeMaterial({ fog: true }), white = Light.whiteNode(), part = attribute('aPart', 'float');
  const lit = uniform(1).onFrameUpdate(() => (typeof FX !== 'undefined' ? FX.lit : 1)), taken = state === 'taken';
  const n = normalWorld, V = cameraPosition.sub(positionWorld).normalize(), edge = float(1).sub(abs(dot(n, V))), band = smoothstep(0.68, 0.88, edge);
  // Deep dark matte charcoal silhouettes with warm amber rim (civil) or cool blue rim (taken), matching club_fight_{wide,close}.jpg
  const coat = vec3(0.0085, 0.009, 0.0115).mul(n.y.mul(0.28).add(0.86));
  const rimCol = taken ? vec3(0.36, 0.68, 1.0) : vec3(0.95, 0.56, 0.22);
  const rim = rimCol.mul(band).mul(taken ? 0.34 : 0.24);
  const eye = taken ? vec3(0.35, 0.68, 1).mul(4.0) : vec3(1.0, 0.64, 0.22).mul(2.35);
  m.colorNode = select(part.greaterThan(0.5), eye, coat.add(rim)).mul(lit).mul(white);
  const I = new T.InstancedMesh(g, m, spots.length), Q = new T.Quaternion(), U = new T.Vector3(0, 1, 0);
  spots.forEach(([x, y, z, yaw], i) => { const k = 0.94 + ((i * 37) % 11) / 60; I.setMatrixAt(i, new T.Matrix4().compose(new T.Vector3(x, y, z), Q.setFromAxisAngle(U, yaw), new T.Vector3(k, k, k))); });
  I.frustumCulled = false; I.castShadow = false; I.name = 'patrons'; return I;
}

// What the suits carry (js/dress.js SUIT_FS and the sheet's stars), from the same uniforms the game writes: the data lines, razor streaks
// round the limbs with a packet of light running along each; Clyde's traces, straight runs and sharp bends on his body seen flat, round
// pads at their ends; the sheet's sparse stars, about a pixel at any distance. Each in the old picture's units, before the light is cut.
function suitMarks(U, r, stars, arr) {
  const PI = Math.PI, W = positionWorld, P = attribute('aPar', 'vec4'), Rs = attribute('aRest', 'vec4');
  const px = max(length(fwidth(W)).mul(0.8), 1e-5), pc = max(length(fwidth(Rs.xy)).mul(0.75), 1e-5);
  const L0 = arr('uL0', 'vec4'), L1 = arr('uL1', 'vec4'), Len = r('uLen', 'vec4', vec4(0.5)), T = r('uLineT', 'float', float(0)), TI = r('uTI', 'float', float(1));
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
      const T0 = arr('uT0', 'vec4'), T1 = arr('uT1', 'vec4'), TP = arr('uTP', 'vec4'), TK = r('uTK', 'float', float(2.5)), pp = Rs.xy, sd = Rs.z;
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
function consoleMaterial(U) {
  const r = (n, t, f) => (U[n] ? reference('value', t, U[n]) : f);
  const m = new T.MeshBasicNodeMaterial({ side: T.DoubleSide, fog: true }); m.uniforms = U; m.isFigure = true;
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
