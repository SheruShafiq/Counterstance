// Web Audio for the page on the native core: AudioContext, OfflineAudioContext, the nodes the game builds its sound from, their
// AudioParams and AudioBuffers, as a browser has them, over the core's own Web Audio (engine/core/src/audio.rs: the web-audio-api
// crate, a Rust implementation of the spec). Each object is an id in the core; what finishes later (a decode, an offline render, a
// source's end) is settled by audioTick() each frame, from dom.js. There is no AudioWorklet: the game falls back without one, as
// it does in an older browser. A scripted run renders to no device (silent; core.audioLevel() still measures it).

const G = globalThis;
const dropAudio = new FinalizationRegistry((id) => core.audioDrop(id));
const own = (o, id) => { o.__id = id; dropAudio.register(o, id); return o; };
const waiting = new Map(); // request -> [resolve, reject, context]
let nextReq = 1;
const nodes = new Map(); // id -> WeakRef(node), for 'ended'

export function audioTick() {
  const ev = core.audioPoll();
  for (let i = 0; i < ev.length; i += 6) {
    const [kind, id, buf, ch, len, rate] = [ev[i], ev[i + 1], ev[i + 2], ev[i + 3], ev[i + 4], ev[i + 5]];
    if (kind === 0) {
      const n = nodes.get(id)?.deref();
      if (n) { nodes.delete(id); n.dispatchEvent(new G.Event('ended')); }
      continue;
    }
    const w = waiting.get(id);
    if (!w) continue;
    waiting.delete(id);
    if (!buf) { const e = new Error(kind === 1 ? 'The audio could not be decoded.' : 'The rendering failed.'); e.name = 'EncodingError'; w[1](e); continue; }
    const b = AudioBufferClass.__of(buf, ch, len, rate);
    w[0](b);
  }
}

let AudioBufferClass = null;

export function installAudio({ EventTarget, Event }) {
  class DOMException extends Error { constructor(msg, name) { super(msg); this.name = name; } }

  class AudioBuffer {
    constructor(o) {
      // new AudioBuffer({ length, numberOfChannels, sampleRate })
      if (o === undefined) return;
      this.__init(core.audioBuffer(o.numberOfChannels || 1, o.length, o.sampleRate), o.numberOfChannels || 1, o.length, o.sampleRate);
    }
    __init(id, ch, len, rate) {
      own(this, id);
      this.numberOfChannels = ch; this.length = len; this.sampleRate = rate; this.duration = len / rate;
      this.__data = new Array(ch).fill(null); // the channels as the page sees them (fetched from the core when asked for)
      this.__dirty = false;
      return this;
    }
    static __of(id, ch, len, rate) { return Object.create(AudioBuffer.prototype).__init(id, ch, len, rate); }
    getChannelData(c) {
      if (c >= this.numberOfChannels) throw new RangeError('No such channel.');
      if (!this.__data[c]) this.__data[c] = core.audioBufferGet(this.__id, c);
      this.__dirty = true; // (the page may write into it: sent to the core again before it's played)
      return this.__data[c];
    }
    copyToChannel(src, c, start = 0) { const d = this.getChannelData(c); d.set(src.subarray(0, Math.max(0, Math.min(src.length, d.length - start))), start); }
    copyFromChannel(dst, c, start = 0) { const d = this.getChannelData(c); dst.set(d.subarray(start, start + dst.length)); }
    // what the page wrote into it, sent to the core (before a source or convolver takes it)
    __sync() { if (!this.__dirty) return; for (let c = 0; c < this.numberOfChannels; c++) if (this.__data[c]) core.audioBufferSet(this.__id, c, this.__data[c], 0); this.__dirty = false; }
  }

  class AudioParam {
    constructor(id) { this.__id = id; }
    get value() { return core.audioParamValue(this.__id)[0]; }
    set value(v) { core.audioParamOp(this.__id, 0, +v, 0, 0); }
    get defaultValue() { return core.audioParamValue(this.__id)[1]; }
    get minValue() { return core.audioParamValue(this.__id)[2]; }
    get maxValue() { return core.audioParamValue(this.__id)[3]; }
    get automationRate() { return this.__rate || 'a-rate'; }
    set automationRate(v) { this.__rate = v; core.audioParamOp(this.__id, 7, v === 'k-rate' ? 1 : 0, 0, 0); }
    setValueAtTime(v, t) { core.audioParamOp(this.__id, 1, +v, +t, 0); return this; }
    linearRampToValueAtTime(v, t) { core.audioParamOp(this.__id, 2, +v, +t, 0); return this; }
    exponentialRampToValueAtTime(v, t) { core.audioParamOp(this.__id, 3, +v, +t, 0); return this; }
    setTargetAtTime(v, t, tc) { core.audioParamOp(this.__id, 4, +v, +t, +tc); return this; }
    cancelScheduledValues(t) { core.audioParamOp(this.__id, 5, 0, +t, 0); return this; }
    cancelAndHoldAtTime(t) { core.audioParamOp(this.__id, 6, 0, +t, 0); return this; }
    setValueCurveAtTime(values, t, d) { core.audioParamCurve(this.__id, Float32Array.from(values), +t, +d); return this; }
  }

  class AudioNode extends EventTarget {
    constructor(ctx, id) { super(); this.context = ctx; own(this, id); this.__params = {}; }
    __param(name) { return this.__params[name] || (this.__params[name] = new AudioParam(core.audioParamOf(this.__id, name))); }
    connect(dest, output = 0, input = 0) {
      if (dest instanceof AudioParam) core.audioConnect(this.__id, dest.__id, output, 0, 1);
      else core.audioConnect(this.__id, dest.__id, output, input, 0);
      return dest;
    }
    disconnect(a, output) {
      if (a === undefined) core.audioDisconnect(this.__id, 0, 0, -1);
      else if (typeof a === 'number') core.audioDisconnect(this.__id, 0, 0, a);
      else core.audioDisconnect(this.__id, a.__id, a instanceof AudioParam ? 1 : 0, output === undefined ? -1 : output);
    }
    get numberOfInputs() { return core.audioRead(this.__id, 'numberOfInputs'); }
    get numberOfOutputs() { return core.audioRead(this.__id, 'numberOfOutputs'); }
    get channelCount() { return this.__cc ?? core.audioRead(this.__id, 'channelCount'); }
    set channelCount(v) { this.__cc = v | 0; core.audioSet(this.__id, 'channelCount', v | 0, '', null); }
    get channelCountMode() { return this.__ccm || 'max'; }
    set channelCountMode(v) { this.__ccm = v; core.audioSet(this.__id, 'channelCountMode', 0, String(v), null); }
    get channelInterpretation() { return this.__ci || 'speakers'; }
    set channelInterpretation(v) { this.__ci = v; core.audioSet(this.__id, 'channelInterpretation', 0, String(v), null); }
  }
  const params = (cls, names) => { for (const n of names) Object.defineProperty(cls.prototype, n, { get() { return this.__param(n); } }); };

  class GainNode extends AudioNode { constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'gain')); if (o.gain !== undefined) this.gain.value = o.gain; } }
  params(GainNode, ['gain']);

  class BiquadFilterNode extends AudioNode {
    constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'biquad')); this.__type = 'lowpass'; if (o.type) this.type = o.type; for (const k of ['frequency', 'Q', 'gain', 'detune']) if (o[k] !== undefined) this[k].value = o[k]; }
    get type() { return this.__type; }
    set type(v) { this.__type = v; core.audioSet(this.__id, 'type', 0, String(v), null); }
    getFrequencyResponse(freq, mag, phase) { mag.fill(1); phase.fill(0); }
  }
  params(BiquadFilterNode, ['frequency', 'Q', 'gain', 'detune']);

  // a source that starts and stops, and says when it ended
  class ScheduledSource extends AudioNode {
    constructor(ctx, id) { super(ctx, id); nodes.set(id, new WeakRef(this)); this.onended = null; }
    start(when = 0, offset, duration) { this.__sync && this.__sync(); core.audioStart(this.__id, +when || 0, offset === undefined ? NaN : +offset, duration === undefined ? NaN : +duration); }
    stop(when = 0) { core.audioStop(this.__id, +when || 0); }
  }

  class OscillatorNode extends ScheduledSource {
    constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'oscillator')); this.__type = 'sine'; if (o.type) this.type = o.type; if (o.frequency !== undefined) this.frequency.value = o.frequency; if (o.detune !== undefined) this.detune.value = o.detune; if (o.periodicWave) this.setPeriodicWave(o.periodicWave); }
    get type() { return this.__type; }
    set type(v) { this.__type = v; core.audioSet(this.__id, 'type', 0, String(v), null); }
    setPeriodicWave(w) { this.__type = 'custom'; core.audioSet(this.__id, 'periodicWave', w.__id, '', null); }
  }
  params(OscillatorNode, ['frequency', 'detune']);

  class AudioBufferSourceNode extends ScheduledSource {
    constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'bufferSource')); this.__buffer = null; this.__loop = false; this.__ls = 0; this.__le = 0; if (o.buffer) this.buffer = o.buffer; if (o.loop) this.loop = true; if (o.playbackRate !== undefined) this.playbackRate.value = o.playbackRate; }
    // (the buffer is taken once, when the source starts, with what the page wrote into it by then: a source's buffer can be set
    // only once, and the page may fill it after handing it over)
    get buffer() { return this.__buffer; }
    set buffer(b) { this.__buffer = b; if (b && this.__started) this.__give(); }
    __give() { if (this.__given || !this.__buffer) return; this.__buffer.__sync(); core.audioSet(this.__id, 'buffer', this.__buffer.__id, '', null); this.__given = true; }
    __sync() { this.__started = true; this.__give(); }
    get loop() { return this.__loop; } set loop(v) { this.__loop = !!v; core.audioSet(this.__id, 'loop', v ? 1 : 0, '', null); }
    get loopStart() { return this.__ls; } set loopStart(v) { this.__ls = +v; core.audioSet(this.__id, 'loopStart', +v, '', null); }
    get loopEnd() { return this.__le; } set loopEnd(v) { this.__le = +v; core.audioSet(this.__id, 'loopEnd', +v, '', null); }
  }
  params(AudioBufferSourceNode, ['playbackRate', 'detune']);

  class ConstantSourceNode extends ScheduledSource { constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'constant')); if (o.offset !== undefined) this.offset.value = o.offset; } }
  params(ConstantSourceNode, ['offset']);

  class WaveShaperNode extends AudioNode {
    constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'waveShaper')); this.__curve = null; this.__os = 'none'; if (o.curve) this.curve = o.curve; if (o.oversample) this.oversample = o.oversample; }
    get curve() { return this.__curve; }
    set curve(c) { this.__curve = c; if (c) core.audioSet(this.__id, 'curve', 0, '', c instanceof Float32Array ? c : Float32Array.from(c)); }
    get oversample() { return this.__os; } set oversample(v) { this.__os = v; core.audioSet(this.__id, 'oversample', 0, String(v), null); }
  }

  class DynamicsCompressorNode extends AudioNode {
    constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'compressor')); for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) if (o[k] !== undefined) this[k].value = o[k]; }
    get reduction() { return core.audioRead(this.__id, 'reduction'); }
  }
  params(DynamicsCompressorNode, ['threshold', 'knee', 'ratio', 'attack', 'release']);

  class StereoPannerNode extends AudioNode { constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'stereoPanner')); if (o.pan !== undefined) this.pan.value = o.pan; } }
  params(StereoPannerNode, ['pan']);

  class DelayNode extends AudioNode { constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'delay', o.maxDelayTime || 1)); if (o.delayTime !== undefined) this.delayTime.value = o.delayTime; } }
  params(DelayNode, ['delayTime']);

  class ConvolverNode extends AudioNode {
    constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'convolver')); this.__buffer = null; this.__norm = true; if (o.disableNormalization) this.normalize = false; if (o.buffer) this.buffer = o.buffer; }
    get buffer() { return this.__buffer; }
    set buffer(b) { this.__buffer = b; if (b) { b.__sync(); core.audioSet(this.__id, 'buffer', b.__id, '', null); } }
    get normalize() { return this.__norm; } set normalize(v) { this.__norm = !!v; core.audioSet(this.__id, 'normalize', v ? 1 : 0, '', null); }
  }

  class AnalyserNode extends AudioNode {
    constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'analyser')); this.__s = { fftSize: 2048, smoothingTimeConstant: 0.8, minDecibels: -100, maxDecibels: -30 }; for (const k of Object.keys(this.__s)) if (o[k] !== undefined) this[k] = o[k]; }
    get frequencyBinCount() { return this.fftSize / 2; }
    getFloatTimeDomainData(a) { a.set(core.audioAnalyse(this.__id, 0, a.length)); }
    getByteTimeDomainData(a) { a.set(new Uint8Array(core.audioAnalyse(this.__id, 1, a.length))); }
    getFloatFrequencyData(a) { a.set(core.audioAnalyse(this.__id, 2, a.length)); }
    getByteFrequencyData(a) { a.set(new Uint8Array(core.audioAnalyse(this.__id, 3, a.length))); }
  }
  for (const k of ['fftSize', 'smoothingTimeConstant', 'minDecibels', 'maxDecibels']) Object.defineProperty(AnalyserNode.prototype, k, { get() { return this.__s[k]; }, set(v) { this.__s[k] = +v; core.audioSet(this.__id, k, +v, '', null); } });

  class ChannelSplitterNode extends AudioNode { constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'splitter', o.numberOfOutputs || 6)); } }
  class ChannelMergerNode extends AudioNode { constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'merger', o.numberOfInputs || 6)); } }
  class IIRFilterNode extends AudioNode {
    constructor(ctx, o = {}) { super(ctx, core.audioCreate(ctx.__id, 'iir', 0, 0, Float64Array.from(o.feedforward || [1]), Float64Array.from(o.feedback || [1]))); }
    getFrequencyResponse(f, m, p) { m.fill(1); p.fill(0); }
  }
  class PannerNode extends AudioNode {
    constructor(ctx) { super(ctx, core.audioCreate(ctx.__id, 'panner')); this.__pm = 'equalpower'; Object.assign(this, { distanceModel: 'inverse', refDistance: 1, maxDistance: 10000, rolloffFactor: 1, coneInnerAngle: 360, coneOuterAngle: 360, coneOuterGain: 0 }); }
    get panningModel() { return this.__pm; } set panningModel(v) { this.__pm = v; core.audioSet(this.__id, 'panningModel', 0, String(v), null); }
    setPosition(x, y, z) { this.positionX.value = x; this.positionY.value = y; this.positionZ.value = z; }
    setOrientation(x, y, z) { this.orientationX.value = x; this.orientationY.value = y; this.orientationZ.value = z; }
  }
  params(PannerNode, ['positionX', 'positionY', 'positionZ', 'orientationX', 'orientationY', 'orientationZ']);

  class PeriodicWave { constructor(ctx, o = {}) { const re = Float32Array.from(o.real || [0, 0]), im = Float32Array.from(o.imag || new Array(re.length).fill(0)); own(this, core.audioWave(ctx.__id, re, im, !!o.disableNormalization)); } }

  class AudioDestinationNode extends AudioNode {
    constructor(ctx, id, channels) { super(ctx, id); this.maxChannelCount = channels; }
  }

  class BaseAudioContext extends EventTarget {
    __start(kind, channels, length, rate) {
      const [c, d] = core.audioContext(kind, channels, length, rate);
      own(this, c);
      this.destination = new AudioDestinationNode(this, d, channels || 2);
      this.listener = { positionX: { value: 0 }, positionY: { value: 0 }, positionZ: { value: 0 }, forwardX: { value: 0 }, forwardY: { value: 0 }, forwardZ: { value: -1 }, upX: { value: 0 }, upY: { value: 1 }, upZ: { value: 0 }, setPosition() {}, setOrientation() {} };
      this.onstatechange = null;
      this.audioWorklet = undefined; // (none here: the game falls back)
    }
    get currentTime() { return core.audioInfo(this.__id).time; }
    get sampleRate() { return core.audioInfo(this.__id)[1]; }
    get state() { const s = core.audioInfo(this.__id)[2]; return s === 1 ? 'running' : s === 0 ? 'suspended' : 'closed'; }
    createGain() { return new GainNode(this); }
    createBiquadFilter() { return new BiquadFilterNode(this); }
    createOscillator() { return new OscillatorNode(this); }
    createBufferSource() { return new AudioBufferSourceNode(this); }
    createConstantSource() { return new ConstantSourceNode(this); }
    createWaveShaper() { return new WaveShaperNode(this); }
    createDynamicsCompressor() { return new DynamicsCompressorNode(this); }
    createStereoPanner() { return new StereoPannerNode(this); }
    createDelay(max = 1) { return new DelayNode(this, { maxDelayTime: max }); }
    createConvolver() { return new ConvolverNode(this); }
    createAnalyser() { return new AnalyserNode(this); }
    createChannelSplitter(n = 6) { return new ChannelSplitterNode(this, { numberOfOutputs: n }); }
    createChannelMerger(n = 6) { return new ChannelMergerNode(this, { numberOfInputs: n }); }
    createIIRFilter(ff, fb) { return new IIRFilterNode(this, { feedforward: ff, feedback: fb }); }
    createPanner() { return new PannerNode(this); }
    createPeriodicWave(real, imag, o = {}) { return new PeriodicWave(this, { real, imag, disableNormalization: !!o.disableNormalization }); }
    createBuffer(channels, length, rate) { return new AudioBuffer({ numberOfChannels: channels, length, sampleRate: rate }); }
    decodeAudioData(data, ok, fail) {
      const req = nextReq++;
      const p = new Promise((res, rej) => waiting.set(req, [res, rej, this]));
      core.audioDecode(this.__id, data instanceof ArrayBuffer ? new Uint8Array(data) : data, req);
      return p.then((b) => { if (ok) ok(b); return b; }, (e) => { if (fail) fail(e); throw e; });
    }
  }

  class AudioContext extends BaseAudioContext {
    constructor() { super(); this.__start(0, 2, 0, 0); }
    get baseLatency() { return core.audioInfo(this.__id)[3]; }
    get outputLatency() { return core.audioInfo(this.__id)[4]; }
    resume() { core.audioCtxOp(this.__id, 0); this.dispatchEvent(new Event('statechange')); return Promise.resolve(); }
    suspend() { core.audioCtxOp(this.__id, 1); this.dispatchEvent(new Event('statechange')); return Promise.resolve(); }
    close() { core.audioCtxOp(this.__id, 2); this.dispatchEvent(new Event('statechange')); return Promise.resolve(); }
    getOutputTimestamp() { const t = this.currentTime; return { contextTime: t, performanceTime: performance.now() }; }
    createMediaElementSource() { throw new Error('Media elements as sources are not here yet.'); }
  }

  class OfflineAudioContext extends BaseAudioContext {
    constructor(a, b, c) {
      super();
      const o = typeof a === 'object' ? a : { numberOfChannels: a, length: b, sampleRate: c };
      this.length = o.length;
      this.__start(1, o.numberOfChannels || 1, o.length, o.sampleRate);
      this.oncomplete = null;
    }
    startRendering() {
      const req = nextReq++;
      const p = new Promise((res, rej) => waiting.set(req, [res, rej, this]));
      core.audioRender(this.__id, req);
      return p.then((b) => { const e = new Event('complete'); e.renderedBuffer = b; this.dispatchEvent(e); return b; });
    }
    resume() { return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
  }
  AudioBufferClass = AudioBuffer;
    Object.assign(G, { AudioContext, webkitAudioContext: AudioContext, OfflineAudioContext, AudioBuffer, AudioParam, AudioNode, GainNode, BiquadFilterNode, OscillatorNode, AudioBufferSourceNode, ConstantSourceNode, WaveShaperNode, DynamicsCompressorNode, StereoPannerNode, DelayNode, ConvolverNode, AnalyserNode, ChannelSplitterNode, ChannelMergerNode, IIRFilterNode, PannerNode, PeriodicWave });
    delete G.AudioWorkletNode;
  }
