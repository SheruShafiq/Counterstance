// Clyde's lit limb on a parry, the same frame every time (dev/approved: "His arm/hand having a highlight on parry is phenomenal",
// 2026-10-07): a ronin's cut parried on contact in the dojo, from the side, a few frames after. dev/shots/approved_clyde_parry.png
const P = Player;
// the parry's teach off: its stop waits for a press, and window.__auto below never presses (2026-11-05: the shot froze, no parry)
if (typeof ParryTeach !== 'undefined') ParryTeach.off = true;
if (window.__reseed) __reseed(1);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero('clyde', true); place(-95, 7, 0); P.hp = P.maxHp; Combat.debt = 0; Time.real = 0;
// what the title screen leaves behind, put back (as dev/scenarios/fingerprint.js does): the title runs however many real frames it gets
Object.assign(P, { time: 0, lastParryAt: -9, prevParryAt: -9, caught: false, backstep: false, runPhase: 0, rimT: undefined, hitTick: undefined, parryVar: 0, parrySide: 0, idleT: 0, chiburiAt: 0, lastDashAt: -9, wheelUsed: false, airCuts: 0, pendingCuts: [] });
Object.assign(Cam, { roll: 0, rollV: 0, rollBias: 0, idleT: 0 }); delete Game.acc; window.__t = 1e5; Game.lastT = window.__t;
if (window.__reseed) __reseed(2);
__run(0.3);
const e = Enemies.spawn('ronin', P.x, P.z - 2.2, { spawn: 'none' }); e.hp = e.maxHp = 999; e.cooldown = 0.2;
window.__auto = true; __camSide(4.5, 1.3);
const p0 = P.lastParryAt; let n = 0;
__run(4, () => P.lastParryAt !== p0 && ++n > 4);
// the 3D only: the HUD is still changing (CS-202) and isn't what was approved here
{ const gl = document.getElementById('gl'); await fetch('/shot?name=approved_clyde_parry', { method: 'POST', body: gl.toDataURL('image/png') }); }
window.__auto = false; __cam(null);
return { parried: P.lastParryAt !== p0, frames: n, h: Replay.hash(), st: [P.x, P.z, P.yaw, P.state, Time.real, Time.hitstop, Lit && Lit.k, Cam.pos.x, Cam.pos.y, Cam.pos.z, Cam.look.x, R.camera.position.x, R.camera.position.z, P.anim && P.anim.pose.rR, FX.count && FX.count(), Sim.s, Math.random()].map(v => typeof v === 'number' ? +v.toFixed(6) : v) };
