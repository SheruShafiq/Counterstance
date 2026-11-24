// The page's 2D canvases and its images, on the native core: HTMLCanvasElement, CanvasRenderingContext2D, CanvasGradient,
// CanvasPattern, ImageData, HTMLImageElement and ImageBitmap as the browsers have them, drawn by Skia inside the core
// (engine/core/src/canvas2d.rs, through C.canvas2d*). The context's state lives in the core; this side keeps what the getters
// give back (as the browser normalises it) and a stack of it for save() and restore(). dom.js puts these in place.

const KEY = { fillStyle: 0, strokeStyle: 1, lineWidth: 2, lineCap: 3, lineJoin: 4, miterLimit: 5, globalAlpha: 6, globalCompositeOperation: 7, shadowBlur: 8, shadowColor: 9, shadowOffsetX: 10, shadowOffsetY: 11, font: 12, textAlign: 13, textBaseline: 14, letterSpacing: 15, filter: 16, imageSmoothingEnabled: 17, lineDashOffset: 18 };
const OP = { save: 0, restore: 1, translate: 2, rotate: 3, scale: 4, transform: 5, setTransform: 6, resetTransform: 7, beginPath: 8, closePath: 9, moveTo: 10, lineTo: 11, quadraticCurveTo: 12, bezierCurveTo: 13, arc: 14, arcTo: 15, ellipse: 16, rect: 17, roundRect: 18, fill: 19, stroke: 20, clip: 21, fillRect: 22, strokeRect: 23, clearRect: 24, reset: 25 };
const DEFAULTS = {
  fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, globalAlpha: 1, globalCompositeOperation: 'source-over',
  shadowBlur: 0, shadowColor: 'rgba(0, 0, 0, 0)', shadowOffsetX: 0, shadowOffsetY: 0, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic',
  letterSpacing: '0px', filter: 'none', imageSmoothingEnabled: true, lineDashOffset: 0,
};
// (kept as given, not drawn differently yet)
const PLAIN = { direction: 'ltr', imageSmoothingQuality: 'low', fontKerning: 'auto', wordSpacing: '0px', textRendering: 'auto', fontStretch: 'normal', fontVariantCaps: 'normal' };

// The numeric drawing calls (paths, fills, rectangles, transforms, save and restore) are queued per canvas and sent in one call
// (core.canvas2dOps): the yard's HUD made ~950 calls into the core a frame. Any other call on a canvas sends its queue first, so the
// order is the page's; one that reads another canvas (drawImage, a pattern) sends every queue; the frame's end sends them all.
const queued = new Map(); // context id -> { d: Float64Array, n }
function queueOp(id, op, ...a) {
  if (!core.canvas2dOps) return core.canvas2dOp(id, op, ...a);
  let q = queued.get(id); if (!q) { q = { d: new Float64Array(512), n: 0 }; queued.set(id, q); }
  const need = q.n + 2 + a.length;
  if (need > q.d.length) { const d = new Float64Array(Math.max(need, q.d.length * 2)); d.set(q.d); q.d = d; }
  const d = q.d; let n = q.n; d[n++] = op; d[n++] = a.length; for (let i = 0; i < a.length; i++) d[n++] = a[i]; q.n = n;
}
function flushCanvas(id) { const q = queued.get(id); if (q && q.n) { core.canvas2dOps(id, q.d.subarray(0, q.n)); q.n = 0; } }
export function flushCanvases() { for (const id of queued.keys()) flushCanvas(id); }
const C = {};
for (const k in core) if (k.startsWith('canvas2d') && typeof core[k] === 'function') {
  C[k] = k === 'canvas2dOp' ? queueOp
    : k === 'canvas2dDrop' ? (id) => { queued.delete(id); return core.canvas2dDrop(id); }
    : k === 'canvas2dDrawImage' || k === 'canvas2dPattern' ? (...a) => { flushCanvases(); return core[k](...a); }
    : k === 'canvas2dCreate' ? (...a) => core.canvas2dCreate(...a)
    : (id, ...a) => { flushCanvas(id); return core[k](id, ...a); };
}

const colors = new Map(); // a CSS colour -> as the canvas gives it back (or null), parsed once
const domError = (name, msg) => { const e = new Error(msg || name); e.name = name; return e; };

// the core's copy of a canvas or an image is let go when the page lets go of it
const dropCanvas = new FinalizationRegistry((id) => C.canvas2dDrop(id));
const dropImage = new FinalizationRegistry((id) => core.imageDrop(id));

export class ImageData {
  constructor(a, b, c) {
    if (a instanceof Uint8ClampedArray) { this.data = a; this.width = b >>> 0; this.height = c !== undefined ? c >>> 0 : (a.length / 4 / this.width) >>> 0; }
    else { this.width = a >>> 0; this.height = b >>> 0; this.data = new Uint8ClampedArray(this.width * this.height * 4); }
    this.colorSpace = 'srgb';
  }
}

export class CanvasGradient {
  constructor(kind, coords) { this.__kind = kind; this.__coords = Float32Array.from(coords); this.__stops = []; this.__version = 0; }
  addColorStop(offset, color) {
    offset = +offset;
    if (!(offset >= 0 && offset <= 1)) throw domError('IndexSizeError', 'The offset is outside 0 to 1.');
    const c = core.colorParse(String(color));
    if (c === null) throw domError('SyntaxError', `'${color}' is not a colour.`);
    // in offset order, stops at the same offset in the order they came
    let i = this.__stops.length;
    while (i > 0 && this.__stops[i - 1][0] > offset) i--;
    this.__stops.splice(i, 0, [offset, c]);
    this.__version++;
  }
}

export class CanvasPattern {
  constructor(kind, id, repeat) { this.__kind = kind; this.__src = id; this.__repeat = repeat; }
  setTransform() {}
}

class TextMetrics {
  constructor(m) {
    this.width = m[0]; this.actualBoundingBoxLeft = m[1]; this.actualBoundingBoxRight = m[2]; this.actualBoundingBoxAscent = m[3]; this.actualBoundingBoxDescent = m[4];
    this.fontBoundingBoxAscent = m[5]; this.fontBoundingBoxDescent = m[6]; this.emHeightAscent = m[7]; this.emHeightDescent = m[8];
    this.hangingBaseline = m[9]; this.alphabeticBaseline = m[10]; this.ideographicBaseline = m[11];
  }
}

const finite = (...a) => a.every((v) => Number.isFinite(v));

export class CanvasRenderingContext2D {
  constructor(canvas, id) {
    this.canvas = canvas;
    this.__id = id;
    this.__reset();
  }
  __reset() { this.__s = { ...DEFAULTS, ...PLAIN }; this.__raw = {}; this.__dash = []; this.__grad = [null, null]; this.__stack = []; }

  // ---- state ----
  save() { this.__stack.push([{ ...this.__s }, this.__dash.slice(), this.__grad.slice(), { ...this.__raw }]); C.canvas2dOp(this.__id, OP.save); }
  restore() { const top = this.__stack.pop(); if (!top) return; [this.__s, this.__dash, this.__grad, this.__raw] = top; C.canvas2dOp(this.__id, OP.restore); }
  reset() { C.canvas2dOp(this.__id, OP.reset); this.__reset(); }
  getContextAttributes() { return { alpha: true, colorSpace: 'srgb', desynchronized: false, willReadFrequently: false }; }
  isContextLost() { return false; }

  // a gradient whose stops changed since it was made the style is sent again before the next draw
  __sync() {
    for (let w = 0; w < 2; w++) { const g = this.__grad[w]; if (g && g.v !== g.g.__version) this.__sendGradient(w, g.g); }
  }
  __sendGradient(which, g) {
    const offsets = Float32Array.from(g.__stops.map((s) => s[0])), colors = g.__stops.map((s) => s[1]);
    C.canvas2dGradient(this.__id, which, g.__kind, g.__coords, offsets, colors);
    this.__grad[which] = { g, v: g.__version };
  }

  // ---- transforms ----
  translate(x, y) { C.canvas2dOp(this.__id, OP.translate, +x, +y); }
  rotate(a) { C.canvas2dOp(this.__id, OP.rotate, +a); }
  scale(x, y) { C.canvas2dOp(this.__id, OP.scale, +x, +y); }
  transform(a, b, c, d, e, f) { C.canvas2dOp(this.__id, OP.transform, +a, +b, +c, +d, +e, +f); }
  setTransform(a, b, c, d, e, f) {
    if (a === undefined) return this.resetTransform();
    if (typeof a === 'object') { const m = a; return C.canvas2dOp(this.__id, OP.setTransform, m.a ?? m.m11 ?? 1, m.b ?? m.m12 ?? 0, m.c ?? m.m21 ?? 0, m.d ?? m.m22 ?? 1, m.e ?? m.m41 ?? 0, m.f ?? m.m42 ?? 0); }
    C.canvas2dOp(this.__id, OP.setTransform, +a, +b, +c, +d, +e, +f);
  }
  resetTransform() { C.canvas2dOp(this.__id, OP.resetTransform); }
  getTransform() {
    const [a, b, c, d, e, f] = C.canvas2dTransform(this.__id);
    return { a, b, c, d, e, f, m11: a, m12: b, m21: c, m22: d, m41: e, m42: f, is2D: true, isIdentity: a === 1 && b === 0 && c === 0 && d === 1 && e === 0 && f === 0 };
  }

  // ---- paths ----
  beginPath() { C.canvas2dOp(this.__id, OP.beginPath); }
  closePath() { C.canvas2dOp(this.__id, OP.closePath); }
  moveTo(x, y) { C.canvas2dOp(this.__id, OP.moveTo, +x, +y); }
  lineTo(x, y) { C.canvas2dOp(this.__id, OP.lineTo, +x, +y); }
  quadraticCurveTo(cx, cy, x, y) { C.canvas2dOp(this.__id, OP.quadraticCurveTo, +cx, +cy, +x, +y); }
  bezierCurveTo(a, b, c, d, e, f) { C.canvas2dOp(this.__id, OP.bezierCurveTo, +a, +b, +c, +d, +e, +f); }
  arc(x, y, r, s, e, ccw = false) { if (+r < 0) throw domError('IndexSizeError', 'The radius is negative.'); C.canvas2dOp(this.__id, OP.arc, +x, +y, +r, +s, +e, ccw ? 1 : 0); }
  arcTo(x1, y1, x2, y2, r) { if (+r < 0) throw domError('IndexSizeError', 'The radius is negative.'); C.canvas2dOp(this.__id, OP.arcTo, +x1, +y1, +x2, +y2, +r); }
  ellipse(x, y, rx, ry, rot, s, e, ccw = false) { if (+rx < 0 || +ry < 0) throw domError('IndexSizeError', 'A radius is negative.'); C.canvas2dOp(this.__id, OP.ellipse, +x, +y, +rx, +ry, +rot, +s, +e, ccw ? 1 : 0); }
  rect(x, y, w, h) { C.canvas2dOp(this.__id, OP.rect, +x, +y, +w, +h); }
  roundRect(x, y, w, h, radii = 0) {
    const list = Array.isArray(radii) ? radii : [radii];
    if (list.length < 1 || list.length > 4) throw new RangeError('roundRect takes 1 to 4 radii.');
    const pts = list.map((r) => (typeof r === 'object' && r !== null ? [+(r.x ?? 0), +(r.y ?? 0)] : [+r, +r]));
    if (pts.some(([a, b]) => a < 0 || b < 0)) throw new RangeError('A radius is negative.');
    const [tl, tr, br, bl] = pts.length === 1 ? [pts[0], pts[0], pts[0], pts[0]] : pts.length === 2 ? [pts[0], pts[1], pts[0], pts[1]] : pts.length === 3 ? [pts[0], pts[1], pts[2], pts[1]] : pts;
    C.canvas2dOp(this.__id, OP.roundRect, +x, +y, +w, +h, tl[0], tl[1], tr[0], tr[1], br[0], br[1], bl[0], bl[1]);
  }
  fill(a, b) { this.__sync(); C.canvas2dOp(this.__id, OP.fill, (typeof a === 'string' ? a : b) === 'evenodd' ? 1 : 0); }
  stroke() { this.__sync(); C.canvas2dOp(this.__id, OP.stroke); }
  clip(a, b) { C.canvas2dOp(this.__id, OP.clip, (typeof a === 'string' ? a : b) === 'evenodd' ? 1 : 0); }
  isPointInPath() { return false; }
  isPointInStroke() { return false; }
  drawFocusIfNeeded() {}
  scrollPathIntoView() {}

  // ---- rectangles ----
  fillRect(x, y, w, h) { this.__sync(); C.canvas2dOp(this.__id, OP.fillRect, +x, +y, +w, +h); }
  strokeRect(x, y, w, h) { this.__sync(); C.canvas2dOp(this.__id, OP.strokeRect, +x, +y, +w, +h); }
  clearRect(x, y, w, h) { C.canvas2dOp(this.__id, OP.clearRect, +x, +y, +w, +h); }

  // ---- lines ----
  setLineDash(list) {
    const d = Array.from(list || [], Number);
    if (d.some((v) => !Number.isFinite(v) || v < 0)) return;
    this.__dash = d.length % 2 ? d.concat(d) : d;
    C.canvas2dDash(this.__id, Float32Array.from(d));
  }
  getLineDash() { return this.__dash.slice(); }

  // ---- text ----
  fillText(text, x, y, maxWidth) { this.__sync(); C.canvas2dText(this.__id, true, String(text), +x, +y, maxWidth === undefined ? undefined : +maxWidth); }
  strokeText(text, x, y, maxWidth) { this.__sync(); C.canvas2dText(this.__id, false, String(text), +x, +y, maxWidth === undefined ? undefined : +maxWidth); }
  measureText(text) { return new TextMetrics(C.canvas2dMeasure(this.__id, String(text))); }

  // ---- styles ----
  createLinearGradient(x0, y0, x1, y1) { return new CanvasGradient(0, [+x0, +y0, +x1, +y1]); }
  createRadialGradient(x0, y0, r0, x1, y1, r1) { if (+r0 < 0 || +r1 < 0) throw domError('IndexSizeError', 'A radius is negative.'); return new CanvasGradient(1, [+x0, +y0, +r0, +x1, +y1, +r1]); }
  createConicGradient(a, x, y) { return new CanvasGradient(2, [+a, +x, +y]); }
  createPattern(image, repetition) {
    const src = sourceOf(image);
    if (!src) return null;
    const rep = { '': 0, repeat: 0, 'repeat-x': 1, 'repeat-y': 2, 'no-repeat': 3 }[repetition === null || repetition === undefined ? '' : String(repetition)];
    if (rep === undefined) throw domError('SyntaxError', `'${repetition}' is not a repetition.`);
    return new CanvasPattern(src.kind, src.id, rep);
  }

  // ---- images ----
  drawImage(image, ...a) {
    const src = sourceOf(image);
    if (!src || !src.w || !src.h) return;
    let r;
    if (a.length === 2) r = [0, 0, src.w, src.h, +a[0], +a[1], src.w, src.h];
    else if (a.length === 4) r = [0, 0, src.w, src.h, +a[0], +a[1], +a[2], +a[3]];
    else if (a.length === 8) r = a.map(Number);
    else throw new TypeError('drawImage takes 3, 5 or 9 arguments.');
    C.canvas2dDrawImage(this.__id, src.kind, src.id, ...r);
  }
  createImageData(a, b) {
    if (a instanceof ImageData) return new ImageData(a.width, a.height);
    const w = Math.abs(a | 0), h = Math.abs(b | 0);
    if (!w || !h) throw domError('IndexSizeError', 'The size is zero.');
    return new ImageData(w, h);
  }
  getImageData(x, y, w, h) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    if (!w || !h) throw domError('IndexSizeError', 'The size is zero.');
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    return new ImageData(new Uint8ClampedArray(C.canvas2dGetImageData(this.__id, x, y, w, h)), w, h);
  }
  putImageData(d, dx, dy, x = 0, y = 0, w = d.width, h = d.height) {
    C.canvas2dPutImageData(this.__id, d.data, d.width, d.height, dx | 0, dy | 0, x | 0, y | 0, w | 0, h | 0);
  }
}

// the state's properties: the core takes them (and says if it took them); the getters give back what was taken
for (const [name, k] of Object.entries(KEY)) {
  Object.defineProperty(CanvasRenderingContext2D.prototype, name, {
    configurable: true,
    get() { return this.__s[name]; },
    set(v) {
      // (the same value again, as a HUD sets it every frame: nothing to tell the core)
      if (v === this.__raw[name] && (typeof v !== 'object' || v === null)) return;
      if (name === 'fillStyle' || name === 'strokeStyle') {
        const which = name === 'fillStyle' ? 0 : 1;
        if (v instanceof CanvasGradient) { this.__sendGradient(which, v); this.__s[name] = v; this.__raw[name] = v; return; }
        if (v instanceof CanvasPattern) { if (C.canvas2dPattern(this.__id, which, v.__kind, v.__src, v.__repeat)) { this.__s[name] = v; this.__grad[which] = null; this.__raw[name] = v; } return; }
        const str = String(v);
        let norm = colors.get(str);
        if (norm === undefined) { norm = core.colorParse(str); if (colors.size > 4096) colors.clear(); colors.set(str, norm); }
        if (norm === null) return;
        C.canvas2dSet(this.__id, k, str); this.__s[name] = norm; this.__grad[which] = null; this.__raw[name] = v;
        return;
      }
      this.__raw[name] = v;
      if (name === 'imageSmoothingEnabled') { C.canvas2dSet(this.__id, k, v ? 1 : 0); this.__s[name] = !!v; return; }
      if (typeof DEFAULTS[name] === 'number') { const n = +v; if (C.canvas2dSet(this.__id, k, n)) this.__s[name] = n; return; }
      const s = String(v);
      if (C.canvas2dSet(this.__id, k, s)) this.__s[name] = name === 'shadowColor' ? core.colorParse(s) : s;
    },
  });
}
for (const name of Object.keys(PLAIN)) Object.defineProperty(CanvasRenderingContext2D.prototype, name, { configurable: true, get() { return this.__s[name]; }, set(v) { this.__s[name] = String(v); } });

// What can be drawn: a canvas with a 2D context (kind 0), a decoded image or image bitmap (kind 1); with its size
function sourceOf(x) {
  if (!x) return null;
  if (x.__ctx) return { kind: 0, id: x.__ctx.__id, w: x.width, h: x.height };
  if (x.__img >= 0 && x.__img !== undefined) return { kind: 1, id: x.__img, w: x.naturalWidth ?? x.width, h: x.naturalHeight ?? x.height };
  if (x.__canvas) return sourceOf(x.__canvas); // an image bitmap of a canvas
  return null;
}

const toSize = (v, d) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(n >>> 0, 32767) : d; };

// The element classes, on dom.js's Node. readUrl(url) gives a file's bytes (or undefined); later(fn) runs fn after this task.
export function canvasClasses({ Node, Event, readUrl, later, note, GPUCanvasContext }) {
  class HTMLCanvasElement extends Node {
    constructor() { super('canvas'); this.__w = 300; this.__h = 150; this.__ctx = null; }
    get width() { return this.__w; }
    set width(v) { this.__w = toSize(v, 300); this.__resized(); }
    get height() { return this.__h; }
    set height(v) { this.__h = toSize(v, 150); this.__resized(); }
    __resized() {
      if (this.__ctx) { C.canvas2dResize(this.__ctx.__id, this.__w, this.__h); this.__ctx.__reset(); }
      if (this.__ctx || this.__frame) core.pageCanvas(this.__p, this.__ctx ? this.__ctx.__id : -1, this.__w, this.__h);
    }
    // the canvas the core draws the 3D world into: the page shows the frame through it
    __showFrame() { this.__frame = true; core.pageCanvas(this.__p, -1, this.__w, this.__h); }
    setAttribute(k, v) { super.setAttribute(k, v); if (k === 'width') this.width = v; else if (k === 'height') this.height = v; }
    getContext(kind) {
      if (kind === '2d') {
        if (!this.__ctx) { const id = C.canvas2dCreate(this.__w, this.__h); this.__ctx = new CanvasRenderingContext2D(this, id); dropCanvas.register(this, id); core.pageCanvas(this.__p, id, this.__w, this.__h); }
        return this.__ctx;
      }
      if (kind === 'webgpu' && GPUCanvasContext) return this.__gpu || (this.__gpu = new GPUCanvasContext(this));
      note('canvas ' + kind + ' (no context yet)');
      return null;
    }
    toDataURL() {
      if (!this.__ctx || !this.__w || !this.__h) return 'data:,';
      const b = new Uint8Array(C.canvas2dPng(this.__ctx.__id));
      let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
      return 'data:image/png;base64,' + btoa(s);
    }
    toBlob(cb, type) { later(() => cb(this.__ctx ? new Blob([C.canvas2dPng(this.__ctx.__id)], { type: 'image/png' }) : null)); }
    transferControlToOffscreen() { return this; }
    captureStream() { note('canvas.captureStream'); return null; }
    // its pixels, RGBA as getImageData gives them (a texture of the canvas: engine/core/js/three-bridge.js)
    __rgba() { return this.__ctx ? new Uint8Array(C.canvas2dRead(this.__ctx.__id)) : null; }
  }

  class OffscreenCanvas extends HTMLCanvasElement {
    constructor(w, h) { super(); this.width = w; this.height = h; }
    convertToBlob() { return new Promise((ok) => this.toBlob(ok)); }
    transferToImageBitmap() { return bitmapOfCanvas(this); }
  }

  // an image file's bytes from a URL: a data: URL's own, or the file
  const bytesOf = (url) => {
    const m = /^data:([^,]*?)(;base64)?,(.*)$/s.exec(url);
    if (m) {
      const text = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
      const b = new Uint8Array(text.length); for (let i = 0; i < text.length; i++) b[i] = text.charCodeAt(i) & 255;
      return b;
    }
    return readUrl(url);
  };

  class HTMLImageElement extends Node {
    constructor(w, h) {
      super('img');
      this.__w = w; this.__h = h; this.__img = -1; this.complete = true; this.naturalWidth = 0; this.naturalHeight = 0;
      this.crossOrigin = null; this.decoding = 'auto'; this.loading = 'eager'; this.alt = '';
      this.__waiting = [];
    }
    get width() { return this.__w ?? this.naturalWidth; }
    set width(v) { this.__w = +v; }
    get height() { return this.__h ?? this.naturalHeight; }
    set height(v) { this.__h = +v; }
    get src() { return this._src || ''; }
    set src(v) {
      this._src = String(v); this.complete = false;
      this.attributes.src = this._src; core.pageAttr(this.__p, 'src', this._src); // (the page draws it too, as an <img>)
      const url = this._src;
      later(() => {
        if (url !== this._src) return;
        const bytes = url ? bytesOf(url) : undefined;
        const r = bytes ? core.imageDecode(bytes) : null;
        this.complete = true;
        if (!r) { this.__img = -1; this.naturalWidth = this.naturalHeight = 0; note('image that did not decode: ' + url.slice(0, 80)); this.dispatchEvent(new Event('error')); this.__settle(false); return; }
        if (this.__img >= 0) core.imageDrop(this.__img);
        [this.__img, this.naturalWidth, this.naturalHeight] = r;
        dropImage.register(this, this.__img);
        this.dispatchEvent(new Event('load'));
        this.__settle(true);
      });
    }
    setAttribute(k, v) { super.setAttribute(k, v); if (k === 'src') this.src = v; else if (k === 'width') this.__w = +v; else if (k === 'height') this.__h = +v; }
    __settle(ok) { const w = this.__waiting; this.__waiting = []; w.forEach(([res, rej]) => (ok ? res() : rej(new Error('The image did not decode.')))); }
    decode() { return this.complete ? (this.__img >= 0 ? Promise.resolve() : Promise.reject(new Error('The image did not decode.'))) : new Promise((res, rej) => this.__waiting.push([res, rej])); }
    __rgba() { return this.__img >= 0 ? new Uint8Array(core.imageRead(this.__img)) : null; }
  }

  // ImageBitmap: of an image's bytes (a Blob), an image, a canvas or ImageData
  class ImageBitmap {
    constructor(w, h) { this.width = w; this.height = h; this.__img = -1; this.__canvas = null; }
    close() { this.width = this.height = 0; }
    __rgba() { return this.__img >= 0 ? new Uint8Array(core.imageRead(this.__img)) : this.__canvas ? this.__canvas.__rgba() : null; }
  }
  function bitmapOfCanvas(c) {
    const copy = new HTMLCanvasElement(); copy.width = c.width; copy.height = c.height;
    if (c.__ctx) copy.getContext('2d').drawImage(c, 0, 0);
    const b = new ImageBitmap(c.width, c.height); b.__canvas = copy; return b;
  }
  async function createImageBitmap(src) {
    if (src && typeof src.arrayBuffer === 'function' && !(src instanceof Node)) { // a Blob
      const r = core.imageDecode(await src.arrayBuffer());
      if (!r) throw domError('InvalidStateError', 'The image did not decode.');
      const b = new ImageBitmap(r[1], r[2]); b.__img = r[0]; dropImage.register(b, r[0]); return b;
    }
    if (src instanceof HTMLImageElement) { await src.decode(); const b = new ImageBitmap(src.naturalWidth, src.naturalHeight); b.__img = src.__img; return b; }
    if (src instanceof HTMLCanvasElement) return bitmapOfCanvas(src);
    if (src instanceof ImageData) { const c = new HTMLCanvasElement(); c.width = src.width; c.height = src.height; c.getContext('2d').putImageData(src, 0, 0); return bitmapOfCanvas(c); }
    if (src instanceof ImageBitmap) return src;
    throw new TypeError('createImageBitmap: not an image source');
  }

  return { HTMLCanvasElement, OffscreenCanvas, HTMLImageElement, ImageBitmap, createImageBitmap };
}
