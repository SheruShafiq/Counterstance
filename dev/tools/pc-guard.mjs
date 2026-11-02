#!/usr/bin/env node
// The PC's own traps, checked at every session start (the session-start hook): one line when something is wrong, nothing when it's fine.
// The Claude Work shortcut: its profile must be the Store app's redirected folder, by absolute path (with %APPDATA% it opened an empty,
// logged-out profile from Explorer, 2026-11-02 23:45: the user, "And it's logged out... wtf happened"; then "make sure it doesnt happen
// again"), and its Claude.exe must still exist (a Claude update moves it to a new versioned folder). Fix: C:\Users\Sheru\ClaudeWork\fix-shortcuts.ps1
// (any shell: the Desktop isn't under AppData, so it isn't redirected).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
if (process.platform !== 'win32') process.exit(0);
const lnk = path.join(os.homedir(), 'Desktop', 'Claude Work.lnk');
if (!fs.existsSync(lnk)) process.exit(0);
// a .lnk keeps its target and arguments as UTF-16 strings: read them out of the bytes, no COM needed
const txt = fs.readFileSync(lnk).toString('utf16le') + fs.readFileSync(lnk).toString('latin1');
const warn = [];
if (!/LocalCache\\Roaming\\Claude-Work/i.test(txt)) warn.push('its --user-data-dir is not the redirected LocalCache\\Roaming\\Claude-Work profile (it would open logged out)');
const exe = (txt.match(/C:\\Program Files\\WindowsApps\\Claude_[^\\"]+\\app\\claude\.exe/i) || [])[0];
if (!exe) warn.push('no Claude.exe target found in it');
else if (!fs.existsSync(exe)) warn.push(`its Claude.exe (${exe.split('\\')[3]}) no longer exists: a Claude update moved it`);
if (warn.length) console.log(`(PC guard) The Desktop's "Claude Work" shortcut: ${warn.join('; ')}. Fix: run C:\\Users\\Sheru\\ClaudeWork\\fix-shortcuts.ps1 (any shell; docs/PC_MIGRATION.md, "Claude Work on the PC, set up").`);
