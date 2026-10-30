// The works' gantry (the story lane, CS-032: a ledge only the charged jump reaches): from the first crossing (5 m, the stairs' top), a plain
// jump and double jump toward it, and a charged one (Space held, let go, the double jump at the top), by keys; where each comes to rest; and
// the gantry from the start at the play camera. → dev/shots/gantry_<start|top>.png
await import('/dev/drive.js');
const P = Player, info = {};
Settings.set('hero', ARGS.hero || 'vee'); P.setHero(ARGS.hero || 'vee', true); Settings.set('perfHud', false);
const d = TOMBAUGH.find((t) => t.id === 'works'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'works', stage: 0, clock: d.clock || 86400 }); __run(0.5);
Unlocks.grant && Unlocks.grant('bigAir'); PG.invulnerable = true;
const tryJump = (charged) => {
  P.x = -2.8; P.z = 53.4; P.y = World.groundAt(P.x, P.z, 6); P.vx = P.vz = P.vy = 0; P.onGround = true; P.state = 'free'; P.yaw = Math.PI; Cam.yaw = 0; __run(0.4);
  const y0 = P.y; let top = 0;
  if (charged) { Combat.debt = +(ARGS.weight ?? 6); hold('Space', true); __run(+(ARGS.hold ?? 1.6)); hold('KeyW', true); hold('Space', false); } else { hold('KeyW', true); hold('Space', true); __run(1 / 60); hold('Space', false); } // (charged standing still: walking, the charge carried her off the crossing)
  for (let i = 0; i < 180; i++) { __run(1 / 60); top = Math.max(top, P.y); if (P.vy < 0.5 && !P.onGround && !P._dj) { P._dj = 1; hold('Space', true); __run(1 / 60); hold('Space', false); } if (P.onGround && i > 20) break; }
  hold('KeyW', false); P._dj = 0; __run(0.5); return { from: +y0.toFixed(2), top: +top.toFixed(2), rest: [+P.x.toFixed(1), +P.y.toFixed(2), +P.z.toFixed(1)], up: P.y > 11.5 };
};
info.plain = tryJump(false); info.charged = tryJump(true); info.tier = P.jumpTier; info.weightLeft = Combat.debt;
P.x = 0; P.z = 62; P.y = 0; P.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.05; __run(1); Game.banner = null; await __shot('gantry_start');
P.x = -2.8; P.z = 40; P.y = World.groundAt(-2.8, 40, 13); P.yaw = Math.PI; Cam.yaw = 0; __run(1); await __shot('gantry_top');
await Promise.all(window.__shots || []); return { info, errs: __errs.slice(0, 5) };
