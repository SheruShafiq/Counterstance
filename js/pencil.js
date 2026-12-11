// ─── Counterstance · the pencil: the montage drawn by a hand that grows up with the child (CS-030; the user, 2026-10-12), localhost ─────
// The user, 2026-10-12, on the storyboard's pencil frames: "it looks way better unlit so as pencil sketches than it does with actual lighting
// ... the whit ebg with pencil like lines looks great as a stylistic choice and maybe should be our go to look for all flashbacks? Maybe not
// necessarily this exact look but a similar idea?" (FB-591); on the sheet where each age had its own hand (dev/tools/styles.mjs): "I like the
// idea of things growing alongside the art style, Iam a huge fan of Prncess Kaguya"; "I like the growing up progression alot, it's good"
// (FB-593, decided: a blank sheet, crayon, pencil, charcoal and wash Kaguya's way, ink over light, the present).
// One rule, keyed to the montage's clock (the song's, Descent.SLOTS): the child's age runs through the montage (Descent.ageAt) and the hand
// matures with it (HAND: the sheet's rows as anchors, read between); never a filter per shot. It begins on the push into the mother's window
// (the picture whites to a blank sheet), the birth draws itself in, and the wedding hands the sheet back to the game's own look by the doors.
// How: two passes in the post chain (js/webgpu/pencil.js). The first reads the scene's depth and light and finds where the shapes
// break, thin and fat, the lit detail's own edges and the distance: so the lines follow the shapes, not the light, and don't swim as the
// light moves (FB-591's worry, 2026-10-12). The last, on the finished picture in display colour, lays the paper, the tone, the wash and
// the lines. No canvas, no light, no material of the game
// touched (docs/guide/cinematics.md §5, §8). Settings → Story prologue → Pencil (0 to 100; 0 is today's look); localhost only (DEV_HOST).
'use strict';

// (the two passes are nodes in the post chain: js/webgpu/pencil.js. Their notes:)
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
  ensure() { if (this.edge) return; this.paper = { uniforms: WGPU.Pencil.U || WGPU.Pencil.setup(PencilPaperShader.uniforms, THREE.UniformsUtils.clone) }; this.edge = { rt: { width: 1, height: 1 }, form: false }; }, // (the two passes are nodes in the post chain: js/webgpu/pencil.js)
  warm() {}, // (its chain compiles the first time the montage switches it in: boot.js pencil)
  prewarm() { return []; },
  on() { this.ensure(); this.live = true; WGPU.pencil(true); },
  // the value plan (D, 2026-11-07; the brief: "no frame is composed: no focal light, no value plan"): one pool of light on the memory's
  // subject (its def.focus(M), else the player's own child), the frame falling off round it into hatching, crossed further out (the
  // hand's vig: the birth's darkest, the wedding's light). Klaus's lighting keys, one per shot, on a pencil sheet
  focusAt(M, out) { const d = M.def, p = d.focus ? d.focus(M) : M.me ? this._v.set(M.me.x, M.me.y + 0.5, M.me.z) : null;
    if (!p) { out.set(0.5, 0.5, 2); return; } const q = this._q.copy(p).project(R.camera); if (q.z > 1) { out.set(0.5, 0.5, 2); return; } out.set(q.x * 0.5 + 0.5, q.y * 0.5 + 0.5, d.focusR || 0.3); },
  _v: new THREE.Vector3(), _q: new THREE.Vector3(),
  off() { if (WGPU.pencil) WGPU.pencil(false); this.live = false; this.flood = null; this.P = 0; this.age = null; const ui = document.getElementById('pro-ui'); if (ui) ui.classList.remove('paper'); },
  // every frame, before the frame is drawn (R.render, wrapped below): where the montage is, what the hand is, and the uniforms from it
  frame() {
    if (!this.wanted()) { if (this.live) this.off(); return; } if (!this.live) { this.on(); if (!this.live) return; }
    const M = Prologue.M, S = Descent.SLOTS[M.def.id]; let P, age, reveal;
    if (!S) { P = clamp01((M.f.T - 0.25) / 1.1); age = 0; reveal = 0; } // (the push into the window: the picture whites to a blank sheet)
    else { P = 1; age = Descent.ageAt(M) ?? 0; reveal = clamp01((Descent.montageT(M) - Descent.SLOTS.birth[0]) / 4); } // (the birth draws itself in over its first four seconds)
    const h = this.handAt(age), U = this.paper.uniforms, k = this.strength(); this.age = age; this.P = P * k;
    { const s = WGPU.Pencil.frame(R, h.form > 0.01 || h.crease > 0.01); this.edge.rt.width = s.x; this.edge.rt.height = s.y; }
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
  if (row && !document.getElementById('s-pencil')) { const r = document.createElement('div'); r.className = 'set'; r.setAttribute('data-dev', ''); r.hidden = !devTools();
    r.innerHTML = '<label for="s-pencil">Pencil</label><div class="ctl"><input type="range" id="s-pencil" min="0" max="100" step="5"><output id="o-pencil"></output></div><p class="d">The montage drawn by a hand that grows up with the child: a blank sheet at the birth, crayon, pencil, charcoal and wash, ink over light at the wedding, the game\'s own look at the chapel doors. 0 is today\'s look.</p>'; row.after(r);
    const el = r.querySelector('input'), o = r.querySelector('output'), fmt = (v) => (v <= 0 ? 'OFF' : `${v}%`); el.value = Math.round(Pencil.strength() * 100); o.textContent = fmt(+el.value);
    el.addEventListener('input', () => { Settings.set('pencil', +el.value); o.textContent = fmt(+el.value); }); } }
