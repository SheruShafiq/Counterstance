// ─── Counterstance · the pencil: the montage drawn by a hand that grows up with the child (CS-030; the user, 2026-10-12), localhost ─────
// The user, 2026-10-12, on the storyboard's pencil frames: "it looks way better unlit so as pencil sketches than it does with actual lighting
// ... the whit ebg with pencil like lines looks great as a stylistic choice and maybe should be our go to look for all flashbacks? Maybe not
// necessarily this exact look but a similar idea?" (FB-591); on the sheet where each age had its own hand (dev/tools/styles.mjs): "I like the
// idea of things growing alongside the art style, Iam a huge fan of Prncess Kaguya"; "I like the growing up progression alot, it's good"
// (FB-593, decided: a blank sheet, crayon, pencil, charcoal and wash Kaguya's way, ink over light, the present).
// One rule, keyed to the montage's clock (the song's, Descent.SLOTS): the child's age runs through the montage (Descent.ageAt) and the hand
// matures with it (HAND: the sheet's rows as anchors, read between); never a filter per shot. It begins on the push into the mother's window
// (the picture whites to a blank sheet), the birth draws itself in, and the wedding hands the sheet back to the game's own look by the doors.
// How: two passes on the game's own composer (render.js). The first, right after the scene, reads the scene's depth (a depth texture hung on
// the antialiased target; three resolves it with the colour) and writes where the shapes break, thin and fat, the lit detail's own edges and
// the distance: so the lines follow the shapes, not the light, and don't swim as the light moves (FB-591's worry, 2026-10-12). The last,
// after the OutputPass in display colour, lays the paper, the tone, the wash and the lines. No canvas, no light, no material of the game
// touched (docs/guide/cinematics.md §5, §8). Settings → Story prologue → Pencil (0 to 100; 0 is today's look); localhost only (DEV_HOST).
'use strict';

const PencilEdgeShader = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uNear: { value: 0.1 }, uFar: { value: 1200 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform vec2 uRes; uniform float uNear, uFar; varying vec2 vUv;
    float zAt(vec2 uv){ float d = texture2D(tDepth, uv).r; return 2.0 * uNear * uFar / (uFar + uNear - (d * 2.0 - 1.0) * (uFar - uNear)); }
    float edge(float r, float zc){ vec2 px = r / uRes; float wc = 1.0 / zc;
      float ex = abs(1.0 / zAt(vUv - vec2(px.x, 0.0)) + 1.0 / zAt(vUv + vec2(px.x, 0.0)) - 2.0 * wc);
      float ey = abs(1.0 / zAt(vUv - vec2(0.0, px.y)) + 1.0 / zAt(vUv + vec2(0.0, px.y)) - 2.0 * wc);
      return smoothstep(0.012, 0.05, max(ex, ey) * zc); }
    float lum(vec2 uv){ vec3 c = texture2D(tDiffuse, uv).rgb; return pow(clamp(dot(c, vec3(0.3, 0.59, 0.11)), 0.0, 1.0), 0.38); }
    void main(){ float zc = zAt(vUv); vec2 px = 1.0 / uRes;
      float thin = edge(1.0, zc), fat = edge(3.0, zc);
      float gx = lum(vUv + vec2(px.x, 0.0)) - lum(vUv - vec2(px.x, 0.0)), gy = lum(vUv + vec2(0.0, px.y)) - lum(vUv - vec2(0.0, px.y));
      float lit = smoothstep(0.18, 0.45, length(vec2(gx, gy)));
      gl_FragColor = vec4(thin, fat, lit, clamp(zc / 60.0, 0.0, 1.0)); }`,
};
// (edge: the second difference of 1/z over r pixels is zero across any one plane however it leans, since 1/z is linear on the screen, and
// jumps where one shape ends and another begins; so it is a shape's line, never a floor's shading. thin at 1 px, fat at 3; lit: the lifted
// luminance's own edges, for the lit detail a drawing would still trace (a window's cross, the cans); the distance, so the far ground stays paper)

const PencilPaperShader = {
  uniforms: {
    tDiffuse: { value: null }, tEdge: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
    uP: { value: 0 }, uReveal: { value: 1 }, uLit: { value: 1 },
    uWidth: { value: 0.3 }, uWarp: { value: 1 }, uWarpF: { value: 0.08 }, uBrk: { value: 0 }, uWax: { value: 0 }, uJit: { value: 0 }, uLineK: { value: 1 }, uCrayon: { value: 0 },
    uTone: { value: 0 }, uHatch: { value: 0 }, uPools: { value: 0 }, uDebug: { value: 0 }, uSat: { value: 1 }, uShow: { value: 0 }, uDissolve: { value: 0 }, uLum: { value: 0.4 },
    uInk: { value: new THREE.Vector3(0.1, 0.1, 0.1) }, uPaper: { value: new THREE.Vector3(0.96, 0.95, 0.92) }, uToneCol: { value: new THREE.Vector3(0.1, 0.1, 0.1) },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse, tEdge; uniform vec2 uRes; uniform float uTime, uP, uReveal, uLit, uWidth, uWarp, uWarpF, uBrk, uWax, uJit, uLineK, uCrayon, uTone, uHatch, uPools, uSat, uShow, uDissolve, uLum, uDebug;
    uniform vec3 uInk, uPaper, uToneCol; varying vec2 vUv;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      vec2 px = vUv * uRes; vec3 scene = texture2D(tDiffuse, vUv).rgb;
      float sd = uJit * floor(uTime * 12.0) * 7.31;
      vec2 w = (vec2(vn(px * uWarpF + sd), vn(px * uWarpF + 9.7 + sd)) - 0.5) * 2.0 * uWarp;
      vec4 E = texture2D(tEdge, vUv + w / uRes);
      if (uDebug > 0.5) { gl_FragColor = vec4(E.rgb, 1.0); return; } // (the harness's debug view: thin, fat, the lit detail)
      float far = 1.0 - 0.75 * smoothstep(0.25, 0.8, E.a);
      float line = max(max(E.r, E.g * uWidth), E.b * uLum) * far;
      float grain = h21(px), charc = smoothstep(0.25, 0.6, vn(px / 5.0)) * 0.8 + 0.2, wax = step(0.35, grain) * 0.7 + 0.3;
      line *= mix(1.0, mix(charc, wax, uWax), uBrk);
      vec2 b = min(vUv, 1.0 - vUv); float diss = mix(1.0, smoothstep(0.0, 0.3, min(b.x, b.y) + 0.14 * (vn(px / 30.0) - 0.5)), uDissolve);
      float vis = smoothstep(0.0, 0.3, uReveal * 1.3 - vn(px / 9.0));
      line *= uLineK * (0.25 + 0.75 * diss) * vis;
      vec3 ink = mix(uInk, scene.r >= scene.b ? vec3(0.84, 0.36, 0.16) : vec3(0.16, 0.27, 0.67), uCrayon);
      float L = pow(dot(scene, vec3(0.3, 0.59, 0.11)), 0.38);
      vec3 col = uPaper;
      float hatch = mix(1.0, smoothstep(0.32, 0.46, abs(fract((px.x + px.y) * 0.14) - 0.5)) * 1.6, uHatch);
      col = mix(col, uToneCol, clamp(smoothstep(0.45, 0.85, 1.0 - L) * uTone * hatch, 0.0, 1.0) * far * diss * vis);
      vec2 o = (10.0 * uRes.y / 720.0) / uRes, o2 = o * 2.2; vec3 bl = (texture2D(tDiffuse, vUv + o).rgb + texture2D(tDiffuse, vUv - o).rgb + texture2D(tDiffuse, vUv + vec2(o.x, -o.y)).rgb + texture2D(tDiffuse, vUv - vec2(o.x, -o.y)).rgb
        + texture2D(tDiffuse, vUv + vec2(o2.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(o2.x, 0.0)).rgb + texture2D(tDiffuse, vUv + vec2(0.0, o2.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, o2.y)).rgb) * 0.125;
      float br = max(bl.r, max(bl.g, bl.b)); vec3 hue = bl / (br + 1e-3);
      float pool = smoothstep(0.33, 0.85, br) * (0.6 + 0.4 * vn(px / 9.0)) * diss * uPools;
      col = mix(col, 0.55 + 0.45 * hue * uSat, pool);
      col = mix(col, scene, uShow);
      col = mix(col, ink, clamp(line, 0.0, 1.0));
      col += (grain - 0.5) * 0.025 * (1.0 - uShow);
      col *= mix(1.0, uLit, 0.85 * (1.0 - uShow));
      gl_FragColor = vec4(mix(scene, col, uP), 1.0); }`,
};
// (the hand wanders: the line is read a little away from where it is, by a coarse noise (crayon 3.5 px, pencil 0.6); frantic, that wander
// jumps a dozen times a second. Broken strokes: charcoal by a 5 px noise and the grain, crayon's wax by the grain alone. The frame's borders
// dissolve into paper (Kaguya's unfinished edges); the birth's sheet draws itself in by a noise sweeping up (uReveal). The paper, then a tone
// where the scene is dark (graphite's shading), pale pools of colour where there is light (the wash: the scene read 10 and 22 px around, the
// sheet's wide bleed past the line), the scene itself through the paper (ink over light), the lines in ink, the paper's tooth. Rule 3 on paper: a parry
// cuts the world's light and the sheet dims with it (uLit), the ambers staying in the wash (FB-594: "as long as the ambers/sparks are there"))

class PencilEdgePass extends ShaderPass {
  constructor() { super(PencilEdgeShader); this.needsSwap = false; this.rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false }); this.rt.texture.minFilter = this.rt.texture.magFilter = THREE.LinearFilter; }
  setSize(w, h) { this.rt.setSize(w, h); this.uniforms.uRes.value.set(w, h); }
  render(renderer, writeBuffer, readBuffer) { // (into its own target: the composer's buffers go on untouched)
    this.uniforms.tDiffuse.value = readBuffer.texture; this.uniforms.tDepth.value = R.composer.renderTarget1.depthTexture; this.uniforms.uNear.value = R.camera.near; this.uniforms.uFar.value = R.camera.far;
    renderer.setRenderTarget(this.rt); this.fsQuad.render(renderer);
  }
}

const Pencil = {
  // the hand at each age (the sheet's rows, dev/tools/styles.mjs GROW), read between by the child's age (Descent.AGES: the memories' dates):
  // width: the fat edge's share · warp: px the stroke wanders, warpF: how coarse · brk: how broken, wax: crayon's break instead of charcoal's ·
  // jit: frantic (the wander moves in time) · ink and lineK · crayon: the scene's own hue, warm or cool, instead of ink · tone: a tone where the
  // scene is dark, toneCol its colour · pools: colour where there is light, sat its saturation · show: the scene itself through the paper ·
  // paper · dissolve: the frame's unfinished borders · lum: the lit detail's own edges · hatch: the tone as pencil hatching (1) or a smudge (0)
  HAND: [
    [0, { width: 0.3, warp: 1.2, warpF: 0.08, brk: 0.15, wax: 0, jit: 0, ink: [70, 70, 76], lineK: 0.7, crayon: 0, tone: 0, hatch: 0, toneCol: [30, 30, 34], pools: 0, sat: 0.75, show: 0, paper: [246, 243, 236], dissolve: 0, lum: 0.4 }], // birth: a blank sheet drawing itself in
    [1.05, { width: 1, warp: 3.5, warpF: 0.05, brk: 0.6, wax: 1, jit: 0, ink: [214, 92, 40], lineK: 1, crayon: 1, tone: 0, hatch: 0, toneCol: [30, 30, 34], pools: 0, sat: 1, show: 0, paper: [248, 244, 232], dissolve: 0, lum: 0.5 }], // first steps: crayon, a toddler's scrawl
    [6.5, { width: 0.25, warp: 1, warpF: 0.05, brk: 0.1, wax: 0, jit: 0, ink: [30, 30, 34], lineK: 0.85, crayon: 0, tone: 0.14, hatch: 1, toneCol: [30, 30, 34], pools: 0, sat: 0.75, show: 0, paper: [246, 243, 236], dissolve: 0, lum: 0.5 }], // 6-8: loose pencil
    [13.9, { width: 0.6, warp: 3, warpF: 0.08, brk: 0.55, wax: 0, jit: 1, ink: [44, 38, 34], lineK: 1, crayon: 0, tone: 0.1, hatch: 0.4, toneCol: [90, 100, 120], pools: 0.55, sat: 0.75, show: 0, paper: [246, 243, 236], dissolve: 1, lum: 0.35 }], // 14: charcoal, frantic in the fight
    [18.2, { width: 0.2, warp: 1.2, warpF: 0.08, brk: 0.5, wax: 0, jit: 0, ink: [44, 38, 34], lineK: 0.8, crayon: 0, tone: 0.12, hatch: 0, toneCol: [90, 100, 120], pools: 0.55, sat: 0.75, show: 0, paper: [246, 243, 236], dissolve: 1, lum: 0.35 }], // 18-19: charcoal and wash, calm
    [19.3, { width: 0.2, warp: 1, warpF: 0.08, brk: 0.45, wax: 0, jit: 0, ink: [44, 38, 34], lineK: 0.8, crayon: 0, tone: 0.12, hatch: 0, toneCol: [90, 100, 120], pools: 0.75, sat: 1, show: 0, paper: [246, 243, 236], dissolve: 1, lum: 0.35 }], // the proposal: more colour in the wash
    [19.6, { width: 0.5, warp: 0.5, warpF: 0.08, brk: 0.15, wax: 0, jit: 0, ink: [34, 28, 24], lineK: 1, crayon: 0, tone: 0, hatch: 0, toneCol: [34, 28, 24], pools: 0, sat: 1, show: 0.6, paper: [246, 243, 236], dissolve: 0.5, lum: 0.5 }], // the wedding: nearly the game, ink over light
    [20, { width: 0.1, warp: 0, warpF: 0.1, brk: 0, wax: 0, jit: 0, ink: [34, 28, 24], lineK: 0, crayon: 0, tone: 0, hatch: 0, toneCol: [34, 28, 24], pools: 0, sat: 1, show: 1, paper: [246, 243, 236], dissolve: 0, lum: 0.5 }], // the present: the game's own look, at the chapel doors
  ],
  handAt(age) { // the two rows round the age, every number read between them
    const H = this.HAND; let i = 0; while (i < H.length - 2 && age > H[i + 1][0]) i++; const [a0, A] = H[i], [a1, B] = H[i + 1], k = clamp01((age - a0) / (a1 - a0)), out = {};
    for (const key in A) out[key] = Array.isArray(A[key]) ? A[key].map((v, j) => lerp(v, B[key][j], k)) : lerp(A[key], B[key], k);
    return out;
  },
  edge: null, paper: null, live: false, warmed: false, depth: null,
  strength() { const v = Settings.get('pencil'); return clamp01((v == null ? 100 : +v) / 100); }, // (no row of its own in input.js until approved: 100 is the code's default)
  // on while the montage runs on localhost: from the push into the chosen window to the chapel doors
  wanted() { if (!DEV_HOST || typeof Prologue === 'undefined' || !Prologue.live || !Prologue.montage || !Prologue.M || this.strength() <= 0) return false; const M = Prologue.M; return !!Descent.SLOTS[M.def.id] || (M.def.id === 'windows' && !!M.f.picked); },
  ensure() { if (this.edge || !R.composer) return; this.edge = new PencilEdgePass(); this.paper = new ShaderPass(PencilPaperShader); this.paper.uniforms.tEdge.value = this.edge.rt.texture; this.edge.enabled = this.paper.enabled = false; R.composer.insertPass(this.edge, 1); R.composer.addPass(this.paper); },
  hang() { const rt = R.composer.renderTarget1; if (rt.depthTexture) return; const d = this.depth || (this.depth = new THREE.DepthTexture(rt.width, rt.height)); d.type = THREE.UnsignedIntType; d.format = THREE.DepthFormat; rt.depthTexture = d; rt.dispose(); }, // (the scene's depth, resolved with its colour)
  unhang() { const rt = R.composer.renderTarget1; if (!rt.depthTexture) return; rt.depthTexture = null; rt.dispose(); if (this.depth) { this.depth.dispose(); this.depth = null; } },
  // both programs compiled under the descent's white (Descent.build), not on the first frame they're needed (cinematics.md §5)
  warm() { if (this.warmed || !R.composer) return; this.ensure(); this.warmed = true; this.hang(); const r = R.renderer, rt = R.composer.renderTarget1, was = r.getRenderTarget();
    try { this.edge.render(r, null, rt); this.paper.uniforms.tDiffuse.value = rt.texture; this.paper.uniforms.uP.value = 0; r.setRenderTarget(this.edge.rt); this.paper.fsQuad.render(r); } catch (e) { /* compiled on its first frame instead */ } r.setRenderTarget(was); },
  on() { this.ensure(); if (!this.edge) return; this.hang(); this.edge.enabled = this.paper.enabled = true; this.live = true; },
  off() { if (this.edge) this.edge.enabled = this.paper.enabled = false; this.live = false; this.P = 0; this.age = null; this.unhang(); const ui = document.getElementById('pro-ui'); if (ui) ui.classList.remove('paper'); },
  // every frame, before the composer runs (R.render, wrapped below): where the montage is, what the hand is, and the uniforms from it
  frame() {
    if (!this.wanted()) { if (this.live) this.off(); return; } if (!this.live) { this.on(); if (!this.live) return; }
    const M = Prologue.M, S = Descent.SLOTS[M.def.id]; let P, age, reveal;
    if (!S) { P = clamp01((M.f.T - 0.25) / 1.1); age = 0; reveal = 0; } // (the push into the window: the picture whites to a blank sheet)
    else { P = 1; age = Descent.ageAt(M) ?? 0; reveal = clamp01((Descent.montageT(M) - Descent.SLOTS.birth[0]) / 4); } // (the birth draws itself in over its first four seconds)
    const h = this.handAt(age), U = this.paper.uniforms, k = this.strength(); this.age = age; this.P = P * k;
    U.uP.value = P * k; U.uReveal.value = reveal; U.uLit.value = FX.lit; U.uTime.value = Time.real; U.uRes.value.set(this.edge.rt.width, this.edge.rt.height);
    U.uDebug.value = navigator.webdriver && window.__pencilDebug ? 1 : 0; // (the edge texture itself, for the harness's eyes only: dev/scenarios/pencil-ages.js --arg debug=1; no setting reaches it, HQ 2026-10-25)
    for (const key of ['width', 'warp', 'warpF', 'brk', 'wax', 'jit', 'lineK', 'crayon', 'tone', 'hatch', 'pools', 'sat', 'show', 'dissolve', 'lum']) U['u' + key[0].toUpperCase() + key.slice(1)].value = h[key];
    U.uInk.value.set(h.ink[0] / 255, h.ink[1] / 255, h.ink[2] / 255); U.uPaper.value.set(h.paper[0] / 255, h.paper[1] / 255, h.paper[2] / 255); U.uToneCol.value.set(h.toneCol[0] / 255, h.toneCol[1] / 255, h.toneCol[2] / 255);
    const ui = document.getElementById('pro-ui'); if (ui) ui.classList.toggle('paper', P * k > 0.5 && h.show < 0.5); // (the overlay in ink on the sheet; white again as the game shows through)
  },
};
{ const r0 = R.render; R.render = function () { Pencil.frame(); return r0.apply(this, arguments); }; }
// Settings → Story prologue → Pencil: its row, after the prologue's (prologue.js puts that one beside "Skip the intro")
{ const near = document.getElementById('s-prologue'), row = near && near.closest('.set');
  if (row && !document.getElementById('s-pencil')) { const r = document.createElement('div'); r.className = 'set'; r.setAttribute('data-dev', ''); r.hidden = !DEV_HOST;
    r.innerHTML = '<label for="s-pencil">Pencil</label><div class="ctl"><input type="range" id="s-pencil" min="0" max="100" step="5"><output id="o-pencil"></output></div><p class="d">The montage drawn by a hand that grows up with the child: a blank sheet at the birth, crayon, pencil, charcoal and wash, ink over light at the wedding, the game\'s own look at the chapel doors. 0 is today\'s look.</p>'; row.after(r);
    const el = r.querySelector('input'), o = r.querySelector('output'), fmt = (v) => (v <= 0 ? 'OFF' : `${v}%`); el.value = Math.round(Pencil.strength() * 100); o.textContent = fmt(+el.value);
    el.addEventListener('input', () => { Settings.set('pencil', +el.value); o.textContent = fmt(+el.value); }); } }
