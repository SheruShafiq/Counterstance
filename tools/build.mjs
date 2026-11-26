// Bundles index.html + js/*.js into one self-contained page (dist/counterstance.html).
// three.js (r187: its WebGPU build, which falls back to WebGL 2 by itself) and PeerJS load from the jsDelivr CDN here: the page itself
// serves its own copies (vendor/), but this one is opened from a file by the native shells, with nothing beside it, so its paths are put
// back to the CDN's. The renderer's own modules (js/webgpu/, js/inert.js) ride inside as data: URLs under an import map; the game's scripts
// inside as text, run as classic scripts once the renderer has started, exactly as index.html's loader runs the ones it fetches (their
// top-level names are the page's globals, which the renderer's modules read). (r170's WebGL renderer went 2026-11-26.)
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
const files = JSON.parse(boot.match(/const files = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const texts = files.map((f) => readFileSync(join(root, 'js', f + '.js'), 'utf8'));

// the images the page loads (img/: the title's Earth, CS-202, 2026-10-25) carried inside, so the standalone page needs nothing beside it
const assets = Object.fromEntries(readdirSync(join(root, 'img')).filter((f) => /\.jpe?g$/.test(f)).map((f) => ['img/' + f, 'data:image/jpeg;base64,' + readFileSync(join(root, 'img', f)).toString('base64')]));

// The recorded bank travels with the standalone page. Use its manifest as the list of required takes.
const bank = 'audio/sfx/', manifest = readFileSync(join(root, bank, 'sfx.json'), 'utf8');
assets[bank + 'sfx.json'] = 'data:application/json;base64,' + Buffer.from(manifest).toString('base64');
for (const takes of Object.values(JSON.parse(manifest))) for (const { f } of takes)
  assets[bank + f] = 'data:audio/mpeg;base64,' + readFileSync(join(root, bank, f)).toString('base64');

// the renderer's modules, each a data: URL; their imports of one another and of three's add-ons rewritten to what the map knows
const mods = {}, cdnT = 'https://cdn.jsdelivr.net/npm/three@0.187.0/', own = (rel) => 'cs:' + rel; // (cs:webgpu/boot.js and the like: names only the map resolves)
for (const f of [...readdirSync(join(root, 'js', 'webgpu')).filter((x) => x.endsWith('.js')).map((x) => 'webgpu/' + x), 'inert.js']) {
  const dir = f.includes('/') ? f.slice(0, f.lastIndexOf('/') + 1) : '';
  const src = readFileSync(join(root, 'js', f), 'utf8').replace(/(from\s+|import\s*\(\s*)(['"])([^'"]+)\2/g, (m, pre, q, spec) => {
    if (spec.includes('vendor/three@0.187.0/')) return pre + q + cdnT + spec.slice(spec.indexOf('vendor/three@0.187.0/') + 'vendor/three@0.187.0/'.length) + q;
    if (spec.startsWith('./')) return pre + q + own(dir + spec.slice(2)) + q;
    if (spec.startsWith('../')) return pre + q + own(spec.slice(3)) + q;
    return m; });
  mods[own(f)] = 'data:text/javascript;base64,' + Buffer.from(src).toString('base64');
}
const map = { imports: { three: cdnT + 'build/three.webgpu.js', 'three/webgpu': cdnT + 'build/three.webgpu.js', 'three/tsl': cdnT + 'build/three.tsl.js', 'three/addons/': cdnT + 'examples/jsm/', ...mods } };
const start = boot.match(/^\s*window\.CS_GPU = true;\n\s*\{ const boot = await import\('\.\/js\/webgpu\/boot\.js'\);.*$/m); if (!start) throw new Error('Missing the renderer start in index.html boot');
// (inside a script element: '</' and '<!--' in the scripts' own text written so the page's parser can't read them as the element's end)
const safe = (j) => j.replace(/<\//g, '<\\/').replace(/<!--/g, '<\\!--');
const run = `${start[0].trim().replace("import('./js/webgpu/boot.js')", "import('cs:webgpu/boot.js')")}\nwindow.CS_ASSETS = ${JSON.stringify(assets)};\nconst texts = ${safe(JSON.stringify(texts))}, names = ${JSON.stringify(files)};\nfor (let i = 0; i < texts.length; i++) { const s = document.createElement('script'); s.textContent = texts[i] + '\\n//# sourceURL=js/' + names[i] + '.js'; document.body.appendChild(s); }\n`;
const cdn = (s) => s.replaceAll('vendor/peerjs@1.5.4/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js');
const page = body.replace(/<script type="importmap">[\s\S]*?<\/script>/, ''); // (the page's own map points at vendor/, which isn't beside this file: the one below)
const out = cdn(`<!doctype html>\n<html lang="en">\n<head>\n${head.trim()}\n</head>\n<body>\n${page.trim()}\n<script type="importmap">\n${safe(JSON.stringify(map))}\n</script>\n<script type="module">\n${run}</script>\n</body>\n</html>\n`);
const dest = process.env.CS_BUILD_OUT || join(root, 'dist', 'counterstance.html'); // CS_BUILD_OUT: dev/check.mjs builds into a scratch file
mkdirSync(dirname(dest), { recursive: true });
writeFileSync(dest, out);
console.log(`${process.env.CS_BUILD_OUT ? dest : 'dist/counterstance.html'} — ${(out.length / 1024).toFixed(1)} KB from ${files.length} scripts`);
