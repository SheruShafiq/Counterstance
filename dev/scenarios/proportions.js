// A hero's landmarks in heads, from the front, as a design sheet measures them (2026-10-06, night; the user: "her neck still feels too
// tall, the distance between her head and torso vs the provided design sheet, doesn't match"): the silhouette in the model viewer's
// turnaround pose through a long lens (near orthographic), flat black on white, scanned row by row. Out: the head (crown to chin), and
// below the chin, in heads: where the neck is narrowest, where it widens into the shoulders (1.3 times its narrowest), the shoulder line
// (the silhouette 90% of its widest above the armpits), the bust's apex (the side view's frontmost point), the waist, the crotch.
//   node dev/tools/run.mjs dev/scenarios/proportions.js --arg hero=vee [--arg v=veeSword:voidEdge]
const P = Player, HERO = ARGS.hero || 'vee';
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
if (ARGS.vseat !== undefined) { VEE_HEAD.seat = +ARGS.vseat; SKIN_CACHE.clear(); Variant.rebuild('vee'); } // (her head's seat, to try)
Game.state !== 'title' && Game.toTitle && Game.toTitle(); __run(0.2);
Viewer.open('title'); Viewer.hero(HERO); Viewer.setMotion('turn'); __run(0.6);
const f = P.fig, y0 = Viewer.y0, c = R.camera, BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 });
// the hair hidden (a sheet measures the skull, not the hair)
const hidden = []; for (const m of [f.hairM, f.clumpM, f.tieM]) if (m && m.visible) { m.visible = false; hidden.push(m); } for (const r of f.ropes || []) if (r.hair && r.ra.mesh.visible) { r.ra.mesh.visible = false; hidden.push(r.ra.mesh); }
const sv = { w: R.world, bg: R.bg.clone(), f: World.fogDensity, b: R.bloom }; R.world.visible = false; R.world = new THREE.Object3D(); R.bg.set('#ffffff'); World.fogDensity = 0; sv.b.enabled = false; R.bloom = { enabled: true };
const FOV = 8, DIST = 16, mid = y0 + 0.92, gl = document.getElementById('gl');
const scan = (yaw) => {
  c.fov = FOV; c.updateProjectionMatrix(); c.position.set(P.x + Math.sin(yaw) * DIST, mid, P.z + Math.cos(yaw) * DIST); c.lookAt(P.x, mid, P.z); c.updateMatrixWorld();
  R.scene.overrideMaterial = BLACK; Game.draw(0); for (const m of hidden) m.visible = false; R.scene.overrideMaterial = BLACK; Game.draw(0);
  const cv = document.createElement('canvas'); cv.width = gl.width; cv.height = gl.height; const g = cv.getContext('2d'); g.drawImage(gl, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height).data;
  if (ARGS.debug) fetch(`/shot?name=prop_${Math.round(yaw * 100)}.png`, { method: 'POST', body: cv.toDataURL('image/png') });
  const rows = []; for (let y = 0; y < cv.height; y++) { let a = -1, b = -1; for (let x = 0; x < cv.width; x++) { const i = (y * cv.width + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 150) { if (a < 0) a = x; b = x; } } rows.push([a, b]); }
  // pixels to metres: the lens at DIST, FOV over the canvas's height
  const mpp = 2 * DIST * Math.tan(FOV * Math.PI / 360) / cv.height, yAt = (py) => mid + (cv.height / 2 - py) * mpp;
  return { rows, mpp, yAt, H: cv.height };
};
const front = scan(P.yaw);
// (the side scan with the arms raised overhead, so a hanging arm doesn't stand in for the back's line)
const keepPose = copyPose(VIEW_POSE); Object.assign(VIEW_POSE, { rR: 0.1, aR: d2r(80), yR: 0.62, rL: 0.1, aL: d2r(-80), yL: 0.62 }); __run(0.3);
const side = scan(P.yaw + Math.PI / 2), frontUp = scan(P.yaw); copyPose(keepPose, VIEW_POSE); __run(0.2); // (frontUp: the hips and waist from the front with the arms out of the way)
const bb = new THREE.Box3(); f.headM.updateMatrixWorld(true); bb.setFromObject(f.headM); const crown = bb.max.y, chin = bb.min.y, head = crown - chin;
const inHeads = (y) => +((chin - y) / head).toFixed(2), rowOf = (S, y) => Math.round(S.H / 2 - (y - mid) / S.mpp), width = (S, y) => { const r = S.rows[rowOf(S, y)]; return r && r[0] >= 0 ? (r[1] - r[0]) * S.mpp : 0; };
// below the chin: the neck's narrowest, then where it's 1.3 times that, then the shoulder line
let nY = chin, nW = 1e9; for (let y = chin - head * 0.08; y > chin - head * 0.8; y -= 0.002) { const w = width(front, y); if (w > 0 && w < nW) { nW = w; nY = y; } }
let baseY = nY; for (let y = nY; y > nY - head; y -= 0.002) if (width(front, y) > nW * 1.3) { baseY = y; break; }
let shW = 0; for (let y = baseY; y > baseY - head * 1.2; y -= 0.002) shW = Math.max(shW, width(front, y)); let shY = baseY; for (let y = baseY; y > baseY - head * 1.2; y -= 0.002) if (width(front, y) > shW * 0.9) { shY = y; break; }
// the bust's apex from the side: the frontmost point between the shoulder line and the waist (the hero faces the side scan's left or right: take the larger excursion from the body's axis)
// (which way she faces in the side scan: her face's forward against the camera's right, which that scan's x grows along)
c.position.set(P.x + Math.sin(P.yaw + Math.PI / 2) * DIST, mid, P.z + Math.cos(P.yaw + Math.PI / 2) * DIST); c.lookAt(P.x, mid, P.z); c.updateMatrixWorld();
const camR = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0), fwdRight = P.J.faceF.dot(camR) > 0;
const axis = (() => { const r = side.rows[rowOf(side, y0 + 0.95)]; return (r[0] + r[1]) / 2; })(); let apY = shY, apD = 0;
for (let y = shY; y > shY - head * 2; y -= 0.002) { const r = side.rows[rowOf(side, y)]; if (r[0] < 0) continue; const dd = (fwdRight ? r[1] - axis : axis - r[0]) * side.mpp; if (dd > apD) { apD = dd; apY = y; } }
// the glutes' apex from the side: the rearmost point below the bust; the waist: the front view's narrowest between the bust and it; the
// crotch: where the front view first parts into two legs
let glY = apY, glD = 0; for (let y = apY - head * 0.4; y > apY - head * 2.2; y -= 0.002) { const r = side.rows[rowOf(side, y)]; if (r[0] < 0) continue; const dd = (fwdRight ? axis - r[0] : r[1] - axis) * side.mpp; if (dd > glD) { glD = dd; glY = y; } }
let wY = apY, wW = 1e9; for (let y = apY - head * 0.3; y > glY; y -= 0.002) { const w = width(front, y); if (w > 0 && w < wW) { wW = w; wY = y; } }
const parted = (y) => { const rr = front.rows[rowOf(front, y)]; if (!rr || rr[0] < 0) return false; const py = rowOf(front, y), cx = Math.round((rr[0] + rr[1]) / 2); const ctx = null; return false; };
// the crotch: where the front view's middle first parts (the row through the body's middle no longer dark there)
const cxF = (() => { const r = front.rows[rowOf(front, y0 + 0.95)]; return Math.round((r[0] + r[1]) / 2); })(); let crY = y0;
{ const cv = document.createElement('canvas'); cv.width = gl.width; cv.height = gl.height; } // (front.rows holds the outline only: rescan the middle column)
const fullH = crown - y0, pct = (y) => +(100 * (y - y0) / fullH).toFixed(1);
// depth from the side (arms up), as a share of the height: at the bust's apex, the waist (the shallowest between), the glutes' apex
const depth = (y) => { const r = side.rows[rowOf(side, y)]; return r && r[0] >= 0 ? (r[1] - r[0]) * side.mpp : 0; };
let wdY = apY, wd = 1e9; for (let y = apY - 0.03; y > glY + 0.03; y -= 0.002) { const d = depth(y); if (d > 0 && d < wd) { wd = d; wdY = y; } }
const dp = (d) => +(100 * d / fullH).toFixed(1);
// the hips from the front: the widest between the waist and a little below the glutes' apex (2026-10-06, night: "tone her hip down")
let hpW = 0, hpY = wY; for (let y = wY; y > glY - head * 0.35; y -= 0.002) { const w = width(frontUp, y); if (w > hpW) { hpW = w; hpY = y; } }
let wW2 = 1e9; for (let y = apY - head * 0.3; y > glY; y -= 0.002) { const w = width(frontUp, y); if (w > 0 && w < wW2) wW2 = w; }
for (const m of hidden) m.visible = true; R.world = sv.w; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.f; R.bloom = sv.b; R.bloom.enabled = true; R.scene.overrideMaterial = null; Viewer.close();
return { hero: HERO, sideDepthPctOfHeight: { bust: dp(depth(apY)), waist: dp(wd), glutes: dp(depth(glY)), waistAtPct: pct(wdY) }, pctOfHeightFromFloor: { chin: pct(chin), shoulderLine: pct(shY), bustApex: pct(apY), waist: pct(wY), glutesApex: pct(glY) }, headCm: +(head * 100).toFixed(1), heightHeads: +((crown - y0) / head).toFixed(2), belowChinInHeads: { neckNarrowest: inHeads(nY), neckBase: inHeads(baseY), shoulderLine: inHeads(shY), bustApex: inHeads(apY), waist: inHeads(wY), glutesApex: inHeads(glY) }, bustOutHeads: +(apD / head).toFixed(2), glutesOutHeads: +(glD / head).toFixed(2), hipsHeads: +(hpW / head).toFixed(2), hipsCm: +(hpW * 100).toFixed(1), waistCm: +(wW2 * 100).toFixed(1), hipToWaist: +(hpW / wW2).toFixed(2), glutesDepthCm: +(depth(glY) * 100).toFixed(1), waistDepthCm: +(wd * 100).toFixed(1), waistHeads: +(wW / head).toFixed(2), neckWidthHeads: +(nW / head).toFixed(2), shouldersHeads: +(shW / head).toFixed(2) };
