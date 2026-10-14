// Crew v, e_v_flow1: THE FLASH out of a sprint (speed.js, shipped). Vee sprints down the plaza with Weight to spend (Combat.debt = 20) straight at a
// line of four swordsmen. Attack is pressed once the nearest is 4-6 m away: at speed (sprint, above 8.2 m/s, on the ground and free) the press is the
// draw, and the release is the flash: a streak through the line, then chained presses flash the next ones (2 Weight each).
const tl = timeline([[-0.9, 'down', 'KeyW'], [-0.8, 'tap', 'ShiftLeft']]);
let fired = 0, pressUntil = -9, lastChain = -9;
window.SHOT = {
  pre: 0.6, dur: 3.6,
  setup() {
    cam({ camDist: 0.85 }); plaza(0, -296, Math.PI); Combat.debt = 20; autoParry(true);
    window.G = [-311.1, -314.6, -318.1, -321.6].map((z, i) => { const e = Enemies.spawn('ronin', (i % 2 ? 0.45 : -0.4), z, { spawn: 'walk' }); e.hp = e.maxHp = 300; return e; });
  },
  each(k, t) {
    tl(t); const P = Player, sp = Math.hypot(P.vx, P.vz);
    const e = nearest((x) => x.z < P.z - 1); const d = e ? Math.hypot(e.x - P.x, e.z - P.z) : 99;
    if (t > pressUntil + 0.05 && !P.flashDraw) {
      if (fired === 0 && t > 0 && sp > 8.5 && d >= 4 && d <= 6) { press('Mouse0'); pressUntil = t + 0.05; fired++; }
      else if (fired > 0 && fired < 4 && Speed.chaining(P) && t - lastChain > 0.12) { press('Mouse0'); pressUntil = t + 0.05; lastChain = t; fired++; }
    }
    if (t >= pressUntil) up('Mouse0');
    chase({ back: 4.6, up: 1.05, lookUp: 0.6, side: 1.1, ahead: 5, k: 14, turn: 0.05, fov: -3 });
  },
  log(k) { const P = Player, sp = Math.hypot(P.vx, P.vz); const e = nearest((x) => x.z < P.z - 1); const d = e ? Math.hypot(e.x - P.x, e.z - P.z) : 99;
    return k % 3 === 0 ? `${k} st=${P.state} sprint=${P.sprint} rush=${P.rush} grnd=${P.onGround} v=${sp.toFixed(1)} draw=${P.flashDraw ? 'D' + (P.flashDraw.just ? 'J' : '') : '-'} chain=${Speed.chaining(P) ? 1 : 0} thru=${P.thru ? P.thru.phase : '-'} near=${d.toFixed(1)} fired=${fired} debt=${Combat.debt} G=${G.map((g) => g.alive ? g.state : 'x').join(',')}` : null; },
};
