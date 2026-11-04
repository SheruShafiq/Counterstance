// Vee's returning blade on the partner's screen (CODEX-2026-11-03-001: the snapshot carried no throw, so the partner drew her blade at her
// hand, 9.665 m from where it flew): her throw stepped frame by frame, Net.tick's real snapshot handed to Partner.onState each frame (no
// network), both blades drawn and measured through the flight; the worst gap and the partner blade's gap to her hand at mid-flight
//   node dev/tools/run.mjs dev/scenarios/vee-throw-partner.js
'use strict';
const P = Player, saved = { net: Partner.net, visible: Partner.visible, hero: Partner.hero };
Game.startPlayground(9); __run(0.4); for (const e of Enemies.list) { e.alive = false; e.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, Math.PI); __run(0.3); VeeMove.startThrowC(P);
let packet, result; const net = { connected: true, sendT: 0, seqS: 0, reviveT: 0, downT: 0, host_: false, guest_: false, local: false,
  canCover: () => false, send: (_, m) => { if (m.t === 's') packet = m; }, coopDeath() {}, flushFX() {} };
try {
  Partner.hero = 'vee'; Partner.ensure(); Partner.useFig('vee'); Partner.show(true);
  let worst = 0, mid = null, frames = 0, sent = 0;
  for (let i = 0; i < 60 && (P.vt || i < 2); i++) {
    __run(1 / 60); packet = null; net.sendT = 0; Net.tick.call(net, 0); if (!packet) continue; if (packet.vt) sent++;
    Partner.onState(packet); Partner.update(1 / 60); P.render(); Partner.render();
    if (!P.vt || P.vt.ph === 'throw') continue; frames++;
    const d = P.fig.weaponParts[0].g.position.distanceTo(Partner.fig.weaponParts[0].g.position); worst = Math.max(worst, d);
    if (!mid && P.vt.t > 0.4) mid = { local: P.vt.pos.toArray().map((v) => +v.toFixed(2)), gap: +d.toFixed(3), remoteHandGap: +Partner.fig.weaponParts[0].g.position.distanceTo(Partner.J.haR).toFixed(2) };
  }
  result = { framesInFlight: frames, packetsWithThrow: sent, worstMismatch: +worst.toFixed(3), mid, caught: !P.vt, partnerCleared: !Partner.vt, errs: __errs.slice(0, 3) };
} finally { Partner.show(saved.visible); Partner.net = saved.net; Partner.hero = saved.hero; if (saved.hero) Partner.useFig(saved.hero); }
return result;
