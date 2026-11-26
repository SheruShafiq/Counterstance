// The old world's own looks on WebGPU, written natively (2026-11-25, the user: "Port the old WebGL looks to WebGPU natively and
// faithfully"): the arcade's city (js/render.js makeCityMat: dark masses, their lit windows), its fires (js/world.js flameMat), its sky
// dome and its rain (World.skyAndWeather). The same sums as the WebGL shaders they replace, from the same uniforms the game writes each
// frame (m.uniforms.uTime and the rest), in the old picture's units (1 is white on screen) scaled by the camera's white (Light.whiteNode).
// Each builds its nodes at its first draw, so a uniform the game puts in after making it (Lit.shader's uLit) is the one read.
import * as T from 'three/webgpu';
import { Fn, reference, uniform, attribute, buffer, instanceIndex, positionWorld, positionLocal, normalWorld, modelPosition, modelScale, cameraProjectionMatrix, cameraViewMatrix, uv, vec2, vec3, vec4, float, mix, smoothstep, step, clamp, max, abs, dot, fract, floor, sin, mod, length, normalize, Discard, If } from 'three/tsl';
import { Light } from './light.js';

const u = (U, name, type) => reference('value', type, U[name]);
const h2 = (p) => fract(sin(dot(p, vec2(41.3, 289.1))).mul(45758.5453));
const h = (p) => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));
const noise = (p) => { const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3)); return mix(mix(h(i), h(i.add(vec2(1, 0))), f.x), mix(h(i.add(vec2(0, 1))), h(i.add(vec2(1, 1))), f.x), f.y); };

// a material that is the game's: its uniforms where the game looks for them, its nodes made at the first draw of each object
function make(Base, uniforms, params, build) {
  const m = new Base(params); m.uniforms = uniforms; m.isOldLook = true;
  const setup = m.setup.bind(m); m.setup = (builder) => { build(m, builder.object); return setup(builder); };
  return m;
}

// the city: a dark mass lit a little by the moon, warm from the fires below, its windows lit at random, flickering
export function cityMaterial(color, windows = 1, glow = '#ff8a40') {
  const U = { uColor: { value: new T.Color(color) }, uWin: { value: windows }, uGlow: { value: new T.Color(glow) }, uTime: { value: 0 }, uMoonDir: { value: LightRig.moonDir }, uLit: { value: 1 } };
  return make(T.MeshBasicNodeMaterial, U, { fog: true }, (m, obj) => {
    const n = normalWorld, W = positionWorld, lit = dot(n, u(U, 'uMoonDir', 'vec3')).clamp(0, 1).mul(0.45).add(0.55);
    let col = u(U, 'uColor', 'color').mul(lit).add(vec3(0.06, 0.02, 0.01).mul(n.y.negate().clamp(0, 1))).add(vec3(0.35, 0.1, 0.04).mul(smoothstep(-20, -40, W.y)));
    if (U.uWin.value > 0.5) {
      // (each building's own windows: its seed from where its instance stands)
      const seed = obj && obj.isInstancedMesh && obj.count * 64 <= 65536 ? (() => { const M = buffer(obj.instanceMatrix.array, 'mat4', Math.max(obj.count, 1)).element(instanceIndex); return M[3].x.mul(0.013).add(M[3].z.mul(0.029)).toVarying('citySeed'); })() : float(0);
      const c = vec2(abs(n.x).greaterThan(0.5).select(W.z, W.x), W.y).div(vec2(1.5, 2)), cell = floor(c), f = fract(c);
      const inWin = step(0.28, f.x).mul(step(f.x, 0.72)).mul(step(0.3, f.y)).mul(step(f.y, 0.72)), on = step(0.83, h2(cell.add(seed)));
      const flick = sin(u(U, 'uTime', 'float').mul(h2(cell).mul(6).add(2)).add(h2(cell.yx).mul(20))).mul(0.3).add(0.7);
      col = col.add(u(U, 'uGlow', 'color').mul(inWin).mul(on).mul(flick).mul(h2(cell.mul(1.7)).mul(1.4).add(0.9)).mul(step(abs(n.y), 0.5)));
    }
    m.colorNode = col.mul(u(U, 'uLit', 'float')).mul(Light.whiteNode());
  });
}

// a fire: a billboard turned to the camera about its upright, a flame of two noises rising, hot at its root
export function flameMaterial() {
  const U = { uTime: { value: 0 }, uLit: { value: 1 } }, right = uniform(new T.Vector3(1, 0, 0)).onRenderUpdate(({ camera }) => right.value.setFromMatrixColumn(camera.matrixWorld, 0).normalize());
  return make(T.MeshBasicNodeMaterial, U, { transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }, (m) => {
    const P = attribute('position', 'vec3'), wp = modelPosition.add(right.mul(P.x).mul(modelScale.x)).add(vec3(0, 1, 0).mul(P.y).mul(modelScale.y));
    m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(wp, 1));
    const p = uv(), t = u(U, 'uTime', 'float');
    const f = noise(vec2(p.x.mul(4), p.y.mul(3).sub(t.mul(2.2)))).mul(0.6).add(noise(vec2(p.x.mul(9), p.y.mul(7).sub(t.mul(4)))).mul(0.4));
    const shape = smoothstep(0.5, 0, abs(p.x.sub(0.5)).mul(p.y.mul(1.6).add(1))).mul(float(1).sub(p.y)), a = smoothstep(0.25, 0.75, f.mul(shape).mul(1.8));
    const col = mix(vec3(1, 0.25, 0.05), vec3(1, 0.85, 0.4), smoothstep(0.4, 1, a));
    m.colorNode = col.mul(1.5).mul(u(U, 'uLit', 'float')).mul(Light.whiteNode()); m.opacityNode = a;
  });
}

// the sky dome: dusk from the horizon's amber up through purple to the dark, clouds drifting, lightning through them, hotter with the tier
export function skyMaterial() {
  const U = { uTime: { value: 0 }, uFlash: { value: 0 }, uHot: { value: 0 }, uLit: { value: 1 } };
  return make(T.MeshBasicNodeMaterial, U, { side: T.BackSide, depthWrite: false, fog: false }, (m) => {
    const D = normalize(positionLocal).toVarying('skyD'), y = D.y, hot = u(U, 'uHot', 'float'), t = u(U, 'uTime', 'float');
    const top = mix(vec3(0.03, 0.025, 0.07), vec3(0.06, 0.01, 0.03), hot), mid = mix(vec3(0.12, 0.04, 0.12), vec3(0.2, 0.02, 0.05), hot), hor = mix(vec3(0.55, 0.14, 0.08), vec3(0.7, 0.1, 0.05), hot);
    m.colorNode = Fn(() => {
      const col = y.greaterThan(0.12).select(mix(mid, top, smoothstep(0.12, 0.7, y)), mix(hor, mid, smoothstep(-0.05, 0.12, y))).toVar();
      const cp = D.xz.div(max(0.15, y.add(0.2))).mul(1.4).add(vec2(t.mul(0.02), t.mul(0.008))).toVar(), s = float(0).toVar(), a = float(0.5).toVar();
      for (let i = 0; i < 5; i++) { s.addAssign(a.mul(noise(cp))); cp.mulAssign(2.03); a.mulAssign(0.5); }
      const cl = smoothstep(0.45, 0.85, s).mul(smoothstep(0.02, 0.35, y));
      col.assign(mix(col, vec3(0.05, 0.03, 0.07).add(hor.mul(0.08).mul(float(1).sub(y))), cl.mul(0.85)));
      col.addAssign(vec3(0.6, 0.7, 1).mul(u(U, 'uFlash', 'float')).mul(cl.add(0.4)).mul(smoothstep(-0.1, 0.5, y)));
      return col.mul(u(U, 'uLit', 'float')).mul(Light.whiteNode());
    })();
  });
}

// the rain: streaks falling in a box round the camera, blown by the wind, as many as the storm; a parry's light catches those near it
export function rainMaterial() {
  const U = { uTime: { value: 0 }, uCam: { value: new T.Vector3() }, uWind: { value: 0 }, uAmt: { value: 0.5 }, uFlashPos: { value: new T.Vector3() }, uFlashI: { value: 0 }, uFlashCol: { value: new T.Color('#fff2dc') }, uLit: { value: 1 } };
  return make(T.LineBasicNodeMaterial, U, { transparent: true, depthWrite: false, fog: false }, (m) => {
    const P0 = attribute('position', 'vec3'), aEnd = attribute('aEnd', 'float'), t = u(U, 'uTime', 'float'), cam = u(U, 'uCam', 'vec3'), wind = u(U, 'uWind', 'float');
    const p = Fn(() => {
      const q = vec3(P0).toVar(), sp = fract(P0.x.mul(13.1)).mul(8).add(22);
      q.y.assign(mod(q.y.sub(t.mul(sp)), 30).sub(12)); q.x.addAssign(wind.mul(q.y.add(12)).mul(0.05));
      q.x.assign(mod(q.x.sub(cam.x).add(30), 60).sub(30).add(cam.x)); q.z.assign(mod(q.z.sub(cam.z).add(30), 60).sub(30).add(cam.z)); q.y.addAssign(cam.y);
      q.addAssign(vec3(wind.mul(0.03), 0.55, 0).mul(aEnd));
      return q;
    })();
    m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(p, 1));
    const vA = step(fract(P0.z.mul(7.31)), u(U, 'uAmt', 'float')).mul(aEnd.mul(0.35).add(0.25)).toVarying('rainA');
    const fd = length(p.sub(u(U, 'uFlashPos', 'vec3'))), vL = u(U, 'uFlashI', 'float').div(fd.mul(fd).mul(0.06).add(1)).toVarying('rainL');
    const lit = u(U, 'uLit', 'float'), l = clamp(vL, 0, 1);
    m.colorNode = Fn(() => { If(vA.lessThanEqual(0), () => { Discard(); }); return mix(vec3(0.72, 0.74, 0.9).mul(max(lit, 0.2)), u(U, 'uFlashCol', 'color').mul(1.6), l).mul(Light.whiteNode()); })();
    m.opacityNode = vA.mul(lit.add(l.mul(1.8)).min(1));
  });
}

export const Looks = { city: cityMaterial, flame: flameMaterial, sky: skyMaterial, rain: rainMaterial, heart: (u, H) => heartMaterials(u, H), farInk: (b, r, i) => farInkMaterial(b, r, i), haze: (u, cone) => hazeMaterial(u, cone), eyes: (...a) => manpuMaterial(...a), shaft: (U) => shaftMaterial(U) };

// the Heart (js/heart.js): the radiator sphere with its live band and its braces, the dark housing warmed from above, the projector's beam,
// and the town's emblem over it (the black hole as a picture: the shadow, the photon ring, the lensed disc, the lensed stars, a scan line).
// One set for the game, on the uniforms it drives (Heart.u)
export function heartMaterials(u, H) {
  const { Fn, If, Discard, modelViewMatrix, cameraProjectionMatrix: P, cameraPosition, positionWorld: W, normalWorld: N, positionLocal: L, modelScale, uv, asin, atan, exp, pow, fwidth, mix, max, min, clamp, smoothstep, step, sin, abs, fract, floor, dot, length, sqrt, select } = window.TSL;
  const r = (k) => reference('value', 'float', u[k]), white = Light.whiteNode(), lit = r('uLit');
  const sphere = new T.MeshBasicNodeMaterial({ fog: false });
  sphere.colorNode = Fn(() => {
    const R = H.R, lat = asin(clamp(L.y.div(R), -1, 1)).mul(R), lon = atan(L.z, L.x).mul(R);
    const b = float(1).sub(smoothstep(1.6, 2.8, abs(lat))), s = lon.div(2), w = fwidth(s), f = abs(fract(s).sub(0.5));
    const gap = mix(clamp(f.sub(0.225).div(max(w, 1e-4)).add(0.5), 0, 1), 0.55, clamp(w.mul(1.5).sub(0.5), 0, 1));
    const spill = exp(abs(lat).div(-7)), pl = fwidth(lat).add(fwidth(lon)), e = pl.mul(1.5).add(0.05);
    const seam = select(pl.greaterThan(2), float(0), float(1).sub(smoothstep(0, e, abs(fract(lat.div(7)).sub(0.5)).mul(7).sub(3.35))).add(float(1).sub(smoothstep(0, e, abs(fract(lon.div(9)).sub(0.5)).mul(9).sub(4.35)))));
    const V = cameraPosition.sub(W).normalize(), rim = pow(float(1).sub(abs(dot(N, V))), 3), hum = sin(r('uTime').mul(2.1).add(lon.mul(0.05))).mul(0.08).add(0.92);
    const c = vec3(1.7, 1.3, 0.92).mul(b).mul(gap).mul(hum).add(vec3(0.32, 0.16, 0.07).mul(b).mul(float(1).sub(gap))).add(vec3(1, 0.5, 0.2).mul(spill.mul(min(seam, 1).mul(0.05).add(0.012)).mul(hum))).add(vec3(0.035, 0.006, 0.002).mul(rim));
    return c.mul(max(lit, b.mul(0.3))).mul(white); // (a parry's dark leaves the band at 30%)
  })();
  const dark = new T.MeshBasicNodeMaterial({ fog: false });
  dark.colorNode = vec3(0.006, 0.006, 0.007).add(vec3(0.045, 0.019, 0.007).mul(exp(float(H.Y).sub(W.y.div(modelScale.y)).div(-45))).mul(lit)).mul(white);
  const beam = new T.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  { const y = uv().y, f = pow(abs(dot(N, cameraPosition.sub(W).normalize())), 1.5), b = exp(y.div(-0.025)).mul(0.5).add(0.11).add(smoothstep(0.8, 1, y).mul(0.14));
    beam.colorNode = vec3(1, 0.66, 0.34).mul(b).mul(f).mul(r('uFade')).mul(r('uCut')).mul(white); }
  const emblem = new T.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  { const Q = attribute('position', 'vec3').xy;
    emblem.vertexNode = P.mul(modelViewMatrix.mul(vec4(0, 0, 0, 1)).add(vec4(Q.mul(modelScale.x), 0, 0)));
    const h21 = (p0) => { const p = fract(p0.mul(vec2(123.34, 456.21))), q = p.add(dot(p, p.add(45.32))); return fract(q.x.mul(q.y)); };
    const vn = (p) => { const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3)); return mix(mix(h21(i), h21(i.add(vec2(1, 0))), f.x), mix(h21(i.add(vec2(0, 1))), h21(i.add(vec2(1, 1))), f.x), f.y); };
    const heat = (t) => vec3(1, smoothstep(0, 1.2, t).mul(0.55).add(0.3), smoothstep(0.6, 2, t).mul(0.8).add(0.08)).mul(t);
    const uQ = r('uQ'), t = r('uTime');
    const disc = (rr, a) => { const m = smoothstep(1.25, 1.42, rr).mul(float(1).sub(smoothstep(2.6, 3.9, rr))), sw = a.sub(t.mul(0.5).div(pow(rr, 1.5))), n0 = vn(vec2(rr.mul(7), sw.mul(5)));
      const n = select(uQ.greaterThan(0.5), n0.mul(0.6).add(vn(vec2(rr.mul(19), sw.mul(13))).mul(0.4)), n0); return m.mul(pow(float(1.42).div(rr), 1.8)).mul(n.mul(0.7).add(0.55)); };
    const q = attribute('position', 'vec3').xy.toVarying('emblemQ'), rho = length(q), edge = float(1).sub(smoothstep(3.3, 4.2, rho)), sinI = 0.085;
    const col = Fn(() => {
      If(edge.lessThanEqual(0), () => { Discard(); });
      const c = vec3(0).toVar();
      If(uQ.greaterThan(0.5).and(rho.greaterThan(1)), () => { // the lensed sky, brightened toward the Einstein ring
        const bq = q.mul(float(1).sub(float(2.3).div(rho.mul(rho)))), g = bq.mul(9), gi = floor(g), h = h21(gi), d = length(fract(g).sub(0.5).sub(vec2(h21(gi.add(7)), h21(gi.add(3))).sub(0.5).mul(0.6)));
        c.addAssign(vec3(0.75, 0.8, 1).mul(step(0.9, h)).mul(smoothstep(0.09, 0, d)).mul(0.55).mul(min(1.6, float(1.4).div(abs(rho.mul(rho).sub(2.3))).add(0.3)))); });
      const a = atan(q.y, q.x), dop = float(1).sub(q.x.div(max(rho, 1)).mul(0.3)), up = smoothstep(-0.35, 0.55, q.y.div(rho)).mul(0.5).add(0.5);
      const arc = smoothstep(1.01, 1.06, rho).mul(exp(rho.sub(1.06).mul(-2.3))).mul(up), ar = rho.sub(1.06).mul(2.2).add(1.42);
      c.addAssign(heat(arc.mul(2.3).mul(disc(clamp(ar, 1.43, 3.8), a.negate())).div(0.9).mul(pow(dop, 3))));
      const v = q.y.div(sinI), rd = length(vec2(q.x, v)), dd = float(1).sub(q.x.div(max(rd, 0.01)).mul(0.3).mul(sqrt(float(1.42).div(max(rd, 1.42)))));
      const m = disc(rd, atan(v, q.x)).mul(select(v.lessThan(0).or(rho.greaterThan(1)), float(1), float(0)));
      c.addAssign(heat(m.mul(1.5).mul(pow(dd, 3))));
      c.addAssign(vec3(1, 0.8, 0.55).mul(exp(pow(rho.sub(1.02).div(0.012), 2).negate())).mul(0.5).mul(dop.mul(0.3).add(0.7)));
      const scan = exp(pow(fract(t.mul(0.16)).mul(9).sub(4.5).sub(q.y).div(0.05), 2).negate()).mul(0.12).mul(step(0.002, max(c.r, 0)));
      const fl = vn(vec2(t.mul(7), 0)).mul(0.03).add(0.97), k = edge.mul(r('uFade')).mul(r('uCut'));
      return c.mul(fl).add(c.mul(scan)).mul(0.52).mul(k).mul(white);
    })();
    emblem.colorNode = col;
    emblem.opacityNode = float(1).sub(smoothstep(0.985, 1.005, rho)).mul(clamp(float(1).sub(disc(length(vec2(q.x, q.y.div(sinI))), atan(q.y.div(sinI), q.x)).mul(select(q.y.lessThan(0).or(rho.greaterThan(1)), float(1), float(0))).mul(2)), 0, 1)).mul(edge).mul(r('uFade')).mul(r('uCut'));
  }
  return { sphere, dark, beam, emblem };
}

// the far crowd's ink (js/cast.js CastFar): each far body a pose between two (p1, by its own weight aW) before its instance's place,
// near-black with the person's rim where its surface turns from the eye, a third as bright
export function farInkMaterial(base, rim, rimI) {
  const { mix, pow, abs, dot, positionLocal, normalWorld, cameraPosition, positionWorld } = window.TSL;
  const U = { uBase: { value: new T.Color(base) }, uRim: { value: new T.Color().copy(rim) }, uRimI: { value: rimI }, uLit: { value: 1 } };
  const m = new (class extends T.MeshBasicNodeMaterial { setupPosition(builder) { positionLocal.assign(mix(positionLocal, attribute('p1', 'vec3'), attribute('aW', 'float'))); return super.setupPosition(builder); } })({ fog: true, side: T.DoubleSide });
  m.uniforms = U; m.isOldLook = true;
  const setup = m.setup.bind(m); m.setup = (b) => { if (!m.colorNode) { const f = pow(float(1).sub(abs(dot(normalWorld, cameraPosition.sub(positionWorld).normalize()))), 3);
    m.colorNode = u(U, 'uBase', 'color').add(u(U, 'uRim', 'color').mul(f).mul(u(U, 'uRimI', 'float'))).mul(u(U, 'uLit', 'float')).mul(Light.whiteNode()); } return setup(b); };
  return m;
}

// the town's light in the air (js/town.js TownHaze): a lamp's cone from its head to the ground, a sign's haze round it, each an instance
// drawn on its back faces and marched inside, jittered per pixel; its colour per instance (hc), its strength the setting's (uK)
export function hazeMaterial(u0, cone) {
  const { Fn, If, Discard, Loop, varying, instanceIndex, buffer, inverse, cameraPosition, positionWorld, screenCoordinate, max, min, sqrt, dot, length, fract, sin, pow, exp, int } = window.TSL;
  return make(T.MeshBasicNodeMaterial, u0, { side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }, (m, obj) => {
    if (!obj || !obj.isInstancedMesh) return;
    const Mi = buffer(obj.instanceMatrix.array, 'mat4', Math.max(obj.count, 1)), id = varying(instanceIndex).setInterpolation('flat');
    const hc = attribute('hc', 'vec3').toVarying('hazeC');
    m.colorNode = Fn(() => {
      const M = window.TSL.modelWorldMatrix.mul(Mi.element(id)), I = inverse(M), ro = cameraPosition, rd0 = positionWorld.sub(ro), tF = length(rd0).toVar(), rd = rd0.div(tF);
      const c0 = M[3].xyz, ax = M[0].xyz.length(), ay = M[1].xyz.length(), az = M[2].xyz.length();
      const c = cone ? c0.sub(vec3(0, ay.mul(0.5), 0)) : c0, R = cone ? length(vec2(ax, ay.mul(0.5))) : max(ax, max(ay, az));
      const oc = ro.sub(c), b = dot(oc, rd), q = dot(oc, oc).sub(R.mul(R)), D = b.mul(b).sub(q);
      If(D.lessThanEqual(0), () => { Discard(); });
      const tN = max(0, b.negate().sub(sqrt(D))); tF.assign(min(tF, b.negate().add(sqrt(D))));
      If(tF.lessThanEqual(tN), () => { Discard(); });
      const j = fract(sin(dot(screenCoordinate.xy, vec2(12.9898, 78.233))).mul(43758.5453)), dt = tF.sub(tN).div(10), acc = float(0).toVar();
      Loop(10, ({ i }) => {
        const p = I.mul(vec4(ro.add(rd.mul(tN.add(float(i).add(j).mul(dt)))), 1)).xyz;
        if (cone) { const hh = p.y.negate(), on = hh.greaterThan(0).and(hh.lessThan(1)), rr = length(p.xz).div(max(hh, 0.001));
          acc.addAssign(on.select(pow(max(0, float(1).sub(rr)), 1.6).mul(pow(float(1).sub(hh), 1.8)).mul(exp(hh.mul(-4)).mul(0.5).add(0.5)), float(0))); }
        else { const d2 = dot(p, p), f = float(1).sub(d2); acc.addAssign(d2.lessThan(1).select(f.mul(f), float(0))); }
      });
      return hc.mul(acc).mul(dt).mul(u(u0, 'uK', 'float')).mul(Light.whiteNode());
    })();
  });
}

// the eyes' comic shapes (js/manpu.js): each a distance field in the eye's own frame, drawn as light on the eye's patch for one beat
export function manpuMaterial(U, params) {
  const { Fn, If, abs, max, min, clamp, dot, length, sqrt, sign, sin, cos, atan, fract, step, smoothstep, fwidth, mat2, select } = window.TSL;
  return make(T.MeshBasicNodeMaterial, U, params, (m) => {
    if (m.colorNode) return;
    const g = (k) => u(U, k, 'float');
    const vP = uv().mul(2).sub(1).mul(1.7).div(g('uSize'));
    const seg = (p, a, b) => { const pa = p.sub(a), ba = b.sub(a), h = clamp(dot(pa, ba).div(dot(ba, ba)), 0, 1); return length(pa.sub(ba.mul(h))); };
    const arc = (p0, ap, ra) => { const p = vec2(abs(p0.x), p0.y), sc = vec2(Math.sin(ap), Math.cos(ap)); return select(sc.y.mul(p.x).greaterThan(sc.x.mul(p.y)), length(p.sub(sc.mul(ra))), abs(length(p).sub(ra))); };
    const dot2 = (v) => dot(v, v);
    const heart = (p0) => { const p = vec2(abs(p0.x), p0.y); return select(p.y.add(p.x).greaterThan(1), sqrt(dot2(p.sub(vec2(0.25, 0.75)))).sub(Math.SQRT2 / 4), sqrt(min(dot2(p.sub(vec2(0, 1))), dot2(p.sub(max(p.x.add(p.y), 0).mul(0.5))))).mul(sign(p.x.sub(p.y)))); };
    const star = (p0, r, rf) => { const k1 = vec2(0.809016994375, -0.587785252292), k2 = vec2(-0.809016994375, -0.587785252292);
      let p = vec2(abs(p0.x), p0.y); p = p.sub(k1.mul(max(dot(k1, p), 0).mul(2))); p = p.sub(k2.mul(max(dot(k2, p), 0).mul(2))); p = vec2(abs(p.x), p.y.sub(r));
      const ba = vec2(0.587785252292, 0.809016994375).mul(rf).sub(vec2(0, 1)), h = clamp(dot(p, ba).div(dot(ba, ba)), 0, r); return length(p.sub(ba.mul(h))).mul(sign(p.y.mul(ba.x).sub(p.x.mul(ba.y)))); };
    const ell = (p, r) => length(p.div(r)).sub(1).mul(min(r.x, r.y));
    m.colorNode = Fn(() => {
      const t = g('uT'), pop = max(g('uPop'), 0.01), far = g('uFar').greaterThan(0.5), th = g('uTh'), s = g('uShape');
      const p = vec2(vP.x.mul(g('uSide')).add(sin(t.mul(71)).mul(g('uJit'))), vP.y).div(pop).toVar(), d = float(1e3).toVar(), hole = float(1e3).toVar();
      If(s.lessThan(0.5), () => { d.assign(select(far, min(seg(p, vec2(-0.85, -0.3), vec2(0, 0.5)), seg(p, vec2(0, 0.5), vec2(0.85, -0.3))).sub(th.mul(1.8)), arc(p.sub(vec2(0, -0.5)), 1.05, 0.88).sub(th))); })
      .ElseIf(s.lessThan(1.5), () => { d.assign(min(seg(p, vec2(0.7, 0.42), vec2(-0.5, 0)), seg(p, vec2(-0.5, 0), vec2(0.7, -0.42))).sub(th)); })
      .ElseIf(s.lessThan(2.5), () => { const r = length(p), a = atan(p.y, p.x.mul(g('uSide'))).add(t.mul(9)), sp = select(far, float(0.4), float(0.2)), w = select(far, th.mul(1.1), th.mul(0.62)), n = r.div(sp).sub(a.div(6.2831853));
        d.assign(min(max(abs(fract(n).sub(0.5)).mul(sp).sub(w), r.sub(0.8)), abs(r.sub(0.8)).sub(w))); If(far, () => { d.assign(min(d, r.sub(0.16))); }); })
      .ElseIf(s.lessThan(3.5), () => { d.assign(ell(p.sub(vec2(0, 0.02)), vec2(0.21, 0.25))); })
      .ElseIf(s.lessThan(4.5), () => { d.assign(abs(ell(p, vec2(0.66, 0.72))).sub(th.mul(0.9))); })
      .ElseIf(s.lessThan(5.5), () => { const tw = sin(t.mul(26)).mul(0.1).add(1), a = sin(t.mul(6)).mul(0.18), c = cos(a), sn = sin(a), q0 = p.div(tw), q = mat2(c, sn.negate(), sn, c).mul(q0);
        d.assign(min(star(q, 0.8, 0.45).mul(tw), length(p.sub(vec2(-0.95, 0.62))).sub(sin(t.mul(19)).mul(0.4).add(0.6).mul(0.13)))); })
      .ElseIf(s.lessThan(6.5), () => { const b = max(0, sin(t.mul(15))).mul(0.12).add(1), q = p.div(b).add(vec2(0, 0.66)).div(1.32); d.assign(heart(q).mul(1.32).mul(b)); })
      .ElseIf(s.lessThan(7.5).and(far), () => { const d0 = seg(p, vec2(-0.8, 0.1), vec2(0.8, 0.1)).sub(th.mul(1.6)), flow = step(0.5, fract(p.y.mul(1.6).add(t.mul(5)))).mul(0.3).add(0.7);
        d.assign(min(d0, max(abs(p.x.sub(0.15)).sub(0.2).sub(p.y.negate().mul(0.06)), max(p.y.add(0.3), float(-1.65).sub(p.y))).div(flow))); })
      .ElseIf(s.lessThan(7.5), () => { const d0 = min(seg(p, vec2(-0.75, 0.12), vec2(0.75, 0.12)), seg(p, vec2(-0.75, 0.12), vec2(-0.55, 0.3))).sub(th);
        const x0 = sin(p.y.mul(7).add(t.mul(20))).mul(0.05).add(0.05), w = p.y.negate().mul(0.08).add(0.2), flow = step(0.5, fract(p.y.mul(2.6).add(t.mul(6)))).mul(0.45).add(0.55);
        d.assign(min(d0, max(abs(p.x.sub(x0)).sub(w), max(p.y.add(0.12), float(-1.65).sub(p.y))).div(flow))); })
      .ElseIf(s.lessThan(8.5).and(far), () => { d.assign(max(abs(p.x).sub(0.9), abs(p.y.add(0.02).add(p.x.mul(0.06))).sub(0.15))); })
      .ElseIf(s.lessThan(8.5), () => { d.assign(min(max(ell(p.sub(vec2(0, 0.06)), vec2(0.92, 0.42)), p.y), seg(p, vec2(-0.95, 0), vec2(0.95, 0.04)).sub(th.mul(0.8)))); })
      .ElseIf(s.lessThan(9.5), () => { d.assign(min(seg(p, vec2(-0.5, -0.5), vec2(0.5, 0.5)), seg(p, vec2(-0.5, 0.5), vec2(0.5, -0.5))).sub(th)); })
      .ElseIf(s.lessThan(10.5).and(far), () => { d.assign(max(ell(p, vec2(0.62, 0.8)), length(p.sub(vec2(0.2, 0.3))).sub(0.24).negate())); })
      .ElseIf(s.lessThan(10.5), () => { hole.assign(min(length(p.sub(vec2(0.2, 0.32))).sub(0.17), length(p.sub(vec2(-0.18, -0.3))).sub(0.08))); d.assign(max(ell(p, vec2(0.6, 0.78)), hole.negate())); })
      .Else(() => { d.assign(arc(vec2(p.x, p.y.negate()).sub(vec2(0, -0.45)), 0.95, 0.85).sub(th.mul(0.8))); });
      d.mulAssign(pop);
      const aa = fwidth(d).mul(1.2).add(0.004), core = float(1).sub(smoothstep(aa.negate(), aa, d));
      const filled = abs(s.sub(3)).lessThan(0.5).or(abs(s.sub(5)).lessThan(0.5)).or(abs(s.sub(6)).lessThan(0.5)).or(abs(s.sub(10)).lessThan(0.5));
      const hot = core.mul(smoothstep(0, -0.18, d)).mul(select(filled, float(0.15), float(1)));
      return u(U, 'uCol', 'color').mul(core.mul(0.84).add(hot.mul(0.3))).mul(Light.whiteNode());
    })();
  });
}

// a light shaft (js/shafts.js): a soft cone of light from a contact, bright down its middle as you see it, fading out along it, dust
// drifting out along it. U: uCol, uA, uT, uSeed (the game's)
export function shaftMaterial(U) {
  const { abs, dot, pow, clamp, cameraPosition, positionWorld, normalWorld } = window.TSL;
  return make(T.MeshBasicNodeMaterial, U, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }, (m) => {
    if (m.colorNode) return;
    const p = uv(), t = clamp(p.y, 0, 1), face = abs(dot(normalWorld, cameraPosition.sub(positionWorld).normalize()));
    const along = pow(float(1).sub(t), 1.6).mul(smoothstep(0, 0.06, t));
    const n = (q) => { const i = floor(q), f0 = fract(q), f = f0.mul(f0).mul(f0.mul(-2).add(3)), hh = (v) => fract(sin(dot(v, vec2(127.1, 311.7))).mul(43758.5453)); return mix(mix(hh(i), hh(i.add(vec2(1, 0))), f.x), mix(hh(i.add(vec2(0, 1))), hh(i.add(vec2(1, 1))), f.x), f.y); };
    const dust = n(vec2(p.x.mul(9).add(u(U, 'uSeed', 'float')), t.mul(7).sub(u(U, 'uT', 'float').mul(2.2)))).mul(0.7).add(0.65);
    m.colorNode = u(U, 'uCol', 'color').mul(pow(face, 2.2)).mul(along).mul(dust).mul(u(U, 'uA', 'float')).mul(Light.whiteNode());
  });
}
