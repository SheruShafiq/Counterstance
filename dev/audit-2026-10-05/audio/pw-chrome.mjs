// Run a repo dev tool (report.mjs / run.mjs) with Playwright pointed at the system Google Chrome
// (Playwright's own Chromium isn't installed on this machine). Usage: node pw-chrome.mjs <repo-script> [args...]
import { createRequire } from 'module';
import path from 'path';
const ROOT = '/Users/sheru/Documents/DEV_Personal/Counterstance';
const require = createRequire(path.join(ROOT, 'dev', 'headless.mjs'));
const pw = require('playwright');
const orig = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (o = {}) => orig({ ...o, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const [script, ...rest] = process.argv.slice(2);
process.argv = [process.argv[0], path.resolve(ROOT, script), ...rest];
await import(path.resolve(ROOT, script));
