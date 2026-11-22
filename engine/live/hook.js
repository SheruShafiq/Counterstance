// The game, played, drawn by our engine core (the browser build: WebAssembly on the browser's WebGPU) in place of three.js's
// renderer. engine/live/serve.mjs puts this one script into the game's page, only for ?core=1 (with ?gpu=1: the game's three r187
// path, whose renderer, post chain and frame all go through one object, WGPU in js/webgpu/boot.js). It changes no file of the game:
// it takes WGPU's renderer, post and frame, and the game's scene graph is read each frame by the same bridge the native core uses
// (engine/core/js/three-bridge.js). What the bridge cannot read from three.js (the game's own shader graphs) the adapter turns into
// numbers (engine/live/adapter.js). The game's menus, HUD, sound and input are the browser's, as ever.
//   node engine/live/serve.mjs   then   http://localhost:8790/?gpu=1&core=1
import * as T from 'three/webgpu';
import { WGPU } from '/js/webgpu/boot.js';
import { Light } from '/js/webgpu/light.js';
import { Show } from '/js/webgpu/show.js';
import { CoreRenderer } from '/engine/core/js/three-bridge.js';
import init, { Core } from '/engine/core/pkg/cscore.js';
import { adapt, DEMO_STYLE } from './adapter.js';
const STYLE = /[?&]style=1/.test(location.search) ? DEMO_STYLE : null; // (?style=1: the core's stylized features on the game)

const empty = new Float32Array(0);

// The renderer the game holds (R.renderer): the bridge, with what the game asks of a three.js renderer answered (sizes, compile,
// info, a stand-in context), and the core underneath once it has started.
class LiveRenderer extends CoreRenderer {
  constructor(canvas) {
    const live = { wasm: null };
    const core = {
      createMesh: (p, n, uv, idx) => live.wasm.create_mesh(p, n || empty, uv || empty, idx ? (idx instanceof Uint32Array ? idx : Uint32Array.from(idx)) : new Uint32Array(0)),
      createMaterial: (p) => live.wasm.create_material(p),
      updateMaterial: (id, p) => live.wasm.update_material(id, p),
      createTexture: (w, h, data, srgb) => live.wasm.create_texture(w, h, data instanceof Uint8Array ? data : new Uint8Array(data.buffer, data.byteOffset, data.byteLength), !!srgb),
      updateTexture: (id, data) => live.wasm.update_texture(id, data instanceof Uint8Array ? data : new Uint8Array(data.buffer, data.byteOffset, data.byteLength)),
      createSkinnedMesh: (p, n, uv, idx, si, sw) => live.wasm.create_skinned_mesh(p, n || empty, uv || empty, idx ? (idx instanceof Uint32Array ? idx : Uint32Array.from(idx)) : new Uint32Array(0), si, sw),
      updateSkin: (id, bones) => live.wasm.update_skin(id, bones),
      // physics (engine/core/js/physics.js uses these): the same calls as the native core's
      physicsCreateBody: (d) => live.wasm.physics_create_body(d),
      physicsCreateMeshBody: (p, idx, fr) => live.wasm.physics_create_mesh_body(p, idx, fr),
      physicsCreateJoint: (d) => live.wasm.physics_create_joint(d),
      physicsDriveJoint: (id, t, k, c) => live.wasm.physics_drive_joint(id, t, k, c),
      physicsApplyImpulse: (id, i, p) => live.wasm.physics_apply_impulse(id, i, p),
      physicsSetKinematic: (id, p) => live.wasm.physics_set_kinematic(id, p),
      physicsSetPose: (id, p) => live.wasm.physics_set_pose(id, p),
      physicsSetGravity: (g) => live.wasm.physics_set_gravity(g),
      physicsRemoveBody: (id) => live.wasm.physics_remove_body(id),
      physicsStep: (dt) => live.wasm.physics_step(dt),
      physicsPoses: () => live.wasm.physics_poses().buffer,
      submit: (block, n) => live.wasm.submit(block, n),
      submitLights: (block, n) => live.wasm.submit_lights(block, n),
      setFrameCallback: () => {},
    };
    super(T, core);
    this.live = live;
    this.domElement = canvas;
    this.canvas = canvas;
    this.info = { autoReset: true, reset() {}, render: { calls: 0, triangles: 0, frame: 0 }, memory: { geometries: 0, textures: 0 }, programs: [] };
    this.capabilities = { isWebGL2: true, maxTextureSize: 8192, getMaxAnisotropy: () => 1, precision: 'highp' };
    this.shadowMap = { enabled: true, type: T.PCFSoftShadowMap };
    this.localClippingEnabled = false;
    this.xr = { enabled: false, isPresenting: false };
    this.autoClear = true;
    this.size = [canvas.width || 1280, canvas.height || 720];
    this.clearColor = new T.Color(0, 0, 0); this.clearAlpha = 1;
    // Anything else a three.js renderer has that the game asks for answers harmlessly (as js/inert.js does). The renderer's own
    // methods are bound to it, so its work inside them never goes through the stand-in (every property read there would).
    for (let o = Object.getPrototypeOf(this); o && o !== Object.prototype; o = Object.getPrototypeOf(o)) {
      for (const k of Object.getOwnPropertyNames(o)) { if (k !== 'constructor' && typeof this[k] === 'function' && !Object.prototype.hasOwnProperty.call(this, k)) this[k] = this[k].bind(this); }
    }
    return new Proxy(this, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' && /^(get|set|render|compile|clear|init|dispose|read|copy|reset|has)/.test(k) ? () => undefined : undefined) });
  }
  getClearColor(c) { return c ? c.copy(this.clearColor) : this.clearColor; }
  getClearAlpha() { return this.clearAlpha; }
  setClearColor(c, a = 1) { this.clearColor.set(c); this.clearAlpha = a; }
  setClearAlpha(a) { this.clearAlpha = a; }
  async start() {
    await init();
    this.canvas.width = this.size[0]; this.canvas.height = this.size[1];
    this.live.wasm = await Core.create(this.canvas);
    return this.live.wasm.adapter();
  }
  setPixelRatio(r) { this.pixelRatio = r; }
  getPixelRatio() { return this.pixelRatio; }
  setSize(w, h) {
    const W = Math.max(1, Math.round(w * this.pixelRatio)), H = Math.max(1, Math.round(h * this.pixelRatio));
    this.size = [W, H]; this.css = [w, h];
    if (this.live.wasm) { this.canvas.width = W; this.canvas.height = H; this.live.wasm.resize(W, H); }
  }
  getSize(v) { const [w, h] = this.css || this.size; return v ? v.set(w, h) : { x: w, y: h, width: w, height: h }; }
  getDrawingBufferSize(v) { const [w, h] = this.size; return v ? v.set(w, h) : { x: w, y: h, width: w, height: h }; }
  compile() {}
  compileAsync() { return Promise.resolve(); }
  clear() {}
  initTexture() {}
  dispose() {}
  getContext() { return { getExtension: () => null, getParameter: () => '', finish() {} }; }
  draw() { if (this.live.wasm) this.live.wasm.render(); }
}

const W = WGPU;
W.renderer = function (canvas) {
  const r = new LiveRenderer(canvas);
  adapt(r, { Light, Show, style: STYLE });
  if (STYLE) r.grade = STYLE.grade;
  this.r = r;
  r.start().then((adapter) => { this.ready = true; this.backend = 'cs-core'; console.log('[core] the game on our engine core (WebAssembly, ' + adapter + ')'); },
    (e) => console.error('[core] the core did not start', e));
  return r;
};
// The post chain: the core's own (haze, bloom, the game's tone curve). R.post keeps the old effects' uniforms for the game to write;
// R.bloom is the game's handle on the bloom's numbers, here plain ones the bridge reads.
W.post = function (R, PostShader) {
  const clone = (src) => { const out = {}; for (const [k, u] of Object.entries(src || {})) { const v = u && u.value; out[k] = { value: v && v.isTexture ? v : v && typeof v.clone === 'function' ? v.clone() : v }; } return out; };
  R.post = { uniforms: clone(PostShader.uniforms), enabled: true }; R.composer = null;
  const g = this.glow = { strength: { value: 0.45 }, radius: { value: 0.45 }, threshold: { value: 1 } };
  R.bloom = { enabled: true, threshold: 0.86, setSize() {}, get strength() { return g.strength.value; }, set strength(v) { g.strength.value = v; }, get radius() { return g.radius.value; }, set radius(v) { g.radius.value = v; } };
  this.scenePass = {}; // (the game asks for it before it prepares a place: nothing to prepare here)
  // the scene's depth, which the game's haze material samples (light.js haze): the haze is the core's, so any node will do
  this.sceneDepth = { sample: () => window.TSL.float(1) };
};
W.prepare = function () {}; // (the core compiles its few pipelines once, at start)
// the place's light probe is a picture three.js takes of the room; the core lights from the room itself
Light.probe = function () {};
W.frame = function (R) {
  if (!this.ready) return;
  this.frames++;
  Light.frame(R, this); // the show (moving heads, the dance floor, the LED wall), a parry's blackout, exposure, the bloom's threshold
  const r = R.renderer;
  r.bloom = { strength: R.bloom.enabled ? this.glow.strength.value : 0, threshold: this.glow.threshold.value };
  r.haze = r.hazeOf ? r.hazeOf() : null;
  r.room = r.roomOf ? r.roomOf() : null;
  r.render(R.scene, R.camera);
  r.draw();
};
