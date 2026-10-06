// Rows of cells cut from sheets already rendered (dev/shots), side by side with labels: a before/after from runs that can't share a page
// (2026-10-06: Vee before the pass, reshaped, and on heels with longer legs). --arg rows=label:file,... --arg cells=col:row,...
// --arg cell=300 (the sheets' cell size) --arg name=cmp
//   node dev/tools/run.mjs dev/scenarios/compose.js --arg rows="before:cmp_before.png,after:cmp_full.png" --arg cells=0:0,1:0,2:0,4:0
const rows = String(ARGS.rows).split(',').map((r) => r.split(':')), cells = String(ARGS.cells).split(',').map((c) => c.split(':').map(Number)), C = +(ARGS.cell || 300), L = 22;
const c = document.createElement('canvas'); c.width = cells.length * C; c.height = rows.length * (C + L); const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height);
for (let i = 0; i < rows.length; i++) {
  const img = new Image(); img.src = '/dev/shots/' + rows[i][1] + '?' + i; await img.decode();
  g.fillStyle = '#fff'; g.font = '15px monospace'; g.fillText(rows[i][0], 6, i * (C + L) + 16);
  cells.forEach(([cx, cy], j) => g.drawImage(img, cx * C, cy * C, C, C, j * C, i * (C + L) + L, C, C));
}
await fetch(`/shot?name=${ARGS.name || 'cmp'}.png`, { method: 'POST', body: c.toDataURL('image/png') });
return { size: [c.width, c.height] };
