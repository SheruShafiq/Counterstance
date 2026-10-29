// The cast at once on a phone's budget (CS-191's Done-when: "seven to twenty at once on a phone's budget"; HQ, 2026-10-29: "twenty cast
// figures, the seven kinds and townsfolk mixed, some under 25 m and some past ... frame median and p95 against the same scene with none").
// Staged by the unattended run: /?perf=auto&scene=crowd&crowd=20&device=iphone15pro-sim#playground/9/vee (crowd=0: the same scene, none).
// Two thirds are the seven enemy kinds in their cast bodies, 6 to 22 m round the hero, too tough to fall (the run fights them for its
// 35 s); a third are the story's people and townsfolk walking in place 30 to 48 m off, past the line where the far tier (CastFar)
// instances them. The playground's own fight is cleared first. crowd=0 is the scene with none at all: the difference is the cast's bodies
// and the thirteen enemies' fight together (their minds, blows and effects), not the bodies alone.
const n = +(new URLSearchParams(location.search).get('crowd') ?? 20), P = Player;
Variant.set('cast', 'B'); PG.invulnerable = true; Sound.setMuted(true); // (the simulator plays aloud on the user's Mac; both runs alike)
for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
const types = ['ronin', 'gunner', 'brute', 'dancer', 'caster', 'duelist', 'herald'], nE = Math.round(n * 0.65), people = [];
for (let i = 0; i < nE; i++) { const a = i * 2.39996, d = 6 + (i / Math.max(1, nE - 1)) * 16;
  const e = Enemies.spawn(types[i % 7], P.x + Math.sin(a) * d, P.z + Math.cos(a) * d, { spawn: 'none' }); e.hp = e.maxHp = 1e6; }
const who = ['townsfolk', 'priest', 'townsfolk', 'tobias', 'townsfolk', 'noor', 'rafe'];
for (let i = 0; i < n - nE; i++) { const a = (i / Math.max(1, n - nE) - 0.5) * 2.2, d = 30 + i * 3;
  const e = Cast.person(who[i % 7], P.x + Math.sin(a) * d, P.z + Math.cos(a) * d, i * 2.3, { seed: i + 1 }); e.walking = i % 3 !== 0; e.runPhase = i * 1.7; R.actors.add(e.fig.group); people.push(e); }
// the people have no game of their own: posed and drawn each step here, as a scene would
const sim = Game.simulate.bind(Game);
Game.simulate = (dt) => { sim(dt); for (const e of people) { if (e.walking) { const sp = 1.3 * e.scale; e.vx = Math.sin(e.yaw) * sp; e.vz = Math.cos(e.yaw) * sp; e.runPhase += dt * 7.5; } else { e.vx = e.vz = 0; } e.time += dt; kidPose(e, e.anim.pose); e.draw(); } };
window.__crowd = { enemies: nE, people };
