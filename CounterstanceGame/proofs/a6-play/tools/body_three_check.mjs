// Loads a body GLB with the page's own GLTFLoader (three r170) in Node, textures stripped (no image decoder here), plays the page's clips the way main.js `tidy` does,
// and prints what the page would see: bones, the sword's parent, the lowest skinned vertex, and a few joint positions.
import * as THREE from './three.module.js';
import { GLTFLoader } from './loaders/GLTFLoader.js';
import fs from 'node:fs';

const PLAY = process.env.PLAY;
function stripImages(buf) {                                   // a GLB without its textures, so Node needs no image decoder
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const jl = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(buf.subarray(20, 20 + jl)));
  delete json.images; delete json.textures; delete json.samplers;
  for (const m of json.materials || []) { delete m.normalTexture; if (m.pbrMetallicRoughness) { delete m.pbrMetallicRoughness.baseColorTexture; delete m.pbrMetallicRoughness.metallicRoughnessTexture; } }
  let jb = new TextEncoder().encode(JSON.stringify(json)); while (jb.length % 4) jb = new Uint8Array([...jb, 32]);
  const bl = dv.getUint32(20 + jl, true), bin = buf.subarray(28 + jl, 28 + jl + bl);
  const out = new Uint8Array(12 + 8 + jb.length + 8 + bl), o = new DataView(out.buffer);
  o.setUint32(0, 0x46546C67, true); o.setUint32(4, 2, true); o.setUint32(8, out.length, true);
  o.setUint32(12, jb.length, true); o.setUint32(16, 0x4E4F534A, true); out.set(jb, 20);
  o.setUint32(20 + jb.length, bl, true); o.setUint32(24 + jb.length, 0x004E4942, true); out.set(bin, 28 + jb.length);
  return out.buffer;
}
const loader = new GLTFLoader();
const load = (file) => new Promise((ok, no) => loader.parse(stripImages(new Uint8Array(fs.readFileSync(file))), '', ok, no));
const FINGER = /^(index|middle|ring|pinky|thumb)_0/;
async function clipOf(name) { const g = await load(`${PLAY}/clips/${name}.glb`); return g.animations[0]; }
function tidy(clip) {
  const c = clip.clone(); const t0 = Math.min(...c.tracks.map((t) => t.times[0]));
  c.tracks = c.tracks.filter((t) => (t.name.endsWith('.quaternion') || t.name === 'pelvis.position') && !FINGER.test(t.name));
  const done = new Set(); for (const t of c.tracks) { if (done.has(t.times)) continue; done.add(t.times); for (let i = 0; i < t.times.length; i++) t.times[i] -= t0; }
  c.resetDuration(); return c;
}
const vee = await load(`${PLAY}/vee.glb`); vee.scene.updateMatrixWorld(true);
const pelvisY = (g) => { let p; g.scene.traverse((o) => { if (o.isBone && o.name === 'pelvis') p = o.getWorldPosition(new THREE.Vector3()).y; }); return p; };
const REF = pelvisY(vee);
const clips = { idle: tidy(await clipOf('idle')), slash1: tidy(await clipOf('slash1')) };
for (const f of process.argv.slice(2)) {
  const g = await load(f); g.scene.updateMatrixWorld(true);
  const bones = {}; const skinned = [];
  g.scene.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) skinned.push(o); });
  const sword = g.scene.getObjectByName('sword');
  const k = pelvisY(g) / REF;
  let line = `${f.split('/').pop()}: bones ${Object.keys(bones).length}, skinned meshes ${skinned.length}, sword parent ${sword && sword.parent.name}, head ${!!bones.head}, pelvisY ${pelvisY(g).toFixed(4)} k ${k.toFixed(3)}`;
  const mixer = new THREE.AnimationMixer(g.scene);
  for (const [name, frame] of [['idle', 0], ['slash1', 13]]) {
    let c = clips[name];
    if (Math.abs(k - 1) > 0.015) { c = c.clone(); for (const t of c.tracks) if (/pelvis\.position$/.test(t.name)) t.values = t.values.map((v) => v * k); }
    mixer.stopAllAction(); const a = mixer.clipAction(c); a.play(); a.paused = true; a.time = frame / 60; mixer.update(0);
    g.scene.updateMatrixWorld(true);
    let lo = 1e9, v = new THREE.Vector3(), n = 0;
    for (const m of skinned) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 1) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); lo = Math.min(lo, v.y); n++; } }
    const sw = sword.getWorldPosition(new THREE.Vector3()), hd = bones.hand_r.getWorldPosition(new THREE.Vector3());
    line += `\n   ${name} f${frame}: lowest skinned vertex ${lo.toFixed(4)} m; sword-to-hand ${sw.distanceTo(hd).toFixed(4)} m; head at y ${bones.head.getWorldPosition(new THREE.Vector3()).y.toFixed(3)}`;
  }
  console.log(line);
}
