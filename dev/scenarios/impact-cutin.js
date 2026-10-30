// The Cut-in's sheet (FB-1175, HQ 2026-10-30): the moments it plays on, every frame at 60 fps, the same staging as impact-zzz.js (Vee or
// Clyde at a ronin, the play camera): Vee's heavy parry, Clyde's parry (lights on), a Counter, a kill, the Gigaflare, and a Counter with
// Flashes at 30% (one card, no flips). A row per moment, its first cell the order in frames.
//   node dev/tools/run.mjs dev/scenarios/impact-cutin.js        → dev/shots/impact_cutin.png
const W = 384, H = 216, COLS = 8, rows = [];
const label = (g, t, y = 16, col = '#ff0') => { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, y - 15, W, 21); g.fillStyle = col; g.font = '14px monospace'; g.fillText(t, 6, y); };
const grab = (t) => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, W, H); label(g, t); return c; };
const title = (lines) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff0'; g.font = '15px monospace'; lines.forEach((l, i) => g.fillText(l, 10, 28 + i * 22)); return c; };
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const stage = (hero) => { for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; place(-95, 7, Math.PI); Player.setHero(hero, true); __run(0.3);
  const e = Enemies.spawn('ronin', Player.x, Player.z - 2.2, { spawn: 'none' }); __run(0.8); e.cooldown = 99; return [(Player.x + e.x) / 2, Player.y + 1.2, (Player.z + e.z) / 2]; };
const moments = [
  ['Vee: heavy parry', 'vee', 'parry', tierColor(2), 0.45, 1],
  ['Clyde: parry (lights on)', 'clyde', 'parry', tierColor(2), 0, 1],
  ['a Counter', 'vee', 'counter', COL.gold, 0, 1],
  ['a kill (a wave\'s last)', 'vee', 'kill', '#ffffff', 0.5, 1],
  ['the Gigaflare', 'clyde', 'giga', '#ffe7a8', 0, 1],
  ['a Counter, Flashes 30%', 'vee', 'counter', COL.gold, 0, 0.3],
  ['a 4th parry in a second (the flash budget)', 'vee', 'parry', tierColor(2), 0.45, 1, 3],
  ["the partner's Counter (co-op)", 'vee', 'counter', COL.gold, 0, 1, 0, false],
];
Settings.set('inkStyle', 1); const fl0 = Settings.get('flashes'); const out = [];
for (const [name, hero, cut, color, dark, flashes, spent = 0, mine = true] of moments) {
  const c = stage(hero); FX.impact = null; FX.impactQ = []; FX.paperAt = []; for (let i = 0; i < spent; i++) FX.paperAt.push(Time.real); FX.dark = 0; Settings.set('flashes', flashes); if (dark) FX.blackout(dark);
  FX.impactFrame(c[0], c[1], c[2], { color, cut, mine });
  const cards = [FX.impact, ...FX.impactQ].filter(Boolean), order = cards.map((k) => (k.black ? 'black ' : k.pol ? 'ink- ' : 'ink+ ') + k.n).join(' · '), n = cards.reduce((a, k) => a + k.n, 0);
  const row = [title([name, order, `${n} frames · ${Math.round(n / 0.06)} ms`, '(ink+ light paper, ink- dark)'])];
  for (let f = 0; f < 40 && FX.impact; f++) { __run(1 / 60); const k = FX.impact; row.push(grab(`f${f + 1} ${!k ? 'the world again' : k.black ? 'black' : k.pol ? 'ink-' : 'ink+'}`)); }
  rows.push(row); out.push({ name, order, frames: n });
}
// the cost on desktop: 60 frames each, a cut-in ink card held against the world as it is, timed to the GPU's finish (gl.finish)
const glc = R.renderer.getContext(), time = (n) => { const t0 = performance.now(); for (let i = 0; i < n; i++) { R.render(); glc.finish(); } return (performance.now() - t0) / n; };
{ const c = stage('vee'); FX.impact = null; FX.impactQ = []; time(10); const plain = time(60);
  FX.paperAt = []; FX.impactFrame(c[0], c[1], c[2], { color: COL.gold, cut: 'counter' }); for (const k of [FX.impact, ...FX.impactQ]) { k.black = 0; k.dur = 99; } FX.impact.fresh = false; time(10); const ink = time(60);
  out.push({ costMs: { world: +plain.toFixed(2), cutInInk: +ink.toFixed(2), size: R.renderer.getDrawingBufferSize(new THREE.Vector2()).toArray() } });
}
// three cards whole (HQ: "three close cards"): Vee's parry, a Counter's flip, the Gigaflare's last
for (const [name, hero, cut, color, dark, pick] of [['close_parry', 'vee', 'parry', tierColor(2), 0.45, (k) => !k.black], ['close_counter_flip', 'vee', 'counter', COL.gold, 0, (k) => k.pol], ['close_giga', 'clyde', 'giga', '#ffe7a8', 0, (k, i, a) => i === a.length - 1]]) {
  const c = stage(hero); FX.impact = null; FX.impactQ = []; FX.paperAt = []; FX.dark = 0; if (dark) FX.blackout(dark); FX.impactFrame(c[0], c[1], c[2], { color, cut });
  const all = [FX.impact, ...FX.impactQ], card = all.find(pick); card.dur = 99; card.t = 0; FX.impact = card; FX.impactQ = []; __run(1 / 60);
  const gl = document.getElementById('gl'), z = document.createElement('canvas'); z.width = 1280; z.height = 720; z.getContext('2d').drawImage(gl, 0, 0, 1280, 720);
  await fetch('/shot?name=impact_cutin_' + name + '.png', { method: 'POST', body: z.toDataURL('image/png') }); FX.impact = null; }
Settings.set('flashes', fl0); Settings.set('inkStyle', 0); FX.impact = null; FX.dark = 0;
const lines = rows.flatMap((r) => { const o = []; for (let i = 0; i < r.length; i += COLS) o.push(r.slice(i, i + COLS)); return o; });
const s = document.createElement('canvas'); s.width = COLS * W; s.height = lines.length * H; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height);
lines.forEach((l, j) => l.forEach((c, i) => g.drawImage(c, i * W, j * H)));
await fetch('/shot?name=impact_cutin.png', { method: 'POST', body: s.toDataURL('image/png') });
return out;
