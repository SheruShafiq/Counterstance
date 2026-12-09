// does the determinism check's "first run differs" come from the fixed-step accumulator (Game.acc) carried over?
await import('/dev/checks.js?v=' + Date.now());
if (ARGS.fix) { const sp = Game.startPlayground.bind(Game); Game.startPlayground = (...a) => { Game.acc = 0; return sp(...a); }; }
const out = [];
for (const n of ['modes', 'stations', 'enemies', 'parry', 'counters', 'abilities', 'movement', 'bindings', 'determinism']) { const r = await __runCheck(n, false); if (n === 'determinism') out.push(r.ok + ' ' + r.detail.slice(0, 90)); }
return out;
