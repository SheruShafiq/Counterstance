#!/usr/bin/env node
// "I'm playing": every agent's browser run on this Mac waits until it's off, so a build the user is testing gets the whole machine
// (the user, 2026-10-14: "the mouse hijack, the lag, the audio and now making my dock look insane"). Runs wait, they never skip:
// the check or the capture happens the moment the user is done. It ends by itself after the time given (2 hours by default), so a
// forgotten switch can't hold every session for good.
//   node dev/tools/quiet.mjs            on for 2 hours (or off, if it was on)
//   node dev/tools/quiet.mjs on 45      on for 45 minutes
//   node dev/tools/quiet.mjs off        off: the waiting runs start
//   node dev/tools/quiet.mjs status
import { QUIET, quietUntil } from '../headless.mjs';
import fs from 'fs';
import path from 'path';

const [cmd, mins] = process.argv.slice(2);
const left = () => { const t = quietUntil(); return t ? `on, for ${Math.ceil((t - Date.now()) / 60e3)} more min` : 'off'; };
const on = (m) => { fs.mkdirSync(path.dirname(QUIET), { recursive: true }); fs.writeFileSync(QUIET, String(Date.now() + m * 60e3)); };
if (cmd === 'status') console.log('quiet: ' + left());
else if (cmd === 'off' || (!cmd && quietUntil())) { fs.rmSync(QUIET, { force: true }); console.log('quiet: off; agents\' browser runs go ahead'); }
else if (!cmd || cmd === 'on') { on(+mins || 120); console.log(`quiet: ${left()}; agents' browser runs wait until then (node dev/tools/quiet.mjs off to end it sooner)`); }
else { console.error('usage: node dev/tools/quiet.mjs [on [minutes] | off | status]'); process.exit(2); }
