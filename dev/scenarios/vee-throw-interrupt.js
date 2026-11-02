// Real throw state, then the game's hit path: the blade must leave from the hand and return when interrupted.
'use strict';
const P = Player, tag = ARGS.name || 'before', rows = [];
Game.startPlayground(9); __run(0.5);
for (const e of Enemies.list) { e.alive = false; e.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, Math.PI); P.yaw = Math.PI; PG.invulnerable = false; __run(0.3);
const frame = (label) => {
  Game.draw(0); const T = new V3(P.x, P.y + 0.95, P.z), c = R.camera;
  for (const [name, a] of [['front', 0.15], ['side', Math.PI / 2], ['back', Math.PI]]) {
    const y = P.yaw + a; c.position.set(T.x + Math.sin(y) * 4.6, T.y + 0.25, T.z + Math.cos(y) * 4.6); c.lookAt(T); c.updateMatrixWorld();
    Game.draw(0); __cell(label + ' ' + name, T.x, T.y, T.z, 420);
  }
};
let launch = null; const state0 = VeeMove.stateThrowC;
VeeMove.stateThrowC = function (p, dt) { const phase = p.vt?.ph; state0.call(this, p, dt); if (phase === 'throw' && p.vt?.ph === 'fly') { launch = p.vt.pos.distanceTo(p.J.haR); rows.push({ label: 'launch', state: p.state, phase: p.vt.ph, handGap: launch, pos: p.vt.pos.toArray() }); } };
try { VeeMove.startThrowC(P); __run(0.2, () => P.vt && P.vt.ph === 'fly'); } finally { VeeMove.stateThrowC = state0; }
frame('launch');
__run(0.2); rows.push({ label: 'out', state: P.state, phase: P.vt.ph, pos: P.vt.pos.toArray() }); frame('in flight');
P.iframes = P.hyperarmor = 0; P.takeHit({ dmg: 5, fx: P.x, fz: P.z - 2, weight: 'heavy' });
const hit = P.state; __run(1.8); Game.draw(0);
const gap = P.fig.weaponParts[0].g.position.distanceTo(P.J.haR);
rows.push({ label: 'recovered', hit, state: P.state, staleThrow: !!P.vt, handGap: gap }); frame('after hit');
await __sheet('vee_throw_interrupt_' + tag, 3);
if (ARGS.verify && (launch > 0.3 || hit !== 'hurt' || P.vt || gap > 0.15)) throw Error('Throw lifecycle failed: ' + JSON.stringify(rows));
return { rows, errs: __errs.slice(0, 3) };
