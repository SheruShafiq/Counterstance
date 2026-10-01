// A crowd: they come from every side; every blow is answered (one read carries the rest); the string cuts back in between.
let cd = 0;
window.SHOT = {
  pre: 2.4, dur: 9,
  setup() { cam({ camDist: 0.85 }); arena(Math.PI, 0, 2); autoParry(true); window.G = [...ring('ronin', 4, 3.2, 0, 0, 0.4), Enemies.spawn('dancer', 3, -3, {}), Enemies.spawn('brute', -3, -3.5, {})]; for (const e of G) { e.hp = e.maxHp = 600; } Tune.v.attackers = 4; Tune.v.aggression = 2.2; },
  each(k, t) {
    cd -= 1 / 60; const e = nearest();
    if (e && cd <= 0 && Player.state === 'free' && Math.hypot(e.x - Player.x, e.z - Player.z) < 3.5 && k % 3 === 0) { Input.press('attack'); cd = 0.5; }
    Cam.yaw += 0.004; Cam.pitch = 0.2;
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} lit=${FX.lit.toFixed(2)} flow=${Combat.flow.count} streak=${Combat.streak} hp=${Player.hp | 0}` : null; },
};
