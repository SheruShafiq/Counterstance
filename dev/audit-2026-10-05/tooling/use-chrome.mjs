// Preload: Playwright's own Chromium isn't installed on this machine (~/Library/Caches/ms-playwright missing), so launch the
// installed Google Chrome instead (channel 'chrome', fresh temp profile). Touches no repo file.  node --import <this> dev/check.mjs
import { createRequire } from 'module';
const req = createRequire('/Users/sheru/Documents/DEV_Personal/Counterstance/package.json');
const pw = req('playwright');
const orig = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (o = {}) => orig({ ...o, channel: 'chrome' });
