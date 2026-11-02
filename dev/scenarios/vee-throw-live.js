// A normal AI ronin hits from behind while the blade flies ahead; no invulnerability or direct takeHit call.
'use strict';
const P = Player, hits = [], hit0 = P.takeHit;
Game.startPlayground(9); __run(0.4); for (const e of Enemies.list) { e.alive = false; e.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, Math.PI); P.yaw = 0; PG.invulnerable = false; __run(0.3);
const e = Enemies.spawn('ronin', P.x, P.z - 1.7, { spawn: 'none' }); e.cooldown = 0;
P.takeHit = function (s) { const before = this.state, hp = this.hp; hit0.call(this, s); hits.push({ before, after: this.state, damage: hp - this.hp, source: s.src?.type || null }); };
try {
  __run(3, () => e.glintT > 0 && e.atk); if (!(e.glintT > 0 && e.atk)) throw Error('Ronin did not prepare a strike');
  P.target = null;
  VeeMove.startThrowC(P); __run(2.5, () => hits.some((h) => h.before === 'vThrowC' && h.after === 'hurt'));
  if (!hits.some((h) => h.before === 'vThrowC' && h.after === 'hurt')) throw Error('Ronin did not interrupt the throw: ' + JSON.stringify(hits));
  Game.draw(0); __cell('AI hit during throw', P.x, P.y + 1, P.z, 650); __run(0.8); Game.draw(0); __cell('recovery', P.x, P.y + 1, P.z, 650);
  if (P.vt) throw Error('Live hit left the throw active');
  await __sheet('vee_throw_live_hit', 2);
  return { hits, staleThrow: !!P.vt, state: P.state, errs: __errs.slice(0, 3) };
} finally { P.takeHit = hit0; }
