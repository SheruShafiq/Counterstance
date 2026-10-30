// The fight score's files as the game fetches them (HQ, 2026-10-29, FB-1166: FLAC, not WAV): each fetched and decoded by the browser, its length in samples
const c = new (window.AudioContext || window.webkitAudioContext)(), out = {};
for (const k of ['bed', 'pulse', 'drive', 'hook', 'stabs', 'lead', 'hal-sub', 'hal-top', 'hal-wall', 'stab', 'hit', 'end', 'in', 'out', 'rise', 'hal-dread', 'hal-turn', 'hal-console', 'hal-letgo', 'roof-fall', 'roof-oath', 'roof-down']) {
  const r = await fetch('music/combat/' + k + '.flac'); if (!r.ok) { out[k] = 'HTTP ' + r.status; continue; }
  try { const d = await c.decodeAudioData(await r.arrayBuffer()); out[k] = [d.length, d.sampleRate, d.numberOfChannels]; } catch (e) { out[k] = String(e); } }
return out;
