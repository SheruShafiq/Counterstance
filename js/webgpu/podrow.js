// Pod Row's street, where the fall onto Tombaugh ends and the two windows are chosen (the prologue's first memory, js/prologue.js; the
// fall, js/webgpu/fall.js). On the WebGPU renderer (behind ?gpu=1); the old renderer keeps js/descent.js street().
// Pod Row is the town's north-west radial street, 34 m between its houses, under the great dome's glass 450 m up. The street's frame: its
// origin before the two homes, x across it, -z up it toward the homes (north-west), y up from the paving. Its houses are pods: capsule
// modules stacked two to five high, painted composite, round portholes, pipes along them on brackets, cables strung across the street
// with lanterns. At its head the two homes, each a stack of three, the middle pod hers: the big round window, the curtain, her shadow on
// it, the pod on her belly beating. Lit as it is: the Sun 8° up raking across from the left (the south-west), its shadows long across
// the paving; the street's lamps; the porch lights; the windows. Handles the windows' memory drives: f.winL / f.winR (the windows'
// material colour), f.glowL / f.glowR (their glow's opacity), f.beatL / f.beatR (the pods' beat).
import { Sprites } from './sprites.js';
import { Surface } from './surface.js';

const lcg = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

export const PodRow = {
  build(M) {
    const THREE = window.THREE, TSL = window.TSL, { positionGeometry, fract, smoothstep, abs, min, mix, vec2, vec3, float, floor, sin, dot } = TSL, f = M.f, G = new THREE.Group();
    G.position.copy(M.O); M.root.add(G); f.podRow = G; f.winK = 0.55;
    const add = (o, x, y, z, rx = 0, ry = 0, rz = 0, shadow = true) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (shadow) { o.castShadow = true; o.receiveShadow = true; } G.add(o); return o; };
    const steel = Surface.make('metal', '#3a3c40', 0.45, 0.7), dark = Surface.make('metal', '#1c1d21', 0.5, 0.6);
    // a pod's paint (painted composite, scuffed near the ground), its panel seams round it every 0.95 m along its length
    const podMat = (hex) => { const m = Surface.make('paint', hex, 0.55, 0.05), r = fract(positionGeometry.y.div(0.95)); m.colorNode = m.colorNode.mul(smoothstep(0, 0.03, r).mul(smoothstep(1, 0.97, r)).mul(0.4).add(0.6)); return m; };
    const lit = (hex, nits) => { const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = vec3(...new THREE.Color(hex).toArray()).mul(nits); return m; }; // (a surface giving off light, nits)
    const rnd = lcg(9);

    // ── the paving: concrete slabs 4 m by 3 m down the middle, small pavers either side, a kerb, the pods' yards beyond ──
    { const m = Surface.make('concrete', '#5a5550', 0.85, 0), wx = positionGeometry.x, wz = positionGeometry.y.negate().add(80), ax = abs(wx);
      const hash = (c) => fract(sin(dot(c, vec2(12.9898, 78.233))).mul(43758.5453));
      const s = vec2(wx.div(4), wz.div(3)), fs = fract(s), slab = min(smoothstep(0, 0.012, fs.x).mul(smoothstep(1, 0.988, fs.x)), smoothstep(0, 0.016, fs.y).mul(smoothstep(1, 0.984, fs.y))), tone = hash(floor(s)).mul(0.25).add(0.85);
      const pv = fract(vec2(wx, wz).div(0.6)), paver = min(smoothstep(0, 0.05, pv.x).mul(smoothstep(1, 0.95, pv.x)), smoothstep(0, 0.05, pv.y).mul(smoothstep(1, 0.95, pv.y)));
      const road = tone.mul(slab.mul(0.45).add(0.55)), walk = paver.mul(0.35).add(0.75).mul(1.15), yard = float(0.55), side = smoothstep(8.4, 8.7, ax), beyond = smoothstep(12.3, 12.6, ax);
      m.colorNode = m.colorNode.mul(mix(mix(road, walk, side), yard, beyond)).mul(float(1).sub(smoothstep(8.35, 8.5, ax).mul(smoothstep(8.75, 8.6, ax)).mul(0.5)));
      const g = new THREE.Mesh(new THREE.PlaneGeometry(260, 640), m); g.rotation.x = -Math.PI / 2; g.position.set(0, 0.02, 80); g.receiveShadow = true; G.add(g);
      for (const sx of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 640), Surface.make('concrete', '#77716a', 0.8, 0)), sx * 8.55, 0.08, 80); }

    // ── the two homes ──
    const pod = (x, y, z, len, r, ry, m) => add(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 28), m), x, y, z, 0, ry, Math.PI / 2);
    for (const sx of [-1, 1]) {
      const x0 = sx * 3.8, z0 = -8, m = podMat(sx < 0 ? '#93a6a3' : '#d6cbb7'); // (his, a weathered teal-grey; hers, a warm white)
      pod(x0, 1.7, z0, 3.4, 1.6, 0, m); pod(x0 + sx * 0.4, 4.6, z0 + 0.1, 3.8, 1.55, 0, m); pod(x0 - sx * 0.3, 7.4, z0 - 0.2, 2.8, 1.35, 0, m);
      for (const y of [3.15, 6.05]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 4.4, 14), dark), x0, y, z0 + 1.0, 0, 0, Math.PI / 2);
      // the window: the curtain lit from inside, her shadow on it (its colour the memory's to set), its frame, a warm hair of light round it
      const cm = new THREE.MeshBasicMaterial({ map: Descent.curtain(sx), color: new THREE.Color(0.42, 0.42, 0.42) }), win = add(new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), cm), x0 + sx * 0.4, 4.6, z0 + 1.8, 0, 0, 0, false);
      add(new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.1, 10, 48), steel), x0 + sx * 0.4, 4.6, z0 + 1.82);
      add(new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.018, 6, 48), lit('#ffc890', 30)), x0 + sx * 0.4, 4.6, z0 + 1.84, 0, 0, 0, false);
      f[sx < 0 ? 'winL' : 'winR'] = win;
      const glow = glowSprite('#ffb65c', 5, 0.35); glow.position.set(x0 + sx * 0.4, 4.6, z0 + 2.1); G.add(glow); f[sx < 0 ? 'glowL' : 'glowR'] = glow;
      const beat = glowSprite('#ffa040', 0.7, 0.8); beat.position.set(x0 + sx * 0.4 + (sx < 0 ? 0.18 : -0.18), 4.25, z0 + 1.9); G.add(beat); f[sx < 0 ? 'beatL' : 'beatR'] = beat;
      const wl = new THREE.PointLight(0xffb070, 40, 16, 2); wl.position.set(x0 + sx * 0.4, 4.6, z0 + 3.2); G.add(wl); f[sx < 0 ? 'winLightL' : 'winLightR'] = wl; // (its light on the street)
      // portholes, the round door, the porch lamp, a downpipe
      for (const [px, py, pz, r, on] of [[x0 - sx * 1.1, 1.5, z0 + 1.62, 0.55, 0], [x0 - sx * 0.3, 7.5, z0 + 1.4, 0.4, 22], [x0 + sx * 1.4, 1.9, z0 + 1.6, 0.35, 9]]) {
        add(new THREE.Mesh(new THREE.CircleGeometry(r * 0.82, 24), on ? lit('#ffcf96', on) : Surface.make('metal', '#0b0d12', 0.15, 0.2)), px, py, pz, 0, 0, 0, false);
        add(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 8, 28), steel), px, py, pz + 0.02); }
      add(new THREE.Mesh(new THREE.CircleGeometry(0.75, 32), dark), x0 + sx * 0.6, 1.05, z0 + 1.63, 0, 0, 0, false); add(new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.07, 8, 32), steel), x0 + sx * 0.6, 1.05, z0 + 1.65);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.18), steel), x0 + sx * 0.6, 2.25, z0 + 1.85); add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), lit('#ffd9a0', 900)), x0 + sx * 0.6, 2.12, z0 + 1.92, 0, 0, 0, false);
      const porch = new THREE.PointLight(0xffc488, 30, 9, 2); porch.position.set(x0 + sx * 0.6, 2.0, z0 + 2.2); G.add(porch);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9, 8), steel), x0 + sx * 2.2, 4.5, z0 + 1.2);
    }

    // ── the rest of Pod Row: stacks of pods down both sides, three deep, two to five high, their portholes lit or dark ──
    const tones = ['#c9bfae', '#8f9e9c', '#a9876b', '#6f7378'], shortG = new THREE.CapsuleGeometry(1, 1.6, 6, 18), longG = new THREE.CapsuleGeometry(1, 3.2, 6, 18), lists = tones.map(() => [[], []]), ports = [[], [], []];
    for (const side of [-1, 1]) for (let z = -175; z < 335; z += 7 + rnd() * 5) {
      for (let row = 0; row < 9; row++) { // (out to 70 m either side, thinning: the town's districts begin beyond, js/webgpu/tombaugh.js)
        if ((row >= 2 && rnd() < 0.25 + row * 0.05)) continue;
        const r = 1.35 + rnd() * 0.7, along = rnd() < 0.3, long = rnd() < 0.55, len = (long ? 3.2 : 1.6) * r, x = side * (13.2 + row * 7 + rnd() * 1.5 + (along ? 0 : len / 2)), n = 2 + Math.floor(rnd() ** 1.2 * (row ? 4 : 3)), tone = Math.floor(rnd() * 4);
        for (let k = 0; k < n; k++) {
          const y = r + k * r * 1.92, jx = (rnd() - 0.5) * 0.7; lists[tone][long ? 1 : 0].push([x + jx, y, z, r, along ? Math.PI / 2 : 0]);
          if (row === 0) { // portholes on the face toward the street
            const fx = along ? x + jx - side * r * 0.98 : x + jx - side * (len / 2 + r * 0.98);
            for (const dz of along ? [-len * 0.25, len * 0.25] : [0]) { const u = rnd(); ports[u < 0.5 ? 0 : u < 0.68 ? 1 : 2].push([fx, y + (along ? 0 : (rnd() - 0.5) * 0.4), z + dz, 0.3 + rnd() * 0.16, side]); }
          }
        }
      }
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), V = THREE.Vector3;
    tones.forEach((tone, ti) => { const m = podMat(tone); [shortG, longG].forEach((geo, li) => { const L = lists[ti][li]; if (!L.length) return; const im = new THREE.InstancedMesh(geo, m, L.length);
      L.forEach(([x, y, z, r, ry], i) => im.setMatrixAt(i, m4.compose(new V(x, y, z), q.setFromEuler(e.set(0, ry, Math.PI / 2)), new V(r, r, r)))); im.castShadow = im.receiveShadow = true; G.add(im); }); });
    const portMats = [lit('#ffc888', 26), lit('#ffe2c0', 12), Surface.make('metal', '#0b0d12', 0.15, 0.2)], disc = new THREE.CircleGeometry(1, 20);
    ports.forEach((L, k) => { if (!L.length) return; const im = new THREE.InstancedMesh(disc, portMats[k], L.length); L.forEach(([x, y, z, r, side], i) => im.setMatrixAt(i, m4.compose(new V(x, y, z), q.setFromEuler(e.set(0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0)), new V(r, r, r)))); G.add(im); });

    // ── the street's lamps (each a light, as bright as a street lamp: ~20 lux on the paving under it), the pipes along it on their
    // brackets, the cables across it with their lanterns ──
    const lamps = []; for (const sx of [-1, 1]) for (let z = -150; z < 330; z += 24) lamps.push([sx, z + (sx > 0 ? 12 : 0)]);
    { const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.12, 6.6, 8), steel, lamps.length), arm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.1, 0.12), steel, lamps.length), head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.18, 0.32), dark, lamps.length), lens = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.02, 0.24), lit('#ffd2a0', 1800), lamps.length);
      lamps.forEach(([sx, z], i) => { const x = sx * 10.4; post.setMatrixAt(i, m4.makeTranslation(x, 3.3, z)); arm.setMatrixAt(i, m4.makeTranslation(x - sx * 0.75, 6.55, z)); head.setMatrixAt(i, m4.makeTranslation(x - sx * 1.5, 6.5, z)); lens.setMatrixAt(i, m4.makeTranslation(x - sx * 1.5, 6.4, z));
        const l = new THREE.PointLight(0xffc890, 420, 32, 2); l.position.set(x - sx * 1.5, 6.2, z); G.add(l); });
      for (const im of [post, arm, head]) { im.castShadow = true; G.add(im); } G.add(lens); }
    for (const sx of [-1, 1]) { for (const [y, r] of [[6.1, 0.28], [6.75, 0.2], [7.3, 0.34]]) add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 510, 12), y > 7 ? dark : steel), sx * 12.3, y, 80, Math.PI / 2, 0, 0);
      const br = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 7.6, 0.12), dark, 43); for (let i = 0; i < 43; i++) br.setMatrixAt(i, m4.makeTranslation(sx * 12.3, 3.8, -170 + i * 12)); br.castShadow = true; G.add(br); }
    const lan = [];
    for (let z = -140; z < 320; z += 30) { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20, x = -12.3 + 24.6 * u; pts.push(new V(x, 8.9 - 1.3 * Math.sin(Math.PI * u), z)); }
      G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicNodeMaterial({ colorNode: vec3(0.02, 0.02, 0.025) })));
      for (const u of [0.25, 0.5, 0.75]) { const p = pts[Math.round(u * 20)]; lan.push([p.x, p.y - 0.32, p.z]); }
      const l = new THREE.PointLight(0xffc488, 70, 14, 2); l.position.set(0, 7.3, z); G.add(l); }
    { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 12, 8), lit('#ffcf90', 400), lan.length); lan.forEach(([x, y, z], i) => im.setMatrixAt(i, m4.makeTranslation(x, y, z))); G.add(im); }

    // ── the air under the glass: motes adrift in the lamps' light, steam off the vents ──
    { const S = Sprites({ R: 1e30 }), r2 = lcg(53);
      for (let i = 0; i < 900; i++) { const life = 8 + 8 * r2(); S.add((r2() - 0.5) * 30, 0.5 + 12 * r2(), -40 + 160 * r2(), 0.03, [9, 7, 5], 2, [(r2() - 0.5) * 0.3, (r2() - 0.3) * 0.2, (r2() - 0.5) * 0.3], r2() * life, life, 1); }
      for (const [vx, vz] of [[-11.6, 30], [11.8, 62], [-11.4, 118], [11.6, 170], [-11.8, -40]]) for (let i = 0; i < 70; i++) { const life = 5 + 3 * r2(); S.add(vx, 0.4, vz, 0.5 + 0.9 * r2(), [1.2, 1.15, 1.1], 2, [(r2() - 0.5) * 0.25, 0.7 + 0.5 * r2(), (r2() - 0.5) * 0.25], r2() * life, life, 0); }
      this.U = { time: TSL.uniform(0), cam: TSL.uniform(new V()), pxK: TSL.uniform(0.001), g: TSL.uniform(0) }; const mesh = S.build(this.U); mesh.renderOrder = 30; G.add(mesh); }
  },

  // each frame of the windows' memory (and the fall's end): the pods' beat behind the curtains, the windows' light on the street as bright
  // as the window the memory has lit, the air's clock
  tick(M, t) {
    const f = M.f;
    for (const k of ['beatL', 'beatR']) { const b = f[k]; if (!b) continue; const ph = (t * (k === 'beatL' ? 1.08 : 1.15)) % 1, p = Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.max(0, ph - 0.18) * 11) * (ph > 0.18 ? 1 : 0); b.material.opacity = 0.35 + 0.6 * p; }
    for (const [w, l] of [['winL', 'winLightL'], ['winR', 'winLightR']]) if (f[w] && f[l]) f[l].intensity = 95 * f[w].material.color.r;
    const U = this.U; if (U && typeof R !== 'undefined' && R.camera) { U.time.value = t; U.cam.value.copy(R.camera.position).sub(M.O); U.pxK.value = (2 * Math.tan((R.camera.fov * Math.PI) / 360)) / Math.max(1, R.h || innerHeight); }
  },
};
