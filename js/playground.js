// ─── Counterstance 3D · the movement playground ─────────────────────────────
// A test range for every move in GDD chapter 1, one station each. No enemies,
// a solid floor, Weight to spend, and labels on everything.
//
//   1–9, 0  jump to a station       G  +10 Weight          F3  movement readout
//   In the dojo (0): T swordsman · Y brute · U gunner · I caster · O dancer · P duelist · H clear
'use strict';

const PLAYGROUND = {
  kind: 'playground', title: 'PLAYGROUND', name: 'Every move, a place to try it',
  // player facing: 0 = +z, π/2 = +x, π = −z, −π/2 = −x
  stations: [
    { name: 'THE SQUARE', note: 'hold SPACE, let go: a charged jump · G for Weight', x: 0, y: 0, z: 12, yaw: Math.PI },
    { name: 'THE RUNWAY', note: 'tap SHIFT to sprint · hold it while sprinting to charge · G for Weight', x: 12, y: 0, z: 34, yaw: Math.PI / 2 },
    { name: 'SLIDE HILL', note: 'C on the way down · jump out of it', x: -50, y: 12, z: -96, yaw: 0 },
    { name: 'THE ALLEY', note: 'jump in and steer along a wall · SPACE to kick across', x: 34.25, y: 0, z: -8, yaw: Math.PI },
    { name: 'THE CLIMB', note: 'jump into a wall and hold SPACE', x: -5, y: 0, z: -30, yaw: Math.PI },
    { name: 'THE HURDLES', note: 'sprint through them, or jump at them', x: -20, y: 0, z: 12, yaw: 0 },
    { name: 'THE GARDEN', note: 'hold R to aim the grapple, let go to fire', x: 55, y: 0, z: -40, yaw: Math.PI * 0.8 },
    { name: 'THE DROPS', note: 'hold C in the air to dive', x: -60, y: 0, z: 44, yaw: 0 },
    { name: 'THE GAPS', note: 'jump, double jump, air dash', x: 18, y: 0, z: 65, yaw: Math.PI / 2 },
    { name: 'THE DOJO', note: 'T sword · Y brute · U gunner · I caster · O dancer · P duelist · K the one cut · H clear', x: -95, y: 0, z: 8, yaw: Math.PI },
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
    for (const [x, z, w, d] of [[0, -E - 1, E * 2 + 4, 2], [0, E + 1, E * 2 + 4, 2], [-E - 1, 0, 2, E * 2 + 4], [E + 1, 0, 2, E * 2 + 4]]) this.solid(G, { x, z, w, d, y0: 0, y1: 10, trim: true });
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
  call(type, from) {
    const f = Cam.forward(_v1);
    if (Net.guest_) { Net.send('ev', { t: 'dojo', who: type, x: r3(Player.x), z: r3(Player.z), a: r3(Math.atan2(f.x, f.z)) }); return; }
    const P = from || { x: Player.x, z: Player.z, a: Math.atan2(f.x, f.z) }, a = P.a + rand(-0.7, 0.7), r = type === 'gunner' || type === 'caster' ? rand(11, 14) : rand(6, 9);
    let x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
    const d = Math.hypot(x + 95, z); if (d > 13) { x = -95 + (x + 95) / d * 13; z = z / d * 13; } // stay in the ring
    const e = Enemies.spawn(type, x, z, { spawn: type === 'caster' ? 'fade' : 'drop' });
    FX.ring(x, 0.04, z, 1.6, 0.2, { color: e.cfg.rim, life: 0.6, thick: 0.06, ground: true, ease: 'inCubic' });
  },
  clear() {
    if (Net.guest_) { Net.send('ev', { t: 'dojo', clear: 1 }); return; }
    for (const e of Enemies.list) if (e.alive) e.die({ dir: [e.x - Player.x, e.z - Player.z], power: 0.8, kind: 'recoil' });
    for (const p of Threats.projs) Threats.kill(p);
    for (const b of Threats.beams) b.dead = true;
  },
  // the readout: what was answered, and how well timed (manual parries), over the hero's head
  report(cls, s, carried) {
    const P = Player, ms = s.lateBy !== undefined ? -Math.round(s.lateBy * 1000) : Math.round((Time.real - (P.parryPressAt || Time.real)) * 1000);
    const txt = carried ? `${cls.toUpperCase()} · CARRIED` : `${cls.toUpperCase()} · ${ms >= 0 ? '+' + ms : ms} ms`;
    FX.text(P.x, P.y + 2.4, P.z, txt, { size: 15, color: carried ? '#cfefff' : ms < 0 ? '#ffb35a' : '#ffffff', life: 0.9, pop: 1.2 });
  },
};

// Playground keys: stations, Weight, the readout. Only while playing the playground.
window.addEventListener('keydown', (e) => {
  if (Game.mode !== 'playground' || Game.state !== 'play') return;
  if (/^Digit[0-9]$/.test(e.code)) { const k = +e.code[5] === 0 ? 9 : +e.code[5] - 1; Game.startPlayground(k); e.preventDefault(); } // co-op: only you go (net.js)
  if (Game.pgStation === 9) { // the dojo: call a sparring partner, or clear the floor
    const who = { KeyT: 'ronin', KeyY: 'brute', KeyU: 'gunner', KeyI: 'caster', KeyO: 'dancer', KeyP: 'duelist', KeyK: 'herald' }[e.code];
    if (who && Enemies.list.filter((q) => q.alive).length < (Net.connected ? 8 : 6)) Dojo.call(who);
    if (e.code === 'KeyH') Dojo.clear();
  }
  if (e.code === 'KeyJ') { // the jukebox: the two ending songs (music.js), off, Vow, The End
    const nx = { null: 'vow', vow: 'theEnd', theEnd: null }[Music.playing];
    if (nx) Music.play(nx); else Music.stop(1);
    HUD.notes.push({ text: nx ? `MUSIC · ${nx === 'vow' ? 'VOW' : 'THE END'}` : 'MUSIC OFF', t: 0, color: COL.gold });
  }
  if (e.code === 'KeyG') { Combat.debt += 10; HUD.notes.push({ text: '+10 WEIGHT', t: 0, color: COL.gold }); }
  if (e.code === 'F3') { Game.moveDebug = !Game.moveDebug; e.preventDefault(); }
});
