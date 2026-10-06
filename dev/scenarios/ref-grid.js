// A reference picture with a measuring grid over it, to read its landmarks by eye where a trace can't follow the figure (2026-10-06:
// image 20's lower legs are the sky's colour and its outline has gaps). Lines every `step` pixels, labelled in the picture's own
// pixels; the crop is scaled to `width`. dev/shots/grid_<name>.png
//   node dev/tools/run.mjs dev/scenarios/ref-grid.js --arg ref=dev/refs/alienx/20.webp --arg crop=200,60,540,560 --arg step=20 --arg name=vee_top
const img = new Image(); img.src = '/' + ARGS.ref; await img.decode();
const [x0, y0, x1, y1] = String(ARGS.crop || `0,0,${img.naturalWidth},${img.naturalHeight}`).split(',').map(Number), step = +(ARGS.step || 20), W = +(ARGS.width || 900), k = W / (x1 - x0);
const c = document.createElement('canvas'); c.width = W; c.height = Math.round((y1 - y0) * k); const g = c.getContext('2d');
g.imageSmoothingEnabled = false; g.drawImage(img, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
g.font = '11px monospace'; g.lineWidth = 1;
for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const X = (x - x0) * k + 0.5, big = x % (step * 5) === 0; g.strokeStyle = big ? 'rgba(0,255,255,0.75)' : 'rgba(0,255,255,0.3)'; g.beginPath(); g.moveTo(X, 0); g.lineTo(X, c.height); g.stroke(); if (big) { g.fillStyle = '#0ff'; g.fillText(String(x), X + 2, 11); } }
for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { const Y = (y - y0) * k + 0.5, big = y % (step * 5) === 0; g.strokeStyle = big ? 'rgba(255,255,0,0.75)' : 'rgba(255,255,0,0.3)'; g.beginPath(); g.moveTo(0, Y); g.lineTo(c.width, Y); g.stroke(); if (big) { g.fillStyle = '#ff0'; g.fillText(String(y), 2, Y - 2); } }
await fetch(`/shot?name=grid_${ARGS.name || 'ref'}.png`, { method: 'POST', body: c.toDataURL('image/png') });
return { size: [c.width, c.height], scale: +k.toFixed(3) };
