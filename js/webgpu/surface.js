// Surfaces with material to them (2026-11-23): the places' palette as real materials, not flat colour. The user, of the Riggers' Yard:
// "everything is gray with next to no texture or material work ... it's just a sad look". A place that asks for it (Light.ENV[place].detail)
// gets its surfaces from here: each a physical material whose colour, roughness and relief vary over the world as the real thing does, worked
// out in the shader from where it is (no textures to load, no seams, the same at any size): concrete's mottling and the grime that climbs a
// wall from the ground, plates' wear, painted steel's scuffs down to the metal, hazard stripes, the red-and-white bands tall masts are
// painted in. Any place can use it; any palette key it doesn't know is a plain material, as before.
const KIND = {
  stone: 'concrete', pave: 'plate', cream: 'concrete', dark: 'concrete', concrete: 'concrete', plate: 'plate',
  metal: 'steel', copper: 'paint', cont_blue: 'container', cont_orange: 'container', cont_green: 'container', cont_white: 'container', reel: 'paint', paint: 'paint', yellow: 'paint', teal: 'paint', hazard: 'hazard', bands: 'bands',
};

export const Surface = {
  has(key) { return !!KIND[key]; },
  make(key, color, rough, metal) {
    const THREE = window.THREE, T = window.TSL, { positionWorld: P, normalWorld: N, mx_noise_float: noise, vec3, float, mix, smoothstep, fract, abs, step, clamp, dot } = T;
    const kind = KIND[key], base = new THREE.Color(color);
    const fbm = (p, f) => noise(p.mul(f)).mul(0.5).add(noise(p.mul(f * 2.7)).mul(0.3)).add(noise(p.mul(f * 7.3)).mul(0.2)); // (-1..1-ish)
    const far = T.smoothstep(0.015, 0.06, T.length(T.fwidth(P))).oneMinus(); // (fine grain fades out where a pixel covers more than it: speckle otherwise)
    const big = fbm(P, 0.35), fine = noise(P.mul(9)).mul(far), grime = smoothstep(0, 1.6, P.y).mul(0.4).add(0.6); // (darker where the ground's dirt splashes)
    const up = smoothstep(0.6, 0.95, N.y); // (a top face: worn by feet)
    let col = vec3(base.r, base.g, base.b), r = float(rough);
    let corrugate = float(0); let m = new THREE.MeshStandardNodeMaterial({ color: base, roughness: rough, metalness: metal });
    if (kind === 'concrete') { // mottled, a little darker in its pores, dirtier near the ground
      col = col.mul(big.mul(0.22).add(1)).mul(fine.mul(0.06).add(1)).mul(grime); r = r.add(big.mul(0.1));
    } else if (kind === 'plate') { // composite floor plates: tone shifts plate to plate, scuffed lighter where walked, dark seams of grime
      const scuff = smoothstep(0.1, 0.7, fbm(P, 0.9)).mul(up);
      col = col.mul(big.mul(0.16).add(1)).mul(mix(float(1), float(1.25), scuff)).mul(fine.mul(0.05).add(1)); r = r.add(scuff.mul(-0.15));
    } else if (kind === 'steel') { // bare steel: rolled, streaked, its roughness patchy
      const streak = noise(P.mul(vec3(1.5, 22, 1.5)));
      col = col.mul(streak.mul(0.08).add(big.mul(0.1)).add(1)).mul(grime); r = clamp(r.add(streak.mul(0.12)).add(big.mul(0.1)), 0.15, 1);
    } else if (kind === 'container') { // a shipping container: corrugated sides, sun-faded paint, rust weeping from the seams and the bottom rail
      const u = mix(P.x, P.z, abs(N.x)), ridge = T.sin(u.mul(21)), rust = smoothstep(0.45, 0.8, fbm(P, 1.3).add(smoothstep(0.7, 0, T.fract(P.y.div(2.6))).mul(0.4)));
      col = mix(col.mul(big.mul(0.12).add(1)).mul(ridge.mul(0.07).add(0.97)), vec3(0.2, 0.08, 0.035), rust.mul(0.7)).mul(grime); r = mix(r, float(0.8), rust);
      m.metalness = 0.3; corrugate = ridge.mul(0.012).mul(float(1).sub(up));
    } else if (kind === 'paint') { // painted steel: its colour, scuffed through to dark steel at the knocks and near the ground
      const wear = smoothstep(0.55, 0.75, fbm(P, 1.6).add(smoothstep(0.8, 0, P.y).mul(0.35)));
      col = mix(col.mul(big.mul(0.08).add(1)), vec3(0.09, 0.09, 0.1), wear).mul(grime); r = mix(r, float(0.35), wear);
      m.metalness = 0.15;
    } else if (kind === 'hazard') { // yellow and black at 45 degrees, 20 cm a stripe, worn
      const s = step(0.5, fract(P.x.add(P.y).add(P.z).mul(2.5))), wear = smoothstep(0.5, 0.8, fbm(P, 2.2));
      col = mix(mix(vec3(0.62, 0.42, 0.02), vec3(0.025, 0.025, 0.028), s), vec3(0.08, 0.08, 0.09), wear.mul(0.6)).mul(grime);
    } else if (kind === 'bands') { // a tall mast's red and white bands, 1/7 of its height each (as obstruction marking asks), weathered
      const s = step(0.5, fract(P.y.div(7))), weather = big.mul(0.1).add(1);
      col = mix(vec3(0.6, 0.06, 0.025), vec3(0.72, 0.72, 0.7), s).mul(weather);
    }
    m.colorNode = col; m.roughnessNode = r;
    // relief: the surface's own grain, a breath of it, so a grazing light finds it
    { // (the height's screen-space slope tilts the view-space normal: Mikkelsen's bump mapping without a texture)
      const { positionView: pv, normalView: nv, dFdx, dFdy, cross, normalize, sign } = T, h = fine.mul(0.012).add(big.mul(0.02)).mul(kind === 'concrete' ? 1 : kind === 'plate' ? 0.4 : 0.5).add(corrugate);
      const dpx = dFdx(pv), dpy = dFdy(pv), r1 = cross(dpy, nv), r2 = cross(nv, dpx), det = dot(dpx, r1), g = sign(det).mul(dFdx(h).mul(r1).add(dFdy(h).mul(r2)));
      m.normalNode = normalize(abs(det).mul(nv).sub(g));
    }
    m.userData.surface = kind;
    return m;
  },
};
