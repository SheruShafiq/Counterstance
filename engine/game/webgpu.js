// WebGPU for the page on the native core: navigator.gpu and the GPU* objects as a browser has them, over the core's own wgpu device
// (engine/core/src/gpu.rs, through core.gpu*), so three.js's WebGPURenderer runs here unchanged on a canvas of the page's (the
// title's solar system). Descriptors cross as JSON in WebGPU's own spelling, the calls made every frame (passes, writes) as numbers.
// A canvas's 'webgpu' context draws into a texture the page shows where the canvas is. gpuTick() (each frame, from dom.js) settles
// what finished: mapped buffers, submitted work.

const G = globalThis;
G.GPUBufferUsage = { MAP_READ: 1, MAP_WRITE: 2, COPY_SRC: 4, COPY_DST: 8, INDEX: 16, VERTEX: 32, UNIFORM: 64, STORAGE: 128, INDIRECT: 256, QUERY_RESOLVE: 512 };
G.GPUTextureUsage = { COPY_SRC: 1, COPY_DST: 2, TEXTURE_BINDING: 4, STORAGE_BINDING: 8, RENDER_ATTACHMENT: 16 };
G.GPUShaderStage = { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 };
G.GPUMapMode = { READ: 1, WRITE: 2 };
G.GPUColorWrite = { RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15 };

class GPUError { constructor(message) { this.message = String(message); } }
class GPUValidationError extends GPUError {}
class GPUOutOfMemoryError extends GPUError {}
class GPUInternalError extends GPUError {}
Object.assign(G, { GPUError, GPUValidationError, GPUOutOfMemoryError, GPUInternalError });

const waiting = new Map(); // request -> [resolve, reject]
let nextReq = 1;
const request = () => { const id = nextReq++; return [id, new Promise((ok, no) => waiting.set(id, [ok, no]))]; };
let device = null;

// what finished since the last frame: the promises waiting on it are settled; errors are said, each once even when the page handles
// them (three.js takes every error for its own handler, which says nothing: a broken upload or pipeline went unseen)
const saidErrors = new Set();
// the page's queue writes, kept in order and sent in one call (core.gpuWriteBuffers) before anything that may read them: a submit, a
// map, a texture write, a buffer's end, the frame's end
const Q = { head: new Uint32Array(3 * 1024), data: new Uint8Array(1 << 18), n: 0, used: 0 };
function queueWrite(id, off, src) {
  if (Q.used + src.length > Q.data.length) { if (Q.n) flushWrites(); if (src.length > Q.data.length) { const d = new Uint8Array(src.length * 2); Q.data = d; } }
  if ((Q.n + 1) * 3 > Q.head.length) { const h = new Uint32Array(Q.head.length * 2); h.set(Q.head); Q.head = h; }
  Q.data.set(src, Q.used);
  Q.head[Q.n * 3] = id; Q.head[Q.n * 3 + 1] = off; Q.head[Q.n * 3 + 2] = src.length;
  Q.n++; Q.used += src.length;
}
// (submitted too: before a map, a wait, a buffer's end and at the frame's end; otherwise they go ahead of the next submit)
export function flushWrites(submit = false) {
  if (Q.n) { core.gpuWriteBuffers(Q.head.subarray(0, Q.n * 3), Q.data.subarray(0, Q.used)); Q.n = 0; Q.used = 0; }
  if (submit && core.gpuFlush) core.gpuFlush();
}
const TRACE = core.args.includes('--gpu-trace'); // (--gpu-trace: each image the page puts on the GPU, said)
export function gpuTick() {
  if (!device) return;
  flushWrites(true);
  const done = core.gpuPoll();
  for (let i = 0; i < done.length; i += 2) { const w = waiting.get(done[i]); if (w) { waiting.delete(done[i]); done[i + 1] ? w[0]() : w[1](new Error('The GPU operation did not complete.')); } }
  for (const m of core.gpuErrors()) {
    const e = new GPUValidationError(m);
    let handled = false;
    if (typeof device.onuncapturederror === 'function') { device.onuncapturederror({ error: e }); handled = true; }
    for (const f of device.__ls) { f({ error: e }); handled = true; }
    const key = m.split('\n')[0];
    if (!handled || !saidErrors.has(key)) { if (saidErrors.size < 200) saidErrors.add(key); console.warn('[gpu] ' + m.split('\n').slice(0, 6).join(' | ')); }
  }
}

const idOf = (o) => (o && o.__id) || 0;
const make = (kind, desc) => { const id = core.gpuCreate(kind, typeof desc === 'string' ? desc : JSON.stringify(desc)); if (id === null) throw new TypeError(`Failed to create a GPU ${kind}.`); return id; };
const extent = (s) => (Array.isArray(s) || ArrayBuffer.isView(s) ? { width: s[0], height: s[1] ?? 1, depthOrArrayLayers: s[2] ?? 1 } : { width: s.width, height: s.height ?? 1, depthOrArrayLayers: s.depthOrArrayLayers ?? 1 });
const origin = (o) => (!o ? [0, 0, 0] : Array.isArray(o) ? [o[0] || 0, o[1] || 0, o[2] || 0] : [o.x || 0, o.y || 0, o.z || 0]);
const bytes = (d, off = 0, size) => {
  const u = d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
  const k = d instanceof ArrayBuffer || d instanceof Uint8Array || d instanceof Uint8ClampedArray || d instanceof Int8Array ? 1 : d.BYTES_PER_ELEMENT || 1;
  const start = off * k, end = size === undefined ? u.length : start + size * k;
  return u.subarray(start, end);
};
const color = (c) => (!c ? [0, 0, 0, 0] : Array.isArray(c) ? c : [c.r, c.g, c.b, c.a]);

class GPUObject { constructor(id, label = '') { this.__id = id; this.label = label; } destroy() {} }
class GPUBuffer extends GPUObject {
  constructor(id, desc) {
    super(id, desc.label); this.size = desc.size; this.usage = desc.usage;
    this.mapState = desc.mappedAtCreation ? 'mapped' : 'unmapped';
    this.__map = desc.mappedAtCreation ? { mode: 2, offset: 0, ranges: [] } : null;
  }
  mapAsync(mode, offset = 0, size) {
    flushWrites(true);
    this.mapState = 'pending';
    const [req, p] = request();
    core.gpuMap(this.__id, mode, offset, size ?? Math.max(0, this.size - offset), req);
    return p.then(() => { this.mapState = 'mapped'; this.__map = { mode, offset, ranges: [] }; }, (e) => { this.mapState = 'unmapped'; throw e; });
  }
  getMappedRange(offset = 0, size) {
    if (!this.__map) throw new Error('The buffer is not mapped.');
    size = size ?? this.size - offset;
    let ab;
    if (this.__map.mode & 1) { const b = core.gpuMapped(this.__id, offset, size); ab = b || new ArrayBuffer(size); }
    else ab = new ArrayBuffer(size);
    this.__map.ranges.push([offset, ab]);
    return ab;
  }
  unmap() {
    if (!this.__map) return;
    const write = this.__map.mode & 2;
    if (write && this.__map.ranges.length) for (const [off, ab] of this.__map.ranges) core.gpuUnmap(this.__id, off, ab);
    else core.gpuUnmap(this.__id, 0, null);
    this.__map = null; this.mapState = 'unmapped';
  }
  destroy() { flushWrites(true); core.gpuDrop(this.__id); }
}
class GPUTexture extends GPUObject {
  constructor(id, desc) {
    super(id, desc.label);
    const s = extent(desc.size);
    Object.assign(this, { width: s.width, height: s.height, depthOrArrayLayers: s.depthOrArrayLayers, mipLevelCount: desc.mipLevelCount || 1, sampleCount: desc.sampleCount || 1, dimension: desc.dimension || '2d', format: desc.format, usage: desc.usage });
  }
  createView(d = {}) { return new GPUObject(make('view', { texture: this.__id, format: d.format, dimension: d.dimension, aspect: d.aspect, baseMipLevel: d.baseMipLevel || 0, mipLevelCount: d.mipLevelCount, baseArrayLayer: d.baseArrayLayer || 0, arrayLayerCount: d.arrayLayerCount }), d.label); }
  destroy() { if (!this.__canvas) core.gpuDrop(this.__id); }
}
class GPUPipeline extends GPUObject { getBindGroupLayout(i) { return new GPUObject(core.gpuPipelineBgl(this.__id, i)); } }
class GPUShaderModule extends GPUObject { getCompilationInfo() { return Promise.resolve({ messages: [] }); } }
class GPUQuerySet extends GPUObject { constructor(id, d) { super(id, d.label); this.type = d.type; this.count = d.count; } destroy() { core.gpuDrop(this.__id); } }

const PASS = { setPipeline: 0, setBindGroup: 1, setVertexBuffer: 2, setIndexBuffer: 3, draw: 4, drawIndexed: 5, drawIndirect: 6, drawIndexedIndirect: 7, setViewport: 8, setScissorRect: 9, setBlendConstant: 10, setStencilReference: 11, beginOcclusionQuery: 12, endOcclusionQuery: 13, dispatchWorkgroups: 14, dispatchWorkgroupsIndirect: 15, end: 16 };
const offsetsOf = (o, start, len) => (!o ? [] : start !== undefined ? Array.from(o).slice(start, start + len) : Array.from(o));

// A pass's commands are recorded here and sent to the core in one call when the pass ends (core.gpuPassBatch): [op, count, ...numbers]
class PassRecord {
  constructor(id) { this.__id = id; this.__d = new Float64Array(256); this.__n = 0; }
  __op(op, ...a) {
    const need = this.__n + 2 + a.length;
    if (need > this.__d.length) { const d = new Float64Array(Math.max(need, this.__d.length * 2)); d.set(this.__d); this.__d = d; }
    const d = this.__d; let n = this.__n; d[n++] = op; d[n++] = a.length; for (let i = 0; i < a.length; i++) d[n++] = a[i]; this.__n = n;
  }
  __end() { if (core.gpuPassBatch) { core.gpuPassBatch(this.__id, this.__d.subarray(0, this.__n)); this.__n = 0; } core.gpuPass(this.__id, 16); }
}
class GPURenderPassEncoder extends PassRecord {
  setPipeline(p) { this.__op(0, idOf(p)); }
  setBindGroup(i, g, offs, start, len) { this.__op(1, i, idOf(g), ...offsetsOf(offs, start, len)); }
  setVertexBuffer(slot, b, off = 0, size = 0) { this.__op(2, slot, idOf(b), off, size ?? 0); }
  setIndexBuffer(b, fmt, off = 0, size = 0) { this.__op(3, idOf(b), fmt === 'uint32' ? 1 : 0, off, size ?? 0); }
  draw(v, i = 1, fv = 0, fi = 0) { this.__op(4, v, i, fv, fi); }
  drawIndexed(n, i = 1, fi = 0, bv = 0, finst = 0) { this.__op(5, n, i, fi, bv, finst); }
  drawIndirect(b, off) { this.__op(6, idOf(b), off); }
  drawIndexedIndirect(b, off) { this.__op(7, idOf(b), off); }
  setViewport(x, y, w, h, mn, mx) { this.__op(8, x, y, w, h, mn, mx); }
  setScissorRect(x, y, w, h) { this.__op(9, x, y, w, h); }
  setBlendConstant(c) { this.__op(10, ...color(c)); }
  setStencilReference(v) { this.__op(11, v); }
  beginOcclusionQuery(i) { this.__op(12, i); }
  endOcclusionQuery() { this.__op(13); }
  executeBundles(list) {
    const ids = list.map(idOf);
    if (ids.every(Boolean)) { if (ids.length) this.__op(17, ...ids); return; } // (native bundles: one command)
    for (const b of list) for (const [m, a] of b.__cmds) this[m](...a);
  }
  end() { this.__end(); }
  pushDebugGroup() {} popDebugGroup() {} insertDebugMarker() {}
}
class GPUComputePassEncoder extends PassRecord {
  setPipeline(p) { this.__op(0, idOf(p)); }
  setBindGroup(i, g, offs, start, len) { this.__op(1, i, idOf(g), ...offsetsOf(offs, start, len)); }
  dispatchWorkgroups(x, y = 1, z = 1) { this.__op(14, x, y, z); }
  dispatchWorkgroupsIndirect(b, off) { this.__op(15, idOf(b), off); }
  end() { this.__end(); }
  pushDebugGroup() {} popDebugGroup() {} insertDebugMarker() {}
}
// a render bundle: its commands kept here, played into the pass that executes it
// a render bundle: its commands recorded as a pass's are, then made a real one in the core (core.gpuBundle); executed with one command
class GPURenderBundleEncoder extends PassRecord {
  constructor(d = {}) { super(0); this.__desc = JSON.stringify({ colorFormats: d.colorFormats || [], depthStencilFormat: d.depthStencilFormat, sampleCount: d.sampleCount || 1, depthReadOnly: !!d.depthReadOnly, stencilReadOnly: !!d.stencilReadOnly }); }
  setPipeline(p) { this.__op(0, idOf(p)); }
  setBindGroup(i, g, offs, start, len) { this.__op(1, i, idOf(g), ...offsetsOf(offs, start, len)); }
  setVertexBuffer(slot, b, off = 0, size = 0) { this.__op(2, slot, idOf(b), off, size ?? 0); }
  setIndexBuffer(b, fmt, off = 0, size = 0) { this.__op(3, idOf(b), fmt === 'uint32' ? 1 : 0, off, size ?? 0); }
  draw(v, i = 1, fv = 0, fi = 0) { this.__op(4, v, i, fv, fi); }
  drawIndexed(n, i = 1, fi = 0, bv = 0, finst = 0) { this.__op(5, n, i, fi, bv, finst); }
  drawIndirect(b, off) { this.__op(6, idOf(b), off); }
  drawIndexedIndirect(b, off) { this.__op(7, idOf(b), off); }
  finish() { return new GPUObject(core.gpuBundle(this.__desc, this.__d.subarray(0, this.__n))); }
  pushDebugGroup() {} popDebugGroup() {} insertDebugMarker() {}
}

const texel = (t) => ({ texture: idOf(t.texture), mipLevel: t.mipLevel || 0, origin: origin(t.origin), aspect: t.aspect });
const texelBuffer = (b) => ({ buffer: idOf(b.buffer), offset: b.offset || 0, bytesPerRow: b.bytesPerRow, rowsPerImage: b.rowsPerImage });

class GPUCommandEncoder {
  constructor() { this.__id = make('encoder', '{}'); }
  beginRenderPass(d) {
    const desc = {
      colorAttachments: (d.colorAttachments || []).map((a) => a && { view: idOf(a.view), resolveTarget: a.resolveTarget ? idOf(a.resolveTarget) : undefined, depthSlice: a.depthSlice, clearValue: color(a.clearValue), loadOp: a.loadOp, storeOp: a.storeOp }),
      depthStencilAttachment: d.depthStencilAttachment && { ...d.depthStencilAttachment, view: idOf(d.depthStencilAttachment.view) },
      occlusionQuerySet: d.occlusionQuerySet ? idOf(d.occlusionQuerySet) : undefined,
    };
    return new GPURenderPassEncoder(core.gpuEncode(this.__id, 'renderPass', JSON.stringify(desc)));
  }
  beginComputePass() { return new GPUComputePassEncoder(core.gpuEncode(this.__id, 'computePass', '')); }
  copyBufferToBuffer(src, a, b, c, d) {
    // (src, srcOffset, dst, dstOffset, size), or (src, dst, size)
    if (typeof a === 'object') core.gpuEncode(this.__id, 'copyBufferToBuffer', '', idOf(src), 0, idOf(a), 0, b ?? src.size);
    else core.gpuEncode(this.__id, 'copyBufferToBuffer', '', idOf(src), a, idOf(b), c, d ?? src.size - a);
  }
  copyBufferToTexture(s, d, size) { core.gpuEncode(this.__id, 'copy', JSON.stringify({ src_buffer: texelBuffer(s), dst_texture: texel(d), size: extent(size) })); }
  copyTextureToBuffer(s, d, size) { core.gpuEncode(this.__id, 'copy', JSON.stringify({ src_texture: texel(s), dst_buffer: texelBuffer(d), size: extent(size) })); }
  copyTextureToTexture(s, d, size) { core.gpuEncode(this.__id, 'copy', JSON.stringify({ src_texture: texel(s), dst_texture: texel(d), size: extent(size) })); }
  clearBuffer(b, off = 0, size) { core.gpuEncode(this.__id, 'clearBuffer', '', idOf(b), off, size ?? 0); }
  resolveQuerySet(q, first, count, b, off) { core.gpuEncode(this.__id, 'resolveQuerySet', '', idOf(q), first, count, idOf(b), off); }
  finish() { return new GPUObject(core.gpuEncode(this.__id, 'finish', '')); }
  writeTimestamp() {} pushDebugGroup() {} popDebugGroup() {} insertDebugMarker() {}
}

// the pixels of something a browser can copy into a texture: RGBA, unpremultiplied, with its size
function pixelsOf(src) {
  if (!src) return null;
  if (src.data && src.width) return { w: src.width, h: src.height, px: new Uint8Array(src.data.buffer, src.data.byteOffset, src.data.byteLength) };
  const px = typeof src.__rgba === 'function' ? src.__rgba() : null;
  if (!px) return null;
  return { w: src.naturalWidth || src.width, h: src.naturalHeight || src.height, px };
}

class GPUQueue {
  submit(list) { flushWrites(); core.gpuSubmit(Uint32Array.from(list.map(idOf))); }
  writeBuffer(b, off, data, dataOff = 0, size) {
    const src = bytes(data, dataOff, size);
    if (!core.gpuWriteBuffers) { core.gpuWriteBuffer(idOf(b), off, src); return; }
    if (src.length > 262144) { flushWrites(); core.gpuWriteBuffers(Uint32Array.of(idOf(b), off, src.length), src); return; } // (a big one goes at once, uncopied, in its turn)
    queueWrite(idOf(b), off, src);
  }
  writeTexture(dest, data, layout, size) {
    flushWrites();
    const d = { destination: texel(dest), layout: { offset: layout.offset || 0, bytesPerRow: layout.bytesPerRow, rowsPerImage: layout.rowsPerImage }, size: extent(size) };
    core.gpuWriteTexture(JSON.stringify(d), data instanceof ArrayBuffer ? new Uint8Array(data) : bytes(data));
  }
  copyExternalImageToTexture(source, dest, size) {
    flushWrites();
    const p = pixelsOf(source.source);
    if (TRACE) console.log(`[gpu] image to texture ${idOf(dest.texture)} (${dest.texture.width}x${dest.texture.height} ${dest.texture.format}, level ${dest.mipLevel || 0}): ${p ? p.w + 'x' + p.h : 'no pixels'} of ${size && (size.width ?? size[0])}x${size && (size.height ?? size[1])}${source.flipY ? ', flipped' : ''}`);
    if (!p) return;
    const s = extent(size), w = Math.min(s.width, p.w), h = Math.min(s.height, p.h);
    let px = p.px;
    const flip = !!source.flipY, premul = !!dest.premultipliedAlpha, bgra = String(dest.texture.format).startsWith('bgra');
    if (flip || premul || bgra || w !== p.w) {
      const out = new Uint8Array(w * h * 4);
      for (let y = 0; y < h; y++) {
        const sy = flip ? p.h - 1 - y : y;
        for (let x = 0; x < w; x++) {
          const i = (sy * p.w + x) * 4, o = (y * w + x) * 4, a = px[i + 3];
          let r = px[i], g = px[i + 1], b = px[i + 2];
          if (premul) { r = (r * a + 127) / 255 | 0; g = (g * a + 127) / 255 | 0; b = (b * a + 127) / 255 | 0; }
          if (bgra) { out[o] = b; out[o + 2] = r; } else { out[o] = r; out[o + 2] = b; }
          out[o + 1] = g; out[o + 3] = a;
        }
      }
      px = out;
    }
    core.gpuWriteTexture(JSON.stringify({ destination: texel(dest), layout: { offset: 0, bytesPerRow: w * 4, rowsPerImage: h }, size: { width: w, height: h, depthOrArrayLayers: 1 } }), px);
  }
  onSubmittedWorkDone() { flushWrites(true); const [req, p] = request(); core.gpuWorkDone(req); return p; }
}

class GPUDevice {
  constructor(info) {
    this.features = new Set(info.features); this.limits = info.limits; this.queue = new GPUQueue(); this.__ls = [];
    this.lost = new Promise(() => {}); this.onuncapturederror = null; this.label = '';
    this.adapterInfo = { vendor: 'cs-core', architecture: '', device: '', description: String(core.getInfo().adapter || '') };
  }
  addEventListener(t, f) { if (t === 'uncapturederror') this.__ls.push(f); }
  removeEventListener(t, f) { this.__ls = this.__ls.filter((x) => x !== f); }
  destroy() {}
  createBuffer(d) { return new GPUBuffer(make('buffer', { size: d.size, usage: d.usage, mappedAtCreation: !!d.mappedAtCreation }), d); }
  createTexture(d) { return new GPUTexture(make('texture', { size: extent(d.size), mipLevelCount: d.mipLevelCount || 1, sampleCount: d.sampleCount || 1, dimension: d.dimension, format: d.format, usage: d.usage, viewFormats: d.viewFormats || [] }), d); }
  createSampler(d = {}) { return new GPUObject(make('sampler', d), d.label); }
  createBindGroupLayout(d) { return new GPUObject(make('bgl', d.entries || []), d.label); }
  createBindGroup(d) {
    const entries = d.entries.map((e) => {
      const r = e.resource;
      if (r && r.buffer) return { binding: e.binding, kind: 'buffer', id: idOf(r.buffer), offset: r.offset || 0, size: r.size };
      if (r instanceof GPUObject && r.__sampler) return { binding: e.binding, kind: 'sampler', id: r.__id };
      return { binding: e.binding, kind: r && r.__sampler ? 'sampler' : 'view', id: idOf(r) };
    });
    return new GPUObject(make('bindGroup', { layout: idOf(d.layout), entries }), d.label);
  }
  createPipelineLayout(d) { return new GPUObject(make('pipelineLayout', { bindGroupLayouts: d.bindGroupLayouts.map((l) => (l ? idOf(l) : null)) }), d.label); }
  createShaderModule(d) { return new GPUShaderModule(make('shader', d.code), d.label); }
  createRenderPipeline(d) {
    const desc = {
      layout: d.layout === 'auto' || !d.layout ? null : idOf(d.layout),
      vertex: { module: idOf(d.vertex.module), entryPoint: d.vertex.entryPoint, constants: d.vertex.constants || {} },
      buffers: (d.vertex.buffers || []).map((b) => b && { arrayStride: b.arrayStride, stepMode: b.stepMode, attributes: b.attributes }),
      primitive: d.primitive, depthStencil: d.depthStencil, multisample: d.multisample,
      fragment: d.fragment ? { module: idOf(d.fragment.module), entryPoint: d.fragment.entryPoint, constants: d.fragment.constants || {} } : undefined,
      targets: d.fragment ? d.fragment.targets : [],
    };
    return new GPUPipeline(make('renderPipeline', desc), d.label);
  }
  createRenderPipelineAsync(d) { try { return Promise.resolve(this.createRenderPipeline(d)); } catch (e) { return Promise.reject(e); } }
  createComputePipeline(d) { return new GPUPipeline(make('computePipeline', { layout: d.layout === 'auto' || !d.layout ? null : idOf(d.layout), compute: { module: idOf(d.compute.module), entryPoint: d.compute.entryPoint, constants: d.compute.constants || {} } }), d.label); }
  createComputePipelineAsync(d) { try { return Promise.resolve(this.createComputePipeline(d)); } catch (e) { return Promise.reject(e); } }
  createCommandEncoder() { return new GPUCommandEncoder(); }
  createRenderBundleEncoder(d) { return new GPURenderBundleEncoder(d); }
  createQuerySet(d) { return new GPUQuerySet(make('querySet', { type: d.type, count: d.count }), d); }
  importExternalTexture() { throw new Error('External textures (video) are not here yet.'); }
  pushErrorScope(f) { core.gpuPushScope(f); }
  popErrorScope() { const m = core.gpuPopScope(); return Promise.resolve(m === null ? null : new GPUValidationError(m)); }
}
// (a sampler is told from a view in a bind group by this mark)
const createSampler = GPUDevice.prototype.createSampler;
GPUDevice.prototype.createSampler = function (d) { const s = createSampler.call(this, d); s.__sampler = true; return s; };

class GPUAdapter {
  constructor(info) { this.features = new Set(info.features); this.limits = info.limits; this.isFallbackAdapter = false; this.info = { vendor: 'cs-core', architecture: '', device: '', description: String(core.getInfo().adapter || '') }; }
  requestDevice() { device = device || new GPUDevice(JSON.parse(core.gpuInfo())); return Promise.resolve(device); }
  requestAdapterInfo() { return Promise.resolve(this.info); }
}

const gpu = {
  requestAdapter() { return Promise.resolve(new GPUAdapter(JSON.parse(core.gpuInfo()))); },
  getPreferredCanvasFormat() { return 'bgra8unorm'; },
  wgslLanguageFeatures: new Set(),
};

// a canvas's 'webgpu' context: a texture of its own, the canvas's size, that the page shows where the canvas is
export class GPUCanvasContext {
  constructor(canvas) { this.canvas = canvas; this.__config = null; this.__tex = null; this.__size = [0, 0]; }
  configure(c) { this.__config = c; this.__ensure(); }
  unconfigure() { this.__config = null; }
  getConfiguration() { return this.__config; }
  __ensure() {
    const w = Math.max(1, this.canvas.width | 0), h = Math.max(1, this.canvas.height | 0), fmt = (this.__config && this.__config.format) || 'bgra8unorm';
    if (this.__tex && this.__size[0] === w && this.__size[1] === h && this.__tex.format === fmt) return;
    const [id, layer] = core.gpuCanvasTexture(this.__tex ? this.__tex.__id : 0, w, h, fmt);
    this.__tex = new GPUTexture(id, { size: [w, h, 1], format: fmt, usage: 0x1f });
    this.__tex.__canvas = true;
    this.__size = [w, h];
    core.pageCanvas(this.canvas.__p, layer, w, h, 2);
  }
  getCurrentTexture() { if (!this.__config) throw new Error('The context is not configured.'); this.__ensure(); return this.__tex; }
}

export function installWebGPU(navigator) {
  navigator.gpu = gpu;
  // (the classes as globals: three.js tells a bundle encoder from a pass encoder by instanceof)
  Object.assign(G, { GPU: Object, GPUAdapter, GPUDevice, GPUQueue, GPUBuffer, GPUTexture, GPUCommandEncoder, GPURenderPassEncoder, GPUComputePassEncoder, GPURenderBundleEncoder, GPUCanvasContext, GPUShaderModule, GPUQuerySet });
}
