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
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uNear: { value: 0.1 }, uFar: { value: 1200 }, uMode: { value: 0 }, uInvProj: { value: new THREE.Matrix4() }, uFocal: { value: 600 }, uCamRot: { value: new THREE.Matrix3() }, uKey: { value: new THREE.Vector3(-0.45, 0.75, 0.5).normalize() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform vec2 uRes; uniform float uNear, uFar, uMode, uFocal; uniform mat4 uInvProj; uniform mat3 uCamRot; uniform vec3 uKey; varying vec2 vUv;
    vec3 vp(vec2 uv){ vec4 p = uInvProj * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).r * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    vec3 nAt(vec2 uv, vec2 px){ vec3 c = vp(uv), l = vp(uv - vec2(px.x, 0.0)), r = vp(uv + vec2(px.x, 0.0)), d = vp(uv - vec2(0.0, px.y)), u = vp(uv + vec2(0.0, px.y));
      vec3 dx = abs(r.z - c.z) < abs(c.z - l.z) ? r - c : c - l, dy = abs(u.z - c.z) < abs(c.z - d.z) ? u - c : c - d; return normalize(cross(dx, dy)); }
    float zAt(vec2 uv){ float d = texture2D(tDepth, uv).r; return 2.0 * uNear * uFar / (uFar + uNear - (d * 2.0 - 1.0) * (uFar - uNear)); }
    float edge(float r, float zc){ vec2 px = r / uRes; float wc = 1.0 / zc;
      float ex = abs(1.0 / zAt(vUv - vec2(px.x, 0.0)) + 1.0 / zAt(vUv + vec2(px.x, 0.0)) - 2.0 * wc);
      float ey = abs(1.0 / zAt(vUv - vec2(0.0, px.y)) + 1.0 / zAt(vUv + vec2(0.0, px.y)) - 2.0 * wc);
      return smoothstep(0.012, 0.05, max(ex, ey) * zc); }
    float lum(vec2 uv){ vec3 c = texture2D(tDiffuse, uv).rgb; return pow(clamp(dot(c, vec3(0.3, 0.59, 0.11)), 0.0, 1.0), 0.38); }
    void main(){ float zc = zAt(vUv); vec2 px = 1.0 / uRes;
      if (uMode > 0.5) { if (texture2D(tDepth, vUv).r > 0.9999) { gl_FragColor = vec4(0.0); return; } vec3 n = nAt(vUv, px), n2 = nAt(vUv + vec2(2.0 * px.x, 0.0), px), n3 = nAt(vUv + vec2(0.0, 2.0 * px.y), px);
        float dark = (1.0 - clamp(dot(n, uKey) * 0.5 + 0.5, 0.0, 1.0)) * (1.0 - 0.9 * smoothstep(0.7, 0.95, (uCamRot * n).y)), crease = smoothstep(0.12, 0.35, max(1.0 - dot(n, n2), 1.0 - dot(n, n3))) * (1.0 - smoothstep(0.35, 1.0, zc / 60.0));
        float ao = 0.0, rr = clamp(0.16 * uFocal / zc, 3.0, 28.0), a0 = fract(sin(dot(vUv * uRes, vec2(12.9898, 78.233))) * 43758.5453) * 6.283, tol = 0.02 + 0.004 * zc; for (int i = 0; i < 8; i++) { float a = float(i) * 0.785 + a0; vec2 o = vec2(cos(a), sin(a)) * rr * (0.5 + 0.5 * fract(float(i) * 0.618 + a0)) * px; float dz = zc - zAt(vUv + o); ao += smoothstep(tol, tol * 6.0, dz) * (1.0 - smoothstep(0.6, 1.2, dz)); }
        dark = max(dark, smoothstep(0.15, 0.7, ao / 8.0) * 0.95); // (the contact shade: where something nearer stands close round a point, a corner, the floor under a body, the shade a hand puts there first)
        dark *= 1.0 - smoothstep(7.0, 16.0, zc);
        gl_FragColor = vec4(dark, crease, n.z, 1.0); return; } // (the form: how far a surface turns from a drawing's light, top left and in front; where two planes meet)
      float thin = edge(1.0, zc), fat = edge(3.0, zc);
      float gx = lum(vUv + vec2(px.x, 0.0)) - lum(vUv - vec2(px.x, 0.0)), gy = lum(vUv + vec2(0.0, px.y)) - lum(vUv - vec2(0.0, px.y));
      float lit = smoothstep(0.18, 0.45, length(vec2(gx, gy)));
      gl_FragColor = vec4(thin, fat, lit, clamp(zc / 60.0, 0.0, 1.0)); }`,
};
// (edge: the second difference of 1/z over r pixels is zero across any one plane however it leans, since 1/z is linear on the screen, and
// jumps where one shape ends and another begins; so it is a shape's line, never a floor's shading. thin at 1 px, fat at 3; lit: the lifted
// [the form, uMode 1, 2026-11-04 (the user: "none fo the 3D feels intended to get the most out of that effect", FB-1214): each surface's own
// normal rebuilt from the depth (the neighbour on the nearer side, so a shape's edge doesn't bend it), its tone under a drawing's light
// rather than the game's (the light every hand draws by, above and to the left: the dark sets drew as an empty sheet), and its creases,
// where the normal turns between two pixels apart: the inner lines a drawing puts where planes meet (Guilty Gear Xrd's placed lines,
// Spider-Verse's strokes drawn where an artist would: RESEARCH, "Drawing 3D for the pencil"); a contact shade where something nearer stands
// close round a point (corners, the floor under a body), its eight taps turned at random per pixel and its depth test growing with the
// distance (fixed taps over a curved surface or a far floor printed blocky grey patches, HQ 2026-11-07: "reads as a rendering fault");
// the form fades out past 7 to 16 m (a far set's facets rebuilt as flat planes printed square patches; the far ground's left to the line)
// the floors (facing up in the world) kept light, as a drawing leaves them] ...
// luminance's own edges, for the lit detail a drawing would still trace (a window's cross, the cans); the distance, so the far ground stays paper)

const PencilPaperShader = {
  uniforms: {
    tDiffuse: { value: null }, tEdge: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
    uP: { value: 0 }, uWipe: { value: 1 }, uReveal: { value: 1 }, uLit: { value: 1 }, tShape: { value: null }, uForm: { value: 0 }, uCrease: { value: 0 },
    uWidth: { value: 0.3 }, uWarp: { value: 1 }, uWarpF: { value: 0.08 }, uBrk: { value: 0 }, uWax: { value: 0 }, uJit: { value: 0 }, uLineK: { value: 1 }, uCrayon: { value: 0 },
    uTone: { value: 0 }, uHatch: { value: 0 }, uPools: { value: 0 }, uDebug: { value: 0 }, uSat: { value: 1 }, uShow: { value: 0 }, uDissolve: { value: 0 }, uLum: { value: 0.4 }, uFlood: { value: new THREE.Vector3(0.5, 0.5, 0) }, uFloodA: { value: 0 }, uFocus: { value: new THREE.Vector3(0.5, 0.5, 0.3) }, uVig: { value: 0 }, uWarm: { value: 0 },
    uInk: { value: new THREE.Vector3(0.1, 0.1, 0.1) }, uPaper: { value: new THREE.Vector3(0.96, 0.95, 0.92) }, uToneCol: { value: new THREE.Vector3(0.1, 0.1, 0.1) },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse, tEdge, tShape; uniform vec2 uRes; uniform float uForm, uCrease, uTime, uP, uWipe, uReveal, uLit, uWidth, uWarp, uWarpF, uBrk, uWax, uJit, uLineK, uCrayon, uTone, uHatch, uPools, uSat, uShow, uDissolve, uLum, uDebug, uFloodA, uVig, uWarm;
    uniform vec3 uInk, uPaper, uToneCol, uFlood, uFocus; varying vec2 vUv;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      vec2 px = vUv * uRes; vec3 scene = texture2D(tDiffuse, vUv).rgb;
      float sd = uJit * floor(uTime * 12.0) * 7.31;
      vec2 w = (vec2(vn(px * uWarpF + sd), vn(px * uWarpF + 9.7 + sd)) - 0.5) * 2.0 * uWarp;
      vec4 E = texture2D(tEdge, vUv + w / uRes), S = texture2D(tShape, vUv + w / uRes);
      if (uDebug > 0.5) { gl_FragColor = vec4(E.rgb, 1.0); return; } // (the harness's debug view: thin, fat, the lit detail)
      float far = 1.0 - 0.75 * smoothstep(0.25, 0.8, E.a);
      float line = max(max(max(E.r, E.g * uWidth), E.b * uLum), S.g * uCrease) * far;
      float grain = h21(px), charc = smoothstep(0.25, 0.6, vn(px / 5.0)) * 0.8 + 0.2, wax = step(0.35, grain) * 0.7 + 0.3;
      line *= mix(1.0, mix(charc, wax, uWax), uBrk);
      vec2 b = min(vUv, 1.0 - vUv); float diss = mix(1.0, smoothstep(0.0, 0.3, min(b.x, b.y) + 0.14 * (0.6 * vn(mat2(0.8, -0.6, 0.6, 0.8) * px / 41.0) + 0.4 * vn(px / 17.0) - 0.5)), uDissolve);
      // (the birth drawn in by the hand's strokes, left to right like the push, not a 9 px stipple of grey blocks; HQ 2026-11-09)
      float vis = smoothstep(0.0, 0.05, uReveal * 1.75 - 0.55 * vn(vec2((px.x - px.y) * 0.11 * 720.0 / uRes.y, (px.x + px.y) * 0.006 * 720.0 / uRes.y)) - 0.6 * vUv.x - 0.08 * grain);
      line *= uLineK * (0.25 + 0.75 * diss) * vis;
      vec3 ink = uInk;
      vec2 o = (10.0 * uRes.y / 720.0) / uRes, o2 = o * 2.2; vec3 bl = (texture2D(tDiffuse, vUv + o).rgb + texture2D(tDiffuse, vUv - o).rgb + texture2D(tDiffuse, vUv + vec2(o.x, -o.y)).rgb + texture2D(tDiffuse, vUv - vec2(o.x, -o.y)).rgb
        + texture2D(tDiffuse, vUv + vec2(o2.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(o2.x, 0.0)).rgb + texture2D(tDiffuse, vUv + vec2(0.0, o2.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, o2.y)).rgb) * 0.125;
      // (the near-black held to one value: the curve's 0.38 power turned each 1/255 step of a dark surface into its own tone, and the blur
      // into soft squares, the walk's and the proposal's "square grey blotches", HQ 2026-11-08)
      float L = pow(max(dot(mix(scene, bl, 0.8), vec3(0.3, 0.59, 0.11)), 0.035), 0.38) + (h21(px + 3.1) - 0.5) * 0.03;
      vec3 col = uPaper;
      float hatch = mix(1.0, smoothstep(0.32, 0.46, abs(fract((px.x + px.y) * 0.14) - 0.5)) * 1.6, uHatch);
      col = mix(col, uToneCol, clamp(smoothstep(0.45, 0.85, 1.0 - L) * uTone * hatch, 0.0, 1.0) * far * diss * vis);
      { vec2 q = px + w * 0.7; float st1 = smoothstep(0.34, 0.47, abs(fract((q.x + q.y) * 0.15) - 0.5)), st2 = smoothstep(0.34, 0.47, abs(fract((q.x - q.y) * 0.15 + 0.3) - 0.5)), st3 = smoothstep(0.36, 0.48, abs(fract(q.x * 0.21 + q.y * 0.06) - 0.5));
        float d = S.r * S.a, fk = max(st1 * smoothstep(0.38, 0.46, d), max(st2 * smoothstep(0.6, 0.68, d), st3 * smoothstep(0.8, 0.88, d))) * (0.75 + 0.25 * vn(px / 7.0));
        col = mix(col, uInk, clamp(fk * uForm * 0.6, 0.0, 1.0) * far * diss * vis);
        float vg = smoothstep(uFocus.z, uFocus.z + 1.1, length((vUv - uFocus.xy) * vec2(uRes.x / uRes.y, 1.0)) + 0.12 * (vn(px / 60.0) - 0.5)) * uVig;
        float vk = max(st1 * smoothstep(0.15, 0.45, vg), st2 * smoothstep(0.45, 0.8, vg)) * (0.7 + 0.3 * vn(px / 7.0));
        // (the dark round the pool made as a pencil makes it, by stroke density on clean paper: one way, then crossed, then a third, nearer
        // the frame's edge, in the darker of the hand's ink and tone; HQ 2026-11-08: "In pencil, dark is made by hatching ... The tone itself
        // shouldn't go grey". The paper was dimmed 38% under it, a grey wash like a dirty photocopy; and no 60 px wobble on its edge, whose
        // square cells mottled it; not dissolved at the frame's edge, which cut it into blotches, and the dissolve's own noise two rotated
        // octaves, not one square one)
        float vg2 = smoothstep(uFocus.z * 0.8, uFocus.z + 0.65, length((vUv - uFocus.xy) * vec2(uRes.x / uRes.y, 1.0))) * uVig;
        // (drawn, not screened: "a little even, like an engraving screen", HQ 2026-11-08: the strokes waver as a hand's do, they open out
        // near the pool and close up toward the edge, they thicken where the scene is dark, and each breaks along its length as a pencil lifts)
        vec2 r2 = q; float wob = 0.35 * (vn(px / 220.0) - 0.5);
        float fq = 0.15 * mix(0.8, 1.25, vg2), wt = mix(0.4, 0.31, smoothstep(0.25, 0.85, 1.0 - L)), hb1 = smoothstep(wt, wt + 0.12, abs(fract((r2.x + r2.y) * fq + wob) - 0.5)), hb2 = smoothstep(wt, wt + 0.12, abs(fract((r2.x - r2.y) * fq * 1.07 + 0.3 - wob) - 0.5)), hb3 = smoothstep(wt + 0.02, wt + 0.13, abs(fract((r2.x * 0.21 + r2.y * 0.07) * fq / 0.15 + wob) - 0.5));
        float lift1 = 0.45 + 0.55 * smoothstep(0.25, 0.6, vn(vec2((r2.x - r2.y) * 0.035, (r2.x + r2.y) * 0.5))), lift2 = 0.45 + 0.55 * smoothstep(0.25, 0.6, vn(vec2((r2.x + r2.y) * 0.035 + 7.0, (r2.x - r2.y) * 0.5)));
        float vk2 = max(hb1 * lift1 * smoothstep(0.06, 0.28, vg2), max(hb2 * lift2 * smoothstep(0.28, 0.52, vg2), hb3 * smoothstep(0.52, 0.8, vg2))) * (0.75 + 0.25 * vn(px / 7.0));
        col = mix(col, min(uToneCol, uInk), clamp(vk2 * 0.85 * (1.0 - smoothstep(0.8, 0.94, L)), 0.0, 1.0) * vis); } // (the form's tone in steps, hatched: the half tone one way, the shade crossed, the core a third; broken as a pencil breaks)
      float br = max(bl.r, max(bl.g, bl.b)); vec3 hue = bl / (br + 1e-3);
      float pool = smoothstep(0.33, 0.85, br) * (0.6 + 0.4 * vn(px / 9.0)) * diss * uPools * mix(1.0, smoothstep(0.08, 0.35, hue.r - hue.b), uWarm);
      col = mix(col, mix(0.55 + 0.45 * hue * uSat, vec3(0.93, 0.62, 0.3) * (0.75 + 0.25 * hue.r), 0.65 * uWarm), pool);
      col = mix(col, scene, uShow);
      if (uFloodA > 0.0) { vec2 dv = (vUv - uFlood.xy) * vec2(uRes.x / uRes.y, 1.0); float r = length(dv) + 0.1 * (vn(px / 46.0) - 0.5) + 0.035 * (vn(px / 12.0) - 0.5);
        float m = 1.0 - smoothstep(uFlood.z - 0.035, uFlood.z, r), rim = smoothstep(uFlood.z - 0.06, uFlood.z - 0.01, r) * m, gr = 0.84 + 0.16 * vn(px / 41.0) + 0.08 * vn(px / 7.3);
        // (warm out of the pod's amber, HQ 2026-11-09: the front amber, the colours settling behind it; the dark a warm grey, not violet: the
        // dark is most of the sheet, and the whole frame went lavender)
        vec3 key = mix(mix(vec3(0.95, 0.79, 0.62), vec3(0.99, 0.72, 0.6), smoothstep(0.3, 0.62, L)), vec3(1.0, 0.9, 0.7), smoothstep(0.62, 0.92, L));
        key = mix(vec3(0.98, 0.7, 0.38), key, smoothstep(0.0, 0.35, uFlood.z - r));
        vec3 wash = mix(key, 0.55 + 0.5 * hue, 0.4 * smoothstep(0.15, 0.6, br));
        col = mix(col, col * mix(vec3(1.0), wash, gr), m * uFloodA); col *= 1.0 - 0.22 * rim * uFloodA; }
      line = max(line, smoothstep(0.25, 0.55, min(scene.r, scene.b) - scene.g) * vis);
      col = mix(col, ink, clamp(line, 0.0, 1.0));
      col += (grain - 0.5) * 0.025 * (1.0 - uShow);
      col *= mix(1.0, uLit, 0.85 * (1.0 - uShow));
      // (the push into the window: the paper laid over the last colour frame in long diagonal strokes, the hand moving left to right, not a fade;
      // the prologue brief's D, 2026-11-08)
      float sn = vn(vec2((px.x - px.y) * 0.11 * 720.0 / uRes.y, (px.x + px.y) * 0.006 * 720.0 / uRes.y)), wipe = smoothstep(0.0, 0.04, uWipe * 1.8 - sn - 0.6 * vUv.x - 0.1 * grain);
      gl_FragColor = vec4(mix(scene, col, uP * wipe), 1.0); }`,
};
// (the hand wanders: the line is read a little away from where it is, by a coarse noise (crayon 3.5 px, pencil 0.6); frantic, that wander
// jumps a dozen times a second. Broken strokes: charcoal by a 5 px noise and the grain, crayon's wax by the grain alone. The frame's borders
// dissolve into paper (Kaguya's unfinished edges); the birth's sheet draws itself in by a noise sweeping up (uReveal). The paper, then a tone
// where the scene is dark (graphite's shading), pale pools of colour where there is light (the wash: the scene read 10 and 22 px around, the
// sheet's wide bleed past the line), the scene itself through the paper (ink over light), the lines in ink, the paper's tooth. Rule 3 on paper: a parry
// cuts the world's light and the sheet dims with it (uLit), the ambers staying in the wash (FB-594: "as long as the ambers/sparks are there"))
// The crayon is one crayon, the row's own ink (it was the scene's warm or cool, read per pixel: stray red and blue outlines on one sheet;
// the prologue brief, 2026-11-06). The birth's colour flood (uFlood, uFloodA; CS-030 E, HQ 2026-11-07: "The flood spreads out from the
// mother's face on the calibration frame, with the boot log, and stays short"): the implant's vision turning to colour, as watercolour
// taking on the paper from her face out, under the lines: a colour key read from the scene's light (violet in the dark, rose in the
// half tone, cream in the light, the scene's own hue where it has one), a ragged front, a darker rim where the pigment pools (a backrun)
// The ink key: pure magenta in the scene is drawn as a line (the birth's drawn face, prologue.js momFace; nothing else in the game is that colour)

class PencilEdgePass extends ShaderPass {
  constructor() { super(PencilEdgeShader); this.needsSwap = false; const mk = () => { const t = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false }); t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; return t; }; this.rt = mk(); this.rtS = mk(); }
  setSize(w, h) { this.rt.setSize(w, h); this.rtS.setSize(w, h); this.uniforms.uRes.value.set(w, h); }
  render(renderer, writeBuffer, readBuffer) { // (into its own target: the composer's buffers go on untouched)
    this.uniforms.tDiffuse.value = readBuffer.texture; this.uniforms.tDepth.value = R.composer.renderTarget1.depthTexture; this.uniforms.uNear.value = R.camera.near; this.uniforms.uFar.value = R.camera.far;
    this.uniforms.uMode.value = 0; renderer.setRenderTarget(this.rt); this.fsQuad.render(renderer);
    if (this.form) { this.uniforms.uInvProj.value.copy(R.camera.projectionMatrixInverse); this.uniforms.uFocal.value = R.camera.projectionMatrix.elements[5] * this.rt.height / 2; this.uniforms.uCamRot.value.setFromMatrix4(R.camera.matrixWorld); this.uniforms.uMode.value = 1; renderer.setRenderTarget(this.rtS); this.fsQuad.render(renderer); } // (the form, while the hand draws it)
  }
}

const Pencil = {
  // the hand at each age (the sheet's rows, dev/tools/styles.mjs GROW), read between by the child's age (Descent.AGES: the memories' dates):
  // width: the fat edge's share · warp: px the stroke wanders, warpF: how coarse · brk: how broken, wax: crayon's break instead of charcoal's ·
  // jit: frantic (the wander moves in time) · ink and lineK · crayon: the scene's own hue, warm or cool, instead of ink · tone: a tone where the
  // scene is dark, toneCol its colour · pools: colour where there is light, sat its saturation · show: the scene itself through the paper ·
  // paper · dissolve: the frame's unfinished borders · lum: the lit detail's own edges · hatch: the tone as pencil hatching (1) or a smudge (0)
  HAND: [
    [0, { warm: 1, vig: 0.7, width: 0.3, warp: 1.2, warpF: 0.08, brk: 0.15, wax: 0, jit: 0, ink: [70, 70, 76], lineK: 0.7, crayon: 0, tone: 0, hatch: 0, toneCol: [30, 30, 34], pools: 0.7, sat: 1, show: 0, paper: [246, 243, 236], dissolve: 0, form: 0.7, crease: 0.6, lum: 0.4 }], // birth: a blank sheet drawing itself in; the pod's warm glow its only colour (warm: pools only where the light is warm)
    [1.05, { warm: 0, vig: 0.55, width: 1, warp: 3.5, warpF: 0.05, brk: 0.6, wax: 1, jit: 0, ink: [214, 92, 40], lineK: 1, crayon: 1, tone: 0, hatch: 0, toneCol: [30, 30, 34], pools: 0, sat: 1, show: 0, paper: [248, 244, 232], dissolve: 0, form: 0.5, crease: 0.5, lum: 0.5 }], // first steps: crayon, a toddler's scrawl
    [6.5, { warm: 0, vig: 0.55, width: 0.25, warp: 1, warpF: 0.05, brk: 0.1, wax: 0, jit: 0, ink: [30, 30, 34], lineK: 0.85, crayon: 0, tone: 0.14, hatch: 1, toneCol: [30, 30, 34], pools: 0, sat: 0.75, show: 0, paper: [246, 243, 236], dissolve: 0, form: 0.85, crease: 0.7, lum: 0.5 }], // 6-8: loose pencil
    [13.9, { warm: 0, vig: 0.6, width: 0.6, warp: 3, warpF: 0.08, brk: 0.55, wax: 0, jit: 1, ink: [44, 38, 34], lineK: 1, crayon: 0, tone: 0.16, hatch: 1, toneCol: [44, 38, 34], pools: 0.18, sat: 0.75, show: 0, paper: [246, 243, 236], dissolve: 1, form: 0.9, crease: 0.8, lum: 0.35 }], // 14: charcoal, frantic in the fight
    [18.2, { warm: 0, vig: 0.5, width: 0.2, warp: 1.2, warpF: 0.08, brk: 0.5, wax: 0, jit: 0, ink: [44, 38, 34], lineK: 0.8, crayon: 0, tone: 0.12, hatch: 1, toneCol: [90, 100, 120], pools: 0.55, sat: 0.75, show: 0, paper: [246, 243, 236], dissolve: 1, form: 0.75, crease: 0.6, lum: 0.35 }], // 18-19: charcoal and wash, calm
    [19.3, { warm: 0, vig: 0.5, width: 0.2, warp: 1, warpF: 0.08, brk: 0.45, wax: 0, jit: 0, ink: [44, 38, 34], lineK: 0.8, crayon: 0, tone: 0.12, hatch: 1, toneCol: [90, 100, 120], pools: 0.75, sat: 1, show: 0, paper: [246, 243, 236], dissolve: 1, form: 0.7, crease: 0.6, lum: 0.35 }], // the proposal: more colour in the wash
    [19.6, { warm: 0, vig: 0.2, width: 0.5, warp: 0.5, warpF: 0.08, brk: 0.15, wax: 0, jit: 0, ink: [34, 28, 24], lineK: 1, crayon: 0, tone: 0, hatch: 0, toneCol: [34, 28, 24], pools: 0, sat: 1, show: 0.6, paper: [246, 243, 236], dissolve: 0.5, form: 0.3, crease: 0.5, lum: 0.5 }], // the wedding: nearly the game, ink over light
    [20, { warm: 0, vig: 0, width: 0.1, warp: 0, warpF: 0.1, brk: 0, wax: 0, jit: 0, ink: [34, 28, 24], lineK: 0, crayon: 0, tone: 0, hatch: 0, toneCol: [34, 28, 24], pools: 0, sat: 1, show: 1, paper: [246, 243, 236], dissolve: 0, form: 0, crease: 0, lum: 0.5 }], // the present: the game's own look, at the chapel doors
  ],
  handAt(age) { // the two rows round the age, every number read between them
    const H = this.HAND; let i = 0; while (i < H.length - 2 && age > H[i + 1][0]) i++; const [a0, A] = H[i], [a1, B] = H[i + 1], k = clamp01((age - a0) / (a1 - a0)), out = {};
    for (const key in A) out[key] = Array.isArray(A[key]) ? A[key].map((v, j) => lerp(v, B[key][j], k)) : lerp(A[key], B[key], k);
    return out;
  },
  edge: null, paper: null, live: false, warmed: false, depth: null, flood: null,
  strength() { const v = Settings.get('pencil'); return clamp01((v == null ? 100 : +v) / 100); }, // (no row of its own in input.js until approved: 100 is the code's default)
  // on while the montage runs on localhost: from the push into the chosen window to the chapel doors
  wanted() { if (!DEV_HOST || typeof Prologue === 'undefined' || !Prologue.live || !Prologue.montage || !Prologue.M || this.strength() <= 0) return false; const M = Prologue.M; return !!Descent.SLOTS[M.def.id] || (M.def.id === 'windows' && !!M.f.picked); },
  ensure() { if (this.edge) return; if (R.gpu) { this.gpu = true; this.paper = { uniforms: WGPU.Pencil.U || WGPU.Pencil.setup(PencilPaperShader.uniforms, THREE.UniformsUtils.clone) }; this.edge = { rt: { width: 1, height: 1 }, form: false }; return; } // (on WebGPU the two passes are nodes in its post chain: js/webgpu/pencil.js)
    if (!R.composer) return; this.edge = new PencilEdgePass(); this.paper = new ShaderPass(PencilPaperShader); this.paper.uniforms.tEdge.value = this.edge.rt.texture; this.paper.uniforms.tShape.value = this.edge.rtS.texture; this.edge.enabled = this.paper.enabled = false; R.composer.insertPass(this.edge, 1); R.composer.addPass(this.paper); },
  hang() { if (this.gpu) return; const rt = R.composer.renderTarget1; if (rt.depthTexture) return; const d = this.depth || (this.depth = new THREE.DepthTexture(rt.width, rt.height)); d.type = THREE.UnsignedIntType; d.format = THREE.DepthFormat; rt.depthTexture = d; rt.dispose(); }, // (the scene's depth, resolved with its colour)
  unhang() { if (this.gpu || !R.composer) return; const rt = R.composer.renderTarget1; if (!rt.depthTexture) return; rt.depthTexture = null; rt.dispose(); if (this.depth) { this.depth.dispose(); this.depth = null; } },
  // both programs compiled under the descent's white (Descent.build), not on the first frame they're needed (cinematics.md §5)
  warm() { if (this.warmed || !R.composer || R.gpu) return; this.ensure(); this.warmed = true; this.hang(); const r = R.renderer, rt = R.composer.renderTarget1, was = r.getRenderTarget();
    try { this.edge.render(r, null, rt); this.paper.uniforms.tDiffuse.value = rt.texture; this.paper.uniforms.uP.value = 0; r.setRenderTarget(this.edge.rt); this.paper.fsQuad.render(r); } catch (e) { /* compiled on its first frame instead */ } r.setRenderTarget(was); },
  // the same two compiled while the title holds (Descent.warm, 2026-11-07), on a stand-in quad into the targets they draw into, nothing hung
  // on the title's buffers; returns the materials to wait on (KHR_parallel_shader_compile links them off the thread)
  prewarm() { if (this.warmed || !R.composer || R.gpu) return []; this.ensure(); if (!this.edge) return []; const r = R.renderer, was = r.getRenderTarget(), out = [], q = this.pq || (this.pq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)));
    try { for (const [m, t] of [[this.edge.material, this.edge.rt], [this.paper.material, R.composer.renderTarget1]]) { q.material = m; r.setRenderTarget(t); for (const x of r.compile(q, R.camera, q)) out.push(x); } } catch (e) { /* compiled at the press instead */ } finally { r.setRenderTarget(was); } return out; },
  on() { this.ensure(); if (!this.edge) return; this.hang(); this.edge.enabled = this.paper.enabled = true; this.live = true; if (this.gpu) WGPU.post && WGPU.pencil(true); },
  // the value plan (D, 2026-11-07; the brief: "no frame is composed: no focal light, no value plan"): one pool of light on the memory's
  // subject (its def.focus(M), else the player's own child), the frame falling off round it into hatching, crossed further out (the
  // hand's vig: the birth's darkest, the wedding's light). Klaus's lighting keys, one per shot, on a pencil sheet
  focusAt(M, out) { const d = M.def, p = d.focus ? d.focus(M) : M.me ? this._v.set(M.me.x, M.me.y + 0.5, M.me.z) : null;
    if (!p) { out.set(0.5, 0.5, 2); return; } const q = this._q.copy(p).project(R.camera); if (q.z > 1) { out.set(0.5, 0.5, 2); return; } out.set(q.x * 0.5 + 0.5, q.y * 0.5 + 0.5, d.focusR || 0.3); },
  _v: new THREE.Vector3(), _q: new THREE.Vector3(),
  off() { if (this.edge) this.edge.enabled = this.paper.enabled = false; if (this.gpu && WGPU.pencil) WGPU.pencil(false); this.live = false; this.flood = null; this.P = 0; this.age = null; this.unhang(); const ui = document.getElementById('pro-ui'); if (ui) ui.classList.remove('paper'); },
  // every frame, before the composer runs (R.render, wrapped below): where the montage is, what the hand is, and the uniforms from it
  frame() {
    if (!this.wanted()) { if (this.live) this.off(); return; } if (!this.live) { this.on(); if (!this.live) return; }
    const M = Prologue.M, S = Descent.SLOTS[M.def.id]; let P, age, reveal;
    if (!S) { P = clamp01((M.f.T - 0.25) / 1.1); age = 0; reveal = 0; } // (the push into the window: the picture whites to a blank sheet)
    else { P = 1; age = Descent.ageAt(M) ?? 0; reveal = clamp01((Descent.montageT(M) - Descent.SLOTS.birth[0]) / 4); } // (the birth draws itself in over its first four seconds)
    const h = this.handAt(age), U = this.paper.uniforms, k = this.strength(); this.age = age; this.P = P * k;
    if (this.gpu) { const s = WGPU.Pencil.frame(R, h.form > 0.01 || h.crease > 0.01); this.edge.rt.width = s.x; this.edge.rt.height = s.y; }
    U.uP.value = k; U.uWipe.value = P; U.uReveal.value = reveal; this.focusAt(M, U.uFocus.value); { const fl = this.flood; U.uFloodA.value = fl ? fl.a : 0; if (fl) U.uFlood.value.set(fl.x, fl.y, fl.r); } U.uLit.value = FX.lit; U.uTime.value = Time.real; U.uRes.value.set(this.edge.rt.width, this.edge.rt.height);
    U.uDebug.value = navigator.webdriver && window.__pencilDebug ? 1 : 0; // (the edge texture itself, for the harness's eyes only: dev/scenarios/pencil-ages.js --arg debug=1; no setting reaches it, HQ 2026-10-25)
    this.edge.form = h.form > 0.01 || h.crease > 0.01; for (const key of ['warm', 'vig', 'width', 'warp', 'warpF', 'brk', 'wax', 'jit', 'lineK', 'crayon', 'tone', 'hatch', 'pools', 'sat', 'show', 'dissolve', 'lum', 'form', 'crease']) U['u' + key[0].toUpperCase() + key.slice(1)].value = h[key];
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
