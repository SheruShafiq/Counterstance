// Proof A6: the test page. Vee, a floor and a post to hit. It plays the clips the move tool bakes (clips/<name>.glb and
// clips/<name>.json) and nothing else: no pose here is written by hand. Clips face +X; the page turns her to where she goes.
// URL switches for checking: ?view=side|front (a fixed camera beside or ahead of her), ?play=<clip> (loop one clip on the spot).
import * as THREE from 'three';
import { GLTFLoader } from './lib/loaders/GLTFLoader.js';

const HELD = 24;                                                     // held-frames mode steps at the films' rate
const CLIPS = ['idle', 'run', 'slash1', 'slash2', 'backstep'];
const Q = new URLSearchParams(location.search);
const TUNE = { camDist: 4.2, camSide: 0.55, camAim: 1.35, fov: 58, turn: 14, accel: 40, reach: 2.4, hitstop: 0.07, lunge: 0.5, runSpeed: 4.4 };

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x4a3d38);
scene.fog = new THREE.Fog(0x4a3d38, 18, 60);
const camera = new THREE.PerspectiveCamera(TUNE.fov, innerWidth / innerHeight, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xfff0e0, 0x3a2c28, 1.1));
const sun = new THREE.DirectionalLight(0xffe6cc, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 });
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0xbfd4ff, 1.6);             // from ahead of her, so the black suit has an edge
scene.add(rim, rim.target);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x8a6f62, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const grid = new THREE.GridHelper(400, 200, 0x5c4a42, 0x7a6257);     // two-metre squares, so travel can be read
grid.position.y = 0.002;
scene.add(grid);

// the post: something to hit
const post = new THREE.Group();
const postMat = new THREE.MeshStandardMaterial({ color: 0x9c1414, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0 });
const postBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.15, 6, 16), postMat);
postBody.position.y = 0.82;
postBody.castShadow = true;
post.add(postBody);
post.position.set(4, 0, 0);
scene.add(post);
const postState = { lean: 0, vel: 0, dir: new THREE.Vector3(1, 0, 0), flash: 0 };

const hero = new THREE.Group();                                      // where she is and which way she faces (yaw about Y)
scene.add(hero);
const S = { yaw: 0, vel: new THREE.Vector3(), state: 'idle', t: 0, buffered: null, hitDone: false, stepped: false, hitstop: 0, shake: 0,
            camYaw: 0, camPitch: 0.2, move: new THREE.Vector3() };

// --- loading ---------------------------------------------------------------------------------------------------------------
const loader = new GLTFLoader();
const load = (url) => new Promise((ok, no) => loader.load(url, ok, undefined, no));
const meta = {}, actions = {};
let mixer;
const skinned = [];

function tidy(clip, name) {                                          // start at zero; keep turns, and only the hips' place
  const t0 = Math.min(...clip.tracks.map((t) => t.times[0]));
  clip.tracks = clip.tracks.filter((t) => t.name.endsWith('.quaternion') || t.name === 'pelvis.position');
  const done = new Set();                                            // tracks share one array of times: shift each array once
  for (const t of clip.tracks) { if (done.has(t.times)) continue; done.add(t.times); for (let i = 0; i < t.times.length; i++) t.times[i] -= t0; }
  clip.name = name;
  clip.resetDuration();
  return clip;
}

const strokes = {};                                                  // per clip: the white stroke's shapes, one per frame it shows
function buildStroke(name, st) {
  const P = (v) => new THREE.Vector3(v[0], v[2], -v[1]);             // Blender (x, y, z up) to here (x, y up, z)
  const tip = st.tip.map(P), inner = st.inner.map(P), N = tip.length - 1;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false });
  const shape = (u0, u1, width) => {
    const k0 = Math.round(u0 * N), k1 = Math.round(u1 * N), pos = [], idx = [];
    for (let k = k0; k <= k1; k++) {
      const v = (k - k0) / Math.max(1, k1 - k0), w = Math.pow(Math.sin(Math.PI * v), 0.6) * (1 - 0.3 * v) * width;
      const a = tip[k], b = tip[k].clone().lerp(inner[k], w);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    for (let k = 0; k < pos.length / 6 - 1; k++) idx.push(2 * k, 2 * k + 1, 2 * k + 3, 2 * k, 2 * k + 3, 2 * k + 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat);
    m.visible = false;
    m.frustumCulled = false;
    hero.add(m);
    return m;
  };
  strokes[name] = { frame: st.frame, shapes: [shape(0, 0.5, 1), shape(0, 1, 1), shape(0.35, 1, 0.7), shape(0.6, 1, 0.42), shape(0.8, 1, 0.18)] };
}

async function boot() {
  const model = await load('./vee.glb');
  model.scene.traverse((o) => {
    if (o.isSkinnedMesh) skinned.push(o);
    if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) o.material.envMapIntensity = 0.4; }
  });
  hero.add(model.scene);
  mixer = new THREE.AnimationMixer(model.scene);
  for (const name of CLIPS) {
    const [g, m] = await Promise.all([load(`./clips/${name}.glb`), fetch(`./clips/${name}.json`).then((r) => r.json())]);
    meta[name] = m;
    const a = mixer.clipAction(tidy(g.animations[0], name));
    a.play();
    a.setEffectiveTimeScale(0);
    a.setEffectiveWeight(0);
    actions[name] = a;
    if (m.stroke) buildStroke(name, m.stroke);
  }
  document.getElementById('load').remove();
  enter(Q.get('play') || 'idle', 0);
  renderer.setAnimationLoop(frame);
}

// --- playing clips: one current, one fading out ----------------------------------------------------------------------------------
const anim = { cur: null, curT: 0, prev: null, prevT: 0, fade: 0, fadeDur: 0 };
function enter(name, fade) {
  if (anim.cur) { anim.prev = anim.cur; anim.prevT = anim.curT; }
  anim.cur = name; anim.curT = 0; anim.fade = 0; anim.fadeDur = fade;
  S.state = name; S.t = 0; S.hitDone = false; S.buffered = null;
}
const frameOf = (name, t) => Math.floor(t * meta[name].fps + 1e-4) + 1;        // the clip's frame, counting from 1 as the move files do
const timeOfMark = (name, mark, plus = 0) => (meta[name].marks[mark] - 1) / meta[name].fps + plus;
function pose(dt) {
  anim.fade += dt;
  const w = anim.prev && anim.fadeDur > 0 ? Math.min(1, anim.fade / anim.fadeDur) : 1;
  for (const n in actions) actions[n].setEffectiveWeight(0);
  const m = meta[anim.cur], dur = (m.frames - 1) / m.fps;
  let t = m.loop ? anim.curT % dur : Math.min(anim.curT, dur);
  if (S.stepped && !m.loop) t = Math.floor(t * HELD + 1e-4) / HELD;    // held frames: a pose stays until the next one, as drawn
  actions[anim.cur].time = t;
  actions[anim.cur].setEffectiveWeight(w);
  if (w < 1) { actions[anim.prev].time = anim.prevT; actions[anim.prev].setEffectiveWeight(1 - w); } else anim.prev = null;
  mixer.update(0);
  for (const n in strokes) strokes[n].shapes.forEach((s) => (s.visible = false));
  const st = strokes[anim.cur];
  if (st) {                                                           // the stroke: five shapes, a film frame (1/24 s) each, from the hit
    const k = Math.floor((anim.curT - (st.frame - 1) / meta[anim.cur].fps) * HELD + 1e-4);
    if (k >= 0 && k < st.shapes.length) st.shapes[k].visible = true;
  }
}

// --- input -----------------------------------------------------------------------------------------------------------------
const keys = new Set(), pressed = new Set();
addEventListener('keydown', (e) => { if (!e.repeat) pressed.add(e.code); keys.add(e.code); });
addEventListener('keyup', (e) => keys.delete(e.code));
// The mouse: grabbed where the browser allows it (left button cuts, moving looks). Where it does not (the app's own pane),
// hold the right button and drag to look; the left button still cuts.
let dragging = false;
const locked = () => document.pointerLockElement === renderer.domElement;
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button === 2) { dragging = true; return; }
  if (e.button !== 0) return;
  if (locked() || S.noLock) pressed.add('Attack');
  else Promise.resolve(renderer.domElement.requestPointerLock?.()).then(() => { if (!locked()) S.noLock = true; }).catch(() => { S.noLock = true; pressed.add('Attack'); });
});
addEventListener('mouseup', (e) => { if (e.button === 2) dragging = false; });
addEventListener('mousemove', (e) => {
  if (!locked() && !dragging) return;
  S.camYaw -= e.movementX * 0.0026;
  S.camPitch = Math.min(1.2, Math.max(-0.3, S.camPitch + e.movementY * 0.0022));
});
const padWas = {};
function readInput(dt) {
  let x = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), y = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
  let attack = pressed.has('Attack') || pressed.has('KeyJ'), back = pressed.has('ShiftLeft') || pressed.has('ShiftRight');
  const look = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);          // the arrow keys also turn the camera
  S.camYaw -= look * 2.4 * dt;
  S.camPitch = Math.min(1.2, Math.max(-0.3, S.camPitch + ((keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)) * 1.4 * dt));
  const pad = navigator.getGamepads?.().find((p) => p);
  if (pad) {
    const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v);
    x += dz(pad.axes[0]); y -= dz(pad.axes[1]);
    S.camYaw -= dz(pad.axes[2]) * 2.6 * dt;
    S.camPitch = Math.min(1.2, Math.max(-0.3, S.camPitch + dz(pad.axes[3]) * 1.8 * dt));
    const edge = (i) => { const d = pad.buttons[i]?.pressed, e = d && !padWas[i]; padWas[i] = d; return e; };
    attack = edge(2) || attack; back = edge(7) || back;
  }
  if (pressed.has('KeyT')) S.stepped = !S.stepped;
  if (pressed.has('KeyR')) { hero.position.set(0, 0, 0); S.yaw = 0; S.camYaw = 0; S.vel.set(0, 0, 0); enter('idle', 0.1); }
  pressed.clear();
  const f = new THREE.Vector3(Math.cos(S.camYaw), 0, -Math.sin(S.camYaw)), r = new THREE.Vector3(Math.sin(S.camYaw), 0, Math.cos(S.camYaw));
  S.move.copy(f).multiplyScalar(y).addScaledVector(r, x);
  if (S.move.lengthSq() > 1) S.move.normalize();
  return { attack, back };
}

// --- the game ------------------------------------------------------------------------------------------------------------------
const fwd = () => new THREE.Vector3(Math.cos(S.yaw), 0, -Math.sin(S.yaw));
function turnTo(dir, rate, dt) {
  const want = Math.atan2(-dir.z, dir.x);
  let d = want - S.yaw;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  S.yaw += Math.sign(d) * Math.min(Math.abs(d), rate * dt);
}
function startCut(name) {
  const toPost = post.position.clone().sub(hero.position).setY(0);    // a cut faces the post when it is close, else where she is pushed
  if (toPost.length() < 4.5) S.yaw = Math.atan2(-toPost.z, toPost.x);
  else if (S.move.lengthSq() > 0.04) S.yaw = Math.atan2(-S.move.z, S.move.x);
  enter(name, 0.04);
}
function hit() {
  const to = post.position.clone().sub(hero.position).setY(0), d = to.length();
  if (d > TUNE.reach || to.normalize().dot(fwd()) < 0.3) return;
  S.hitstop = TUNE.hitstop; S.shake = 0.12;
  postState.vel = 5; postState.flash = 1; postState.dir.copy(to);
}
function update(dt, input) {
  const m = meta[S.state];
  S.t += dt;
  anim.curT += dt * (S.state === 'run' ? Math.min(1.6, Math.max(0.5, S.vel.length() / meta.run.play.speed)) : 1);   // the run's legs keep pace with the ground
  const moving = S.move.lengthSq() > 0.04, speed = TUNE.runSpeed;
  if (S.state === 'idle' || S.state === 'run') {
    if (input.attack) return startCut('slash1');
    if (input.back) return enter('backstep', 0.03);
    if (moving) {
      turnTo(S.move, TUNE.turn, dt);
      S.vel.lerp(fwd().multiplyScalar(speed * Math.min(1, S.move.length())), Math.min(1, TUNE.accel * dt / speed));
      if (S.state === 'idle') enter('run', 0.12);
    } else {
      S.vel.multiplyScalar(Math.max(0, 1 - 14 * dt));
      if (S.state === 'run') enter('idle', 0.16);
    }
  } else if (S.state === 'slash1' || S.state === 'slash2') {
    if (input.attack) S.buffered = 'cut';
    if (input.back) S.buffered = 'back';
    const tHit = timeOfMark(S.state, 'hit'), tCancel = timeOfMark(S.state, 'arrive', m.play.cancel_after_arrive ?? 0.08), tRec = timeOfMark(S.state, 'recover');
    const gap = post.position.clone().sub(hero.position).setY(0).length();
    S.vel.copy(fwd()).multiplyScalar(S.t < tHit && (gap > 1.5 || gap > 4.5) ? TUNE.lunge / Math.max(tHit, 0.05) : 0);   // a short step in before the cut lands, never into the post
    if (!S.hitDone && S.t >= tHit) { S.hitDone = true; hit(); }
    if (S.t >= tCancel && S.buffered === 'cut') return startCut(S.state === 'slash1' ? 'slash2' : 'slash1');
    if (S.t >= tCancel && S.buffered === 'back') return enter('backstep', 0.03);
    if (S.t >= tRec && moving) return enter('run', 0.12);
    if (S.t >= (m.frames - 1) / m.fps) return enter('idle', 0.08);
  } else if (S.state === 'backstep') {
    if (input.attack) S.buffered = 'cut';
    const t0 = timeOfMark('backstep', 'go'), u = S.t - t0 - m.play.burst;       // a burst, then a glide that dies away
    const k = S.t < t0 ? 0 : u < 0 ? 1 : Math.max(0, 1 - u / m.play.glide) ** 2;
    S.vel.copy(fwd()).multiplyScalar(m.play.speed * k);
    if (k > 0.05 && Math.random() < 0.6) puff(hero.position.clone().addScaledVector(fwd(), 0.25), 0.5 + k);
    if (S.t >= timeOfMark('backstep', 'recover') && S.buffered === 'cut') return startCut('slash1');
    if (S.t >= timeOfMark('backstep', 'recover') && moving) return enter('run', 0.12);
    if (S.t >= (m.frames - 1) / m.fps) return enter('idle', 0.08);
  }
  hero.position.addScaledVector(S.vel, dt);
}

// dust: flat discs on the floor that spread and fade (the backstep's slide)
const dust = [];
const dustGeo = new THREE.CircleGeometry(0.5, 20);
function puff(at, size) {
  let d = dust.find((x) => x.life <= 0);
  if (!d) {
    if (dust.length >= 40) return;
    d = { mesh: new THREE.Mesh(dustGeo, new THREE.MeshBasicMaterial({ color: 0xd8c8bc, transparent: true, depthWrite: false })), life: 0 };
    d.mesh.rotation.x = -Math.PI / 2;
    scene.add(d.mesh);
    dust.push(d);
  }
  d.life = 1; d.size = size * (0.5 + Math.random() * 0.5);
  d.mesh.position.set(at.x + (Math.random() - 0.5) * 0.5, 0.01 + Math.random() * 0.01, at.z + (Math.random() - 0.5) * 0.5);
}
function dustStep(dt) {
  for (const d of dust) {
    d.life = Math.max(0, d.life - dt * 2.2);
    d.mesh.visible = d.life > 0;
    d.mesh.scale.setScalar(d.size * (1.6 - d.life));
    d.mesh.material.opacity = 0.35 * d.life;
  }
}
const clock = new THREE.Clock();
const stateEl = document.getElementById('state');
function sheet(name) {                                               // ?sheet=<clip>&n=8&view=side|front|back: n frames of one clip in one picture
  const m = meta[name], n = +(Q.get('n') || (m.loop ? 8 : m.frames)), cols = Math.min(n, +(Q.get('cols') || 8)), rows = Math.ceil(n / cols);
  const w = Math.floor(innerWidth / cols), h = Math.floor(innerHeight / rows), view = Q.get('view') || 'side';
  const eye = { side: [0.1, 1.05, 2.7], front: [2.7, 1.2, 0.4], back: [-2.7, 1.45, 0.8] }[view];
  renderer.setScissorTest(true);
  camera.aspect = w / h; camera.fov = 50; camera.updateProjectionMatrix();
  camera.position.set(...eye); camera.lookAt(0.1, 0.95, 0);
  hero.position.set(0, 0, 0); hero.rotation.y = 0;
  sun.position.set(-6, 12, 5); sun.target.position.set(0, 0, 0); rim.position.set(8, 5, -4);
  anim.cur = name; anim.prev = null;
  for (let i = 0; i < n; i++) {
    anim.curT = (m.loop ? i * (m.frames - 1) / n : i * Math.max(1, Math.floor(m.frames / n))) / m.fps;
    pose(0);
    skinned.forEach((o) => { o.skeleton.frame = -1; });           // the renderer poses a skeleton once a frame: ask again per tile
    const x = (i % cols) * w, y = innerHeight - (Math.floor(i / cols) + 1) * h;
    renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
    renderer.render(scene, camera);
  }
  stateEl.textContent = `${name}: ${n} of ${m.frames} frames, ${view}`;
}
function frame() {
  if (Q.get('sheet')) return sheet(Q.get('sheet'));
  tick(Math.min(clock.getDelta(), 0.05));
}
function tick(dt) {                                                  // one step of the game and one picture (also called by hand when testing)
  const input = readInput(dt);
  if (Q.get('play')) { anim.curT += dt; S.t += dt; if (!meta[S.state].loop && S.t > (meta[S.state].frames + 20) / meta[S.state].fps) enter(S.state, 0); }
  else if (S.hitstop > 0) S.hitstop -= dt;                            // the world holds for a moment when a cut lands
  else update(dt, input);
  hero.rotation.y = S.yaw;
  dustStep(dt);
  pose(S.hitstop > 0 ? 0 : dt);

  postState.vel += (-postState.lean * 180 - postState.vel * 9) * dt;  // the post rocks and comes back
  postState.lean += postState.vel * dt;
  post.rotation.set(0, 0, 0);
  post.rotateOnWorldAxis(new THREE.Vector3(postState.dir.z, 0, -postState.dir.x), postState.lean * 0.25);
  postState.flash = Math.max(0, postState.flash - dt * 7);
  postMat.emissiveIntensity = postState.flash;

  const view = Q.get('view');
  const f = new THREE.Vector3(Math.cos(S.camYaw), 0, -Math.sin(S.camYaw)), r = new THREE.Vector3(Math.sin(S.camYaw), 0, Math.cos(S.camYaw));
  const aim = hero.position.clone().addScaledVector(r, TUNE.camSide).setY(TUNE.camAim);
  if (view === 'side') { camera.position.copy(hero.position).add(new THREE.Vector3(0.3, 1.1, 4.6)); camera.lookAt(hero.position.x + 0.3, 1.0, hero.position.z); }
  else if (view === 'front') { camera.position.copy(hero.position).add(new THREE.Vector3(4.6, 1.3, 0.6)); camera.lookAt(hero.position.x, 1.0, hero.position.z); }
  else {
    camera.position.copy(aim).addScaledVector(f, -TUNE.camDist * Math.cos(S.camPitch)).setY(TUNE.camAim + TUNE.camDist * Math.sin(S.camPitch));
    if (S.shake > 0) { S.shake -= dt; camera.position.x += (Math.random() - 0.5) * 0.06; camera.position.y += (Math.random() - 0.5) * 0.06; }
    camera.lookAt(aim);
  }
  sun.position.copy(hero.position).add(new THREE.Vector3(-6, 12, 5));
  sun.target.position.copy(hero.position);
  rim.position.copy(hero.position).add(new THREE.Vector3(8, 5, -4));
  rim.target.position.copy(hero.position);
  renderer.render(scene, camera);
  stateEl.textContent = `${S.state}  frame ${Math.min(frameOf(S.state, anim.curT), meta[S.state].frames)}/${meta[S.state].frames}\n${S.stepped ? '24-frame look' : 'smooth'}  ${S.vel.length().toFixed(1)} m/s`;
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
window.__game = { S, anim, meta, hero, post, enter, pressed, keys, pose, actions, tick, get mixer() { return mixer; } };
boot().catch((e) => { document.getElementById('load').textContent = 'Could not load: ' + e.message; console.error(e); });
