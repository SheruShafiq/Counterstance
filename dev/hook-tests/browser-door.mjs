#!/usr/bin/env node
// The browser door's cases (.claude/hooks/browser-door.mjs): what it must block, and what it must let through (a grep, a ps, a
// commit message are not launches). node dev/hook-tests/browser-door.mjs; dev/check.mjs runs it too.
import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HOOK = path.join(ROOT, '.claude', 'hooks', 'browser-door.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'door-'));
const PW = 'play' + 'wright'; // (split, so the hook's own scan doesn't take this file for a launcher)
fs.writeFileSync(path.join(tmp, 'own.mjs'), `import { chromium } from '${PW}';\nawait chromium.launch();\n`);
fs.writeFileSync(path.join(tmp, 'door.mjs'), "import { playwright } from '../dev/headless.mjs';\nawait playwright().chromium.launch();\n");
const B = 2, OK = 0;
const cases = [
  [OK, 'node dev/check.mjs'], [OK, 'node dev/tools/run.mjs dev/scenarios/moves.js --arg hero=clyde'], [OK, 'node dev/lab/report.mjs sound "Sound.parry({})"'],
  [B, 'CS_BROWSER_JOBS=3 node dev/check.mjs'], [B, 'CS_BROWSER_JOBS=1 node dev/check.mjs'], [B, 'export CS_BROWSER_JOBS=0; node dev/check.mjs'],
  [B, 'node dev/tools/run.mjs x.js --headed'], [OK, 'CS_USER_ASKED="let me watch" node dev/tools/run.mjs x.js --headed'], [OK, 'rg -n -- "--headed" dev'],
  [B, 'open http://localhost:8765'], [B, 'open -a "Google Chrome" index.html'], [B, 'cd x && open -g https://counterstance.vercel.app'], [OK, 'open docs/x.md'],
  [OK, 'git commit -m "the open http://localhost tab"'],
  [OK, 'npx playwright install --only-shell chromium'], [B, 'npx playwright screenshot http://x a.png'], [B, 'npx -y puppeteer browsers'],
  [OK, 'rg -l "(playwright|puppeteer)" dev'], [OK, 'ps -ax | rg -c chrome-headless-shell'],
  [B, '~/Library/Caches/ms-playwright/x/chrome-headless-shell --headless http://x'], [B, '"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless'],
  [B, 'HEAR=1 node dev/tools/run.mjs a.js'], [OK, 'rg HEAR=1 docs'],
  [B, 'CS_FG=1 node dev/check.mjs'], [OK, 'CS_FG=1 node dev/tools/profile.mjs'],
  [B, 'node ' + path.join(tmp, 'own.mjs')], [OK, 'node ' + path.join(tmp, 'door.mjs')], [B, 'cd x && node --trace-warnings ' + path.join(tmp, 'own.mjs') + ' --arg a'],
  [OK, 'node --check ' + path.join(tmp, 'own.mjs')], [OK, 'git add ' + path.join(tmp, 'own.mjs') + ' && node dev/check.mjs'],
  [OK, "python3 - <<'EOF'\nprint('open http://x --headed HEAR=1')\nEOF"],
];
let bad = 0;
const run = (tool, command) => spawnSync('node', [HOOK], { input: JSON.stringify({ tool_name: tool, tool_input: { command }, cwd: ROOT }) }).status;
for (const [want, c] of cases) { const got = run('Bash', c); if (got !== want) { bad++; console.log(`WRONG (${got}, wanted ${want}): ${c}`); } }
if (run('mcp__chrome-devtools__new_page', '') !== B) { bad++; console.log('WRONG: the DevTools MCP got through'); }
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `${bad} of ${cases.length + 1} wrong` : `all ${cases.length + 1} cases right`);
process.exit(bad ? 1 : 0);
