// Crew c, e_c_iai3: the draw-cut at level 3. Hold attack from the start for about 1.3 s (a level-3 charge). With a swordsman within reach it's the
// teleport combo (elimTarget); with none, the beam, and a press of attack on the beam finds the blink (vee.js fireBeam, startBlink).
const tl = timeline([[0.00, 'down', 'Mouse0'], [1.75, 'up', 'Mouse0'], [2.9, 'tap', 'Mouse0']]);
window.SHOT = {
  pre: 1.4, dur: 4.6,
  setup() { cam({ camDist: 0.85 }); loveTown(); startSet(0, -306, Math.PI); autoParry(true); window.E = tough(Enemies.spawn('ronin', 0.2, -308.2, {}), 3000); },
  each(k, t) { tl(t); operator([Player, E], { yaw: -0.8, dist: 4.8, up: 0.9, follow: 0.7, lookUp: 1.2, k: 3.2, floor: 0, fov: -4 }); },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} lvl=${Player.iaiLevel} E ${E.state} hp=${E.hp}` : null; },
};
