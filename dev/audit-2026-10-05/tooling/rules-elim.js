await import('/dev/checks.js?v=' + Date.now());
const site = () => { const L = new Error().stack.split('\n').slice(2).find((l) => /\/js\/\w+\.js:\d+/.test(l) && !/time\.js/.test(l)); return L ? L.match(/js\/(\w+\.js:\d+)/)[1] : '?'; };
const seen = {}; let cur = '';
const F = Time.freeze.bind(Time); Time.freeze = (sec) => { const eff = sec * Settings.get('hitstop'); if (eff > 0.0551) { const k = cur + ' · ' + site() + ' · state ' + Player.state + (Player.atk ? ' atk ' + (Player.atk.name || Player.atkName || '') : '') + ' · ' + Math.round(eff * 1000) + ' ms'; seen[k] = (seen[k] || 0) + 1; } return F(sec); };
for (const n of ['charge3', 'elimFree', 'elimLast']) { cur = n; await __runCheck(n, false); }
return seen;
