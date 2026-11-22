// Proof 1's scene: one three.js r187 WebGPU scene that runs unchanged on every host. A host hands it a small object (below)
// and the scene never touches a host's own APIs. That object is the first draft of the shell's platform layer: the browser is
// one implementation of it, each native host another.
//
//   host = {
//     name, THREE,                       the host's own name and the three.js r187 WebGPU module
//     canvas, context?, device?,         a canvas (or a stand-in with width and height), and the GPU pieces if the host made them
//     width, height, pixelRatio,         the drawing size in pixels is width * pixelRatio by height * pixelRatio
//     input,                             lib/input.js, filled by the host from its own events
//     now(),                             a millisecond clock
//     info: {},                          what the host knows about itself (versions, GPU binding, present mode)
//     mode: 'measure' | 'play', seconds, warmup, refreshHz, autoQuit,
//     onResize(fn), save(result), quit()
//   }
//
// The host also makes sure globalThis.requestAnimationFrame exists and presents after each frame if its window needs that:
// three.js drives its own per-frame work from requestAnimationFrame.

import { createPacing } from './lib/pacing.js';
import { createHud } from './lib/hud.js';

export async function run(host) {
  const THREE = host.THREE;
  const { checker, uv, vec2, color, mix, float } = THREE.TSL;
  const mode0 = host.mode || 'measure';
  const warmup = host.warmup ?? 3, seconds = host.seconds ?? 30, refreshHz = host.refreshHz || 0;

  // a host can bring its own renderer (the engine core does); otherwise three.js's WebGPU renderer draws
  const renderer = host.createRenderer ? host.createRenderer() : new THREE.WebGPURenderer({
    canvas: host.canvas, context: host.context, device: host.device,
    antialias: false, alpha: false, powerPreference: 'high-performance',
  });
  await renderer.init();
  renderer.setPixelRatio(host.pixelRatio || 1);
  renderer.setSize(host.width, host.height, false);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = !host.noShadows; // a host that cannot render shadow maps says so, and its result says so
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e14);
  scene.fog = new THREE.Fog(0x0b0e14, 25, 75);

  const camera = new THREE.PerspectiveCamera(60, host.width / host.height, 0.1, 200);
  scene.add(camera);

  // ---- the room: a long hall of pillars, so a turning camera sweeps hard vertical edges across the screen -------------------
  const floorMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.07, metalness: 0.0 }); // polished stone, light enough for bounced light to show; reflections soften with distance
  floorMat.colorNode = mix(color(0x30353f), color(0x7a808c), checker(uv().mul(vec2(30, 60))));
  floorMat.userData.checker = { a: 0x30353f, b: 0x7a808c, scale: [30, 60] }; // the same checker in plain numbers, for renderers without TSL
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 120), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const pillarGeo = new THREE.BoxGeometry(0.8, 5, 0.8);
  const pillarMats = [0x8a6f5a, 0x5a6f8a, 0x6f8a5a].map((c) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.7 }));
  for (let i = 0; i < 30; i++) for (const side of [-1, 1]) {
    const m = new THREE.Mesh(pillarGeo, pillarMats[i % 3]);
    m.position.set(side * 4.2, 2.5, -58 + i * 4); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  }

  // ---- 120 moving things, each its own draw call with its own transform every frame (iteration 6 draws 90 to 190) -----------
  const geos = [new THREE.IcosahedronGeometry(0.42, 3), new THREE.TorusKnotGeometry(0.3, 0.1, 128, 16), new THREE.BoxGeometry(0.55, 0.55, 0.55)];
  const mats = [];
  for (let i = 0; i < 12; i++) mats.push(new THREE.MeshStandardNodeMaterial({ color: new THREE.Color().setHSL(i / 12, 0.6, 0.55), metalness: (i % 3) / 2, roughness: 0.25 + (i % 4) * 0.18 }));
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const movers = [];
  for (let i = 0; i < 120; i++) {
    const m = new THREE.Mesh(geos[i % 3], mats[i % 12]);
    const base = new THREE.Vector3((rnd() - 0.5) * 6, 0.6 + rnd() * 3, -56 + rnd() * 112);
    m.position.copy(base); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    movers.push({ m, base, f: 0.5 + rnd() * 1.5, p: rnd() * 6.28, r: (rnd() - 0.5) * 3 });
  }

  // ---- light: one shadowed sun, a sky, four coloured lamps that travel the hall --------------------------------------------
  scene.add(new THREE.HemisphereLight(0x8090b0, 0x201812, 0.6));
  const sun = new THREE.DirectionalLight(0xfff0dd, 2.2);
  sun.position.set(12, 30, 8); sun.target.position.set(0, 0, 0); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 70, bottom: -70, near: 1, far: 90 });
  sun.shadow.bias = -0.0005;
  sun.userData.sourceAngle = 2; // a hazy sun, four times the real one's width: ray-traced shadows soften with distance
  scene.add(sun, sun.target);
  const lamps = [0xff5040, 0x40a0ff, 0x60ff80, 0xffc040].map((c, i) => {
    const l = new THREE.PointLight(c, 30, 18, 2); l.position.set(0, 3, -40 + i * 26); l.userData.sourceRadius = 0.2; scene.add(l); return l;
  });

  const hud = createHud(THREE, camera);
  hud.resize(host.width * (host.pixelRatio || 1), host.height * (host.pixelRatio || 1), camera.fov);
  host.onResize?.((w, h) => {
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    hud.resize(w * (host.pixelRatio || 1), h * (host.pixelRatio || 1), camera.fov);
  });

  // ---- the camera: on rails while measuring (the same path on every host), free under the player's hands in play ----------
  const look = { yaw: 0, pitch: 0, pos: new THREE.Vector3(0, 1.7, 45) };
  const fwd = new THREE.Vector3(), right = new THREE.Vector3();
  function rails(t) {
    camera.position.set(1.5 * Math.sin(t * 0.7), 1.7 + 0.2 * Math.sin(t * 1.3), 45 * Math.cos((t * 2 * Math.PI) / 40));
    camera.rotation.set(0.1 * Math.sin(t * 0.5), 0.8 * Math.sin(t * 0.9), 0, 'YXZ');
  }
  function fly(dt) {
    const k = host.input, pad = k.pad, msens = 0.0022, speed = (k.keys.has('ShiftLeft') || k.keys.has('ShiftRight') ? 14 : 5) * dt;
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

  // ---- the loop -------------------------------------------------------------------------------------------------------------
  const pacing = createPacing();
  const t0 = host.now();
  let mode = mode0, last = t0, frameNo = 0, result = null, measureStart = -1, lastWork = 0;
  const info = { ...host.info };
  const dev = renderer.backend.device;
  const ai = dev?.adapterInfo || host.adapterInfo || {};
  info.adapter = [ai.vendor, ai.architecture, ai.description || ai.device].filter(Boolean).join(' ') || 'unknown adapter';
  info.compat = !!renderer.backend.compatibilityMode;
  if (host.noShadows) info.present = (info.present || '') + ' NO SHADOWS';
  const W0 = Math.round(host.width * (host.pixelRatio || 1)), H0 = Math.round(host.height * (host.pixelRatio || 1));

  function frame() {
    const now = host.now();
    pacing.frame(now, lastWork, host.lastWaitMs || 0, host.lastNativeMs || 0, host.lastGpuMs || 0); // hosts that know say what the wait, native drawing and GPU took
    host.input.poll?.(); // hosts that poll (the Gamepad API) read their devices here, once a frame
    // a host can hold the scene still at one moment (to compare pictures); frames, jitter and pacing carry on
    const t = host.stillAt ?? (now - t0) / 1000, dt = Math.min(0.1, (now - last) / 1000); last = now; frameNo++;

    if (mode === 'measure') {
      const tm = (now - t0) / 1000; // measuring runs on the real clock, even when the scene is held still
      if (measureStart < 0 && tm >= warmup) { pacing.start(); measureStart = tm; }
      if (measureStart >= 0 && tm - measureStart >= seconds) finish(tm);
      rails(t);
    } else fly(dt);
    if (host.input.keys.has('KeyP') && mode === 'measure') { mode = 'play'; pacing.stop(); look.pos.copy(camera.position); look.yaw = camera.rotation.y; look.pitch = camera.rotation.x; }

    for (const o of movers) {
      o.m.position.y = o.base.y + 0.35 * Math.sin(t * o.f + o.p);
      o.m.rotation.x = o.r * t; o.m.rotation.y = o.r * 0.7 * t; // from the clock, so every host draws the same moment
    }
    lamps.forEach((l, i) => { l.position.z = -50 + ((t * 6 + i * 26) % 100); l.position.x = 2.5 * Math.sin(t + i); });
    hud.moveProbe(t);

    if (frameNo % 4 === 0) hud.draw({ pacing, vsyncMs: refreshHz ? 1000 / refreshHz : 1000 / 60, lines: readout((now - t0) / 1000) }); // the readout's clock is the real one
    host.input.consume();
    renderer.render(scene, camera);
    lastWork = host.now() - now;
  }

  function readout(t) {
    const k = host.input, p = k.pad, live = summariseRecent(pacing, refreshHz);
    const keys = [...k.keys].map((c) => c.replace(/^Key|^Arrow|Left$/g, '')).join(' ').slice(0, 26) || '-';
    const s = result ? result.stats : null;
    const lines = [
      [`PROOF 1  ${host.name}`, 'white'],
      [`${info.js || ''}  ${info.binding || ''}`.slice(0, 64), 'dim'],
      [`${info.adapter}`.slice(0, 64), 'dim'],
      [`${W0}X${H0}  ${info.present || 'PRESENT ?'}  ${info.compat ? 'COMPAT MODE' : 'CORE'}  ${refreshHz ? refreshHz + ' HZ' : ''}`, 'dim'],
      mode === 'measure'
        ? [measureStart < 0 ? `WARMING UP ${(warmup - t).toFixed(1)} S` : `MEASURING ${(t - measureStart).toFixed(1)} / ${seconds} S   P = PLAY`, 'yellow']
        : [result ? `DONE: ${s.fps.toFixed(1)} FPS  MEDIAN ${s.medianMs} MS  MISSED ${s.missed} (${s.missedPct}%)` : 'PLAY: WASD MOUSE PAD  SHIFT FAST', result ? 'green' : 'white'],
      [`NOW ${live.fps.toFixed(1)} FPS  MED ${live.median.toFixed(2)}  MAX ${live.max.toFixed(2)}  JS ${lastWork.toFixed(2)}  WAIT ${(host.lastWaitMs || 0).toFixed(2)}${host.lastNativeMs !== undefined ? '  NATIVE ' + host.lastNativeMs.toFixed(2) : ''}`, live.missed ? 'yellow' : 'green'],
      [`KEYS ${keys}   MOUSE ${k.mouse.buttons ? 'BTN ' + k.mouse.buttons : ''} EV ${k.events.mouse}`, 'white'],
      [p.connected ? `PAD L ${p.lx.toFixed(2)} ${p.ly.toFixed(2)} R ${p.rx.toFixed(2)} ${p.ry.toFixed(2)} T ${p.lt.toFixed(1)} ${p.rt.toFixed(1)}` : 'PAD NONE', p.connected ? 'white' : 'dim'],
    ];
    // what the host is doing (which upscaler, HDR or not), a line each
    for (const s of host.statusLines ? host.statusLines() : host.statusLine ? [host.statusLine()] : []) lines.push([s.slice(0, 64), 'yellow']);
    return lines;
  }

  async function finish(t) {
    if (result) return;
    pacing.stop();
    result = {
      host: host.name, when: new Date().toISOString(), info, size: [W0, H0], refreshHz, warmup, seconds,
      stats: pacing.stats(refreshHz), input: { ...host.input.events }, raw: pacing.raw(),
    };
    mode = 'play'; look.pos.copy(camera.position); look.yaw = camera.rotation.y; look.pitch = camera.rotation.x;
    try { await host.save(result); } catch (e) { console.error('save failed', e); }
    console.log('RESULT ' + JSON.stringify({ host: result.host, ...result.stats }));
    if (host.autoQuit) setTimeout(() => host.quit(), 1500);
    void t;
  }

  renderer.setAnimationLoop(frame);
  return { renderer, scene, camera };
}

function summariseRecent(pacing, refreshHz) {
  const n = pacing.recentCount, rec = pacing.recent, head = pacing.recentHead;
  if (!n) return { fps: 0, median: 0, max: 0, missed: 0 };
  const a = new Float64Array(n); let sum = 0, max = 0, missed = 0; const v = refreshHz ? 1000 / refreshHz : 16.7;
  for (let k = 0; k < n; k++) { const ms = rec[(head - n + k + rec.length) % rec.length]; a[k] = ms; sum += ms; if (ms > max) max = ms; if (ms > 1.5 * v) missed++; }
  a.sort();
  return { fps: 1000 / (sum / n), median: a[n >> 1], max, missed };
}
