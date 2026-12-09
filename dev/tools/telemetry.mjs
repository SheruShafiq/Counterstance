// Dev-only: read the telemetry (js/telemetry.js → convex/). Not shipped.
//   node dev/tools/telemetry.mjs                  the latest sessions (20; --limit N)
//   node dev/tools/telemetry.mjs <sid>            one session in full: machine, boot, every 30 s window, hitches, errors (a printed prefix is enough)
//   node dev/tools/telemetry.mjs --install <iid>  one install's sessions (the director's: F8 prints the iid in its telemetry line)
//   node dev/tools/telemetry.mjs --hitches <build> | --errors <build>   by build (the 8-letter hash F8 and the sessions show)
//   --json   raw JSON
// Needs CONVEX_URL (the deployment, https://<name>.convex.cloud; .env.local's is read when the environment has none) and
// TELEMETRY_READ_TOKEN (the secret set on the deployment: npx convex env set TELEMETRY_READ_TOKEN <secret>).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ConvexHttpClient } from 'convex/browser';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const local = (() => { try { return Object.fromEntries(fs.readFileSync(path.join(ROOT, '.env.local'), 'utf8').split(/\r?\n/).map((l) => /^([A-Z_]+)=(.*)$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2].trim()])); } catch { return {}; } })();
const URL_ = process.env.CONVEX_URL || local.CONVEX_URL, TOKEN = process.env.TELEMETRY_READ_TOKEN || local.TELEMETRY_READ_TOKEN;
if (!URL_ || !TOKEN) { console.error('telemetry: set CONVEX_URL (https://<name>.convex.cloud) and TELEMETRY_READ_TOKEN'); process.exit(2); }
const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i < 0 ? null : argv[i + 1]; }, JSONOUT = argv.includes('--json');
const c = new ConvexHttpClient(URL_), q = (name, a) => c.query(name, { token: TOKEN, ...a });
const when = (t) => (t ? new Date(t).toISOString().replace('T', ' ').slice(0, 19) : '-');
const row = (s) => `${s.sid.slice(0, 8)}  ${when(s.lastSeen)}  ${(s.build || '-').padEnd(8)}  ${(s.place || '-').padEnd(14)}  ${(s.backend || '?').padEnd(6)}  ${String(s.ready === false ? 'died: ' + s.stage : s.end || 'open').padEnd(9)}  win ${String(s.windows).padStart(3)}  hitch ${String(s.hitches).padStart(2)}  err ${String(s.errors).padStart(2)}  worst ${s.worstMs} ms  ${s.preset || ''}  ${(s.gpu || '').slice(0, 60)}  (install ${s.iid.slice(0, 8)})`;
const out = (x, f) => console.log(JSONOUT ? JSON.stringify(x, null, 1) : f(x));

const sid = argv.find((a, i) => !a.startsWith('--') && !(argv[i - 1] || '').startsWith('--'));
if (opt('--install')) out(await q('read:byInstall', { iid: opt('--install') }), (r) => r.map(row).join('\n') || '(none)');
else if (opt('--hitches')) out(await q('read:hitchesByBuild', { build: opt('--hitches') }), (r) => r.map((h) => `${when(h.at)}  ${h.sid.slice(0, 8)}  ${String(h.ms).padStart(5)} ms  ${h.cause.padEnd(13)}  ${h.place || '-'} @ ${h.t} s  ${h.tags || ''}`).join('\n') || '(none)');
else if (opt('--errors')) out(await q('read:errorsByBuild', { build: opt('--errors') }), (r) => r.map((e) => `${when(e.at)}  ${e.sid.slice(0, 8)}  ×${e.n}  ${e.kind}: ${e.msg}  ${e.where || ''}`).join('\n') || '(none)');
else if (sid) {
  const r = await q('read:session', { sid });
  if (!r) { console.log('(no such session)'); process.exit(1); }
  out(r, ({ session: s, windows, hitches, errors }) => [
    `session ${s.sid}  install ${s.iid}  build ${s.build}  ${s.backend}  ${s.route || ''}  tz ${s.tz}  ${when(s.firstSeen)} → ${when(s.lastSeen)}  end: ${s.end || 'open'}`,
    `machine: ${JSON.stringify(s.hardware)}`,
    `boot: ${JSON.stringify(s.boot)}`,
    `windows (${windows.length}):`, ...windows.map((w) => `  ${String(w.t).padStart(7)} s  ${(w.place || '-').padEnd(14)} ${String(w.frames).padStart(5)} fr  avg ${w.avg}  p50 ${w.p50}  p95 ${w.p95}  p99 ${w.p99}  max ${w.max}  >34 ${w.o34} >50 ${w.o50} >100 ${w.o100}  pipes ${w.pipes ?? '-'}  heap ${w.heapMB ?? '-'} MB  ${w.render || ''}${w.dyn ? ' dyn ' + w.dyn : ''}`),
    `hitches (${hitches.length}):`, ...hitches.map((h) => `  ${String(h.t).padStart(7)} s  ${String(h.ms).padStart(5)} ms  ${h.cause.padEnd(13)} ${h.place || '-'}  ${h.tags || ''}`),
    `errors (${errors.length}):`, ...errors.map((e) => `  ×${e.n}  ${e.kind}: ${e.msg}  ${e.where || ''}${e.stack ? '\n    ' + e.stack.split('\n').join('\n    ') : ''}`),
  ].join('\n'));
} else out(await q('read:latest', { limit: +(opt('--limit') || 20) }), (r) => r.map(row).join('\n') || '(none)');
