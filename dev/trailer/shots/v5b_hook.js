// v5 rebuild take (2026-11-06, after the user's verdict: "everything except the counters footage really is terrible"): the cold open.
// Four blows at Vee half a bar apart (devil 1's 124 BPM: a parry every 0.968 s), each parried with the lights cut; no standing between.
// The game's own camera at its tightest real settings (Camera distance 0.7, Field of view 45: the user's v4 note, "I prefer having shots
// from the actual gameplay camera"; 45 makes her about 1.5 times the size the default 64 did), the attackers close so it doesn't pull back.
// Leads from the v5 takes' logs: a slash lands 0.72 s after its start, a slam 1.05 s.
const HB = { aim: { x: 0.1, y: 0, z: 10.3 }, spots: { r1: [-1.4, 10.7], b1: [0.3, 9.9], r2: [1.6, 10.8], b2: [-0.9, 9.6] } };
HB.due = [[0.28, 'r1', 'slash'], [0.72, 'b1', 'slam'], [2.215, 'r2', 'slash'], [2.853, 'b2', 'slam']];
window.SHOT = { pre: 1.0, dur: 4.8, hud: 'full', notes: false,
  setup() { town('ring', 0, 12, Math.PI, 'vee'); cam({ camDist: 0.7, fov: 45 }); autoParry(true);
    for (const w of ['r1', 'b1', 'r2', 'b2']) { const [x, z] = HB.spots[w]; HB[w] = Enemies.spawn(w[0] === 'b' ? 'brute' : 'ronin', x, z, { spawn: 'none' }); HB[w].hp = HB[w].maxHp = 900; HB[w].cooldown = 99; } },
  // each attacker held on its mark, turned to her, until its blow (v5's lesson: idle, they wander off and swing at the air)
  each(k, t) { for (const [, w] of HB.due) { const e = HB[w], [x, z] = HB.spots[w]; if (e.alive && e.state !== 'attack') { e.x = x; e.z = z; e.vx = e.vz = 0; e.yaw = Math.atan2(Player.x - x, Player.z - z); } }
    if (HB.due.length && t >= HB.due[0][0]) { const [, w, m] = HB.due.shift(); const e = HB[w]; if (e.alive) { e.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); e.startMelee(MELEE[m]); } }
    look(HB.aim, t < 0 ? 1 : 0.1, 1.2); Cam.pitch += (0.1 - Cam.pitch) * 0.08; },
  log(k) { return k % 6 === 0 ? `${((k - 60) / 60).toFixed(2)} ${Player.state} r1=${HB.r1.state} b1=${HB.b1.state} r2=${HB.r2.state} b2=${HB.b2.state} lit=${FX.lit.toFixed(2)} streak=${Combat.streak}` : null; },
};
