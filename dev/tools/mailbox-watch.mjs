// FB-1204: watching a local file must not start AI turns while usage is exhausted.
// Windows desktop alerts only; the active agent still reads and answers the mailbox.
'use strict';
import './hide-windows.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url), ROOT = path.resolve(path.dirname(SELF), '../..');
const INBOX = path.join(ROOT, 'archive/handoff/mailbox/to-codex.md');
const STATE = path.join(process.env.LOCALAPPDATA || ROOT, 'Counterstance/hq-inbox-watch');
const STARTUP = process.env.APPDATA && path.join(process.env.APPDATA, 'Microsoft/Windows/Start Menu/Programs/Startup/Counterstance HQ inbox.vbs');
const hash = (s) => createHash('sha256').update(s.replace(/\s+/g, ' ').trim()).digest('hex');

export function messages(text) {
  const out = [], re = /^## (HQ-\d{4}-\d{2}-\d{2}-\d+)\s+[^\n]*\n[\s\S]*?(?=^## |$(?![\s\S]))/gm;
  for (const m of text.replace(/\r\n/g, '\n').matchAll(re)) {
    const body = m[0], field = (name) => body.match(new RegExp(`^${name}: *(.*)$`, 'mi'))?.[1].trim() || '';
    const outcome = field('Outcome'), needs = field('Needs');
    // Wait for the required metadata when an editor writes the file in several chunks.
    if (!outcome || !needs) continue;
    const receipt = /^(?:received|acknowledged|acknowledgement|acknowledgment)\s*[.!]?$/i.test(outcome)
      && /^(?:no (?:reply|action) (?:is )?needed|none)\b/i.test(needs);
    out.push({ id: m[1], digest: hash(body), receipt, title: body.split('\n')[0].replace(/^## /, '') });
  }
  return out;
}

export function advance(previous, text, baseline = false) {
  const seen = { ...previous }, alerts = [];
  for (const m of messages(text)) {
    if (seen[m.id] === m.digest) continue;
    seen[m.id] = m.digest;
    if (!baseline && !m.receipt) alerts.push(m);
  }
  return { seen, alerts };
}

function readJSON(file, fallback) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return fallback; throw e; } }
function save(file, data) { const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n'); fs.renameSync(tmp, file); }
function alive(pid) { if (!Number.isSafeInteger(pid) || pid < 1) return false; try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } }
function event(dir, data) { fs.appendFileSync(path.join(dir, 'events.jsonl'), JSON.stringify({ at: new Date().toISOString(), ...data }) + '\n'); }

function notify(title, body, dir) {
  // Pass text as data in the environment, never interpolate mailbox text into shell code.
  const script = `Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$notice = New-Object System.Windows.Forms.NotifyIcon
try {
  $notice.Icon = [System.Drawing.SystemIcons]::Information
  $notice.Visible = $true
  $notice.ShowBalloonTip(10000, $env:CS_MAIL_TITLE, $env:CS_MAIL_BODY, [System.Windows.Forms.ToolTipIcon]::Info)
  Start-Sleep -Seconds 12
} finally { $notice.Dispose() }`;
  const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', script], {
    windowsHide: true, stdio: 'ignore', env: { ...process.env, CS_MAIL_TITLE: title, CS_MAIL_BODY: body }
  });
  child.on('error', (e) => event(dir, { type: 'notification-error', message: e.message }));
  child.on('exit', (code) => event(dir, { type: code ? 'notification-error' : 'notification-submitted', code }));
}

export function startWatch({ inbox = INBOX, dir = STATE, alert = notify } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const lock = path.join(dir, 'watch.lock'), stateFile = path.join(dir, 'state.json');
  try { fs.mkdirSync(lock); } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    const owner = readJSON(path.join(lock, 'owner.json'), {});
    if (alive(owner.pid) || Date.now() - fs.statSync(lock).mtimeMs < 5000) throw new Error('Mailbox watcher is already running or starting.');
    // Only our fixed, empty lock directory; no recursive removal or process sweep.
    if (fs.existsSync(path.join(lock, 'owner.json'))) fs.unlinkSync(path.join(lock, 'owner.json'));
    fs.rmdirSync(lock); fs.mkdirSync(lock);
  }
  save(path.join(lock, 'owner.json'), { pid: process.pid, inbox, started: new Date().toISOString() });
  let stopped = false, timer, fallback, watcher, lastError = '';
  const stop = () => {
    if (stopped) return; stopped = true; clearTimeout(timer); clearInterval(fallback); watcher?.close();
    const owner = readJSON(path.join(lock, 'owner.json'), {});
    if (owner.pid === process.pid) { fs.unlinkSync(path.join(lock, 'owner.json')); fs.rmdirSync(lock); }
  };
  const check = () => {
    try {
      const old = readJSON(stateFile, null), next = advance(old?.seen || {}, fs.readFileSync(inbox, 'utf8'), !old);
      if (!old || JSON.stringify(old.seen) !== JSON.stringify(next.seen)) save(stateFile, { seen: next.seen });
      lastError = '';
      // Persist first: restarting the watcher never repeats an already reported message.
      if (next.alerts.length) {
        event(dir, { type: 'hq-mail', ids: next.alerts.map((m) => m.id), titles: next.alerts.map((m) => m.title) });
        alert('Counterstance: new HQ mail', next.alerts.map((m) => m.title).join('\n').slice(0, 220) + '\nOpen the Codex chat to read and reply.', dir);
      }
    } catch (e) {
      if (lastError !== e.message) {
        lastError = e.message; event(dir, { type: 'watch-error', message: lastError });
        alert('Counterstance: inbox watch needs attention', 'The mailbox could not be checked. Open the Codex chat; the local event log has the details.', dir);
      }
    }
  };
  try {
    check();
    watcher = fs.watch(path.dirname(inbox), (_, name) => { if (!name || String(name) === path.basename(inbox)) { clearTimeout(timer); timer = setTimeout(check, 1000); } });
    watcher.on('error', (e) => { event(dir, { type: 'watch-error', message: e.message }); watcher.close(); });
    // Recover missed file events after sleep; this reads a local file, never an AI service.
    fallback = setInterval(check, 60000);
    process.once('exit', stop);
    return { stop, check };
  } catch (e) { stop(); throw e; }
}

function main() {
  if (process.platform !== 'win32') throw new Error('The desktop notifier is for Windows.');
  const command = process.argv[2] || '--watch', lock = path.join(STATE, 'watch.lock/owner.json');
  if (command === '--status') {
    const owner = readJSON(lock, {}); console.log(JSON.stringify({ running: alive(owner.pid), ...owner, startup: !!STARTUP && fs.existsSync(STARTUP), state: STATE })); return;
  }
  if (command === '--test-alert') {
    fs.mkdirSync(STATE, { recursive: true });
    notify('Counterstance: inbox watcher test', 'Setup test only. The local watcher uses no AI quota; new HQ mail will be announced here.', STATE); return;
  }
  if (command === '--uninstall') {
    if (STARTUP && fs.existsSync(STARTUP)) fs.unlinkSync(STARTUP);
    // Ask the exact watcher to exit via its stop file; never kill an unverified/reused PID.
    fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(path.join(STATE, 'stop'), ''); console.log('Startup removed; the watcher will stop within one second.'); return;
  }
  if (command === '--install') {
    fs.mkdirSync(STATE, { recursive: true });
    if (!fs.existsSync(path.join(STATE, 'state.json'))) save(path.join(STATE, 'state.json'), { seen: advance({}, fs.readFileSync(INBOX, 'utf8'), true).seen });
    fs.rmSync(path.join(STATE, 'stop'), { force: true });
    const quote = (s) => '"' + s + '"', commandLine = `${quote(process.execPath)} ${quote(SELF)} --watch`;
    const vbs = `CreateObject("WScript.Shell").Run "${commandLine.replaceAll('"', '""')}", 0, False\r\n`;
    fs.mkdirSync(path.dirname(STARTUP), { recursive: true }); fs.writeFileSync(STARTUP, vbs);
    if (!alive(readJSON(lock, {}).pid)) execFileSync('wscript.exe', ['//B', '//NoLogo', STARTUP], { windowsHide: true, stdio: 'ignore' });
    console.log('Hidden local watcher installed for this Windows login and future logins.'); return;
  }
  if (command !== '--watch') throw new Error('Use --install, --uninstall, --status, --test-alert or --watch.');
  const running = startWatch();
  const stopTimer = setInterval(() => { if (fs.existsSync(path.join(STATE, 'stop'))) { running.stop(); clearInterval(stopTimer); process.exit(0); } }, 1000);
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { running.stop(); process.exit(0); });
}
if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  try { main(); } catch (e) { fs.mkdirSync(STATE, { recursive: true }); event(STATE, { type: 'startup-error', message: e.message }); console.error(e.message); process.exitCode = 1; }
}
