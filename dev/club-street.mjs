// The club's street side (CS-035, FB-1224, the brief's row 0; js/clubmusic.js ClubMusic.street, agreed with the music lane 2026-11-06),
// as a state machine: the harness has no AudioContext, so this runs clubmusic.js in node against a stand-in Web Audio graph and a clock
// moved by hand. The street starting, a new k gliding (never a restart), the club's doors parting on the same sources and t0, street()
// ignored inside, the club's end, and street(null) ending on the next bar line. (The gains and cutoffs themselves are not read here.)
// node dev/club-street.mjs → JSON { ok, checks }
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = []; const assert = (ok, s) => { if (!ok) throw Error(s); checks.push(s); };
const param = (v) => ({ value: v, last: v, setTargetAtTime(x) { this.last = x; }, cancelScheduledValues() {}, setValueAtTime(x) { this.last = x; } });
let now = 10, started = 0;
const ctx = { get currentTime() { return now; }, createGain: () => ({ gain: param(1), connect() {} }), createBiquadFilter: () => ({ type: '', Q: param(1), frequency: param(350), gain: param(0), connect() {} }),
  createBufferSource: () => ({ buffer: null, loop: false, connect() {}, start() { started++; }, stop() {} }), decodeAudioData: async () => ({ duration: 30 }) };
const S = { ctx, musicIn: () => ({}), tickAmbience() {} };
const sandbox = { console, Math, Promise, navigator: { webdriver: false }, fetch: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }),
  Sound: S, Settings: { get: () => true }, Game: { state: 'play' }, ClubDance: { heat: 0.2 }, Club: { scene: null, active: () => false } };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/clubmusic.js'), 'utf8') + '\n;globalThis.ClubMusic = ClubMusic;', sandbox);
const M = sandbox.ClubMusic, tick = () => S.tickAmbience(0.016), flush = () => new Promise((r) => setTimeout(r, 10));
try {
  // the street
  M.street(0.5); await flush(); await flush();
  let c = M.clock(); assert(c.playing && c.part === 'dance' && c.BPM === 124, `the street plays the dance (${JSON.stringify(c)})`);
  const t0 = c.t0; tick(); assert(M.playing(), 'the street plays on outside the club');
  // (the graph's nodes are inside the module: read them through what street() set, by setting again and checking it stays)
  M.street(0.8, { duck: 0.5 }); assert(M.clock().t0 === t0, 'a new k glides, never a restart');
  // the doors part: the club's scene starts
  sandbox.Club.scene = { t: 0, mid: false, phase: 'dance' }; sandbox.Club.active = () => true; const n0 = started; now += 2; tick();
  c = M.clock(); assert(c.playing && c.t0 === t0 && started === n0, `into the club: the same sources and t0 (started ${started - n0} more)`);
  M.street(0.2); assert(M.clock().t0 === t0 && M.playing(), 'street() ignored inside the club');
  // out of the club (the scene gone): the room's end; then the street again, and street(null) on the next bar line
  sandbox.Club.scene = null; sandbox.Club.active = () => false; tick(); assert(!M.playing(), 'leaving the club ends it');
  now += 5; M.street(0.6); await flush(); await flush(); c = M.clock(); assert(c.playing && c.t0 > t0, 'the street again from its own start');
  now = c.t0 + 1.3 * c.BAR; M.street(null); assert(M.playing(), 'street(null): still playing to the bar line');
  now = c.t0 + 2 * c.BAR + 0.2; tick(); assert(!M.playing(), 'street(null): stopped after the next bar line');
  console.log(JSON.stringify({ ok: true, checks }, null, 1));
} catch (e) { console.log(JSON.stringify({ ok: false, checks, error: String(e.message || e) }, null, 1)); process.exitCode = 1; }
