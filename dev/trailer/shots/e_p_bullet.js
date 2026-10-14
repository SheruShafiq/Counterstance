// e_p_bullet: a gunner's 16-round volley read from the side, Vee large in the foreground (a third of the screen high) and the gunner
// visible down the plaza behind her: the first bullet is parried, the Wall carries the rest, the wrist flicks and the rounds go back.
window.SHOT = { pre: 1.3, dur: 5.5, hud: 'clean',
  setup() { loveTown(); startSet(0, -305, Math.PI); cam({ camDist: 0.8 }); Game.wave = 8; autoParry(true);
    window.E = Enemies.spawn('gunner', 0, -313.4, { spawn: 'walk' }); E.cooldown = 99; E.hp = E.maxHp = 100; E.thinkGunner = function (dt) { this.brake(dt, 10); }; window.fired = false; },
  each(k, t) {
    // a steady three-quarter side view: Vee's right, the gunner's muzzle flashes down the plaza to the left of centre
    const s = Math.max(0, t);
    Cam.cine = { pos: new THREE.Vector3(4.6 - s * 0.02, 1.25, -301.5), look: new THREE.Vector3(0, 1.15, -307), k: 20, fovAdd: -2 };
    if (!fired && t > 0.3 && E.alive && E.state === 'idle') { fired = true; E.startVolley(); }
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.alive ? E.state : 'dead'} lit=${FX.lit.toFixed(2)} streak=${Combat.streak} flow=${Combat.flow.count}` : null; },
};
