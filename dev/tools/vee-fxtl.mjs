// node dev/tools/vee-fxtl.mjs <capture dir> <take> [from] [to]: per frame, FX calls grouped (name@file:line xN colours life), Sound, camera, state, speed
import fs from 'node:fs'; import path from 'node:path';
const [dir, take, a = 0, b = 9999] = process.argv.slice(2); const L = JSON.parse(fs.readFileSync(path.resolve(dir, 'log', take + '.json'), 'utf8')).frames;
const CONT = /^(rushHum|slideScrape|diveDrone|lift|grappleReel|guard|wind|coilStrain|strainHold|runWind|airWind|tickAmbience)$/;
for (let i = +a; i < Math.min(L.length, +b); i++) { const s = L[i], g = new Map();
  for (const x of s.fxl || []) { if (/world\.js/.test(x[1])) continue; const k = x[0] + '@' + x[1] + (x[2] && x[2].length ? ' ' + x[2].join('/') : ''); g.set(k, (g.get(k) || 0) + 1); }
  const snd = (s.snd || []).filter((x) => !CONT.test(x[0])).map((x) => x[0]);
  const fx = [...g].filter(([k]) => !/^(Cam|Time)\./.test(k)).map(([k, n]) => k + (n > 1 ? ' x' + n : ''));
  if (fx.length || snd.length || (s.cue || []).length) console.log(String(i).padStart(4), s.state.padEnd(7), 'sp' + (+s.speed).toFixed(1).padStart(5), '|', fx.join('; '), snd.length ? '| SND ' + snd.join(' ') : '', (s.cue || []).length ? '| CUE ' + s.cue.join(',') : ''); }
