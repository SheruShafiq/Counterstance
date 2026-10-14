// e_p_dark: THE BREAKDOWN SHOT. One steady camera, Vee in the dark rain on the plaza (neon behind), two swordsmen; exactly three parries
// 1.85 s apart (a bar at 130 BPM), each a full lights-out with the sparks lighting the roof and catching the rain. Nothing else moves.
const GAP = 1.85, FIRST = 0.95; // the parry moments (recording seconds), aimed
let cur = 0, started = false, parries = [];
const HOME = { SA: [-0.95, -307.75], SB: [0.95, -307.75] };
window.SHOT = { pre: 1.6, dur: 6.0, hud: 'none',
  setup() { loveTown(); startSet(0, -306, Math.PI); autoParry(true); cam({ camDist: 0.8 }); World.rain.visible = true;
    window.SA = Enemies.spawn('ronin', HOME.SA[0], HOME.SA[1], { simple: true, spawn: 'walk' }); window.SB = Enemies.spawn('ronin', HOME.SB[0], HOME.SB[1], { simple: true, spawn: 'walk' });
    for (const e of [SA, SB]) { e.cooldown = 1; e.hp = e.maxHp = 9999; e.guards = () => false; }
    const ans = Combat.answer; Combat.answer = function (s, c) { parries.push(window.__rt); return ans.call(this, s, c); }; },
  each(k, t) {
    window.__rt = +t.toFixed(2);
    const s = Math.max(0, t);
    // a steady three-quarter camera, low, a very slow push in
    Cam.cine = { pos: new THREE.Vector3(3.3 - s * 0.05, 0.75, -304.9 - s * 0.03), look: new THREE.Vector3(-0.1, 1.15, -307.0), k: 30, fovAdd: -6 };
    const order = [SA, SB, SA], name = ['SA', 'SB', 'SA'];
    // real AI (no pins, the user's "goofy" note): each attacker's cooldown counts down to its scheduled cut, so it closes in on its own
    // feet; the cut itself is started on the beat once it is in reach (the slash lands 0.72 s into its wind-up)
    for (const e of [SA, SB]) e.posture = 0;
    if (cur < 3) {
      const e = order[cur], due = FIRST + cur * GAP - 0.74, other = e === SA ? SB : SA;
      if (e.state === 'idle') e.cooldown = Math.max(0, due - t);
      if (other.state === 'idle') other.cooldown = Math.max(other.cooldown, 0.6);
      const d = Math.hypot(e.x - Player.x, e.z - Player.z);
      if (t >= due && e.state === 'idle' && d < 2.8) { e.startMelee(MELEE.slash); cur++; }
    }
    // (no position pull: holding an idle enemy in place plays its backpedal on the spot, the user's "goofy" note, 2026-10-13)
  },
  log(k) { return k % 15 === 0 ? `${k} E:${SA.state}/${SB.state} cur=${cur} lit=${FX.lit.toFixed(2)} streak=${Combat.streak} parries=${parries.join(',')}` : null; },
};
