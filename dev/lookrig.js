// The style frames' lighting rig (HQ, 2026-11-04, the art-direction lane): the user, after playing the story: "one of the biggest standout
// things is confliction between our black characters and even darker envoirnment... and next to no lighting... it doesnt work. Our art
// direction is a mess." Three ways to light the same night, as a preview only: dev-only, loaded by dev/scenarios/style-frames.js (or by
// hand in a dev console: await import('/dev/lookrig.js'); LookRig.set('A')), never in index.html's files, so the live look is untouched
// until the user picks. 'now' is the game as it ships.
//   A, lit dark: the world's surfaces lifted to readable mid-darks; the practicals cast wider pools, the haze catches them; every figure
//      takes a key from the practicals near it (the same sources the floor takes) and a rim from them where they sit behind it.
//   B, backlit: lit haze and bright backgrounds behind the action (the fog warm and lit, Blade Runner 2049's Las Vegas); the figures crisp
//      silhouettes with a strong rim from behind the camera's line, little key.
//   C, neon colour: the practicals recoloured teal, magenta and amber and pushed, coloured bounce on figures and ground (Cyberpunk:
//      Edgerunners, Blade Runner 2049's streets), still night.
//   D, the lifted floor: the ground a cool slate wet street, a contact shadow under each figure, the rest as now; DB: D under B's haze.
// Rule 3 holds in all three: everything the rig adds sits before the figures' `col *= uLit` and in the town's practical light, fog and
// background, which a parry's blackout already scales (Lit, FX.lit); docs/RESEARCH.md "Style frames: dark characters on a dark night".
'use strict';
(() => {
  if (window.LookRig) return;
  const C = (h) => new THREE.Color(h), C0 = new THREE.Color(0);
  const MODES = {
    now: null,
    A: { room: 0.6, srcR: 1.8, srcC: 1.6, fall: 1.2, reach: 1.7, fog: C('#0d1018'), fogD: 0.011, bg: C('#090a10'), haze: 2, key: 0.14, rim: 1.6, camRim: 0.3, camRimC: C('#9fb4d8') },
    B: { room: 0.1, srcR: 1.2, srcC: 1.3, fall: 1.4, reach: 1.5, fog: C('#9a5c30'), fogD: 0.042, bg: C('#c07a44'), haze: 2, key: 0.0, rim: 1.4, camRim: 2.6, figFog: false, camRimC: C('#ffd2a0') },
    C: { room: 0.3, srcR: 1.9, srcC: 1.9, fall: 1.1, reach: 1.7, fog: C('#14071e'), fogD: 0.014, bg: C('#0c0516'), haze: 2, key: 0.19, rim: 2.0, camRim: 0.5, camRimC: C('#ff3fb4'),
      neon: [C('#19e0ff'), C('#ff2fa6'), C('#ffa53a')] },
    // D, the lifted floor (HQ, 2026-11-04, the user on the sheet: "Why's the floor black to begin with???"; the reference: Hornet in 3D,
    // a pale ground under a dark-and-accent figure, almost no light): the play camera looks mostly at the ground, so the ground is what
    // a figure is read against. Walls, fronts and sky as now; every upward face a cool mid-grey wet street (its puddles darker, the
    // practicals' pools and mirrors on top), a soft contact shadow under each figure; the figures as they are, no key
    D: { floor: C('#46546a') },
  };
  MODES.DB = { ...MODES.B, floor: MODES.D.floor }; // D's floor under B's lit haze, for depth
  const U = { uSKey: { value: 0 }, uSRim: { value: 0 }, uSCamRim: { value: 0 }, uSCamRimC: { value: new THREE.Color(0) }, uSFall: { value: 2 }, uSReach: { value: 1 } };
  const DECL = `uniform vec4 townSources[32]; uniform vec3 townColors[32]; uniform float uSKey, uSRim, uSCamRim, uSFall, uSReach; uniform vec3 uSCamRimC;
vec3 styleLight(vec3 n, vec3 W, vec3 V, float edge) {
  if (uSKey + uSRim + uSCamRim <= 0.0) return vec3(0.0); vec3 key = vec3(0.0), rim = vec3(0.0);
  for (int i = 0; i < 32; i++) { vec3 D = townSources[i].xyz - W; float dl = max(length(D), 0.05), r = max(1.0, townSources[i].w) * uSReach; float a = 1.0 - dl / r; if (a <= 0.0) continue;
    a = pow(a, uSFall); vec3 L = D / dl; float nl = dot(n, L); key += townColors[i] * a * smoothstep(0.05, 0.6, nl); // (a hard terminator: the lit planes take it, the rest stays the figure's black)
    rim += townColors[i] * a * smoothstep(0.45, 0.85, edge) * clamp(nl + 0.35, 0.0, 1.0) * clamp(0.5 - dot(V, L) * 0.6, 0.0, 1.0); }
  vec3 Lb = normalize(-V + vec3(0.0, 0.35, 0.0));
  return key * uSKey + rim * uSRim + uSCamRimC * uSCamRim * smoothstep(0.42, 0.85, edge) * clamp(dot(n, Lb) + 0.4, 0.0, 1.0); }
`;
  const UF = { uLookFloor: { value: new THREE.Color(0) }, uLookFeet: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) } };
  // the floor's light, added after the town's own (TownLook.glsl) and before its edge lines, cut with the world's light (townLit): tN and
  // puddle are the town shader's own; each figure's soft shadow (x, z, radius, the feet's height) darkens it under them
  const FLOOR = `{ float fl = smoothstep(.8, .97, tN.y); if (fl > 0. && uLookFloor.r + uLookFloor.g + uLookFloor.b > 0.) { float sh = 1.;
  for (int i = 0; i < 8; i++) { vec4 f = uLookFeet[i]; if (f.z <= 0.) continue; vec2 d = townP.xz - f.xy; sh *= 1. - .8 * exp(-dot(d, d) / (f.z * f.z) * 2.) * smoothstep(1.2, 0., abs(townP.y - f.w)); }
  outgoingLight += uLookFloor * fl * (1. - .3 * puddle) * sh * townLit * townLight; } }
`;
  const R0 = { room: TownLook.ROOM, bg: R.bg.clone(), haze: Settings.get('townHaze') };
  const L = window.LookRig = {
    mode: 'now', patched: 0, skipped: 0, floors: 0, extra: [],
    // every figure material (inkMats: the heroes, the cast, the enemies), once each: the rig's light added before lights-out takes it
    patch() {
      for (const m of inkMats) { if (m._lookRig) continue; m._lookRig = true; const f = m.fragmentShader;
        if (!f.includes('col *= uLit;') || !f.includes('float edge')) { this.skipped++; continue; }
        m.fragmentShader = f.replace('void main() {', DECL + 'void main() {').replace('col *= uLit;', 'col += styleLight(n, vW, vV, edge); col *= uLit;');
        Object.assign(m.uniforms, U, { townSources: { value: TownArt.sources }, townColors: { value: TownArt.sourceColors } }); m.needsUpdate = true; this.patched++; }
      // the town's lit materials (TownArt.material's onBeforeCompile carries TownLook.glsl): the floor's light, once each
      R.world.traverse((o) => { const m = o.material; if (!m || m._lookFloor || !m.onBeforeCompile || !String(m.onBeforeCompile).includes('TownLook.glsl')) return; m._lookFloor = true;
        const c0 = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { c0(sh, r); Object.assign(sh.uniforms, UF);
          sh.fragmentShader = sh.fragmentShader.replace('uniform float townLight;', 'uniform float townLight; uniform vec3 uLookFloor; uniform vec4 uLookFeet[8];').replace('if(townEdge>0.){', FLOOR + 'if(townEdge>0.){'); };
        const k0 = m.customProgramCacheKey.bind(m); m.customProgramCacheKey = () => k0() + '|lookFloor'; m.needsUpdate = true; this.floors++; });
    },
    set(id) { this.mode = MODES[id] === undefined ? 'now' : id; this.patch(); TownArt.lightFrame();
      const fog = !(this.cfg && this.cfg.figFog === false); for (const m of inkMats) if (m._lookRig && m.fog !== fog) { m.fog = fog; m.needsUpdate = true; } // (B: a silhouette stands in front of the haze, not in it)
      if (this.mode === 'now') { Settings.set('townHaze', R0.haze); TownLook.k = -1; TownLook.tick(); World.fogBase.copy(World.fogBaseTarget); World.fogDensity = World.fogDensityTarget; } return this.mode; },
    get cfg() { return MODES[this.mode]; },
  };
  // the practicals: wider and stronger, recoloured for C, every time the town picks its nearest 32
  const lf = TownArt.lightFrame; TownArt.lightFrame = function () { const r = lf.apply(this, arguments), M = L.cfg; if (!M) return r;
    for (let i = 0; i < 32; i++) { const s = this.sources[i]; if (s.y < -50) continue; s.w *= M.srcR ?? 1;
      if (M.neon) { const l = this.lights[i], c = M.neon[Math.abs(Math.round((l ? l.x * 0.37 + l.z * 0.11 : i))) % 3]; this.sourceColors[i].copy(c).multiplyScalar(Settings.get('townGlow')); }
      this.sourceColors[i].multiplyScalar(M.srcC ?? 1); }
    return r; };
  // the room's trace, the fog and the background, every frame before the town's own frame runs (render.js scales fog and background by FX.lit)
  const r0 = R.render; R.render = function () { const M = L.cfg; L.patch();
    TownLook.ROOM = M && M.room !== undefined ? M.room : R0.room; R.bg.copy(M && M.bg ? M.bg : R0.bg);
    if (M && M.fog) { World.fogBase.copy(M.fog); World.fogBaseTarget.copy(M.fog); World.fogColor.copy(M.fog); World.fogDensity = World.fogDensityTarget = M.fogD; }
    if (M && M.haze !== undefined) Settings.set('townHaze', M.haze);
    U.uSKey.value = (M && M.key) || 0; U.uSRim.value = (M && M.rim) || 0; U.uSCamRim.value = (M && M.camRim) || 0; if (M && M.camRimC) U.uSCamRimC.value.copy(M.camRimC); U.uSFall.value = (M && M.fall) || 2; U.uSReach.value = (M && M.reach) || 1;
    UF.uLookFloor.value.copy(M && M.floor ? M.floor : C0); const F = UF.uLookFeet.value; let n = 0;
    for (const b of [Player, ...L.extra, ...Enemies.list.filter((e) => e.alive)]) { if (n >= 8 || !b) continue; F[n++].set(b.x, b.z, 0.55, b.y || 0); } for (; n < 8; n++) F[n].set(0, 0, 0, 0);
    return r0.apply(this, arguments); };
})();
