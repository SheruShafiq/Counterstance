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
const RIG = { N: 8, Y: 7.2, LEN: 8.5, R: 0.7, AMBER: [1.0, 0.62, 0.2], PINK: [1.0, 0.26, 0.62], WHITE: [1, 0.97, 0.92], DROP: 0.85 };
const ClubLights = {
  S: null, beams: null, floor: null, strobeT: 0, swell: 0, dropped: false, parried: 0,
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
    // the floor's own light: a chase of cells on the beat, a ring under you (an additive plane just over the dance floor)
    const fg = new THREE.PlaneGeometry(19, 32); fg.rotateX(-Math.PI / 2);
    const fm = Lit.shader(new THREE.ShaderMaterial({
      uniforms: { uK: { value: 0 }, uB: { value: 0 }, uN: { value: 0 }, uP: { value: new THREE.Vector2() }, uRing: { value: 0 }, uS: { value: 0 }, uCa: { value: new THREE.Color().fromArray(RIG.AMBER) }, uCb: { value: new THREE.Color().fromArray(RIG.PINK) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vW; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform float uLit, uK, uB, uN, uRing, uS; uniform vec2 uP; uniform vec3 uCa, uCb; varying vec2 vW;
        void main() { vec2 c = floor(vW / 2.0), f = fract(vW / 2.0); float lane = mod(c.x + c.y + uN, 4.0), on = (lane < 0.5 ? 1.0 : 0.0) * (1.0 - uB);
          float cell = on * smoothstep(0.0, 0.12, f.x) * smoothstep(1.0, 0.88, f.x) * smoothstep(0.0, 0.12, f.y) * smoothstep(1.0, 0.88, f.y);
          vec3 col = mix(uCa, uCb, mod(c.x + c.y, 2.0));
          float d = length(vW - uP), ring = uRing * exp(-pow((d - 1.25 - 0.15 * (1.0 - uB)) / 0.12, 2.0));
          gl_FragColor = vec4((col * cell * 0.38 + vec3(1.0, 0.85, 0.7) * ring * 0.5 + vec3(uS) * 0.35) * uK * uLit, 1.0); }`,
    }));
    const floor = this.floor = new THREE.Mesh(fg, fm); floor.position.set(0, 0.03, -3); floor.frustumCulled = false; floor.renderOrder = 2; R.scene.add(floor);
    this.at = []; for (let i = 0; i < RIG.N; i++) this.at.push([(i % 4 - 1.5) * 4.4, RIG.Y, i < 4 ? -11 : 3]);
  },
  drop() { this.beams && (R.scene.remove(this.beams), this.beams.geometry.dispose(), this.beams.material.dispose()); this.floor && (R.scene.remove(this.floor), this.floor.geometry.dispose(), this.floor.material.dispose()); this.beams = this.floor = null; this.S = null; this.dropped = false; this.strobeT = this.swell = 0; },
  // a strobe: at most 3 a second with every other flash in the game (FX.flashOK); a swell of the rig instead under reduced flashes
  strobe() { if (typeof Settings !== 'undefined' && Settings.get('flashes') < 0.5) { this.swell = 1; return; } if (Settings.get('flashes') <= 0 || !FX.flashOK()) return; this.strobeT = 0.07; },
  tick(dt) {
    const C = typeof Club !== 'undefined' ? Club : null, S = C && C.scene;
    if (!S || !C.active()) { if (this.beams) this.drop(); return; }
    if (this.S !== S) { this.drop(); this.S = S; this.build(); this.parried = S.parried || 0; }
    const K = this.k(), dead = !!S.dark || Campaign.stage >= 1, frozen = !!S.landed && !dead, h = typeof ClubDance !== 'undefined' ? ClubDance.heat : 0.5;
    this.beams.visible = this.floor.visible = K > 0 && !dead; if (!this.beams.visible) return;
    if (frozen) return; // (the body on the counter: the rig stops where it was, the song's dead air; the lights go after)
    const s = C.songAt(S.t), b = s.n + s.beat, pulse = 1 - s.beat, hot = h >= RIG.DROP;
    // the drop: on the song's own drop when it plays (ClubMusic.dropped: the bar line after the rise), else once each time the heat reaches the top
    const music = typeof ClubMusic !== 'undefined' && ClubMusic.playing() && ClubMusic.part() === 'dance';
    if (music) { if (ClubMusic.dropped()) this.strobe(); } else if (hot && !this.dropped) { this.dropped = true; this.strobe(); } else if (h < RIG.DROP - 0.15) this.dropped = false;
    if ((S.parried || 0) > this.parried) { this.parried = S.parried; if (h > 0.6) this.strobe(); } // (a cup parried hot)
    this.strobeT = Math.max(0, this.strobeT - dt); this.swell = Math.max(0, this.swell - dt * 2.2);
    const sk = Math.min(1, typeof Settings !== 'undefined' ? Settings.get('flashes') : 1), strobe = this.strobeT > 0 ? 1 : 0, swell = Ease.outCubic(this.swell), lit = 2 + Math.round(6 * h), m = this.m || (this.m = new THREE.Matrix4()), q = this.q || (this.q = new THREE.Quaternion()), d = this.d || (this.d = new THREE.Vector3()), dn = this.dn || (this.dn = new THREE.Vector3(0, -1, 0)), sc = this.sc || (this.sc = new THREE.Vector3()), p = this.p || (this.p = new THREE.Vector3());
    const col = this.beams.geometry.attributes.aCol;
    for (let i = 0; i < RIG.N; i++) {
      const side = i % 2 ? 1 : -1, yaw = (i * 0.9) + side * b * Math.PI / 8 * (0.5 + h), tilt = 0.32 + 0.22 * Math.sin(b * Math.PI / 4 + i) + 0.12 * Math.cos(b * Math.PI) * side; // (a turn every four bars, crossing on the downbeat)
      d.set(Math.sin(yaw) * Math.sin(tilt), -Math.cos(tilt), Math.cos(yaw) * Math.sin(tilt)).normalize(); q.setFromUnitVectors(dn, d);
      const [x, y, z] = this.at[i]; m.compose(p.set(x, y, z), q, sc.set(RIG.R, RIG.LEN, RIG.R)); this.beams.setMatrixAt(i, m);
      const c = strobe || hot ? RIG.WHITE : (Math.floor(s.bar / 2) + i) % 2 ? RIG.AMBER : RIG.PINK, on = i < lit ? (0.5 + 0.5 * pulse) * (0.55 + 0.45 * h) : 0;
      col.setXYZW(i, c[0], c[1], c[2], Math.min(2.2, (on + swell * 0.8 + strobe * 1.6 * sk)));
    }
    this.beams.instanceMatrix.needsUpdate = true; col.needsUpdate = true; this.beams.material.uniforms.uK.value = K;
    const u = this.floor.material.uniforms; u.uK.value = K * (0.25 + 0.75 * h + swell * 0.6); u.uB.value = s.beat; u.uN.value = Math.floor(b); u.uP.value.set(Player.x, Player.z); u.uRing.value = typeof ClubDance !== 'undefined' && ClubDance.on() ? Math.max(0, (h - 0.3) / 0.7) : 0; u.uS.value = strobe * sk; // (white, never red: the accessibility lane's WCAG note)
  },
};
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { ClubLights.tick(dt); } catch (e) { console.warn('clublights', e); } return t0.call(this, dt); }; }
