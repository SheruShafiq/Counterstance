// What each sound costs the audio thread (CS-183): every action in the SFX registry, both sets, 40 voices 50 ms apart rendered
// offline, minus the render's pauses alone. "load" is the share of one real-time audio thread that sound would take at that rate.
//   node dev/tools/run.mjs dev/scenarios/sound-cost.js [--arg only=shot_akimbo,shotHit] [--arg n=40] [--arg gap=0.05]
const N = ARGS.n || 40, GAP = ARGS.gap || 0.05, SEC = N * GAP + 1.5;
Sound.init(); Sound.setVolume(0.8);
const names = ARGS.only ? String(ARGS.only).split(',') : Object.keys(Sound._kit.SFX);
const base = await Sound._renderTimeline(Array.from({ length: N }, (_, i) => [0.05 + i * GAP, () => {}]), SEC);
const out = [];
for (const set of ARGS.set ? [ARGS.set] : ['new', 'classic']) {
  Settings.set('classicSfx', set === 'classic');
  for (const n of names) {
    const r = await Sound._renderTimeline(Array.from({ length: N }, (_, i) => [0.05 + i * GAP, () => Sound.say(n, { pan: 0 })]), SEC);
    out.push({ set, n, ms: Math.round(r.ms - base.ms), load: +(100 * (r.ms - base.ms) / 1000 / SEC).toFixed(1), bad: r.bad, threw: r.threw });
  }
}
Settings.set('classicSfx', true);
out.sort((a, b) => b.ms - a.ms);
return { baseMs: Math.round(base.ms), voices: N, every: GAP, top: out.slice(0, ARGS.top || 40).map((o) => `${o.set.padEnd(7)} ${o.n.padEnd(16)} ${String(o.ms).padStart(5)} ms  load ${o.load}%${o.bad ? '  NaN ' + o.bad : ''}${o.threw ? '  threw ' + o.threw : ''}`), nans: out.filter((o) => o.bad).map((o) => o.set + ' ' + o.n) };
