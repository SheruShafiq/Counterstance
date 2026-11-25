// The town's night look on WebGPU (js/town.js TownLook: the arcade's rooftop and any place built by TownArt that is not given its own
// physical light, js/webgpu/light.js place), written natively: the same sums as the WebGL shader the town's Lambert materials were spliced
// with. A near-black world lit by what is in it: the room's light (the hemisphere, the moon, the fires, kept to a trace at night) and the
// thirty-two nearest lamps' pools (TownArt.sources), the wet floor mirroring them and a parry's flash, the walls a notch above black, the
// walkable ground lifted to a cool slate with its slabs, wear and the bodies' soft shadows, and every box's top edges a thin line in the
// light that falls on them. In the old picture's units (1 is white on screen), scaled at the end by the camera's white (Light.whiteNode).
// Not carried across: the one lamp's depth map (TownShade, Settings → Bodies in the light), a WebGL render target; its pool is unshadowed.
import * as T from 'three/webgpu';
import { Fn, reference, uniform, uniformArray, attribute, positionWorld, positionView, normalView, normalWorld, cameraPosition, modelWorldMatrix, vec2, vec3, vec4, float, int, mix, smoothstep, step, clamp, max, min, abs, dot, length, normalize, cross, reflect, fract, floor, sin, mod, pow, exp, fwidth, dFdx, dFdy, select, Loop, buffer, instanceIndex, texture } from 'three/tsl';
import { Light } from './light.js';

const RECIPROCAL_PI = 1 / Math.PI;
const hash = (p, k) => fract(sin(dot(p, k)).mul(43758.5));
const edgeLine = (d) => float(1).sub(smoothstep(fwidth(d).mul(0.6).add(0.012), fwidth(d).mul(1.6).add(0.012), d)); // (TownLook.EDGE)

// the room's lights as the town's Lambert surfaces took them (js/render.js R.init): the hemisphere, the moon and the fire, each's intensity
// as the game leaves it (a parry's Lit.k is in it), kept to TownLook.ROOM at night where the town or the arcade's rooftop is up
function room() {
  const out = { hemi: null, moon: null, fire: null };
  if (typeof R === 'undefined' || !R.scene) return out;
  R.scene.traverse((o) => { if (o.isHemisphereLight && !out.hemi) out.hemi = o; else if (o.isDirectionalLight && o.parent === R.world) { if (!out.moon) out.moon = o; else if (!out.fire) out.fire = o; } });
  return out;
}
let roomK = null;
const roomKNode = () => roomK || (roomK = uniform(1).onFrameUpdate(() => { const L = TownLook, k = TownStructure.active || World.arenaNight ? L.night : 0; return 1 - (1 - L.ROOM) * k; }));

export class TownMaterial extends T.MeshBasicNodeMaterial {
  constructor(color, TA, params = {}) { super({ fog: true, ...params }); this.color.set(color); this.TA = TA; this.isTownLook = true; }
  copy(src) { super.copy(src); this.TA = src.TA; return this; }
  // built per object drawn: an instanced box's own scale (its instance's matrix) is what the edges and the slabs are measured in
  setup(builder) { this.make(builder.object); return super.setup(builder); }
  make(obj) {
    const TA = this.TA, L = TownLook, LR = LightRig;
    if (!TA.sources) { TA.sources = Array.from({ length: 32 }, () => new T.Vector4(0, -100, 0, 1)); TA.sourceColors = Array.from({ length: 32 }, () => new T.Color(0)); }
    const white = Light.whiteNode(), ref = (o, t) => reference('value', t, o);
    const townLit = ref(Lit.u, 'float'), townLight = ref(TA.light, 'float'), nk = ref(TA.night, 'float'), wet = ref(TA.wet, 'float'), edgeK = ref(TA.edge, 'float');
    const floorK = ref(L.floorK, 'float'), art = ref(L.art, 'float'), floorC = uniform(L.floorC), wallC = uniform(L.wallC), gP = uniform(L.gP), gQ = uniform(L.gQ), gA = uniform(L.gA), gB = uniform(L.gB);
    const flashP = uniform(LR.flashPos), flashC = uniform(L.flash), feet = uniformArray(L.feet, 'vec4'), srcs = uniformArray(TA.sources, 'vec4'), cols = uniformArray(TA.sourceColors, 'color');
    // the box's own frame: where in it (unit geometry, -0.5 to 0.5), its face, its scale (the model's, and the instance's)
    const P = positionWorld, Lp = attribute('position', 'vec3'), LN = attribute('normal', 'vec3'), hide = attribute('townHide', 'float');
    const col = (m, i) => vec3(m[i].x, m[i].y, m[i].z).length();
    let S = vec3(col(modelWorldMatrix, 0), col(modelWorldMatrix, 1), col(modelWorldMatrix, 2));
    // (an instance's matrix read as three's own instancing reads a small set: a uniform buffer, by the instance's index; a set past a uniform
    // buffer's size keeps the model's scale alone, its lines a little off. The arcade's largest is a few hundred)
    if (obj && obj.isInstancedMesh && obj.count * 64 <= 65536) { const M = buffer(obj.instanceMatrix.array, 'mat4', Math.max(obj.count, 1)).element(instanceIndex);
      S = S.mul(vec3(M[0].xyz.length(), M[1].xyz.length(), M[2].xyz.length())).toVarying('townS'); }
    const H = vec4(mod(hide, 2), mod(floor(hide.mul(0.5)), 2), mod(floor(hide.mul(0.25)), 2), mod(floor(hide.mul(0.125)), 2)), Fl = step(15.5, hide);
    const tex = this.map ? texture(this.map) : null, diffuse = tex ? uniform(this.color).mul(tex.rgb) : uniform(this.color); // (a pool's wash: its round map, its alpha the light's falloff)
    this.colorNode = Fn(() => {
      // the material's colour with its fine joints every 2 m up (the first splice), then lit as Lambert by the room
      const joint = smoothstep(0.97, 0.996, fract(P.y.mul(0.5))), dc = vec3(diffuse.rgb.mul(float(1).sub(joint.mul(0.12)))).toVar();
      const rl = room(), lit = vec3(0).toVar(), Nw = normalize(cross(dFdx(P), dFdy(P))).toVar(), V = cameraPosition.sub(P).normalize();
      const Ns = select(dot(Nw, V).lessThan(0), Nw.negate(), Nw), Nl = normalWorld; // (the night layer's normal is the face's; the Lambert's the vertex's)
      if (rl.hemi) { const h = rl.hemi; lit.addAssign(mix(uniform(h.groundColor), uniform(h.color), Nl.y.mul(0.5).add(0.5)).mul(reference('intensity', 'float', h))); }
      for (const d of [rl.moon, rl.fire]) if (d) { const dir = uniform(new T.Vector3()).onRenderUpdate(() => dir.value.copy(d.position).sub(d.target.position).normalize()); lit.addAssign(uniform(d.color).mul(reference('intensity', 'float', d)).mul(max(dot(Nl, dir), 0))); }
      const out = dc.mul(lit).mul(RECIPROCAL_PI).mul(roomKNode()).toVar(); // the old Lambert's outgoingLight
      // the night layer (TownLook.glsl)
      const local = vec3(0).toVar(), wetL = vec3(0).toVar(), tN = Ns, tV = V;
      const tUp = smoothstep(0.8, 0.97, tN.y).mul(wet).mul(nk), tR = reflect(tV.negate(), vec3(0, 1, 0));
      const pq = P.xz.mul(0.21), pi = floor(pq), pf0 = fract(pq), pf = pf0.mul(pf0).mul(pf0.mul(-2).add(3)), K = vec2(127.1, 311.7);
      const h00 = hash(pi, K), h10 = hash(pi.add(vec2(1, 0)), K), h01 = hash(pi.add(vec2(0, 1)), K), h11 = hash(pi.add(vec2(1, 1)), K), grain = mix(mix(h00, h10, pf.x), mix(h01, h11, pf.x), pf.y);
      const puddle = smoothstep(0.35, 0.7, grain), fall = mix(2, 3.2, nk);
      Loop(32, ({ i }) => {
        const s = srcs.element(i), D = s.xyz.sub(P), dl = length(D), r = max(1, s.w), a = max(0, float(1).sub(dl.div(r))), c = cols.element(i);
        local.addAssign(c.mul(pow(a, fall)));
        const m = max(0, dot(tR, D.div(max(dl, 0.01))));
        wetL.addAssign(c.mul(pow(m, mix(60, 220, puddle)).mul(mix(0.25, 1, puddle))).mul(clamp(r.div(dl).sub(0.6), 0, 1)));
      });
      const amb = mix(0.72, 0.09, nk), gain = mix(2.2, 1.7, nk);
      const FD = flashP.sub(P), fd = max(length(FD), 0.05), fq = clamp(float(1).sub(pow(fd.div(12), 4)), 0, 1), fatt = fq.mul(fq).div(max(fd.mul(fd), 0.01)), fL = FD.div(fd);
      const flashL = flashC.mul(fatt).mul(max(dot(tN, fL), 0)).mul(RECIPROCAL_PI).mul(float(0.72).sub(amb));
      wetL.addAssign(flashC.mul(fatt).mul(pow(max(dot(tR, fL), 0), mix(30, 120, puddle))).mul(0.35));
      dc.mulAssign(float(1).sub(tUp.mul(puddle).mul(0.35)));
      out.assign(out.mul(amb).add(dc.mul(local.mul(gain).add(flashL))).add(wetL.mul(tUp).mul(0.8)).mul(townLit).mul(townLight));
      // the value floor: what isn't the ground, a notch above black
      const fuY = smoothstep(0.8, 0.97, tN.y), wu = select(Fl.greaterThan(0.5), float(1).sub(fuY), float(1)).mul(step(1e-6, floorK));
      const wc = wallC.mul(mix(vec3(1), dc.mul(2.2), 0.3)).mul(grain.mul(0.3).add(0.85)).mul(smoothstep(-0.3, 0.6, tN.y).mul(0.25).add(0.75));
      out.addAssign(wc.add(wc.mul(local).mul(gain).mul(0.5)).mul(wu).mul(floorK).mul(townLit).mul(townLight));
      // the lifted ground (look D): slabs, wear, the walls' and the distance's dark, the bodies' soft shadows, the place's own ground
      const fu = fuY.mul(step(0.5, Fl)).mul(step(1e-6, floorK));
      const sq = floor(P.xz.sub(Lp.xz.mul(S.xz)).mul(4).add(0.5)), slab0 = hash(sq, vec2(12.9898, 78.233)).mul(0.26).add(0.86);
      const wq = P.xz.mul(0.07), wi = floor(wq), wf0 = fract(wq), wf = wf0.mul(wf0).mul(wf0.mul(-2).add(3)), WK = vec2(41.3, 289.1);
      const wear = mix(mix(hash(wi, WK), hash(wi.add(vec2(1, 0)), WK), wf.x), mix(hash(wi.add(vec2(0, 1)), WK), hash(wi.add(vec2(1, 1)), WK), wf.x), wf.y).mul(0.3).add(0.85);
      const fD = float(0.5).sub(abs(Lp)).mul(S), wx = select(select(Lp.x.lessThan(0), H.x, H.y).greaterThan(0.5), float(9), fD.x), wz = select(select(Lp.z.lessThan(0), H.z, H.w).greaterThan(0.5), float(9), fD.z);
      const wall = smoothstep(0, 2.4, min(wx, wz)).mul(0.45).add(0.55), far = mix(1, 0.4, smoothstep(14, 75, length(cameraPosition.sub(P))));
      const sh = float(1).toVar();
      Loop(8, ({ i }) => { const f = feet.element(i), d = P.xz.sub(f.xy), on = step(1e-6, f.z);
        sh.mulAssign(float(1).sub(exp(dot(d, d).div(max(f.z.mul(f.z), 1e-6)).mul(-2)).mul(0.75).mul(smoothstep(1.2, 0, abs(P.y.sub(f.w)))).mul(on))); });
      const gk = gQ.x, gq0 = P.xz.div(gP.x), gq = vec2(gq0.x.add(select(gk.greaterThan(1.5).and(gk.lessThan(2.5)), mod(floor(gq0.y), 2).mul(0.5), float(0))), gq0.y);
      const gi = floor(gq), gf = fract(gq), tv = hash(gi, vec2(12.9898, 78.233));
      const sd = min(min(gf.x, float(1).sub(gf.x)), min(gf.y, float(1).sub(gf.y))).mul(gP.x), seam = select(gk.greaterThan(3.5), float(1), float(1).sub(gQ.z.mul(float(1).sub(smoothstep(0.012, fwidth(sd).add(0.03), sd)))));
      const spk = hash(floor(P.xz.mul(38)), vec2(27.1, 61.7)), spec = mix(1, spk.mul(0.8).add(0.6), gP.z);
      const cq = P.xz.mul(0.9), ci = floor(cq), cf0 = fract(cq), cf = cf0.mul(cf0).mul(cf0.mul(-2).add(3)), CK = vec2(91.7, 23.3);
      const cn = mix(mix(hash(ci, CK), hash(ci.add(vec2(1, 0)), CK), cf.x), mix(hash(ci.add(vec2(0, 1)), CK), hash(ci.add(vec2(1, 1)), CK), cf.x), cf.y), cfw = fwidth(cn);
      const crack = float(1).sub(gQ.y.mul(float(1).sub(smoothstep(cfw.mul(0.4).add(0.0015), cfw.add(0.005), abs(cn.sub(0.5))))).mul(0.9)), patchK = select(gk.greaterThan(4.5), mix(0.88, 1.1, step(0.62, cn)), float(1));
      const own = gk.greaterThan(0.5), slab = select(own, float(1).sub(gP.y.mul(0.5)).add(gP.y.mul(tv)).mul(seam).mul(spec).mul(crack).mul(patchK), slab0);
      const tint = select(own.and(gA.r.add(gA.g).add(gA.b).greaterThan(0)), mix(gA, gB, step(0.5, tv)).mul(smoothstep(0.55, 1, fract(tv.mul(7.31))).mul(0.75).add(0.25)).mul(seam), vec3(0));
      const lum = dot(local, vec3(0.2126, 0.7152, 0.0722)), pool = mix(1, mix(0.88, 1.5, smoothstep(0, 0.3, lum)), art);
      const shade = max(wear.mul(grain.mul(0.16).add(0.92)).mul(float(1).sub(puddle.mul(0.32).mul(gQ.w))).mul(wall).mul(far).mul(pool), art.mul(0.6));
      const base = floorC.mul(floorK).mul(fu).mul(slab).mul(shade).mul(sh).add(tint.mul(floorK).mul(fu).mul(0.05).mul(wall).mul(far).mul(sh));
      const wetK = mix(1, float(1).div(max(0.4, mix(0.25, 1, puddle))), step(1.5, gP.w));
      out.addAssign(base.add(base.mul(local).mul(gain).mul(0.7)).add(wetL.mul(tUp).mul(1.1).mul(floorK).mul(gP.w).mul(wetK).mul(step(1e-6, fu))).mul(townLit).mul(townLight));
      // the lines: every box's top edges in the light that falls on them, a round side its silhouette
      const eA = abs(LN), al = step(0.99, max(eA.x, max(eA.y, eA.z))), side = float(1).sub(step(0.5, eA.y)), eD = float(0.5).sub(abs(Lp)).mul(S);
      const ex = float(1).sub(select(Lp.x.lessThan(0), H.x, H.y)), ez = float(1).sub(select(Lp.z.lessThan(0), H.z, H.w));
      const lx = al.mul(step(eA.x, 0.5)).mul(edgeLine(eD.x)).mul(ex), lz = al.mul(step(eA.z, 0.5)).mul(edgeLine(eD.z)).mul(ez), ly = side.mul(edgeLine(eD.y)).mul(select(eA.x.greaterThan(0.5), ex, select(eA.z.greaterThan(0.5), ez, float(1))));
      const rim = select(Lp.y.greaterThan(0), float(1), float(0.25)), top = select(eA.y.greaterThan(0.5), rim, float(0.45));
      const nv = abs(dot(normalize(normalView), normalize(positionView.negate()))), fn = fwidth(nv), curve = float(1).sub(al).mul(float(1).sub(smoothstep(fn.mul(1.2), fn.mul(2.6).add(0.004), nv))).mul(0.8);
      const ed = smoothstep(0.03, 0.12, P.y).mul(smoothstep(70, 25, length(cameraPosition.sub(P)))), e = max(max(max(lx, lz).mul(top), ly.mul(rim)), curve).mul(ed);
      const eT = max(max(max(lx, lz).mul(step(0.5, eA.y)), ly).mul(step(0, Lp.y)), curve).mul(ed);
      const eF = vec3(0.035, 0.05, 0.075).mul(townLight.add(1)), eC = min(local.mul(gain).mul(1.4).add(eF.mul(float(1).sub(art))), vec3(1.4)).mul(e).add(eF.mul(eT).mul(art));
      out.addAssign(eC.mul(edgeK).mul(mix(0.2, 1, clamp(townLight.mul(0.5), 0, 1))).mul(townLit));
      return vec4(out.mul(white), tex ? tex.a : float(1));
    })();
  }
}
