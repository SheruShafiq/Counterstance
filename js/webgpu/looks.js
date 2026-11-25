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

export const Looks = { city: cityMaterial, flame: flameMaterial, sky: skyMaterial, rain: rainMaterial };
