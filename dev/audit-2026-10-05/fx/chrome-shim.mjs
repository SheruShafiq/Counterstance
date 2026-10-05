// Use the installed Google Chrome instead of Playwright's (not downloaded on this machine). Patches the cached playwright module.
import { playwright } from '/Users/sheru/Documents/DEV_Personal/Counterstance/dev/headless.mjs';
const pw = playwright();
const orig = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (o = {}) => orig({ ...o, channel: 'chrome' });
