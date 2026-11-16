// Vee out of the old build as one rigged glTF (proof A1, task 2). Runs inside the old build's own page (served read only by
// tools/serve.py at /__vee/boot.html), after its boot. The pose and the steps before it are the approved clay sheet's own
// (Counterstance/dev/scenarios/body-clay.js, which made dev/refs/bodies/2026-10-30-polish/clay_vee.png): the playground, Vee, the
// same A-pose, the same settling time. Nothing in the old build is changed; its files are only read.
// The meshes are the game's own surfaces at that pose, vertex for vertex. The skeleton: 15 bones at the rig's solved joints.
// The weights: the suit body's own ring weights mapped to bones as cast.js castTemplate maps them (the townsfolk's skinning); the
// head and hair rigid on the head; hands and feet rigid on their bones; every other garment takes the weights of the nearest body
// vertices (an approximation: in the game the clothes are lofted and sprung each frame, not skinned).
import { GLTFExporter } from '/node_modules/three/examples/jsm/exporters/GLTFExporter.js';

const log = [];
const save = (name, body) => fetch('/__vee/save?name=' + name, { method: 'POST', body });
const finish = (o) => save('done', JSON.stringify(o));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitBoot() {
  for (let i = 0; i < 600; i++) { // up to 120 s
    if (typeof Game !== 'undefined' && typeof Player !== 'undefined' && typeof R !== 'undefined' && R.renderer && typeof Menu !== 'undefined' && !document.body.classList.contains('loading')) return true;
    await sleep(200);
  }
  return false;
}

function harness() {
  // the old harness's fake clock, written here so none of the old build's dev tools run: the game's own loop stopped, frames stepped by hand
  window.requestAnimationFrame = () => 0;
  window.__errs = [];
  window.addEventListener('error', (e) => window.__errs.push(e.message + ' @' + e.filename + ':' + e.lineno));
  const ce = console.error.bind(console); console.error = (...a) => { window.__errs.push(a.map((x) => (x && x.stack) || String(x)).join(' ')); ce(...a); };
  if (typeof ParryTeach !== 'undefined') ParryTeach.off = true;
  window.__t = 1e5; Game.lastT = window.__t;
  window.__run = (sec) => { const n = Math.max(1, Math.round(sec * 60)); Game.lastT = window.__t; for (let i = 0; i < n; i++) { window.__t += 1000 / 60; try { Game.frame(window.__t); } catch (e) { window.__errs.push(e.stack); return; } } };
  window.place = (x, z, yaw = 0) => { Player.x = x; Player.z = z; Player.y = World.groundAt(x, z); Player.vx = Player.vy = Player.vz = 0; Player.state = 'free'; Player.onGround = true; Cam.yaw = yaw; Player.hp = Player.maxHp; };
}

const BONES = [ // name, joint, parent
  ['torso', 'hip', null], ['head', 'neck', 'torso'],
  ['upper_arm.R', 'shR', 'torso'], ['forearm.R', 'elR', 'upper_arm.R'], ['hand.R', 'haR', 'forearm.R'],
  ['upper_arm.L', 'shL', 'torso'], ['forearm.L', 'elL', 'upper_arm.L'], ['hand.L', 'haL', 'forearm.L'],
  ['thigh.R', 'hpR', 'torso'], ['shin.R', 'knR', 'thigh.R'], ['foot.R', 'ftR', 'shin.R'],
  ['thigh.L', 'hpL', 'torso'], ['shin.L', 'knL', 'thigh.L'], ['foot.L', 'ftL', 'shin.L'],
  ['head_end', 'head', 'head'],
];
const CAST2BONE = { torso: 'torso', head: 'head', uaR: 'upper_arm.R', faR: 'forearm.R', uaL: 'upper_arm.L', faL: 'forearm.L', thR: 'thigh.R', shR: 'shin.R', thL: 'thigh.L', shL: 'shin.L' };
const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

function visibleChain(o) { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }

// the posed surface of a mesh, in the export's space (feet's ground at 0, facing +Z), its draw range respected
function worldGeo(m, toExport) {
  const g = m.geometry, pos = g.attributes.position, M = new THREE.Matrix4().multiplyMatrices(toExport, m.matrixWorld);
  let idx = g.index ? Array.from(g.index.array) : null;
  const dr = g.drawRange, cnt = idx ? idx.length : pos.count, start = dr.start || 0, end = Math.min(cnt, dr.count === Infinity ? cnt : start + dr.count);
  if (idx) idx = idx.slice(start, end);
  const used = idx ? [...new Set(idx)].sort((a, b) => a - b) : Array.from({ length: end - start }, (_, i) => start + i);
  const remap = new Map(used.map((v, i) => [v, i])), P = new Float32Array(used.length * 3), v = new THREE.Vector3();
  used.forEach((k, i) => { v.fromBufferAttribute(pos, k).applyMatrix4(M); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  if (idx) out.setIndex(idx.map((k) => remap.get(k)));
  if (m.material && m.material.side === THREE.BackSide && idx) { const I = out.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
  if (M.determinant() < 0 && idx) { const I = out.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
  out.computeVertexNormals();
  return { geo: out, src: used };
}

function setWeights(geo, perVertex) { // perVertex: [[boneIndex, w], ...] per vertex
  const n = geo.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const L = perVertex(i).filter((q) => q[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((a, q) => a + q[1], 0) || 1;
    L.forEach((q, k) => { si[i * 4 + k] = q[0]; sw[i * 4 + k] = q[1] / s; });
    if (!L.length) { si[i * 4] = 0; sw[i * 4] = 1; }
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
}

async function main() {
  if (!(await waitBoot())) return finish({ ok: false, why: 'the game did not boot in 120 s', errs: window.__errs });
  await sleep(1500);
  harness();
  const variant = Variant.get('sheetBody'); log.push('sheetBody variant: ' + variant);
  // the approved clay sheet's steps (body-clay.js), unchanged in what they do to Vee
  Game.startPlayground(9); __run(0.4); Enemies.list.forEach((e) => (e.alive = false)); Enemies.list.length = 0;
  const P = Player; P.setHero('vee', true); place(-95, 7, 0); __run(0.6);
  const b = P.build, arm = b.ua + b.fa;
  const pose = PD({ hy: 0, lean: 0, yaw: 0, cYaw: 0, hdP: 0, hdY: 0, rR: b.sw + 0.1, aR: 90, yR: -arm * 0.98, rL: b.sw + 0.1, aL: -90, yL: -arm * 0.98, grip: 0, fRx: 0.09, fLx: -0.09, fRz: 0, fLz: 0, sq: 1 });
  let JP = null; const solve = window.solveRig;
  window.solveRig = (e, J, ...a) => { if (e === P) copyPose(pose, e.anim.pose); const r = solve(e, J, ...a); if (e === P) JP = J; return r; };
  __run(0.3);
  window.solveRig = solve;
  const f = P.fig;
  if (!JP) return finish({ ok: false, why: 'no joints captured', log, errs: window.__errs });
  f.group.updateMatrixWorld(true);

  // the export's space: Vee's feet on y = 0 at the origin, facing +Z (glTF's front; Blender's importer turns it to -Y)
  const ground = World.groundAt(P.x, P.z);
  const toExport = new THREE.Matrix4().makeRotationY(-P.yaw).multiply(new THREE.Matrix4().makeTranslation(-P.x, -ground, -P.z));
  // the joints: are they in world space like the meshes? (checked against the head mesh: its centre should lie near J.head)
  const jw = {}; for (const [, j] of BONES) { const v = JP[j]; if (!v || !v.isVector3) return finish({ ok: false, why: 'joint missing: ' + j, keys: Object.keys(JP), log }); jw[j] = v.clone().applyMatrix4(toExport); }
  f.headM.geometry.computeBoundingBox(); const hc = f.headM.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(toExport, f.headM.matrixWorld));
  log.push(`J.head ${jw.head.toArray().map((x) => x.toFixed(3))} vs head mesh centre ${hc.toArray().map((x) => x.toFixed(3))} (distance ${jw.head.distanceTo(hc).toFixed(3)} m)`);

  // the bones
  const bones = BONES.map(([n]) => { const o = new THREE.Bone(); o.name = n; return o; });
  BONES.forEach(([n, j, par], i) => { const p = jw[j]; if (par) { bones[BI[par]].add(bones[i]); bones[i].position.copy(p).sub(jw[BONES[BI[par]][1]]); } else bones[i].position.copy(p); });
  const root = new THREE.Group(); root.name = 'Vee'; root.add(bones[0]); root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  // the meshes the clay sheet keeps (body, head, hair, hands, feet) and the rest (the clothes)
  const ropesHair = new Set(f.ropes.filter((r) => r.hair).map((r) => r.ra.mesh));
  const handsSet = new Set([...(f.hands || []), ...(f.thumbs || []), ...(f.openHands || [])]);
  const boots = new Set(f.parts.filter((p) => p.k === 'boot').map((p) => p.m));
  const headSet = new Set([f.headM, f.hairM, f.clumpM, f.tieM, ...ropesHair].filter(Boolean));
  const kept = new Set([f.skin.mesh, ...headSet, ...handsSet, ...boots]);
  const partOf = new Map(); for (const p of f.parts) partOf.set(p.m, p.k);
  const eyeSet = new Set((f.eyes && f.eyes.mm) || []); // the eyes: two patches of the face that the game's shader draws the almond eyes on
  const coreSet = new Set(f.coreM ? f.coreM.children : []); // the suit's core: the light at the small of her back (disc, ring, dot)
  const trousersM = f.trousers && f.trousers.mesh;

  // the body's weights: cast.js castTemplate's mapping of the suit's rings to bones (the elbow and the knee blended)
  const B = f.skin.b, eA = b.ua / (b.ua + b.fa), eL = b.th / (b.th + b.sh), mid = (u, e, a, c) => { const w = Math.min(1, Math.max(0, (u - e + 0.05) / 0.1)); return [[a, 1 - w], [c, w]]; };
  const ringB = new Array(B.nS);
  for (const q of B.parts) for (let i = 0; i < q.n; i++) { const u = q.rp[i], k = q.k0 + i, sd = q.name.slice(-1);
    ringB[k] = q.name === 'torso' ? [['torso', 1]] : q.name === 'neck' ? [['torso', 1 - u], ['head', u]] : q.name[0] === 'a' ? mid(u, eA, 'ua' + sd, 'fa' + sd) : mid(u, eL, 'th' + sd, 'sh' + sd); }
  log.push('skin parts: ' + B.parts.map((q) => `${q.name}(${q.n})`).join(' '));
  const skinW = (v) => { const agg = {}; for (let e = 0; e < B.cnt[v]; e++) for (const [bn, w] of ringB[B.ii[v * 6 + e]]) agg[bn] = (agg[bn] || 0) + w * B.ww[v * 6 + e]; return Object.entries(agg).map(([bn, w]) => [BI[CAST2BONE[bn]], w]); };

  const meshes = []; f.dress.traverse((m) => { if ((m.isMesh || m.isSkinnedMesh) && !m.isInstancedMesh && visibleChain(m) && m.geometry && m.geometry.attributes.position) meshes.push(m); });
  const skipped = []; f.dress.traverse((m) => { if (m.isInstancedMesh || m.isPoints || m.isLine) skipped.push(m.type + ':' + (m.name || '?')); });
  const body = worldGeo(f.skin.mesh, toExport), bodyW = body.src.map(skinW), BP = body.geo.attributes.position.array;
  const nearestBody = (x, y, z, k = 4) => { const best = []; for (let i = 0; i < BP.length / 3; i++) { const d = (BP[i * 3] - x) ** 2 + (BP[i * 3 + 1] - y) ** 2 + (BP[i * 3 + 2] - z) ** 2; if (best.length < k || d < best[best.length - 1][0]) { best.push([d, i]); best.sort((a, c) => a[0] - c[0]); if (best.length > k) best.pop(); } } return best; };
  const nearestJoint = (c, names) => names.reduce((q, n) => (c.distanceTo(jw[BONES[BI[n]][1]]) < c.distanceTo(jw[BONES[BI[q]][1]]) ? n : q));
  const mat = (n, col) => new THREE.MeshStandardMaterial({ name: n, color: col, roughness: 0.8 });
  const M_BODY = mat('body', 0xbdb6ae), M_HAIR = mat('hair', 0x8a8178), M_CLOTH = mat('cloth', 0x6f7684);
  const report = []; let ci = 0;
  for (const m of meshes) {
    const isSkin = m === f.skin.mesh, w = isSkin ? body : worldGeo(m, toExport), g = w.geo, n = g.attributes.position.count;
    if (!n) continue;
    g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3());
    let how, name, material = M_BODY;
    if (isSkin) { setWeights(g, (i) => bodyW[i]); how = "the suit's ring weights, mapped as cast.js maps them"; name = 'body_skin'; }
    else if (headSet.has(m)) { setWeights(g, () => [[BI.head, 1]]); how = 'rigid on the head'; name = m === f.headM ? 'body_head' : ropesHair.has(m) ? 'body_hair_rope' : 'body_hair'; material = m === f.headM ? M_BODY : M_HAIR; }
    else if (eyeSet.has(m)) { setWeights(g, () => [[BI.head, 1]]); how = 'rigid on the head'; name = 'eye_' + (c.x < 0 ? 'R' : 'L'); material = M_HAIR; }
    else if (coreSet.has(m)) { setWeights(g, () => [[BI.torso, 1]]); how = 'rigid on the torso'; name = 'suit_core_light'; material = M_HAIR; }
    else if (handsSet.has(m)) { const h = nearestJoint(c, ['hand.R', 'hand.L']); setWeights(g, () => [[BI[h], 1]]); how = 'rigid on ' + h; name = 'body_hand_' + h.slice(-1); }
    else if (boots.has(m)) { const ft = nearestJoint(c, ['foot.R', 'foot.L']); setWeights(g, () => [[BI[ft], 1]]); how = 'rigid on ' + ft; name = 'body_foot_' + ft.slice(-1); }
    else {
      // a garment: each vertex takes the weights of its 6 nearest body vertices; below the hips only from its own side's leg (a wide
      // trouser leg's inside lies nearer the other leg, and took its weights: the leg tore when one knee lifted); then the weights are
      // smoothed over the garment's own surface (neighbours by its triangles, 8 rounds), so a sheet of cloth never jumps between bones
      const P2 = g.attributes.position.array, NB = BONES.length, hipY = jw.hip.y + 0.03, D = new Float32Array(n * NB);
      for (let i = 0; i < n; i++) { const x = P2[i * 3], y = P2[i * 3 + 1], z = P2[i * 3 + 2], side = y < hipY && Math.abs(x) > 0.012 ? Math.sign(x) : 0;
        const best = []; for (let j = 0; j < BP.length / 3; j++) { if (side && BP[j * 3 + 1] < hipY && Math.sign(BP[j * 3]) !== side) continue; const d = (BP[j * 3] - x) ** 2 + (BP[j * 3 + 1] - y) ** 2 + (BP[j * 3 + 2] - z) ** 2; if (best.length < 6 || d < best[best.length - 1][0]) { best.push([d, j]); best.sort((a, c) => a[0] - c[0]); if (best.length > 6) best.pop(); } }
        for (const [d, j] of best) { const wt = 1 / (Math.sqrt(d) + 0.01); for (const [bi, w] of bodyW[j]) D[i * NB + bi] += wt * w; }
        let s = 0; for (let k = 0; k < NB; k++) s += D[i * NB + k]; if (s > 0) for (let k = 0; k < NB; k++) D[i * NB + k] /= s; }
      if (g.index) { const I = g.index.array, nbr = Array.from({ length: n }, () => new Set()); for (let t = 0; t < I.length; t += 3) for (const [a, c] of [[I[t], I[t + 1]], [I[t + 1], I[t + 2]], [I[t + 2], I[t]]]) { nbr[a].add(c); nbr[c].add(a); }
        for (let r = 0; r < 8; r++) { const E = D.slice(); for (let i = 0; i < n; i++) { if (!nbr[i].size) continue; for (let k = 0; k < NB; k++) { let s = 0; for (const j of nbr[i]) s += D[j * NB + k]; E[i * NB + k] = 0.5 * D[i * NB + k] + 0.5 * s / nbr[i].size; } } D.set(E); } }
      setWeights(g, (i) => { const L = []; for (let k = 0; k < NB; k++) if (D[i * NB + k] > 0.01) L.push([k, D[i * NB + k]]); return L; });
      how = "the nearest 6 body vertices' weights (own side below the hips), smoothed over the garment"; name = m === trousersM ? 'cloth_trousers' : 'cloth_waistband_' + ci++; material = M_CLOTH; }
    if (kept.has(m) && !name.startsWith('body_')) name = 'body_' + name;
    const sm = new THREE.SkinnedMesh(g, material); sm.name = name; root.add(sm); sm.updateMatrixWorld(true); sm.bind(skeleton, sm.matrixWorld);
    report.push({ name, vertices: n, triangles: g.index ? g.index.count / 3 : n / 3, weights: how, inClaySheet: kept.has(m), shader: m.material && (m.material.name || m.material.type) });
  }
  const scene = new THREE.Scene(); scene.add(root);
  const glb = await new Promise((res, rej) => new GLTFExporter().parse(scene, res, rej, { binary: true }));
  await save('vee.glb', glb);
  const bbox = new THREE.Box3().setFromObject(root);
  const info = { ok: true, made: 'proofs/a1-move/tools/web/export.js in the old build page, ' + new Date().toISOString(), variant, build: { ua: b.ua, fa: b.fa, th: b.th, sh: b.sh, sw: b.sw }, joints: Object.fromEntries(Object.entries(jw).map(([k, v]) => [k, v.toArray().map((x) => +x.toFixed(4))])), bbox: [bbox.min.toArray(), bbox.max.toArray()], meshes: report, skippedNonMesh: skipped, log, errs: window.__errs.slice(0, 10) };
  await save('vee_export.json', JSON.stringify(info, null, 1));
  await finish({ ok: true, meshes: report.length, log, errs: window.__errs.slice(0, 5) });
}
main().catch((e) => finish({ ok: false, why: String(e && e.stack || e), log, errs: window.__errs }));
