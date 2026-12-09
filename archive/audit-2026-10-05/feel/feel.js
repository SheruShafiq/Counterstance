// Measures input-to-response, hit timing, hit-stop, blade screen speed, trauma decay for Vee's s1..s3 string.
Game.startPlayground(9); __run(0.8);
for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); const e = Enemies.spawn('ronin', -95, 5.2, {}); e.cooldown = 99; e.hp = e.maxHp = 5000; e.guards = () => false; __run(1.0);
Player.yaw = Math.atan2(e.x - Player.x, e.z - Player.z); __run(0.3);
const out = [];
for (let k = 0; k < 3; k++) {
  const rec = []; let hp = e.hp; const tip0 = [Player.J.tip.x, Player.J.tip.y, Player.J.tip.z];
  tap('Mouse0');
  let prevS = null, prevTip = tip0;
  __run(0.7, (i) => {
    const t = Player.J.tip; const s = R.toScreen(t.x, t.y, t.z);
    const dw = Math.hypot(t.x - prevTip[0], t.y - prevTip[1], t.z - prevTip[2]);
    rec.push({ f: i + 1, st: Player.state, hs: +(Time.hitstop * 1000).toFixed(0), dHp: hp - e.hp, tr: +Cam.trauma.toFixed(3), tipW: +dw.toFixed(3), tipPx: prevS ? +Math.hypot(s[0] - prevS[0], s[1] - prevS[1]).toFixed(1) : 0 });
    hp = e.hp; prevS = s; prevTip = [t.x, t.y, t.z];
  });
  const firstMove = rec.find((r) => r.tipW > 0.01), hit = rec.find((r) => r.dHp > 0), hsF = rec.filter((r) => r.hs > 0).length;
  out.push({ k, firstMoveFrame: firstMove && firstMove.f, hitFrame: hit && hit.f, hitstopFrames: hsF, maxTipPxPerFrame: Math.max(...rec.map((r) => r.tipPx)), maxTipMPerFrame: Math.max(...rec.map((r) => r.tipW)), traumaPeak: Math.max(...rec.map((r) => r.tr)), trace: rec.slice(0, 24).map((r) => `${r.f}:${r.st[0]}${r.hs ? 'H' + r.hs : ''}${r.dHp ? 'D' : ''}|${r.tipPx}`).join(' ') });
  __run(0.05);
}
const size = [document.getElementById('gl').width, document.getElementById('gl').height];
return { size, out, errs: __errs.slice(0, 3) };
