// Bundles index.html + js/*.js into one self-contained page (dist/counterstance.html).
// Three.js and its post-processing add-ons still load from the jsDelivr CDN via the
// import map; the game code is inlined into a single module after those imports.
// The output omits <!doctype>/<html>/<head>/<body> so it can be published as an Artifact.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// what's new (js/news.js) refreshed first, from docs/TO_TEST.md and git (CS-232)
try { execFileSync(process.execPath, [join(root, 'dev', 'tools', 'news.mjs')], { stdio: 'pipe' }); } catch (e) { console.error('news.mjs failed: ' + String(e.stderr || e.message).split('\n')[0]); }
const html = readFileSync(join(root, 'index.html'), 'utf8');

const head = html.slice(html.indexOf('<title>'), html.indexOf('</head>'));
const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('<!--BOOT-->'));
const boot = html.slice(html.indexOf('<!--BOOT-->'), html.indexOf('<!--/BOOT-->'));
const imports = [...boot.matchAll(/^\s*import .*$/gm)].map((m) => m[0].trim()).join('\n');
const files = JSON.parse(boot.match(/const files = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const code = files.map((f) => `// ── js/${f}.js ──\n` + readFileSync(join(root, 'js', f + '.js'), 'utf8').replace(/^'use strict';$/m, '')).join('\n');

// debug handles: the bundle is one module, so its bindings aren't globals otherwise
const expose = '\nObject.assign(window, { Campaign, TOMBAUGH, TownArt, TownStructure, Breakables, Destruct, Gun, GUN_LADDER, HEROES, defineHero, HeroFigure, DRESS, Touch, Net, Partner, Arcade, CoopUI, Dojo, Abilities, ABILITIES, HERALD, Game, Player, Combat, Enemies, Threats, FX, R, Cam, Input, Time, World, Level, NIGHT_ONE, Menu, Settings, Tune, Decals, Cutscene, CS_BIRTH, Perf, RigDebug, Replay, WhatsNew, NEWS, Theatre, Stutter, Mixer, Report, Bot, BotBrain, Desync, Sound, V3, T_GLOW, T_STREAK, T_STAR, T_RING, PARRY_WINDOW, tierFor, wrapAngle });\n';
const out = `${head.trim()}\n${body.trim()}\n<script type="module">\n${imports}\n${code}${expose}</script>\n`;
const dest = process.env.CS_BUILD_OUT || join(root, 'dist', 'counterstance.html'); // CS_BUILD_OUT: dev/check.mjs builds into a scratch file
mkdirSync(dirname(dest), { recursive: true });
writeFileSync(dest, out);
console.log(`${process.env.CS_BUILD_OUT ? dest : 'dist/counterstance.html'} — ${(out.length / 1024).toFixed(1)} KB from ${files.length} scripts`);
