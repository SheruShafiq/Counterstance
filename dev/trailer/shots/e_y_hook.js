// Clyde's meathook (X) bites a swordsman and reels him in; the click as the closing ring turns gold lands the POINT BLANK
// (CS-222): the gun driven into his chest, kicked up, spun round his hand. Real AI on the swordsman; the camera sits off his right
// shoulder and frames the hook. The click is his own, timed off the ring (meat.armed), never a guess.
window.SHOT = { pre: 0.9, dur: 3.4,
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
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} z=${Player.z.toFixed(1)} E=${window.__y.e.state} ${window.__y.e.hp | 0}` : null; },
};
