// Crew q, e_q_thunder: the Thunderclap to level 10, A HUNDRED (Weight 21), in the Love Town plaza, with the hundred flashes. The same
// staging as e_k_hundred (lt_thunder.js: the map through ten points, the sky dropped where you aim), but the camera is a steady operator
// from the open south-east corner of the plaza, high, looking back across the storm: the hotel tower and the resort towers stand behind the
// lens, never between it and the action. No enemy is pinned: the game holds the world during the Counter, nothing else is frozen.
const tl = timeline([[-15.5, 'down', 'KeyE'], [0.0, 'up', 'KeyE']]);
let planned = false, fell = false;
const MID = { x: 0, y: 0, z: -313 }; // the crowd's centre, a body for the operator to frame with Vee
// The Counter writes its own camera every frame (the sky drop's view, which ends behind the towers): this runs after it, in Cam.update, for the whole Counter
const _cu = Cam.update; Cam.update = function (dt, look) { if (Game.release && (Game.release.phase === "plan" || Game.release.phase === "aim")) operator([Player, MID], { yaw: 0.75, dist: 17, up: 6.5, follow: 0.25, lookUp: 1.4, k: 2.5, fov: 4 }); return _cu.call(this, dt, look); };
window.SHOT = { masks: [[0, 0, 560, 270], [1460, 40, 1920, 225], [0, 820, 560, 1070], [1450, 860, 1920, 1050], [860, 470, 1060, 670]],
  pre: 15.8, dur: 9,
  setup() { cam({ camDist: 0.9 }); plaza(0, -306, Math.PI); window.G = [...ring('ronin', 5, 7, 0, -313, 0.2), ...ring('gunner', 3, 11, 0, -313, 1)]; for (const e of G) { e.hp = e.maxHp = 400; } Combat.debt = 21; },
  each(k, t) {
    tl(t); Player.hp = Player.maxHp; // (the staging keeps Vee up through the 16 s of gather before the take: no death, no respawn; the wave is NOT pinned)
    const r = Game.release;
    if (r && r.phase === 'plan' && !planned && r.t > 0.35) { // the map: a path through all of them, as fast as a hand clicks it
      planned = true; let x = Player.x, z = Player.z; const left = G.filter((e) => e.alive), marks = [];
      while (left.length && marks.length < 10) { left.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); const e = left.shift(); const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1; x = e.x + dx / d * 1.5; z = e.z + dz / d * 1.5; marks.push([x, z]); }
      r.marks = marks; press('KeyE');
    } else if (planned && k % 2 === 0) up('KeyE');
    if (r && r.phase === 'aim' && !fell && r.t > 0.5) { fell = true; press('Mouse0'); } else if (fell) up('Mouse0');
  },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} lvl=${Player.gatherLevel} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
