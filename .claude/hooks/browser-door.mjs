#!/usr/bin/env node
// One door for every browser an agent opens: dev/headless.mjs. The user, 2026-10-14: "I have been having an excessive amount of
// issues with your use of headless browsers ... The mouse hijack, the lag, the audio and now making my dock look insane". Each of
// those got its own fix (the headless shell, --mute-audio, the slot queue, the Dock flag), and each fix only held for runs that went
// through headless.mjs; a scratch script with its own chromium.launch, a raised CS_BROWSER_JOBS or a --headed run went round it.
// This PreToolUse hook refuses the other doors; exit 2 blocks the call and hands stderr back to the model.
// The way round, only when the user asked for it in chat (to watch a run, to hear one): CS_USER_ASKED="<their words>" in the command.
import fs from 'fs';
import path from 'path';
let raw = '';
process.stdin.on('data', d => raw += d).on('end', () => {
  let ev; try { ev = JSON.parse(raw); } catch (e) { process.exit(0); }
  const tool = ev.tool_name || '', inp = ev.tool_input || {}, cwd = ev.cwd || process.cwd();
  const no = why => { process.stderr.write('Blocked (one browser door, docs/guide/testing.md "Which browser"): ' + why + '\n'); process.exit(2); };
  if (/^mcp__chrome-devtools__/.test(tool)) no('the Chrome DevTools MCP opens the full Chrome app (the Dock, the focus); the trial ended 2026-10-14. Profile with node dev/tools/profile.mjs, inspect with node dev/tools/run.mjs.');
  if (tool !== 'Bash') process.exit(0);
  const cmd = String(inp.command || '');
  if (/\bCS_USER_ASKED=("[^"]+"|'[^']+'|\S+)/.test(cmd)) process.exit(0);
  const ask = ' If the user asked for exactly this in chat, add CS_USER_ASKED="<their words>" to the command.';
  // What runs, not what is searched for or written: heredoc bodies and quoted strings out (a grep for "--headed", a commit message
  // that mentions `open`), and the launches matched only where a command starts.
  const body = cmd.replace(/<<-?\s*['"]?(\w+)['"]?[^\n]*\n[\s\S]*?\n\s*\1\s*(\n|$)/g, '\n'), bare = body.replace(/'[^']*'|"[^"]*"/g, '""'), at = '(^|[;&|\\n(]\\s*|\\$\\(\\s*)(\\w+=\\S*\\s+)*';
  if (/\bCS_BROWSER_JOBS=/.test(bare)) no('the browser budget is the machine\'s (dev/headless.mjs browserBudget: by its cores and memory, fewer while it is busy), not a session\'s. Wait for the slot (the run says so and goes ahead when it frees).' + ask);
  if (/\bCS_FG=1/.test(bare) && !/dev\/(tools\/(profile|stutter)|ui\/prof)\.mjs/.test(bare)) no('CS_FG puts a run back on the fast cores the user\'s own apps need; only the timing tools (profile, stutter, ui/prof) get it, and they get it by themselves.' + ask);
  if (new RegExp('(^|[;&|\\n(]\\s*)(export\\s+)?(\\w+=\\S*\\s+)*HEAR=1\\b').test(bare)) no('the user never hears agents\' runs. Measure sound offline: node dev/lab/report.mjs sound "...".' + ask);
  if (/(^|\s)--headed\b/.test(bare)) no('a headed browser is a window on the user\'s screen that takes the focus and the cursor. Every tool sees and screenshots headless.' + ask);
  if (new RegExp(at + 'open\\s+(-[a-zA-Z]+\\s+)*(["\']?(https?:|localhost)|.*-a\\s+["\']?(Google Chrome|Chromium|Safari|Firefox|Arc|Brave|Microsoft Edge))', 'i').test(body)) no('`open` puts a page in the user\'s own browser and takes the focus. Use node dev/tools/run.mjs (headless) or the Claude Browser pane.' + ask);
  if (new RegExp(at + '["\']?[^\\s"\';&|]*(Google Chrome\\.app/Contents/MacOS/Google Chrome|chrome-headless-shell|/[Cc]hromium|google-chrome)["\']?(\\s|$)|' + at + '(chromium|chrome)\\s+--').test(body)) no('a browser started by hand skips the mute, the Dock flag, the queue and the background priority. Go through dev/headless.mjs (open() or playwright()).' + ask);
  if (new RegExp(at + 'npx\\s+(-y\\s+)?(playwright|@playwright/test|puppeteer|playwright-cli)\\s+(?!install\\b)').test(bare)) no('Playwright\'s own CLI launches its own browsers outside the door. Go through dev/headless.mjs (open() or playwright()).' + ask);
  // A script run with node that launches its own browser: it must get Playwright from headless.mjs's playwright(), which queues,
  // mutes, keeps it out of the Dock and on the efficiency cores (the six tools that didn't, 2026-10-14, now do).
  const direct = /(\bfrom\s*|\(\s*)['"`](playwright|playwright-core|puppeteer)(\/[^'"`]*)?['"`]|['"`]node_modules['"`]\s*,\s*['"`](playwright|playwright-core|puppeteer)['"`]/;
  if (/(^|[\s;&|(])node\b/.test(cmd)) {
    if (/\bnode\s+(-e|--eval|-p|--input-type)\b/.test(cmd) && direct.test(cmd) && /\.launch\(/.test(cmd)) no('this inline script launches Playwright directly. Use dev/headless.mjs: const { playwright } = await import(\'./dev/headless.mjs\').' + ask);
    // (only the script node runs: not one it only parses, node --check, nor a file named elsewhere in the command, git add)
    for (const m of body.matchAll(/(^|[\s;&|(])node\s+((?:-[-\w]+(?:=\S+)?\s+)*)(["']?[^\s"';&|]+\.(?:mjs|cjs|js)["']?)/g)) {
      if (/(^|\s)(--check|-c)\b/.test(m[2])) continue;
      const f = m[3].replace(/^["']|["']$/g, '');
      const p = path.resolve(cwd, f); if (/[\\/]dev[\\/]headless\.mjs$/.test(p)) continue;
      let src = ''; try { src = fs.readFileSync(p, 'utf8'); } catch (e) { continue; }
      if (direct.test(src) && /\.launch\(|\bconnect\(/.test(src)) no(f + ' imports Playwright itself, so its browser skips the mute, the Dock flag, the queue and the background priority. Get it from dev/headless.mjs: import { playwright } from \'<repo>/dev/headless.mjs\'; const pw = playwright();' + ask);
    }
  }
  process.exit(0);
});
