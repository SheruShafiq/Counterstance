// Dev-only (Track 4, 2026-11-28): the club slice's sound, checked in the real game in headless Chromium on the GPU (dev/headless.mjs).
// Loads ?slice=club (with ?clubmusic=1: the club's music plays under a webdriver), opens the audio context with a key, puts the game in
// play, and reports: Beat 00:17 playing from its intro with its loop points on the groove, every club_* take decoded, every named cue
// playing (and the parry and the blast dipping the music: Sound.mixStats.ducks), the old names routed to the club's takes, and every
// console error and decode failure on the page (none expected).
//   node dev/sound/club-check.mjs
import { open } from '../headless.mjs';

const H = await open({ path: '/?gpu=1&slice=club&clubmusic=1', w: 960, h: 540, gpu: true }), page = H.page, out = {};
try {
  await page.waitForFunction(() => typeof Sound !== 'undefined' && typeof ClubMusic !== 'undefined' && typeof Samples !== 'undefined' && typeof Game !== 'undefined', null, { timeout: 120000 });
  await page.keyboard.press('Shift'); // (the gesture: Sound.init)
  await page.waitForFunction(() => Sound.ctx && Samples.book, null, { timeout: 30000 });
  await page.evaluate(() => Samples.decode());
  await page.waitForFunction(() => ['club_parry_1', 'club_parry_2', 'club_parry_3', 'club_cutter_slash', 'club_cutter_dive', 'club_bulk_cleave', 'club_bulk_ram', 'club_breach_blast', 'club_hook_fire', 'club_hook_reel', 'club_taken_surge', 'club_taken_down'].every((n) => Samples.ready(n)), null, { timeout: 60000 });
  out.gpu = await page.evaluate(async () => { if (!navigator.gpu) return 'none'; const a = await navigator.gpu.requestAdapter(), i = a && (a.info || (a.requestAdapterInfo && await a.requestAdapterInfo())); return 'webgpu ' + (i ? [i.vendor, i.architecture, i.device, i.description].filter(Boolean).join(' ') : '?'); });
  // the music: in play, the slice's groove from its intro
  const was = await page.evaluate(() => Game.state);
  await page.evaluate(() => { if (Game.state !== 'play') Game.state = 'play'; });
  await page.waitForFunction(() => ClubMusic.state().playing, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  out.music = await page.evaluate(() => { const s = ClubMusic.state(), b = ClubMusic.buffers(); return { ...s, dur: Object.fromEntries(Object.entries(b).map(([k, v]) => [k, +v.duration.toFixed(2)])) }; });
  out.stateBefore = was;
  // the cues, each once, a beat apart; and the old names under the slice
  const D0 = await page.evaluate(() => ({ ...Sound.mixStats.ducks }));
  out.cues = await page.evaluate(async () => {
    const r = {}, wait = (s) => new Promise((x) => setTimeout(x, s * 1000)), n0 = Samples.n || 0;
    for (const [k, o] of [['cutterParry', { weight: 0.1 }], ['cutterParry', { weight: 0.5 }], ['cutterParry', { weight: 1 }], ['cutterSlash', {}], ['cutterDive', {}], ['bulkheadCleave', {}], ['bulkheadRam', {}], ['breachBlast', { k: 1 }], ['meathookFire', {}], ['meathookReel', {}], ['takenSurge', {}], ['takenDown', {}]]) {
      r[k + (o.weight != null ? '@' + o.weight : '')] = Sound[k](o) !== false; await wait(0.12);
    }
    const n1 = Samples.n; Sound.parry({ weight: 'heavy' }); Sound.parryMedium({}); Sound.say('cannonFire', { k: 0.8 }); r.routedOldNames = Samples.n - n1; r.played = Samples.n - n0; return r;
  });
  out.ducks = await page.evaluate((D0) => { const D = Sound.mixStats.ducks; return { parry: D.parry - D0.parry, counter: D.counter - D0.counter, hit: D.hit - D0.hit }; }, D0);
  await page.waitForTimeout(500);
  out.after = await page.evaluate(() => ClubMusic.state());
  out.errors = H.errs.filter((e) => !/favicon|matchmak|font/i.test(e));
} finally { await H.close(); }
console.log(JSON.stringify(out, null, 1));
const bad = !out.music?.playing || out.music.part !== 'fight' || !out.music.loop || Object.values(out.cues || {}).some((v) => v === false) || out.errors.length;
process.exit(bad ? 1 : 0);
