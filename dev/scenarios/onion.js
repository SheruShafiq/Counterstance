// Before and after as one picture (2026-10-06, CS-208): a hero's silhouette from the front, 3/4, the side, behind at 3/4 and behind,
// saved once as "before"; run again after an edit with --arg cmp=1 and each cell shows what the change did: black where both are body,
// red what was taken away, blue what was added. Deterministic (the harness's fixed clock), so only the edit moves a pixel.
//   node dev/tools/run.mjs dev/scenarios/onion.js --arg hero=clyde --arg part=upper            (saves dev/shots/onion_clyde_upper_before.png)
//   node dev/tools/run.mjs dev/scenarios/onion.js --arg hero=clyde --arg part=upper --arg cmp=1 (dev/shots/onion_clyde_upper.png)
// part: head (the head and neck), upper (to the chest), full (the whole figure), feet (the right foot, standing)
const P = Player, HERO = ARGS.hero || 'clyde', PART = ARGS.part || 'upper', NAME = `onion_${HERO}_${PART}`;
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero(HERO, true); place(-95, 7, 0); __run(1.0);
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 }), sv = {};
const sil = (on) => { if (on) { sv.w = R.world; sv.w.visible = false; R.world = new THREE.Object3D(); sv.bg = R.bg.clone(); R.bg.set('#ffffff'); sv.f = World.fogDensity; World.fogDensity = 0; R.scene.overrideMaterial = BLACK; sv.b = R.bloom; sv.b.enabled = false; R.bloom = { enabled: true }; } else { R.world = sv.w; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.f; R.scene.overrideMaterial = null; R.bloom = sv.b; R.bloom.enabled = true; } };
const H = P.J.head, face = Math.atan2(P.J.faceF.x, P.J.faceF.z), foot = P.J.ftR;
const AIM = { head: [H, H.y - P.y - 0.06, 0.9, 300], upper: [H, H.y - P.y - 0.16, 1.5, 420], full: [P, (H.y - P.y + 0.15) / 2, 3.2, 460], feet: [foot, 0.07, 0.95, 300] }[PART];
const views = [['front', 0], ['3/4', 0.7], ['side', Math.PI / 2], ['back 3/4', Math.PI * 0.8], ['back', Math.PI]];
window.__cells = [];
sil(true);
for (const [nm, a] of views) {
  const o = AIM[0], y = (PART === 'head' || PART === 'upper' ? P.y : PART === 'feet' ? P.y : P.y) + AIM[1], yaw = (PART === 'head' ? face : P.yaw) + a, c = R.camera;
  c.position.set(o.x + Math.sin(yaw) * AIM[2], y + (PART === 'feet' ? 0.08 : 0.03), o.z + Math.cos(yaw) * AIM[2]); c.lookAt(o.x, y, o.z); c.updateMatrixWorld(); Game.draw(0);
  __cell(nm, o.x, y, o.z, AIM[3]);
}
sil(false); Game.draw(0);
const cells = window.__cells; window.__cells = [];
if (!ARGS.cmp) { for (const c of cells) window.__cells.push(c); await __sheet(`${NAME}_before`, 5); return { saved: `dev/shots/${NAME}_before.png` }; }
// the comparison: the before sheet back from disk, cell by cell against this run's
const img = new Image(); img.src = `/dev/shots/${NAME}_before.png?t=${Date.now()}`; await img.decode();
const bc = document.createElement('canvas'); bc.width = img.width; bc.height = img.height; const bg = bc.getContext('2d'); bg.drawImage(img, 0, 0);
let gone = 0, added = 0;
cells.forEach((c, i) => {
  const g = c.getContext('2d'), now = g.getImageData(0, 0, 300, 300), was = bg.getImageData(i * 300, 0, 300, 300), d = now.data, w = was.data;
  for (let k = 0; k < d.length; k += 4) {
    if (k < 300 * 4 * 26) continue; // (the label)
    const a = d[k] < 128, b = w[k] < 128;
    if (a && b) { d[k] = d[k + 1] = d[k + 2] = 0; } else if (b) { d[k] = 230; d[k + 1] = 40; d[k + 2] = 40; gone++; } else if (a) { d[k] = 40; d[k + 1] = 90; d[k + 2] = 240; added++; } else { d[k] = d[k + 1] = d[k + 2] = 235; }
  }
  g.putImageData(now, 0, 0); window.__cells.push(c);
});
await __sheet(NAME, 5);
return { gonePx: gone, addedPx: added, sheet: `dev/shots/${NAME}.png` };
