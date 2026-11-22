// ─── The Streamer: the story's next place built ahead, a slice a frame (docs/SEAMLESS.md stage 1, 2026-11-05) ────────────────────────────
// The user, 2026-11-04: "Iam not a fan of fading in and out of places, it should all be one connected seemless experience, not open world,
// but seemless." A place is the state its build leaves in World, TownArt, TownStructure, TownHaze, TownFolk, Destruct, Roof and the Heart
// (SLOTS). The Streamer runs the next place's build (TownArt.steps) into a set of its own: for at most BUDGET ms a frame it swaps that set in,
// runs steps, and swaps the place you're in back, so nothing you play ever sees it. When the story goes there, World.load takes the built
// place instead of building it (today's fade still covers the hop until stage 2's seams). A place built for another look (the chapel's Day
// 4) or another clock, or never reached, is dropped. Its people, light and clock (TownArt.finish) are made when it becomes the place you're in.
'use strict';

const Streamer = {
  BUDGET: 2, // (ms a frame; a quiet frame on the PC is ~8 ms and 120 Hz is 8.3)
  job: null, ready: null, trace: null, // (trace: [] collects every step over 4 ms, for the checks)
   stats: { slices: 0, worst: 0, ms: 0 }, on: true,
  // the story's order: where the campaign goes next from a place at a clock (campaign.js, story.js, day2.js, roof.js, cycle.js, chapter4-7.js;
  // the same list dev/scenarios/place-change.js walks). A guess: a wrong one only costs today's build
  ROUTE: [['chapel', 86220], ['approach', 86400], ['club', 87360], ['podrow', 88000], ['home', 108120], ['yard', 110400], ['home', 120600], ['approach', 130620], ['ring', 151200], ['home', 160800], ['roof', 173820], ['approach', 175920], ['chapel', 176160], ['ring', 176280], ['works', 178800], ['strip', 183600], ['port', 210600], ['line', 226800], ['chapel', 262680]],
  // [object, key, a fresh value]: everything a place's build writes outside its own group
  SLOTS() {
    const W = World, A = TownArt, S = TownStructure;
    return [[W, 'G', () => new THREE.Group()], [W, 'layout', null], [W, 'variant', ''], [W, 'boxes', () => []], [W, 'ramps', () => []], [W, 'pads', () => []],
      [W, 'fires', () => []], [W, 'lanterns', () => []], [W, 'fades', () => []], [W, 'cells', () => new Map()], [W, 'area', () => ({ ...W.area })], [W, 'edge', false],
      [W, 'floorY', -6], [W, 'floorSolid', true], [W, 'arenaNight', false],
      [A, 'G', null], [A, 'L', null], [A, 'palette', () => ({})], [A, 'sources', () => []], [A, 'sourceColors', () => []], [A, 'mats', () => []], [A, 'textures', () => []],
      [A, 'clocks', () => []], [A, 'lights', () => []], [A, 'blinkers', () => []], [A, 'minute', -1], [A, 'chapelHold', null], [A, 'gateAt', null], [A, 'furnished', () => []],
      [A, 'moveClear', null], [A, 'planMoves', null], [A, 'day1Street', false], [A, 'seamA', null], [A, 'seamB', null],
      [S, 'nodes', () => []], [S, 'grid', () => new Map()], [S, 'pending', () => []], [S, 'dirty', () => new Set()], [S, 'stamp', 0], [S, 'fxAt', -1], [S, 'fxLeft', 0],
      [S, 'soundAt', () => ({})], [S, 'fallBudget', 0],
      [TownHaze, 'list', () => []], [TownHaze, 'meshes', () => []], [TownFolk, 'spots', () => []], [TownFolk, 'list', () => []],
      ...(typeof Crowd !== 'undefined' ? [[Crowd, 'c', null]] : []), // (a place's crowd, js/crowd.js)
      [Destruct, 'list', () => []], [Destruct, 'craters', () => []], [Roof, 'panel', null], [Roof, 'rim', () => []],
      ...(typeof Heart !== 'undefined' ? [[Heart, 'root', null], [Heart, 'back', null], [Heart, 'cut', null], [Heart, 'emblemMesh', null], [Heart, 'here', 1]] : [])];
  },
  take() { return this.SLOTS().map(([o, k]) => o[k]); },
  put(v) { this.SLOTS().forEach(([o, k], i) => { o[k] = v[i]; }); },
  fresh() { return this.SLOTS().map(([, , f]) => (typeof f === 'function' ? f() : f)); },
  // a slice: the job's place in, steps until the budget is spent, the place you're in back (the clock the job's place is built at, too: a
  // place's look reads it, TownArt.variant, TownLife.day1)
  slice(ms) {
    const J = this.job; if (!J) return;
    const live = this.take(), clock = Campaign.clock, t0 = performance.now(); let done = false;
    this.put(J.state); Campaign.clock = J.clock;
    try { do { this.tags = []; const a = performance.now(), r = J.it.next(); J.n = (J.n || 0) + 1; if (this.trace) { const d = performance.now() - a; if (d > 4) this.trace.push([J.def.id, J.n, +d.toFixed(1), this.tags.join(' ')]); } if (r.done) { done = true; break; } } while (performance.now() - t0 < ms); }
    catch (e) { console.warn('streamer', J.def.id, e); J.failed = true; }
    finally { J.state = this.take(); this.put(live); Campaign.clock = clock; }
    const dt = performance.now() - t0; this.stats.slices++; this.stats.ms += dt; if (dt > this.stats.worst) this.stats.worst = dt;
    if (J.failed) { this.drop(J); this.job = null; return; }
    if (done) { this.ready = J; this.job = null; }
  },
  // build def for the clock it will be entered at, ahead (one place at a time; asking again for the same one keeps it)
  want(def, clock) {
    if (!def || !this.on || typeof TownArt === 'undefined') return;
    const c0 = Campaign.clock; let variant; Campaign.clock = clock; try { variant = this.variant(def); } finally { Campaign.clock = c0; }
    for (const J of [this.job, this.ready]) if (J && J.def === def && J.variant === variant) return;
    if (this.job) this.drop(this.job); if (this.ready) this.drop(this.ready); this.job = this.ready = null;
    const state = this.fresh(); state[1] = def; state[2] = variant; // (World.G, World.layout, World.variant: SLOTS' first three)
    this.job = { def, clock, state, variant, it: TownArt.steps(state[0], def) };
  },
  // a built place nobody went to: its GPU side and its people go (its JS objects with it)
  drop(J) {
    if (J.rig) { this.unrig(J.rig); J.rig = null; } if (J.figs && this.FIGS[J.def.id]) this.FIGS[J.def.id].drop(); if (J.extra) { for (const d of J.extra[1]) d(); J.extra = null; }
    const live = this.take(); this.put(J.state);
    try { TownArt.clear(); World.G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } catch (e) { console.warn('streamer drop', e); } finally { this.put(live); }
  },
  // World.load's way in: the built place, if it is the one asked for, made the place you're in (the old one cleared as World.load clears it)
  arrive(def) {
    const J = this.ready; if (!J || J.def !== def) return false;
    this.ready = null; if (this.variant(def) !== J.variant) { this.drop(J); return false; }
    if (J.rig || J.extra) { if (this.held) this.unhold(this.held); this.held = { id: def.id, G: J.rig, n: 0, drops: J.extra ? J.extra[1] : [] }; J.rig = null; J.extra = null; } // (its programs kept till the place's own rig is drawn)
    if (World.layout && World.layout.kind === 'campaign') TownArt.clear();
    if (World.G) { R.world.remove(World.G); World.G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    Destruct.clearLayout(); this.put(J.state); R.world.add(World.G);
    World.sky.visible = World.moon.visible = false; World.rain.visible = false; R.bg.set('#020203');
    TownArt.finish(def); World.index();
    return true;
  },
  // a place's look at the clock now (the chapel's Day 4 is another house; '' where the town has no looks)
  variant(def) { return typeof TownArt.variant === 'function' ? TownArt.variant(def) : ''; },
  // what comes after the place you're in, by the story's order
  next() {
    if (Game.mode !== 'campaign' || typeof Campaign === 'undefined' || !Campaign.def) return null;
    const c = Campaign.clock, here = Campaign.place, d = Campaign.def;
    // (a place left by a seam goes on to its next whatever the clock: a host waiting in the club's vestibule for the other has its clock at
    // the club's 00:16, which the route's "after now" passed, and the built club was dropped for Pod Row, then built cold at the swap, 2026-11-08)
    if (d.seamOut && d.next && TownArt.seamA) { const n = TOMBAUGH.find((x) => x.id === d.next), r = this.ROUTE.find(([id, at]) => id === d.next && at >= c - 3600); if (n) return { def: n, clock: r ? Math.max(c, r[1]) : c }; }
    if (!Campaign.explore) for (const [id, at] of this.ROUTE) if (at > c && id !== here) return { def: TOMBAUGH.find((d) => d.id === id), clock: at };
    const n = Campaign.def.next && TOMBAUGH.find((d) => d.id === Campaign.def.next);
    return n ? { def: n, clock: c } : null;
  },
  // a place's people made ahead once the place is (the cast's looks, CastAhead): [who, opts, stance pose] each
  LOOKS: { club: () => Club.looks() },
  // a place's townsfolk looks from its spots (TownFolk.add), as Day2.townBody makes them: the i-th spot's seed Cast.local(i + 3) of that place,
  // a kind's trade, a child's age, standing on CAST_REST (the seamless lane, 2026-11-08: Chapel Square's 11 built on the frame after the
  // wedding's hand-over, 262 ms)
  // (seedAt: the place Cast.local reads when they're made; the prologue's hand-over makes them before the campaign's mode is on, so '')
  folk(spots, place, seedAt = place) { const out = []; if (typeof Cast === 'undefined' || !Cast.kind) return out;
    (spots || []).forEach((sp, i) => { let kind = sp.kind || 'gunner'; if (kind === 'child' && !Cast.kind({}, 'dancer')) kind = 'dancer'; if (!(Cast.kind({}, kind) || kind === 'child')) return;
      // (a spot that picks its person, the smoker: TownLife.pick, read in the place it will be made in)
      let n = i + 3; if (sp.pick && typeof TownLife !== 'undefined' && TownLife.pick) { const was = _castPlace; _castPlace = seedAt; try { n = TownLife.pick(sp, n); } finally { _castPlace = was; } }
      out.push(['townsfolk', { seed: Cast.local(n, seedAt), trade: CAST_TRADE_OF[kind] || null, age: kind === 'child' ? 'child' : undefined }, A.CAST_REST]); }); return out; },
  // the place you're in, before the campaign starts in it: the montage's last memory stands in Chapel Square's chapel, and the hand-over
  // made its people cold (Prologue.finish)
  prologueFrame() { if (typeof Prologue !== 'undefined' && Prologue.ff) { Prologue.ffStep(6); return; } // (a partner's join, fast-forwarded a slice a frame: Prologue.joinAt)
    const M = typeof Prologue !== 'undefined' && Prologue.live && Prologue.M; if (!M || M.def.id !== 'wedding' || typeof CastAhead === 'undefined') return;
    if (!M.f.folkAhead) { M.f.folkAhead = true; for (const [w, o, p] of this.folk(TownFolk.spots, M.def.place, '')) CastAhead.push(w, o, M.def.place, p); }
    if (CastAhead.q.length) CastAhead.run(this.BUDGET); },
  // and the figures its scene will wear ([step: one made, false when done; groups: theirs, compiled and uploaded with the place; drop])
  FIGS: { club: { step: () => Club.poolStep(), groups: () => (Club.pool ? [...Club.pool.values()].map((f) => f.group) : []), drop: () => Club.unpool() } },
  // then its programs (the seamless lane, 2026-11-08: the frame after the club's hop linked 5, 72 ms: its light rig, made by ClubLights only
  // on entry, so the title's burn never compiles it, and a sign of its own): the place built ahead and its rigs (built dry, held till entry)
  // compiled into the frame's own target a few objects a frame; KHR_parallel_shader_compile links them off the thread
  RIGS: { club: () => Streamer.dry(ClubLights, 'build') },
  // and what a place's story will draw first later (the club's 00:17, QA's two-browser first hour, 229-235 ms: the impact marks' one mesh,
  // empty till the first mark, its program linked on the landing body's mark, 195 ms): its objects compiled with the place's; [objects,
  // drops: what to dispose on leaving]
  EXTRA: { club: () => { const objs = [], drops = []; if (typeof Impact !== 'undefined') { if (!Impact.sys) Impact.init(); objs.push(Impact.sys.mesh); }
    return [objs, drops]; } },
  held: null,
  // what o[k]() adds to the scene, taken into a group of its own, o's fields as they were (a dry build: nothing of it is drawn)
  dry(o, k) { const snap = { ...o }, before = new Set(R.scene.children); try { o[k](); } finally { for (const q of Object.keys(o)) if (!(q in snap)) delete o[q]; Object.assign(o, snap); }
    const G = new THREE.Group(); for (const q of R.scene.children.filter((c) => !before.has(c))) { R.scene.remove(q); q.visible = true; G.add(q); } return G; },
  progs(J, ms) {
    if (!J.progs) { const f = this.RIGS[J.def.id], x = this.EXTRA[J.def.id]; try { J.rig = f ? f() : null; } catch (e) { console.warn('streamer rig', e); J.rig = null; } try { J.extra = x ? x() : null; } catch (e) { console.warn('streamer extra', e); J.extra = null; }
      J.progs = [...J.state[0].children, ...(J.rig ? J.rig.children : []), ...(this.FIGS[J.def.id] ? this.FIGS[J.def.id].groups() : []), ...(J.extra ? J.extra[0] : [])]; J.pi = 0; J.mats = new Set(); }
    if (R.gpu) { J.pi = J.progs.length; return; } // (?gpu=1: WebGPU builds a pipeline on first use; the WebGL warm-up below has no equivalent yet)
    const r = R.renderer, rt = r.getRenderTarget(), end = performance.now() + ms; if (R.composer) r.setRenderTarget(R.composer.renderTarget1);
    try { while (J.pi < J.progs.length && performance.now() < end) for (const m of r.compile(J.progs[J.pi++], R.camera, R.scene)) J.mats.add(m); } catch (e) { console.warn('streamer progs', e); J.pi = J.progs.length; } finally { r.setRenderTarget(rt); }
  },
  // then its buffers and pictures on the GPU (the club's: 46 geometries and 3 textures sent on its first frame, 36 ms): once its programs
  // have linked (polled), each geometry drawn once on a plain material into a 16 px target from a scene of its own (its program compiled
  // there once, off the thread), the people's looks with them; the textures through initTexture. A few ms a frame
  linked(mats) { const r = R.renderer; for (const m of mats) { const pg = r.properties.get(m).currentProgram; if (!pg || pg.isReady()) mats.delete(m); } return !mats.size; },
  uploads(J, ms) {
    if (R.gpu) { J.up = []; J.ui = 0; return; } // (?gpu=1: as progs)
    const r = R.renderer, U = this.U || (this.U = { scene: new THREE.Scene(), mat: new THREE.MeshBasicMaterial(), rt: new THREE.WebGLRenderTarget(16, 16), cam: new THREE.PerspectiveCamera(), m: null });
    if (!U.m) { U.m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1, 0.1, 0, -1, 0, 0.1, -1], 3)), U.mat); U.m.frustumCulled = false; U.scene.add(U.m); U.mats = new Set(); const rt = r.getRenderTarget(); r.setRenderTarget(U.rt); try { for (const m of r.compile(U.scene, U.cam)) U.mats.add(m); } finally { r.setRenderTarget(rt); } }
    if (!this.linked(U.mats) || !this.linked(J.mats)) return;
    if (!J.up) { const G = new Set(), T = new Set(), seen = (m) => { for (const v of Object.values(m)) if (v && v.isTexture) T.add(v); if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) T.add(u.value); };
      for (const o of J.progs) o.traverse((q) => { if (q.geometry && !q.isInstancedMesh) G.add(q.geometry); for (const m of [].concat(q.material || [])) seen(m); });
      for (const k of J.lookKeys || []) { const L = CAST_LOOKC.get(k); if (L) G.add(L.geo); }
      // (then each object drawn once on its own materials (Descent.upload: a 16 px target, the scene round it, the rest hidden), so the first
      // use of a linked program, its uniforms read back, is paid here too: the club's frame after the swap drew in 12 ms, steady 2). Only for
      // a place entered without a fade (seamIn): the first such draw waits on the GPU's queued work for the place, 290-370 ms for the Long
      // Streets prepared in Chapel Square, a freeze in play there, where the street's own first draw is under its fade (2026-11-08)
      J.up = [...[...G].map((g) => [1, g]), ...[...T].map((t) => [0, t]), ...(J.def.seamIn && typeof Descent !== 'undefined' && Descent.upload ? J.progs.map((o) => [2, o]) : [])]; J.ui = 0; }
    const rt = r.getRenderTarget(), end = performance.now() + ms; r.setRenderTarget(U.rt);
    try { while (J.ui < J.up.length && performance.now() < end) { const [k, x] = J.up[J.ui++]; if (k === 0) { r.initTexture(x); break; } else if (k === 2) { r.setRenderTarget(rt); Descent.upload([x]); r.setRenderTarget(U.rt); } else { U.m.geometry = x; r.render(U.scene, U.cam); } } }
    catch (e) { console.warn('streamer uploads', e); J.ui = J.up.length; } finally { r.setRenderTarget(rt); }
  },
  unhold(H) { if (H.G) this.unrig(H.G); for (const d of H.drops || []) d(); },
  unrig(G) { const m = new Set(); G.traverse((o) => { if (o.geometry) o.geometry.dispose(); for (const x of [].concat(o.material || [])) m.add(x); }); for (const x of m) x.dispose(); },
  // (nothing made ahead for the first frames in a new place: its arrival's frames are the dearest there are, and the next place's slice
  // ran on them, 4-8 ms of the club's 36; the seamless lane, 2026-11-08)
  CALM: 12, calm: 0, stamp: null,
  frame() {
    if (this.on && Game.mode === 'prologue') { this.prologueFrame(); return; }
    if (!this.on || Game.mode !== 'campaign' || !World.layout || World.layout.kind !== 'campaign') return;
    if (Campaign.stamp !== this.stamp) { this.stamp = Campaign.stamp; this.calm = this.CALM; } if (this.calm > 0) { this.calm--; return; }
    const n = this.next(); if (n && n.def) this.want(n.def, n.clock);
    // (the rig's copy goes once the place's own is drawn; the stand-ins stay while you're there: 00:17 comes minutes in)
    const H = this.held; if (H) { if (Campaign.place !== H.id) { this.unhold(H); this.held = null; } else if (H.G && ++H.n > 60) { this.unrig(H.G); H.G = null; } }
    if (this.job) this.slice(this.BUDGET);
    else if (this.ready) { const J = this.ready, f = this.LOOKS[J.def.id], a = performance.now();
      if (!J.looks) { J.looks = true; J.lookKeys = []; const si = this.SLOTS().findIndex(([o, k]) => o === TownFolk && k === 'spots');
        if (typeof CastAhead !== 'undefined') for (const [w, o, p] of [...(f ? f() : []), ...this.folk(J.state[si], J.def.id)]) { const k = CastAhead.push(w, o, J.def.id, p); if (k) J.lookKeys.push(k); } }
      const F = this.FIGS[J.def.id];
      if (typeof CastAhead !== 'undefined' && CastAhead.q.length) CastAhead.run(this.BUDGET); else if (F && !J.figs) { const t = performance.now(); while (!J.figs && performance.now() - t < this.BUDGET) J.figs = !F.step(); } else if (!J.progs || J.pi < J.progs.length) this.progs(J, this.BUDGET); else if (!J.up || J.ui < J.up.length) this.uploads(J, this.BUDGET);
      const dt = performance.now() - a; if (dt > this.stats.worst) this.stats.worst = dt; }
  },
};

// (World.layout and World.variant come in with the place: SLOTS)
{ const l0 = World.load; World.load = function (layout) { if (layout && layout.kind === 'campaign' && layout !== this.layout && Streamer.arrive(layout)) return; return l0.apply(this, arguments); }; }
{ const t0 = Campaign.tick; Campaign.tick = function () { const r = t0.apply(this, arguments); try { Streamer.frame(); } catch (e) { console.warn('streamer', e); } return r; }; }
