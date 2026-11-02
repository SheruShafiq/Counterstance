// Dev-only: the machine's load, as the Mac's one-minute load average reads it (busy cores), on every OS. os.loadavg() is always [0, 0, 0]
// on Windows, so the co-op pool ran three wide and the guards' slack stayed 2 whatever the lanes were running (2026-11-02, the PC's
// landings: day2-coop past 360 s and partner-solo's revive failing beside two others, both passing alone). On Windows it samples the
// cores' busy time over ms (a blocking wait that costs no CPU, so it can size a const at import), times the number of cores.
import os from 'node:os';

const times = () => os.cpus().reduce((a, c) => { const t = c.times, all = t.user + t.nice + t.sys + t.irq + t.idle; a.busy += all - t.idle; a.all += all; return a; }, { busy: 0, all: 0 });
export function load(ms = 1000) {
  if (process.platform !== 'win32') return os.loadavg()[0];
  const a = times(); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); const b = times();
  return b.all > a.all ? (b.busy - a.busy) / (b.all - a.all) * os.cpus().length : 0;
}
