// Points of light and grains by the thousand, in one draw (2026-11-22, for the fall onto Tombaugh; any place can use it): each is a
// billboard with a size in metres, never drawn under a pixel or so (its light spread over what it is drawn as, so a far one dims as a
// real one would instead of vanishing or swelling), a colour in nits (cd/m², the light system's units), and how it moves:
//   kind 0  still (a window, a lamp, a star)
//   kind 1  a beacon: on for a moment each `life` seconds
//   kind 2  thrown, over and over: launched with a velocity, on its way for `life` seconds, then thrown again (dust off tracks, a vent)
//   kind 3  thrown once, at t0 (a lander's blast)
//   kind 4  a strobe: two flashes each `life` seconds
// flags: 1 glitters (an ice grain turning in the Sun), 2 falls (the place's gravity, 0.62 m/s² on Pluto's ice: a grain kicked at 5 m/s
// climbs 20 m and is in the air 16 s), 4 seen only in sunlight (lit: a function the place gives, of a point, 0 in shadow to 1)
// A thrown one's emitter can move (ux, uz m/s: a crawler's tracks). The ground's curve is applied here: a point d metres off drops
// d²/2R below the camera's level (Pluto's R, 1188 km), as everything else in a place that big must.
export function Sprites({ R = 1188000, pxMin = 1.4, lit = null, conserve = true } = {}) { // (conserve false: a star, a point at any distance)
  const list = [];
  const S = {
    list, mesh: null,
    add(x, y, z, size, col, kind = 0, v = [0, 0, 0], t0 = 0, life = 1, flags = 0, u = [0, 0]) { list.push([x, y, z, size, col[0], col[1], col[2], kind, v[0], v[1], v[2], t0, life, flags, u[0], u[1]]); return list.length - 1; },
    // a still one moved (a crawler's lights, a lander's engine), each frame
    move(i, x, y, z) { const a = this.a0; if (!a) return; a.array[i * 4] = x; a.array[i * 4 + 1] = y; a.array[i * 4 + 2] = z; a.needsUpdate = true; },
    glow(i, k) { const a = this.a1; if (!a) return; const L = list[i]; a.array[i * 4] = L[4] * k; a.array[i * 4 + 1] = L[5] * k; a.array[i * 4 + 2] = L[6] * k; a.needsUpdate = true; },
    // U: { time, cam (the camera in the group's frame), pxK (radians a pixel), g (gravity) }: TSL uniforms the place updates
    build(U) {
      const T = window.THREE, TSL = window.TSL, n = list.length;
      const { attribute, positionGeometry, uv, cameraWorldMatrix, cameraViewMatrix, cameraProjectionMatrix, modelWorldMatrix, vec3, vec4, float, Fn, select, mod, floor, fract, sin, max, length, pow, mix, smoothstep, varying, instanceIndex, step, clamp } = TSL;
      const a0 = new Float32Array(n * 4), a1 = new Float32Array(n * 4), a2 = new Float32Array(n * 4), a3 = new Float32Array(n * 4);
      list.forEach((L, i) => { a0.set([L[0], L[1], L[2], L[3]], i * 4); a1.set([L[4], L[5], L[6], L[7]], i * 4); a2.set([L[8], L[9], L[10], L[11]], i * 4); a3.set([L[12], L[13], L[14], L[15]], i * 4); });
      const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const mk = (name, arr) => { const b = new T.InstancedBufferAttribute(arr, 4); g.setAttribute(name, b); return b; };
      this.a0 = mk('a0', a0); this.a1 = mk('a1', a1); mk('a2', a2); mk('a3', a3); g.instanceCount = n;
      const A0 = attribute('a0', 'vec4'), A1 = attribute('a1', 'vec4'), A2 = attribute('a2', 'vec4'), A3 = attribute('a3', 'vec4');
      const kind = A1.w, life = A3.x.max(1e-3), fl = A3.y, t = U.time;
      const thrown = kind.greaterThan(1.5).and(kind.lessThan(3.5)), once = kind.greaterThan(2.5).and(kind.lessThan(3.5));
      const tau = select(once, t.sub(A2.w), mod(t.sub(A2.w), life)).toVar();
      const fall = mod(floor(fl.div(2)), 2), glit = mod(fl, 2), needSun = floor(fl.div(4));
      const thrownP = A0.xyz.add(vec3(A3.z, 0, A3.w).mul(t.sub(tau))).add(A2.xyz.mul(tau)).add(vec3(0, U.g.mul(-0.5).mul(fall), 0).mul(tau.mul(tau)));
      const p0 = select(thrown, thrownP, A0.xyz).toVar();
      const d2 = p0.xz.sub(U.cam.xz), drop = d2.dot(d2).div(2 * R);
      const p = vec3(p0.x, p0.y.sub(drop), p0.z).toVar();
      const dist = length(p.sub(U.cam)), size = A0.w, drawn = max(size, U.pxK.mul(dist).mul(pxMin)), keep = conserve ? size.div(drawn).pow(2) : float(1);
      // how much of it is on: a thrown one fades in and out of its flight, a beacon blinks
      const ph = fract(t.add(A2.w).div(life));
      const on = select(thrown, select(once, step(0, tau).mul(smoothstep(life, life.mul(0.6), tau)), smoothstep(0, life.mul(0.06), tau).mul(smoothstep(life, life.mul(0.75), tau))),
        select(kind.greaterThan(0.5).and(kind.lessThan(1.5)), step(ph, 0.14), select(kind.greaterThan(3.5), step(ph, 0.04).add(step(0.12, ph).mul(step(ph, 0.16))), float(1))));
      const hsh = fract(sin(float(instanceIndex).mul(12.9898).add(floor(t.mul(14)).mul(78.233))).mul(43758.5453));
      const glitter = mix(float(1), mix(0.3, 1, hsh).add(pow(hsh, 14).mul(9)), glit);
      const sun = lit ? mix(float(1), lit(p0), needSun) : float(1);
      const col = varying(A1.xyz.mul(on.mul(keep).mul(glitter).mul(sun)));
      const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending });
      m.vertexNode = Fn(() => {
        const w = modelWorldMatrix.mul(vec4(p, 1)).xyz, q = positionGeometry.xy.mul(drawn);
        const wp = w.add(cameraWorldMatrix.element(0).xyz.mul(q.x)).add(cameraWorldMatrix.element(1).xyz.mul(q.y));
        return cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(wp, 1)));
      })();
      const r = length(uv().sub(0.5)).mul(2), shape = clamp(float(1).sub(r.mul(r)), 0, 1).pow(2).mul(2); // (the shape's integral about a disc's of the same size)
      m.colorNode = col.mul(shape); m.opacityNode = shape;
      const mesh = this.mesh = new T.Mesh(g, m); mesh.frustumCulled = false; return mesh;
    },
  };
  return S;
}
