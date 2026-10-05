// Preload (audit only): Playwright's bundled Chromium isn't installed here, so launch the installed Google Chrome (channel 'chrome').
// WebRTC between two separate browser processes: local candidates are mDNS-obfuscated by default; turn that off for loopback.
import { createRequire } from 'module';
const req = createRequire('/Users/sheru/Documents/DEV_Personal/Counterstance/package.json');
const pw = req('playwright');
const orig = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (o = {}) => orig({ ...o, channel: 'chrome', args: [...(o.args || []), '--disable-features=WebRtcHideLocalIpsWithMdns'] });
