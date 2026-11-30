// The old world's own looks on WebGPU, written natively (2026-11-25, the user: "Port the old WebGL looks to WebGPU natively and
// faithfully"): the arcade's city (js/render.js makeCityMat: dark masses, their lit windows), its fires (js/world.js flameMat), its sky
// dome and its rain (World.skyAndWeather). The same sums as the WebGL shaders they replace, from the same uniforms the game writes each
// frame (m.uniforms.uTime and the rest), in the old picture's units (1 is white on screen) scaled by the camera's white (Light.whiteNode).
// Each builds its nodes at its first draw, so a uniform the game puts in after making it (Lit.shader's uLit) is the one read.
import * as T from 'three/webgpu';
import { Fn, reference, uniform, attribute, buffer, instanceIndex, positionWorld, positionLocal, normalWorld, modelPosition, modelScale, cameraProjectionMatrix, cameraViewMatrix, uv, vec2, vec3, vec4, float, mix, smoothstep, step, clamp, max, abs, dot, fract, floor, sin, mod, length, normalize, Discard, If, atan, time, cameraPosition, exp } from 'three/tsl';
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

// ─── The club slice (?slice=club, 2026-11-28): the Sky-Dome club and its sky, drawn to the two locked targets ──────────────────────────
// (dev/targets/club_fight_wide.jpg, club_fight_close.jpg.) Behind the switch only: every other mode keeps its club. The room is an old
// Earth-tourist dome reclaimed as a club: a geodesic frame of dark alloy over pressure glass, half-dead rings of amber lamps hung from it,
// cloth tarps and loose cables in its ribs; through the glass, Pluto as it is: a black sky full of stars (no air to scatter light), the
// water-ice uplands' ridge on the horizon, the Solar Gate's scaffold ring and the Heart's dark spire far off. The plan (js/plans/club.js)
// says where; this draws it, the same way for any dome a plan asks for.
export const SLICE = typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search);
// the slice's room light: dark, warm, a satin metal floor that takes the rings' light (roughness, metalness per palette key). (Track 6A,
// 2026-11-30: a haze in the dome's upper air again, thin and held off the fighters' height, js/webgpu/air.js height: the moving heads'
// beams and the rings catch in it; the room's cool slate fill and the rig, light.js sliceRig)
if (SLICE) Object.assign(Light.ENV.club, { ambient: 0.16, air: 0.022, airH: 20, airGlow: 0.03, airFloor: [2.4, 7.5],
  glowLux: 7, stripCd: 1.2, fillLux: 3, beamCd: 850, wellCd: 32,
  surface: { pave: [0.34, 0.7], stone: [0.5, 0.35], metal: [0.42, 0.85], dark: [0.55, 0.4], cream: [0.4, 0.5] } });

// the slice's light budget (2026-11-28, slice-perf.json: 78 point lights, every lit pixel paying for each). (Track 6A, 2026-11-30: the first
// budget kept the six strongest and the lamps of reach 4.2 m or less, but a lamp's reach is its glow's radius times 1.4, light.js, so every
// lounge lamp (5.3 m), the bar's four, the DJ's and half the rings' were dropped and the room went flat.) Now by what each light is (the
// plan names them, js/plans/club.js tag): the bar's and the DJ's first, the rings', the back bar's and the balcony's, the lounge's lamps;
// the lit strips' lights are never made (light.js), the rig's spots and the floor's wells are the slice's own and always kept
if (SLICE) { const place = Light.place; Light.place = function (TA, L, W) { const r = place.apply(this, arguments); if (L && L.id === 'club') {
  const RANK = { bar: 0, dj: 0, ring: 1, backbar: 2, mezz: 2, lounge: 3 }, CAP = 30;
  const pts = this.lights.filter((e) => e.light.isPointLight && !e.slice), keep = new Set();
  for (const e of pts.filter((q) => q.tag in RANK).sort((a, b) => RANK[a.tag] - RANK[b.tag] || b.light.intensity - a.light.intensity)) if (keep.size < CAP) keep.add(e);
  this.lights = this.lights.filter((e) => !e.light.isPointLight || e.slice || keep.has(e)); for (const e of pts) if (!keep.has(e)) e.light.removeFromParent();
  this.budget = { points: keep.size + this.lights.filter((e) => e.slice && e.light.isPointLight).length, spots: this.lights.filter((e) => e.light.isSpotLight).length, shadowed: this.lights.filter((e) => e.light.castShadow).length }; }
  return r; }; }

const hash1 = (n) => fract(sin(n.mul(91.3458)).mul(47453.5453));
const hash3 = (p) => fract(sin(dot(p, vec3(127.1, 311.7, 74.7))).mul(43758.5453));
const litNow = () => uniform(1).onFrameUpdate(() => (typeof FX !== 'undefined' ? FX.lit : 1)); // (a parry's lights-out takes them too)
// the music's beat as the room's lights breathe with it (Track 6A: js/clublights.js keeps the clock, Light.sliceBeat; 1 on the beat, falling)
const beatNow = () => uniform(0).onFrameUpdate(() => (Light.sliceBeat ? Light.sliceBeat.pulse : 0));

// a unit cylinder's instances along segments [[a, b, radius]]: one draw for every rib, cable and strut
function struts(list, material, sides = 6) {
  const g = new T.CylinderGeometry(1, 1, 1, sides, 1, false), m = new T.InstancedMesh(g, material, list.length), up = new T.Vector3(0, 1, 0);
  const A = new T.Vector3(), B = new T.Vector3(), d = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), M = new T.Matrix4();
  list.forEach(([a, b, r], i) => { A.fromArray(a); B.fromArray(b); d.subVectors(B, A); const L = d.length(); q.setFromUnitVectors(up, d.normalize()); s.set(r, L, r); M.compose(A.add(B).multiplyScalar(0.5), q, s); m.setMatrixAt(i, M); });
  m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; return m;
}

// geometries of the same attributes in one buffer: one draw
function merge(list) {
  const out = new T.BufferGeometry(), names = Object.keys(list[0].attributes);
  for (const n of names) { const s = list[0].attributes[n].itemSize, arr = new Float32Array(list.reduce((a, g) => a + g.attributes[n].count * s, 0)); let at = 0; for (const g of list) { arr.set(g.attributes[n].array, at); at += g.attributes[n].array.length; } out.setAttribute(n, new T.BufferAttribute(arr, s)); }
  const idx = []; let base = 0; for (const g of list) { const I = g.index.array; for (let i = 0; i < I.length; i++) idx.push(I[i] + base); base += g.attributes.position.count; }
  out.setIndex(idx); return out;
}

// o: { R: radius, crown: the glass's height over its foot, foot: the footing's top, rings: [[radius, y]], tarps, cables, sky: the
// backdrop's marks (plutoSky) }. Returns { group, domeY(r) } (the glass's height at a radius)
export function skyDome(o) {
  const G = new T.Group(); G.name = 'skyDome'; const R = o.R, crown = o.crown, foot = o.foot, white = Light.whiteNode(), lit = litNow();
  const domeY = (r) => foot + crown * Math.sqrt(Math.max(0, 1 - (r / R) ** 2));
  const on = (d) => [d.x * R, foot + Math.max(0, d.y) * crown, d.z * R];
  const metal = new T.MeshStandardNodeMaterial({ color: '#2b2824', roughness: 0.45, metalness: 0.85 });
  // the glass: you see the sky through it; its sheen only where you look along it
  { const g = new T.SphereGeometry(1, 96, 32, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(R, crown, R); g.translate(0, foot, 0);
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false });
    const V = cameraPosition.sub(positionWorld).normalize(), fr = float(1).sub(abs(dot(normalWorld, V))).pow(4);
    m.colorNode = vec3(0.32, 0.4, 0.55).mul(fr.mul(0.05).add(0.004)).mul(white); const glass = new T.Mesh(g, m); glass.renderOrder = 5; G.add(glass); }
  // the frame: a geodesic sphere's edges over the glass (an icosahedron cut four times) and its foot ring
  const ribs = [];
  { const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, seen = new Set(), key = (v) => v.toArray().map((x) => x.toFixed(3)).join(',');
    const a = new T.Vector3(), b = new T.Vector3();
    for (let t = 0; t < p.count; t += 3) for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
      a.fromBufferAttribute(p, t + i); b.fromBufferAttribute(p, t + j); if (a.y < -0.01 || b.y < -0.01) continue;
      const k = [key(a), key(b)].sort().join('|'); if (seen.has(k)) continue; seen.add(k); ribs.push([on(a), on(b), 0.085]); }
    for (let i = 0; i < 48; i++) { const t0 = i / 48 * Math.PI * 2, t1 = (i + 1) / 48 * Math.PI * 2; ribs.push([[Math.cos(t0) * R, foot, Math.sin(t0) * R], [Math.cos(t1) * R, foot, Math.sin(t1) * R], 0.22]); }
  }
  // the lamp rings: each a dark housing and its tube, hung on four cables from the frame; a third of the tube dead, some of it flickering
  const lamps = new T.MeshBasicNodeMaterial({ fog: false });
  { const L = positionLocal, ring = attribute('aRing', 'float'), ang = atan(L.z, L.x).add(Math.PI), N = 22, u = ang.div(Math.PI * 2).mul(N), seg = floor(u);
    const h = hash1(seg.add(ring.mul(37.1))), dead = step(h, 0.3), flick = step(0.8, h), t = time;
    const f = step(0.35, sin(t.mul(h.mul(17).add(9)).add(h.mul(40))).mul(sin(t.mul(h.mul(5).add(2.3)))).add(0.5)).mul(0.85).add(0.15);
    const gap = smoothstep(0, 0.05, fract(u)).mul(smoothstep(1, 0.95, fract(u)));
    const k = float(1).sub(dead).mul(mix(float(1), f, flick)).mul(gap), beat = beatNow(), breathe = sin(t.mul(0.7).add(ring.mul(2.1))).mul(0.05).add(0.95); // (Track 6A: the live tubes lift a little on the beat and breathe slowly, each ring its own)
    lamps.colorNode = vec3(1, 0.56, 0.2).mul(k.mul(1.7).mul(breathe).mul(beat.mul(0.28).add(0.86)).add(0.012)).mul(lit).mul(white); }
  const tubes = [], housings = [];
  (o.rings || []).forEach(([r, y], i) => {
    const tg = new T.TorusGeometry(r, 0.05, 6, 160); tg.rotateX(-Math.PI / 2); tg.translate(0, y, 0); tg.setAttribute('aRing', new T.BufferAttribute(new Float32Array(tg.attributes.position.count).fill(i), 1)); tubes.push(tg);
    const hg = new T.TorusGeometry(r, 0.18, 5, 120); hg.rotateX(-Math.PI / 2); hg.translate(0, y + 0.2, 0); housings.push(hg);
    for (let k = 0; k < 4; k++) { const a = (k + 0.5 + i * 0.3) / 4 * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; ribs.push([[x, y + 0.3, z], [x, domeY(r), z], 0.03]); }
  });
  if (tubes.length) {
    // (positionLocal of the merged rings is world-like: the angle is round the dome's axis, the same for each ring)
    const m = new T.Mesh(merge(tubes), lamps); m.frustumCulled = false; G.add(m);
    const h = new T.Mesh(merge(housings.map((g) => { g.deleteAttribute('uv'); return g; })), metal); h.receiveShadow = true; h.frustumCulled = false; G.add(h);
  }
  // loose cables between the ribs, sagging (catenaries as ten struts each), and the cloth tarps slung under the frame
  { let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let c = 0; c < (o.cables || 10); c++) {
      const a0 = rnd() * Math.PI * 2, a1 = a0 + 0.5 + rnd() * 1.2, r0 = 10 + rnd() * 12, r1 = 10 + rnd() * 12, sag = 2.5 + rnd() * 4, rad = c % 3 === 0 ? 0.06 : 0.035;
      const P = (u) => { const a = a0 + (a1 - a0) * u, r = r0 + (r1 - r0) * u; return [Math.cos(a) * r, domeY(r) - 0.3 - sag * Math.sin(Math.PI * u), Math.sin(a) * r]; };
      for (let i = 0; i < 10; i++) ribs.push([P(i / 10), P((i + 1) / 10), rad]);
    }
    const cloth = new T.MeshStandardNodeMaterial({ color: '#302b25', roughness: 0.96, metalness: 0, side: T.DoubleSide });
    cloth.colorNode = vec3(0.055, 0.048, 0.042).mul(hash3(floor(positionWorld.mul(1.3))).mul(0.28).add(0.72));
    // Warm amber bounce caught on tarp undersides so dome canopy feels rich & deep without bright grey banners blocking the Solar Gate
    cloth.emissiveNode = vec3(1, 0.5, 0.2).mul(max(normalWorld.y.negate(), 0).pow(1.4).mul(0.88).add(0.12)).mul(smoothstep(22, 6, positionWorld.y).mul(0.042).add(0.004)).mul(lit).mul(white);
    const gateAzRad = o.sky && o.sky.gate ? o.sky.gate[0] * Math.PI / 180 : null;
    for (let i = 0; i < (o.tarps || 7); i++) {
      let a = rnd() * Math.PI * 2;
      const r = 13 + rnd() * 9, w = 5 + rnd() * 4, d = 3 + rnd() * 2.5;
      if (gateAzRad != null) {
        // Keep the Solar Gate azimuth clear of low hanging tarps so its glowing ring reads cleanly against the stars
        const azFromN = Math.atan2(Math.cos(a), -Math.sin(a));
        const diff = Math.atan2(Math.sin(azFromN - gateAzRad), Math.cos(azFromN - gateAzRad));
        if (Math.abs(diff) < 0.38) a += (diff >= 0 ? 0.55 : -0.55);
      }
      const g = new T.PlaneGeometry(w, d, 12, 8), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const u = p.getX(k) / w + 0.5, v = p.getY(k) / d + 0.5; p.setZ(k, -(0.9 + rnd() * 0.15) * Math.sin(Math.PI * u) * (0.6 + 0.4 * Math.sin(Math.PI * v)) - 0.08 * Math.sin(u * 23 + v * 7)); }
      g.computeVertexNormals();
      const t = new T.Mesh(g, cloth), x = Math.cos(a) * r, z = Math.sin(a) * r; t.position.set(x, domeY(r + 1.5) - 1.4, z);
      t.lookAt(0, domeY(0) + 30, 0); t.rotateZ(rnd() * 0.6 - 0.3); t.receiveShadow = true; G.add(t);
    }
    // (wave 3, 2026-11-28, the user: "The Club and the outside world are bare"): the lower ribs' patches, cloth hung inside the glass where
    // panes were lost or crazed, darker and paler patches sewn on (a tone per patch cell), all one draw
    if (o.lowTarps) { const tg = [];
      for (let i = 0; i < o.lowTarps; i++) {
        const az = (i + 0.3 + rnd() * 0.4) / o.lowTarps * Math.PI * 2; if (Math.abs(((az * 180 / Math.PI) - 180 + 540) % 360 - 180) < 14) continue; // (not over the way in)
        const w = 3.2 + rnd() * 2.6, h = 2.6 + rnd() * 2.2, rr = R - 0.55, y0 = foot + 0.4 + rnd() * 1.6, g = new T.PlaneGeometry(w, h, 8, 6), q = g.attributes.position;
        for (let k = 0; k < q.count; k++) { const u = q.getX(k) / w + 0.5, v = q.getY(k) / h + 0.5; q.setZ(k, 0.25 * Math.sin(Math.PI * u) * (1 - v) + 0.05 * Math.sin(u * 19 + v * 5)); }
        const m4 = new T.Matrix4().makeRotationY(Math.PI / 2 - az); m4.setPosition(Math.cos(az) * rr, y0 + h / 2, Math.sin(az) * rr); g.applyMatrix4(m4); g.deleteAttribute('uv'); tg.push(g); }
      if (tg.length) { const patch = new T.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0, side: T.DoubleSide }); patch.colorNode = vec3(0.07, 0.06, 0.05).mul(hash3(floor(positionWorld.mul(0.9))).mul(0.4).add(0.6)); patch.emissiveNode = cloth.emissiveNode; // (Track 6A: the patches on the glass darker still: upright, they took the room's cool fill full on and read as pale boards)
        const m = new T.Mesh(merge(tg), patch); m.receiveShadow = true; G.add(m); } }
    // the scaffolds: [azimuth°, bays], tube towers against the glass's foot, a ledger every metre and a half, braced, planks on two lifts,
    // as the locals left them after patching the panes (the tubes into the ribs' draw, the planks one more)
    if (o.scaffold) { const planks = [];
      for (const [deg, bays] of o.scaffold) {
        const a0 = deg * Math.PI / 180, bw = 2.2, H = 7.4, n = bays + 1, rIn = R - 1.9, rOut = R - 0.7;
        const P = (j, r, y) => { const a = a0 + (j - bays / 2) * bw / r; return [Math.sin(a) * r, y, -Math.cos(a) * r]; };
        for (let j = 0; j < n; j++) for (const r of [rIn, rOut]) ribs.push([P(j, r, 0), P(j, r, Math.min(H, domeY(r) - 0.3)), 0.035]);
        for (let y = 1.5; y < H; y += 1.5) for (let j = 0; j < bays; j++) { for (const r of [rIn, rOut]) ribs.push([P(j, r, y), P(j + 1, r, y), 0.028]); ribs.push([P(j, rIn, y), P(j, rOut, y), 0.025]); }
        for (let j = 0; j < bays; j++) for (let y = 0; y < H - 1.5; y += 1.5) ribs.push([P(j + ((y / 1.5) % 2), rIn, y), P(j + 1 - ((y / 1.5) % 2), rIn, y + 1.5), 0.022]);
        for (const y of [3, 6]) for (let j = 0; j < bays; j++) { const [x0, , z0] = P(j + 0.5, (rIn + rOut) / 2, y), b = new T.BoxGeometry(bw - 0.1, 0.06, rOut - rIn + 0.2); b.applyMatrix4(new T.Matrix4().makeRotationY(-a0 - (j + 0.5 - bays / 2) * bw / ((rIn + rOut) / 2)).setPosition(x0, y + 0.06, z0)); b.deleteAttribute('uv'); planks.push(b); }
      }
      if (planks.length) { const m = new T.Mesh(merge(planks), metal); m.receiveShadow = true; G.add(m); } }
  }
  G.add(struts(ribs, metal));
  if (o.sky) G.add(plutoSky(o.sky, R));
  return { group: G, domeY };
}

// Pluto from the uplands at Sputnik Planitia's western shore: a black sky (no air to light it) and its stars; the ice ridge on the horizon,
// the plain before it; the Solar Gate's scaffold ring hung over the ridge and the Heart's spire, dark, far off.
// k: { gate: [azimuth°, dist, height, radius], spire: [azimuth°, dist, height] } (azimuth from north, -z, toward east, +x)
function plutoSky(k, R) {
  const G = new T.Group(), white = Light.whiteNode(), az = (deg, d, y = 0) => { const a = deg * Math.PI / 180; return new T.Vector3(Math.sin(a) * d, y, -Math.cos(a) * d); };
  // the sky: stars at three scales, the bright ones sparse, the faint ones thick along the Milky Way's band
  { const m = new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false, fog: false }), D = normalize(positionLocal);
    const star = (scale, p, rad, b) => { const q = D.mul(scale), c = floor(q), h = hash3(c), off = vec3(hash3(c.add(7.1)), hash3(c.add(3.7)), hash3(c.add(1.3))).mul(0.6).add(0.2), d = length(q.sub(c).sub(off));
      return step(1 - p, h).mul(smoothstep(rad, 0, d)).mul(hash3(c.add(9.9)).mul(b).add(b * 0.3)); };
    const band = smoothstep(0.32, 0, abs(dot(D, vec3(0.36, 0.55, -0.75).normalize()))), dust = hash3(floor(D.mul(900))).mul(0.5).add(0.5);
    const s = star(160, 0.018, 0.22, 1.6).add(star(420, 0.05, 0.28, 0.45)).add(star(900, 0.12, 0.3, 0.12).mul(band.mul(2).add(0.4)));
    m.colorNode = vec3(0.85, 0.9, 1).mul(s).add(vec3(0.5, 0.55, 0.7).mul(band.mul(dust).mul(0.012))).mul(smoothstep(-0.02, 0.06, D.y)).mul(white);
    const sky = new T.Mesh(new T.SphereGeometry(1000, 48, 24), m); sky.renderOrder = -10; sky.frustumCulled = false; G.add(sky); }
  // the plain: water ice, dark near, a little paler far off, out under the crags
  { const g = new T.RingGeometry(R + 1, 650, 96, 1); g.rotateX(-Math.PI / 2); const m = new T.MeshBasicNodeMaterial({ fog: false });
    m.colorNode = vec3(0.016, 0.018, 0.024).mul(smoothstep(30, 420, length(positionWorld.xz)).mul(1.2).add(0.4)).mul(white); const p = new T.Mesh(g, m); p.position.y = -0.04; G.add(p); } // (Track 6A: darker; seen from the balcony it read as a pale grey field)
  G.add(crags(k));
  // the Solar Gate: an industrial ring of truss (the slice's second pass, after review: a thin lit hoop and a crosshair read as a gunsight):
  // two chords a little apart, laced between with diagonals, dark iron lit warm along its edge, a node lit at each of its twelve joints and
  // a few dead; one draw for the lacing
  if (k.gate) { const [a, d, y, r] = k.gate, g = new T.Group(), lit2 = new T.MeshBasicNodeMaterial({ fog: false }); lit2.colorNode = vec3(1, 0.7, 0.36).mul(1.15).mul(white);
    const iron = new T.MeshBasicNodeMaterial({ fog: false }); iron.colorNode = vec3(0.5, 0.33, 0.16).mul(0.22).mul(white);
    const node = new T.MeshBasicNodeMaterial({ fog: false }); node.colorNode = vec3(1, 0.8, 0.5).mul(3).mul(white);
    const dz = r * 0.07, ri = r * 0.9;
    for (const z of [-dz, dz]) { const o = new T.Mesh(new T.TorusGeometry(r, r * 0.011, 5, 160), lit2); o.position.z = z; g.add(o); const i = new T.Mesh(new T.TorusGeometry(ri, r * 0.009, 5, 160), iron); i.position.z = z; g.add(i); }
    const lace = [], N = 72; for (let i = 0; i < N; i++) { const t0 = i / N * Math.PI * 2, t1 = (i + 1) / N * Math.PI * 2, P = (t, rr, z) => [Math.cos(t) * rr, Math.sin(t) * rr, z];
      lace.push([P(t0, r, -dz), P(t1, r, dz), r * 0.004], [P(t0, ri, dz), P(t1, ri, -dz), r * 0.004], [P(t0, r, i % 2 ? dz : -dz), P(t0, ri, i % 2 ? dz : -dz), r * 0.004]); }
    g.add(struts(lace, iron, 4));
    for (let i = 0; i < 12; i++) { if (i === 4 || i === 9) continue; const t = i / 12 * Math.PI * 2; for (const z of [-dz, dz]) { const b = new T.Mesh(new T.BoxGeometry(r * 0.05, r * 0.05, r * 0.03), node); b.position.set(Math.cos(t) * (r + ri) / 2, Math.sin(t) * (r + ri) / 2, z); b.rotation.z = t; g.add(b); } }
    g.position.copy(az(a, d, y)); g.lookAt(0, y * 0.6, 0); g.rotateY(0.45); G.add(g); }
  // the Heart: its spire, dark against the stars, a few warm lights up it and its beacon
  if (k.spire) { const [a, d, h] = k.spire, g = new T.Group(), m = new T.MeshBasicNodeMaterial({ fog: false }); m.colorNode = vec3(0.012, 0.012, 0.016).mul(white);
    const glow = new T.MeshBasicNodeMaterial({ fog: false }); glow.colorNode = vec3(1, 0.6, 0.3).mul(1.6).mul(white);
    const body = new T.Mesh(new T.CylinderGeometry(h * 0.012, h * 0.06, h, 8), m); body.position.y = h / 2; g.add(body);
    const fin = new T.Mesh(new T.CylinderGeometry(h * 0.004, h * 0.004, h * 0.3, 4), m); fin.position.y = h * 1.15; g.add(fin);
    for (const u of [0.35, 0.6, 0.82]) { const b = new T.Mesh(new T.TorusGeometry(h * (0.06 - u * 0.046), h * 0.0025, 4, 24), glow); b.rotation.x = Math.PI / 2; b.position.y = h * u; g.add(b); }
    const top = new T.Mesh(new T.SphereGeometry(h * 0.006, 8, 6), glow); top.position.y = h * 1.3; g.add(top);
    g.position.copy(az(a, d, -4)); G.add(g); }
  if (k.colony) G.add(colony(k, az));
  return G;
}

// The horizon (Track 6A, 2026-11-30, both targets' low icy shelf; the reviews: "Play-Doh mountains", a cardboard ribbon of sine humps): a
// field of nitrogen- and water-ice crags out past the plain, low (3 to 4 degrees over the eye at most, lowest behind the bar, highest under
// the Gate), every facet its own flat face (no shared normals: each triangle its own vertices), lit as Pluto lights them: the Sun a hard
// point low in the south-west, so faces turned to it are crisp cold grey-white, the rest near-black, frost only on the high faces that look
// up. Out beyond the colony's blocks and masts (they stand on the plain before it). One draw
function crags(k) {
  let sd = 2015; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const NA = 540, NR = 8, r0 = 440, r1 = 630, gateAz = (k.gate ? k.gate[0] : 20) * Math.PI / 180;
  const ridge = (a) => { let h = 0, f = 1, w = 1; for (let o = 0; o < 4; o++) { h += w * (1 - Math.abs(Math.sin(a * f * 5 + o * 1.9 + Math.sin(a * f * 2.1 + o)))); f *= 2.3; w *= 0.52; } return h / 1.9; };
  const H = [], P = [];
  for (let j = 0; j <= NR; j++) { H.push([]); P.push([]);
    for (let i = 0; i < NA; i++) {
      const u = j / NR, a = (i + (j % 2) * 0.5 + (rnd() - 0.5) * 0.55) / NA * Math.PI * 2, r = r0 + (r1 - r0) * Math.pow(u, 0.85) + (rnd() - 0.5) * 14;
      const bias = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.cos(a - gateAz), 2), back = j === NR ? 0.55 : 1; // (lower round toward the bar's side, highest under the Gate; the last row falls away behind)
      const env = j === 0 ? 0 : (8 + 58 * Math.pow(u, 1.15)) * bias * back, h = env * (0.3 + 0.7 * ridge(a)) * (0.7 + 0.6 * rnd());
      H[j].push(h); P[j].push([Math.sin(a) * r, h - 2.5, -Math.cos(a) * r]);
    } }
  const pos = [];
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
    const i1 = (i + 1) % NA, A = P[j][i], B = P[j][i1], C = P[j + 1][i], D = P[j + 1][i1];
    if (rnd() < 0.5) pos.push(...A, ...C, ...B, ...B, ...C, ...D); else pos.push(...A, ...C, ...D, ...A, ...D, ...B);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); // (unshared: each face's own normal)
  const m = new T.MeshBasicNodeMaterial({ fog: false, side: T.DoubleSide }), n = normalWorld, W = positionWorld, white = Light.whiteNode();
  const sun = vec3(-0.62, 0.32, 0.72).normalize(), lam = max(dot(n, sun), 0), hgt = smoothstep(5, 32, W.y);
  // Deep cold midnight-Pluto faceted ridges with crisp thin silver-ice crests (never pale grey paper triangles)
  const lit = lam.pow(2.4).mul(0.052).add(smoothstep(0.62, 0.94, n.y).mul(hgt).mul(0.022));
  const cold = vec3(0.66, 0.78, 0.96), dist = smoothstep(450, 640, length(W.xz));
  m.colorNode = vec3(0.0022, 0.0028, 0.0052).add(cold.mul(lit).mul(dist.mul(-0.32).add(1))).add(vec3(0.0025, 0.0034, 0.0062).mul(n.y.clamp(0, 1))).mul(white);
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'crags'; return mesh;
}

// Tombaugh beyond the glass (wave 3, 2026-11-28, the user: "the outside world [is] bare"; "a real Year 7755 colony on Pluto rather than an
// empty smooth hill"). Out on the plain toward the Heart and the Gate: the town's great dome low on the horizon round the spire's foot, a
// lit band at its seam; blocks of habitat and plant in dark alloy, a few windows lit; small domes; radio and power masts with amber beacons
// blinking slowly; the two lattice cranes that hold the Solar Gate up over the ridge; and a thin cold haze lying at the ridge's foot, frost
// lifted off the ice, so the far things sit in air. Every kind one draw; nothing lit by the room's lights
function colony(k, az) {
  const G = new T.Group(); G.name = 'tombaugh'; const white = Light.whiteNode(); let sd = 7755; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const iron = new T.MeshBasicNodeMaterial({ fog: false }), Wn = normalWorld;
  iron.colorNode = vec3(0.006, 0.0065, 0.009).add(vec3(0.026, 0.029, 0.036).mul(Wn.y.clamp(0, 1))).mul(white); // (dark alloy against the ridge's ice, its tops dusted pale with frost)
  const put = (geo, list, mat) => { const m = new T.InstancedMesh(geo, mat, list.length), M = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
    list.forEach(([p, sx, sy, sz, ry = 0], i) => { M.compose(p, Q.setFromAxisAngle(Y, ry), new T.Vector3(sx, sy, sz)); m.setMatrixAt(i, M); }); m.frustumCulled = false; G.add(m); return m; };
  // the blocks: clusters of habitat and plant on the plain, the near ones low and long, a few tall stacks among them; their lit windows
  const blocks = [], lit = [];
  const clusters = [[352, 370, 14], [12, 395, 16], [40, 360, 12], [64, 390, 9], [322, 390, 9], [108, 400, 6], [250, 400, 6]];
  for (const [deg, d, n] of clusters) for (let i = 0; i < n; i++) {
    const dd = d + (rnd() - 0.5) * 40, a = deg + (rnd() - 0.5) * 14, w = 5 + rnd() * 11, dp = 5 + rnd() * 9, tall = rnd() < 0.18, h = tall ? 16 + rnd() * 18 : 3 + rnd() * 8, p = az(a, dd, h / 2 - 2), ry = -a * Math.PI / 180 + (rnd() - 0.5) * 0.3;
    blocks.push([p, w, h, dp, ry]);
    const rows = Math.max(1, Math.floor(h / 4)); for (let r = 0; r < rows; r++) if (rnd() < 0.45) { const f = az(a, dd - dp / 2 - 0.3, 0.5 + r * 3.6); f.x += Math.cos(a * Math.PI / 180) * (rnd() - 0.5) * w * 0.7; f.z += Math.sin(a * Math.PI / 180) * (rnd() - 0.5) * w * 0.7; lit.push([f, 0.5 + rnd() * 1.4, 0.45, 0.3, ry]); }
  }
  put(new T.BoxGeometry(1, 1, 1), blocks, iron);
  const win = new T.MeshBasicNodeMaterial({ fog: false }); win.colorNode = vec3(1, 0.62, 0.3).mul(1.4).mul(white); put(new T.BoxGeometry(1, 1, 1), lit, win);
  // the small domes: pressure halls on the plain, and the town's great dome low round the Heart's spire
  const domes = []; for (let i = 0; i < 16; i++) { const a = [348, 6, 24, 52, 330][i % 5] + (rnd() - 0.5) * 18, d = 330 + rnd() * 80, r = 5 + rnd() * 8; domes.push([az(a, d, -3), r, r * (0.45 + rnd() * 0.2), r]); }
  const hemi = new T.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2); put(hemi, domes, iron);
  // (Track 6A, 2026-11-30: the town's great dome as a smooth 160 x 70 m mound under the spire is gone: it read as a white hill over the bar)
  // the masts: radio and power, thin, guyed, each with an amber beacon on top and one partway; beacons blink slowly, each to its own time
  const masts = [], beacons = [];
  for (let i = 0; i < 14; i++) { const a = [356, 18, 44, 70, 332, 100, 300][i % 7] + (rnd() - 0.5) * 16, d = 330 + rnd() * 80, h = 34 + rnd() * 60, b = az(a, d, -2);
    masts.push([[b.x, -2, b.z], [b.x, h, b.z], 0.5 + rnd() * 0.4]); for (const s of [-1, 1]) masts.push([[b.x, h * 0.7, b.z], [b.x + s * h * 0.28, -2, b.z + (rnd() - 0.5) * h * 0.3], 0.12]);
    beacons.push([new T.Vector3(b.x, h + 1, b.z), 1.4, 1.4, 1.4], [new T.Vector3(b.x, h * 0.55, b.z), 1, 1, 1]); }
  // the Gate's cranes: two lattice towers either side of the ring, up from the plain beyond the ridge, a jib from each over the ring's rim
  if (k.gate) { const [a, d, y, r] = k.gate, ar = a * Math.PI / 180, C = az(a, d, y), tx = Math.cos(ar), tz = Math.sin(ar);
    for (const side of [-1, 1]) { const bx = C.x + side * tx * (r + 16), bz = C.z + side * tz * (r + 16), top = y + r * 0.55, w = 5;
      const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [bx + (u * tx + v * Math.sin(ar)) * w / 2, bz + (u * tz - v * Math.cos(ar)) * w / 2]);
      for (const [x, z] of legs) masts.push([[x, -4, z], [x, top, z], 0.45]);
      for (let yy = -4, j = 0; yy < top - 6; yy += 7, j++) for (let q = 0; q < 4; q++) { const [x0, z0] = legs[q], [x1, z1] = legs[(q + 1) % 4]; masts.push([[x0, yy, z0], [x1, yy + 7, z1], 0.2], [[x0, yy, z0], [x1, yy, z1], 0.2]); }
      const jx = C.x + side * tx * (r * 0.75), jz = C.z + side * tz * (r * 0.75); masts.push([[bx, top, bz], [jx, top + 4, jz], 0.6], [[bx, top + 12, bz], [jx, top + 4, jz], 0.25], [[bx, top, bz], [bx, top + 12, bz], 0.45], [[jx, top + 4, jz], [jx, y + r * 0.62, jz], 0.1]);
      beacons.push([new T.Vector3(bx, top + 13, bz), 2.2, 2.2, 2.2], [new T.Vector3(jx, top + 4.5, jz), 1.6, 1.6, 1.6]); } }
  G.add(struts(masts, iron, 4));
  { const m = new T.MeshBasicNodeMaterial({ fog: false }), seed = hash1(float(instanceIndex).add(3.1)), t = time.mul(seed.mul(0.5).add(0.45)).add(seed.mul(17));
    m.colorNode = vec3(1, 0.55, 0.2).mul(step(0.35, fract(t)).mul(2.6).add(0.25)).mul(white); put(new T.SphereGeometry(0.6, 8, 6), beacons, m); }
  // (Track 6A: the frost haze, an additive cylinder at the ridge's foot, is gone: it cut the ridge's tops off from their feet; the crags carry
  // their own cold air, crags())
  return G;
}

// The bowl: a round dance floor sunk into the room. Its plates dark metal, wet and scuffed, a shade apart each, amber light let into its seams
// in rings; the step down round it and its lit lip; the terrace round it out to the glass. o: { r: the floor's radius, depth, R: the
// terrace's outer radius, rings, bar, pools }
// (Track 6A, 2026-11-30: lit now, a standard metal the room's lights land on: the rings', the bar's, the rig's sweeping spots with their
// shadows, the fight's flashes, the room's probe in its reflections. Before it was drawn unlit (2026-11-28, so no light had to reach it), and
// nothing in the room could fall on it or cast a shadow across it.) Its gloss from layered smooth noise, no cells: brushed round the floor in
// fine lines, scuffed paler and rougher where feet go, wet in a few broad puddles near a mirror. The reflections the probe can't place (the
// lamp rings overhead, the bar's lit arc: one point's view of the room is off by the room's size) still traced in the shader and added as
// light, softer than before, so the warm streaks stretch toward you along the floor; the black-clad heroes stand dark against all of it
const fbm2 = (p, oct = 3) => { let v = float(0), q = p, a = 0.5, t = 0; for (let i = 0; i < oct; i++) { v = v.add(noise(q).mul(a)); t += a; q = q.mul(2.03).add(vec2(17.13, 9.71)); a *= 0.5; } return v.div(t); };
export function danceBowl(o) {
  const G = new T.Group(); G.name = 'danceBowl'; const white = Light.whiteNode(), lit = litNow(), beat = beatNow(), y = -o.depth;
  const rings = o.rings || [], bar = o.bar;
  const reflect = (W3, gloss) => {
    const V = cameraPosition.sub(W3).normalize(), hl = max(length(V.xz), 1e-3), h = V.xz.negate().div(hl), slope = max(V.y, 0.02).div(hl);
    const fres = float(1).sub(V.y.clamp(0, 1)).pow(4).mul(0.7).add(0.3).mul(gloss);
    let ref = vec3(0);
    for (const [r, yr] of rings) { const t = float(yr).sub(W3.y).div(slope), q = W3.xz.add(h.mul(t)), w = t.mul(0.042).add(0.20), dd = length(q).sub(r).div(w);
      ref = ref.add(vec3(1, 0.56, 0.22).mul(exp(dd.mul(dd).negate())).mul(0.24)); }
    if (bar) { const b = dot(W3.xz, h), c = dot(W3.xz, W3.xz).sub(bar.r * bar.r), t = b.negate().add(max(b.mul(b).sub(c), 0).sqrt()), q = W3.xz.add(h.mul(t)), hy = W3.y.add(slope.mul(t)), blur = t.mul(0.085).add(0.24);
      const azm = atan(q.x, q.y.negate()), inArc = smoothstep(bar.a0 - 0.08, bar.a0 + 0.04, azm).mul(smoothstep(bar.a1 + 0.08, bar.a1 - 0.04, azm));
      const inH = smoothstep(blur.negate().sub(0.2), blur.add(0.2), hy).mul(smoothstep(blur.add(bar.h + 0.35), blur.negate().add(bar.h - 0.3), hy));
      const mezzH = smoothstep(blur.negate().add(4.0), blur.add(4.5), hy).mul(smoothstep(blur.add(5.0), blur.negate().add(4.5), hy));
      ref = ref.add(vec3(1, 0.5, 0.17).mul(inArc.mul(inH.mul(0.42).add(mezzH.mul(0.18))))); }
    return ref.mul(fres);
  };
  // the table lamps' light pooled round them (o.pools [x, z, r, k]: their own lights reach the terrace now, so only a breath of it here)
  const pools = o.pools || [];
  const spill = (W3) => { let c = float(0); for (const [x, z, r, k] of pools) { const d = length(W3.xz.sub(vec2(x, z))).div(r); c = c.add(exp(d.mul(d).negate()).mul(k)); } return vec3(1, 0.56, 0.22).mul(c.mul(0.075)); };
  const sheen = (W3, gloss) => { const V = cameraPosition.sub(W3).normalize(), graze = float(1).sub(V.y.clamp(0, 1)).pow(2.8), h = V.xz.negate().div(max(length(V.xz), 1e-3));
    const warm = bar ? smoothstep(-0.2, 0.9, dot(h, vec2(Math.sin((bar.a0 + bar.a1) / 2), -Math.cos((bar.a0 + bar.a1) / 2)))) : float(0.5);
    return mix(vec3(0.09, 0.12, 0.18), vec3(0.42, 0.22, 0.09), warm).mul(graze).mul(gloss).mul(0.19); };
  { const g = new T.CircleGeometry(o.r, 160); g.rotateX(-Math.PI / 2); g.translate(0, y + 0.002, 0);
    const m = new T.MeshStandardNodeMaterial(), W = positionWorld.xz, rr = length(W), a = atan(W.y, W.x).add(Math.PI);
    const ring = rr.div(2.2), ri = floor(ring), n = ri.mul(6).add(6), sec = a.div(Math.PI * 2).mul(n), plate = vec3(ri, floor(sec), 0);
    const px = max(length(fwidthOf(W)), 0.004), lineR = smoothstep(px.mul(1.5), 0, abs(fract(ring).sub(0.5)).sub(0.5).abs().mul(2.2)), lineA = smoothstep(px.mul(1.5), 0, abs(fract(sec).sub(0.5)).sub(0.5).abs().mul(rr.mul(Math.PI * 2).div(n)));
    const seam = max(lineR, lineA), tone = hash3(plate).mul(0.08).add(0.96);
    // the metal's wear, all smooth: brushed round the floor (fine lines across the radius), scuffs where feet go, broad wet mirror puddles
    const brush = noise(vec2(rr.mul(38), a.mul(rr).mul(0.55))).mul(0.6).add(noise(vec2(rr.mul(91), a.mul(rr).mul(1.3))).mul(0.4));
    const scuff = smoothstep(0.48, 0.78, fbm2(W.mul(0.9).add(vec2(3.1, 7.7)), 3)).mul(smoothstep(o.r, o.r * 0.25, rr).mul(0.6).add(0.4));
    const wet = smoothstep(0.44, 0.64, fbm2(W.mul(0.18).add(vec2(11.3, 2.9)), 3));
    m.colorNode = vec3(0.115, 0.118, 0.132).mul(tone).mul(scuff.mul(0.32).add(1)).mul(wet.mul(-0.32).add(1)).mul(float(1).sub(seam.mul(0.55)));
    m.metalnessNode = mix(float(0.82), float(0.48), seam);
    // Floor roughness >= 0.18 prevents 1100 cd SpotLights from drawing blinding round ping-pong balls on the deck while reflect() keeps wet streaks crisp
    m.roughnessNode = mix(float(0.22), float(0.44), scuff).mul(brush.mul(0.28).add(0.86)).mul(wet.mul(-0.34).add(1)).max(0.18);
    const gl = scuff.mul(-0.35).add(1).mul(float(1).sub(seam.mul(0.65))).mul(wet.mul(0.85).add(0.85));
    const inlay = lineR.mul(step(0.5, mod(ri, 2))).mul(step(rr, o.r - 0.6)); // (every other ring's seam carries light, a little brighter on the beat)
    m.emissiveNode = reflect(positionWorld, gl).add(sheen(positionWorld, gl)).add(spill(positionWorld)).add(vec3(1, 0.5, 0.16).mul(inlay.mul(beat.mul(0.18).add(0.82)).mul(0.9))).mul(lit).mul(white);
    const f = new T.Mesh(g, m); f.receiveShadow = true; f.name = 'bowlFloor'; G.add(f); }
  { const g = new T.CylinderGeometry(o.r, o.r, o.depth, 160, 1, true); g.translate(0, y / 2, 0); const m = new T.MeshStandardNodeMaterial({ color: '#16161a', roughness: 0.5, metalness: 0.7, side: T.DoubleSide }); const w = new T.Mesh(g, m); w.receiveShadow = true; G.add(w); }
  { const glow = new T.MeshBasicNodeMaterial({ fog: false }); glow.colorNode = vec3(1, 0.55, 0.18).mul(beat.mul(0.15).add(1.7)).mul(lit).mul(white);
    const lip = new T.TorusGeometry(o.r + 0.06, 0.022, 4, 200); lip.rotateX(-Math.PI / 2); lip.translate(0, 0.01, 0); G.add(new T.Mesh(lip, glow)); }
  { const g = new T.RingGeometry(o.r, o.R, 160, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0.004, 0);
    const m = new T.MeshStandardNodeMaterial(), W = positionWorld.xz, c = fract(W.div(3)), px = max(length(fwidthOf(W)).div(3), 0.002);
    const line = max(smoothstep(px.mul(1.5), 0, abs(c.x.sub(0.5)).sub(0.5).abs()), smoothstep(px.mul(1.5), 0, abs(c.y.sub(0.5)).sub(0.5).abs()));
    const wear = fbm2(W.mul(0.7).add(vec2(5.5, 1.3)), 3), gl = float(0.4).mul(float(1).sub(line));
    m.colorNode = vec3(0.07, 0.072, 0.08).mul(hash3(vec3(floor(W.div(3)), 1)).mul(0.16).add(0.92)).mul(wear.mul(0.3).add(0.85)).mul(float(1).sub(line.mul(0.6)));
    m.metalnessNode = float(0.7); m.roughnessNode = wear.mul(0.25).add(0.42).add(line.mul(0.3));
    m.emissiveNode = reflect(positionWorld, gl).mul(0.6).add(sheen(positionWorld, gl.mul(1.6))).add(spill(positionWorld).mul(1.5)).mul(lit).mul(white);
    const t = new T.Mesh(g, m); t.receiveShadow = true; t.name = 'terrace'; G.add(t); }
  return G;
}

// The bar's front (Track 6A, 2026-11-30, club_fight_wide.jpg's left: a counter whose front glows from inside, warm amber, not a lit strip
// on a black box): onyx-like slabs, one a piece of counter (list: [{ n: its node, x, z, ry, w, y0, y1 }]), clouded and veined, brightest at
// the foot where its light sits and again under the lip, dark at each panel's frame. Never toward white: its brightest veins well under the
// camera's white. A piece broken, its slab goes with it. One draw
export function barFront(list) {
  const N = list.length, g = new T.PlaneGeometry(1, 1), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), Y = new T.Vector3(), S = new T.Vector3(), alive = list.map(() => true);
  const m = new T.MeshBasicNodeMaterial({ fog: false }), mesh = new T.InstancedMesh(g, m, N);
  const put = (i, on) => { const f = list[i]; if (on) M.compose(Y.set(f.x, (f.y0 + f.y1) / 2, f.z), Q.setFromEuler(E.set(0, f.ry, 0)), S.set(f.w, f.y1 - f.y0, 1)); else M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); };
  list.forEach((f, i) => put(i, true));
  const watch = uniform(1).onFrameUpdate(() => { let dirty = false; for (let i = 0; i < N; i++) { const on = list[i].n.alive !== false; if (on !== alive[i]) { alive[i] = on; put(i, on); dirty = true; } } if (dirty) mesh.instanceMatrix.needsUpdate = true; return 1; });
  const white = Light.whiteNode(), lit = litNow(), beat = beatNow(), W = positionWorld, p = uv();
  const s = atan(W.x, W.z.negate()).mul(19.2), P = vec2(s.mul(0.85), W.y.mul(1.5));
  const q = P.add(vec2(fbm2(P.mul(0.6), 3), fbm2(P.mul(0.6).add(vec2(5.2, 1.7)), 3)).mul(1.8));
  const cloud = fbm2(q.mul(0.7), 3), vn = abs(fbm2(q.mul(1.25).add(vec2(2.3, 8.1)), 3).sub(0.5)), vein = smoothstep(0.045, 0.004, vn);
  const frame = smoothstep(0, 0.025, p.x).mul(smoothstep(1, 0.975, p.x)).mul(smoothstep(0, 0.05, p.y)).mul(smoothstep(1, 0.95, p.y));
  const back = exp(p.y.mul(-3.2)).mul(0.55).add(exp(float(1).sub(p.y).mul(-6)).mul(0.22)).add(0.32);
  const tint = mix(vec3(0.62, 0.2, 0.045), vec3(1, 0.5, 0.17), cloud);
  m.colorNode = tint.mul(cloud.mul(0.5).add(0.22).add(vein.mul(0.5))).mul(back).mul(frame.mul(0.88).add(0.12)).mul(beat.mul(0.08).add(0.95)).mul(watch).mul(lit).mul(white).mul(1.05);
  mesh.frustumCulled = false; mesh.name = 'barFront'; return mesh;
}
const fwidthOf = (v) => window.TSL.fwidth(v);

Object.assign(Looks, { skyDome, danceBowl, barFront, slice: SLICE });
