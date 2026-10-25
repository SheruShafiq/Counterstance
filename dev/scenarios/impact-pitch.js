// The impact system's booth (CS-239, 2026-10-24, docs/PITCH_impact_2026-10-24.md). Part "today": what each attack class leaves on the
// world now, from the play camera over its life (the moment, 0.5 s, 3 s, 10 s) and at 0.7 m (0.5 s, 3 s), with the numbers (quads,
// shards, decals, marks, chunks, draw calls). Part "mock": the three options mocked up HERE, nothing in js/: one shape each of a point, a
// line, an arc, a cone and a disc, today's answer in the first row, then A (the scar stamped flat and lit as relief), B (the surface
// carved: real relief), C (the films' air: dust in the blow's shape, the ring, a dark dusting), from the play camera and at 0.7 m.
//   node dev/tools/run.mjs dev/scenarios/impact-pitch.js --arg part=today   → dev/shots/impact_today.png
//   node dev/tools/run.mjs dev/scenarios/impact-pitch.js --arg part=mock    → dev/shots/impact_mock_play.png, impact_mock_close.png
const P = Player, PART = ARGS.part || 'today', out = { errs: [] }, mocks = [];
// (the draw calls counted by hand: every visible mesh in the scene, its triangles times its instances; renderer.info resets before a read here)
const info = () => { let calls = 0, tris = 0; R.scene.traverse((o) => { if (!o.visible || !o.isMesh || !o.geometry) return; const g = o.geometry, n = g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0), k = o.isInstancedMesh ? o.count : (g.instanceCount ?? 1); if (k <= 0) return; calls++; tris += n * k; });
  return { calls, tris: Math.round(tris), quads: FX.add_.n + FX.norm_.n, shards: FX.list.filter((p) => p.shard).length, decals: Decals.list.length, marks: Destruct.marks.rows.length, chunks: Breakables.chunks.length, craters: Destruct.craters.length }; };
const delta = (a, b) => { const d = {}; for (const k in b) d[k] = b[k] - a[k]; return d; };
const fresh = (hero, x, z, yaw, station = 9) => {
  for (const m of mocks) { m.parent && m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); } mocks.length = 0;
  __reseed(7); Game.startPlayground(station); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; if (station === 9) Dojo.clear();
  P.setHero(hero, true); place(x, z, yaw); P.yaw = yaw; P.hp = P.maxHp; __run(0.8); Cam.pitch = 0.26; P.yaw = yaw; __run(0.4);
  FX.reset(); Breakables.chunks.length = 0; Breakables.dirty = true; Destruct.marks.clear(); Decals.clear(); Destruct.reset();
};
// the wall for the wall cases: the Climb's 9 m wall (station 4; dev/scenarios/destruct.js uses the same one), its +z face
const wall = () => Destruct.list.find((b) => Math.abs((b.x0 + b.x1) / 2 - 10) < 0.5 && Math.abs((b.z0 + b.z1) / 2 + 40) < 0.5);
const cells = { play: [], close: [] };
const grab = (list, label, x, y, z, size) => { const n0 = window.__cells.length; __cell(label, x, y, z, size); list.push(window.__cells.splice(n0, 1)[0]); };
const play = (list, label, x, y, z) => { Game.draw(0); grab(list, label, x, y + 0.25, z, 720); };
const close = (list, label, x, y, z, from) => { const c = R.camera; c.position.set(x + from[0], y + from[1], z + from[2]); c.lookAt(x, y, z); c.updateMatrixWorld(); Game.draw(0); grab(list, label, x, y, z, 520); };
const sheet = (list, name, cols) => { const rows = Math.ceil(list.length / cols), s = document.createElement('canvas'); s.width = cols * 300; s.height = rows * 300; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height); list.forEach((c, i) => g.drawImage(c, (i % cols) * 300, Math.floor(i / cols) * 300)); return fetch('/shot?name=' + name + '.png', { method: 'POST', body: s.toDataURL('image/png') }); };
const heroF = () => [Math.sin(P.yaw), Math.cos(P.yaw)];

// ─── part 1: today ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// (the Dojo floor, the hero 3 m back; the wall cases in front of the Climb's wall, the hero 1.7 m from its face)
const CASES = [
  { key: 'cut', hero: 'vee', wall: true, fire: () => P.startAttack('s1'), note: "Vee's slash into a wall: a gash scar; on the ground a cut leaves nothing" },
  { key: 'thrust', hero: 'vee', wall: true, fire: () => P.startAttack('s3'), note: "Vee's thrust into a wall: the same gash; no hole" },
  { key: 'slam', hero: 'vee', at: 1.2, fire: (ip, f) => P.groundSlam(1, f, false, 'slam'), note: "the fall cut's slam (groundSlam 'slam')" },
  { key: 'dive', hero: 'vee', at: 0, fire: () => P.diveImpact(40), note: 'a 144 km/h dive (diveImpact 40)' },
  { key: 'shot', hero: 'clyde', wall: true, fire: () => tap('Mouse0'), note: "Clyde's shot into a wall: a pock" },
  { key: 'blast', hero: 'clyde', at: 2.5, fire: (ip) => Heavy.burst(P, ip[0], ip[1], ip[2], 2.5, false), note: "Clyde's burst (Heavy.burst R 2.5)" },
  { key: 'beam', hero: 'clyde', at: 8, fire: () => Gun.beam(P, 1, false), note: "the Sun Gun's beam: a crater every 12 m along it" },
  { key: 'counter', hero: 'vee', at: 4, fire: (ip) => Game.kaguraCrash({ hit: ip, side2: [1, 0], debt: 20, dmg: 100, t: 0, phase: 'dive', targets: [], wounds: null }), note: "the dragon's crash (kaguraCrash: Destruct.damage point, force 9)" },
  { key: 'star', hero: 'vee', at: 5, fire: (ip, f) => Destruct.damage({ kind: 'line', from: [P.x, P.y + 1.2, P.z], to: [P.x + f[0] * 14, P.y + 1.2, P.z + f[1] * 14], radius: 2.2, force: 10, ground: true }), note: "the Star's trench (its world call: Destruct.damage line, force 10)" },
];
async function today() {
  out.today = {};
  for (const C of CASES) {
    try {
      let W = null; if (C.wall) { fresh(C.hero, 0, 0, Math.PI, 4); W = wall(); if (!W) throw new Error('no wall'); place((W.x0 + W.x1) / 2, W.z1 + 1.7, Math.PI); P.yaw = Math.PI; __run(0.5); P.yaw = Math.PI; } else fresh(C.hero, -95, 7, 0);
      const f = heroF(), ip = C.wall ? [P.x, P.y + 1.05, W.z1] : [P.x + f[0] * C.at, P.y, P.z + f[1] * C.at];
      const from = C.wall ? [0.1, 0.05, 0.7] : [-f[0] * 0.55, 0.45, -f[1] * 0.55];
      Game.draw(0); const base = info();
      C.fire(ip, f); __run(2 / 60);
      play(cells.play, `${C.key} · +2 frames`, ...ip);
      __run(0.47); play(cells.play, `${C.key} · 0.5 s`, ...ip); const at05 = delta(base, info()); close(cells.close, `${C.key} · 0.7 m · 0.5 s`, ...ip, from);
      __run(2.5); play(cells.play, `${C.key} · 3 s`, ...ip); close(cells.close, `${C.key} · 0.7 m · 3 s`, ...ip, from);
      __run(7); play(cells.play, `${C.key} · 10 s`, ...ip); const at10 = delta(base, info());
      out.today[C.key] = { note: C.note, at05, at10, state: P.state };
    } catch (e) { out.errs.push(`${C.key}: ${e && e.stack || e}`); }
  }
  // one sheet: each case a row of six (the play camera's four moments, then the 0.7 m pair)
  const rows = []; for (let i = 0; i < CASES.length; i++) rows.push(...cells.play.slice(i * 4, i * 4 + 4), ...cells.close.slice(i * 2, i * 2 + 2));
  await sheet(rows, 'impact_today', 6);
}

// ─── part 2: the mockups ───────────────────────────────────────────────────────────────────────────────────────────────────────
// Five shapes with an energy E (0..1): the mark's width, depth and the debris' mass all come from it; nothing is authored per shape.
const SHAPES = [
  { key: 'point', E: 0.45, W: 0.22, L: 0.5, ang: 0, note: 'a thrust, a round' },
  { key: 'line', E: 0.6, W: 0.14, L: 1.1, ang: 0, note: "a cut's path" },
  { key: 'arc', E: 0.7, W: 0.16, L: 1.5, ang: 0.95, note: "a swing's sweep" },
  { key: 'cone', E: 0.8, W: 0.22, L: 3.2, ang: 0.42, note: 'a blast, a beam' },
  { key: 'disc', E: 1, W: 0.3, L: 1.6, ang: 0, note: 'a slam, a landing' },
];
const STONE = ['#9a90a4', '#b8aec0', '#7e7488', '#8a8094'];
// what the shape throws, and the dust it raises: a point radially, a line to its two sides, an arc outward along it, a cone forward, a
// disc up as a column. air: the films' dust (a puff 6 frames, a flat cloud forward, a column that hangs 2 s on a base ring with a fireball)
function debris(S, ip, f, air) {
  const [x, y, z] = ip, r = [f[1], -f[0]], E = S.E, n = Math.round(6 + 26 * E);
  const at = (t) => S.key === 'line' ? [x + f[0] * (t * 2 - 1) * S.L, z + f[1] * (t * 2 - 1) * S.L]
    : S.key === 'arc' ? (() => { const a = (t * 2 - 1) * S.ang; return [x + (f[0] * Math.cos(a) + r[0] * Math.sin(a)) * S.L, z + (f[1] * Math.cos(a) + r[1] * Math.sin(a)) * S.L]; })()
    : S.key === 'cone' ? [x + f[0] * t * S.L * 0.5, z + f[1] * t * S.L * 0.5] : [x, z];
  const dirAt = (i, p) => {
    if (S.key === 'point') { const a = crand(0, TAU); return [Math.cos(a), 0.9, Math.sin(a)]; }
    if (S.key === 'line') { const s = i % 2 ? 1 : -1; return [r[0] * s, 0.7, r[1] * s]; }
    if (S.key === 'arc') { const dx = p[0] - x, dz = p[1] - z, L = Math.hypot(dx, dz) || 1; return [dx / L, 0.6, dz / L]; }
    if (S.key === 'cone') { const a = crand(-S.ang, S.ang); return [f[0] * Math.cos(a) + r[0] * Math.sin(a), 0.3, f[1] * Math.cos(a) + r[1] * Math.sin(a)]; }
    const a = crand(0, TAU); return [Math.cos(a) * 0.35, 1.6, Math.sin(a) * 0.35];
  };
  for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n), d = dirAt(i, p), sp = crand(2.5, 5 + 7 * E);
    FX.shard(p[0] + crand(-0.1, 0.1), y + 0.05, p[1] + crand(-0.1, 0.1), d[0] * sp, d[1] * sp + 1, d[2] * sp, { size: crand(0.03, 0.06 + 0.1 * E), color: cpick(STONE), life: crand(1, 1.8), grav: 22 });
    if (cchance(0.4)) FX.spark(p[0], y + 0.05, p[1], d[0] * sp, d[1] * sp + 1, d[2] * sp, { color: cchance(0.15) ? '#ffb070' : '#d8d0e0', life: crand(0.2, 0.45), grav: 22, drag: 0, len: 0.06, width: 0.02 }); }
  const spread = S.key === 'point' ? 1 : S.key === 'disc' ? 1.4 : 2.2, dn = Math.round(spread * ((air ? 6 : 5) + (air ? 10 : 7) * E)), life = air ? [0.22 + 0.25 * E, 0.35 + 1.0 * E] : [0.4, 0.9], col = air ? '#6e6068' : '#a08c96';
  for (let i = 0; i < dn; i++) { const p = at((i + 0.5) / dn), d = dirAt(i, p); FX.dust(p[0] + crand(-0.2, 0.2), y, p[1] + crand(-0.2, 0.2), 1, { dir: [d[0], d[2]], speed: air ? 2 + 5 * E : 2, size: air ? [0.3, 0.5 + 0.9 * E] : [0.25, 0.6], life, up: air ? 0.5 + 1.5 * E * (S.key === 'disc' ? 2 : 0.4) : 0.8, color: col }); }
  if (S.key === 'disc' && air) { // the Slam's answer: a fireball frame, the base ring rolling out, a column that hangs, embers
    FX.glow(x, y + 0.5, z, 1.4, '#ff9a3a', 0.12); FX.keyLight(x, y + 0.6, z, 1.2, '#ffb070');
    FX.ring(x, y + 0.03, z, 0.3, S.L * 2.4, { color: '#8a7a84', life: 0.6, thick: 0.12, ground: true, add: false });
    for (let i = 0; i < 7; i++) FX.dust(x + crand(-0.35, 0.35), y + 0.2 + i * 0.45, z + crand(-0.35, 0.35), 4, { speed: 0.4, size: [0.7, 1.5], up: 2.2 + i * 0.6, life: [1.8, 2.8], color: '#6a5a62' });
    for (let i = 0; i < 18; i++) FX.ember(x + crand(-0.5, 0.5), y + 0.2, z + crand(-0.5, 0.5), { vy: crand(1.5, 4), life: crand(0.5, 1.4), color: cchance(0.4) ? '#ffe28a' : '#ff6a2a' });
  }
}
// the one carve every shape falls out of (shared by A and B): a signed distance to the shape, a torn edge, a bowl, a lip, fissures
const SDF = /* glsl */`
  uniform vec3 uC; uniform vec2 uD; uniform int uShape; uniform float uW, uL, uAng, uDepth, uHeat, uSeed, uT;
  float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
  float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0); return length(pa - ba * t); }
  vec2 frame(vec2 w){ vec2 p = w - uC.xz; return vec2(dot(p, uD), dot(p, vec2(-uD.y, uD.x))); }
  float sdf(vec2 q){
    if (uShape == 0) return length(q) - uW * 0.6;
    if (uShape == 1) return sdSeg(q, vec2(-uL, 0.0), vec2(uL, 0.0)) - uW * 0.35;
    if (uShape == 2) { float r = length(q), a = atan(q.y, q.x); return max(abs(r - uL), max(abs(a) - uAng, 0.0) * r) - uW * 0.35; }
    if (uShape == 3) { float d = length(q), a = atan(q.y, q.x); return max(max(abs(a) - uAng, 0.0) * d, d - uL) - uW * 0.2; }
    return length(q) - uL * 0.55;
  }
  float cracks(vec2 q){
    if (uShape == 1 || uShape == 3) return 9.0;
    float m = 9.0;
    for (int i = 0; i < 7; i++) { float fi = float(i); float a = fi * 0.8976 + (h1(vec2(uSeed, fi)) - 0.5) * 0.7; float len = (uShape == 0 ? uW * 2.4 : uL * 0.9) * (0.6 + 0.8 * h1(vec2(fi, uSeed)));
      vec2 o = uShape == 2 ? vec2(cos(a), sin(a)) * uL : vec2(0.0); vec2 e = o + vec2(cos(a), sin(a)) * len;
      vec2 mid = (o + e) * 0.5 + vec2(-sin(a), cos(a)) * len * (h1(vec2(fi * 3.1, uSeed)) - 0.5) * 0.5;
      m = min(m, min(sdSeg(q, o, mid), sdSeg(q, mid, e))); }
    return m;
  }
  float carve(vec2 q){
    float d = sdf(q); float edge = uW * (0.8 + 0.6 * vn(q * 4.0 + uSeed));
    float inside = 1.0 - smoothstep(-edge * 0.2, edge, d);
    float bowl = -uDepth * pow(inside, 0.7);
    float lip = uDepth * 0.28 * exp(-pow((d - edge * 0.9) / (edge * 0.6), 2.0));
    float fis = -uDepth * 0.45 * (1.0 - smoothstep(0.0, 0.03, cracks(q)));
    return bowl + lip + fis;
  }
  vec3 gradW(vec2 q){ float e = 0.02; float dx = (carve(q + vec2(e, 0.0)) - carve(q - vec2(e, 0.0))) / (2.0 * e), dy = (carve(q + vec2(0.0, e)) - carve(q - vec2(0.0, e))) / (2.0 * e); return vec3(dx * uD.x - dy * uD.y, 0.0, dx * uD.y + dy * uD.x); }
`;
// the look, shared: the pit black (no light reaches it), the lip and the wall a thin bright amber line where they face the fire light,
// and a fresh scar hot along its cut, cooling to a dark red, then to nothing (uHeat 1 → 0)
const LOOK = /* glsl */`
  uniform vec3 uLight, uMoon;
  vec4 look(vec2 q, float D, vec3 gw, vec3 n, float ambient){
    float depthMask = clamp(-D / max(uDepth, 1e-4), 0.0, 1.0), lipMask = clamp(D / (uDepth * 0.28 + 1e-4), 0.0, 1.0), slope = length(gw.xz);
    float a = max(smoothstep(0.0, 0.08, depthMask), smoothstep(0.0, 0.3, lipMask));
    float lit = max(dot(n, uLight), 0.0), moon = max(dot(n, uMoon), 0.0);
    vec3 dark = vec3(0.02, 0.014, 0.02) * (1.0 - 0.7 * depthMask) * (ambient + moon * 0.6);
    vec3 warm = vec3(1.0, 0.62, 0.28);
    float rim = smoothstep(0.35, 1.6, slope) * lit * lit; // only the steep wall of the lip and the fissures, and only where they face the fire: one thin bright line on black
    vec3 col = dark + warm * rim * 0.85;
    float heat = uHeat * uHeat;
    float hot = smoothstep(0.3, 1.0, depthMask) * (0.35 + 0.65 * vn(q * 9.0 + uT * 0.3)) * 0.5 + smoothstep(0.2, 1.2, slope) * 0.6;
    col += mix(vec3(0.5, 0.08, 0.02), vec3(1.3, 0.75, 0.4), heat) * hot * heat * 0.55;
    return vec4(col, a);
  }
`;
const VERT_A = /* glsl */`varying vec3 vW; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;
const FRAG_A = SDF + LOOK + /* glsl */`varying vec3 vW;
  void main(){ vec2 q = frame(vW.xz); float D = carve(q); vec3 gw = gradW(q); vec3 n = normalize(vec3(-gw.x, 1.0, -gw.z)); vec4 c = look(q, D, gw, n, 0.35); if (c.a < 0.01) discard; gl_FragColor = c; }`;
const VERT_B = SDF + /* glsl */`varying vec3 vW; varying vec3 vN; varying float vD; varying vec2 vQ;
  void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vec2 q = frame(wp.xz); float D = carve(q); wp.y += D; vec3 gw = gradW(q); vN = normalize(vec3(-gw.x, 1.0, -gw.z)); vW = wp.xyz; vD = D; vQ = q; gl_Position = projectionMatrix * viewMatrix * wp; }`;
const FRAG_B = SDF + LOOK + /* glsl */`varying vec3 vW; varying vec3 vN; varying float vD; varying vec2 vQ;
  void main(){ vec3 gw = gradW(vQ); vec4 c = look(vQ, vD, gw, normalize(vN), 0.5); if (c.a < 0.02) discard; gl_FragColor = vec4(c.rgb, 1.0); }`;
const SHAPE_ID = { point: 0, line: 1, arc: 2, cone: 3, disc: 4 };
function mark(S, ip, f, relief) { // A: a flat plane over the floor; B: a subdivided patch whose vertices sink
  const size = 2 * (S.L + S.W + 0.6), seg = relief ? Math.min(220, Math.round(size / 0.028)) : 1;
  const g = new THREE.PlaneGeometry(size, size, seg, seg);
  const u = { uC: { value: new THREE.Vector3(ip[0], ip[1], ip[2]) }, uD: { value: new THREE.Vector2(f[0], f[1]) }, uShape: { value: SHAPE_ID[S.key] }, uW: { value: S.W }, uL: { value: S.L }, uAng: { value: S.ang }, uDepth: { value: 0.05 + 0.22 * S.E }, uHeat: { value: 1 }, uSeed: { value: 3.7 + SHAPE_ID[S.key] }, uT: { value: 0 },
    uLight: { value: new THREE.Vector3(-f[0] * 0.5 + 0.35, 0.75, -f[1] * 0.5).normalize() }, uMoon: { value: LightRig.moonDir.clone() } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: relief ? VERT_B : VERT_A, fragmentShader: relief ? FRAG_B : FRAG_A, transparent: !relief, depthWrite: !!relief, polygonOffset: !relief, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(ip[0], ip[1] + (relief ? 0.004 : 0.012), ip[2]); m.frustumCulled = false; R.world.add(m); mocks.push(m); m.t0 = Time.real;
  return m;
}
const tickMocks = () => { for (const m of mocks) { const t = Time.real - m.t0; m.material.uniforms.uHeat.value = Math.max(0, 1 - t / 1.8); m.material.uniforms.uT.value = t; } }; // (the cut cools in 1.8 s: the films' fireball is 4 frames, ours a glow that dies)
// today's answer to each shape, the real calls (a shot's splat, the Thunderclap's sweep, nothing for an arc, the cone's seven trails, the crater)
function todayShape(S, ip, f) {
  const [x, y, z] = ip;
  if (S.key === 'point') { Decals.add(x, z, y, { kind: 'splat', size: 0.35, color: '#050405', alpha: 0.8, life: 120 }); FX.chips(x, y, z, { dir: [-f[0], 0.3, -f[1]], n: 4, speed: [2, 6], size: [0.02, 0.05] }); }
  else if (S.key === 'line') Destruct.damage({ kind: 'sweep', from: [x - f[0] * S.L, y + 0.7, z - f[1] * S.L], to: [x + f[0] * S.L, y + 0.7, z + f[1] * S.L], radius: 0.7, force: 5, ground: true });
  else if (S.key === 'cone') Destruct.damage({ kind: 'cone', from: [x, y + 0.7, z], to: [x + f[0], y + 0.7, z + f[1]], radius: 1, force: 5, reach: S.L, angle: S.ang, ground: true });
  else if (S.key === 'disc') { Destruct.crater(x, y, z, S.L); Decals.add(x, z, y, { kind: 'scorch', size: 3.4, color: '#050304', alpha: 0.95, heat: 1.2, cool: 0.25, life: 45 }); P.groundCracks(x, y, z, 10, S.L * 1.3, { color: '#ffb070', width: 0.05, life: 2.4 }); FX.dust(x, y, z, 20, { speed: 5, size: [0.3, 0.8] }); }
}
const OPTIONS = [
  { key: 'today', fire: (S, ip, f) => todayShape(S, ip, f) },
  { key: 'A scar', fire: (S, ip, f) => { mark(S, ip, f, false); debris(S, ip, f, false); FX.keyLight(ip[0], ip[1] + 0.5, ip[2], 0.8 + S.E, '#ffb070'); } },
  { key: 'B carve', fire: (S, ip, f) => { mark(S, ip, f, true); debris(S, ip, f, false); FX.keyLight(ip[0], ip[1] + 0.5, ip[2], 0.8 + S.E, '#ffb070'); } },
  { key: 'C air', fire: (S, ip, f) => { debris(S, ip, f, true); Decals.add(ip[0], ip[2], ip[1], { kind: 'splat', size: S.key === 'disc' ? S.L * 1.3 : S.L * 0.5 + 0.3, color: '#0b0809', alpha: 0.5, life: 20 }); } },
];
async function mock() {
  out.mock = {};
  for (const O of OPTIONS) for (const S of SHAPES) {
    try {
      fresh('vee', -95, 7, 0); const f = heroF(), ip = [P.x + f[0] * 3.2, P.y, P.z + f[1] * 3.2], from = [-f[0] * 0.55, 0.45, -f[1] * 0.55];
      Game.draw(0); const base = info();
      O.fire(S, ip, f); __run(0.1, tickMocks); play(cells.play, `${O.key} · ${S.key} · 0.1 s`, ...ip);
      __run(0.4, tickMocks); Game.draw(0); const cost = delta(base, info()); close(cells.close, `${O.key} · ${S.key} · 0.7 m · 0.5 s`, ...ip, from);
      __run(2.5, tickMocks); play(cells.play, `${O.key} · ${S.key} · 3 s`, ...ip); close(cells.close, `${O.key} · ${S.key} · 0.7 m · 3 s`, ...ip, from);
      out.mock[`${O.key} ${S.key}`] = cost;
    } catch (e) { out.errs.push(`${O.key} ${S.key}: ${e && e.stack || e}`); }
  }
  await sheet(cells.play, 'impact_mock_play', 10); await sheet(cells.close, 'impact_mock_close', 10);
}
if (PART === 'today') await today(); else await mock();
out.harness = __errs.slice(0, 3);
return out;
