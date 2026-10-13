// Crew v, e_v_p_bullet: a gunner's volley, carried by the Wall. A side view perpendicular to the Vee-gunner line, the gunner 8 m down the plaza and
// clearly in frame. The first round is parried, the Wall carries the rest, the wrist flicks and the rounds go back. Real AI; the volley is triggered
// once on his idle beat.
let fired = false;
window.SHOT = {
  pre: 0.6, dur: 4.6, hud: 'clean',
  setup() { loveTown(); startSet(0, -305, Math.PI); cam({ camDist: 0.8 }); Game.wave = 8; autoParry(true);
    window.E = Enemies.spawn('gunner', 0, -313.0, { spawn: 'walk' }); E.hp = E.maxHp = 100; },
  each(k, t) {
    const s = Math.max(0, t);
    // the side: x 5.5 m off the line, at the middle of the two (z -309), looking across it, so Vee and the gunner sit at either end of the frame
    Cam.cine = { pos: new THREE.Vector3(5.5, 1.5, -309 - s * 0.01), look: new THREE.Vector3(0, 1.3, -309), k: 20, fovAdd: -2 };
    if (!fired && t > 0.3 && E.alive && E.state === 'idle') { fired = true; E.startVolley(); }
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.alive ? E.state : 'dead'} lit=${FX.lit.toFixed(2)} streak=${Combat.streak} flow=${Combat.flow.count}` : null; },
};
