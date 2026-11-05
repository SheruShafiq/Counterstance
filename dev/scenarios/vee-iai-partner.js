// Vee from the scabbard on the partner's screen (FB-1222, HQ's gate): her real snapshot (Net.tick) handed to Partner.onState each frame, the
// partner's copy drawn 1.5 m to her side; a frame sheathed and one mid-draw, and the hand's gap between her body and the copy's
//   node dev/tools/run.mjs dev/scenarios/vee-iai-partner.js        → dev/shots/vee_iai_partner.png
'use strict';
const P = Player, saved = { net: Partner.net, visible: Partner.visible, hero: Partner.hero };
Game.startPlayground(9); __run(0.4); for (const e of Enemies.list) { e.alive = false; e.dispose(); } Enemies.list.length = 0; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
P.setHero('vee', true); place(-95, 7, 0); __run(0.5); P.vGrip = VG.SHEATH; P.vm.tr = null; P.vm.lastCut = P.time; __run(0.1);
let packet, result = {}; const net = { connected: true, sendT: 0, seqS: 0, reviveT: 0, downT: 0, host_: false, guest_: false, local: false, canCover: () => false, send: (_, m) => { if (m.t === 's') packet = m; }, coopDeath() {}, flushFX() {} };
const rt = new V3(-Math.cos(P.yaw), 0, Math.sin(P.yaw));
const step = () => { __run(1 / 60); packet = null; net.sendT = 0; Net.tick.call(net, 0); if (packet) { packet.x += rt.x * 1.5; packet.z += rt.z * 1.5; Partner.onState(packet); } Partner.update(1 / 60); P.render(); Partner.render(); };
const shot = (lab) => { const T = new V3(P.x + rt.x * 0.75, P.y + 1, P.z + rt.z * 0.75), F = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); __cam([T.x + F.x * 4.2, T.y + 0.2, T.z + F.z * 4.2], [T.x, T.y, T.z]); __run(0.001); P.render(); Partner.render(); Game.draw(0); __cell(lab, T.x, T.y, T.z, 520);
  const a = P.J.haR, b = Partner.J.haR; return +Math.abs(a.distanceTo(new V3(b.x - rt.x * 1.5, b.y, b.z - rt.z * 1.5))).toFixed(3); };
try {
  Partner.hero = 'vee'; Partner.ensure(); Partner.useFig('vee'); Partner.show(true);
  for (let i = 0; i < 20; i++) step(); result.sheathed = { gap: shot('sheathed · her (left), the partner\'s copy'), partnerGrip: Partner.vGrip };
  tap('Mouse0'); for (let i = 0; i < 60 && !(P.attack && P.attack.t >= 0.05); i++) step(); for (let i = 0; i < 3; i++) step();
  result.midDraw = { gap: shot('mid-draw · her (left), the partner\'s copy'), t: P.attack && +P.attack.t.toFixed(3), partnerGrip: Partner.vGrip };
  __cam(null); await __sheet('vee_iai_partner', 2);
} finally { Partner.show(saved.visible); Partner.net = saved.net; Partner.hero = saved.hero; if (saved.hero) Partner.useFig(saved.hero); }
return { ...result, errs: __errs.slice(0, 3) };
