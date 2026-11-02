// Dev-only: no console windows on Windows. A Node script started without a console (from the Claude app) opens a new console window for
// every child it spawns (git, the check, a co-op script, a slot job) unless the child asks for windowsHide (the user, 2026-11-02: "alot of
// random terminals keep opening, can u keep shells in bg"). Imported first, this makes windowsHide the default for every spawn and exec
// in the process, named imports included (syncBuiltinESMExports); an explicit windowsHide: false still wins. Elsewhere it does nothing.
import cp from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';

if (process.platform === 'win32' && !cp.__hidden) {
  // (the options' place: spawn, spawnSync, execFile, execFileSync and fork take (file, [args], [options]); exec and execSync (command, [options]))
  const at = (fileStyle, a) => !fileStyle ? 1 : Array.isArray(a[1]) || (a[1] == null && a.length > 2) ? 2 : 1;
  const wrap = (k, fileStyle) => { const f = cp[k]; cp[k] = function (...a) { const i = at(fileStyle, a), o = a[i];
    if (o && typeof o === 'object' && !Array.isArray(o)) a[i] = { windowsHide: true, ...o }; else if (o == null && i >= a.length - 1) a[i] = { windowsHide: true }; else if (typeof o === 'function') a.splice(i, 0, { windowsHide: true });
    return f.apply(this, a); }; };
  for (const k of ['spawn', 'spawnSync', 'execFile', 'execFileSync', 'fork']) wrap(k, true);
  for (const k of ['exec', 'execSync']) wrap(k, false);
  cp.__hidden = true; syncBuiltinESMExports();
}
