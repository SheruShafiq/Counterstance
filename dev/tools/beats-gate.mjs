#!/usr/bin/env node
// The charge beats' gate sheet (CS-239, 2026-10-21; HQ: "each beat at 0.7 m and from the play camera, shaded, beside its film frame"): for
// each beat, four of the film's frames in a row, and under them the same four moments of ours from the play camera, at 0.7 m, and today's
// from the play camera. Reads the sheets dev/scenarios/charge-beats.js wrote (tags gate, gateC, gateB) and the films' frame sheets
// (dev/refs/combat-gods/frames: 6 x 4 cells a second); ImageMagick 7 cuts and lays them out.
//   node dev/tools/beats-gate.mjs [vee|clyde]      → dev/shots/beats_gate_<beat>_<hero>.png
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), SHOTS = path.join(ROOT, 'dev', 'shots'), FR = path.join(ROOT, 'dev', 'refs', 'combat-gods', 'frames');
const hero = process.argv[2] || 'vee', W = 360, H = 240;
// [film sheet, cell], and our frame indices (film frames of ours: 1/24 s each from the moment's start; the scenario's own numbering)
const PLAN = {
  fist: { film: [['ii-2022/06-53.jpg', 11], ['ii-2022/06-53.jpg', 14], ['ii-2022/06-53.jpg', 17], ['ii-2022/06-53.jpg', 21]], words: ['the hand closes', 'it bursts', 'the fist burns', 'held'],
    ours: { vee: [7, 10, 14, 20], clyde: [3, 6, 10, 20] } },
  flare: { film: [['remake-2026/02-29.jpg', 6], ['remake-2026/02-29.jpg', 7], ['remake-2026/02-29.jpg', 13], ['remake-2026/02-30.jpg', 17]], words: ['the pillar', 'the dome', 'the flame aura', 'it settles'],
    ours: { vee: [6, 7, 16, 50], clyde: [6, 7, 16, 40] } },
  catch: { film: [['remake-2026/04-45.jpg', 5], ['remake-2026/04-45.jpg', 7], ['remake-2026/04-45.jpg', 12], ['remake-2026/04-45.jpg', 18]], words: ['the blow', 'the glow begins', 'glints on the body', 'held, drifting'],
    ours: { vee: [1, 6, 10, 16], clyde: [1, 6, 10, 16] } },
};
const FONT = ['/System/Library/Fonts/Supplemental/Arial.ttf', '/System/Library/Fonts/Menlo.ttc', '/Library/Fonts/Arial.ttf'].find((f) => fs.existsSync(f)); // (ImageMagick finds no default font on macOS)
const mk = (args) => execFileSync('magick', args, { stdio: 'pipe' });
const tmp = fs.mkdtempSync(path.join(SHOTS, '.gate-')), made = [];
try {
  for (const [beat, p] of Object.entries(PLAN)) {
    const rows = [], label = (img, text) => mk([img, ...(FONT ? ['-font', FONT] : []), '-gravity', 'northwest', '-fill', '#ffffff', '-undercolor', '#000000a0', '-pointsize', '15', '-annotate', '+6+4', text, img]);
    // the film: a cell of a 6 x 4 sheet, its own 16:9, cut to our cell's shape
    const film = p.film.map(([sheet, i], n) => { const src = path.join(FR, sheet), out = path.join(tmp, `f${n}.png`); const sw = 2414 / 6, sh = 910 / 4, x = Math.round((i % 6) * sw) + 2, y = Math.round(Math.floor(i / 6) * sh) + 2;
      mk([src, '-crop', `${Math.floor(sw) - 4}x${Math.floor(sh) - 4}+${x}+${y}`, '+repage', '-resize', `${W}x${H}^`, '-gravity', 'center', '-extent', `${W}x${H}`, out]); label(out, `film · ${p.words[n]}`); return out; });
    rows.push(film);
    for (const [tag, what] of [['gate', 'ours · play camera'], ['gateC', 'ours · 0.7 m'], ['gateB', "today's · play camera"]]) {
      const sheet = path.join(SHOTS, `beats_${beat}_${hero}_${tag}.png`); if (!fs.existsSync(sheet)) continue;
      rows.push(p.ours[hero].map((f, n) => { const out = path.join(tmp, `${tag}${n}.png`); mk([sheet, '-crop', `300x300+${(f % 8) * 300}+${Math.floor(f / 8) * 300}`, '+repage', '-resize', `${W}x${W}`, '-gravity', 'center', '-extent', `${W}x${H}`, out]); label(out, `${what} · f${f}`); return out; }));
    }
    const rowImgs = rows.map((r, i) => { const out = path.join(tmp, `row${i}.png`); mk([...r, '+append', out]); return out; });
    const dest = path.join(SHOTS, `beats_gate_${beat}_${hero}.png`); mk([...rowImgs, '-background', '#000', '-append', dest]); made.push(path.relative(ROOT, dest));
  }
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
console.log(made.join('\n'));
