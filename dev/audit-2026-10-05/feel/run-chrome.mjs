import { playwright } from '/Users/sheru/Documents/DEV_Personal/Counterstance/dev/headless.mjs';
const pw = playwright(); const L = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (o = {}) => L({ ...o, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
process.argv = [process.argv[0], '/Users/sheru/Documents/DEV_Personal/Counterstance/dev/tools/run.mjs', ...process.argv.slice(2)];
await import('/Users/sheru/Documents/DEV_Personal/Counterstance/dev/tools/run.mjs');
