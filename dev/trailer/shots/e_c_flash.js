// Crew c, e_c_flash: THE FLASH (speed.js, shipped: Speed hits is the picked row). Vee sprints down the runway with Weight to spend (Combat.debt
// = 20) and attacks into a column of four swordsmen: the press fires once they're in reach (about 10 m), and each chained press flashes at the
// next one. A white streak through the line, the sheath clicks, they're thrown. The camera trails her, low, behind the line.
let fired = 0, pressUntil = -9, lastChain = -9;
const tl = timeline([[-0.9, 'down', 'KeyW'], [-0.8, 'tap', 'ShiftLeft']]);
window.SHOT = {
  pre: 0.6, dur: 3.6,
  setup() {
    cam({ camDist: 0.85 }); plaza(0, -296, Math.PI); Combat.debt = 20; autoParry(true); // (the plaza: the column stays north of centre, so the chain's landing stays off the edge at -332)
    window.G = [-308.5, -312.0, -315.5, -319.0].map((z, i) => tough(Enemies.spawn('ronin', (i % 2 ? 0.45 : -0.4), z, {}), 400));
  },
  each(k, t) {
    tl(t); const P = Player, sp = Math.hypot(P.vx, P.vz);
    const e = nearest((x) => x.z < P.z - 1); const d = e ? Math.hypot(e.x - P.x, e.z - P.z) : 99;
    if (t > pressUntil + 0.05 && !P.flashDraw) {
      if (fired === 0 && t > 0 && sp > 8 && d < 10) { press('Mouse0'); pressUntil = t + 0.05; fired++; }
      else if (fired > 0 && fired < 6 && Speed.chaining(P) && t - lastChain > 0.12) { press('Mouse0'); pressUntil = t + 0.05; lastChain = t; fired++; }
    }
    if (t >= pressUntil) up('Mouse0');
    chase({ back: 4.6, up: 1.05, lookUp: 0.6, side: 1.1, ahead: 5, k: 14, turn: 0.05, fov: -3 });
  },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} v=${Math.hypot(Player.vx, Player.vz).toFixed(1)} z=${Player.z.toFixed(1)} fired=${fired} debt=${Combat.debt} G=${G.map((g) => g.alive ? g.state : 'x').join(',')}` : null; },
};
