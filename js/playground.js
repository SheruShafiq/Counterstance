// ─── Counterstance 3D · the movement playground ─────────────────────────────
// A test range for every move in GDD chapter 1, one station each. No enemies,
// a solid floor, Weight to spend, and labels on everything.
//
//   TAB  the menu: go to any station, summon any enemy or hazard, anywhere (the user, 2026-09-26)
//   T    again: the last thing you summoned (a sparring swordsman in front of you to start with)    H  clear
//   1–9, 0  jump to a station       G  +10 Weight          F3  movement readout
//   J / U / I  the Lab's drills, anywhere in the Playground: a swing, a heavy blow, a 5-hit flurry, thrown at you now (PG.triggerDummy)
//   F4 (or [ and ])  slow motion: 1.0× / 0.5× / 0.25×
//   In the dojo (0) the old keys still work: Y brute · O dancer · P duelist · K the one cut (U and I are the drills; gunner and caster: TAB)
// The Lab (2026-11-30): this is the plain /#playground/N, no flag: the procedural Vee (dress.js), one sparring dummy at a time, blows on
// demand, and no parry-teach time-stop (ParryTeach.off while you're here: a drill never freezes the world)
'use strict';

const PLAYGROUND = {
  kind: 'playground', title: 'PLAYGROUND', name: 'Every move, a place to try it',
  // player facing: 0 = +z, π/2 = +x, π = −z, −π/2 = −x
  stations: [
    { name: 'THE SQUARE', note: 'hold {jump}, let go: a charged jump · G for Weight', tnote: 'hold JUMP, let go: a charged jump', x: 0, y: 0, z: 12, yaw: Math.PI },
    { name: 'THE RUNWAY', note: 'tap {dash} to sprint · hold it while sprinting to charge · G for Weight', tnote: 'tap DASH to sprint · hold it while sprinting to charge', x: 12, y: 0, z: 34, yaw: Math.PI / 2 },
    { name: 'SLIDE HILL', note: '{slide} on the way down · jump out of it', x: -50, y: 12, z: -96, yaw: 0 },
    { name: 'THE ALLEY', note: 'jump in and steer along a wall · {jump} to kick across', x: 34.25, y: 0, z: -8, yaw: Math.PI },
    { name: 'THE CLIMB', note: 'jump into a wall and hold {jump}', x: -5, y: 0, z: -30, yaw: Math.PI },
    { name: 'THE HURDLES', note: 'sprint through them, or jump at them', x: -20, y: 0, z: 12, yaw: 0 },
    { name: 'THE GARDEN', note: 'hold {grapple} to aim the grapple, let go to fire', x: 55, y: 0, z: -40, yaw: Math.PI * 0.8 },
    { name: 'THE DROPS', note: 'hold {slide} in the air to dive', x: -60, y: 0, z: 44, yaw: 0 },
    { name: 'THE GAPS', note: 'jump, double jump, air dash', x: 18, y: 0, z: 65, yaw: Math.PI / 2 },
    { name: 'THE SANDBOX', note: 'TAB: summon anything · T: again · H: clear', tnote: 'SUMMON, top left: anything', x: -95, y: 0, z: 8, yaw: Math.PI },
  ],
};

Object.assign(World, {
  buildPlayground(G, L) {
    const E = 128;
    this.edge = false; this.floorY = 0; this.floorSolid = true;
    this.area = { x0: -E, x1: E, z0: -E, z1: E };
    this.fogBaseTarget.setRGB(0.12, 0.07, 0.13); this.fogDensityTarget = 0.006;
    const tex = this.roofTexture(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(60, 60);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(E * 2 + 8, E * 2 + 8), new THREE.MeshStandardMaterial({ color: '#4a3c4e', map: tex, roughness: 0.75, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2; G.add(floor);
    for (const [x, z, w, d] of [[0, -E - 1, E * 2 + 4, 2], [0, E + 1, E * 2 + 4, 2], [-E - 1, 0, 2, E * 2 + 4], [E + 1, 0, 2, E * 2 + 4]]) this.solid(G, { x, z, w, d, y0: 0, y1: 10, trim: true, perm: true }); // the edge of the world stays
    const S = L.stations, label = (i, y = 4.5) => this.label(G, S[i].x, S[i].y + y, S[i].z, `${i + 1} · ${S[i].name}`);
    // 1 · the square
    label(0); for (const [x, z] of [[-6, 6], [6, 6], [-6, 18], [6, 18]]) this.lantern(G, x, 0, z);
    // 2 · the runway: 100 m of straight, posts every ten metres
    label(1);
    for (let i = 1; i <= 10; i++) {
      const x = 12 + i * 10;
      for (const z of [29.4, 38.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 0.2), this.trimMat); p.position.set(x, 0.6, z); G.add(p); }
      this.label(G, x, 2.2, 29.4, `${i * 10} m`, 0.55);
    }
    // 3 · slide hill: a platform twelve metres up, a gentle slope and a steep one, and a bar to slide under
    label(2, 3);
    this.solid(G, { x: -50, z: -95, w: 24, d: 10, y0: 0, y1: 12, trim: true });
    this.ramp(G, { x: -56, z: -60, w: 10, d: 60, lo: 0, hi: 12, up: '-z' });   // 11°
    this.ramp(G, { x: -44, z: -75, w: 10, d: 30, lo: 0, hi: 12, up: '-z' });   // 22°
    this.sign(G, { x: -56, z: -24, w: 10, d: 0.6, y0: 1.15, y1: 1.8, color: '#ff3a55' });
    // 4 · the alley: two tall walls to run between, then panels to chain
    label(3);
    this.solid(G, { x: 31, z: -50, w: 1, d: 50, y0: 0, y1: 9, trim: true });
    this.solid(G, { x: 37.5, z: -50, w: 1, d: 50, y0: 0, y1: 9, trim: true });
    [[31, -90], [37.5, -105], [31, -120], [37.5, -135]].forEach(([x, z]) => this.solid(G, { x, z, w: 1, d: 10, y0: 0, y1: 9, trim: true }));
    this.solid(G, { x: 34.25, z: -152, w: 8, d: 8, y0: 0, y1: 3, trim: true });
    // 5 · the climb: walls from two metres to nine (the climb gets you about six)
    label(4);
    [2, 3, 4, 5, 6, 7, 9].forEach((h, i) => { const x = -20 + i * 5; this.solid(G, { x, z: -40, w: 3, d: 1.5, y0: 0, y1: h, trim: true }); this.label(G, x, h + 0.9, -39, `${h} m`, 0.6); });
    // 6 · the hurdles: vaults, then mantles
    label(5);
    [0.6, 0.9, 1.2, 1.6, 2.0, 2.4].forEach((h, i) => { const z = 20 + i * 6; this.solid(G, { x: -20, z, w: 4, d: 1.2, y0: 0, y1: h, plain: true }); this.label(G, -17, h + 0.5, z, `${h} m`, 0.5); });
    // 7 · the garden: pillars and a gantry to swing from
    label(6);
    [[60, -50, 14], [78, -58, 20], [95, -48, 26], [70, -78, 18], [90, -85, 30], [108, -70, 22], [62, -100, 24], [85, -108, 16]].forEach(([x, z, h]) => this.solid(G, { x, z, w: 3, d: 3, y0: 0, y1: h, trim: true }));
    this.solid(G, { x: 55, z: -122, w: 3, d: 3, y0: 0, y1: 28, trim: true });
    this.solid(G, { x: 105, z: -122, w: 3, d: 3, y0: 0, y1: 28, trim: true });
    this.plank(G, { x: 80, z: -122, w: 47, d: 1.2, y: 28 });
    // 8 · the drops: pads that throw you ten to two hundred and fifty metres up
    label(7);
    [10, 30, 60, 120, 250].forEach((h, i) => this.pad(G, { x: -70, z: 52 + i * 12, r: 1.6, h, label: `${h} m` }));
    // 9 · the gaps: platforms four metres up, each gap two metres wider than the last
    label(8);
    this.ramp(G, { x: 31.25, z: 65, w: 12.5, d: 8, lo: 0, hi: 4, up: '+x' });
    let x0 = 37.5;
    [0, 4, 6, 8, 10, 12, 14].forEach((gap, i) => { x0 += gap; this.solid(G, { x: x0 + 2.5, z: 65, w: 5, d: 8, y0: 0, y1: 4, trim: true }); if (i) this.label(G, x0 - gap / 2, 5, 65, `${gap} m`, 0.6); x0 += 5; });
    // 10 · the dojo: a ring on the floor to fight in, lanterns round it
    label(9);
    const ring = new THREE.Mesh(new THREE.RingGeometry(13.6, 14, 96), new THREE.MeshBasicMaterial({ color: '#ff3a55', transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(-95, 0.02, 0); G.add(ring);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; this.lantern(G, -95 + Math.sin(a) * 15.5, 0, Math.cos(a) * 15.5); }
    // the city, far off
    this.city(G, (x, z) => Math.hypot(x, z) > 160, 0, 0, 340, 420);
  },
  pad(G, p) {
    const pad = { x: p.x, y: 0, z: p.z, r: p.r, h: p.h };
    const ring = new THREE.Mesh(new THREE.RingGeometry(p.r * 0.7, p.r, 32), new THREE.MeshBasicMaterial({ color: '#8ff4ff', transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.02, p.z); G.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(p.r * 0.7, 32), new THREE.MeshBasicMaterial({ color: '#1a3a44' }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(p.x, 0.015, p.z); G.add(disc);
    if (p.label) this.label(G, p.x, 2.2, p.z, p.label, 0.7);
    this.pads.push(pad);
  },
  sign(G, o) { this.prop(G, { k: 'sign', ...o }); },
  // Text that floats in the world: bright, flat, always facing you.
  label(G, x, y, z, text, scale = 1) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 1024; c.height = 128;
    g.font = '700 72px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = 'rgba(8,6,12,0.85)'; g.strokeText(text, 512, 64);
    g.fillStyle = '#f4efe4'; g.fillText(text, 512, 64);
    const w = Math.min(1024, g.measureText(text).width + 60);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
    sp.scale.set(8 * scale, 1 * scale, 1); sp.center.set(0.5, 0.5); sp.position.set(x, y, z);
    sp.userData.w = w; G.add(sp);
    return sp;
  },
});

// The dojo: sparring partners on demand, dropped in where you can see them. In co-op they're the
// host's (like every enemy), so the guest's keys ask the host, who drops them in front of the guest.
const Dojo = {
  MAX: Infinity, // alive at once: no limit (it was 10, then 60; the user, 2026-10-01: "I like that I can summon 60 dudes, make it unlimited though")
  call(type, from, elite = false, alien = false) {
    const f = Cam.forward(_v1);
    if (Net.guest_) { Net.send('ev', { t: 'dojo', who: type, elite, alien, x: r3(Player.x), y: r3(Player.y), z: r3(Player.z), a: r3(Math.atan2(f.x, f.z)) }); return; }
    if (Enemies.list.filter((q) => q.alive).length >= this.MAX) { HUD.notes.push({ text: `${this.MAX} AT ONCE · H CLEARS`, t: 0, color: '#aaa' }); return; }
    const P = from || { x: Player.x, y: Player.y, z: Player.z, a: Math.atan2(f.x, f.z) }, a = P.a + rand(-0.7, 0.7), r = type === 'gunner' || type === 'caster' ? rand(11, 14) : rand(6, 9);
    let x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
    const d = Math.hypot(x + 95, z);
    if (Game.mode === 'playground' && Math.hypot(P.x + 95, P.z) < 16 && d > 13) { x = -95 + (x + 95) / d * 13; z = z / d * 13; } // in the dojo: stay in the ring
    else [x, z] = World.clampInside(x, z, 2); // anywhere else: in front of you, inside the walls
    let gy;
    if (Game.mode === 'campaign') {
      const spot = PG.spawnSpot(P, a, r); if (!spot) { HUD.notes.push({text:'NO CLEAR FOOTING · MOVE INTO THE OPEN',t:0,color:COL.gold}); return; }
      [x, gy, z] = spot;
    }
    const e = Enemies.spawn(type, x, z, { spawn: type === 'caster' ? 'fade' : 'drop', elite: elite && !ETYPES[type].boss, alien });
    if (gy !== undefined) { e.y = gy + (e.cfg.fly ? 4.5 : 0); e.hoverY = gy + 4.5; e.spawnMode = 'fade'; e.fadeT = 0; e.vy = 0; }
    FX.ring(x, (gy || 0) + 0.04, z, 1.6, 0.2, { color: e.cfg.rim, life: 0.6, thick: 0.06, ground: true, ease: 'inCubic' });
  },
  clear() {
    if (Net.guest_) { Net.send('ev', { t: 'dojo', clear: 1 }); return; }
    for (const e of Enemies.list) if (e.alive) e.die({ dir: [e.x - Player.x, e.z - Player.z], power: 0.8, kind: 'recoil' });
    for (const p of Threats.projs) Threats.kill(p);
    for (const b of Threats.beams) b.dead = true;
    Threats.hazards.length = 0; Threats.waves.length = 0;
    if(Net.host_)Net.send('ev',{t:'dojoClear'});
  },
  // the readout: what was answered, and how well timed (manual parries), over the hero's head
  report(cls, s, carried) {
    const P = Player, ms = s.lateBy !== undefined ? -Math.round(s.lateBy * 1000) : Math.round((Time.real - (P.parryPressAt || Time.real)) * 1000);
    const txt = carried ? `${cls.toUpperCase()} · CARRIED` : `${cls.toUpperCase()} · ${ms >= 0 ? '+' + ms : ms} ms`;
    FX.text(P.x, P.y + 2.4, P.z, txt, { size: 15, color: carried ? '#cfefff' : ms < 0 ? '#ffb35a' : '#ffffff', life: 0.9, pop: 1.2 });
  },
};

// The playground's menu (TAB, or "Go to · summon" in the pause menu): every station, every enemy, every
// hazard, from anywhere (the user: "instead of bound keys in the playground, just give me a menu to go
// wherever I wanna go and enemies I want to summon. I love spamming T"). T repeats the last summon.
const PG_SUMMON = [
  ['ronin', TOMBAUGH_WORKERS ? 'Dock cutter' : 'Swordsman'], ['brute', TOMBAUGH_WORKERS ? 'Reactor guard' : 'Brute'], ['gunner', 'Gunner'], ['caster', 'Caster'], ['dancer', 'Dancer'],
  ['duelist', 'The Duelist', 'the sword that waits'], ['herald', 'The One Cut', 'every blow kills'],
];
const PG_HAZARDS = [
  ['sniper', 'Sniper', 'the bolt, then the shot'], ['embers', 'Burning shingles', 'cut them back'], ['lightning', 'Lightning'],
  ['rain', 'Falling debris'], ['artillery', 'Artillery'], ['gust', 'Wind shards'], ['collapse', 'Roof collapse'],
];
// A station's note, in the keys of the device in hand: {action} becomes its binding (keyboard or pad); on a phone, tnote if there is
// one (the phone showed "TAB: summon anything", 2026-10-05), else the action's name. (The garden said "hold R" for months after the
// grapple moved to X: a note written with the key in it goes stale.)
const stationNote = (st) => {
  const touch = typeof Touch !== 'undefined' && Touch.on;
  if (touch && st.tnote) return st.tnote;
  return st.note.replace(/\{(\w+)\}/g, (m, a) => touch ? a.toUpperCase() : Input.label(a));
};
const PG = {
  last: { k: 'dummy', passive: false }, n: 1, // (T: one sparring swordsman, right in front of you)
  // ── the Lab's sparring partner and its drills (native: the plain Playground; under ?slice=club they hand over to the slice's Taken) ──
  // the drills' blows, on a swordsman's own clips (enemies.js MELEE's shapes): each one telegraphed and parryable
  DRILLS: {
    swing: () => ({ wind: A.R_WIND_S, hits: [{ t: 0.5, clip: 'S', st: 0.07, dmg: 10, weight: 'medium', range: 2.6, half: 80, lunge: 5, yOff: 0 }], end: 0.95 }),
    heavy: () => ({ wind: A.R_WIND_H, hits: [{ t: 0.82, clip: 'H', st: 0.12, dmg: 18, weight: 'heavy', range: 2.8, half: 70, lunge: 6.5, yOff: 0.35 }], end: 1.45 }),
    flurry: () => ({ wind: A.D_WIND, hits: [0, 1, 2, 3, 4].map((i) => ({ t: 0.55 + i * 0.16, clip: 'D' + (i % 4), st: 0.04, dmg: 6, weight: i === 4 ? 'medium' : 'light', range: 2.7, half: 85, lunge: i ? 2.5 : 10, yOff: [0.3, -0.1, 0.2, -0.3, 0.1][i] })), end: 0.55 + 4 * 0.16 + 0.6, flurry: true }),
  },
  // the way you look, flat (the camera's, else the hero's facing)
  labFwd() { let fx = Math.sin(Player.yaw), fz = Math.cos(Player.yaw);
    try { const f = Cam.forward(new THREE.Vector3()), L = Math.hypot(f.x, f.z); if (L > 1e-3) { fx = f.x / L; fz = f.z / L; } } catch (e) { /* the hero's facing */ }
    return [fx, fz]; },
  faceHero(e) { e.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); },
  labSpawn(dist) {
    const [fx, fz] = this.labFwd(), [x, z] = World.clampInside(Player.x + fx * dist, Player.z + fz * dist, 2);
    const e = Enemies.spawn('ronin', x, z, { spawn: 'fade' }); if (!e) return null;
    e.fadeT = 0; // (enemies.js starts the fade's clock for fliers only: a swordsman fading in needs it, or he stands in 'spawn' for good)
    { const gy = World.groundAt ? World.groundAt(x, z, (Player.y || 0) + 1) : NaN; if (Number.isFinite(gy)) { e.y = gy; e.vy = 0; } } // (on the floor you stand on: slide hill's top, the gaps' platforms)
    this.faceHero(e); FX.ring(x, (e.y || 0) + 0.04, z, 1.6, 0.2, { color: '#58bfff', life: 0.6, thick: 0.06, ground: true, ease: 'inCubic' });
    return e;
  },
  // one swordsman ~3.2 m in front of you, facing you. passive: a combo target that stands, never swings and heals itself (PG.step)
  spawnDummy(passive = false) {
    this.hook();
    if (typeof ClubSlice !== 'undefined' && ClubSlice.on && ClubSlice.spawnDummy) return ClubSlice.spawnDummy(passive);
    if (typeof Net !== 'undefined' && Net.guest_) { Dojo.call('ronin'); return null; } // (co-op: the host's enemies; the host drops one in front of you)
    const e = this.labSpawn(3.2); if (!e) return null;
    if (passive) { e.passive = true; e.cooldown = 99; e.guard = 0; e.guardMax = 0; e.guardUp = () => false; HUD.notes.push({ text: 'PASSIVE DUMMY · COMBO TARGET', t: 0, color: '#cfd6e0' }); }
    else HUD.notes.push({ text: 'DUMMY SUMMONED', t: 0, color: '#58bfff' });
    return e;
  },
  // a blow on demand: the nearest one (or a fresh swordsman) brought within reach and made to throw it now: 'swing', 'heavy' ('pipe'),
  // 'flurry' ('rush'). Never a time-stop: the parry teach is off for drills
  triggerDummy(kind = 'swing') {
    this.hook();
    if (typeof ParryTeach !== 'undefined') ParryTeach.off = true;
    if (typeof ClubSlice !== 'undefined' && ClubSlice.on && ClubSlice.triggerDummy) return ClubSlice.triggerDummy({ heavy: 'pipe', flurry: 'rush' }[kind] || kind);
    if (typeof Net !== 'undefined' && Net.guest_) return null; // (the host runs the enemies)
    const k = { pipe: 'heavy', rush: 'flurry' }[kind] || kind, mk = this.DRILLS[k] || this.DRILLS.swing;
    let e = null, best = Infinity;
    for (const q of Enemies.list) { if (!q.alive) continue; const d = Math.hypot(q.x - Player.x, q.z - Player.z); if (d < best) { best = d; e = q; } }
    if (!e) { e = this.labSpawn(2.4); if (!e) return null; }
    else if (best > 5) { const [fx, fz] = this.labFwd(), [x, z] = World.clampInside(Player.x + fx * 2.3, Player.z + fz * 2.3, 2); e.x = x; e.z = z; e.vx = e.vz = 0; if (World.groundAt) { const y = World.groundAt(x, z, Player.y + 1); if (Number.isFinite(y)) e.y = y; } }
    e.passive = false; if (Object.prototype.hasOwnProperty.call(e, 'guardUp')) delete e.guardUp; e.cooldown = 0; if (e.state === 'attack' && e.cancelAttack) e.cancelAttack(); this.faceHero(e);
    const go = (tries) => {
      if (!e.alive) return;
      if (e.state === 'spawn' || e.state === 'downed' || e.state === 'broken') { if (tries > 0) setTimeout(() => go(tries - 1), 50); return; } // (a fresh one finishes walking in, a fallen one stands)
      if (e.state === 'attack') e.cancelAttack();
      this.faceHero(e); e.cooldown = 0; e.startMelee(mk());
    };
    go(40);
    return e;
  },
  // every simulated step in the Playground: no parry-teach time-stop (put back as it was when you leave), passive dummies stand and heal
  step(dt) {
    const here = Game.mode === 'playground', PT_ = typeof ParryTeach !== 'undefined' ? ParryTeach : null;
    if (PT_) { if (here && !PT_.off) { PT_.off = true; this._ptOff = true; } else if (!here && this._ptOff) { PT_.off = false; this._ptOff = false; } }
    if (!here) return;
    // (the parry bench, Station 10: one duelist, and another 1.5 s after it falls; enemies.js BENCH)
    if (benchDuel() && !(typeof Net !== 'undefined' && Net.guest_) && Game.state === 'play') { if (Enemies.list.some((e) => e.alive && e.bench)) this.benchT = 0; else if ((this.benchT = (this.benchT || 0) + (dt || 0)) > 1.5) { this.benchT = 0; Dojo.call('duelist'); } }
    for (const e of Enemies.list) if (e.alive && e.passive) { e.guard = 0; e.cooldown = Math.max(e.cooldown || 0, 5); if (e.state === 'attack') e.cancelAttack(); e.hp = e.maxHp; }
  },
  // (playground.js runs before game.js: the step is wrapped on once the scripts have all run, or on the first summon)
  hook() {
    if (this._hooked || typeof Game === 'undefined' || typeof Game.simulate !== 'function') return; this._hooked = true;
    const sim = Game.simulate, self = this; Game.simulate = function (dt) { const r = sim.apply(this, arguments); try { self.step(dt); } catch (e) { if (!self._stepErr) { self._stepErr = 1; console.warn('playground lab', e); } } return r; };
  },
  // the Lab's slow motion (F4, [ and ]): a steady speed under everything, kept from station to station (time.js Time.labScale)
  SLOWS: [1, 0.5, 0.25], slowIdx: 0,
  cycleSlow(dir = 1) {
    const cur = this.SLOWS.indexOf(Time.labScale || 1); if (cur >= 0) this.slowIdx = cur; // (time.js put it back to 1 when you left the Playground)
    this.slowIdx = (this.slowIdx + dir + this.SLOWS.length) % this.SLOWS.length; Time.labScale = this.SLOWS[this.slowIdx];
    HUD.notes.push({ text: Time.labScale < 1 ? 'SLOW-MO ' + Time.labScale + '×' : 'NORMAL SPEED 1.0×', t: 0, color: '#58bfff' });
    this.sync();
  }, elite: false, alien: false, built: false,
  invulnerable: false,
  get active() { return Game.mode === 'playground' || (Game.mode === 'campaign' && Campaign.explore && DEV_HOST && !(typeof ClubSlice !== 'undefined' && ClubSlice.on)); }, // (Explore as a sandbox is the developer's: off the public site it's just the town, 2026-10-13; never active under ?slice=club where V is Switch + Hold-Through)
  spawnSpot(P, a, r) {
    // Search the actual surviving floor at the summoner's height, including roofs and opened service beds.
    for (let i=0;i<40;i++) {
      const angle=a+(i%2?1:-1)*Math.ceil(i/2)*.31, radius=Math.max(2.5,r-Math.floor(i/12)*2.5);
      const [x,z]=World.clampInside(P.x+Math.sin(angle)*radius,P.z+Math.cos(angle)*radius,2), y=World.groundAt(x,z,(P.y||0)+1);
      if (!Number.isFinite(y) || Math.abs(y-(P.y||0))>2) continue;
      if ([-.65,.65].some(dx=>[-.65,.65].some(dz=>World.solidAt(x+dx,y+.6,z+dz)||World.solidAt(x+dx,y+2.5,z+dz)||Math.abs(World.groundAt(x+dx,z+dz,y+.1)-y)>.4))) continue;
      if (Enemies.list.some(e=>e.alive&&Math.hypot(e.x-x,e.z-z)<1.3&&Math.abs(e.y-y)<3)) continue;
      return [x,y,z];
    }
    return null;
  },
  // what a key or a button does to the fight, as named calls, so a recorded moment can replay them (replay.js, CS-232)
  addWeight() { Combat.debt += Tune.get('gWeight'); HUD.notes.push({ text: `+${Tune.get('gWeight')} WEIGHT`, t: 0, color: COL.gold }); },
  addParries() { Combat.gain(10, 0); HUD.notes.push({ text: `+10 PARRIES · ${Gun.held(Player.gun).toUpperCase()} · RUNG ${Player.gun.level}`, t: 0, color: '#ffb070' }); },
  callDojo(who) { this.last = { k: 'enemy', id: who }; Dojo.call(who); },
  ready(weight) { Combat.debt=weight; Abilities.cd=0; HUD.notes.push({text:`${weight} WEIGHT · HOLD ${Input.label('release')} FOR A COUNTER · HOLD ${Input.label('ability')} FOR ABILITIES`,t:0,color:COL.gold}); this.sync(); },
  encounter(types) { this.last={k:'squad',types}; if(Game.state==='paused')Game.resume(); this.again(); },
  // the other hero made ready before the swap is pressed (2026-10-17, the user's wife: "It takes longer than it needs to, to adjust switch"):
  // their figure built, its shaders compiled and Clyde's rounds rendered, so the swap is only a change of who's shown. Measured on an M4
  // (dev/scenarios/swap-time.js): a first swap 128 ms (82 of them building his figure, two shaders), later ones ~23 ms, the frames themselves.
  // Shader preparing at launch (gfx.js burn) does it too, when the title stood long enough; this is for when it didn't. Touch.tick calls it
  // once the swap button has shown a second; it's one figure more in memory, the same as after the burn
  prepSwap() {
    if (!this.active || (typeof Net !== 'undefined' && Net.connected) || !Player.useFig) return false;
    const cur = Player.hero, other = cur === 'clyde' ? 'vee' : 'clyde'; if (!HEROES[other]) return false;
    if (!(Player.figs && Player.figs[other])) { Player.useFig(other); Player.useFig(cur); } // (useFig builds and hides the other; the player's own is shown again on its next frame, player.js render)
    const f = Player.figs[other]; if (!f || f.prepped) return false; f.setVisible(true); // (compile skips what's hidden)
    try { R.renderer.compile(R.scene, R.camera); } catch (e) { /* compiled on its first frame instead */ } finally { f.setVisible(false); }
    if (other === 'clyde' && Sound.GUN_SOUNDS) Sound.prebake(Sound.GUN_SOUNDS); f.prepped = true; return true;
  },
  rebuild() { if(Game.mode==='campaign'&&Campaign.explore) { Game.resume(); Loading.run(()=>Campaign.start(null,Campaign.place)); } },
  open(col) { // col: a list to land on (the phone's Summon button: 'summon')
    if (!this.active || !['play', 'paused'].includes(Game.state)) return;
    this.build(); this.sync();
    Game.state = 'paused'; Sound.muffle(400, 0.1); Input.unlock(); Menu.open('pgmenu');
    const v = col && typeof UIShell !== 'undefined' && UIShell.views.pgmenu; if (v && v.items) { const i = v.items.findIndex((r) => r.g === col); if (i >= 0) { v.sel = i; v.keyed = true; UIShell.render(); } }
  },
  build() {
    if (this.built) return; this.built = true;
    const btn = (label, sub, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mi pgb'; b.innerHTML = `<span class="mi-k"></span>${sub ? '<span class="mi-s"></span>' : ''}`; b.querySelector('.mi-k').textContent = label; if (sub) b.querySelector('.mi-s').textContent = sub; b.addEventListener('click', () => { Sound.ui(); fn(); }); return b; };
    const go = document.getElementById('pg-go'), en = document.getElementById('pg-en'), hz = document.getElementById('pg-hz');
    PLAYGROUND.stations.forEach((s, i) => go.appendChild(btn(`${i === 9 ? 0 : i + 1} · ${titleCase(s.name)}`, null, () => { Game.resume(); Loading.run(() => Game.startPlayground(i)); })));
    { // the Lab first: one sparring dummy, and the drills that make it swing now (the plain Playground; under ?slice=club, the slice's Taken)
      en.appendChild(btn('Sparring Dummy', 'Active Swordsman in front of you', () => this.fire({ k: 'dummy', passive: false })));
      en.appendChild(btn('Passive Dummy (Combo)', 'Stands still · auto-heals · combo target', () => this.fire({ k: 'dummy', passive: true })));
      const drill = (kind) => () => { if (Game.state === 'paused') Game.resume(); setTimeout(() => this.triggerDummy(kind), 60); };
      en.appendChild(btn('Drill: Swing (J)', 'Medium slash on demand', drill('swing')));
      en.appendChild(btn('Drill: Heavy (U)', 'Telegraphed heavy blow on demand', drill('heavy')));
      en.appendChild(btn('Drill: 5-Hit Flurry (I)', 'Rapid 5-hit parry flurry', drill('flurry')));
    }
    PG_SUMMON.forEach(([id, label, sub]) => en.appendChild(btn(label, sub, () => this.fire({ k: 'enemy', id }))));
    PG_HAZARDS.forEach(([id, label, sub]) => hz.appendChild(btn(label, sub, () => this.fire({ k: 'hazard', id }))));
    document.getElementById('pg-n').addEventListener('input', (e) => { this.n = +e.target.value; this.sync(); }); // a slider, 1-20 a summon (the user: "give me a slider instead")
    document.getElementById('pg-elite').addEventListener('change', (e) => { this.elite = e.target.checked; });
    document.getElementById('pg-alien').addEventListener('change', (e) => { this.alien = e.target.checked; });
    document.getElementById('pg-clear').addEventListener('click', () => { Dojo.clear(); this.sync(); });
    document.getElementById('pg-weight').addEventListener('click', () => this.addWeight());
    document.getElementById('pg-back').addEventListener('click', () => Game.resume());
    document.getElementById('pg-kready').addEventListener('click', () => this.kaguraReady());
    document.getElementById('pg-tune').addEventListener('click', () => this.openTune());
    const powers=document.getElementById('pg-powers'), fights=document.getElementById('pg-fights');
    ['release','kagura','thunder','star'].forEach((id,i)=>powers.appendChild(btn(`Counter ${i+1}`, 'Set its Weight · hold Counter to charge',()=>this.ready(Math.ceil(COUNTER_FORMS[id].debt)))));
    [50,250,1000].forEach(w=>powers.appendChild(btn(`${w} Weight`, 'Bigger Counters, charged jumps and abilities',()=>this.ready(w))));
    { const b = btn('Slow-Mo (F4)', '1.0×', () => this.cycleSlow(1)); b.id = 'pg-slow'; powers.appendChild(b); }
    powers.appendChild(btn('+10 parries', 'Raise the streak and gun ladder',()=>{Combat.gain(10,0);this.sync();}));
    // Clyde's shotgun, any rung straight away (the user, 2026-10-15: "Clyde's shotgun should be upgradable in playground via the playground
    // options"): the pump at 0, the double barrel, the drum, the howitzer at their rungs (Tune), each better through its band
    document.getElementById('pg-gun').addEventListener('input', (e) => { if (Player.gun) Gun.setLevel(Player, +e.target.value); this.sync(); });
    for(const [name,types] of [['Street fight',['ronin','ronin','ronin','dancer','gunner']],['Heavy demolition',['brute','brute','gunner','caster']],['Swarm',Array(12).fill('ronin')],['Duel',['duelist']]]) fights.appendChild(btn(name,`${types.length} enemies`,()=>this.encounter(types)));
    document.getElementById('pg-safe').onchange=e=>{this.invulnerable=e.target.checked;};
    document.getElementById('pg-heal').onclick=()=>{Player.hp=Player.maxHp; Abilities.cd=0; this.sync();};
    document.getElementById('pg-hero').onclick=()=>{const ids=heroPicks();Player.setHero(ids[(ids.indexOf(Player.hero)+1)%ids.length]);this.sync();}; // (the picks only: clydeHeavy is Clyde's body, heroDef's, so the cycle stuck on Clyde, the modes QA 2026-11-04)
    document.getElementById('pg-rebuild').onclick=()=>this.rebuild();
    document.getElementById('pg-cs').addEventListener('click', () => { Game.resume(); Menu.closeAll && Menu.closeAll(); Cutscene.play(CS_BIRTH); }); // the cutscene test (cutscene.js)
    document.getElementById('pg-talk').addEventListener('click', () => { Game.resume(); Menu.closeAll && Menu.closeAll(); Cutscene.play(CS_TALK); }); // the talk test: Vee and Clyde, the eyes and the body (cutscene.js, CS-190)
  },
  sync() {
    if(!this.built)return;
    const town=Game.mode==='campaign',go=document.getElementById('pg-go');
    if(this.goTown!==town) {
      this.goTown=town; go.replaceChildren();
      const places=town?TOMBAUGH:PLAYGROUND.stations;
      places.forEach((s,i)=>{const b=document.createElement('button');b.className='mi pgb';b.type='button';const span=document.createElement('span');span.className='mi-k';span.textContent=titleCase(s.name);b.appendChild(span);b.onclick=()=>{Game.resume();Loading.run(()=>town?Campaign.start(null,s.id):Game.startPlayground(i));};go.appendChild(b);});
    }
    document.getElementById('pg-h').textContent=town?`${Campaign.def.name} · Sandbox`:'Playground';
    document.getElementById('pg-rebuild').hidden=!town;
    document.getElementById('pg-cs').hidden=town||!DEV_HOST; document.getElementById('pg-talk').hidden=town||!DEV_HOST;
    document.getElementById('pg-safe').checked=this.invulnerable;
    document.getElementById('pg-hero').querySelector('.mi-k').textContent=`Hero: ${Player.def.name} · switch`;
    document.getElementById('pg-power-state').textContent=`${Math.floor(Combat.debt)} Weight · ${Math.ceil(Player.hp)} health`;
    const n = document.getElementById('pg-n'); if (n) { n.value = this.n; document.getElementById('pg-n-o').textContent = `×${this.n}`; }
    const gr = document.getElementById('pg-gun-row'), G = Player.hero === 'clyde' && Player.gun; gr.hidden = !G; if (G) { const g = document.getElementById('pg-gun'); g.max = Tune.get('gunTop'); g.value = G.level; document.getElementById('pg-gun-o').textContent = `${GUN_LADDER[G.ladder].name} · ${G.level}`; }
    const el = document.getElementById('pg-elite'); if (el) el.checked = this.elite;
    const al = document.getElementById('pg-alien'); if (al) al.checked = this.alien;
    const sl = document.getElementById('pg-slow'), ss = sl && sl.querySelector('.mi-s'); if (ss) ss.textContent = `${(Time.labScale || 1).toFixed((Time.labScale || 1) < 0.5 ? 2 : 1)}×`;
    const alive = Enemies.list.filter((q) => q.alive).length, st = document.getElementById('pg-state');
    if (st) st.textContent = `${alive} up · no limit${Touch.on ? '' : ' · T summons again'}`;
  },
  // A quick setup to try the Flame Dance: 14 Weight (its range is 12-15) and three swordsmen to cut (B).
  kaguraReady() {
    if (Game.state === 'paused') Game.resume();
    Combat.debt = 14; const up = Enemies.list.filter((q) => q.alive).length;
    for (let i = up; i < 3; i++) setTimeout(() => Dojo.call('ronin'), i * 120);
    HUD.notes.push({ text: `14 WEIGHT · FLAME DANCE · HOLD ${Input.label('release')}`, t: 0, color: '#ff8a2a' });
  },
  // Tuning (Tune, input.js): one slider per number, live
  TUNE_ROWS: [
    ['Weight', 'gWeight', 'G gives', 1, 50, 1, (v) => `+${v}`],
    ['Weight', 'weightMult', 'Weight per parried blow', 0.25, 4, 0.05, (v) => `×${v.toFixed(2)}`, 'A blow is worth (damage / 12)^1.25: a swordsman ~1.2, a brute slam ~2.6, a beam ~5 in all. This multiplies it.'],
    ['Weight', 'weightPerHit', 'Weight per cut that lands', 0, 1, 0.05, (v) => v ? `+${v.toFixed(2)}` : 'none', 'Fractions add up.'],
    ['Counters', 'costRelease', 'Release needs', 1, 40, 1, (v) => `${v}`],
    ['Counters', 'costKagura', 'Flame Dance needs', 1, 60, 1, (v) => `${v}`],
    ['Counters', 'costThunder', 'Thunderclap needs', 1, 80, 1, (v) => `${v}`],
    ['Counters', 'costStar', 'The Star needs', 1, 100, 1, (v) => `${v}`, 'The Weight you hold picks the Counter: the highest one you can pay for.'],
    ['Enemies', 'enemyHp', 'Health', 0.25, 6, 0.05, (v) => `×${v.toFixed(2)}`, 'For enemies that arrive after the change.'],
    ['Enemies', 'enemyDmg', 'Damage to you', 0, 4, 0.05, (v) => `×${v.toFixed(2)}`],
    ['Enemies', 'aggression', 'Aggression', 0.25, 4, 0.05, (v) => `×${v.toFixed(2)}`, 'How often they attack: the breath between blows is divided by this.'],
    ['Enemies', 'attackers', 'At you at once', 1, 8, 1, (v) => `${v}`, 'How many swordsmen and brutes may attack together (the rest circle and wait).'],
    ['Enemies', 'enemySpeed', 'Movement speed', 0.25, 3, 0.05, (v) => `×${v.toFixed(2)}`, 'How fast they close in and circle. Their swings keep their timing.'],
    ['You', 'playerDmg', 'Your damage', 0.25, 4, 0.05, (v) => `×${v.toFixed(2)}`],
    ['You', 'parryWindow', 'Parry window', 0.25, 4, 0.05, (v) => `×${v.toFixed(2)} · ${Math.round(150 * v)} ms`, 'How long a press stays open to catch a blow, and how late a press may still catch one.'],
    ['You', 'tagMax', 'Free marks per spray', 1, 8, 1, (v) => `${v}`, "Level 2's spray marks this many for free, the nearest first; past that each mark costs 2 Weight. A new spray replaces the old marks."],
    ['You', 'chargeSpeed', 'Charge speed', 0.25, 4, 0.05, (v) => `×${v.toFixed(2)}`, 'How fast a held attack climbs its levels (normally 0.25, 0.65 and 1.15 s).'],
    ['Bench parry', 'benchEarly', 'Clean window before contact', 40, 250, 5, (v) => `${v} ms`, 'Her parry: Bench (Settings). How early a press may come and still deflect the blow.'],
    ['Bench parry', 'benchLate', 'Grace after contact', 0, 150, 5, (v) => `${v} ms`, 'How late a press may come after the blow lands and still deflect it.'],
    ['Bench parry', 'benchLockout', 'Whiff lockout', 0, 500, 10, (v) => v ? `${v} ms` : 'none', 'A press that catches nothing locks the parry this long once its window closes; a press inside the lockout starts it over.'],
    ['Bench parry', 'benchPace', 'Wind-up pace', 0.6, 2, 0.05, (v) => `×${v.toFixed(2)}`, "Stretches the setup and held apex of the bench duelist's attacks; the release keeps its speed."],
    ['Abilities', 'abilityCost', 'Ability costs', 0, 4, 0.05, (v) => v ? `×${v.toFixed(2)}` : 'free'],
    ['Abilities', 'healMult', 'Heal per Weight', 0.25, 6, 0.05, (v) => `×${v.toFixed(2)}`],
    ['Clyde', 'gunShotgun', 'Shotgun from', 1, 60, 1, (v) => `${v} parries`],
    ['Clyde', 'gunSniper', 'Sniper from', 2, 90, 1, (v) => `${v} parries`],
    ['Clyde', 'gunCannon', 'Sun Gun from', 3, 120, 1, (v) => `${v} parries`],
    ['Clyde', 'shellWeight', 'Weight per shell', 1, 15, 1, (v) => `${v}`, 'The shotgun kit: once the magazine is empty, a held blast (attack, jump or Shift) keeps loading shells for this much Weight each.'],
    ['Clyde', 'shellReload', 'Shotgun reload', 0.5, 8, 0.1, (v) => `${v.toFixed(1)} s`, "The shotgun kit's reload when the gun runs dry (the pump's; the others a little longer). Long on purpose: the price of spending every shell. The gold still finishes it."],
    ['Clyde', 'gunTop', 'Sun Gun at its best', 4, 200, 1, (v) => `${v} parries`, 'His gun climbs a rung for every parry and drops as many rungs as the Weight a hit costs you. Each form gets faster and harder through its band. N in the Playground: +10 rungs.'],
  ],
  openTune() {
    const box = document.getElementById('tune-rows');
    if (!this.tuneBuilt) {
      this.tuneBuilt = true; let grp = null;
      for (const [g, key, label, lo, hi, step, fmt, note] of this.TUNE_ROWS) {
        if (g !== grp) { grp = g; const h = document.createElement('div'); h.className = 'sgrp'; h.textContent = g; box.appendChild(h); }
        const row = document.createElement('div'); row.className = 'set';
        row.innerHTML = `<label for="tn-${key}"></label><div class="ctl"><input type="range" id="tn-${key}" min="${lo}" max="${hi}" step="${step}"><output id="tno-${key}"></output></div>${note ? '<p class="d"></p>' : ''}`;
        row.querySelector('label').textContent = label; if (note) row.querySelector('.d').textContent = note;
        const el = row.querySelector('input'), o = row.querySelector('output');
        el.addEventListener('input', () => { Tune.set(key, +el.value); o.textContent = fmt(+el.value); });
        box.appendChild(row);
      }
      document.getElementById('tune-reset').addEventListener('click', () => { Tune.reset(); this.syncTune(); Sound.ui(); });
      document.getElementById('tune-back').addEventListener('click', () => Menu.goBack());
    }
    this.syncTune(); Menu.open('tune');
  },
  syncTune() { for (const [, key, , , , , fmt] of this.TUNE_ROWS) { const el = document.getElementById('tn-' + key); if (el) { el.value = Tune.get(key); document.getElementById('tno-' + key).textContent = fmt(Tune.get(key)); } } },
  fire(what) { this.last = what; if (Game.state === 'paused') Game.resume(); setTimeout(() => this.again(), 60); }, // back in the game first, so you see them arrive
  again() {
    if(!this.active)return;
    const w = this.last;
    if (w.k === 'dummy') { for (let i = 0; i < this.n; i++) setTimeout(() => this.spawnDummy(!!w.passive), i * 120); return; } // (one after another: each finds its own place in front)
    if (w.k === 'clubTaken') { if (typeof ClubSlice !== 'undefined' && ClubSlice.spawnDummy) for (let i = 0; i < this.n; i++) setTimeout(() => ClubSlice.spawnDummy(!!w.passive), i * 120); return; } // (one after another: each finds its own place in front)
    if(w.k==='squad'){for(const id of w.types)Dojo.call(id,null,this.elite,this.alien);return;}
    for (let i = 0; i < this.n; i++) {
      if (w.k === 'enemy') Dojo.call(w.id, null, this.elite, this.alien);
      else if (Net.guest_) Net.send('ev', { t: 'dojo', hz: w.id });
      else setTimeout(() => Game.hazardAt(w.id, Player), i * 450); // hazards one after another, not on top of each other
    }
  },
};

// Playground keys: the menu, stations, Weight, the readout. Only while playing the playground.
window.addEventListener('keydown', (e) => {
  if (!PG.active || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName)) return;
  PG.hook(); // (the Lab's step, if the boot's wrap hasn't happened yet)
  if (e.code === 'Tab' && !e.repeat) { if (Menu.cur === 'pgmenu') Game.resume(); else if (Game.state === 'play') PG.open(); e.preventDefault(); return; }
  if (Game.state !== 'play') return;
  if (e.code === 'F4' || e.code === 'BracketLeft' || e.code === 'BracketRight') { if (!e.repeat) PG.cycleSlow(e.code === 'BracketRight' ? -1 : 1); e.preventDefault(); return; } // the Lab's slow motion
  const lab = Game.mode === 'playground';
  if (lab && !e.repeat) { const kind = { KeyJ: 'swing', KeyU: 'heavy', KeyI: 'flurry' }[e.code]; if (kind) { PG.triggerDummy(kind); e.preventDefault(); return; } } // drills: a blow now (the Lab, flag-free)
  if (Game.mode === 'playground' && /^Digit[0-9]$/.test(e.code)) { const k = +e.code[5] === 0 ? 9 : +e.code[5] - 1; Game.startPlayground(k); e.preventDefault(); } // co-op: only you go (net.js)
  if (e.code === 'KeyT') PG.again(); // anywhere: whatever you summoned last
  // (V, play as Vee or Clyde (CS-005), is the swap action's since 2026-12-11: Player.soloSwap, heroes.js, so it works on the arcade too and on a pad)
  if (e.code === 'KeyH') Dojo.clear();
  if (Game.mode === 'playground' && Game.pgStation === 9) { // the dojo's old keys (U and I are the Lab's drills now: gunner and caster from TAB)
    const who = { KeyY: 'brute', KeyO: 'dancer', KeyP: 'duelist', KeyK: 'herald' }[e.code];
    if (who) PG.callDojo(who);
  }
  if (e.code === 'KeyB') PG.kaguraReady();
  if (e.code === 'KeyN' && Player.hero === 'clyde') PG.addParries(); // Clyde's ladder: ten parries' worth (no Weight)
  if (e.code === 'KeyG') PG.addWeight();
  if (e.code === 'F3' && DEV_HOST) { Game.moveDebug = !Game.moveDebug; e.preventDefault(); }
});
// the Lab's step on the simulation, once every script has run (they all run in one task: index.html's boot)
if (typeof queueMicrotask === 'function') queueMicrotask(() => PG.hook()); else setTimeout(() => PG.hook(), 0);
