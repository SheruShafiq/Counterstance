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
      [A, 'moveClear', null], [A, 'day1Street', false], [A, 'seamA', null], [A, 'seamB', null],
      [S, 'nodes', () => []], [S, 'grid', () => new Map()], [S, 'pending', () => []], [S, 'dirty', () => new Set()], [S, 'stamp', 0], [S, 'fxAt', -1], [S, 'fxLeft', 0],
      [S, 'soundAt', () => ({})], [S, 'fallBudget', 0],
      [TownHaze, 'list', () => []], [TownHaze, 'meshes', () => []], [TownFolk, 'spots', () => []], [TownFolk, 'list', () => []],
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
    const live = this.take(); this.put(J.state);
    try { TownArt.clear(); World.G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } catch (e) { console.warn('streamer drop', e); } finally { this.put(live); }
  },
  // World.load's way in: the built place, if it is the one asked for, made the place you're in (the old one cleared as World.load clears it)
  arrive(def) {
    const J = this.ready; if (!J || J.def !== def) return false;
    this.ready = null; if (this.variant(def) !== J.variant) { this.drop(J); return false; }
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
    const c = Campaign.clock, here = Campaign.place;
    if (!Campaign.explore) for (const [id, at] of this.ROUTE) if (at > c && id !== here) return { def: TOMBAUGH.find((d) => d.id === id), clock: at };
    const n = Campaign.def.next && TOMBAUGH.find((d) => d.id === Campaign.def.next);
    return n ? { def: n, clock: c } : null;
  },
  frame() {
    if (!this.on || Game.mode !== 'campaign' || !World.layout || World.layout.kind !== 'campaign') return;
    const n = this.next(); if (n && n.def) this.want(n.def, n.clock);
    if (this.job) this.slice(this.BUDGET);
  },
};

// (World.layout and World.variant come in with the place: SLOTS)
{ const l0 = World.load; World.load = function (layout) { if (layout && layout.kind === 'campaign' && layout !== this.layout && Streamer.arrive(layout)) return; return l0.apply(this, arguments); }; }
{ const t0 = Campaign.tick; Campaign.tick = function () { const r = t0.apply(this, arguments); try { Streamer.frame(); } catch (e) { console.warn('streamer', e); } return r; }; }
