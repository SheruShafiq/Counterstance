// Bundles index.html + js/*.js into one self-contained page (dist/counterstance.html).
// Three.js, its post-processing add-ons and PeerJS load from the jsDelivr CDN here: the page itself serves its own copies (vendor/,
// CS-055, 2026-10-29), but this one is opened from a file by the native shells, with nothing beside it, so its paths are put back to
// the CDN's (the same r170 and 1.5.4); the game code is inlined into a single module after those imports.
// Keep document boundaries: the loading script needs a body, and phones need the viewport metadata.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// what's new (js/news.js) refreshed first, from docs/TO_TEST.md and git (CS-232)
try { execFileSync(process.execPath, [join(root, 'dev', 'tools', 'news.mjs')], { stdio: 'pipe' }); } catch (e) { console.error('news.mjs failed: ' + String(e.stderr || e.message).split('\n')[0]); }
const html = readFileSync(join(root, 'index.html'), 'utf8');

const metadata = [...html.slice(0, html.indexOf('<title>')).matchAll(/<meta\b[^>]*>/g)].map((m) => m[0]).join('\n');
const head = metadata + '\n' + html.slice(html.indexOf('<title>'), html.indexOf('</head>'));
const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('<!--BOOT-->'));
const boot = html.slice(html.indexOf('<!--BOOT-->'), html.indexOf('<!--/BOOT-->'));
const imports = [...boot.matchAll(/^\s*import .*$/gm)].map((m) => m[0].trim()).join('\n');
// Title and other isolated renderers obtain Three's adapters from window, as in the normal loader.
const adapters = boot.match(/^\s*Object\.assign\(window, \{[^}]*\}\);/m)?.[0].trim();
if (!adapters) throw new Error('Missing renderer adapters in index.html boot');
const files = JSON.parse(boot.match(/const files = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const code = files.map((f) => `// ── js/${f}.js ──\n` + readFileSync(join(root, 'js', f + '.js'), 'utf8').replace(/^'use strict';$/m, '')).join('\n');

// the images the page loads (img/: the title's Earth, CS-202, 2026-10-25) carried inside, so the standalone page needs nothing beside it
const assets = Object.fromEntries(readdirSync(join(root, 'img')).filter((f) => /\.jpe?g$/.test(f)).map((f) => ['img/' + f, 'data:image/jpeg;base64,' + readFileSync(join(root, 'img', f)).toString('base64')]));

// debug handles: the bundle is one module, so its bindings aren't globals otherwise
const expose = '\nObject.assign(window, { Embodied, ContactRig, ImpactScore, MaterialMotion, Campaign, TOMBAUGH, TownArt, TownStructure, Breakables, Destruct, Gun, GUN_LADDER, HEROES, defineHero, HeroFigure, DRESS, Touch, Net, Partner, Arcade, CoopUI, Dojo, Abilities, ABILITIES, HERALD, Game, Player, Combat, Enemies, Threats, FX, R, Cam, Input, Time, World, Level, NIGHT_ONE, Menu, Settings, Tune, Decals, Cutscene, CS_BIRTH, Perf, RigDebug, Replay, WhatsNew, NEWS, Theatre, Stutter, Mixer, Report, Bot, BotBrain, Desync, Sound, V3, T_GLOW, T_STREAK, T_STAR, T_RING, PARRY_WINDOW, tierFor, wrapAngle });\n';
const cdn = (s) => s.replaceAll('./vendor/three@0.170.0/', 'https://cdn.jsdelivr.net/npm/three@0.170.0/').replaceAll('vendor/peerjs@1.5.4/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js');
const out = cdn(`<!doctype html>\n<html lang="en">\n<head>\n${head.trim()}\n</head>\n<body>\n${body.trim()}\n<script type="module">\n${imports}\n${adapters}\nwindow.CS_ASSETS = ${JSON.stringify(assets)};\n${code}${expose}</script>\n</body>\n</html>\n`);
const dest = process.env.CS_BUILD_OUT || join(root, 'dist', 'counterstance.html'); // CS_BUILD_OUT: dev/check.mjs builds into a scratch file
mkdirSync(dirname(dest), { recursive: true });
writeFileSync(dest, out);
console.log(`${process.env.CS_BUILD_OUT ? dest : 'dist/counterstance.html'} — ${(out.length / 1024).toFixed(1)} KB from ${files.length} scripts`);
