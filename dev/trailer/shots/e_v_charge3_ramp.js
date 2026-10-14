// Crew v, e_v_charge3_ramp: the same level-3 beam and blink, with a speed ramp on the blink's impact: 1.0 eased down to 0.2, held through the
// cut (about 0.45 s of screen time), and eased back. Parries are logged by frame, so the ramp window can be checked for any.
const tl = timeline([[0, 'down', 'Mouse0'], [1.65, 'up', 'Mouse0'], [2.2, 'tap', 'Mouse0']]);
const sm = (x) => x * x * (3 - 2 * x);
const RAMP = (t, T, lo = 0.2) => { const a = T - 0.35, b = T - 0.1, c = T + 0.35, d = T + 0.7; if (t <= a || t >= d) return 1; if (t < b) return 1 - (1 - lo) * sm((t - a) / (b - a)); if (t <= c) return lo; return lo + (1 - lo) * sm((t - c) / (d - c)); };
const PAR = []; { const o = Combat.parry; Combat.parry = function (s) { PAR.push(window.__frameK); return o.call(this, s); }; }
let spawned = false, H = [];
window.SHOT = {
  pre: 0.8, dur: 4.4, timescale: (t) => RAMP(t, 2.3),
  setup() { cam({ camDist: 0.85 }); loveTown(); startSet(0, -306, Math.PI); autoParry(true); Combat.debt = 0; },
  each(k, t) {
    tl(t);
    if (!spawned && t >= 1.3) { spawned = true; H = [[0.1, -319.3], [-1.2, -320.8]].map(([x, z]) => { const e = Enemies.spawn('ronin', x, z, { spawn: 'walk' }); e.hp = e.maxHp = 300; return e; }); }
    if (H.length) operator([Player, H[0]], { yaw: 0.22, dist: 11, up: 2.6, follow: 0.3, lookUp: 1.4, k: 3, floor: 0, fov: -2 });
    else operator([Player], { yaw: 0.22, dist: 9, up: 2.6, follow: 0.3, lookUp: 1.4, k: 3, floor: 0, fov: -2 });
  },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state}${Player.attack ? ':' + Player.attack.key : ''} lvl=${Player.iaiLevel} H=${H.map((g) => g.state + (g.alive ? '' : 'x')).join(' ')} parries@frames=[${PAR.join(',')}]` : null; },
};
