// The talk test (CS-190, 2026-10-18): plays CS_TALK (cutscene.js) and keeps a frame from late in each beat, the line typed under it, so
// the eyes and the body can be judged beat by beat without the browser.
//   node dev/tools/run.mjs dev/scenarios/talk.js        → dev/shots/talk.png (and --arg mid=1: frames from the middle of each beat)
const P = Player; Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, 0); __run(0.6);
Cutscene.play(CS_TALK); const B = CS_TALK.beats, gl = document.getElementById('gl'), W = 480, H = 270, cells = [], out = { beats: [] };
let t = 0;
for (const b of B) { // (the glint lasts a third of a second: caught early)
  const at = b.at + (b.glint ? 0.08 : b.len * (ARGS.mid ? 0.5 : 0.85)); __run(at - t); t = at; Game.draw(0);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, H - 34, W, 34); g.fillStyle = '#fff'; g.font = '13px monospace';
  g.fillText(`${(b.who || '·').toUpperCase()}: ${b.text || '(no line)'}`, 8, H - 20); g.fillText(`V ${Cutscene.cur.v.fig.eyes?.expr} · C ${Cutscene.cur.c.fig.eyes?.expr} · ${b.shot}`, 8, H - 6);
  cells.push(c); out.beats.push([b.who, Cutscene.cur.v.fig.eyes?.expr, Cutscene.cur.c.fig.eyes?.expr]);
}
const cols = 3, rows = Math.ceil(cells.length / cols), s = document.createElement('canvas'); s.width = cols * W; s.height = rows * H; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height);
cells.forEach((c, i) => g.drawImage(c, (i % cols) * W, Math.floor(i / cols) * H));
await fetch('/shot?name=' + (ARGS.mid ? 'talk_mid' : 'talk'), { method: 'POST', body: s.toDataURL('image/png') });
__run(CS_TALK.length - t + 0.5); out.endedTo = Game.state; out.actorsLeft = R.actors.children.filter((o) => o.visible).length;
return { ...out, errs: __errs.slice(0, 3) };
