// node run-chrome.mjs <script.mjs-args...>: runs the repo's run.mjs or check.mjs with installed Chrome
import './chrome-shim.mjs';
const target = process.argv[2]; process.argv.splice(2, 1);
process.chdir('/Users/sheru/Documents/DEV_Personal/Counterstance');
await import(target);
