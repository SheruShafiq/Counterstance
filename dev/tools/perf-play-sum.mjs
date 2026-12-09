// Dev-only: a perf-play.mjs result file summarised, and two compared for their baked takes:
//   node dev/tools/perf-play-sum.mjs scratch/perf/s3/a.json [scratch/perf/s3/b.json]
import fs from 'fs';
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const sum = (R) => R.map((r) => ({ run: r.run, frames: r.frames, o34: r.o34, o50: r.o50, o100: r.o100, max: r.max, bakeAtPlay: r.bakesAtPlay && r.bakesAtPlay.bakes, bakeEnd: r.bakesEnd.bakes, bakeSelfMs: r.profile.bake.selfMs, bakeSliceMaxPlay: r.slices ? r.slices.playMaxMs : '-', bakeSlicesInPlay: r.slices ? r.slices.play : '-', bakeSliceMaxLoad: r.slices ? r.slices.loadMaxMs : '-', hallSelfMs: r.profile.hall.selfMs, hallLongestMs: r.profile.hall.longestMs,
  audioBakeHitchesInPlay: r.telemetry.hitches.filter((h) => h.cause === 'audio bake').length, soundTaggedStutters: r.stutters.filter((s) => /sound baked/.test(s.tags)).length, paused: r.paused ? r.paused.rendersPerSecPaused : null, afterResume: r.paused ? r.paused.rendersInSecondAfterResume : null }));
console.table(sum(a)); if (b) console.table(sum(b));
if (b) { const ta = a[0].takes, tb = b[0].takes, keys = new Set([...Object.keys(ta), ...Object.keys(tb)]); let same = 0, diff = [];
  for (const k of keys) (ta[k] === tb[k] ? same++ : diff.push([k, ta[k], tb[k]])); console.log('baked takes identical:', same, 'of', keys.size, diff.length ? diff : ''); }
