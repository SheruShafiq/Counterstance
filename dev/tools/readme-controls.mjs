// Dev-only: README.md's "Controls" section written from the game's own bindings (js/input.js: ACTIONS, DEFAULT_BINDS, keyLabel, PAD_NAMES),
// so it can't go stale again (CS-055; HQ, 2026-10-29: "rewrite them from the game's own bindings (Input's table), not by hand"). The few
// keys the code fixes outside the table (Escape, F2, F3, the Playground's own) are listed from where they're read.
//   node dev/tools/readme-controls.mjs [--write] [--from <input.js>]      (without --write: prints the section)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (k) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const src = fs.readFileSync(arg('from') || path.join(ROOT, 'js', 'input.js'), 'utf8');
const take = (re) => { const m = src.match(re); if (!m) throw new Error('input.js has no ' + re); return m[0]; };
const code = [take(/const ACTIONS = \[[\s\S]*?\n\];/), take(/const DEFAULT_BINDS = \{[\s\S]*?\n\};/), take(/const PAD_NAMES = \[[^\]]*\];/), take(/function keyLabel\(code\) \{[\s\S]*?\n\}/)].join('\n') + '\n({ ACTIONS, DEFAULT_BINDS, PAD_NAMES, keyLabel });';
const { ACTIONS, DEFAULT_BINDS, PAD_NAMES, keyLabel } = vm.runInNewContext(code, {});
const pad = (i) => (i == null ? '' : PAD_NAMES[i] || 'button ' + i);
const groups = [...new Set(ACTIONS.map((a) => a[2]))];
const rows = [];
for (const g of groups) for (const [id, label] of ACTIONS.filter((a) => a[2] === g)) rows.push(`| ${g} | ${label} | ${keyLabel(DEFAULT_BINDS.kb[id])} | ${pad(DEFAULT_BINDS.pad[id])} |`);
const fixed = [ // read in code, not remappable
  ['Move · look', 'mouse (click to capture)', 'Left / right stick'], ['Pause · back', 'Esc', 'Menu'], ['Co-op panel', 'F2', ''], ['Movement readout', 'F3', ''],
  ['Playground: a station · summon (the Sandbox) · again · clear · +10 Weight', '1–9, 0 · Tab · T · H · G', ''],
];
const out = `## Controls

Written from the game's own bindings (\`js/input.js\`) by \`node dev/tools/readme-controls.mjs --write\`; every one is remappable in
Settings → Controls. On a phone: open counterstance.vercel.app sideways (on an iPhone, Share → Add to Home Screen for full screen): the
stick on the left, drag to look, the buttons on the right; assists in Settings → Touch.

| | Action | Keyboard / mouse | Gamepad |
|---|---|---|---|
${rows.join('\n')}
${fixed.map(([a, k, p]) => `| Fixed | ${a} | ${k} | ${p} |`).join('\n')}
`;
if (!process.argv.includes('--write')) { process.stdout.write(out); process.exit(0); }
const file = arg('readme') || path.join(ROOT, 'README.md'), md = fs.readFileSync(file, 'utf8'), a = md.indexOf('## Controls'), b = md.indexOf('\n## ', a + 3);
if (a < 0 || b < 0) throw new Error('README.md has no "## Controls" section to replace');
fs.writeFileSync(file, md.slice(0, a) + out + md.slice(b));
console.log(`README.md: the Controls section, ${rows.length} bindings and ${fixed.length} fixed keys`);
