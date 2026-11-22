// The game's club drawn by our engine core, from a capture of the game at one moment (engine/club/capture.mjs): the same room,
// people, materials and 239 lights the game draws with three.js, here with ray-traced shadows from every light, bounce light and
// reflections, cleaned by DLSS Ray Reconstruction, then bloom and the game's own tone curve and exposure.
//   cd engine/club && cs-core.exe main.js [--upscaler=rr-quality] [--still] [--glow=stand-ins|bounce] [--air=0]
// Fly with WASD and the mouse (shift fast, space and C up and down); --still keeps the game's camera, for pictures beside the game's
// own (captures/game-<view>.png). --glow=bounce drops the lamps the game puts along its glowing strips and lets the strips light the
// room themselves, by bounce rays. --air=0 clears the haze (the beams go), to compare, as the game's ?air=0. --style shows the core's
// stylized features: banded light on every lit surface, a rim on the figures, a grade (a demonstration; the look is the game's).
import * as THREE from '../proof1/node_modules/three/build/three.webgpu.js';
import { CoreRenderer } from '../core/js/three-bridge.js';
import { coreSwitches, pollCoreInput } from '../core/js/controls.js';
import { createInput } from '../proof1/lib/input.js';
import { createHud } from '../proof1/lib/hud.js';
import { createPacing, summariseRecent } from '../proof1/lib/pacing.js';
import { loadCapture } from './load.js';

const arg = (k, d) => { const a = core.args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : (core.args.includes(`--${k}`) ? true : d); };
const info = core.getInfo(), still = !!arg('still'), glow = arg('glow', 'stand-ins'), hz = +arg('hz', 120);
const t0 = core.now();
const club = loadCapture(THREE, core, 'captures/club', { standIns: glow !== 'bounce' });
core.setEmissiveBounce(glow === 'bounce');
const { scene, camera, counts } = club;
console.log(`club: game ${club.meta.game}, view ${club.meta.view}: ${counts.objects} objects, ${counts.instances} instances, ${counts.triangles} triangles, ${counts.lights} lights${counts.dropped ? ` (${counts.dropped} strip stand-ins left out)` : ''}; loaded in ${(core.now() - t0).toFixed(0)} ms`);

const renderer = new CoreRenderer(THREE, core);
renderer.toneMapping = 'game'; // the game's curve (js/webgpu/boot.js), its exposure and its bloom
renderer.toneMappingExposure = club.renderer.exposure;
renderer.bloom = { strength: club.renderer.bloom.strength, threshold: club.renderer.bloom.threshold };
if (arg('style')) {
  scene.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) o.material.userData.core = { steps: 3, softness: 0.35, ...(o.isInstancedMesh && o.count > 50 ? { rim: [1, 0.85, 0.95], rimStrength: 1, rimBand: [0.62, 0.9] } : {}) }; });
  renderer.grade = { shadows: [0.42, 0.4, 0.62], shadowsAmount: 0.5, lights: [0.62, 0.52, 0.45], lightsAmount: 0.35, saturation: 1.15, contrast: 1.08, vignette: 0.35 };
}
// the room's light, gathered where the game takes its light probe
const env = club.renderer.env;
if (env && env.probe) renderer.room = { at: env.probe, strength: env.probeK ?? 1 };
// the haze: the game's box of air, centred on the place, from the floor up
const air = club.renderer.haze;
if (air && arg('air', '1') !== '0') {
  const [w, d] = air.size || [200, 200];
  renderer.haze = { density: air.density, glow: air.glow, min: [-w / 2, 0, -d / 2], max: [w / 2, air.height, d / 2], steps: 12 };
}

let w = info.width, h = info.height, frames = 0;
camera.aspect = w / h; camera.updateProjectionMatrix();
const hud = createHud(THREE, camera);
hud.resize(w, h, camera.fov);
const input = createInput();
const switches = coreSwitches(core, String(arg('upscaler', 'off')));
input.poll = pollCoreInput(core, input, switches.key);
const pacing = createPacing();

// flying: as the proof's play mode
const look = { pos: camera.position.clone(), yaw: 0, pitch: 0 };
{ const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); look.yaw = e.y; look.pitch = e.x; }
const fwd = new THREE.Vector3(), right = new THREE.Vector3();
function fly(dt) {
  const k = input, pad = k.pad, msens = 0.0022, speed = (k.keys.has('ShiftLeft') || k.keys.has('ShiftRight') ? 12 : 4) * dt;
  look.yaw -= k.mouse.dx * msens + pad.rx * 2.6 * dt; look.pitch -= k.mouse.dy * msens + pad.ry * 2.0 * dt;
  look.pitch = Math.max(-1.4, Math.min(1.4, look.pitch));
  camera.rotation.set(look.pitch, look.yaw, 0, 'YXZ');
  fwd.set(-Math.sin(look.yaw), 0, -Math.cos(look.yaw)); right.set(Math.cos(look.yaw), 0, -Math.sin(look.yaw));
  const ax = (k.keys.has('KeyD') || k.keys.has('ArrowRight') ? 1 : 0) - (k.keys.has('KeyA') || k.keys.has('ArrowLeft') ? 1 : 0) + pad.lx;
  const az = (k.keys.has('KeyW') || k.keys.has('ArrowUp') ? 1 : 0) - (k.keys.has('KeyS') || k.keys.has('ArrowDown') ? 1 : 0) - pad.ly;
  const ay = (k.keys.has('Space') ? 1 : 0) - (k.keys.has('KeyC') || k.keys.has('ControlLeft') ? 1 : 0) + pad.rt - pad.lt;
  look.pos.addScaledVector(fwd, az * speed).addScaledVector(right, ax * speed); look.pos.y = Math.max(0.3, look.pos.y + ay * speed);
  camera.position.copy(look.pos);
}

function readout() {
  const live = summariseRecent(pacing, hz), s = core.stats();
  const lines = [
    [`THE CLUB  GAME ${club.meta.game}  VIEW ${club.meta.view.toUpperCase()}  OUR CORE (WGPU ${info.backend})`, 'white'],
    [`${counts.instances} OBJECTS  ${counts.triangles} TRIANGLES  ${counts.lights} LIGHTS  GLOW: ${glow === 'bounce' ? 'BY BOUNCE' : 'STAND-IN LAMPS'}`.slice(0, 65), 'dim'],
    [`NOW ${live.fps.toFixed(1)} FPS  MED ${live.median.toFixed(2)}  MAX ${live.max.toFixed(2)}  JS ${s.jsMs.toFixed(2)}  NATIVE ${s.nativeMs.toFixed(2)}`, live.missed ? 'yellow' : 'green'],
    [still ? 'HELD AT THE GAME\'S CAMERA (--STILL)' : 'FLY: WASD MOUSE  SHIFT FAST  SPACE C UP DOWN', 'white'],
  ];
  for (const l of switches.lines()) lines.push([l.slice(0, 65), 'yellow']);
  return lines;
}

// --seconds=N: measure N seconds after a 3 s warm-up, say what each late frame was made of, print the summary and quit
const measure = +arg('seconds', 0), late = [];
let last = core.now(), measuring = false;
renderer.setAnimationLoop(() => {
  const now = core.now(), s = core.stats();
  pacing.frame(now, s.jsMs, s.waitMs, s.nativeMs, s.gpuKnown ? s.gpuMs : 0);
  if (measure) {
    const t = (now - t0) / 1000;
    if (!measuring && t > 3) { measuring = true; pacing.start(); }
    if (measuring && now - last > 1.5 * 1000 / hz) late.push(`${(now - last).toFixed(1)} ms: js ${s.jsMs.toFixed(2)} native ${s.nativeMs.toFixed(2)} wait ${s.waitMs.toFixed(2)} gpu ${s.gpuKnown ? s.gpuMs.toFixed(2) : '?'}`);
    if (measuring && t > 3 + measure) {
      pacing.stop();
      console.log('RESULT ' + JSON.stringify(pacing.stats(hz)));
      console.log(`late frames (${late.length}):\n  ` + late.slice(0, 40).join('\n  '));
      core.quit(); measuring = false;
    }
  }
  input.poll();
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!still) fly(dt);
  if ((++frames & 15) === 0) { // the window's size, a few times a second
    const i = core.getInfo();
    if (i.width !== w || i.height !== h) { w = i.width; h = i.height; camera.aspect = w / h; camera.updateProjectionMatrix(); hud.resize(w, h, camera.fov); }
  }
  hud.moveProbe((now - t0) / 1000);
  if ((frames & 3) === 0) hud.draw({ pacing, vsyncMs: 1000 / hz, lines: readout() });
  input.consume();
  renderer.render(scene, camera);
});
