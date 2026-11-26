'use strict';
// ─── The Heart: Tombaugh's black-hole plant on every skyline, and the town's emblem over it (CS-029) ───────────────────
// The canon (PROJECT0, STORY 135): a micro black hole of a mountain's mass, smaller than a nucleus, "fed matter and wrapped in
// radiators"; it bends no light anyone could see. What shows is the plant: the housing out of the ice, the radiator sphere (black: it
// sheds its 36 GW as infrared), the live band round its waist where the light comes through between the containment braces, "every
// two metres. You cut between them. Never through" (Storyboard). Above it the town projects what it is proud of: the black hole as a
// picture, lensed, its disc over and under the shadow, one side Doppler-bright (HQ 2026-10-29, option B: "honest because it is a
// projection"; the image is Interstellar's Gargantua, the user's model for the score, FB-758). Heart.emblem(on) is the story's switch.
// Sizes are the descent's (descent.js: the radiators at 520 m, the beacon at 720 m); each place sets it at its map distance, drawn
// nearer and smaller in proportion (the same angle) so it stays inside the camera's far plane. Settings → The Heart: the emblem's quality, 0 off.
const Heart = {
  // map metres from the plant (descent.js PLACES: chapel 550, club 1270, yard 3300, port 4925; the ring "a kilometre", prologue.js;
  // the rest placed between them on the map's line from the square to the hub and the strip)
  D: { chapel: 550, approach: 900, yard: 3300, ring: 1000, works: 400, strip: 2000, port: 4925, line: 1200, roof: 2580 }, // (the roof: home's, descent.js, 2.6 km)
  Y: 520, R: 90, TOP: 720, E: 900, RS: 60, // (the sphere's centre and radius, the beacon, the emblem's centre and its shadow's radius)
  on: 1, here: 1, k: 1, u: null, mats: null,
  setup() {
    if (this.mats) return this.mats;
    const u = this.u = { uTime: { value: 0 }, uFade: { value: 1 }, uQ: { value: 1 }, uLit: Lit.u, uBlink: { value: 0 }, uCut: { value: 1 } };
    const { sphere, dark, beam, emblem } = WGPU.Looks.heart(u, this); // (the sphere's band, the housing, the beam and the emblem: js/webgpu/looks.js)
    const blink = new THREE.MeshBasicMaterial({ color: '#ff3a2a', fog: false }); blink.userData.c = new THREE.Color('#ff3a2a').multiplyScalar(2.2); // (the aviation lights: blinked in frame(), by Lit.k too)
    const white = Lit.track(new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1dc').multiplyScalar(2.4), fog: false }), 'color');
    return (this.mats = { sphere, dark, blink, white, beam, emblem });
  },
  // the plant and the emblem in one place: on the bearing of (x, z) from the place's origin, at the map distance of that place; emblem false:
  // a place whose hour is past the town's picture going out (the roof, Day 3 00:17: cut at 21:30, for good)
  place(G, x, z, id, emblem = true) {
    this.here = emblem ? 1 : 0;
    const M = this.setup(), D = this.D[id] || 1500, Dr = Math.min(D, 330), k = Dr / D, a = Math.atan2(z, x), root = new THREE.Group();
    root.position.set(Math.cos(a) * Dr, 0, Math.sin(a) * Dr); root.scale.setScalar(k); root.name = 'heart';
    const add = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.frustumCulled = false; root.add(m); return m; };
    add(new THREE.CylinderGeometry(46, 115, 470, 20, 1), M.dark, 0, 235, 0); // (the housing out of the ice, the crag the descent dives past)
    add(new THREE.CylinderGeometry(this.R * .62, 46, 40, 20, 1, true), M.dark, 0, this.Y - this.R + 18, 0);
    add(new THREE.SphereGeometry(this.R, 72, 36), M.sphere, 0, this.Y, 0);
    add(new THREE.CylinderGeometry(1.2, 3, this.TOP - this.Y - this.R, 6), M.dark, 0, (this.TOP + this.Y + this.R) / 2, 0);
    add(new THREE.SphereGeometry(3.2, 10, 6), M.white, 0, this.TOP, 0);
    for (let i = 0; i < 4; i++) for (const h of [120, 300]) { const b = i * TAU / 4 + (h > 200 ? .4 : 0), r = 115 - h * .147; add(new THREE.SphereGeometry(2.4, 8, 5), M.blink, Math.cos(b) * r, h, Math.sin(b) * r); }
    const bh = this.E - 1.12 * this.RS - this.TOP - 3.5; add(new THREE.CylinderGeometry(this.RS * .42, 1.1, bh, 16, 1, true), M.beam, 0, this.TOP + 3.5 + bh / 2, 0); // (from the lens over the beacon into the arc under the shadow)
    const e = add(new THREE.PlaneGeometry(8.4, 8.4), M.emblem, 0, this.E, 0); e.scale.setScalar(this.RS); e.renderOrder = 2; this.emblemMesh = e;
    G.add(root); this.root = root; this.frame(0); return root;
  },
  // the story's switch: the town's picture over the plant, on or off (the plant itself never goes out); a second and a half to fade
  emblem(on) { this.on = on ? 1 : 0; },
  // The emblem is the town's overlay (PROJECT0 §2, §8: Tombaugh's beauty is a projection, and a parry's lights-out is that overlay
  // dropping, rule 3), so it does not dim with the world: it cuts out whole while the parry's dark holds, the bare plant left standing,
  // and stutters back on with the lights (HQ 2026-10-29). Clyde's parries keep the lights on by default, so his leave it up.
  cut: 1, back: 0,
  cutFrame(dt) {
    const off = Lit.k < 0.9;
    if (off) { this.cut = 0; this.back = 0.16; return; }
    if (this.back > 0) { this.back = Math.max(0, this.back - dt); this.cut = (this.back * 1000 / 32 | 0) % 2 ? 0 : 1; return; } // (three blinks back, 32 ms each)
    this.cut = 1;
  },
  frame(dt) {
    if (!this.u) return; const q = Settings.get('heart') ?? 1, u = this.u;
    u.uTime.value = (u.uTime.value + dt) % 600; u.uQ.value = q; this.cutFrame(dt); u.uCut.value = this.cut;
    const want = this.on * this.here * (q > 0 ? 1 : 0); this.k += clamp(want - this.k, -dt / 1.5, dt / 1.5); if (!dt) this.k = want; u.uFade.value = this.k * Math.min(1, q * 2);
    if (this.emblemMesh) this.emblemMesh.visible = this.k > 0.002 && this.cut > 0;
    this.mats.blink.color.copy(this.mats.blink.userData.c).multiplyScalar(((u.uTime.value % 1.6) < .22 ? 1 : .06) * Lit.k);
  },
};
