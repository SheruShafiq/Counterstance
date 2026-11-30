// Air that light shows in: a box of haze, raymarched (three's volume material) in the post chain's own quarter-resolution pass (boot.js),
// blurred and added to the frame before the bloom. At each step it gathers the light the lights it is given put there, with the shadows of
// what stands in them (a spot's beam, a street lamp's halo cut by the houses), and a glow of its own: the place's average light, so the air
// carries the place's colour everywhere and is brightest where a light passes through it. It stops at the first surface.
// Any place can have one or several: the club's haze machine (Light.haze, js/webgpu/light.js), Pod Row's warm, steamy street
// (js/webgpu/podrow.js).
//   Air.box(G, { size: [w, h, d], at: [x, y, z], density, glow: [r, g, b] (light the air shows everywhere), lights: [...], steps })
// density: how thick (the club's machine haze 0.075; clear air 0); the lights must be in the same scene. Returns { mesh, density, glow }.
// height: [y0, y1] (optional): the air thin below y0 and whole from y1 up, so a haze can hang in a room's upper air and leave the floor's
// people clear (the club slice's dome, Track 6A 2026-11-30: the beams and the lamp rings in haze, the fight under it crisp)
export const Air = {
  LAYER: 10, // (the post chain's haze pass draws only this layer)
  made: [], // every haze mesh made: the haze pass is skipped while none of them is in the scene and shown (boot.js, Air.any)
  any(scene) {
    for (let i = this.made.length - 1; i >= 0; i--) { const m = this.made[i]; if (!m.parent) { this.made.splice(i, 1); continue; } // (gone with its place)
      let o = m; while (o && o.visible) { if (o === scene) return true; o = o.parent; } }
    return false;
  },
  box(G, { size, at = [0, size[1] / 2, 0], density, glow = [0, 0, 0], lights, steps = 12, height = null }) {
    const THREE = window.THREE, { Fn, uniform, vec3, screenCoordinate, interleavedGradientNoise, lights: lightsNode, screenUV, smoothstep } = window.TSL, W = window.WGPU;
    if (!W || !W.sceneDepth || /[?&]air=0/.test(location.search)) return null; // (?air=0: clear air, to compare)
    const d = uniform(density), g = uniform(new THREE.Vector3(...glow).multiplyScalar(density));
    const m = new THREE.VolumeNodeMaterial({ steps });
    m.offsetNode = interleavedGradientNoise(screenCoordinate); // (each pixel starts its steps at its own offset: no bands)
    if (height) { const lay = (P) => smoothstep(height[0], height[1], P.y).mul(0.92).add(0.08); m.scatteringNode = Fn(({ positionRay }) => d.mul(lay(positionRay))); m.scatteringEmissiveNode = Fn(({ positionRay }) => vec3(g).mul(lay(positionRay))); }
    else { m.scatteringNode = Fn(() => d); m.scatteringEmissiveNode = Fn(() => vec3(g)); }
    for (const l of lights) l.layers.enable(this.LAYER); // (a light counts in a pass only if the pass's camera sees its layer)
    m.lightsNode = lightsNode(lights);
    m.depthNode = W.sceneDepth.sample(screenUV); // (the air stops at the first surface)
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), m);
    mesh.position.set(...at); mesh.layers.set(this.LAYER); mesh.receiveShadow = true; mesh.frustumCulled = false; this.made.push(mesh);
    G.add(mesh); return { mesh, density: d, glow: g };
  },

  // The halos lamps stand in, in air thin enough that they are all it shows: each lamp's light scattered toward the camera along the
  // whole of each ray. A lamp of I candela lights the air at distance r with I/r^2. Along a ray passing h from it, measured by the angle
  // phi round the lamp (t = s0 + h tan(phi), s0 where the ray passes closest), that is I/h times the integral over phi of the phase
  // function, from where the ray starts to where it meets the first surface; the light arrives at angle theta to the ray with
  // cos(theta) = -sin(phi). The phase is Henyey-Greenstein's (g 0.6: mist and steam scatter mostly forward, so a lamp stands in a halo and
  // the air between stays dark, as a misty street looks); smooth in phi, so 16 samples a lamp hold it. Times the air's scattering density,
  // in nits. No shadows (the march above has them). Drawn in the haze pass with the box's air, so a place can have both.
  //   Air.halos(G, { lights, density, g }) -> { update() }: call update() when the lights change (their world places, colours,
  // intensities are read then). density: 0.01 a misty street
  halos(G, { lights, density, g = 0.6 }) {
    const THREE = window.THREE, T = window.TSL, W = window.WGPU, n = lights.length;
    if (!W || !W.sceneDepth || !n || /[?&]air=0/.test(location.search)) return { update() {} };
    const { Fn, Loop, uniform, uniformArray, vec3, float, cameraPosition, positionWorld, positionView, screenUV, perspectiveDepthToViewZ, cameraNear, cameraFar, modelWorldMatrixInverse, positionGeometry, vec4, atan, max, min, sqrt, dot, length, normalize } = T;
    const P = uniformArray(lights.map(() => new THREE.Vector3()), 'vec3'), C = uniformArray(lights.map(() => new THREE.Vector3()), 'vec3'), k = uniform(density), G2 = uniform(g), STEPS = 16;
    const hg = (c) => float(1).sub(G2.mul(G2)).div(float(4 * Math.PI).mul(float(1).add(G2.mul(G2)).sub(G2.mul(2).mul(c)).pow(1.5))); // (Henyey-Greenstein, per steradian)
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false });
    m.colorNode = Fn(() => {
      const o = cameraPosition, toFrag = positionWorld.sub(o), d = normalize(toFrag).toVar();
      // where the ray meets the first surface: the scene's depth here, along this ray (its view-axis depth over this fragment's)
      const zs = perspectiveDepthToViewZ(W.sceneDepth.sample(screenUV).x, cameraNear, cameraFar), tEnd = min(length(toFrag), length(positionView).mul(zs.div(positionView.z))).toVar();
      const sum = vec3(0).toVar();
      Loop(n, ({ i }) => {
        const oc = P.element(i).sub(o), s0 = dot(oc, d), h = sqrt(max(dot(oc, oc).sub(s0.mul(s0)), 0.0025)); // (never nearer than 5 cm: the bulb's own size)
        const a0 = atan(s0.negate().div(h)), a1 = atan(tEnd.sub(s0).div(h)), da = a1.sub(a0).div(STEPS), acc = float(0).toVar();
        Loop(STEPS, ({ i: j }) => { acc.addAssign(hg(T.sin(a0.add(da.mul(float(j).add(0.5)))).negate())); }); // (midpoint rule over phi)
        sum.addAssign(C.element(i).mul(acc.mul(da).div(h)));
      });
      return sum.mul(k);
    })();
    m.positionNode = modelWorldMatrixInverse.mul(vec4(positionGeometry.mul(200).add(cameraPosition), 1)).xyz; // (a box 200 m across round the camera wherever it is, well inside any far plane)
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m); mesh.layers.set(this.LAYER); mesh.frustumCulled = false; G.add(mesh); this.made.push(mesh);
    const update = () => { lights.forEach((l, i) => { l.getWorldPosition(P.array[i]); C.array[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.visible ? l.intensity : 0); }); };
    update(); return { mesh, density: k, update };
  },
};
