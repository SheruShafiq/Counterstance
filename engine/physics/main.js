// Physics on our engine core (Rapier inside the core, stepped at 120 a second): a flight of stairs, a stack of crates, and two figures
// made of jointed parts. One is a ragdoll, pushed off the top of the stairs to tumble down as a body does (every few seconds, again).
// The other is an active ragdoll: its joints have muscles that hold a guard, its hips hang from an anchor that walks it about, and
// balls are thrown at it; each hit knocks it physically and its muscles bring it back, no clip played. Lit by the core with ray-traced
// shadows; the figures have the stylized look's rim.
//   cd engine/physics && cs-core.exe main.js [--upscaler=rr-quality] [--seconds=N]   (F throws a ball now)
import * as THREE from '../proof1/node_modules/three/build/three.webgpu.js';
import { CoreRenderer } from '../core/js/three-bridge.js';
import { CorePhysics, ragdoll } from '../core/js/physics.js';
import { coreSwitches, pollCoreInput } from '../core/js/controls.js';
import { createInput } from '../proof1/lib/input.js';
import { createHud } from '../proof1/lib/hud.js';
import { createPacing, summariseRecent } from '../proof1/lib/pacing.js';

const arg = (k, d) => { const a = core.args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : (core.args.includes(`--${k}`) ? true : d); };
const info = core.getInfo(), t0 = core.now();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0.012, 0.01, 0.02);
const camera = new THREE.PerspectiveCamera(48, info.width / info.height, 0.1, 200);
camera.position.set(1.2, 3.4, 10.5); camera.lookAt(0.6, 1.4, 0);
scene.add(camera);
const physics = new CorePhysics(THREE, core);

// the place: a floor, a flight of stairs, a back wall
const stone = new THREE.MeshStandardMaterial({ color: 0x3a3640, roughness: 0.55 });
const floor = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 40), new THREE.MeshStandardMaterial({ color: 0x24222a, roughness: 0.3 }));
floor.position.y = -0.5; floor.receiveShadow = true; scene.add(floor); physics.fixedMesh(floor);
for (let i = 0; i < 8; i++) {
  const step = new THREE.Mesh(new THREE.BoxGeometry(3, 0.25 * (i + 1), 0.45), stone);
  step.position.set(-4, 0.125 * (i + 1), -i * 0.45); step.castShadow = step.receiveShadow = true; scene.add(step); physics.fixedMesh(step);
}
const wall = new THREE.Mesh(new THREE.BoxGeometry(40, 8, 0.5), stone); wall.position.set(0, 4, -5); wall.receiveShadow = true; scene.add(wall); physics.fixedMesh(wall);

// light: a warm key, a cold fill, a magenta wash on the wall
const key = new THREE.SpotLight(0xffc89a, 1400, 40, 0.7, 0.5, 2); key.position.set(4, 9, 6); key.target.position.set(0, 0, 0); scene.add(key, key.target);
const fill = new THREE.PointLight(0x4aa8ff, 90, 25, 2); fill.position.set(-6, 3, 4); scene.add(fill);
const wash = new THREE.PointLight(0xff2a8a, 120, 18, 2); wash.position.set(3, 2, -4); scene.add(wash);
scene.add(new THREE.HemisphereLight(0x6070a0, 0x201418, 0.35));

// crates
const crateMat = new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.7 });
for (let row = 0; row < 4; row++) for (let k = 0; k <= 3 - row; k++) {
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), crateMat);
  c.position.set(4 + (k - (3 - row) / 2) * 0.52, 0.25 + row * 0.5, -1.5); c.castShadow = c.receiveShadow = true; scene.add(c);
  physics.body(c, { size: [0.25, 0.25, 0.25], density: 300, friction: 0.7 });
}

// a figure of jointed parts, standing at x, z (facing +z), in the figures' look: a dark body, a crisp rim in the room's colour
function figure(x, z, rimColor, y0 = 0) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x0c0b12, roughness: 0.5 });
  mat.userData.core = { rim: rimColor, rimStrength: 1.2, rimBand: [0.55, 0.85], steps: 3, softness: 0.3 };
  const part = (name, geo, px, py, size, shape = 'box') => { const m = new THREE.Mesh(geo, mat); m.position.set(x + px, y0 + py, z); m.castShadow = m.receiveShadow = true; scene.add(m); return [name, { object: m, shape, size }]; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const parts = Object.fromEntries([
    part('pelvis', B(0.34, 0.2, 0.2), 0, 1.0, [0.17, 0.1, 0.1]),
    part('chest', B(0.4, 0.46, 0.22), 0, 1.33, [0.2, 0.23, 0.11]),
    part('head', new THREE.SphereGeometry(0.12, 20, 14), 0, 1.72, [0.12], 'sphere'),
    ...[-1, 1].flatMap((s) => [
      part(`upperArm${s}`, B(0.1, 0.3, 0.1), s * 0.26, 1.4, [0.05, 0.15, 0.05]),
      part(`foreArm${s}`, B(0.09, 0.28, 0.09), s * 0.26, 1.1, [0.045, 0.14, 0.045]),
      part(`thigh${s}`, B(0.14, 0.42, 0.14), s * 0.1, 0.69, [0.07, 0.21, 0.07]),
      part(`shin${s}`, B(0.12, 0.42, 0.12), s * 0.1, 0.25, [0.06, 0.21, 0.06]),
    ]),
  ]);
  const P = (px, py) => [x + px, y0 + py, z];
  const links = [
    { parent: 'pelvis', child: 'chest', at: P(0, 1.1), swing: 0.5, twist: 0.4 },
    { parent: 'chest', child: 'head', at: P(0, 1.58), swing: 0.6, twist: 0.7 },
    ...[-1, 1].flatMap((s) => [
      { parent: 'chest', child: `upperArm${s}`, at: P(s * 0.26, 1.55), swing: 1.6, twist: 0.8 },
      { parent: `upperArm${s}`, child: `foreArm${s}`, kind: 'hinge', at: P(s * 0.26, 1.25), axis: [1, 0, 0], limits: [-2.4, 0] },
      { parent: 'pelvis', child: `thigh${s}`, at: P(s * 0.1, 0.9), swing: 1.2, twist: 0.4 },
      { parent: `thigh${s}`, child: `shin${s}`, kind: 'hinge', at: P(s * 0.1, 0.47), axis: [1, 0, 0], limits: [0, 2.3] },
    ]),
  ];
  return { ...ragdoll(physics, parts, links), parts };
}

// the one that falls: pushed off the top step, again every few seconds
const faller = figure(-4, -3.2, [0.6, 0.8, 1.0], 2.02); // (on the top step, 2 m up)
for (const id of Object.values(faller.joints)) physics.drive(id, [0, 0, 0], 12, 2); // (a little tone, so it doesn't fold like cloth)
const fallerStart = Object.fromEntries(Object.entries(faller.parts).map(([n, p]) => [n, p.object.position.toArray()]));
function dropFaller() {
  for (const [n, id] of Object.entries(faller.bodies)) physics.place(id, fallerStart[n], [0, 0, 0, 1], [0.4, 0, 2.6]);
}

// the one that takes hits: its hips hang from an anchor (kinematic) that sways it about; its muscles hold a guard
const fighter = figure(1.2, 0.2, [1.0, 0.75, 0.9]);
const anchor = new THREE.Object3D(); anchor.position.set(1.2, 1.0, 0.2); // (its feet just clear the floor) scene.add(anchor);
const anchorId = physics.body(anchor, { kind: 'kinematic', shape: 'sphere', size: [0.02] });
const hold = physics.joint(anchorId, fighter.bodies.pelvis, { at: [1.2, 1.0, 0.2] });
physics.drive(hold, [0, 0, 0], 2600, 160); // (firm, not rigid: a hit to the chest turns the hips too)
const GUARD = { chest: [0.1, 0, 0], head: [-0.1, 0, 0], 'upperArm-1': [-1.1, 0, -0.3], upperArm1: [-1.1, 0, 0.3], 'foreArm-1': [-1.9], foreArm1: [-1.9], 'thigh-1': [-0.15, 0, 0], thigh1: [0.1, 0, 0], 'shin-1': [0.3], shin1: [0.15] };
const MUSCLE = { chest: [800, 45], head: [60, 4], upperArm: [110, 6], foreArm: [50, 3], thigh: [900, 60], shin: [500, 30] }; // (N m a radian, N m s a radian)
for (const [child, id] of Object.entries(fighter.joints)) { const m = MUSCLE[child.replace(/-?1$/, '')]; physics.drive(id, GUARD[child], m[0], m[1]); }

// balls thrown at the fighter, from either side and the front
const ballMat = new THREE.MeshStandardMaterial({ color: 0xffd25a, roughness: 0.25, emissive: 0x2a1800 });
const balls = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), ballMat); m.position.set(-10 - i, 0.2, 8); m.castShadow = true; scene.add(m); return physics.body(m, { shape: 'sphere', size: [0.11], density: 1800, restitution: 0.3, fast: true }); });
let nextBall = 0, throws = 0;
function throwBall() {
  const id = balls[nextBall++ % balls.length], side = [-1, 0, 1][throws++ % 3];
  const c = fighter.parts.chest.object.position; // (at the chest where it is now, a little high or low)
  const from = [c.x + side * 5, 1.5 + Math.random() * 0.4, c.z + (side ? 1 : 6)], to = [c.x, c.y + (Math.random() - 0.3) * 0.4, c.z];
  const d = to.map((v, k) => v - from[k]), len = Math.hypot(...d), speed = 17;
  physics.place(id, from, [0, 0, 0, 1], d.map((v, k) => v / len * speed + (k === 1 ? 0.6 : 0)));
}

const renderer = new CoreRenderer(THREE, core);
renderer.toneMapping = THREE.AgXToneMapping;
renderer.room = { at: [0, 1.5, 0], strength: 0.5 };
const hud = createHud(THREE, camera); hud.resize(info.width, info.height, camera.fov);
const input = createInput(), switches = coreSwitches(core, String(arg('upscaler', 'off')));
input.poll = pollCoreInput(core, input, switches.key);
const pacing = createPacing(), measure = +arg('seconds', 0);
let frames = 0, measuring = false, last = core.now(), nextThrow = 1.5, nextDrop = 0.5;
renderer.setAnimationLoop(() => {
  const now = core.now(), s = core.stats(), t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
  pacing.frame(now, s.jsMs, s.waitMs, s.nativeMs, s.gpuKnown ? s.gpuMs : 0);
  if (measure && !measuring && t > 2) { measuring = true; pacing.start(); }
  if (measure && measuring && t > 2 + measure) { pacing.stop(); console.log('RESULT ' + JSON.stringify({ ...pacing.stats(120), physicsMs: physics.lastMs })); core.quit(); measuring = false; }
  input.poll();
  if (t > nextThrow || input.keys.has('KeyF') && t > nextThrow - 1.0) { throwBall(); nextThrow = t + 1.3; }
  if (t > nextDrop) { dropFaller(); nextDrop = t + 6; }
  anchor.position.set(1.2 + Math.sin(t * 0.7) * 0.5, 1.08 + Math.sin(t * 2.8) * 0.03, 0.2 + Math.sin(t * 0.45) * 0.3); // (it shifts its weight about)
  physics.step(dt);
  if (arg("debug") && (frames % 6) === 0) { // (--debug: the bodies, ten times a second)
    const fa = faller.parts.pelvis.object.position, arm = fighter.parts.foreArm1.object, ua = fighter.parts.upperArm1.object;
    const nearest = Math.min(...balls.map((id) => physics.objects[id].position.distanceTo(fighter.parts.chest.object.position)));
    const pq = fighter.parts.pelvis.object.quaternion.toArray().map((v) => v.toFixed(2)), cq = fighter.parts.chest.object.quaternion.toArray().map((v) => v.toFixed(2));
    console.log(`   pelvis q ${pq} chest q ${cq} pelvis ${fighter.parts.pelvis.object.position.toArray().map((v) => v.toFixed(2))}`);
    console.log(`t ${t.toFixed(1)} faller pelvis ${fa.toArray().map((v) => v.toFixed(2))}  fighter forearm q ${arm.quaternion.toArray().map((v) => v.toFixed(2))} upperarm q ${ua.quaternion.toArray().map((v) => v.toFixed(2))}  nearest ball ${nearest.toFixed(2)}  chest ${fighter.parts.chest.object.position.toArray().map((v) => v.toFixed(2))}`);
  }
  if ((++frames & 3) === 0) {
    const live = summariseRecent(pacing, 120);
    hud.draw({ pacing, vsyncMs: 1000 / 120, lines: [[`PHYSICS ON OUR CORE (RAPIER)  ${physics.objects.length} BODIES  STEP ${physics.lastMs.toFixed(2)} MS`, 'white'], [`NOW ${live.fps.toFixed(1)} FPS  JS ${s.jsMs.toFixed(2)}  NATIVE ${s.nativeMs.toFixed(2)}  F THROWS`, 'green'], ...switches.lines().map((l) => [l.slice(0, 65), 'yellow'])] });
  }
  input.consume();
  renderer.render(scene, camera);
});
