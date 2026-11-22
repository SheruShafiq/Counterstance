// Runs proof 1 on any host the same way: node measure.mjs <host|all> [--play] [--seconds=30] [--pm]
//   hosts: core, core-dx12 (our engine core), core-web (the core as WebAssembly in Chromium), chromium (three.js in Chromium),
//          node-d3d12, node-vulkan, deno, electrobun   (all = each in turn)
//   --play     free camera instead of the measured rails (keyboard, mouse, gamepad), until you close the window
//   --pm       also record the presents with PresentMon (what reached the display, and in which present mode)
//   --upscaler=off|dlaa|quality|balanced|performance|ultra   DLSS mode for the native core (U cycles it while playing);
//                                                         rr-<mode> for Ray Reconstruction (G while playing)
//   --rt=off|raw  --reflections=off  --light=off            the native core's ray tracing (R and L while playing)
// Results land in results/; node report.mjs puts them side by side.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const engine = path.resolve(here, '..');
const hostsDir = path.join(engine, '.hosts');
const results = path.join(here, 'results');
const args = process.argv.slice(2);
const flag = (k, d) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : (args.includes(`--${k}`) ? true : d); };
const play = !!flag('play'), seconds = +flag('seconds', 30), hz = +flag('hz', 120);
// --uncapped: no vsync, so a host's own cost per frame shows (the virtual display this PC streams from changes its refresh
// with the streaming client, so frames locked to vsync only compare within one sitting)
const uncapped = !!flag('uncapped');
const common = [...(play ? ['--run=play'] : [`--run=measure`, `--seconds=${seconds}`, '--autoquit']), ...(uncapped ? ['--uncapped', '--present=immediate'] : [])];

const bun = path.join(hostsDir, 'bun-1.4.5', 'bun-windows-x64');
const hutchBin = path.join(process.env.USERPROFILE || '', '.hutch', 'bin');
// the engine core, built with: cd engine/core && cargo build --release, with CARGO_TARGET_DIR=%USERPROFILE%/.cargo/target-cs-core
// (V8's build needs its output on the same drive as Cargo's crate cache); its browser build with: bash engine/core/build-web.sh
const coreExe = path.join(process.env.CARGO_TARGET_DIR || path.join(process.env.USERPROFILE || '', '.cargo', 'target-cs-core'), 'release', 'cs-core.exe');
const HOSTS = {
  // capped, the core paces itself at the refresh rate (this PC's streamed display does not give a vsync it can trust)
  core: { exe: 'cs-core.exe', cwd: here, cmd: coreExe, argv: ['hosts/core/main.js', '--backend=vulkan', `--hz=${hz}`], capped: ['--present=mailbox', `--fps=${hz}`] },
  'core-dx12': { exe: 'cs-core.exe', cwd: here, cmd: coreExe, argv: ['hosts/core/main.js', '--backend=dx12', `--hz=${hz}`], capped: ['--present=mailbox', `--fps=${hz}`] },
  chromium: { exe: 'electron.exe', cwd: path.join(here, 'hosts', 'electron'), cmd: path.join(here, 'hosts', 'electron', 'node_modules', 'electron', 'dist', 'electron.exe'), argv: ['main.cjs', `--hz=${hz}`] },
  // our core compiled to WebAssembly, in the same Chromium: the browser path of our own renderer
  'core-web': { exe: 'electron.exe', cwd: path.join(here, 'hosts', 'electron'), cmd: path.join(here, 'hosts', 'electron', 'node_modules', 'electron', 'dist', 'electron.exe'), argv: ['main.cjs', '--page=hosts/core-web/index.html', `--hz=${hz}`] },
  'node-d3d12': { exe: 'node.exe', cwd: here, cmd: process.execPath, argv: ['hosts/node/main.mjs', '--backend=d3d12', `--hz=${hz}`] },
  'node-vulkan': { exe: 'node.exe', cwd: here, cmd: process.execPath, argv: ['hosts/node/main.mjs', '--backend=vulkan', `--hz=${hz}`] },
  deno: { exe: 'deno.exe', cwd: path.join(here, 'hosts', 'deno'), cmd: path.join(hostsDir, 'deno-2.9.8', 'deno.exe'), argv: ['run', '--no-check', '--allow-all', 'sdl.ts', `--hz=${hz}`] },
  electrobun: {
    exe: 'bun.exe', cwd: path.join(here, 'hosts', 'electrobun', 'gpu'), cmd: path.join(hutchBin, 'hutch.exe'), argv: ['electrobun', 'dev'], viaEnv: true,
    env: { PATH: `${bun};${hutchBin};C:\\Windows\\System32;${process.env.PATH}`, PROOF_RESULTS: results },
  },
};

function runHost(name) {
  const h = HOSTS[name];
  if (!h) throw new Error(`unknown host ${name}; one of ${Object.keys(HOSTS).join(', ')}`);
  const env = { ...process.env, ...(h.env || {}) };
  const argv = [...h.argv];
  if (h.viaEnv) env.PROOF_ARGS = [...common, `--hz=${hz}`].join(' '); else argv.push(...common);
  if (h.capped && !uncapped) argv.push(...h.capped);
  // the native core's own switches, passed through: e.g. --upscaler=rr-quality --light=off
  if (name.startsWith('core') && name !== 'core-web') for (const k of ['upscaler', 'rt', 'reflections', 'light']) if (flag(k)) argv.push(`--${k}=${flag(k)}`);
  if (!fs.existsSync(h.cmd)) { console.log(`  ${name}: ${h.cmd} is missing` + (name.startsWith('core') ? ' (build it: cd engine/core && cargo build --release)' : '')); return Promise.resolve(); }
  console.log(`\n== ${name}${play ? ' (play: close the window to end)' : ` (${seconds} s measured after a 3 s warm-up)`}`);
  // PresentMon without admin rights can only follow a process that was already running when it started, so it starts 6 s in
  let pm = null;
  const startPresentMon = () => {
    fs.mkdirSync(results, { recursive: true });
    const csv = path.join(results, `presentmon-${name}-${new Date().toISOString().replace(/[:.]/g, '-')}.csv`);
    pm = spawn(path.join(hostsDir, 'presentmon-2.6.0', 'PresentMon-2.6.0-x64.exe'),
      ['--process_name', h.exe, '--output_file', csv, '--timed', String(Math.max(5, seconds - 4)), '--terminate_after_timed', '--no_console_stats', '--v1_metrics', '--stop_existing_session'],
      { stdio: 'ignore' });
    pm.csv = csv;
  };
  if (flag('pm') && !play) setTimeout(startPresentMon, 6000);
  return new Promise((resolve) => {
    const child = spawn(h.cmd, argv, { cwd: h.cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const echo = (d) => { for (const line of String(d).split(/\r?\n/)) if (/RESULT|saved |rror/.test(line)) console.log('  ' + line.slice(0, 300)); };
    child.stdout.on('data', echo); child.stderr.on('data', echo);
    child.on('exit', () => {
      if (pm) { setTimeout(() => { try { pm.kill(); } catch {} summarisePresentMon(pm.csv); resolve(); }, 1500); } else resolve();
    });
  });
}

// PresentMon's CSV (1.x metrics): which present mode the frames took, and how evenly they reached the display
export function summarisePresentMon(csv) {
  if (!fs.existsSync(csv)) { console.log('  presentmon: no capture (is PresentMon allowed to trace?)'); return null; }
  const [head, ...lines] = fs.readFileSync(csv, 'utf8').trim().split(/\r?\n/);
  const cols = head.split(','), col = (n) => cols.indexOf(n);
  const iMode = col('PresentMode'), iDisp = col('MsBetweenDisplayChange'), iPres = col('MsBetweenPresents'), iDrop = col('Dropped'), iApp = col('Application');
  const modes = {}, disp = [], pres = []; let dropped = 0;
  for (const l of lines) {
    const c = l.split(',');
    modes[`${c[iApp]}: ${c[iMode]}`] = (modes[`${c[iApp]}: ${c[iMode]}`] || 0) + 1;
    if (c[iDrop] === '1') dropped++;
    const d = +c[iDisp]; if (d > 0) disp.push(d);
    const p = +c[iPres]; if (p > 0) pres.push(p);
  }
  const stat = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = a.reduce((x, y) => x + y, 0) / a.length; return { n: a.length, mean: +m.toFixed(3), p99: s[Math.floor(0.99 * (s.length - 1))], max: s[s.length - 1], stdev: +Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length).toFixed(3) }; };
  const out = { modes, dropped, betweenPresents: stat(pres), betweenDisplayChanges: stat(disp) };
  console.log('  presentmon: ' + JSON.stringify(out));
  fs.writeFileSync(csv.replace(/\.csv$/, '.json'), JSON.stringify(out, null, 1));
  return out;
}

const which = args.find((a) => !a.startsWith('--')) || 'all';
for (const name of which === 'all' ? Object.keys(HOSTS) : [which]) await runHost(name);
if (!play) {
  const { execFileSync } = await import('node:child_process');
  console.log('\n' + execFileSync(process.execPath, [path.join(here, 'report.mjs'), '--html'], { encoding: 'utf8' }));
}
