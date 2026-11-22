// ─── Counterstance · the crowd: a room full of people, hundreds of them for a few draws (2026-11-22) ─────────────────────────────────────
// The user, 2026-11-22, walking the planned club: "it's a little empty". A place's crowd is part of its plan (js/plan.js, the crowd part):
// groups of people in an area, dancing or standing about, each facing what they would face (the DJ, the floor below a rail, the bar).
// Drawn as four instanced meshes (bodies, heads, left arms, right arms), so five hundred people are four draws on either renderer; moved
// here every frame on the song's own clock (Club.songAt, the clock the story's dancers and the club's light keep), more as the room
// heats up (Crowd.heat, the dance's heat in the story). People make room for the heroes and for the story's own dancers (Crowd.avoid).
// States: 'dance'; 'still' (stopped dead where they stand: 00:17's silence); 'gone' (the floor bare once the night has turned).
// The story's dancers near you (js/club.js) are figures of their own: this is everyone else in the room. The ink's law holds for them
// too (js/cast.js: near-black shapes, colour only in small lights): dark clothes, and each implant's one small light at a wrist, amber,
// swinging with the arm (Storyboard, the dance: "In the dark crowd the small amber lights are pretty").
'use strict';

const Crowd = {
  // c: the place's crowd ({ P: its people, n, meshes, placed }), one per built place: the Streamer builds the next place ahead and swaps
  // this in and out with the rest of a place's state (js/streamer.js SLOTS); the rest is the scene's (the story's heat, who to avoid)
  c: null, heat: 0, t: 0, clearR: 0.75, avoid: null,
  get n() { return this.c ? this.c.n : 0; },
  // the body, in metres from the feet: about 1.75 m tall, its eyes at EYE (scaled with the person)
  EYE: 1.66, SHOULDER: [0.215, 1.43],
  // what they wear: dark, as the town's people are (a few a shade lighter, so the shapes part); their skin, kept low; the implants' lights
  CLOTHES: ['#0c0b0f', '#100e13', '#090a0c', '#131111', '#16131a', '#0e1014', '#1c1517', '#171a1e', '#1f1317', '#151a23', '#211e1c', '#1d1915', '#1d1219', '#101714'], // (near-black: under a beam they stay a shape, not a mannequin)
  SKIN: ['#24150f', '#33201a', '#422b20', '#523828', '#5c4232', '#664e3c', '#2c1a13'],
  LIGHTS: ['#ffae4a', '#ffb85c', '#ff9a3a', '#ffc070', '#ffa040'],

  clear() { const c = this.c; if (c) for (const m of c.meshes) { if (m.parent) m.parent.remove(m); m.dispose(); } this.c = null; }, // (only the place's own: the scene's heat and room are the story's, js/club.js)

  // the place's plan: each group { area: [x0, x1, z0, z1], n, kind: 'dance' | 'stand', y: the floor it stands on (the highest ground
  // below y + 1), face: [x, z] a point they face | 'in' toward x 0 along their own z | absent, any way; gap: room each takes, m; holes:
  // [[x0, x1, z0, z1]] where no one stands }
  make(groups, G) {
    this.clear(); let sd = 7; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const all = [];
    for (const g of groups) {
      const [x0, x1, z0, z1] = g.area, gap = g.gap || (g.kind === 'dance' ? 0.62 : 0.8), mine = [];
      for (let tries = 0; mine.length < g.n && tries < g.n * 40; tries++) {
        const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
        if ((g.holes || []).some(([a, b, c, d]) => x > a && x < b && z > c && z < d)) continue;
        if (mine.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < gap * gap)) continue;
        const f = Array.isArray(g.face) ? Math.atan2(g.face[0] - x, g.face[1] - z) : g.face === 'in' ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : r() * Math.PI * 2;
        const dance = g.kind === 'dance';
        mine.push({ x, z, y0: g.y || 0, y: g.y || 0, yaw: f + (r() - 0.5) * (dance ? 0.9 : 1.4), ph: r(), sc: 0.9 + r() * 0.17, w: 0.9 + r() * 0.22,
          style: dance ? Math.floor(r() * 4) : 4 + (r() < 0.35 ? 1 : 0), e: dance ? 0.6 + r() * 0.6 : 0.25 + r() * 0.3, ox: 0, oz: 0,
          cloth: this.CLOTHES[Math.floor(r() * this.CLOTHES.length)], skin: this.SKIN[Math.floor(r() * this.SKIN.length)], side: r() < 0.5 ? 1 : -1 });
      }
      all.push(...mine);
    }
    const C = this.c = { P: all, n: all.length, meshes: [], placed: false, state: 'dance' };
    if (!C.n) return;
    const geo = this.geometry(), mat = () => new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0 }); // (cloth: rough, or a beam's highlight greyed it)
    const mk = (g, shadow) => { const m = new THREE.InstancedMesh(g, mat(), C.n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = false; m.userData.crowd = true; G.add(m); C.meshes.push(m); return m; };
    C.body = mk(geo.body, true); C.head = mk(geo.head, true); C.armL = mk(geo.arm, false); C.armR = mk(geo.arm, false);
    // the implants' lights: a bead at a wrist, brighter than white (it blooms; on ?gpu=1 the camera's white is in nits, js/webgpu/light.js)
    { const m = new THREE.InstancedMesh(geo.bead, new THREE.MeshBasicMaterial({ toneMapped: false }), C.n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.userData.crowd = true; G.add(m); C.meshes.push(m); C.beads = m; }
    const c = new THREE.Color(), glow = R.gpu ? 26 : 2.2;
    for (let i = 0; i < C.n; i++) { const p = all[i]; c.set(p.cloth); C.body.setColorAt(i, c); C.armL.setColorAt(i, c); C.armR.setColorAt(i, c); c.set(p.skin); C.head.setColorAt(i, c);
      c.set(this.LIGHTS[i % this.LIGHTS.length]).multiplyScalar(glow * (0.7 + 0.6 * ((i * 0.618) % 1))); C.beads.setColorAt(i, c); }
    for (const m of C.meshes) m.instanceColor.needsUpdate = true;
  },

  // one body for everyone, merged from simple solids: shoes, legs, hips, a chest as wide as a person's shoulders, shoulder caps, a neck;
  // a head; an arm hanging from its shoulder with its hand (a person's volume, not a mannequin's sticks: seen from a few metres, in the dark)
  geometry() {
    if (this.geo) return this.geo;
    const T = THREE, part = (g, x, y, z, sx = 1, sy = 1, sz = 1) => g.scale(sx, sy, sz).translate(x, y, z).toNonIndexed();
    const merge = (gs) => { let n = 0; for (const g of gs) n += g.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
      for (const g of gs) { g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
      const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); return out; };
    const leg = (x) => part(new T.CylinderGeometry(0.088, 0.058, 0.86, 8), x, 0.49, 0), shoe = (x) => part(new T.BoxGeometry(0.11, 0.07, 0.27), x, 0.035, 0.045);
    const body = merge([shoe(0.1), shoe(-0.1), leg(0.1), leg(-0.1),
      part(new T.CylinderGeometry(0.19, 0.175, 0.26, 10), 0, 0.99, 0, 1, 1, 0.7), // (hips)
      part(new T.CylinderGeometry(0.228, 0.19, 0.52, 10), 0, 1.25, 0, 1, 1, 0.62), // (chest: shoulders 0.46 m across)
      part(new T.SphereGeometry(0.078, 8, 6), 0.205, 1.43, 0), part(new T.SphereGeometry(0.078, 8, 6), -0.205, 1.43, 0),
      part(new T.CylinderGeometry(0.056, 0.062, 0.13, 8), 0, 1.54, 0),
    ]);
    const head = merge([part(new T.SphereGeometry(0.112, 10, 8), 0, 1.66, 0.01, 0.9, 1.13, 1.0)]);
    const arm = merge([part(new T.CylinderGeometry(0.064, 0.046, 0.6, 7), 0, -0.3, 0), part(new T.SphereGeometry(0.052, 7, 5), 0, -0.655, 0.005)]);
    const bead = merge([part(new T.SphereGeometry(0.022, 6, 4), 0, -0.55, 0.05)]); // (on the arm's front, above the hand)
    return (this.geo = { body, head, arm, bead });
  },

  set(state) { const C = this.c; if (!C) return; C.state = state; for (const m of C.meshes) m.visible = state !== 'gone'; },
  // where a person's eyes are now (the story's taken: blue eyes in the crowd), into out
  eye(i, out) { const p = this.c && this.c.P[i % this.c.n]; if (!p) return out.set(0, -99, 0); return out.set(p.x + p.ox + Math.sin(p.yaw) * 0.1, p.y + (p.b || 0) + this.EYE * p.sc, p.z + p.oz + Math.cos(p.yaw) * 0.1); },

  tick(dt) {
    const C = this.c; if (!C || !C.n || C.state === 'gone') return;
    this.t += dt;
    if (!C.placed) { C.placed = true; for (const p of C.P) p.y = typeof World !== 'undefined' && World.groundAt ? World.groundAt(p.x, p.z, p.y0 + 1) : p.y0; }
    if (C.state === 'still') return;
    const club = typeof Club !== 'undefined', T = typeof Time !== 'undefined' ? Time.real : this.t, s = club ? Club.songAt(Club.scene ? Club.scene.t : T) : { beat: (T * 2) % 1, n: Math.floor(T * 2) }, TAU = Math.PI * 2; // (no story running: the room's own clock, the one the light keeps too, js/webgpu/show.js)
    const heat = club && Club.scene ? Math.min(1, this.heat) : 0.6, M = this._m || (this._m = new THREE.Matrix4()), A = this._a || (this._a = new THREE.Matrix4()), Q = this._q || (this._q = new THREE.Quaternion()), E = this._e || (this._e = new THREE.Euler(0, 0, 0, 'YXZ')), V = this._v || (this._v = new THREE.Vector3()), S = this._s || (this._s = new THREE.Vector3());
    // who they make room for: the heroes, and the story's own dancers
    const H = []; if (typeof Player !== 'undefined') H.push(Player); if (typeof Partner !== 'undefined' && Partner.here) H.push(Partner); const av = this.avoid || [];
    const R2 = Math.max(this.clearR, club && Club.scene ? 0 : 2), beat = s.beat, bars = (s.n + beat) / 4, k = Math.min(1, dt * 3); // (walking the place with no story running: no one closer than 2 m to you)
    for (let i = 0; i < C.n; i++) {
      const p = C.P[i];
      // room: pushed out of a hero's circle, eased (a crowd parts, it doesn't jump)
      let tx = 0, tz = 0; const hx = p.x, hz = p.z;
      for (const h of H) { const dx = hx - h.x, dz = hz - h.z, d = Math.hypot(dx, dz); if (d < R2 && Math.abs((h.y || 0) - p.y) < 2) { const u = (R2 - d) / (d || 1); tx += dx * u; tz += dz * u; } }
      for (const w of av) { const dx = hx - w.x, dz = hz - w.z, d = Math.hypot(dx, dz); if (d < 0.7) { const u = (0.7 - d) / (d || 1); tx += dx * u; tz += dz * u; } }
      p.ox += (tx - p.ox) * k; p.oz += (tz - p.oz) * k;
      // the dance: a bounce on each beat, the hips' sway over two beats, a turn over a bar; arms by their style, raised as the room heats
      const e = p.e * (0.55 + 0.9 * heat), q = Math.sin((beat + p.ph) * TAU), up = Math.abs(Math.sin((beat + p.ph * 0.3) * Math.PI));
      const dance = p.style < 4, bob = dance ? -0.06 * up * e : -0.008 * Math.abs(Math.sin((this.t * 0.4 + p.ph) * TAU));
      const sway = dance ? Math.sin((bars * 2 + p.ph) * Math.PI) * 0.07 * e : Math.sin((this.t * 0.3 + p.ph) * TAU) * 0.02;
      const twist = dance ? Math.sin((bars + p.ph) * Math.PI) * 0.22 * e : Math.sin((this.t * 0.15 + p.ph * 3) * TAU) * 0.12;
      p.b = bob;
      E.set(0.04 + (dance ? 0.05 * up * e : 0), p.yaw + twist, sway); Q.setFromEuler(E); V.set(p.x + p.ox, p.y + bob, p.z + p.oz); S.set(p.sc * p.w, p.sc, p.sc * p.w);
      M.compose(V, Q, S); C.body.setMatrixAt(i, M); C.head.setMatrixAt(i, M);
      // arms: [flex (negative raises it forward, -2.8 straight up), out to the side] for the left, then the right
      let fl, al, fr, ar; const hot = dance && heat > 0.55 && p.ph < (heat - 0.45) * 1.4; // (hands up, more of them the hotter it gets)
      switch (hot ? 0 : p.style) {
        case 0: fl = -2.75 + 0.18 * q; fr = -2.75 - 0.18 * q; al = ar = 0.22; break; // hands up
        case 1: fr = -1.3 - 1.2 * Math.max(0, q) * e; fl = -0.35; al = 0.12; ar = 0.18; if (p.side < 0) { const t = fl; fl = fr; fr = t; } break; // a fist pumping on the beat
        case 2: fl = 0.35 * q * e - 0.15; fr = -0.35 * q * e - 0.15; al = ar = 0.2; break; // arms loose, swinging
        case 3: fl = -2.15 + 0.3 * q; fr = -2.15 - 0.3 * q; al = ar = 0.62; break; // both up and out, a V, waving
        case 5: fl = -0.12; fr = -0.42; al = 0.1; ar = 0.3; if (p.side < 0) { const t = fl; fl = fr; fr = t; } break; // a drink in one hand
        default: fl = fr = -0.08; al = ar = 0.1; // standing
      }
      const sh = this.SHOULDER;
      A.makeRotationFromEuler(E.set(fl, 0, al, 'ZXY')).setPosition(sh[0], sh[1], 0); C.armL.setMatrixAt(i, A.premultiply(M)); if (p.side > 0) C.beads.setMatrixAt(i, A);
      A.makeRotationFromEuler(E.set(fr, 0, -ar, 'ZXY')).setPosition(-sh[0], sh[1], 0); C.armR.setMatrixAt(i, A.premultiply(M)); if (p.side < 0) C.beads.setMatrixAt(i, A);
      E.order = 'YXZ';
    }
    for (const m of C.meshes) m.instanceMatrix.needsUpdate = true;
  },
};
