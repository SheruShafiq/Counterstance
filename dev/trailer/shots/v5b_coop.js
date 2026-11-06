// v5 rebuild (2026-11-06): v5's take on the game's camera at its tightest real settings (fov 45, Camera distance 0.7), the user's verdict FB-1233.
// v5 take, bars 40-41 (co-op): Vee (this page, the host, the game's camera) and Clyde (the second page, linked through the game's own Net)
// side by side in the spaceport's hall, a small crowd in front. One blow at each of them in the same moment: both parry, IN STEP (the pink
// thread between them); then both let a Counter go together: TOGETHER, the two joined by a line of light, the pink ring on the floor.
// The camera held on the crowd between them, so Clyde stays in frame (2026-11-06: the first version, a brawl the camera chased, lost him).
// No slow motion (co-op). No one-letter globals (v5_hook.js).
const C5 = { gE: 0 };
const ATK = 0.25, GATHER = 1.6, LETGO = 2.3; // the two blows; E held from GATHER to LETGO on both pages (level 1; Weight 8, a Release)
window.SHOT = { coop: true, pre: 3, dur: 6, hud: 'full', notes: false,
  setup() { town('port', -2.2, 26, Math.PI, 'vee'); cam({ camDist: 0.8, fov: 50 }); autoParry(true); Combat.debt = 8;
    C5.onVee = Enemies.spawn('ronin', -2.35, 24.1, { spawn: 'none' }); C5.onClyde = Enemies.spawn('ronin', 2.8, 23.1, { spawn: 'none' }); // (1.9 m: at 2.6 m the slashes fell short)
    C5.rest = [Enemies.spawn('brute', 0.3, 19.6, { spawn: 'none' }), Enemies.spawn('ronin', -3.6, 20.6, { spawn: 'none' }), Enemies.spawn('ronin', 3.9, 20.0, { spawn: 'none' }), Enemies.spawn('gunner', 0.2, 16.4, { spawn: 'none' })];
    for (const e of [C5.onVee, C5.onClyde, ...C5.rest]) { e.hp = e.maxHp = 400; e.cooldown = 99; }
    C5.strikes = 0; const cs = Combat.strike; Combat.strike = function (st) { C5.strikes++; return cs.call(this, st); } },
  // Clyde 4.9 m from her: inside net.js's COVER_R (4.5 m) her parry took his blow too, and the guest never parried (no IN STEP)
  guestSetup() { Player.setHero('clyde', true); place2(2.6, 25.0, Math.PI); autoParry(true); Combat.debt = 8; },
  guestEach(k, t) { const P = Player; Combat.debt = Math.max(Combat.debt, t < LETGO ? 8 : 0); P.faceTo(2.8, 23.1);
    if (t >= GATHER && t < GATHER + 1 / 60) press('KeyE'); if (t >= LETGO && t < LETGO + 1 / 60) up('KeyE'); },
  each(k, t) { const P = Player;
    if (t < LETGO) Combat.debt = Math.max(Combat.debt, 8); // (8 and a parry: a Release; at 12 it is the Flame Dance)
    // the two attackers held on their marks, facing their hero, until the blow (the 3 s the link takes, they wandered 3.4 m off and swung
    // at the air: 2026-11-06)
    if (t < ATK) { const pt = typeof Partner !== 'undefined' && Partner.here ? Partner : { x: 2.6, z: 25.0 };
      for (const [e, x, z, h] of [[C5.onVee, -2.35, 24.1, P], [C5.onClyde, 2.8, 23.1, pt]]) { e.x = x; e.z = z; e.vx = e.vz = 0; e.yaw = Math.atan2(h.x - x, h.z - z); } }
    // the blow at Clyde is the host's to decide (enemies.js tgt: the nearest hero, kept 0.4 s); held on him for this one
    if (t >= ATK && !C5.hit) { C5.hit = true;
      if (typeof Partner !== 'undefined' && Partner.here) { C5.onClyde.tgt = Partner; C5.onClyde.tgtT = 5; }
      C5.onVee.startMelee(MELEE.slash); C5.onClyde.startMelee(MELEE.slash); }
    if (t < GATHER && C5.onVee.alive) P.faceTo(C5.onVee.x, C5.onVee.z);
    if (t >= GATHER && t < GATHER + 1 / 60) press('KeyE'); if (t >= LETGO && t < LETGO + 1 / 60) up('KeyE');
    // the camera between the two fights: Clyde about 26° right of centre
    yawTo(0.6, 20.8, t < 0 ? 1 : 0.06); Cam.pitch += (0.12 - Cam.pitch) * 0.1; },
  log(k) { const pt = typeof Partner !== 'undefined' && Partner.here ? Partner : null; return k % 6 === 0 ? `${((k - 180) / 60).toFixed(2)} ${Player.state} partner=${pt ? pt.state + '@' + pt.x.toFixed(1) + ',' + pt.z.toFixed(1) : '-'} net=${Net.connected} step=${(Net.stepAt || 0).toFixed(2)} merged=${Net.merged()} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} debt=${Combat.debt} onVee=${C5.onVee.state} onClyde=${C5.onClyde.state} strikes=${C5.strikes}` : null; },
};
