// v5 take, bars 30-33 (the Wall): the spaceport's hall, three dancers' hundred cuts from every side and swordsmen between, one read carrying
// the barrage (autoParry: the Wall's own rule), the streak climbing past 100 on the HUD; no slow motion (rule 2). The game's camera drawn back
// a step (camDist 1.05) so the sparks don't fill the frame; the dancers staggered so the climb is steady, not one white burst.
const START = [0.0, 0.55, 1.1, 1.65, 2.2, 2.75, 3.3, 3.85]; // (eight dancers, one starting every 0.55 s: each hundred ends with its dancer broken, OPEN, so one Wall past 100 is a chain of hundreds)
window.SHOT = { pre: 1.5, dur: 11, hud: 'full', notes: false,
  setup() { town('port', 0, 20, Math.PI, 'vee'); cam({ camDist: 1.05 }); autoParry(true); Tune.load(); Tune.v.attackers = 9; Tune.v.aggression = 2.2;
    window.D = ring('dancer', 8, 3.0, 0, 18, 0.4, { spawn: 'none' }); window.G = [...D, ...ring('ronin', 3, 3.4, 0, 18, 1.1, { spawn: 'none' })];
    for (const e of G) { e.hp = e.maxHp = 99999; e.cooldown = 99; } place2(0, 18, Math.PI); },
  each(k, t) { D.forEach((d, i) => { if (t > START[i] - 0.1 && d.state === 'idle') { d.cooldown = 0.3; d.startHundred(20); } }); // (the dancers never rest: x_wall's way, the Wall unbroken past 100)
    for (const e of G) if (!D.includes(e) && e.cooldown > 50 && t > 2) e.cooldown = 1;
    Cam.yaw += 0.0022; Cam.pitch += (0.32 - Cam.pitch) * 0.05; },
  log(k) { return k % 15 === 0 ? `${((k - 90) / 60).toFixed(2)} ${Player.state} hp=${Player.hp | 0} streak=${Combat.streak} flow=${Combat.flow ? Combat.flow.count : '-'} lit=${FX.lit.toFixed(2)} D=${D.map((d) => d.state[0] + (d.atk && d.atk.def ? d.atk.def.hits.length : '')).join('')}` : null; },
};
