// The game's club, captured at one moment as the game builds and draws it, for the engine core to draw beside it.
//   node engine/club/capture.mjs [--view=corner]   -> engine/club/captures/club.json + club.bin, and game-<view>.png (the game's picture)
// The game runs from the committed webgpu branch, unpacked in engine/.hosts/game-webgpu (git archive webgpu ... | tar -x; its
// node_modules a junction to the game checkout's), through the game's own headless harness: muted, headless, never the user's focus.
// What the capture holds (club.json; every array lives in club.bin at [offset, length]):
//   camera: position, quaternion, fov, near, far          renderer: exposure, background, fog, bloom, the place's light settings
//   geometries: position, normal, uv, index               materials: standard (colour, roughness, metalness, emission), emissive
//   objects: geometry, material, world matrix; instanced    (colour = emission, unlit), sign (an emissive picture with alpha)
//     ones their instance matrices and colours             textures: RGBA8, sRGB
//   lights: point and spot (position, colour x intensity, reach, decay, direction, cone), the hemisphere light
// What three.js draws with code of the game's own (TSL nodes) is turned into numbers here: the dance floor's glow is worked out for each
// tile at the moment of the capture, a sign's lettering is read off its canvas, a figure's material is its plain colour. The haze is
// recorded (its numbers) but not drawn; WebGL-only shaders the WebGPU renderer hides are left out, as are lines.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { open } from '../.hosts/game-webgpu/dev/headless.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, 'captures');
fs.mkdirSync(out, { recursive: true });
const VIEWS = { // the game's stills tool's club views (dev/tools/stills.mjs): where the camera stands, where it looks
  corner: [[14, 1.7, 8], [-4, 2.4, -20]],
  floor: [[-3, 1.6, 11], [2, 2.6, -22]],
  bar: [[-2, 1.7, 12], [0.5, 3, -40]],
  overview: [[15, 10, 23], [0, 1, -14]],
};
const view = (process.argv.find((a) => a.startsWith('--view=')) || '--view=corner').slice(7);
if (!VIEWS[view]) throw new Error(`no view called ${view}: ${Object.keys(VIEWS).join(', ')}`);
const commit = fs.readFileSync(path.join(here, '..', '.hosts', 'game-webgpu', '.commit'), 'utf8').trim();

const H = await open({ path: '/?gpu=1', w: 1920, h: 1080, gpu: true });
try {
  await H.page.evaluate(async () => { await import('/dev/drive.js'); });
  await H.page.evaluate(async () => {
    await new Promise((ok) => { const t0 = performance.now(), t = () => (WGPU.ready || performance.now() - t0 > 15000 ? ok() : __realTimeout(t, 50)); t(); });
    Campaign.start(null, 'club'); const render = R.render; R.render = () => {}; __run(3); R.render = render;
  });
  const shot = await H.page.evaluate(async ([pos, look]) => { __cam(pos, look); __run(0.25); return WGPU.still(R); }, VIEWS[view]);
  fs.writeFileSync(path.join(out, `game-${view}.png`), Buffer.from(shot.split(',')[1], 'base64'));

  const cap = await H.page.evaluate(async () => {
    const THREE = window.THREE, { Show } = await import('/js/webgpu/show.js');
    const chunks = [], bin = { size: 0 };
    // an array into the binary part, 4-byte aligned: [offset, length in elements]
    const put = (arr) => { const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - (bin.size % 4)) % 4; if (pad) { chunks.push(new Uint8Array(pad)); bin.size += pad; } const at = bin.size; chunks.push(bytes.slice()); bin.size += bytes.byteLength; return [at, arr.length]; };
    const lin = (c) => [c.r, c.g, c.b];
    const geoms = new Map(), mats = new Map(), texs = new Map(), cap = { geometries: [], materials: [], objects: [], textures: [], lights: [], skipped: {} };
    const skip = (why) => { cap.skipped[why] = (cap.skipped[why] || 0) + 1; };

    const geometry = (g, rect = null, mirror = false) => {
      const key = g.uuid + (rect ? rect.join(',') : '') + (mirror ? 'm' : '');
      if (geoms.has(key)) return geoms.get(key);
      const a = g.attributes, n = a.position.count, f32 = (attr, size) => { const o = new Float32Array(n * size); for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) o[i * size + k] = attr.getComponent(i, k); return o; };
      const rec = { position: put(f32(a.position, 3)) };
      if (a.normal) { const nm = f32(a.normal, 3); if (mirror) for (let i = 0; i < nm.length; i++) nm[i] = -nm[i]; rec.normal = put(nm); }
      if (a.uv) { const uv = f32(a.uv, 2); for (let i = 0; i < n; i++) { let u = uv[i * 2], v = uv[i * 2 + 1]; if (mirror) u = 1 - u; if (rect) { u = rect[0] + u * rect[2]; v = rect[1] + v * rect[3]; } uv[i * 2] = u; uv[i * 2 + 1] = v; } rec.uv = put(uv); }
      let idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
      if (mirror) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } // the back face: wound the other way
      rec.index = put(idx);
      cap.geometries.push(rec); geoms.set(key, cap.geometries.length - 1); return cap.geometries.length - 1;
    };
    // a texture's pixels, RGBA8 in sRGB, read from its canvas or image; `saturate` raises its colour as the game's sign material does
    const texture = (t, saturate = 1) => {
      const key = t.uuid + ':' + saturate; if (texs.has(key)) return texs.get(key);
      const img = t.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0); const px = g.getImageData(0, 0, c.width, c.height).data;
      if (saturate !== 1) for (let i = 0; i < px.length; i += 4) { const r = px[i], gg = px[i + 1], b = px[i + 2], l = 0.2126 * r + 0.7152 * gg + 0.0722 * b; px[i] = Math.max(0, Math.min(255, l + (r - l) * saturate)); px[i + 1] = Math.max(0, Math.min(255, l + (gg - l) * saturate)); px[i + 2] = Math.max(0, Math.min(255, l + (b - l) * saturate)); }
      // three's textures read their first row at the bottom (flipY): the picture is stored that way up
      const rows = new Uint8Array(px.length), w4 = c.width * 4; for (let y = 0; y < c.height; y++) rows.set(px.subarray(y * w4, y * w4 + w4), (c.height - 1 - y) * w4);
      cap.textures.push({ width: c.width, height: c.height, data: put(rows) }); texs.set(key, cap.textures.length - 1); return cap.textures.length - 1;
    };
    // the texture a material's node graph samples (a sign's canvas), found by walking its nodes
    const nodeTexture = (node, seen = new Set()) => {
      if (!node || typeof node !== 'object' || seen.has(node)) return null; seen.add(node);
      if (node.isTextureNode && node.value && node.value.isTexture) return node.value;
      for (const v of Object.values(node)) { if (v && typeof v === 'object' && (v.isNode || Array.isArray(v))) { const t = Array.isArray(v) ? v.map((x) => nodeTexture(x, seen)).find(Boolean) : nodeTexture(v, seen); if (t) return t; } }
      return null;
    };
    const lumen = Show.floor;
    const material = (m, o) => {
      if (mats.has(m)) return mats.get(m);
      let rec = null;
      if (m.isShaderMaterial || m.isRawShaderMaterial) skip('WebGL shader (the WebGPU renderer hides it)');
      else if (m.isVolumeNodeMaterial) skip('haze volume (recorded, not drawn)');
      else if (m.isLineBasicMaterial || m.isLineDashedMaterial) skip('line');
      else if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) {
        rec = { kind: 'standard', color: lin(m.color || new THREE.Color(1, 1, 1)), roughness: m.roughness ?? 1, metalness: m.metalness ?? 0, emissive: m.emissive ? lin(m.emissive).map((x) => x * (m.emissiveIntensity ?? 1)) : [0, 0, 0] };
        if (lumen && m.emissiveNode && m.color && Math.abs(m.roughness - 0.16) < 1e-3) { rec.lumen = true; rec.emissive = [1, 1, 1]; } // the dance floor's glass: its glow per tile, below
        else if (m.emissiveNode || m.colorNode) rec.approximate = true; // a figure's own material: its plain colour
      } else if (m.isMeshBasicMaterial || m.isMeshBasicNodeMaterial) {
        const tex = m.map || (m.colorNode ? nodeTexture(m.colorNode) : null);
        if (tex && tex.image) rec = { kind: 'sign', emissive: m.colorNode ? 20 : 1, texture: texture(tex, m.colorNode ? 1.7 : 1), doubleSided: m.side === THREE.DoubleSide };
        else if (m.transparent && m.color && m.color.r + m.color.g + m.color.b === 0) skip('black see-through decal');
        else rec = { kind: 'emissive', color: lin(m.color || new THREE.Color(1, 1, 1)) };
      } else skip(m.type);
      if (rec) { cap.materials.push(rec); mats.set(m, cap.materials.length - 1); } else mats.set(m, -1);
      return mats.get(m);
    };
    const lumenGlow = (x, z) => { // show.js floorMaterial's glow at a point, at the moment of the capture
      const U = lumen, t = U.t.value, f = Math.sin(x * 0.31 + z * 0.17 + t * 0.6) * 0.5 + 0.5, g = Math.sin(z * 0.23 - x * 0.11 - t * 0.45) * 0.5 + 0.5;
      const pulse = Math.pow(1 - U.beat.value, 3) * 0.5 + 0.5, d = Math.hypot(x - U.P.value.x, z - U.P.value.y), ss = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
      const ring = ss(1.55, 1.2, d) * ss(0.95, 1.2, d), A = U.A.value, B = U.B.value, W = U.ring.value, k = U.k.value, s = (g * 0.8 + 0.2) * pulse * 0.9;
      return [0, 1, 2].map((i) => ((A.toArray()[i] * (1 - f) + B.toArray()[i] * f) * s + W.toArray()[i] * ring * 2.5) * k);
    };

    const m4 = new THREE.Matrix4(), wm = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), col = new THREE.Color();
    R.scene.updateMatrixWorld(true);
    R.scene.traverseVisible((o) => {
      if (o.isLight) {
        o.getWorldPosition(pos);
        if (o.isPointLight || o.isSpotLight) {
          if (o.intensity <= 0) { skip('light at zero'); return; }
          const rec = { type: o.isSpotLight ? 'spot' : 'point', position: pos.toArray(), color: lin(o.color).map((x) => x * o.intensity), distance: o.distance, decay: o.decay };
          if (o.isSpotLight) { const tp = new THREE.Vector3(); o.target.getWorldPosition(tp); rec.direction = tp.sub(pos).normalize().toArray(); rec.angle = o.angle; rec.penumbra = o.penumbra; }
          const g = WGPU.Light.lights.find((e) => e.light === o); if (g && g.parent && ['amber', 'dim', 'blue', 'rose', 'white', 'red'].includes(g.parent.mat)) rec.role = 'strip'; // (a lit strip's stand-in, js/webgpu/light.js strips)
          if (g && g.head) rec.role = 'head';
          cap.lights.push(rec);
        } else if (o.isHemisphereLight) cap.hemisphere = { sky: lin(o.color).map((x) => x * o.intensity), ground: lin(o.groundColor).map((x) => x * o.intensity), up: pos.clone().normalize().toArray() };
        else if (o.isDirectionalLight && o.intensity > 0) cap.sun = { color: lin(o.color).map((x) => x * o.intensity), position: pos.toArray() };
        return;
      }
      if (!o.isMesh || o.isSprite) { if (o.isLine || o.isPoints || o.isSprite) skip(o.type); return; }
      const mat = Array.isArray(o.material) ? o.material[0] : o.material, mi = material(mat, o); if (mi < 0) return;
      const mrec = cap.materials[mi], g = o.geometry, rects = g.attributes.signRect;
      if (o.isInstancedMesh) {
        const n = o.count, keep = [];
        for (let i = 0; i < n; i++) { o.getMatrixAt(i, m4); // (a broken part is drawn at zero size; townHide is not visibility: it marks which of a box's painted edge lines a neighbour hides)
           m4.decompose(pos, q, sc); if (Math.abs(sc.x * sc.y * sc.z) < 1e-9) continue; keep.push(i); }
        if (!keep.length) return;
        if (mrec.kind === 'sign' && rects) { // each sign of a sheet its own quad (a quad per face when two-sided), its picture's cell baked in
          for (const i of keep) { const rect = [rects.getX(i), rects.getY(i), rects.getZ(i), rects.getW(i)]; o.getMatrixAt(i, m4); wm.multiplyMatrices(o.matrixWorld, m4);
            cap.objects.push({ geometry: geometry(g, rect), material: mi, matrix: wm.toArray() });
            if (mrec.doubleSided) cap.objects.push({ geometry: geometry(g, rect, true), material: mi, matrix: wm.toArray() }); }
          return;
        }
        const mats16 = new Float32Array(keep.length * 16), cols = new Float32Array(keep.length * 3);
        keep.forEach((i, k) => {
          o.getMatrixAt(i, m4); wm.multiplyMatrices(o.matrixWorld, m4); mats16.set(wm.elements, k * 16);
          if (mrec.lumen) { pos.setFromMatrixPosition(wm); cols.set(lumenGlow(pos.x, pos.z), k * 3); }
          else if (o.instanceColor) { o.getColorAt(i, col); cols.set([col.r, col.g, col.b], k * 3); } else cols.set([1, 1, 1], k * 3);
        });
        cap.objects.push({ geometry: geometry(g), material: mi, instances: put(mats16), colors: put(cols), count: keep.length });
      } else {
        cap.objects.push({ geometry: geometry(g), material: mi, matrix: o.matrixWorld.toArray() });
        if (mrec.kind === 'sign' && mrec.doubleSided) cap.objects.push({ geometry: geometry(g, null, true), material: mi, matrix: o.matrixWorld.toArray() });
      }
    });

    const c = R.camera, f = R.scene.fog, W = WGPU, L = W.Light;
    cap.camera = { position: c.position.toArray(), quaternion: c.quaternion.toArray(), fov: c.fov, near: c.near, far: c.far };
    cap.renderer = {
      exposure: R.renderer.toneMappingExposure, background: R.scene.background && R.scene.background.isColor ? lin(R.scene.background) : [0, 0, 0],
      fog: f ? { color: lin(f.color), density: f.density ?? 0, near: f.near ?? 0, far: f.far ?? 0 } : null,
      bloom: { strength: W.glow.strength.value, radius: W.glow.radius.value, threshold: W.glow.threshold.value },
      tone: 'game', env: L.env, haze: L.air ? { density: L.air.density.value, glow: L.air.air.value.toArray(), height: L.env.airH, size: L.air.box.geometry.parameters ? [L.air.box.geometry.parameters.width, L.air.box.geometry.parameters.depth] : null } : null,
    };
    // the binary part, as base64 in pieces (a long string in one go is slow to hand over)
    const all = new Uint8Array(bin.size); let at = 0; for (const ch of chunks) { all.set(ch, at); at += ch.byteLength; }
    let b64 = ''; for (let i = 0; i < all.length; i += 0x8000) b64 += String.fromCharCode.apply(null, all.subarray(i, i + 0x8000));
    return { cap, bin: btoa(b64) };
  });
  cap.cap.meta = { game: commit, view, taken: new Date().toISOString() };
  fs.writeFileSync(path.join(out, 'club.json'), JSON.stringify(cap.cap));
  fs.writeFileSync(path.join(out, 'club.bin'), Buffer.from(cap.bin, 'base64'));
  const C = cap.cap, inst = C.objects.reduce((s, o) => s + (o.count || 1), 0);
  console.log(`captured the club (game ${commit}, view ${view}): ${C.objects.length} objects, ${inst} instances, ${C.geometries.length} geometries, ${C.materials.length} materials, ${C.textures.length} textures, ${C.lights.length} lights (${C.lights.filter((l) => l.type === 'spot').length} spots, ${C.lights.filter((l) => l.role === 'strip').length} strip stand-ins), ${(Buffer.from(cap.bin, 'base64').length / 1e6).toFixed(1)} MB`);
  console.log('left out:', JSON.stringify(C.skipped));
  const errs = [...H.errs, ...(await H.page.evaluate(() => __errs))];
  if (errs.length) console.log('page errors', JSON.stringify(errs.slice(0, 6), null, 1));
} finally { await H.close(); }
