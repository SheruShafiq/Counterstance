// Approved, locked (CS-232; AGENTS rule 12, "never remove or dull something the user approved"; the user, 2026-10-12: "All of these
// sound great go for it!"): every look the user approved, drawn the same way every time, compared with the frame kept when they approved
// it (dev/approved/<name>.png). A shot that moved is a question for the user, never a silent re-approval: dev/tools/approved.mjs shows
// the two side by side, and only their yes keeps the new one (`node dev/tools/approved.mjs approve <name>`).
// Run through dev/tools/approved.mjs (SwiftShader, seed 1: the same pixels on any machine that runs it twice).
//   ARGS.only=vee-sheet,clyde-sheet   just those
const M = await (await fetch('/dev/approved/manifest.json?' + Date.now())).json();
const ONLY = ARGS.only ? String(ARGS.only).split(',') : null;
// a scenario run from here: its own file, its own ARGS, the same page
const run = async (file, args) => { const src = await (await fetch('/dev/scenarios/' + file + '?' + Date.now())).text(); return (new Function('ARGS', `return (async () => {\n${src}\n})()`))(args); };
const img = (url) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url + '?' + Date.now(); });
const pixels = (im, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); return g.getImageData(0, 0, w, h); };
// the parry's teach off (parryteach.js, FB-1223): a first-time lesson stops the world before the press, and these shots are of the parry
// itself (the clyde-parry shot froze on the ronin's glint with no parry, found 2026-11-05)
if (typeof ParryTeach !== 'undefined') ParryTeach.off = true;
const out = {}, ran = new Set();
for (const s of M.shots) {
  if (ONLY && !ONLY.includes(s.name)) continue;
  const key = s.scenario + JSON.stringify(s.args || {});
  if (!ran.has(key)) { ran.add(key); window.__shots = []; if (window.__reseed) __reseed(1); await run(s.scenario, s.args || {}); await Promise.all(window.__shots || []); }
  const now = await img('/dev/shots/' + s.file), was = await img('/dev/approved/' + s.name + '.png');
  if (!now) { out[s.name] = { status: 'no shot', file: s.file }; continue; }
  if (!was) { out[s.name] = { status: 'not locked yet', size: [now.width, now.height] }; continue; }
  if (now.width !== was.width || now.height !== was.height) { out[s.name] = { status: 'moved', why: `size ${was.width}×${was.height} → ${now.width}×${now.height}` }; continue; }
  const W = now.width, H = now.height, A = pixels(was, W, H).data, B = pixels(now, W, H).data;
  // a heat map: where it moved, bright; the approved frame dimmed under it
  const c = document.createElement('canvas'); c.width = W * 3; c.height = H; const g = c.getContext('2d'); g.drawImage(was, 0, 0); g.drawImage(now, W, 0);
  const heat = g.createImageData(W, H); let sum = 0, moved = 0;
  for (let i = 0; i < A.length; i += 4) {
    const d = (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2])) / 3; sum += d; if (d > 12) moved++;
    const v = Math.min(255, d * 6); heat.data[i] = Math.max(v, A[i] * 0.25); heat.data[i + 1] = A[i + 1] * 0.25; heat.data[i + 2] = A[i + 2] * 0.25; heat.data[i + 3] = 255;
  }
  const n = A.length / 4, pct = 100 * moved / n, mean = sum / n;
  const same = pct <= (s.tolerance ?? 0.3) && mean <= 1.5;
  if (!same) { g.putImageData(heat, W * 2, 0); g.fillStyle = '#fff'; g.font = '16px monospace'; g.fillText('approved', 8, 20); g.fillText('now', W + 8, 20); g.fillText(`moved ${pct.toFixed(2)}%`, W * 2 + 8, 20); window.__shots.push(fetch('/shot?name=approved-diff-' + s.name, { method: 'POST', body: c.toDataURL('image/png') })); }
  out[s.name] = { status: same ? 'same' : 'moved', pct: +pct.toFixed(3), mean: +mean.toFixed(2) };
}
await Promise.all(window.__shots || []);
return out;
