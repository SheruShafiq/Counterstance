// Combat Gods presentation from the play camera (2026-10-17; HQ for the user, who turned it on and said "I kinda don't notice a thing...?"):
// the first second and a half of a fight as a player sees it, A and B: Vee cuts a ronin four times (it dies on the last), a parry lands
// mid-string, a picture every film frame (1/24 s). Per frame: the frame's mean brightness (0-255) and the share of the screen near white
// (luminance over 200), so "can you tell them apart" is a number as well as a picture.
//   node dev/tools/run.mjs dev/scenarios/combat-gods-play.js     → dev/shots/combat_gods_play_A.png, _B.png + numbers
const P = Player, F = 36, out = {};
const meas = () => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 320, 180); const d = g.getImageData(0, 0, 320, 180).data; let s = 0, w = 0; for (let i = 0; i < d.length; i += 4) { const L = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += L; if (L > 200) w++; } return [Math.round(s / (d.length / 4)), +(100 * w / (d.length / 4)).toFixed(1)]; };
for (const key of ['A', 'B']) {
  Variant.set('combatGods', key); __reseed(7);
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
  P.setHero('vee', true); place(-95, 7, 0); __run(0.6); Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.18; __run(0.4);
  const e = Enemies.spawn('ronin', P.x + Math.sin(P.yaw) * 2.1, P.z + Math.cos(P.yaw) * 2.1, { spawn: 'none' }); e.cooldown = 99; e.guards = () => false; e.hp = e.maxHp = 46; __run(0.3);
  FX.reset(); const row = [], gl = document.getElementById('gl');
  for (let i = 0; i < F; i++) {
    if (i % 6 === 0 && i < 24) tap('Mouse0');
    if (i === 9) { const c = e.center; Deflect.fx({ kind: 'melee', weight: 'light', x: (P.x + c[0]) / 2, y: P.y + 1.3, z: (P.z + c[2]) / 2, fx: c[0], fy: c[1] + 0.2, fz: c[2] }, 'light'); }
    let dk = 0; __run(1 / 24, () => { if (FX.blink > 0) { dk++; if (!out['dark' + key]) { Game.draw(0); out['dark' + key] = `the kill's dark: ${meas()[0]} against ${row.length ? row[row.length - 1] : '?'} the frame before`; } } }); // (the harness steps at 60 Hz: how many of its frames the kill's dark covers)
    if (dk) out['darkFrames60' + key] = (out['darkFrames60' + key] || 0) + dk;
    Game.draw(0); const m = meas(); row.push(`${m[0]}/${m[1]}${e.alive ? '' : 'k'}`);
    __cell(`${key} f${i} · ${m[0]} · ${m[1]}%`, P.x, P.y + 1.0, P.z, gl.height * 0.9);
  }
  await __sheet(`combat_gods_play_${key}`, 10); out[key] = row.join(' ');
}
Variant.set('combatGods', 'A');
return { frames: 'per film frame: mean luminance / % near white (k: the ronin dead)', ...out, errs: __errs.slice(0, 3) };
