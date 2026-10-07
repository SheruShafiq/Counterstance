#!/usr/bin/env node
// Dev-only: the x-ray sheet of a clip (CS-194): what an LLM should look at instead of the game's look when judging a pose.
// One row per key (plus, with --frames, every Nth frame), three orthographic views (BACK, SIDE from the hero's right, TOP), the
// hero's RIGHT limbs RED and LEFT limbs BLUE, the blade YELLOW, the tip's path as dots every 1/60 s, the previous key as a grey
// ghost, magenta rings where the IK came up short, the hit area (ATTACKS) on the contact row's TOP view, a 0.5 m grid. Beside
// each row, the key in words (pose-lib.mjs). The text readout is exact and cheaper (pose-read.mjs); this is for the shape:
// the line of action, the silhouette of the limbs, where the blade is against the body.
//   node dev/tools/pose-sheet.mjs slash1                 → dev/shots/pose_slash1.png (+ .svg)
//   node dev/tools/pose-sheet.mjs slash1 --frames 4      every 4th 120 Hz frame instead of the keys
//   node dev/tools/pose-sheet.mjs gWhip --build vee      on another body (default: the one that plays it)
//   node dev/tools/pose-sheet.mjs A.STANCE,A.GUARD       poses side by side (one row each)
// About 1 s; the PNG is ~800 px wide (about 1k image tokens for four keys).
import fs from 'node:fs';
import path from 'node:path';
import { R, clipInfo, sample, solve, loc, analyse, deg, JOINTS } from './pose-lib.mjs';
import { renderHTML, SHOTS } from '../headless.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
if (args.includes('--old')) R.Animator.curves = false; // the evaluator before the curves (Try options → Motion curves off; CS-207, 2026-10-07)
if (args.includes('--arc')) R.Animator.bladeArc = true; // the option "Overhead cuts' path" B
const name = args.find((a, i) => !a.startsWith('--') && (i === 0 || !['--build', '--frames', '--out'].includes(args[i - 1])));
if (!name) { console.error('usage: node dev/tools/pose-sheet.mjs <clip | A.POSE,A.POSE> [--frames N] [--build vee|clyde|player] [--out name]'); process.exit(2); }

const S = 78, CW = 250, CH = 270, PAD = 6; // px per metre; a cell (±1.6 m across, 3 m up: a raised blade stays in)
const COL = { R: '#ff4a4a', L: '#4aa8ff', body: '#e8e8e8', blade: '#ffd23a', ghost: '#555', grid: '#222', clamp: '#ff3df5', sector: 'rgba(80,220,255,0.18)' };
// the three views: from a body point {r, f, u} to the cell's px. BACK: right is right, up is up. SIDE (from the hero's right):
// forward is right. TOP: right is right, forward is up.
const VIEWS = [
  ['BACK', (q) => [CW / 2 + q.r * S, CH - 24 - q.u * S]],
  ['SIDE (from their R)', (q) => [CW / 2 + q.f * S, CH - 24 - q.u * S]],
  ['TOP (fwd = up)', (q) => [CW / 2 + q.r * S, CH / 2 - q.f * S]],
];
const BONES = [['hip', 'neck', 'body'], ['neck', 'head', 'body'], ['shR', 'shL', 'body'], ['hpR', 'hpL', 'body'], ['shR', 'elR', 'R'], ['elR', 'haR', 'R'], ['shL', 'elL', 'L'], ['elL', 'haL', 'L'], ['hpR', 'knR', 'R'], ['knR', 'ftR', 'R'], ['hpL', 'knL', 'L'], ['knL', 'ftL', 'L']];

function cell(view, J, { ghost, path: tips, clamps, sector }) {
  const [label, P] = view, at = (v) => P(loc(v)), o = [];
  // grid every 0.5 m and the ground
  for (let m = -1.5; m <= 1.51; m += 0.5) { const x = CW / 2 + m * S; o.push(`<line x1="${x}" y1="0" x2="${x}" y2="${CH}" stroke="${COL.grid}"/>`); }
  for (let m = 0; m <= 3.01; m += 0.5) { const y = label.startsWith('TOP') ? CH / 2 - (m - 1.5) * S : CH - 24 - m * S; o.push(`<line x1="0" y1="${y}" x2="${CW}" y2="${y}" stroke="${m === 0 && !label.startsWith('TOP') ? '#444' : COL.grid}"/>`); }
  if (sector && label.startsWith('TOP')) { // the hit area: range × ±half, from the hips
    const [cx, cy] = P({ r: 0, f: 0, u: 0 }), r = sector.range * S, a0 = -sector.half * Math.PI / 180, a1 = sector.half * Math.PI / 180;
    if (sector.half >= 180) o.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${COL.sector}"/>`);
    else o.push(`<path d="M${cx},${cy} L${cx + Math.sin(a0) * r},${cy - Math.cos(a0) * r} A${r},${r} 0 ${sector.half > 90 ? 1 : 0} 1 ${cx + Math.sin(a1) * r},${cy - Math.cos(a1) * r} Z" fill="${COL.sector}"/>`);
  }
  const draw = (J, ghostly) => {
    for (const [a, b, c] of BONES) { const [x1, y1] = at(J[a]), [x2, y2] = at(J[b]); o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ghostly ? COL.ghost : COL[c]}" stroke-width="${ghostly ? 2 : c === 'body' ? 5 : 4.5}" stroke-linecap="round"/>`); }
    const [hx, hy] = at(J.head); o.push(`<circle cx="${hx}" cy="${hy}" r="${ghostly ? 7 : 9}" fill="none" stroke="${ghostly ? COL.ghost : COL.body}" stroke-width="${ghostly ? 2 : 3}"/>`);
    const [px, py] = at(J.pom), [tx, ty] = at(J.tip);
    o.push(`<line x1="${px}" y1="${py}" x2="${tx}" y2="${ty}" stroke="${ghostly ? COL.ghost : COL.blade}" stroke-width="${ghostly ? 2 : 4}" stroke-linecap="round"/>`);
    if (!ghostly) o.push(`<circle cx="${tx}" cy="${ty}" r="4.5" fill="${COL.blade}"/>`);
  };
  if (ghost) draw(ghost, true);
  if (tips) tips.forEach((t, i) => { const [x, y] = at(t.v); o.push(`<circle cx="${x}" cy="${y}" r="${t.bright ? 2.4 : 1.4}" fill="${t.bright ? COL.blade : '#7a6a2a'}"/>`); });
  draw(J, false);
  for (const [j, cm] of clamps) { const [x, y] = at(J[j]); o.push(`<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="${COL.clamp}" stroke-width="2.5"/>`); }
  o.push(`<text x="5" y="14" fill="#888" font-size="11" font-family="monospace">${label}</text>`);
  return `<svg width="${CW}" height="${CH}" style="background:#0b0b0b;border:1px solid #1a1a1a;flex:none">${o.join('')}</svg>`;
}

// rows: the clip's keys (or every Nth frame), or poses side by side
let rows = [], title, info = null, A = null;
if (name.includes('A.') || !R.A[name] || !R.A[name].keys) {
  const names = name.split(',').map((s) => s.replace(/^A\./, '')), bk = opt('--build', 'vee'), b = R.BUILD[bk];
  title = `${names.join(', ')} · on ${bk}'s body`;
  let prev = null;
  for (const n of names) { const p = R.A[n]; if (!p || p.keys) { console.error('not a pose: ' + n); process.exit(2); } const s = solve(p, b); rows.push({ label: n, sub: '', J: s.J, short: s.short, ghost: prev }); prev = s.J; }
} else {
  info = clipInfo(name, opt('--build')); const F = sample(info); A = analyse(info, F);
  const every = +opt('--frames', 0), contact = info.contact, keyTimes = every ? F.filter((f, i) => i % every === 0).map((f) => f.t) : info.c.keys.map((k) => k.t);
  title = `${name} · ${info.c.dur.toFixed(2)} s · contact ${contact === null ? 'none' : contact.toFixed(3) + ' s'} · on ${info.bk}'s body · R red, L blue, blade yellow, tip dots every 1/60 s`;
  let prevJ = null, prevT = 0;
  for (const t of keyTimes) {
    const j = F.findIndex((f) => f.t >= t - 1e-6), f = F[Math.max(0, j)], isC = contact !== null && Math.abs(t - contact) < 1e-6;
    const tips = F.filter((g, i) => i % 2 === 0).map((g) => ({ v: g.J.tip.clone(), bright: g.t > prevT - 1e-6 && g.t <= t + 1e-6 }));
    const k = info.c.keys.find((q) => Math.abs(q.t - t) < 1e-6);
    const role = isC ? 'CONTACT' : contact !== null && t < contact ? 'wind-up' : t >= info.c.dur - 1e-6 ? 'recovered' : 'follow-through';
    rows.push({ label: `${t.toFixed(3)} s · +${((t - prevT) * 60).toFixed(1)} f`, sub: `${k ? (k.e || 'inOutSine') + ' · ' : ''}${role}`, J: f.J, short: f.short, ghost: prevJ, tips, sector: isC && info.atk ? info.atk : null, hot: isC });
    prevJ = f.J; prevT = t;
  }
}
const JN = { armR: 'haR', armL: 'haL', legR: 'ftR', legL: 'ftL' }, WORD = { haR: 'R arm', haL: 'L arm', ftR: 'R leg', ftL: 'L leg' };
const html = `<html><body style="margin:0;background:#050505;color:#ddd;font:12px monospace;padding:8px;width:max-content">
<div style="font-size:13px;margin-bottom:6px;color:#fff">${title}</div>
${rows.map((r) => {
  const clamps = Object.entries(r.short).filter(([, v]) => v > 0.005).map(([k, v]) => [JN[k], Math.round(v * 100)]);
  return `<div style="display:flex;gap:${PAD}px;margin-bottom:${PAD}px;align-items:flex-start">${VIEWS.map((v) => cell(v, r.J, { ghost: r.ghost, path: r.tips, clamps, sector: r.sector })).join('')}
  <div style="width:150px;color:${r.hot ? '#ffd23a' : '#ccc'}">${r.label}<br>${r.sub}${clamps.length ? `<br><span style="color:${COL.clamp}">IK short: ${clamps.map(([j, cm]) => `${WORD[j]} ${cm} cm`).join(', ')}</span>` : ''}</div></div>`;
}).join('\n')}
${A ? `<div style="max-width:850px;white-space:pre-wrap;color:#bbb">${A.checks.map((c) => `${c.ok ? '·' : '⚠'} ${c.rule}: ${c.text}`).join('\n')}</div>` : ''}
</body></html>`;
const base = path.join(SHOTS, opt('--out', 'pose_' + name.replace(/[^\w]+/g, '_') + (args.includes('--arc') ? '_arc' : '')));
fs.mkdirSync(SHOTS, { recursive: true });
fs.writeFileSync(base + '.html', html);
await renderHTML(html, base + '.png', { w: 3 * CW + 2 * PAD + 180, h: 200 });
console.log(path.relative(process.cwd(), base + '.png'));
