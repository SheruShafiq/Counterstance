const PAR = []; { const o = Combat.parry; Combat.parry = function (s) { PAR.push(window.__frameK); return o.call(this, s); }; }
// Crew v, e_v_flow3_ramp: the same dive, with two speed ramps: the superhero landing (1.0 down to 0.2, held through the shockwave, back to 1.0) and the
// dive wave's impact through the ring. Ramps only on those impacts; the swordsmen's own cuts land in the ramp windows only if they have to.
const sm = (x) => x * x * (3 - 2 * x);
const RAMP = (t, T, lo = 0.2) => { const a = T - 0.35, b = T - 0.1, c = T + 0.35, d = T + 0.7; if (t <= a || t >= d) return 1; if (t < b) return 1 - (1 - lo) * sm((t - a) / (b - a)); if (t <= c) return lo; return lo + (1 - lo) * sm((t - c) / (d - c)); };


let st = 0, landT = null, relT = null, G = [];
window.SHOT = {
  pre: 0.7, dur: 6.2, timescale: (t) => Math.min(RAMP(t, 2.35), RAMP(t, 3.5)),
  setup() { cam({ camDist: 0.85 }); loveTown(); startSet(0, -273, Math.PI, 46); Combat.debt = 30;
    G = ring('ronin', 7, 6.5, 0, -301, 0.2, { spawn: 'walk' }); for (const e of G) e.hp = e.maxHp = 260; },
  each(k, t) {
    const P = Player; if (t < -0.55) return;
    steer(-P.x * 0.1, -1, st >= 4 ? 0 : 1);
    if (t > -0.5 && t < -0.48) press('ShiftLeft'); else up('ShiftLeft');
    if (st === 0 && P.z < -284.5) { st = 1; press('Space'); }
    else if (st === 1 && P.vy < 0.3) { up('Space'); st = 2; }
    else if (st === 2) { press('Space'); st = 3; }
    else if (st === 3 && P.vy < 0.3) { up('Space'); press('KeyC'); st = 4; }                          // C held in the air: the dive
    else if (st === 4 && P.onGround) { st = 5; landT = t; }                                            // the landing
    else if (st === 5 && t > landT + 1.0) { up('KeyC'); st = 6; relT = t; }                            // the wave let go
    if (st < 4) chase({ back: 4.5, up: 1.8, lookUp: 0.6, side: 1.8, ahead: 3, k: 10, turn: 0.04, fov: -8 });
    else Cam.cine = { pos: new THREE.Vector3(Player.x, 3.2, Math.max(-328, Player.z - 11)), look: new THREE.Vector3(Player.x, 0.9, Player.z), k: 6, fovAdd: -2 };
  },
  log(k) { return k % 6 === 0 ? `${k} st=${st} ${Player.state}${Player.onGround ? '' : ':air'} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(1)} vy=${Player.vy.toFixed(1)} parries=[${PAR.join(",")}] alive=${G.filter((e) => e.alive).length} debt=${Combat.debt}` : null; },
};
