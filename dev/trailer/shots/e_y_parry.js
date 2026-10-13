// Clyde's parries by limb (his own, not a blade's): the open hand chops a light cut, the forearm takes a medium one, the knee or the elbow a
// heavy one. Two swordsmen come at him; autoParry reads every blow on time (the one parry, the Wall's own rule). The camera is off his right
// side so the hand and the forearm read. Clyde's lights stay on (his parry darkness is none by default: rule 3's exception).
window.SHOT = { pre: 0.5, dur: 5.0,
  setup() {
    town('ring', 0, 30, Math.PI, 'clyde'); cam({ camDist: 0.8 }); autoParry(true);
    window.__y = { e: [[-1.0, 25.4], [1.2, 25.0]].map(([x, z]) => blue(Enemies.spawn('ronin', x, z, { spawn: 'none' }))), ln: -1 };
  },
  each(k, t) {
    const P = Player, Y = window.__y;
    Cam.cine = { pos: new THREE.Vector3(P.x + 3.4, P.y + 1.7, P.z - 1.6), look: new THREE.Vector3(P.x - 0.4, P.y + 1.3, P.z - 2.6), k: 6, fovAdd: 0 };
  },
  log(k) { const P = Player, Y = window.__y; if (P.limbN !== Y.ln) { Y.ln = P.limbN; return `${k} parry#${P.limbN} ${P.limb} ${P.state}`; } return null; },
};
