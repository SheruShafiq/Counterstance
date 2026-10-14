// Evolution trailer, crew m (MOVEMENT) 1/7: an establishing beat. Vee alone on a 25 m tower roof of the Old Honeymoon Strip, in the rain, the
// town spread out behind her; the camera pushes in and cranes a little. After 2.7 s she taps Shift, sprints to the roof edge and jumps out of frame.
// (Clean dark sky above her for the terminal title.) The rain is the game's own (it is switched off for towns; the shot switches it on.)
let jumpAt = null;
const tl = timeline([[2.7, 'tap', 'ShiftLeft']]);
window.SHOT = { pre: 1.2, dur: 4.6, mask: [[500, 60, 1440, 240]],
  setup() { town('strip', 27.5, -4.5, -Math.PI / 2, 'vee'); World.rain.visible = true; cam({ camDist: 0.85 }); },
  each(k, t) {
    const P = Player, V = THREE.Vector3; tl(t);
    if (t > 2.65) steer(-1, 0); // west, toward the edge
    if (t > 2.65 && jumpAt === null && P.x < 22.3) { jumpAt = t; press('Space'); } else if (jumpAt !== null && t > jumpAt + 0.12) up('Space');
    const u = Math.min(1, Math.max(0, (t + 1.2) / 6)); // the push-in, the crane
    Cam.cine = { pos: new V(33.8 - u * 2.0, 26.7 + u * 1.7, -5.9 + u * 0.4), look: new V(23.5, 28.5 + u * 0.4, -5.0), k: 30, fovAdd: -2 };
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state}${Player.onGround ? '' : ':air'} x=${Player.x.toFixed(1)} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(1)}` : null; },
};
