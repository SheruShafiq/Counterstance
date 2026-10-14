#!/usr/bin/env node
// Any dev page (a map, a sheet) drawn to PNGs, one per .page element: node dev/tools/sheet.mjs dev/maps/tombaugh-1.html
// → dev/shots/<name>_p1.png ... (the boards' renderer, for pages that aren't boards: CS-030's map of Tombaugh, 2026-10-12)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { playwright } from '../headless.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), SHOTS = path.join(ROOT, 'dev', 'shots');
const file = path.resolve(process.argv[2] || 'dev/maps/tombaugh-1.html'), name = path.basename(file, '.html');
const pw = playwright(); // (through dev/headless.mjs: queued, muted, headless, out of the Dock, backstage while the user plays)
const br = await pw.chromium.launch({ headless: true, args: ['--disable-features=AudioServiceOutOfProcess'] }), pg = await br.newPage({ viewport: { width: 1800, height: 1400 } });
await pg.goto('file://' + file); await pg.evaluate(() => document.fonts.ready);
const made = [], els = await pg.$$('.page');
for (let i = 0; i < els.length; i++) { const f = path.join(SHOTS, `${name}_p${i + 1}.png`); await els[i].screenshot({ path: f }); made.push(path.relative(ROOT, f)); }
await br.close(); console.log(JSON.stringify({ pages: made }));
