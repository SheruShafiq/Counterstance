// Surfaces with material to them (2026-11-23): the places' palette as real materials, not flat colour. The user, of the Riggers' Yard:
// "everything is gray with next to no texture or material work ... it's just a sad look". A place that asks for it (Light.ENV[place].detail)
// gets its surfaces from here: each a physical material whose colour, roughness and relief vary over the world as the real thing does, worked
// out in the shader from where it is (no textures to load, no seams, the same at any size): concrete's mottling and the grime that climbs a
// wall from the ground, plates' wear, painted steel's scuffs down to the metal, hazard stripes, the red-and-white bands tall masts are
// painted in. Any place can use it; any palette key it doesn't know is a plain material, as before.
// the club slice (?slice=club, 2026-11-28): the picture's planes clean and stylised, no photometric grit (the user, 2026-11-23: "we lost our
// artstyle, everything looks so bizzarely photoreal"): under the switch a surface keeps its broad tone and wear, not its millimetres
const SLICE = typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search);
const KIND = {
  stone: 'concrete', pave: 'plate', cream: 'concrete', dark: 'concrete', concrete: 'concrete', plate: 'plate',
  metal: 'steel', copper: 'paint', cont_blue: 'container', cont_orange: 'container', cont_green: 'container', cont_white: 'container', reel: 'paint', paint: 'paint', yellow: 'paint', teal: 'paint', hazard: 'hazard', bands: 'bands',
};

// value noise: hashes at a cell's eight corners, blended smooth; -1..1
function cheapNoise(T) {
  const { vec3, floor, fract, dot, sin, mix } = T;
  const h = (c) => fract(sin(dot(c, vec3(127.1, 311.7, 74.7))).mul(43758.5453));
  return (p) => { const i = floor(p), f = fract(p), u = f.mul(f).mul(f.mul(-2).add(3));
    const x0 = mix(mix(h(i), h(i.add(vec3(1, 0, 0))), u.x), mix(h(i.add(vec3(0, 1, 0))), h(i.add(vec3(1, 1, 0))), u.x), u.y);
    const x1 = mix(mix(h(i.add(vec3(0, 0, 1))), h(i.add(vec3(1, 0, 1))), u.x), mix(h(i.add(vec3(0, 1, 1))), h(i.add(vec3(1, 1, 1))), u.x), u.y);
    return mix(x0, x1, u.z).mul(2).sub(1); };
}

const KIND_ID = { concrete: 0, plate: 1, steel: 2, container: 3, paint: 4, hazard: 5, bands: 6 };

// One shader for every surface (2026-11-23): each material differs only in its uniforms (its colour, roughness, metalness, which kind it is),
// so every surface in a place shares one pipeline per pass. Made a shader per colour and kind, the Riggers' Yard needed some 50 of them, each
// compiled on its first draw: the freezes the user met trying each move there ("many freeze frames everytime I tried a different movement
// ability"). The kind picks its branch in the shader, on a uniform, so a pixel only pays for its own.
export const Surface = {
  has(key) { return !!KIND[key]; },
  make(key, color, rough, metal) {
    const THREE = window.THREE, T = window.TSL, { positionWorld: P, normalWorld: N, vec3, float, mix, smoothstep, fract, abs, step, clamp, dot, uniform, Fn, If, select } = T;
    const kind = KIND[key], base = new THREE.Color(color);
    const m = new THREE.MeshStandardNodeMaterial({ color: base, roughness: rough, metalness: metal });
    const uCol = uniform(base), uRough = uniform(rough), uMetal = uniform(kind === 'container' ? 0.3 : kind === 'paint' ? 0.15 : metal), uKind = uniform(KIND_ID[kind]);
    const uRelief = uniform(SLICE ? 0 : kind === 'concrete' ? 1 : kind === 'plate' ? 0.4 : 0.5);
    // a cheap value noise (eight hashes, smoothed: about a tenth of MaterialX's Perlin, which made the yard's first frames take half a
    // minute of GPU time, 2026-11-23), -1..1; fbm two octaves of it
    const noise = cheapNoise(T), fbm = (p, f) => noise(p.mul(f)).mul(0.65).add(noise(p.mul(f * 3.1)).mul(0.35));
    const far = smoothstep(0.015, 0.06, T.length(T.fwidth(P))).oneMinus(); // (fine grain fades out where a pixel covers more than it: speckle otherwise)
    // (three scales: the patches a metre or more across, the mottle a hand across, the grain; the mottle was missing and the floor read low-res,
    // the user, 2026-11-23: "The floor texture is also weirdly low res")
    const px = T.length(T.fwidth(P)), farM = smoothstep(0.04, 0.2, px).oneMinus(), mid = SLICE ? float(0) : noise(P.mul(2.6)).mul(0.6).add(noise(P.mul(5.3)).mul(0.4)).mul(farM);
    // and the grit: aggregate and pits a few millimetres to two centimetres across, seen only up close (gone before it can shimmer)
    const grit = SLICE ? float(0) : noise(P.mul(47)).mul(0.6).add(noise(P.mul(113)).mul(0.4)).mul(smoothstep(0.003, 0.012, px).oneMinus());
    const big = fbm(P, 0.35), fine = SLICE ? float(0) : noise(P.mul(9)).mul(far), grime = smoothstep(0, 1.6, P.y).mul(0.4).add(0.6); // (darker where the ground's dirt splashes)
    const up = smoothstep(0.6, 0.95, N.y); // (a top face: worn by feet)
    // a floor's use (2026-11-23: the yard's floor read unused): oil and grease where machines stood and leaked, darker and a little glossy,
    // a few metres across and ragged; and slabs recast in a patch, a shade off their neighbours, square-edged, a few in every dozen
    const stain = smoothstep(0.42, 0.72, noise(P.mul(0.16).add(vec3(7.3, 0, 2.1))).mul(0.7).add(noise(P.mul(0.75)).mul(0.3))).mul(up);
    const cell = T.floor(vec3(P.x, 0, P.z).div(3.1)), ch = fract(T.sin(dot(cell, vec3(12.9898, 0, 78.233))).mul(43758.5453));
    const patch = step(0.88, ch).mul(up).mul(select(ch.greaterThan(0.94), float(1.07), float(0.91)).sub(1));
    const ridge = T.sin(mix(P.x, P.z, abs(N.x)).mul(21)), isCont = select(uKind.equal(3), float(1), float(0));
    const out = Fn(() => {
      const col = vec3(uCol).toVar(), r = float(uRough).toVar();
      If(uKind.lessThan(0.5), () => { // concrete: mottled, a little darker in its pores, dirtier near the ground
        col.assign(col.mul(big.mul(0.22).add(1)).mul(mid.mul(0.12).add(1)).mul(fine.mul(0.06).add(1)).mul(grit.mul(0.09).add(1)).mul(grime).mul(patch.add(1)).mul(stain.mul(-0.38).add(1))); r.assign(r.add(big.mul(0.1)).sub(stain.mul(0.3)));
      }).ElseIf(uKind.lessThan(1.5), () => { // composite floor plates: tone shifts, scuffed lighter where walked
        const scuff = smoothstep(0.1, 0.7, big.mul(0.6).add(fine.mul(0.4))).mul(up);
        col.assign(col.mul(big.mul(0.16).add(1)).mul(mid.mul(0.1).add(1)).mul(mix(float(1), float(1.25), scuff)).mul(fine.mul(0.05).add(1)).mul(grit.mul(0.06).add(1)).mul(stain.mul(-0.32).add(1))); r.assign(r.add(scuff.mul(-0.15)).sub(stain.mul(0.25)));
      }).ElseIf(uKind.lessThan(2.5), () => { // bare steel: rolled, streaked, its roughness patchy
        const streak = noise(P.mul(vec3(1.5, 22, 1.5)));
        col.assign(col.mul(streak.mul(0.08).add(big.mul(0.1)).add(1)).mul(grime)); r.assign(clamp(r.add(streak.mul(0.12)).add(big.mul(0.1)), 0.15, 1));
      }).ElseIf(uKind.lessThan(3.5), () => { // a shipping container: corrugated, sun-faded, rust weeping from the seams and the bottom rail
        const rust = smoothstep(0.45, 0.8, big.mul(0.7).add(fine.mul(0.3)).add(smoothstep(0.7, 0, fract(P.y.div(2.6))).mul(0.4)));
        const ridgeC = T.cos(mix(P.x, P.z, abs(N.x)).mul(21).sub(1.5708)); // (the same ridges as the relief's, its own node: one shared across the branch and the relief was declared twice in the shader)
        col.assign(mix(col.mul(big.mul(0.12).add(1)).mul(ridgeC.mul(0.07).add(0.97)), vec3(0.2, 0.08, 0.035), rust.mul(0.7)).mul(grime)); r.assign(mix(r, float(0.8), rust));
      }).ElseIf(uKind.lessThan(4.5), () => { // painted steel: scuffed through to dark steel at the knocks and near the ground
        const wear = smoothstep(0.55, 0.75, big.mul(0.5).add(fine.mul(0.5)).add(smoothstep(0.8, 0, P.y).mul(0.35)));
        col.assign(mix(col.mul(big.mul(0.08).add(1)), vec3(0.09, 0.09, 0.1), wear).mul(grime)); r.assign(mix(r, float(0.35), wear));
      }).ElseIf(uKind.lessThan(5.5), () => { // hazard: yellow and black at 45 degrees, 20 cm a stripe, worn
        const st = step(0.5, fract(P.x.add(P.y).add(P.z).mul(2.5))), wear = smoothstep(0.5, 0.8, big.mul(0.4).add(fine.mul(0.6)));
        col.assign(mix(mix(vec3(0.62, 0.42, 0.02), vec3(0.025, 0.025, 0.028), st), vec3(0.08, 0.08, 0.09), wear.mul(0.6)).mul(grime));
      }).Else(() => { // a tall mast's red and white bands, 1/7 of its height each (as obstruction marking asks), weathered
        col.assign(mix(vec3(0.6, 0.06, 0.025), vec3(0.72, 0.72, 0.7), step(0.5, fract(P.y.div(7)))).mul(big.mul(0.1).add(1)));
      });
      return T.vec4(col, r);
    })();
    m.colorNode = out.rgb; m.roughnessNode = out.a; m.metalnessNode = uMetal;
    { // relief: the surface's own grain, so a grazing light finds it (its height's screen-space slope tilts the view-space normal: Mikkelsen's
      // bump mapping without a texture), the container's ridges in it
      const { positionView: pv, normalView: nv, dFdx, dFdy, cross, normalize, sign } = T, h = fine.mul(0.006).add(big.mul(0.006)).add(mid.mul(0.004)).add(grit.mul(0.0012)).mul(uRelief).add(ridge.mul(0.012).mul(float(1).sub(up)).mul(isCont));
      const dpx = dFdx(pv), dpy = dFdy(pv), r1 = cross(dpy, nv), r2 = cross(nv, dpx), det = dot(dpx, r1), g = sign(det).mul(dFdx(h).mul(r1).add(dFdy(h).mul(r2)));
      m.normalNode = normalize(abs(det).mul(nv).sub(g));
    }
    m.userData.surface = kind;
    return m;
  },
};
