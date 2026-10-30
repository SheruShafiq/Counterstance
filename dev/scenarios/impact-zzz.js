// Our ink frames beside Zenless Zone Zero's (FB-1169, 2026-10-30: the user's "what good impact frames look like", dev/refs/impact/
// 2026-10-30_x_lyn49556/): every mode FX.impactFrame draws, frozen in a real moment (Vee at a ronin's blade, the play camera), whole
// frames on one sheet in the order a fight fires them, the world before it first.
//   node dev/tools/run.mjs dev/scenarios/impact-zzz.js        → dev/shots/impact_zzz_ours.png
const W = 480, H = 270, cells = [];
const grab = (label) => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.drawImage(gl, 0, 0, W, H); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, W, 22); g.fillStyle = '#ff0'; g.font = '14px monospace'; g.fillText(label, 6, 16); cells.push(c); };
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); Player.setHero('vee', true); __run(0.4);
const e = Enemies.spawn('ronin', Player.x, Player.z - 2.2, { spawn: 'none' }); __run(0.8); e.cooldown = 99;
const c = [(Player.x + e.x) / 2, Player.y + 1.2, (Player.z + e.z) / 2];
grab('the world, before');
// [label, options, phase]: phase is where in its duration the frame is frozen (parry and due turn over at half)
const shots = [
  ['parry · ink on paper (1st half)', { mode: 'parry', color: COL.gold, style: 'burst' }, 0.25],
  ['parry · inverted (2nd half)', { mode: 'parry', color: COL.gold, style: 'burst' }, 0.75],
  ['colour (a deflect, a kill)', { mode: 'color', color: '#ff2440' }, 0.5],
  ['release (a Counter)', { mode: 'release', color: COL.gold }, 0.5],
  ['due (a kill, 2nd card)', { mode: 'due', color: '#ffffff' }, 0.75],
  ['Clyde: cut', { mode: 'parry', color: '#ffe7a8', style: 'cut', ang: 0.5 }, 0.25],
  ['drop', { mode: 'parry', color: COL.gold, style: 'drop' }, 0.25],
  ['ring', { mode: 'parry', color: COL.gold, style: 'ring' }, 0.25],
];
for (const [label, o, ph] of shots) { FX.impact = null; FX.lastColorFrame = -9; FX.impactFrame(c[0], c[1], c[2], { dur: 4, ...o }); FX.impact.t = 4 * ph; __run(1 / 60); FX.impact && (FX.impact.t = 4 * ph); __run(0); grab(label); }
// the black card: only a dark world drops to it (a parry's blackout), the line alone
FX.impact = null; FX.dark = 1; FX.impactFrame(c[0], c[1], c[2], { dur: 4, mode: 'black' }); if (FX.impact) { FX.impact.t = 2; __run(1 / 60); grab('black card (in a blackout)'); } else grab('black card: not drawn');
FX.impact = null; FX.dark = 0; __run(0.1);
const cols = 3, s = document.createElement('canvas'); s.width = cols * W; s.height = Math.ceil(cells.length / cols) * H; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height);
cells.forEach((k, i) => g.drawImage(k, (i % cols) * W, Math.floor(i / cols) * H));
await fetch('/shot?name=impact_zzz_ours.png', { method: 'POST', body: s.toDataURL('image/png') });
return { cells: cells.length };
