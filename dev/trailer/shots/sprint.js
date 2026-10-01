// A sprint into a group and the spin ("like a spinning beyblade entering the fight").
const tl = timeline([[-0.9, 'down', 'KeyW'], [-0.8, 'tap', 'ShiftLeft'], [0.55, 'tap', 'Mouse0'], [1.6, 'up', 'KeyW']]);
window.SHOT = {
  pre: 1.0, dur: 3.2,
  setup() { cam({ camDist: 0.9 }); arena(Math.PI, 0, 14); autoParry(true); window.G = [...ring('ronin', 4, 1.6, 0, -4, 0.4)]; for (const e of G) tough(e, 80); },
  each(k, t) { tl(t); Cam.pitch = 0.08; if (t < 0.5) yawTo(0, -4, 0.2); },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state}:${Player.attack ? Player.attack.key : ''} v=${Math.hypot(Player.vx, Player.vz).toFixed(1)} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
