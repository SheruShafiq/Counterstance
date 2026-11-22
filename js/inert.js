// A renderer that draws nothing and opens no GPU context, for a game that is never seen: the solo partner's hidden game (?bot=1,
// js/bot.js; index.html puts it in that frame's THREE before the game's scripts run), and on ?gpu=1 any code that still makes a WebGL
// renderer of its own (js/webgpu/boot.js). Its WebGL context had cost the player's page a 1.7 s freeze while the WebGPU renderer was
// compiling, and its shaders 0.6 s more (measured 2026-11-22), for pictures no one sees.
const inert = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : inert()), apply: () => inert(), construct: () => inert(), set: () => true });

export class InertRenderer {
  constructor(o = {}) {
    if (InertRenderer.made) InertRenderer.made(o);
    this.domElement = o.canvas || document.createElement('canvas'); this.capabilities = { isWebGL2: true, maxTextureSize: 8192, getMaxAnisotropy: () => 1, precision: 'highp' };
    this.info = { autoReset: true, reset() {}, render: { calls: 0, triangles: 0, frame: 0 }, memory: { geometries: 0, textures: 0 }, programs: [] };
    this.shadowMap = {}; this.toneMappingExposure = 1; this.outputColorSpace = 'srgb'; this.toneMapping = 0; this.xr = { enabled: false, isPresenting: false };
    return new Proxy(this, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' && /^(get|set|render|compile|clear|init|dispose|read|copy|reset)/.test(k) ? () => inert() : undefined) });
  }
  getPixelRatio() { return 1; }
  getSize(v) { return v ? v.set(this.domElement.width, this.domElement.height) : { x: 0, y: 0, width: 0, height: 0 }; }
  getDrawingBufferSize(v) { return this.getSize(v); }
}
