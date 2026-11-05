// The Streamer's place is the place a direct build makes (docs/SEAMLESS.md stage 1, 2026-11-05): for each hop of the story's route, the next
// place is built ahead a slice a frame (js/streamer.js) while the one you're in plays, which must not see it; then the hop takes the built
// place, and its fingerprint (nodes, collision, lights, clocks, meshes, area, gate, furniture, people) is compared with the same place built
// directly. Also the slices' cost: the worst slice, how many frames the build took, and the worst whole frame while it ran.
//   node dev/tools/run.mjs dev/scenarios/stream-same.js --size 1280x720
await import('/dev/drive.js');
const P = Player; Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false); PG.invulnerable = true;
const gl = R.renderer.getContext();
const go = (id, clock) => Campaign.start({ v: 1, place: id, stage: 5, clock, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath });
const print = () => { let objs = 0, inst = 0; World.G.traverse((o) => { objs++; if (o.isInstancedMesh) inst += o.count; });
  let sx = 0, solid = 0; for (const n of TownStructure.nodes) { sx += n.x + n.y * 3 + n.z * 7; if (n.solid) solid++; }
  return { place: World.layout && World.layout.id, variant: World.variant, nodes: TownStructure.nodes.length, sum: +sx.toFixed(2), solid, boxes: World.boxes.length, ramps: World.ramps.length,
    cells: World.cells.size, lights: TownArt.lights.length, clocks: TownArt.clocks.length, blinkers: TownArt.blinkers.length, mats: TownArt.mats.length, objs, inst,
    area: JSON.stringify(World.area), gate: JSON.stringify(TownArt.gateAt), furnished: (TownArt.furnished || []).length, folk: TownFolk.list.length, haze: TownHaze.meshes.length,
    heart: !!(typeof Heart !== 'undefined' && Heart.root), panel: Roof.panel ? Roof.panel.id : null, inScene: World.G.parent === R.world };
};
const ROUTE = Streamer.ROUTE, out = [];
// (which step is which: the parts a step ran, by name, in the trace)
const tag = (o, k, name) => { const f = o[k]; if (typeof f !== 'function') return; o[k] = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { const d = performance.now() - t; if (d > 2 && Streamer.tags) Streamer.tags.push(name + ':' + d.toFixed(0)); } }; };
for (const d of TOMBAUGH) for (const k of [d.id, d.id + 'Night']) tag(TownArt, k, 'own');
for (const k of ['skyline', 'exitGate', 'signAtlas', 'kit', 'lamp', 'wallLamp', 'tower']) tag(TownArt, k, k); tag(TownLook, 'seams', 'seams'); tag(TownStructure, 'flush', 'flush'); tag(TownHaze, 'build', 'haze'); tag(World, 'index', 'index'); tag(Heart, 'place', 'heart');
Streamer.trace = []; Streamer.on = false; go(ROUTE[0][0], ROUTE[0][1]); __run(0.3);
for (let k = 1; k < ROUTE.length; k++) {
  const [id, clock] = ROUTE[k], def = TOMBAUGH.find((d) => d.id === id); if (id === World.layout.id) continue;
  // the place you're in, before and while the next is built
  const here = print(), boxesRef = World.boxes, nodesRef = TownStructure.nodes;
  Streamer.on = true; Streamer.stats = { slices: 0, worst: 0, ms: 0 }; Streamer.want(def, clock);
  let frames = 0, worstFrame = 0; while (Streamer.job && frames < 2000) { const t1 = performance.now(); __run(1 / 60); gl.finish(); worstFrame = Math.max(worstFrame, performance.now() - t1); frames++; }
  const stillHere = print(), untouched = JSON.stringify(here) === JSON.stringify(stillHere) && World.boxes === boxesRef && TownStructure.nodes === nodesRef;
  const ready = !!(Streamer.ready && Streamer.ready.def === def);
  // the hop: the built place taken
  let t0 = performance.now(); go(id, clock); gl.finish(); const hop = performance.now() - t0; const streamed = print(), first = []; for (let i = 0; i < 3; i++) { t0 = performance.now(); __run(1 / 60); gl.finish(); first.push(+(performance.now() - t0).toFixed(1)); }
  const took = ready && !Streamer.ready && streamed.place === id; // (Streamer.arrive takes ready)
  // the same place built directly
  Streamer.on = false; World.load('arena'); go(id, clock); const direct = print();
  const diff = Object.keys(direct).filter((key) => JSON.stringify(direct[key]) !== JSON.stringify(streamed[key]));
  out.push({ id, clock, ready, took, untouched, same: !diff.length, diff: diff.map((key) => `${key}: ${streamed[key]} vs ${direct[key]}`), slices: Streamer.stats.slices, frames, worstSlice: +Streamer.stats.worst.toFixed(1), buildMs: +Streamer.stats.ms.toFixed(1), worstFrame: +worstFrame.toFixed(1), hop: +hop.toFixed(1), first });
  __run(0.2);
}
return { long: Streamer.trace.sort((a, b) => b[2] - a[2]).slice(0, 30), all: out.every((r) => r.ready && r.took && r.untouched && r.same), out, errs: __errs.slice(0, 5) };
