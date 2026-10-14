// The meathook's point blank with a speed ramp (SHOT.timescale, solo only): 1.0 as the ring turns gold, eased down to 0.2 by the
// impact, held ~0.5 s of screen time through the blast, eased back to 1.0. Same staging and input as e_y_hook (the normal take).
// Only on the hook's impact: nothing here is a parry or the Wall (rule 2).
const __yS = (x) => x * x * (3 - 2 * x), __yC = (x) => Math.max(0, Math.min(1, x));
window.SHOT = { pre: 0.9, dur: 3.6,
  timescale: (t) => {
    const Y = window.__y; if (!Y || Y.clk < 0 || t < Y.clk) return 1;
    const down = __yS(__yC((t - Y.clk) / 0.22));                 // the closing: 1 to 0.2 by the impact
    const end = Y.pb >= 0 ? Y.pb + 0.5 : Y.clk + 1.0;           // held ~0.5 s of screen time through the blast
    const up = __yS(__yC((t - end) / 0.15)), base = 1 - 0.8 * down; // then back to normal
    return base + (1 - base) * up;
  },
  setup() {
    town('port', 0, 28, Math.PI, 'clyde'); cam({ camDist: 0.8 }); autoParry(true);
    window.__y = { e: blue(Enemies.spawn('ronin', 0, 12, { spawn: 'none' })), x: -1, clk: -1, pb: -1 };
  },
  each(k, t) {
    const P = Player, Y = window.__y, e = Y.e;
    if (Y.x < 0 && t >= 0.3) { Y.x = t; press('KeyX'); }
    if (Y.x >= 0 && Y.xu === undefined && t >= Y.x + 2 / 60) { Y.xu = 1; up('KeyX'); }
    if (Y.clk < 0 && P.state === 'meathook' && P.meat && P.meat.armed) { Y.clk = t; press('Mouse0'); }
    if (Y.clk >= 0 && Y.clku === undefined && t >= Y.clk + 3 / 60) { Y.clku = 1; up('Mouse0'); }
    if (Y.pb < 0 && P.anim.clip === A.hPointBlank) Y.pb = t;
    const c = e.alive ? e.center : Y.last || e.center; Y.last = c;
    Cam.cine = { pos: new THREE.Vector3(P.x + 2.6, P.y + 1.9, P.z + 6.2), look: new THREE.Vector3(c[0], c[1], c[2]), k: 6, fovAdd: -2 };
  },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} z=${Player.z.toFixed(1)} E=${window.__y.e.state} ${window.__y.e.hp | 0} pb=${window.__y.pb}` : null; },
};
