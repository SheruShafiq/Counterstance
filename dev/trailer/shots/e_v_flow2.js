// Crew v, e_v_flow2: the grapple. X on a swordsman across the plaza: she turns to him, the hook goes, he's yanked in, and the catch cut meets him
// in the air. Then the ground string on the next one, three cuts.
const tl = timeline([[0.2, 'down', 'KeyX'], [0.55, 'up', 'KeyX'], [1.0, 'tap', 'Mouse0'], [2.7, 'tap', 'Mouse0'], [2.95, 'tap', 'Mouse0'], [3.2, 'tap', 'Mouse0']]);
let FA = null, FB = null;
window.SHOT = {
  pre: 1.2, dur: 4.6,
  setup() { cam({ camDist: 0.7 }); loveTown(); startSet(0, -304, Math.PI); autoParry(true);
    FA = Enemies.spawn('ronin', 1.0, -313.5, { spawn: 'walk' }); FA.hp = FA.maxHp = 300;
    FB = Enemies.spawn('ronin', -1.8, -311.2, { spawn: 'walk' }); FB.hp = FB.maxHp = 300; },
  each(k, t) {
    tl(t);
    if (t < 0.7) yawTo(FA.x, FA.z, 0.25); // the player turns to him, as with the mouse
    operator([Player, FA], { yaw: 1.2, dist: 7.0, up: 1.0, follow: 0.6, lookUp: 1.2, k: 3, floor: 0, fov: -4 });
  },
  log(k) { return k % 8 === 0 ? `${k} ${Player.state}${Player.attack ? ':' + Player.attack.key : ''} hook=${!!Player.hook} aim=${Player.aim ? 'y' : 'n'} FA ${FA.state}${FA.alive ? '' : 'x'}@${Math.hypot(FA.x - Player.x, FA.z - Player.z).toFixed(1)} FB ${FB.state}@${Math.hypot(FB.x - Player.x, FB.z - Player.z).toFixed(1)}` : null; },
};
