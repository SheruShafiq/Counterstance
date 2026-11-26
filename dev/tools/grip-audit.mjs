#!/usr/bin/env node
// Dev-only: how the hands hold the weapon, frame by frame, from a film's data.json (dev/film/move.js tracks haR, elR, haL, bd: a metre
// along the barrel or the blade from the right hand). The animation pass, 2026-11-26 (the user: "Clyde's hands and arms don't hold the gun
// properly at all", "the way Vee holds her blade sometimes makes no sense"):
//   wrist   the angle between the right forearm (elbow → hand) and the weapon: a long gun held at its grip lies near the forearm's line
//           (0-60°), a sword's blade stands off it (40-140°); outside, the wrist is broken
//   flip    how fast the weapon turns against the forearm (°/frame at the film's rate): a turn the wrist can't make in a frame is a pop
//   off     (with --gun) the left hand's distance from the barrel's line, past the grip: a support hand off the fore-end
//   node dev/tools/grip-audit.mjs <data.json> [--gun] [--every]
import fs from 'fs';
const a = process.argv.slice(2), D = JSON.parse(fs.readFileSync(a[0], 'utf8')), gun = a.includes('--gun');
const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], len = (p) => Math.hypot(...p), deg = (r) => r * 180 / Math.PI;
const ang = (p, q) => deg(Math.acos(Math.max(-1, Math.min(1, dot(p, q) / (len(p) * len(q) || 1)))));
const [lo, hi] = gun ? [0, 60] : [40, 140]; let prev = null; const bad = [];
for (const f of D.frames) {
  const t = f.tracks; if (!t.bd) continue;
  const fa = sub(t.haR, t.elR), wd = sub(t.bd, t.haR), w = ang(fa, wd);
  let off = null; if (gun) { const v = sub(t.haL, t.haR), s = dot(v, wd); off = s > 0 ? len(sub(v, wd.map((x) => x * s))) : len(v); }
  const flip = prev ? ang(prev, wd) - 0 : 0; // (the weapon's turn in the world, frame to frame)
  const rel = prev ? Math.abs(w - prev.w) : 0; prev = Object.assign([...wd], { w });
  const row = { i: f.i, label: f.label, wrist: +w.toFixed(0), turn: +flip.toFixed(0), relTurn: +rel.toFixed(0), off: off === null ? undefined : +(off * 100).toFixed(0) };
  // (a blade, not --gun: the steel through her own body: the segment from the hand 0.75 m along the blade, against the trunk (hip to neck,
  // ~13 cm round) and the head (~12 cm); the first 12 cm past the hand are the grip, inside the fist)
  let thru = null; if (!gun && t.hip && t.neck && t.head) { const segD = (p0, p1, q0, q1) => { let best = 9; for (let i = 0; i <= 12; i++) { const u = i / 12, a = p0.map((x, k) => x + (p1[k] - x) * u); const v = sub(q1, q0), L2 = dot(v, v) || 1, tt = Math.max(0, Math.min(1, dot(sub(a, q0), v) / L2)); best = Math.min(best, len(sub(a, q0.map((x, k) => x + v[k] * tt)))); } return best; };
    const u = wd.map((x) => x / (len(wd) || 1)), b0 = t.haR.map((x, k) => x + u[k] * 0.12), b1 = t.haR.map((x, k) => x + u[k] * 0.75);
    const trunk = segD(b0, b1, t.hip, t.neck), head = segD(b0, b1, t.head, t.head); thru = trunk < 0.13 ? `through the trunk (${(trunk * 100).toFixed(0)} cm from its line)` : head < 0.12 ? `through the head (${(head * 100).toFixed(0)} cm)` : null; }
  const why = []; if (thru) why.push('blade ' + thru); if (w < lo || w > hi) why.push(`wrist ${row.wrist}°`); if (rel > (60 / D.fps) * 30 * 0.5) why.push(`wrist turns ${row.relTurn}° in a frame`); if (gun && off > 0.12) why.push(`left hand ${row.off} cm off the barrel`);
  if (a.includes('--every') || why.length) bad.push({ ...row, why: why.join(', ') });
}
for (const r of bad) console.log(`f${String(r.i).padStart(3, '0')} ${r.label.padEnd(30).slice(0, 30)} wrist ${String(r.wrist).padStart(4)}°  turn ${String(r.turn).padStart(3)}°${r.off !== undefined ? `  off ${String(r.off).padStart(3)} cm` : ''}  ${r.why}`);
console.log(`${bad.filter((r) => r.why).length} of ${D.frames.length} frames flagged`);
