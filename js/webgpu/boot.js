// The game on three.js r187's WebGPU renderer (2026-11-21), the default since 2026-11-23 (window.CS_GPU, index.html); r170's WebGL renderer
// on ?gl=1 or where the browser has no WebGPU. index.html runs start() before the game's scripts load: r187 goes where they look for three.js
// (window.THREE), and what the WebGL-era code reads that r187's WebGPU build does not have is stood in for here, in one place.
// WGPU.missing names each piece not carried across yet (a WebGL shader hidden, a WebGL-only step skipped), the file and line that made it.
import * as T from 'three/webgpu';
import * as TSL from 'three/tsl';
import { ClusteredLighting } from '../../vendor/three@0.187.0/examples/jsm/lighting/ClusteredLighting.js';
import { bloom } from '../../vendor/three@0.187.0/examples/jsm/tsl/display/BloomNode.js';
import { ssr } from '../../vendor/three@0.187.0/examples/jsm/tsl/display/SSRNode.js';
import { gaussianBlur } from '../../vendor/three@0.187.0/examples/jsm/tsl/display/GaussianBlurNode.js';
import { Light } from './light.js';
import { Air } from './air.js';
import { InertRenderer } from '../inert.js';
import { Figures, FigureMaterial } from './figure.js';
import { Effects } from './fx.js';
import { Screen } from './screen.js';
import { Fall } from './fall.js';
import { gradeAt, SLICE_GRADE } from './grade.js'; // (minute one's colour script, ?fall=2; the club slice's split tone)
import { Scars } from './scars.js';
import { CrowdGPU } from './crowd.js';
import { TownMaterial } from './townlook.js';
import { Looks } from './looks.js';
import { PencilGPU } from './pencil.js';
import { clubLook } from './clubshow.js';
import { TitleGPU } from './title.js';

// the club slice (?slice=club, CLAUDE.md's current focus): its frame antialiased and graded (Track 6A, 2026-11-30); every other mode as it was
const SLICE = typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search);

const cloneUniforms = (src) => { const out = {}; for (const [k, u] of Object.entries(src || {})) { const v = u && u.value; out[k] = { value: v && v.isTexture ? v : v && typeof v.clone === 'function' ? v.clone() : Array.isArray(v) ? v.map((x) => (x && x.clone ? x.clone() : x)) : v }; } return out; };

// where an object was made, for the list of what is missing: the first of the game's own files on the stack
const madeAt = () => { const m = (new Error().stack || '').match(/js\/(?!webgpu\/|inert\.js)[\w-]+\.js:\d+/); return m ? m[0] : 'unknown'; };

// Code that makes a WebGL renderer of its own (the title's intro, js/title.js) gets one that draws nothing (js/inert.js): it loads and
// runs, and its canvas stays blank until that code is carried across.
InertRenderer.made = () => WGPU.miss(madeAt(), 'its own WebGL renderer: draws nothing yet');

// a mesh mirrored (or mirrored back) across its own x: by its scale where three works its matrix out from it, else on the matrix itself (a
// figure's posed parts keep their own), its world matrix made again
const FLIP = new T.Vector3(-1, 1, 1);
const mirror = (o) => { if (o.matrixAutoUpdate) o.scale.x *= -1; else o.matrix.scale(FLIP); o.updateMatrixWorld(true); }; // (now: the game's scene doesn't work its matrices out at each draw)

export const WGPU = {
  on: true, ready: false, backend: '', T, TSL, missing: new Map(), Light, Effects, Screen, Fall, Scars, TownMaterial, Looks, Figures, FigureMaterial, clubLook, Pencil: PencilGPU, Title: TitleGPU, // (the title's solar system: js/webgpu/title.js)
  miss(where, what) { if (!this.missing.has(where)) this.missing.set(where, what); },

  // the renderer for js/render.js R.init. WebGPU where the browser has it, WebGL 2 under the same node materials where it doesn't.
  renderer(canvas) {
    if (this.inert) { const made = InertRenderer.made; InertRenderer.made = null; const r = this.r = new InertRenderer({ canvas }); InertRenderer.made = made; this.ready = true; this.backend = 'none'; return r; } // (the solo partner's hidden game, ?bot=1: never seen, no GPU context at all)
    // (WebGL 2 is chosen here when the browser has no WebGPU adapter: three's own fallback after a failed WebGPU start finds the canvas
    // already claimed and gets no WebGL context)
    const r = new T.WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', forceWebGL: !this.adapter || !!this.forceGL });
    const clear = r.clear.bind(r); r.clear = (...a) => (this.ready ? clear(...a) : undefined); // (the title's first clear can come before the start)
    const fallback = r._getFallback; if (fallback) r._getFallback = (e) => { this.startError = String((e && (e.stack || e.message)) || e); console.warn('[gpu] WebGPU did not start:', this.startError); return fallback(e); }; // (why WebGPU didn't start, kept: WGPU.startError)
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.lighting = new ClusteredLighting(); // forward+ clustered: a place's dozens of practical lights, each fragment shading only those near it
    // The game's own shader warm-ups (r.compile(scene, camera) here and there: the menu, the Playground, the streamer, the descent) are
    // three's compileAsync on r187: it threw inside its bindings on our depth texture, and run ahead of a frame it drew every later frame
    // black on the user's Mac (2026-11-22). Here they do nothing; warming is real draws (warm, below: the shader burn, and every place once
    // as it is built)
    Object.defineProperty(r, 'compile', { value: () => [], configurable: true }); Object.defineProperty(r, 'compileAsync', { value: () => Promise.resolve(), configurable: true }); // (r187's compile is a getter)
    // (Every new pipeline was asked for asynchronously here from 2026-11-22, so no frame waited on one. Taken out the same evening with
    // the ahead-of-time compile below, when the club drew black on the user's Mac: a new pipeline now costs the frame that first draws
    // it its compile.)
    // (a start that fails, or a device lost later (a driver reset, the GPU's memory gone, the browser's GPU process down), ends on a
    // reason and a reload, index.html CS_FAIL: it was an endless veil, or a frozen last frame in play, 2026-12-08)
    const fail = (why, e) => { this.lost = why; if (typeof window !== 'undefined' && window.CS_FAIL) window.CS_FAIL(why, e); };
    r.onDeviceLost = (i) => fail('The graphics device was lost (' + ((i && (i.reason || i.message)) || 'no reason given') + '). Reloading starts it again.'); // (WebGL 2's context lost; WebGPU's below)
    r.init().then(() => { this.ready = true; this.backend = r.backend.isWebGPUBackend ? 'webgpu' : 'webgl2'; console.log('[gpu] three r' + T.REVISION + ' on ' + this.backend + (this.adapter && this.adapter.info && this.backend === 'webgpu' ? ' · ' + [this.adapter.info.vendor, this.adapter.info.architecture, this.adapter.info.description].filter(Boolean).join(' ') : ''));
      if (typeof Gfx !== 'undefined' && Gfx.applyAA) { Gfx.applyAA(); if (typeof Menu !== 'undefined' && Menu.syncSettings) Menu.syncSettings(); } // (the backend known now: its samples, and the menu's choices)
      const dev = r.backend.device; if (dev && dev.lost) dev.lost.then((i) => { fail('The graphics device was lost (' + [i && i.reason, i && i.message].filter(Boolean).join(': ') + '). Reloading starts it again.'); }); },
      (e) => { this.startError = this.startError || String((e && (e.stack || e.message)) || e); fail("The graphics didn't start on this browser: " + ((e && e.message) || e), e); });
    this.r = r; return r;
  },

  // R's post chain as nodes: the scene with its normals and surface for reflections, screen-space reflections, bloom, tone mapping.
  // The old post shader's effects (vignette, impact cards, flashes, speed lines) are not carried across yet: R.post keeps their uniforms
  // so the game can go on writing them.
  post(R, PostShader) {
    if (this.inert) { R.post = { uniforms: cloneUniforms(PostShader.uniforms), enabled: true }; R.composer = null; R.bloom = { enabled: true, threshold: 0.86, strength: 0, radius: 0, setSize() {} }; this.pencil = () => {}; return; }
    const { pass, mrt, output, normalView, metalness, roughness, vec2, blendColor } = TSL;
    R.post = { uniforms: cloneUniforms(PostShader.uniforms), enabled: true }; R.composer = null;
    Screen.setup(this); // (the screen's effects, made new: js/webgpu/screen.js names what it doesn't draw yet)
    const pipe = new T.RenderPipeline(R.renderer);
    // (screen-space reflections only with ?ssr=1: on the club's floor r187's smeared at the foot of everything and copied the floor's own
    // light pools into it, 2026-11-21; the place's light probe gives glossy surfaces their reflections meanwhile, js/webgpu/light.js.
    // Without them the scene pass writes colour alone: the normals and surface buffers cost ~3 ms of a 4090's frame at 1600x900)
    const ssrOn = new URLSearchParams(location.search).get('ssr') === '1';
    // (the scene pass multisampled, 4x, everywhere: without it the dome's ribs and cables, floor seams, the 1-pixel stars and a figure's white
    // contour crawled and blinked with every move of the camera, the bloom blinking with them; ?aa=0 none, to compare)
    // (and Settings → Anti-aliasing since 2026-12-08: Off, or 4x; WebGL 2 also 2x. js/gfx.js applyAA changes it live)
    this.aaForced0 = ssrOn || /[?&]aa=0/.test(location.search);
    const scene = pass(R.scene, R.camera, { samples: typeof Gfx !== 'undefined' && Gfx.aaSamples ? Gfx.aaSamples() : this.aaForced0 ? 0 : 4 }), color = scene.getTextureNode('output');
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
    { const ub = haze.updateBefore.bind(haze); haze.updateBefore = (frame) => { const bg = R.scene.background; R.scene.background = null; try { return ub(frame); } finally { R.scene.background = bg; } }; } // (the air alone: the backdrop drawn into it came back blurred over the whole frame, a grey veil on the model viewer's sheet)
    // (no air in the place, as in Chapel Square: the pass and its blur skipped, once a frame of them has cleared to black.
    // Drawn anyway they cost a quarter-resolution scene pass and two blur passes a frame for nothing, 2026-11-27)
    const hazeBlur = gaussianBlur(haze.getTextureNode(), 1, 3); this.hazeOn = true;
    { const live = () => this.hazeOn || !this.hazeClear; for (const n of [haze, hazeBlur]) { const ub = n.updateBefore.bind(n); n.updateBefore = (frame) => (live() ? ub(frame) : undefined); } } // (undefined: done for the frame; false would ask again)
    this.sceneDepth = scene.getTextureNode('depth');
    // Only finite light goes on: a NaN or an infinity in one pixel (a surface's maths gone wrong somewhere) is spread by the blur and the
    // bloom over the whole frame, as black. Windows' GPUs drop a NaN at the min() below; a Mac's keep it: the club was all black on the
    // user's Mac, 2026-11-22, and drew on a PC. Tested on the bits, as an x != x test can be folded away by the shader compiler.
    const { floatBitsToUint, uint, select, float } = TSL;
    const finite = (x) => floatBitsToUint(x).bitAnd(uint(0x7f800000)).notEqual(uint(0x7f800000));
    const clean = TSL.Fn(([c]) => TSL.vec3(select(finite(c.r), c.r, float(0)), select(finite(c.g), c.g, float(0)), select(finite(c.b), c.b, float(0))).max(0));
    lit = clean(lit).add(clean(hazeBlur.rgb));
    lit = lit.min(6e4); // (nothing past what a half-float holds goes on to the bloom, which would spread it as black)
    lit = Screen.hdr(lit); // (a flash's light, the films' dark frame)
    const glow = bloom(lit, 0.45, 0.45, 1);
    // The tone curve keeps a light's colour. Film's curve (ACES, the old renderer's) takes each channel up it on its own, so a bright
    // saturated colour goes to white: pink tubes read lavender and the light they threw read pale. Here the brightest channel goes up
    // the curve and the others follow in proportion, keeping hue and saturation; only far above white does a tube's core go white-hot,
    // as it does in a photograph. (The user, 2026-11-21: "the Cyberpunk2077 radiance/color isn't there".)
    const { Fn, max, smoothstep, mix, vec3, vec4, renderOutput, uniform } = TSL;
    const exposure = this.exposure = uniform(1);
    // the minute's colour script (?fall=2: js/webgpu/fall.js GRADE): the shadows' tint, the highlights' tint, the saturation; all 1 is none
    const gLo = this.gLo = uniform(new T.Vector3(1, 1, 1)), gHi = this.gHi = uniform(new T.Vector3(1, 1, 1)), gSat = this.gSat = uniform(1);
    const curve = (v) => v.mul(v.mul(2.51).add(0.03)).div(v.mul(v.mul(2.43).add(0.59)).add(0.14)).clamp(0, 1); // (Narkowicz's fit of ACES)
    // (the slice's split tone kept off saturated colour and white-hot cores: grade.js SLICE_GRADE)
    const tint = (x0, lum) => { if (!SLICE) return mix(gLo, gHi, smoothstep(0.03, 0.9, lum)); const mx = max(x0.r, max(x0.g, x0.b)).max(1e-5), chroma = mx.sub(TSL.min(x0.r, TSL.min(x0.g, x0.b))).div(mx), keep = TSL.float(1).sub(chroma.mul(0.75)).mul(TSL.float(1).sub(smoothstep(1.1, 3.5, lum)));
      return mix(vec3(1), mix(gLo, gHi, smoothstep(0.03, 0.9, lum)), keep); };
    const tone = Fn(([hdr]) => {
      const x0 = hdr.rgb.mul(exposure), lum = TSL.dot(x0, vec3(0.2126, 0.7152, 0.0722)), x = mix(vec3(lum), x0, gSat).mul(tint(x0, lum)).toVar(), peak = max(x.r, max(x.g, x.b)).max(1e-5); // (colour only: scaling the alpha too made the brightest pixels see-through)
      const top = curve(peak); // (a core far above white goes toward white, keeping its hue on the way: never toward another hue)
      return vec4(mix(x.mul(top.div(peak)), vec3(top), smoothstep(2, 14, peak).mul(0.65)), 1);
    });
    pipe.outputColorTransform = false;
    const ldr = Screen.ldr(Screen.ldr0(TSL.convertToTexture(tone(lit.add(glow)))), this.sceneDepth); // (the ink frames, the Cut-in, speed lines, the hurt's red...)
    this.plainOut = pipe.outputNode = renderOutput(ldr, T.NoToneMapping, T.SRGBColorSpace);
    // the prologue's pencil over all of it, only while the montage is on the sheet (js/webgpu/pencil.js; its chain made the first time)
    this.pencil = (on) => { if (on && !this.pencilOut) this.pencilOut = renderOutput(PencilGPU.build(ldr, color, this.sceneDepth), T.NoToneMapping, T.SRGBColorSpace);
      const want = on ? this.pencilOut : this.plainOut; if (pipe.outputNode !== want) { pipe.outputNode = want; pipe.needsUpdate = true; } PencilGPU.live = on; };
    this.pipe = pipe; this.glow = glow; this.scenePass = scene;
    Effects.setup(R); // (the fight's effects, drawn new: js/webgpu/fx.js; its lights go in now, before any place is built)
    // R.bloom as the game uses it (strength, radius, threshold, enabled): the node's uniforms underneath. The threshold the game sets is
    // in the old renderer's units (0 to 1 on screen); here it is scaled into the scene's light by the exposure (Light.frame).
    const g = glow;
    R.bloom = { enabled: true, threshold: 0.86, setSize() {} /* the node sizes itself to the frame */, get strength() { return g.strength.value; }, set strength(v) { g.strength.value = v; }, get radius() { return g.radius.value; }, set radius(v) { g.radius.value = v; } };
  },

  // (A place's pipelines were compiled ahead of its first frame here, 2026-11-22, with three's compileAsync into stand-ins of the
  // frame's targets. On the user's Mac every frame after it drew black, with or without the stand-ins sharing anything, while a PC
  // drew; with it switched off the Mac drew. Taken out: a place's first frames compile what they draw, a freeze of a second or two.)

  frames: 0,
  frame(R) {
    if (!this.ready || this.inert) return; this.frames++;
    // a new frame for three's nodes (its post passes redraw once per frame): three advances it from its own requestAnimationFrame loop,
    // which the game's dev harness stops (dev/harness.js); the game draws each frame itself, so a frame it draws is always a new one
    const nf = R.renderer._nodes && R.renderer._nodes.nodeFrame; if (nf && nf.frameId === this.lastFrameId) { nf.update(); R.renderer.info.frame = nf.frameId; } if (nf) this.lastFrameId = nf.frameId;
    Light.frame(R, this);
    { const on = Air.any(R.scene); this.hazeClear = !on && !this.hazeOn; this.hazeOn = on; } // (the haze pass only while there is air: above)
    this.glow.strength.value = R.bloom.enabled && !(typeof FallDiag !== 'undefined' && FallDiag.off('bloom')) ? R.bloom.strength : 0; // (?off=bloom: js/falldiag.js)
    Effects.frame(R); Screen.frame(R, this); CrowdGPU.frame(R); // (a place's crowd, danced on the GPU: js/webgpu/crowd.js)
    // the bodies cast their own shadows, in the Sun's and the lamps' (2026-11-23, the user: "Shadow under Vee doesnt seem realtime, I always
    // have a generic circle under me": nothing cast one but the old round blob). Looked for about once a second, so a body made since is in
    if (this.frames % 60 === 1) R.scene.traverse((o) => { if (o.isMesh && !o.castShadow && o.material && o.material.isFigure) o.castShadow = true; });
    if (this.warmDue && --this.warmDue === 0) {
      this.warm(R, true);
      // (a fresh nodeFrame id after the warm pass so pipe.render below redraws the clean, un-mirrored scene into the 4x MSAA scenePass target)
      if (nf) { nf.update(); R.renderer.info.frame = nf.frameId; this.lastFrameId = nf.frameId; }
    }
    if (this.gLo) { const M = Fall.F2 && typeof Prologue !== 'undefined' && Prologue.M, D = M && M.def.id === 'windows' && M.f && M.f.dv, g = D && D.fall && !D.warm ? gradeAt(M.t + Fall.DIVE) : null; if (g) { this.gLo.value.set(...g[0]); this.gHi.value.set(...g[1]); this.gSat.value = g[2]; } else if (SLICE) { this.gLo.value.set(...SLICE_GRADE.lo); this.gHi.value.set(...SLICE_GRADE.hi); this.gSat.value = SLICE_GRADE.sat; } else if (this.gSat.value !== 1 || this.gLo.value.x !== 1) { this.gLo.value.set(1, 1, 1); this.gHi.value.set(1, 1, 1); this.gSat.value = 1; } }
    this.pipe.render();
    if (R.cutCrop) { R.cutCrop = false; R.camera.clearViewOffset(); } // (the Cut-in's punch-in is this frame's only: render.js cutFrame)
  },

  // The shader burn on WebGPU (js/gfx.js Gfx.burn, behind the title): each of its stages drawn once for real, through the frame's own
  // passes, with everything in the scene drawn whether the camera sees it or not and every effect given one invisible instance, so each
  // pipeline the game will need is made now rather than on its first use in play (the user, 2026-11-23: "every single thing freeze's for the
  // first time I use it"). Real draws, not three's compileAsync, which drew every later frame black on the user's Mac (2026-11-22).
  warm(R, inFrame = false) {
    if (!this.ready) return 0;
    const n0 = this.pipelines(R), undo = [];
    // (everything drawn: culling off, and every hidden mesh shown for this one frame, unless its material is a stand-in that can't draw
    // here; hidden groups stay hidden: showing every one, 2026-11-23, made a minute of compiling and stopped the frame)
    R.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.frustumCulled) { o.frustumCulled = false; undo.push(() => (o.frustumCulled = true)); } if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !o.visible && !(o.material && o.material.visible === false)) { o.visible = true; undo.push(() => (o.visible = false)); } });
    // (but a figure's do show: the hero not in play is kept built and hidden for a switch, and its draws, drawn first at the switch, were a
    // 65 ms hitch on switching to Clyde in the yard, 2026-11-23; a figure's parts are the ones with the figure material, js/webgpu/figure.js)
    R.scene.traverse((o) => { if (!o.isMesh || !o.material || !o.material.kind) return; for (let p = o.parent; p && p !== R.scene; p = p.parent) if (!p.visible) { p.visible = true; undo.push(() => (p.visible = false)); } });
    // (and a figure's parts drawn a second time mirrored: a pipeline is its winding's, and a part drawn mirrored in play, as Clyde's cloth was
    // at a switch, needed its own)
    const figs = []; R.scene.traverse((o) => { if (o.isMesh && o.material && o.material.kind) figs.push(o); });
    const fx = Effects.warmOn();
    try { if (inFrame) this.pipe.render(); else R.render();
      // (straight into the scene pass's own target: the frame's passes draw the scene once a frame, so a second pipe.render drew nothing)
      const r = R.renderer, rt = this.scenePass && this.scenePass.renderTarget;
      for (const o of figs) mirror(o); try { if (rt) { const was = r.getRenderTarget(); r.setRenderTarget(rt); r.render(R.scene, R.camera); r.setRenderTarget(was); } else R.render(); } finally { for (const o of figs) mirror(o); }
    } finally { for (const u of undo.reverse()) u(); Effects.warmOff(fx); }
    return this.pipelines(R) - n0;
  },
  // the burn's way (2026-11-23): a stage's materials a few at a time, a frame each, the rest of the scene hidden, so no frame waits on more
  // than a few shaders compiling (drawn whole in one frame, a Mac's browser froze for some 15 s at launch: the user). alive(): the burn still
  // wanted (a press of Play ends it); next(): a yield to the page between batches
  async warmChunks(R, alive = () => true, next = () => new Promise((r) => setTimeout(r, 0)), per = 2, breath = 60, onStep = null, nap = (ms) => new Promise((res) => setTimeout(res, ms))) {
    if (!this.ready) return 0;
    this.warmDue = 0; // (this is the place's warming: not again all at once)
    const n0 = this.pipelines(R), byMat = new Map(), all = [];
    R.scene.traverse((o) => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return; all.push(o); for (const m of [].concat(o.material)) { if (m.visible === false) continue; if (!byMat.has(m)) byMat.set(m, []); byMat.get(m).push(o); } });
    const mats = [...byMat.keys()], keep = all.map((o) => [o, o.visible, o.frustumCulled]);
    const r = R.renderer, rt = this.scenePass && this.scenePass.renderTarget;
    if (rt && (rt.width < 2 || rt.height < 2)) { const sz = r.getDrawingBufferSize(new T.Vector2()); rt.setSize(Math.max(2, sz.x), Math.max(2, sz.y)); }
    try {
      for (let i = 0; i < mats.length; i += per) {
        if (!alive()) break;
        for (const o of all) o.visible = false; const shown = [];
        for (const m of mats.slice(i, i + per)) for (const o of byMat.get(m)) { o.visible = true; o.frustumCulled = false; for (let p = o.parent; p && !p.visible; p = p.parent) { p.visible = true; shown.push(p); } }
        const fx = i === 0 ? Effects.warmOn() : null;
        // (the scene pass alone, into its own target so the pipelines are the frame's; restore visibility synchronously before awaiting the GPU,
        // so Play starting during the wait never inherits hidden meshes or shown hidden heroes)
        const draw = () => { if (rt) { const was = r.getRenderTarget(); r.setRenderTarget(rt); r.render(R.scene, R.camera); r.setRenderTarget(was); } else R.render(); };
        const figs = mats.slice(i, i + per).filter((m) => m.kind).flatMap((m) => byMat.get(m)).filter((o) => o.isMesh); // (a figure's parts mirrored too, as warm())
        try { draw(); if (figs.length) { for (const o of figs) mirror(o); try { draw(); } finally { for (const o of figs) mirror(o); } } }
        finally { if (fx) Effects.warmOff(fx); for (const [o, v, f] of keep) { o.visible = v; o.frustumCulled = f; } for (const g of shown) g.visible = false; }
        const dev = r.backend && r.backend.device; if (dev) await dev.queue.onSubmittedWorkDone();
        if (!alive()) break;
        if (breath) await nap(breath); if (onStep) onStep(Math.min(1, (i + per) / mats.length)); // (a breath between batches, so the title draws a few frames: with six a batch and none, its solar system stalled up to 2.8 s, 2026-11-23)
        if (!alive()) break;
        await next();
      }
    } finally { for (const [o, v, f] of keep) { o.visible = v; o.frustumCulled = f; } }
    return this.pipelines(R) - n0;
  },
  pipelines(R) { const p = R.renderer._pipelines; return p && p.caches ? p.caches.size : 0; },

  // a place built by TownArt (js/town.js finish): its surfaces and its light made physical
  place(TA, L) { Light.place(TA, L, this); this.warmDue = 2; }, // (and drawn whole once, two frames on, so nothing of it compiles later when you turn to it)

  // the frame as a picture (a PNG data URL): drawn into a target of its own and read back, without the page's text over it. (The
  // canvas itself can't be read reliably: headless Chromium kept handing back an older frame, 2026-11-21.) Call after R.render().
  async still(R) {
    if (this.backend === 'webgl2') { this.pipe.render(); return R.renderer.domElement.toDataURL('image/png'); } // (WebGL 2: read in the same task as the draw; a target read back asynchronously crashed its GPU process)
    const r = R.renderer, s = r.getDrawingBufferSize(new T.Vector2()), w = s.x, h = s.y;
    let rt = this.stillRT; if (!rt || rt.width !== w || rt.height !== h) { if (rt) rt.dispose(); rt = this.stillRT = new T.RenderTarget(w, h); }
    r.setRenderTarget(rt); this.pipe.render(); r.setRenderTarget(null);
    const px = await r.readRenderTargetPixelsAsync(rt, 0, 0, w, h), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h); img.data.set(px.subarray(0, w * h * 4)); g.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  },
};

export async function start() {
  WGPU.adapter = !WGPU.inert && !WGPU.forceGL && navigator.gpu ? await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null) : null;
  const THREE = { ...T };
  // WebGL program text the old code splices into its shaders: never compiled here (WebGPU ignores onBeforeCompile), so it is empty
  THREE.ShaderChunk = new Proxy({}, { get: () => '' });
  THREE.ShaderLib = new Proxy({}, { get: () => ({ uniforms: {}, vertexShader: '', fragmentShader: '' }) });
  THREE.UniformsLib = new Proxy({}, { get: () => ({}) });
  THREE.UniformsUtils = { clone: cloneUniforms, merge: (list) => Object.assign({}, ...list.map(cloneUniforms)) };
  THREE.WebGLRenderer = InertRenderer;
  // a typed array made in another realm (the suits' body charts, dress.js) is one WebGPU's vertex formats don't recognise (matched by
  // constructor): a buffer attribute copies it into this page's own
  const own = (arr) => { const C = arr && ArrayBuffer.isView(arr) && globalThis[arr.constructor.name]; return C && !(arr instanceof C) ? new C(arr) : arr; };
  THREE.BufferAttribute = class extends T.BufferAttribute { constructor(array, ...rest) { super(own(array), ...rest); } };
  THREE.InstancedBufferAttribute = class extends T.InstancedBufferAttribute { constructor(array, ...rest) { super(own(array), ...rest); } };
  // WebGPU reads 8- and 16-bit vertex data only in twos and fours (no single byte, no three): such an attribute given to a geometry is
  // carried as floats, its normalisation worked in (2026-11-23: the cast's one-byte finish, aFinish, broke every body that has it). An
  // index is never one (setIndex, not setAttribute)
  const SMALL = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array], setAttr = T.BufferGeometry.prototype.setAttribute;
  T.BufferGeometry.prototype.setAttribute = function (name, a) {
    if (a && a.isBufferAttribute && !a.isInterleavedBufferAttribute && (a.itemSize === 1 || a.itemSize === 3) && SMALL.some((C) => a.array instanceof C)) {
      const max = a.array instanceof Int8Array ? 127 : a.array instanceof Int16Array ? 32767 : a.array instanceof Uint16Array ? 65535 : 255, k = a.normalized ? 1 / max : 1;
      const f = new (a.isInstancedBufferAttribute ? T.InstancedBufferAttribute : T.BufferAttribute)(Float32Array.from(a.array, (v) => Math.max(v * k, -1)), a.itemSize, false, ...(a.isInstancedBufferAttribute ? [a.meshPerAttribute] : []));
      f.name = a.name; f.usage = a.usage; a = f;
    }
    return setAttr.call(this, name, a);
  };
  // An unlit material of the old game (a blade and its glowing edge, a scarf, a lit door's edges, a glint, a sprite) was given its colour as
  // the camera shows it, 1 being white, past 1 for a glow. In the light system's units (js/webgpu/light.js) that is a surface giving off
  // that many of the camera's whites, so its colour is scaled by the camera's white. (2026-11-22: a blade's streak glow and its parry
  // flare were all but black on WebGPU, the user: "alot of Vee's VFX missing, like around her sword and charging up".) The game's new
  // materials (the places', the figures', the effects') are node materials made in their own units, and never come through here.
  for (const [k, Node] of [['MeshBasicMaterial', T.MeshBasicNodeMaterial], ['SpriteMaterial', T.SpriteNodeMaterial], ['LineBasicMaterial', T.LineBasicNodeMaterial], ['PointsMaterial', T.PointsNodeMaterial]]) {
    if (!Node) continue;
    THREE[k] = class extends Node { setupDiffuseColor(builder) { super.setupDiffuseColor(builder); TSL.diffuseColor.assign(TSL.vec4(TSL.diffuseColor.rgb.mul(Light.whiteNode()), TSL.diffuseColor.a)); } };
  }
  // a WebGL shader material: the game makes none now (its looks are node materials, 2026-11-26); one that turns up (new code, a library)
  // is hidden and named in WGPU.missing
  for (const k of ['ShaderMaterial', 'RawShaderMaterial']) {
    const Base = T[k];
    THREE[k] = class extends Base { constructor(p) { super(p); this.visible = false; WGPU.miss(madeAt(), k + ': a WebGL shader, which nothing here draws'); } };
  }
  window.THREE = THREE; window.TSL = TSL; window.WGPU = WGPU;
}
