// which object makes the rectangular haze at a parry? Hide each FX/actor group in turn and re-render the held contact frame.
const grab = () => { const gl = document.getElementById('gl'); const c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; c.getContext('2d').drawImage(gl, 0, 0); return c; };
const meanL = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return +(s / (d.length / 4)).toFixed(1); };
// edge strength of a vertical box edge: mean |dL/dx| along columns of a band through the haze
const dfx = Deflect.fx.bind(Deflect); let parried = null; Deflect.fx = function (s, cls) { parried = { cls }; return dfx(s, cls); };
__cam(null); __reseed(5); __stageSingle(); __run(0.05);
for (let i = 0; i < 360 && !parried; i++) __run(1 / 60);
__run(2 / 60);
const res = {}; const cells = [];
const test = (name, hide) => { const prev = hide.map((o) => o.visible); hide.forEach((o) => (o.visible = false)); R.render(); const c = grab(); res[name] = meanL(c); cells.push([name, c]); hide.forEach((o, i) => (o.visible = prev[i])); };
test('all', []);
const fxKids = R.fxGroup.children.map((o, i) => [o, (o.material && (o.material.type + (o.material.blending === THREE.AdditiveBlending ? '+add' : ''))) + '#' + i + ' count' + (o.count ?? (o.geometry && o.geometry.instanceCount))]);
for (const [o, n] of fxKids) test('no ' + n, [o]);
test('no actors', [R.actors]);
test('no world', [R.world]);
// scene children that are not the three groups
const others = R.scene.children.filter((o) => o !== R.world && o !== R.actors && o !== R.fxGroup && !o.isLight);
test('no other scene objects (' + others.length + ')', others);
const s = document.createElement('canvas'); s.width = 1280; s.height = Math.ceil(cells.length / 4) * 180; const g = s.getContext('2d');
cells.forEach(([n, c], i) => { const x = (i % 4) * 320, y = Math.floor(i / 4) * 180; g.drawImage(c, 320, 120, 640, 360, x, y, 320, 180); g.fillStyle = '#0f0'; g.font = '11px monospace'; g.fillText(n.slice(0, 44) + ' L' + res[n], x + 3, y + 12); });
await fetch('/shot?name=fx_box_sheet.png', { method: 'POST', body: s.toDataURL('image/png') });
return { parried, res, others: others.map((o) => o.type + ':' + (o.name || '') + ':' + (o.material && o.material.type)) };
