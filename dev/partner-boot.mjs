// How long the solo partner's hidden game (bot.js, ?bot=1) takes to be ready, by stage (HQ, 2026-10-29: "about 90 s to link even alone
// at load 15 ... aim under 20 s"): the page alone, as the frame loads it, polled every 100 ms: the scripts in, the game's boot done,
// the menu ready, the brain ready; and what it did on the way (the shader burn, the title, sound). Run on a quiet machine, twice.
//   node dev/partner-boot.mjs [--runs 2]
import { open } from './headless.mjs';
import os from 'os';
const runs = +(process.argv[process.argv.indexOf('--runs') + 1] || 1) || 1, res = [], inPage = process.argv.includes('--in-page');
// --in-page: as the game brings it, the frame inside a host playing the Playground (one main thread for both: the host's frames between its scripts)
if (inPage) for (let r = 0; r < runs; r++) {
  const H = await open({ path: '/?agent#playground/1/vee', gpu: process.argv.includes('--gpu'), w: 1280, h: 720 }), ev = (s) => H.page.evaluate(s).catch(() => null), at = {};
  await H.page.waitForFunction(() => typeof Game !== 'undefined' && Game.mode === 'playground' && Game.state === 'play', null, { timeout: 120000 });
  at.already = await ev('!!Bot.frame'); await ev('Bot.stop()'); await new Promise((q) => setTimeout(q, 1500)); // (a frame some route brought: gone, so this one is timed from its start)
  const t0 = Date.now(); await ev("void Bot.start({ local: true, quiet: true }), 1"); // (not awaited: the page would hold the promise till linked)
  const marks = { scripts: "typeof Desync !== 'undefined'", game: "typeof Game !== 'undefined' && !!Game.state", menu: "typeof Menu !== 'undefined' && !!Menu.ready", brain: "typeof BotBrain !== 'undefined' && !!BotBrain.ready" }, inF = (s) => `(() => { try { return Bot.frame.contentWindow.eval(${JSON.stringify(s)}); } catch (e) { return false; } })()`;
  while (Date.now() - t0 < 240000 && !at.linked) { for (const [k, s] of Object.entries(marks)) if (!at[k] && await ev(inF(s))) at[k] = +((Date.now() - t0) / 1000).toFixed(1); if (!at.linked && await ev('Net.connected && Partner.here')) at.linked = +((Date.now() - t0) / 1000).toFixed(1); await new Promise((q) => setTimeout(q, 100)); }
  at.hostFps = await ev('Math.round(1 / (Game.dtRaw || 1))'); at.load = +os.loadavg()[0].toFixed(1); at.errs = H.errs.slice(0, 3); res.push(at); await H.close();
}
if (inPage) { console.log(JSON.stringify(res, null, 1)); process.exit(0); }
for (let r = 0; r < runs; r++) {
  const t0 = Date.now(), H = await open({ path: '/?bot=1' }), at = {}, ev = (s) => H.page.evaluate(s).catch(() => null);
  const marks = { scripts: "typeof Desync !== 'undefined'", game: "typeof Game !== 'undefined' && !!Game.state", menu: "typeof Menu !== 'undefined' && !!Menu.ready", brain: "typeof BotBrain !== 'undefined' && !!BotBrain.ready" };
  while (Date.now() - t0 < 240000 && !at.brain) { for (const [k, s] of Object.entries(marks)) if (!at[k] && await ev(s)) at[k] = +((Date.now() - t0) / 1000).toFixed(1); await new Promise((q) => setTimeout(q, 100)); }
  at.what = await ev("({ state: Game.state, mode: Game.mode, burn: typeof Gfx !== 'undefined' ? (Gfx.burnState || Gfx.burned || null) : null, title: typeof Title !== 'undefined' ? !!Title.on : null, sound: typeof Sound !== 'undefined' && !!Sound.ctx, frames: R.renderer ? R.renderer.info.render.frame : 0, programs: R.renderer ? R.renderer.info.programs.length : 0, geos: R.renderer ? R.renderer.info.memory.geometries : 0 })");
  at.load = +os.loadavg()[0].toFixed(1); at.errs = H.errs.slice(0, 3); res.push(at); await H.close();
}
console.log(JSON.stringify(res, null, 1));
