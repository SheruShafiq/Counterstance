// The game drawn by our engine core in place of three.js's renderer, browser and native alike: the renderer the game holds (R.renderer),
// the bridge (engine/core/js/three-bridge.js) with what the game asks of a three.js renderer answered, and WGPU's renderer, post and
// frame (js/webgpu/boot.js) taken over. engine/live/hook.js puts it on the WebAssembly core in the game's page; engine/game/main.js on
// the native core. What the bridge cannot read from three.js (the game's own shader graphs) the adapter turns into numbers (adapter.js).
import { CoreRenderer } from '../core/js/three-bridge.js';
import { adapt } from './adapter.js';

export class LiveRenderer extends CoreRenderer {
  // core: the core's calls (the native core's global `core`, or the WebAssembly one's, hook.js); start(canvas): the core started on
  // the game's canvas, resolving to the adapter's name; draw(): the frame drawn (the native core draws by itself after each frame)
  constructor(canvas, T, core, { start = async () => '', draw = () => {}, resize = () => {} } = {}) {
    super(T, core);
    this.T = T; this.startCore = start; this.drawCore = draw; this.resizeCore = resize; this.started = false;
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
    this.canvas.width = this.size[0]; this.canvas.height = this.size[1];
    const name = await this.startCore(this.canvas);
    this.started = true;
    return name;
  }
  setPixelRatio(r) { this.pixelRatio = r; }
  getPixelRatio() { return this.pixelRatio; }
  setSize(w, h) {
    const W = Math.max(1, Math.round(w * this.pixelRatio)), H = Math.max(1, Math.round(h * this.pixelRatio));
    this.size = [W, H]; this.css = [w, h];
    if (this.started) { this.canvas.width = W; this.canvas.height = H; this.resizeCore(W, H); }
  }
  getSize(v) { const [w, h] = this.css || this.size; return v ? v.set(w, h) : { x: w, y: h, width: w, height: h }; }
  getDrawingBufferSize(v) { const [w, h] = this.size; return v ? v.set(w, h) : { x: w, y: h, width: w, height: h }; }
  compile() {}
  compileAsync() { return Promise.resolve(); }
  clear() {}
  initTexture() {}
  dispose() {}
  getContext() { return { getExtension: () => null, getParameter: () => '', finish() {} }; }
  draw() { if (this.started) this.drawCore(); }
}

// W: the game's WGPU; makeRenderer(canvas): a LiveRenderer on the core; style: the core's stylized features (adapter.js DEMO_STYLE) or null
export function takeOver(W, { Light, Show, makeRenderer, style = null }) {
  W.renderer = function (canvas) {
    const r = makeRenderer(canvas);
    adapt(r, { Light, Show, style });
    if (style) r.grade = style.grade;
    this.r = r;
    r.start().then((adapter) => { this.ready = true; this.backend = 'cs-core'; console.log('[core] the game on our engine core (' + adapter + ')'); },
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
  // the shader burn's stages (js/gfx.js): nothing to warm, for the same reason; it still yields to a frame between stages
  W.warmChunks = async function (R, alive = () => true, next = () => new Promise((r) => setTimeout(r, 0))) { if (alive()) await next(); return 0; };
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
}
