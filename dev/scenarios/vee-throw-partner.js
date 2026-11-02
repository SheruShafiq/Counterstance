// Local snapshot/partner-render reproduction, without opening a network connection or changing the net lane's files.
'use strict';
const P = Player, saved = { net: Partner.net, visible: Partner.visible, hero: Partner.hero };
Game.startPlayground(9); __run(0.4); for (const e of Enemies.list) { e.alive = false; e.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, Math.PI); __run(0.3); VeeMove.startThrowC(P); __run(0.3); P.render();
let packet, result;
try {
  Net.tick.call({ connected: true, sendT: 0, seqS: 0, reviveT: 0, downT: 0, host_: false, guest_: false, local: false,
    canCover: () => false, send: (_, m) => { if (m.t === 's') packet = m; }, coopDeath() {}, flushFX() {} }, 0);
  if (!packet || packet.st !== 'vThrowC') throw Error('No real throw snapshot');
  Partner.hero = 'vee'; Partner.ensure(); Partner.useFig('vee'); Partner.show(true); Partner.onState(packet);
  for (let i = 0; i < 30; i++) Partner.update(1 / 60);
  Partner.render();
  result = { state: packet.st, snapshotKeys: Object.keys(packet), localFlight: P.vt.pos.toArray(), remoteThrow: !!Partner.vt,
    localBlade: P.fig.weaponParts[0].g.position.toArray(), remoteBlade: Partner.fig.weaponParts[0].g.position.toArray(),
    bladeMismatch: P.fig.weaponParts[0].g.position.distanceTo(Partner.fig.weaponParts[0].g.position),
    remoteHandGap: Partner.fig.weaponParts[0].g.position.distanceTo(Partner.J.haR), errs: __errs.slice(0, 3) };
} finally { Partner.show(saved.visible); Partner.net = saved.net; Partner.hero = saved.hero; if (saved.hero) Partner.useFig(saved.hero); }
return result;
