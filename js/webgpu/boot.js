// The game on three.js r187's WebGPU renderer (2026-11-21), behind ?gpu=1 while it is carried across. Players get r170's WebGL renderer
// until the user has played this one. index.html runs start() before the game's scripts load: r187 goes where they look for three.js
// (window.THREE), and what the WebGL-era code reads that r187's WebGPU build does not have is stood in for here, in one place.
// WGPU.missing names each piece not carried across yet (a WebGL shader hidden, a WebGL-only step skipped), the file and line that made it.
import * as T from 'three/webgpu';
import * as TSL from 'three/tsl';
import { ClusteredLighting } from '../../vendor/three@0.187.0/examples/jsm/lighting/ClusteredLighting.js';
import { bloom } from '../../vendor/three@0.187.0/examples/jsm/tsl/display/BloomNode.js';
import { ssr } from '../../vendor/three@0.187.0/examples/jsm/tsl/display/SSRNode.js';
import { gaussianBlur } from '../../vendor/three@0.187.0/examples/jsm/tsl/display/GaussianBlurNode.js';
import { Light } from './light.js';
import { InertRenderer } from '../inert.js';
import { translate } from './figure.js';

const cloneUniforms = (src) => { const out = {}; for (const [k, u] of Object.entries(src || {})) { const v = u && u.value; out[k] = { value: v && v.isTexture ? v : v && typeof v.clone === 'function' ? v.clone() : Array.isArray(v) ? v.map((x) => (x && x.clone ? x.clone() : x)) : v }; } return out; };

// where an object was made, for the list of what is missing: the first of the game's own files on the stack
const madeAt = () => { const m = (new Error().stack || '').match(/js\/(?!webgpu\/|inert\.js)[\w-]+\.js:\d+/); return m ? m[0] : 'unknown'; };

// Code that makes a WebGL renderer of its own (the title's intro, js/title.js) gets one that draws nothing (js/inert.js): it loads and
// runs, and its canvas stays blank until that code is carried across.
InertRenderer.made = () => WGPU.miss(madeAt(), 'its own WebGL renderer: draws nothing yet');

export const WGPU = {
  on: true, ready: false, backend: '', T, TSL, missing: new Map(), Light,
  miss(where, what) { if (!this.missing.has(where)) this.missing.set(where, what); },

  // the renderer for js/render.js R.init. WebGPU where the browser has it, WebGL 2 under the same node materials where it doesn't.
  renderer(canvas) {
    // (WebGL 2 is chosen here when the browser has no WebGPU adapter: three's own fallback after a failed WebGPU start finds the canvas
    // already claimed and gets no WebGL context)
    const r = new T.WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', forceWebGL: !this.adapter });
    const clear = r.clear.bind(r); r.clear = (...a) => (this.ready ? clear(...a) : undefined); // (the title's first clear can come before the start)
    const fallback = r._getFallback; if (fallback) r._getFallback = (e) => { this.startError = String((e && (e.stack || e.message)) || e); console.warn('[gpu] WebGPU did not start:', this.startError); return fallback(e); }; // (why WebGPU didn't start, kept: WGPU.startError)
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.lighting = new ClusteredLighting(); // forward+ clustered: a place's dozens of practical lights, each fragment shading only those near it
    // (the game's shader warm-ups call r.compile(scene, camera) inside a try: r187's compile is its compileAsync, which is fine)
    // (Every new pipeline was asked for asynchronously here from 2026-11-22, so no frame waited on one: in play, as against the dev
    // harness's stepped frames, nothing was ever drawn, a black screen (the user, that evening). Taken out. A place's own pipelines
    // are compiled before its first frame (prepare); one made later costs that frame its compile.)
    r.init().then(() => { this.ready = true; this.backend = r.backend.isWebGPUBackend ? 'webgpu' : 'webgl2'; console.log('[gpu] three r' + T.REVISION + ' on ' + this.backend); },
      (e) => { console.error('[gpu] the renderer did not start', e); });
    this.r = r; return r;
  },

  // R's post chain as nodes: the scene with its normals and surface for reflections, screen-space reflections, bloom, tone mapping.
  // The old post shader's effects (vignette, impact cards, flashes, speed lines) are not carried across yet: R.post keeps their uniforms
  // so the game can go on writing them.
  post(R, PostShader) {
    const { pass, mrt, output, normalView, metalness, roughness, vec2, blendColor } = TSL;
    R.post = { uniforms: cloneUniforms(PostShader.uniforms), enabled: true }; R.composer = null;
    this.miss('js/render.js PostShader', 'vignette, impact cards, flashes, speed lines, grade');
    const pipe = new T.RenderPipeline(R.renderer);
    // (screen-space reflections only with ?ssr=1: on the club's floor r187's smeared at the foot of everything and copied the floor's own
    // light pools into it, 2026-11-21; the place's light probe gives glossy surfaces their reflections meanwhile, js/webgpu/light.js.
    // Without them the scene pass writes colour alone: the normals and surface buffers cost ~3 ms of a 4090's frame at 1600x900)
    const ssrOn = new URLSearchParams(location.search).get('ssr') === '1';
    const scene = pass(R.scene, R.camera, { samples: 0 }), color = scene.getTextureNode('output');
    let lit = color;
    if (ssrOn) {
      // (normals at half precision: in 8 bits a flat floor's reflected rays drifted over a room's distance, in steps)
      scene.setMRT(mrt({ output, normal: normalView, metalrough: vec2(metalness, roughness) }));
      scene.getTexture('metalrough').type = T.UnsignedByteType;
      const mr = scene.getTextureNode('metalrough');
      const refl = this.refl = ssr(color, scene.getTextureNode('depth'), scene.getTextureNode('normal'), { metalnessNode: mr.r, roughnessNode: mr.g, reflectNonMetals: true, camera: R.camera });
      refl.maxDistance.value = 12; refl.thickness.value = 0.03; refl.quality.value = 1; // (a room's reach; a thin hit test, or a ray behind a table's foot took its colour)
      lit = blendColor(color, refl);
    }
    // The air: a place's haze (Light.haze, js/webgpu/light.js) is drawn in a pass of its own at a quarter of the resolution, the light it
    // gathers on the way to each surface (beams from the spots, the room's glow), blurred and added to the scene before bloom and tone.
    const hazeLayer = new T.Layers(); hazeLayer.disableAll(); hazeLayer.enable(Light.HAZE_LAYER);
    const haze = pass(R.scene, R.camera, { depthBuffer: false, samples: 0 }); haze.setLayers(hazeLayer); haze.setResolutionScale(0.25); this.hazePass = haze; this.hazeLayers = hazeLayer;
    this.sceneDepth = scene.getTextureNode('depth');
    // Only finite light goes on: a NaN or an infinity in one pixel (a surface's maths gone wrong somewhere) is spread by the blur and the
    // bloom over the whole frame, as black. Windows' GPUs drop a NaN at the min() below; a Mac's keep it: the club was all black on the
    // user's Mac, 2026-11-22, and drew on a PC. Tested on the bits, as an x != x test can be folded away by the shader compiler.
    const { floatBitsToUint, uint, select, float } = TSL;
    const finite = (x) => floatBitsToUint(x).bitAnd(uint(0x7f800000)).notEqual(uint(0x7f800000));
    const clean = TSL.Fn(([c]) => TSL.vec3(select(finite(c.r), c.r, float(0)), select(finite(c.g), c.g, float(0)), select(finite(c.b), c.b, float(0))).max(0));
    lit = clean(lit).add(clean(gaussianBlur(haze.getTextureNode(), 1, 3).rgb));
    lit = lit.min(6e4); // (nothing past what a half-float holds goes on to the bloom, which would spread it as black)
    const glow = bloom(lit, 0.45, 0.45, 1);
    // The tone curve keeps a light's colour. Film's curve (ACES, the old renderer's) takes each channel up it on its own, so a bright
    // saturated colour goes to white: pink tubes read lavender and the light they threw read pale. Here the brightest channel goes up
    // the curve and the others follow in proportion, keeping hue and saturation; only far above white does a tube's core go white-hot,
    // as it does in a photograph. (The user, 2026-11-21: "the Cyberpunk2077 radiance/color isn't there".)
    const { Fn, max, smoothstep, mix, vec3, vec4, renderOutput, uniform } = TSL;
    const exposure = this.exposure = uniform(1);
    const curve = (v) => v.mul(v.mul(2.51).add(0.03)).div(v.mul(v.mul(2.43).add(0.59)).add(0.14)).clamp(0, 1); // (Narkowicz's fit of ACES)
    const tone = Fn(([hdr]) => {
      const x = hdr.rgb.mul(exposure).toVar(), peak = max(x.r, max(x.g, x.b)).max(1e-5); // (colour only: scaling the alpha too made the brightest pixels see-through)
      const top = curve(peak); // (a core far above white goes toward white, keeping its hue on the way: never toward another hue)
      return vec4(mix(x.mul(top.div(peak)), vec3(top), smoothstep(2, 14, peak).mul(0.65)), 1);
    });
    pipe.outputColorTransform = false;
    pipe.outputNode = renderOutput(tone(lit.add(glow)), T.NoToneMapping, T.SRGBColorSpace);
    this.pipe = pipe; this.glow = glow; this.scenePass = scene;
    // R.bloom as the game uses it (strength, radius, threshold, enabled): the node's uniforms underneath. The threshold the game sets is
    // in the old renderer's units (0 to 1 on screen); here it is scaled into the scene's light by the exposure (Light.frame).
    const g = glow;
    R.bloom = { enabled: true, threshold: 0.86, setSize() {} /* the node sizes itself to the frame */, get strength() { return g.strength.value; }, set strength(v) { g.strength.value = v; }, get radius() { return g.radius.value; }, set radius(v) { g.radius.value = v; } };
  },

  // A place's pipelines compiled before its first frame. The club's first frame compiled 45 of them one after another, a 1.8 s freeze,
  // and 9 more next, 2 s (measured 2026-11-22). three's compileAsync compiles them together, off the page's thread, for each target a
  // frame draws into: the scene pass's, the haze pass's (its layer only), the light probe's. Meanwhile frames aren't drawn (the last one
  // stays on screen), 5 s at most.
  prepare(R) {
    const r = R.renderer; if (!this.ready || !this.scenePass || this.preparing) return;
    Light.envTexture();
    // (into stand-ins of each target, the same formats at 1 px: the real ones are read by the very frame (the probe is the room's light, the
    // scene pass's depth the haze's), and the scene pass resizes its own on its first frame, mid-compile: 2026-11-22, GPU validation errors)
    const D = this.dummies || (this.dummies = new Map()), like = (t) => { let d = D.get(t); if (!d) { d = t.clone(); d.setSize(1, 1); D.set(t, d); } return d; };
    const list = [[like(this.scenePass.renderTarget), R.camera], ...(this.hazePass ? [[like(this.hazePass.renderTarget), R.camera, this.hazeLayers.mask]] : []), [like(Light.cubeRT), Light.cube.children[0]]];
    // one at a time: three keeps one precompile's state, and a second begun before the first ended broke the first (2026-11-22). Each takes
    // its target and layers as it starts; the page's own are put back at once
    const run = async () => {
      for (const [target, camera, layers] of list) {
        const prev = r.getRenderTarget(), m = camera.layers.mask; let p = null;
        try { r.setRenderTarget(target); if (layers !== undefined) camera.layers.mask = layers; p = r.compileAsync(R.scene, camera); }
        catch (e) { console.warn('[gpu] prepare', e); } finally { camera.layers.mask = m; r.setRenderTarget(prev); }
        if (p) await p.catch((e) => console.warn('[gpu] prepare', e));
      }
    };
    const t0 = performance.now();
    this.preparing = Promise.race([run(), new Promise((ok) => setTimeout(ok, 5000))]).then(() => { this.prepared = Math.round(performance.now() - t0); this.preparing = null; });
  },

  frames: 0,
  frame(R) {
    if (!this.ready || (this.preparing && !window.__run)) return; this.frames++; // (the dev harness steps its frames itself, dev/drive.js: no wait there)
    // a new frame for three's nodes (its post passes redraw once per frame): three advances it from its own requestAnimationFrame loop,
    // which the game's dev harness stops (dev/harness.js); the game draws each frame itself, so a frame it draws is always a new one
    const nf = R.renderer._nodes && R.renderer._nodes.nodeFrame; if (nf && nf.frameId === this.lastFrameId) { nf.update(); R.renderer.info.frame = nf.frameId; } if (nf) this.lastFrameId = nf.frameId;
    Light.frame(R, this);
    this.glow.strength.value = R.bloom.enabled ? R.bloom.strength : 0;
    this.pipe.render();
  },

  // a place built by TownArt (js/town.js finish): its surfaces and its light made physical
  place(TA, L) { Light.place(TA, L, this); if (typeof R !== 'undefined' && R.renderer) this.prepare(R); },

  // the frame as a picture (a PNG data URL): drawn into a target of its own and read back, without the page's text over it. (The
  // canvas itself can't be read reliably: headless Chromium kept handing back an older frame, 2026-11-21.) Call after R.render().
  async still(R) {
    const r = R.renderer, s = r.getDrawingBufferSize(new T.Vector2()), w = s.x, h = s.y;
    let rt = this.stillRT; if (!rt || rt.width !== w || rt.height !== h) { if (rt) rt.dispose(); rt = this.stillRT = new T.RenderTarget(w, h); }
    r.setRenderTarget(rt); this.pipe.render(); r.setRenderTarget(null);
    const px = await r.readRenderTargetPixelsAsync(rt, 0, 0, w, h), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h); img.data.set(px.subarray(0, w * h * 4)); g.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  },
};

export async function start() {
  WGPU.adapter = navigator.gpu ? await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null) : null;
  const THREE = { ...T };
  // WebGL program text the old code splices into its shaders: never compiled here (WebGPU ignores onBeforeCompile), so it is empty
  THREE.ShaderChunk = new Proxy({}, { get: () => '' });
  THREE.ShaderLib = new Proxy({}, { get: () => ({ uniforms: {}, vertexShader: '', fragmentShader: '' }) });
  THREE.UniformsLib = new Proxy({}, { get: () => ({}) });
  THREE.UniformsUtils = { clone: cloneUniforms, merge: (list) => Object.assign({}, ...list.map(cloneUniforms)) };
  THREE.WebGLRenderer = InertRenderer;
  // a WebGL shader material can't draw here: hidden, and named in WGPU.missing, until it is carried across to nodes
  for (const k of ['ShaderMaterial', 'RawShaderMaterial']) {
    const Base = T[k];
    // (a figure's shader becomes the lit figure material, js/webgpu/figure.js: a constructor may hand back another object)
    THREE[k] = class extends Base { constructor(p) { const f = translate(p); if (f) return f; super(p); this.visible = false; WGPU.miss(madeAt(), k + ': hidden until carried across'); } };
  }
  window.THREE = THREE; window.TSL = TSL; window.WGPU = WGPU;
}
