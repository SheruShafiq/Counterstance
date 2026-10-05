// Level 3's press prompt (2026-10-05, the user: "the visual cues ... should be stronger ... and also one to let them know that they
// could have charged the final hit"): stops the chase at one moment so --screenshot shows the HUD as the player sees it.
//   node dev/tools/run.mjs dev/scenarios/elim-cue.js --arg at=ring1 --screenshot l3cue_ring1     (ring1, ring2, charge, nocharge)
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); Player.hp = Player.maxHp; __run(0.3);
const e = Enemies.spawn('ronin', Player.x, Player.z - 4, { spawn: 'none' }); e.hp = e.maxHp = 2000; e.cooldown = 99; e.guards = () => false;
Player.yaw = Math.atan2(e.x - Player.x, e.z - Player.z); Cam.yaw = Player.yaw + Math.PI;
hold('Mouse0', true); Input.mouse.b[0] = true; __run(1.5); hold('Mouse0', false); Input.mouse.b[0] = false;
const at = ARGS.at || 'ring1', open = () => { const m = Player.elm; return Player.state === 'elim' && m && m.press && !m.pend && Player.stateT >= m.at; };
let log = [];
const press = (keep) => { hold('Mouse0', true); Input.mouse.b[0] = true; __run(1 / 60); if (!keep) { hold('Mouse0', false); Input.mouse.b[0] = false; } };
__run(3, () => open()); log.push('ring1 ' + Player.elm?.step);
if (at === 'ring1') { __run(0.04); return { at, log }; }
__run(0.1); press(false); __run(3, () => open() && Player.elm.step === 1); log.push('ring2 ' + Player.elm?.step);
if (at === 'ring2') { __run(0.12); return { at, log }; }
__run(0.1); press(at === 'charge'); __run(at === 'charge' ? 0.7 : 0.08); log.push(`hang charging ${Player.elm?.charging} ${Player.elm?.charge?.toFixed(2)} falling ${Player.elm?.falling}`);
return { at, log, errs: __errs.slice(0, 3) };
