// Skinning on our engine core: five skinned columns, each bent by a chain of bones that sway, over a polished floor under a spot and a
// lamp. The bones are three.js's (a SkinnedMesh and its Skeleton, as any skinned character has); the core poses the vertices on the GPU
// and its ray tracing builds from the posed mesh, so shadows and reflections follow the bend.
//   cd engine/skin && cs-core.exe main.js [--upscaler=rr-quality] [--seconds=N]
import * as THREE from '../proof1/node_modules/three/build/three.webgpu.js';
import { CoreRenderer } from '../core/js/three-bridge.js';
import { coreSwitches, pollCoreInput } from '../core/js/controls.js';
import { createInput } from '../proof1/lib/input.js';
import { createHud } from '../proof1/lib/hud.js';
import { createPacing, summariseRecent } from '../proof1/lib/pacing.js';

const arg = (k, d) => { const a = core.args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : (core.args.includes(`--${k}`) ? true : d); };
const info = core.getInfo(), t0 = core.now();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0.01, 0.012, 0.02);
const camera = new THREE.PerspectiveCamera(50, info.width / info.height, 0.1, 100);
camera.position.set(0, 2.2, 7.5); camera.lookAt(0, 1.2, 0);
scene.add(camera);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x23252c, roughness: 0.25, metalness: 0 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const spot = new THREE.SpotLight(0xff3d9a, 900, 30, 0.6, 0.4, 2); spot.position.set(-3, 7, 3); spot.target.position.set(0, 0, 0); scene.add(spot, spot.target);
const lamp = new THREE.PointLight(0x40c8ff, 120, 20, 2); lamp.position.set(3.5, 3, 1.5); scene.add(lamp);
scene.add(new THREE.HemisphereLight(0x8090ff, 0x201010, 0.4));

// a column of `segs` bones, its vertices weighted between the two nearest
function skinnedColumn(color) {
  const segs = 6, h = 2.6, geo = new THREE.CylinderGeometry(0.16, 0.24, h, 20, segs * 4, false);
  geo.translate(0, h / 2, 0);
  const pos = geo.attributes.position, idx = [], wts = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / h * segs, b = Math.min(segs - 1, Math.floor(y)), t = y - b;
    idx.push(b, Math.min(segs - 1, b + 1), 0, 0); wts.push(1 - t, t, 0, 0);
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wts, 4));
  const bones = []; let parent = null;
  for (let b = 0; b < segs; b++) { const bone = new THREE.Bone(); bone.position.y = b === 0 ? 0 : h / segs; if (parent) parent.add(bone); bones.push(bone); parent = bone; }
  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.1 }));
  mesh.add(bones[0]); mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const columns = [0xe8e4dc, 0xd94a7a, 0x52c6e8, 0xe8b452, 0x8a7ae8].map((c, i) => { const m = skinnedColumn(c); m.position.set((i - 2) * 1.5, 0, 0); scene.add(m); return m; });

const renderer = new CoreRenderer(THREE, core);
renderer.toneMapping = THREE.AgXToneMapping;
renderer.room = { at: [0, 1.5, 0], strength: 0.5 };
const hud = createHud(THREE, camera); hud.resize(info.width, info.height, camera.fov);
const input = createInput(), switches = coreSwitches(core, String(arg('upscaler', 'off')));
input.poll = pollCoreInput(core, input, switches.key);
const pacing = createPacing(), measure = +arg('seconds', 0);
let frames = 0, measuring = false;
renderer.setAnimationLoop(() => {
  const now = core.now(), s = core.stats(), t = (now - t0) / 1000;
  pacing.frame(now, s.jsMs, s.waitMs, s.nativeMs, s.gpuKnown ? s.gpuMs : 0);
  if (measure && !measuring && t > 2) { measuring = true; pacing.start(); }
  if (measure && measuring && t > 2 + measure) { pacing.stop(); console.log('RESULT ' + JSON.stringify(pacing.stats(120))); core.quit(); measuring = false; }
  input.poll();
  // each bone bends a little, in a wave up the column: the whole column sways and curls
  columns.forEach((m, i) => m.skeleton.bones.forEach((b, k) => { if (k) { b.rotation.z = Math.sin(t * 1.6 + i * 0.9 - k * 0.5) * 0.22; b.rotation.x = Math.cos(t * 1.1 + i) * 0.1; } }));
  if ((++frames & 3) === 0) {
    const live = summariseRecent(pacing, 120);
    hud.draw({ pacing, vsyncMs: 1000 / 120, lines: [[`SKINNING ON OUR CORE  ${columns.length} SKINNED MESHES  ${renderer.skinned} POSED THIS FRAME`, 'white'], [`NOW ${live.fps.toFixed(1)} FPS  JS ${s.jsMs.toFixed(2)}  NATIVE ${s.nativeMs.toFixed(2)}`, 'green'], ...switches.lines().map((l) => [l.slice(0, 65), 'yellow'])] });
  }
  input.consume();
  renderer.render(scene, camera);
});
