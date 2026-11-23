// Windows with rooms behind them (2026-11-23). A window is a flat pane, and the room behind it is worked out in the pane's shader: the
// view's ray is followed into a room the size of a real one (its walls, floor and ceiling, its back wall 3.5 to 5 m in), lit by its own
// ceiling lamp, so the room moves with parallax as the camera passes, as a real one does. Rooms lie on a grid over the whole facade
// (one every roomW along it, one a storey), so each pane shows whichever room is behind it and two panes of one room show the same room.
// Each room, from a hash of where it is: its paint, its light (warm, a cooler panel, a television's flicker, a grow lamp's magenta), how
// bright, a cabinet and a picture on its back wall, a curtain or blinds drawn part-way, now and then someone standing in it, dark against
// the light. The glass gives back a little of the street at a glancing angle. In nits, unlit by the scene (the room is its own light).
// No textures, no extra geometry: any place's windows can use it (Pod Row's, js/webgpu/podrow.js).
//   Windows.make({ kind: 'warm' | 'grow', yBase (world y of the storeys' floors), storey, roomW, nits, tint (a shop's light) }) -> material;
//   Windows.time(t)
const ALL = [];
export const Windows = {
  time(t) { for (const u of ALL) u.value = t; },
  make({ kind = 'warm', yBase = 0, storey = 3.25, roomW = 3.1, nits = 6, street = [0.9, 0.6, 0.38], tint = null } = {}) {
    const THREE = window.THREE, T = window.TSL;
    const { Fn, vec3, float, floor, fract, sin, dot, abs, min, max, mix, smoothstep, step, select, normalize, cross, positionWorld, normalWorld, cameraPosition, uniform, pow, uv, sign, length, vec2 } = T;
    // (every setting a uniform, so every window anywhere is one shader, compiled once: as constants, each kind and tint was a shader of its
    // own, half a second each on a fast PC and seconds on a Mac, 2026-11-23)
    const uY = uniform(yBase), uT = uniform(0), storeyU = uniform(storey), W = uniform(roomW), uNits = uniform(nits), uGrow = uniform(kind === 'grow' ? 1 : 0), uTint = uniform(new THREE.Vector3(...(tint || [1, 1, 1]))), uTintK = uniform(tint ? 0.7 : 0), uStreet = uniform(new THREE.Vector3(...street)); ALL.push(uT);
    const hash = (p) => fract(sin(dot(p, vec3(127.1, 311.7, 74.7))).mul(43758.5453));
    const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.FrontSide });
    m.colorNode = Fn(() => {
      // the pane's frame: out of the facade (N), along it (tg), up; the view's ray in those terms
      const N = normalize(normalWorld), into = N.negate(), tg = normalize(cross(vec3(0, 1, 0), N)), p = positionWorld, r = normalize(p.sub(cameraPosition));
      const u = dot(p, tg), v = p.y.sub(uY), ru = dot(r, tg), rv = r.y, rw = max(dot(r, into), 0.04);
      const cu = floor(u.div(W)).toVar(), cv = floor(v.div(storeyU)).toVar(), seed = vec3(cu, cv, select(abs(N.x).greaterThan(abs(N.z)), sign(N.x), sign(N.z).mul(3))); // (which way the facade faces: the main axis's sign only, the other's is noise)
      const s1 = hash(seed).toVar(), s2 = hash(seed.add(17.1)).toVar(), s3 = hash(seed.add(31.7)).toVar(), s4 = hash(seed.add(5.3)).toVar(), s5 = hash(seed.add(47.9)).toVar();
      const lu = u.sub(cu.mul(W)).toVar(), lv = v.sub(cv.mul(storeyU)).clamp(0.2, 2.75).toVar(), D = s3.mul(1.5).add(3.5).toVar(); // (in the room: along it, up from its floor; its depth)
      // the first of its six faces the ray meets (side walls, floor or ceiling, the back wall)
      const tu = select(ru.greaterThan(0), W.sub(lu).div(max(ru, 1e-4)), lu.div(max(ru.negate(), 1e-4)));
      const tv = select(rv.greaterThan(0), float(2.85).sub(lv).div(max(rv, 1e-4)), lv.sub(0.1).div(max(rv.negate(), 1e-4)));
      const tw = D.div(rw), t = min(min(tu, tv), tw).toVar();
      const hu = lu.add(ru.mul(t)).toVar(), hv = lv.add(rv.mul(t)).toVar(), hw = rw.mul(t).toVar();
      const back = step(tw, min(tu, tv)), flat = step(tv, tu).mul(float(1).sub(back)), side = float(1).sub(back).sub(flat), floorHit = flat.mul(step(rv, 0));
      // its paint (cream, sage, terracotta, dusty blue, the cast's own red-brown), floor, ceiling
      const paint = mix(mix(vec3(0.72, 0.66, 0.55), vec3(0.5, 0.58, 0.48), step(0.35, s1)), mix(vec3(0.62, 0.38, 0.3), vec3(0.42, 0.48, 0.6), step(0.7, s1)), step(0.55, s1)).mul(s5.mul(0.3).add(0.75));
      const floorC = mix(vec3(0.16, 0.11, 0.08), vec3(0.3, 0.26, 0.22), s4), ceil = vec3(0.75);
      // the back wall's things: a cabinet low on it, a picture higher up, a shelf
      const cab = step(abs(hu.sub(W.mul(s2.mul(0.5).add(0.25)))), s4.mul(0.5).add(0.45)).mul(step(hv, s5.mul(0.5).add(0.7))), pic = step(abs(hu.sub(W.mul(s4.mul(0.6).add(0.2)))), 0.32).mul(step(abs(hv.sub(1.65)), 0.24)).mul(step(0.3, s2));
      const backC = mix(mix(paint, vec3(0.12, 0.09, 0.07), cab), mix(vec3(0.6, 0.35, 0.2), vec3(0.25, 0.4, 0.55), s3), pic.mul(float(1).sub(cab)));
      const alb = mix(mix(mix(paint.mul(0.88), ceil, flat.mul(float(1).sub(floorHit))), floorC, floorHit), backC, back).mul(mix(float(1), float(0.82), side));
      // its light: a lamp under the middle of its ceiling, falling off with distance; its colour and brightness the room's own
      const lamp = vec3(W.mul(0.5), 2.55, D.mul(0.45)), dl = vec3(hu, hv, hw).sub(lamp), e = float(2.2).div(dot(dl, dl).add(0.9));
      const tv0 = step(s2, 0.07), flick = sin(uT.mul(13.1).add(s1.mul(40))).mul(sin(uT.mul(5.3).add(s4.mul(17)))).mul(0.25).add(0.75);
      const warmC = mix(mix(vec3(1, 0.62, 0.3), vec3(1, 0.74, 0.48), step(0.6, s4)), vec3(0.78, 0.85, 1), step(0.9, s4));
      const col = mix(mix(mix(warmC, vec3(0.42, 0.6, 1).mul(flick), tv0), mix(vec3(0.95, 0.25, 0.65), vec3(0.62, 0.28, 0.95), step(0.6, s4)), uGrow), mix(warmC, vec3(uTint), 0.7), uTintK).toVar(); // (a grow lamp's; a shop's light, its sign's colour)
      const bright = s5.mul(0.9).add(0.45).mul(select(tv0.greaterThan(0.5), float(0.5), float(1)));
      const glow = smoothstep(0.9, 0.0, length(vec2(hu.sub(lamp.x), hw.sub(lamp.z)))).mul(flat).mul(float(1).sub(floorHit)).mul(3); // (the lamp's shade, bright on the ceiling)
      const room = alb.mul(col).mul(e.add(glow)).mul(bright).toVar();
      // someone standing in it (a room in four), dark against the light, swaying a little
      const wp = s4.mul(1.6).add(1.1), tp = wp.div(rw), pu = lu.add(ru.mul(tp)), pv = lv.add(rv.mul(tp)), pc = W.mul(s1.mul(0.5).add(0.25)).add(sin(uT.mul(0.6).add(s3.mul(9))).mul(0.06));
      const body = step(abs(pu.sub(pc)), mix(float(0.13), float(0.23), smoothstep(1.45, 0.9, pv))).mul(step(pv, 1.5)).mul(step(0.1, pv)), head = step(length(vec2(pu.sub(pc), pv.sub(1.64).mul(0.85))), 0.12);
      const who = max(body, head).mul(step(0.74, s2)).mul(step(tp, t));
      room.assign(mix(room, col.mul(0.035).mul(bright), who));
      // a curtain drawn part-way from one side (lit through from the room), or blinds
      const q = uv(), c = s4.mul(0.4).add(0.12), cx = select(s1.greaterThan(0.5), q.x, float(1).sub(q.x));
      const curtain = step(cx, c).mul(step(0.45, s3)), cloth = col.mul(mix(vec3(1, 0.93, 0.82), vec3(0.85, 0.55, 0.5), step(0.75, s5))).mul(sin(q.x.mul(46)).mul(0.12).add(0.62)).mul(bright).mul(0.8);
      const blinds = step(s3, 0.45).mul(step(0.25, s3)).mul(smoothstep(0.35, 0.65, fract(q.y.mul(13)))).mul(step(q.y, s5.mul(0.6).add(0.4)));
      room.assign(mix(mix(room, cloth, curtain), room.mul(0.25).add(col.mul(0.12).mul(bright)), blinds.mul(0.85)));
      // the glass: a little of the street at a glancing angle
      const fres = pow(float(1).sub(rw), 4).mul(0.5).add(0.03);
      return room.mul(uNits).add(vec3(uStreet).mul(fres));
    })();
    return m;
  },
};
