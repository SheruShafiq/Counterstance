// Real input through the existing game: a cut, a parry exchange, then Clyde's locomotion/recoil transitions.
const { markMotion, motionFrame } = await import('/dev/motion-capture.js');
Variant.set('embodiedMotion', ARGS.mode || 'B'); Variant.set('embodiedImpact', 'A');
const result = {}, reset = hero => {
  Game.startPlayground(9); __run(.3); Dojo.clear(); Player.setHero(hero, true); place(-95, 7, 0);
  window.__cells = []; markMotion(hero + ' setup');
};
const shot = label => {
  const P = Player, camera = R.camera, position = camera.position.clone(), rotation = camera.quaternion.clone();
  try {
    for (const angle of [-1.2, .35]) {
      // A zero-time draw does not run Cam.update: position the render camera explicitly, then restore it for play.
      camera.position.set(P.x + Math.sin(angle) * 4, P.y + 2, P.z + Math.cos(angle) * 4); camera.lookAt(P.x, P.y + .9, P.z); camera.updateMatrixWorld(true);
      Game.draw(0); __cell(`${label} frame ${motionFrame()}`, P.x, P.y + .9, P.z, 360);
    }
  } finally { camera.position.copy(position); camera.quaternion.copy(rotation); camera.updateMatrixWorld(true); }
};
reset('vee');
const foe = Enemies.spawn('ronin', Player.x, Player.z - 2, { spawn: 'none' }); __run(.4);
markMotion('Vee: run into grounded cuts'); hold('KeyW', true); __run(.15); hold('KeyW', false);
for (let i = 0; i < 3; i++) { tap('Mouse0'); __run(.1); shot('Vee cut'); __run(.2); }
result.cut = { hp: Player.hp, enemyHp: foe.hp, state: Player.state };
markMotion('Vee: ordinary parry exchange');
let parries = 0; const answer = Combat.answer;
Combat.answer = function (...args) { const r = answer.apply(this, args); parries++; return r; };
try {
  for (let i = 0; i < 360; i++) {
    __run(1 / 60); if (Combat.pending.length) Input.press('parry');
    if (i % 90 === 0) shot('Vee parry exchange');
  }
} finally { Combat.answer = answer; }
result.parry = { answered: parries, hp: Player.hp, enemyHp: foe.hp }; await __sheet('motion_review_vee_' + (ARGS.mode || 'B'), 4);
reset('clyde'); markMotion('Clyde: idle to run to jump'); __run(.25); shot('Clyde idle');
hold('KeyW', true); __run(.3); shot('Clyde run'); tap('Space'); __run(.2); shot('Clyde jump'); hold('KeyW', false); __run(1.2); shot('Clyde landing');
markMotion('Clyde: fire and recover');
Enemies.spawn('ronin', Player.x, Player.z - 3, { spawn: 'none' }); __run(.3);
for (let i = 0; i < 3; i++) { tap('Mouse0'); __run(.08); shot('Clyde fire'); __run(.25); }
result.clyde = { hp: Player.hp, state: Player.state, ammo: Player.gun.ammo, root: [Player.x, Player.y, Player.z] };
await __sheet('motion_review_clyde_' + (ARGS.mode || 'B'), 4); __cam(null);
return result;
