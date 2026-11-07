// ─── Counterstance · the club's light show (CS-035, FB-1224 step 4, 2026-11-04) ────────────────────────────────────────────────────────
// The design (dev/refs/lanes/2026-11-04-club.md): a rig over the floor on the song's own clock (Club.songAt), climbing with the heat your
// dance builds (ClubDance.heat): moving-head beams from the truss (one instanced draw: 8 open cones, additive, bright at the lamp and
// gone by the floor), sweeping a turn every four bars and crossing on the downbeat, amber and magenta, white at the top; the floor's own chase
// under the dancers and a ring of light under you (one plane); a strobe at the drop and on a cup parried hot. In the lifted night (GDD
// 16.6) the floor is the lightest thing and the beams cut the haze above it.
// Rule 3: everything here is under the world's light (Lit.shader's uLit), so every parry still blacks the club out. Rule 10: Settings →
// club lights (clubLights, a scale; 0 off), the strobe under the flashes setting and the shared limit (FX.flashOK: at most 3 a second,
// the accessibility lane's WCAG line); under reduced flashes the strobe is a bloom swell, no flicker. After the lights go at 00:17 the
// rig is dead.
'use strict';

// amber and magenta, never teal: the taken's eyes are the club's only blue (HQ 2026-11-04, FB-1060: teal sat 19° of hue from their #58bfff)
const RIG = { N: 8, Y: 7.2, LEN: 8.5, R: 0.7, AMBER: [1.0, 0.62, 0.2], PINK: [1.0, 0.26, 0.62], WHITE: [1, 0.97, 0.92], DROP: 0.85, HITS: 16, HITLIFE: 0.6, GLANCES: 3, INCAM: 0.4, FALL: 0.6, FALLW: 3, WORK: [3, 6], POOLR: 6, POOL: 0.12, HALF: [18, 4.5] };
const ClubLights = {
  S: null, beams: null, floor: null, strobeT: 0, swell: 0, dropped: false, parried: 0, hits: [], scr: 0, glance: null, dieT: -1, dir: [], inCam: [], wBase: [],
  // the floor lit under the fight after 00:17 (step 6c, the thinking room: plain light under the fighters, never red rings, FB-1229): a blow
  // landed or a parry lights the cells under it white, fading over HITLIFE; the floor black everywhere else
  contact(x, z, k = 1) { const S = this.S; if (!S || !(S.dark || Campaign.stage >= 1) || !this.floor) return; if (this.hits.length >= RIG.HITS) this.hits.shift(); this.hits.push([x, z, k, RIG.HITLIFE]); },
  k() { const v = typeof Settings !== 'undefined' ? Settings.get('clubLights') : 1; return v === undefined || v === null ? 1 : v; },
  build() {
    const g = new THREE.ConeGeometry(1, 1, 18, 1, true); g.translate(0, -0.5, 0); // (the lamp at the origin, the cone's mouth a unit below)
    const col = new THREE.InstancedBufferAttribute(new Float32Array(RIG.N * 4), 4); col.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aCol', col);
    const m = Lit.shader(new THREE.ShaderMaterial({
      uniforms: { uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aCol; varying float vA; varying vec4 vC; varying vec3 vN; varying vec3 vV;
        void main() { vA = -position.y; vC = aCol; mat4 M = modelMatrix * instanceMatrix; vec4 wp = M * vec4(position, 1.0);
          vN = normalize(mat3(M) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform float uLit, uK; varying float vA; varying vec4 vC; varying vec3 vN; varying vec3 vV;
        void main() { float e = pow(abs(dot(normalize(vN), normalize(vV))), 2.4), a = pow(1.0 - clamp(vA, 0.0, 1.0), 1.4) * e * vC.a * uLit * uK;
          gl_FragColor = vec4(vC.rgb * a * 1.3, 1.0); }`,
    }));
    const beams = this.beams = new THREE.InstancedMesh(g, m, RIG.N); beams.frustumCulled = false; beams.instanceMatrix.setUsage(THREE.DynamicDrawUsage); R.scene.add(beams);
    // the room's ground falling off (row 1; HQ, 2026-11-07: "The fight's ground stays light ... The rest of the room falls off", Fan Ho's
    // way): a multiplied plane a hair over the ground, 1 on the dance floor where the crowd and the fight are, down to FALL over FALLW metres
    // outside it (toward the walls, the bar, under the balconies; their tops stand above it and keep their light), so the figures stay
    // silhouettes on the light floor and the room's dark is where the beams' fine lines read. Under Club lights (0: none)
    { const fm = new THREE.ShaderMaterial({ uniforms: { uF: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
        vertexShader: `varying vec2 vW; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
        fragmentShader: `uniform float uF; varying vec2 vW; void main() { vec2 d = max(vec2(abs(vW.x) - 10.5, max(vW.y - 13.5, -19.5 - vW.y)), 0.0); float k = smoothstep(0.0, ${RIG.FALLW.toFixed(1)}, length(d)); gl_FragColor = vec4(vec3(mix(1.0, uF, k)), 1.0); }` });
      const fg2 = new THREE.PlaneGeometry(80, 110); fg2.rotateX(-Math.PI / 2); const fall = this.fall = new THREE.Mesh(fg2, fm); fall.position.set(0, 0.035, 0); fall.renderOrder = -1; fall.frustumCulled = false; R.scene.add(fall); }
    // the surviving lamps' pools after 00:17 (HQ, 2026-11-07: the police "dark on dark"; "Give it a source in the room ... The room stays at
    // its 5% everywhere else"): a warm white filling the floor under each, an additive plane a hair over everything on the ground
    { const pm = Lit.shader(new THREE.ShaderMaterial({ uniforms: { uPool: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `varying vec2 vW; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
        fragmentShader: `uniform float uLit, uK; uniform vec3 uPool[3]; varying vec2 vW; void main() { float a = 0.0; for (int i = 0; i < 3; i++) { vec3 q = uPool[i]; if (q.z > 0.0) a += q.z * exp(-pow(length(vW - q.xy) / ${RIG.POOLR.toFixed(1)}, 2.0)); }
          gl_FragColor = vec4(vec3(1.0, 0.93, 0.82) * a * ${RIG.POOL} * uK * uLit, 1.0); }` }));
      const pg = new THREE.PlaneGeometry(80, 110); pg.rotateX(-Math.PI / 2); const pool = this.pool = new THREE.Mesh(pg, pm); pool.position.set(0, 0.06, 0); pool.renderOrder = 3; pool.frustumCulled = false; pool.visible = false; R.scene.add(pool);
      // (the halves: a plane on each balcony's deck only, sharing a material whose pools are the two halves' lamps)
      const hm = Lit.shader(new THREE.ShaderMaterial({ uniforms: { uPool: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: pm.vertexShader, fragmentShader: pm.fragmentShader })); this.halves = [-1, 1].map((sd) => { const yb = World.groundAt(sd * RIG.HALF[0], RIG.HALF[1], 6); const hg = new THREE.PlaneGeometry(11.6, 40); hg.rotateX(-Math.PI / 2);
        const h = new THREE.Mesh(hg, hm); h.position.set(sd * 18, yb + 0.06, -0.5); h.renderOrder = 3; h.frustumCulled = false; h.visible = false; h.yb = yb; R.scene.add(h); return h; });
      const wg = g.clone(); wg.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Float32Array(8), 4)); this.work = new THREE.InstancedMesh(wg, m, 2); this.work.frustumCulled = false; this.work.visible = false; R.scene.add(this.work); }
    // the floor's own light: a chase of cells on the beat, a ring under you (an additive plane just over the dance floor)
    const fg = new THREE.PlaneGeometry(19, 32); fg.rotateX(-Math.PI / 2);
    const fm = Lit.shader(new THREE.ShaderMaterial({
      uniforms: { uK: { value: 0 }, uB: { value: 0 }, uN: { value: 0 }, uP: { value: new THREE.Vector2() }, uRing: { value: 0 }, uS: { value: 0 }, uCa: { value: new THREE.Color().fromArray(RIG.AMBER) }, uCb: { value: new THREE.Color().fromArray(RIG.PINK) },
        uDie: { value: -1 }, uO: { value: new THREE.Vector2() }, uHit: { value: Array.from({ length: RIG.HITS }, () => new THREE.Vector3()) }, uKh: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vW; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform float uLit, uK, uB, uN, uRing, uS, uDie, uKh; uniform vec2 uP, uO; uniform vec3 uCa, uCb; uniform vec3 uHit[${RIG.HITS}]; varying vec2 vW;
        void main() { vec2 c = floor(vW / 2.0), f = fract(vW / 2.0); float lane = mod(c.x + c.y + uN, 4.0), on = (lane < 0.5 ? 1.0 : 0.0) * (1.0 - uB);
          float edge = smoothstep(0.0, 0.12, f.x) * smoothstep(1.0, 0.88, f.x) * smoothstep(0.0, 0.12, f.y) * smoothstep(1.0, 0.88, f.y), cell = on * edge;
          if (uDie >= 0.0 && length((c + 0.5) * 2.0 - uO) < uDie) cell = 0.0;
          vec3 col = mix(uCa, uCb, mod(c.x + c.y, 2.0));
          float d = length(vW - uP), ring = uRing * exp(-pow((d - 1.25 - 0.15 * (1.0 - uB)) / 0.12, 2.0)), hit = 0.0;
          for (int i = 0; i < ${RIG.HITS}; i++) { vec3 h = uHit[i]; if (h.z > 0.0) hit += h.z * exp(-pow(length((c + 0.5) * 2.0 - h.xy) / 1.6, 2.0)); }
          gl_FragColor = vec4(((col * cell * 0.38 + vec3(1.0, 0.85, 0.7) * ring * 0.5 + vec3(uS) * 0.35) * uK + vec3(0.92, 0.94, 1.0) * edge * min(hit, 1.0) * 0.3 * uKh) * uLit, 1.0); }`,
    }));
    const floor = this.floor = new THREE.Mesh(fg, fm); floor.position.set(0, 0.03, -3); floor.frustumCulled = false; floor.renderOrder = 2; R.scene.add(floor);
    this.at = []; for (let i = 0; i < RIG.N; i++) this.at.push([(i % 4 - 1.5) * 4.4, RIG.Y, i < 4 ? -11 : 3]);
  },
  drop() { if (this.halves) { for (const h of this.halves) R.scene.remove(h), h.geometry.dispose(); this.halves[0].material.dispose(); this.halves = null; } this.work && (R.scene.remove(this.work), this.work.geometry.dispose(), this.work = null); this.pool && (R.scene.remove(this.pool), this.pool.geometry.dispose(), this.pool.material.dispose(), this.pool = null); this.fall && (R.scene.remove(this.fall), this.fall.geometry.dispose(), this.fall.material.dispose(), this.fall = null); this.beams && (R.scene.remove(this.beams), this.beams.geometry.dispose(), this.beams.material.dispose()); this.floor && (R.scene.remove(this.floor), this.floor.geometry.dispose(), this.floor.material.dispose()); this.beams = this.floor = null; this.S = null; this.dropped = false; this.strobeT = this.swell = 0; this.hits.length = 0; this.scr = 0; this.glance = null; this.dieT = -1; this.dir.length = this.inCam.length = this.wBase.length = 0; },
  // a strobe: at most 3 a second with every other flash in the game (FX.flashOK); a swell of the rig instead under reduced flashes
  strobe() { if (typeof Settings !== 'undefined' && Settings.get('flashes') < 0.5) { this.swell = 1; return; } if (Settings.get('flashes') <= 0 || !FX.flashOK()) return; this.strobeT = 0.07; },
  tick(dt) {
    const C = typeof Club !== 'undefined' ? Club : null, S = C && C.scene;
    if (!S || !C.active()) { if (this.beams) this.drop(); return; }
    if (this.S !== S) { this.drop(); this.S = S; this.build(); this.parried = S.parried || 0; }
    const K = this.k(), dead = !!S.dark || Campaign.stage >= 1, frozen = !!S.landed && !dead, h = typeof ClubDance !== 'undefined' ? ClubDance.heat : 0.5;
    this.beams.visible = this.floor.visible = K > 0; if (this.fall) this.fall.material.uniforms.uF.value = 1 + (RIG.FALL - 1) * Math.min(1, K); if (!this.beams.visible) { if (this.pool) this.pool.visible = false; if (this.halves) { for (const h of this.halves) h.visible = false; this.work.visible = false; } return; }
    if (this.pool && !dead) this.pool.visible = false; if (this.halves && !dead) { for (const h of this.halves) h.visible = false; this.work.visible = false; }
    if (dead) { this.after(S, dt, K); return; }
    this.dieT = -1;
    // (the body on the counter: the rig stops where it was through the bar of silence, the dancers too; the lights go after)
    if (frozen) { this.camCap(dt); return; }
    // the first few screams: the nearest beam glances at the screamer, white, under the flash limit; then it stops looking (step 6a.6; the
    // thinking room: a flick on every scream adds up to strobing, and a rig that stops looking is itself the wrongness)
    if ((S.scr || 0) > this.scr) { this.scr = S.scr; const w = S.scrW; if (w && this.scr <= RIG.GLANCES && Settings.get('flashes') >= 0.5 && FX.flashOK()) { let bi = 0, bd = 1e9; for (let i = 0; i < RIG.N; i++) { const dd = Math.hypot(this.at[i][0] - w.x, this.at[i][2] - w.z); if (dd < bd) { bd = dd; bi = i; } } this.glance = { i: bi, w, t: 0.28 }; } }
    if (this.glance && (this.glance.t -= dt) <= 0) this.glance = null;
    const s = C.songAt(S.t), b = s.n + s.beat, pulse = 1 - s.beat, hot = h >= RIG.DROP;
    // the drop: on the song's own drop when it plays (ClubMusic.dropped: the bar line after the rise), else once each time the heat reaches the top
    const music = typeof ClubMusic !== 'undefined' && ClubMusic.playing() && ClubMusic.part() === 'dance';
    if (music) { if (ClubMusic.dropped()) this.strobe(); } else if (hot && !this.dropped) { this.dropped = true; this.strobe(); } else if (h < RIG.DROP - 0.15) this.dropped = false;
    if ((S.parried || 0) > this.parried) { this.parried = S.parried; if (h > 0.6) this.strobe(); } // (a cup parried hot)
    this.strobeT = Math.max(0, this.strobeT - dt); this.swell = Math.max(0, this.swell - dt * 2.2);
    // (the room wild from the door, the thinking room 2026-11-05: half the rig lit at heat 0, all of it at the top; the colour's white only at the top)
    const sk = Math.min(1, typeof Settings !== 'undefined' ? Settings.get('flashes') : 1), strobe = this.strobeT > 0 ? 1 : 0, swell = Ease.outCubic(this.swell), lit = 4 + Math.round(4 * h), m = this.m || (this.m = new THREE.Matrix4()), q = this.q || (this.q = new THREE.Quaternion()), d = this.d || (this.d = new THREE.Vector3()), dn = this.dn || (this.dn = new THREE.Vector3(0, -1, 0)), sc = this.sc || (this.sc = new THREE.Vector3()), p = this.p || (this.p = new THREE.Vector3());
    const col = this.beams.geometry.attributes.aCol;
    for (let i = 0; i < RIG.N; i++) {
      const side = i % 2 ? 1 : -1, yaw = (i * 0.9) + side * b * Math.PI / 8 * (0.5 + h), tilt = 0.32 + 0.22 * Math.sin(b * Math.PI / 4 + i) + 0.12 * Math.cos(b * Math.PI) * side; // (a turn every four bars, crossing on the downbeat)
      const [x, y, z] = this.at[i], gl = this.glance && this.glance.i === i ? this.glance : null;
      if (gl) d.set(gl.w.x - x, 1.2 - y, gl.w.z - z).normalize(); else d.set(Math.sin(yaw) * Math.sin(tilt), -Math.cos(tilt), Math.cos(yaw) * Math.sin(tilt)).normalize();
      q.setFromUnitVectors(dn, d); m.compose(p.set(x, y, z), q, sc.set(RIG.R, RIG.LEN, RIG.R)); this.beams.setMatrixAt(i, m); (this.dir[i] || (this.dir[i] = new THREE.Vector3())).copy(d);
      const c = strobe || hot || gl ? RIG.WHITE : (Math.floor(s.bar / 2) + i) % 2 ? RIG.AMBER : RIG.PINK, on = gl ? 1.4 * sk : i < lit ? (0.5 + 0.5 * pulse) * (0.7 + 0.3 * h) : 0;
      col.setXYZW(i, c[0], c[1], c[2], (this.wBase[i] = Math.min(2.2, (on + swell * 0.8 + strobe * 1.6 * sk))));
    }
    this.beams.instanceMatrix.needsUpdate = true; col.needsUpdate = true; this.beams.material.uniforms.uK.value = K; this.camCap(dt);
    const u = this.floor.material.uniforms; u.uK.value = K * (0.25 + 0.75 * h + swell * 0.6); u.uB.value = s.beat; u.uN.value = Math.floor(b); u.uP.value.set(Player.x, Player.z); u.uRing.value = typeof ClubDance !== 'undefined' && ClubDance.on() ? Math.max(0, (h - 0.3) / 0.7) : 0; u.uDie.value = -1; u.uKh.value = 0; u.uS.value = strobe * sk; // (white, never red: the accessibility lane's WCAG note)
  },
  // no beam sits across the play camera for long (HQ, 2026-11-05, the step 6 strip: one white beam frozen over a third of the screen through
  // the bar of silence): a beam whose cone passes within a metre and a half of the camera fades to a quarter after INCAM seconds, and
  // comes back as it moves off
  camCap(dt) {
    const col = this.beams.geometry.attributes.aCol, c = R.camera.position, v = this.cv || (this.cv = new THREE.Vector3()); let any = false;
    for (let i = 0; i < RIG.N; i++) { const d = this.dir[i]; if (!d) continue; const [x, y, z] = this.at[i]; v.set(c.x - x, c.y - y, c.z - z); const t = v.dot(d), perp = Math.sqrt(Math.max(0, v.lengthSq() - t * t)), across = t > 0 && t < RIG.LEN + 1.5 && perp < RIG.R * t / RIG.LEN + 1.5;
      this.inCam[i] = across ? (this.inCam[i] || 0) + dt : Math.max(0, (this.inCam[i] || 0) - dt * 2); const k = this.inCam[i] > RIG.INCAM ? Math.max(0.25, 1 - (this.inCam[i] - RIG.INCAM) / 0.4) : 1;
      if (this.wBase[i] !== undefined) { col.setW(i, this.wBase[i] * k); any = true; } }
    if (any) col.needsUpdate = true;
  },
  // 00:17's lights out (step 6b.3): every lamp head throws the parry's welding sparks, the beams flicker three times on a falling envelope and
  // drop, the floor's chase dies cell by cell outward from the counter over 0.3 s. Then the dead rig (6c.1): one lamp hangs from its cable
  // and swings, lit at a tenth, a pendulum over the dark floor; the floor lights only under the fight (contact)
  after(S, dt, K) {
    const col = this.beams.geometry.attributes.aCol, u = this.floor.material.uniforms, m = this.m || (this.m = new THREE.Matrix4()), q = this.q || (this.q = new THREE.Quaternion()), d = this.d || (this.d = new THREE.Vector3()), dn = this.dn || (this.dn = new THREE.Vector3(0, -1, 0)), sc = this.sc || (this.sc = new THREE.Vector3()), p = this.p || (this.p = new THREE.Vector3());
    if (this.dieT < 0) { this.dieT = 0; const B = S.body || Player; u.uO.value.set(B.x, B.z); if (K > 0 && S.mid && Campaign.stage === 0) for (const [x, y, z] of this.at) FX.weld(x, y - 0.2, z, 10, { dir: [0, -1, 0], spread: 1.4, speed: [3, 9] }); }
    const PU = this.pool.material.uniforms.uPool.value; for (const q0 of PU) q0.z = 0; this.pool.visible = Campaign.stage >= 1; this.pool.material.uniforms.uK.value = K;
    const t = (this.dieT += dt), dying = S.mid && Campaign.stage === 0 && t < 0.5, fl = dying && (t < 0.08 || (t > 0.17 && t < 0.23) || (t > 0.32 && t < 0.36)) ? 1 - t / 0.5 : 0;
    u.uDie.value = dying ? t / 0.3 * 30 : 40; u.uK.value = dying ? K : 0;
    for (let i = 0; i < RIG.N; i++) {
      if (dying) { col.setW(i, fl * 1.2); continue; }
      const wk = RIG.WORK.indexOf(i);
      if (wk >= 0 && Campaign.stage >= 1) { const [x, y, z] = this.at[i], fk = Math.sin(t * 23.1 + i * 1.7) * Math.sin(t * 7.3 + i) > 0.9 ? 0.35 : 0.9 + 0.1 * Math.sin(t * 11 + i);
        q.set(0, 0, 0, 1); m.compose(p.set(x, y - 0.6, z), q, sc.set(RIG.R * 0.8, RIG.LEN, RIG.R * 0.8)); this.beams.setMatrixAt(i, m); col.setXYZ(i, 1, 0.93, 0.82); col.setW(i, 0.16 * fk);
        PU[wk].set(x, z, fk); continue; }
      if (i !== 1) { col.setW(i, 0); continue; }
      // (the swinging lamp: about 4.8 s a swing, across the floor's middle; a little white, never coloured again)
      const sw = 0.55 * Math.sin(t * 1.3); d.set(Math.sin(sw) * 0.94, -Math.cos(sw), 0.34).normalize(); q.setFromUnitVectors(dn, d); const [x, y, z] = this.at[i]; m.compose(p.set(x, y - 0.6, z), q, sc.set(RIG.R * 0.8, RIG.LEN, RIG.R * 0.8)); this.beams.setMatrixAt(i, m);
      col.setXYZ(i, RIG.WHITE[0], RIG.WHITE[1], RIG.WHITE[2]); col.setW(i, 0.1 * (0.85 + 0.15 * Math.sin(t * 9)));
      if (Campaign.stage >= 1) { const k = (y - 0.6) / Math.max(0.2, -d.y); PU[2].set(x + d.x * k, z + d.z * k, 0.7 * (0.85 + 0.15 * Math.sin(t * 9))); }
    }
    this.beams.instanceMatrix.needsUpdate = true; col.needsUpdate = true; this.beams.material.uniforms.uK.value = K;
    if (this.halves) { const on = Campaign.stage >= 1, HU = this.halves[0].material.uniforms, wc = this.work.geometry.attributes.aCol; HU.uK.value = K; this.work.visible = on;
      this.halves.forEach((h, j) => { h.visible = on; const sd = j ? 1 : -1, x = sd * RIG.HALF[0], z = RIG.HALF[1], fk = Math.sin(t * 19.7 + j * 2.3) * Math.sin(t * 6.1 + j) > 0.9 ? 0.35 : 0.9 + 0.1 * Math.sin(t * 13 + j);
        q.set(0, 0, 0, 1); m.compose(p.set(x, h.yb + 3.6, z), q, sc.set(RIG.R * 0.7, 3.8, RIG.R * 0.7)); this.work.setMatrixAt(j, m); wc.setXYZW(j, 1, 0.93, 0.82, on ? 0.2 * fk : 0); HU.uPool.value[j].set(x, z, on ? fk : 0); });
      this.work.instanceMatrix.needsUpdate = true; wc.needsUpdate = true; }
    // the floor's contacts, fading
    const H = u.uHit.value; for (let i = 0; i < RIG.HITS; i++) { const c = this.hits[i]; if (c) { c[3] -= dt; H[i].set(c[0], c[1], Math.max(0, c[2] * c[3] / RIG.HITLIFE)); } else H[i].set(0, 0, 0); }
    this.hits = this.hits.filter((c) => c[3] > 0); u.uKh.value = K; u.uRing.value = 0; u.uS.value = 0;
  },
};
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { ClubLights.tick(dt); } catch (e) { console.warn('clublights', e); } return t0.call(this, dt); }; }
// what lights the floor after 00:17: a blow landed on anyone (Enemy and Player takeHit), a parry (Combat.answer); each machine its own
{ const e0 = Enemy.prototype.takeHit; Enemy.prototype.takeHit = function (h) { const r = e0.call(this, h); try { ClubLights.contact(this.x, this.z, 1); } catch (e) { /* never the hit's */ } return r; }; }
{ const p0 = Player.takeHit; Player.takeHit = function (s) { const r = p0.call(this, s); try { ClubLights.contact(this.x, this.z, 0.8); } catch (e) { /* never the hit's */ } return r; }; }
{ const a0 = Combat.answer; Combat.answer = function (s, carried) { const r = a0.call(this, s, carried); try { ClubLights.contact(Player.x, Player.z, 1); } catch (e) { /* never the parry's */ } return r; }; }
