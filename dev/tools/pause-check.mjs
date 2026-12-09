// Dev-only: what the game draws while paused (2026-12-09, js/game.js still()): scene renders a second in play, paused and on the death
// menu, stills of both menus, Resolution and Anti-aliasing changed while paused (their effect on the canvas), the settings' live window's
// gate, and resume. Real GPU.
//   node dev/tools/pause-check.mjs scratch/perf/s3/pause-after [--dpr 2]   (writes <prefix>.json and <prefix>-*.png; at dpr 2 Resolution resizes the canvas)
import { open } from '../headless.mjs';
import fs from 'fs';

const PRE = process.argv[2] || 'scratch/perf/s3/pause', DPR = process.argv.includes('--dpr') ? +process.argv[process.argv.indexOf('--dpr') + 1] : 1;
const H = await open({ path: '/#playground/1', seed: 1, w: 1280, h: 720, gpu: true, dpr: DPR });
const { page } = H, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await page.waitForFunction(() => Game.state === 'play' && !Loading.busy && document.getElementById('loadveil').hidden, null, { timeout: 180000 });
await page.keyboard.down('KeyW'); await sleep(1500); await page.keyboard.up('KeyW'); await sleep(1500);
await page.evaluate(() => { window.__rn = 0; const r = R.render; R.render = function (...a) { window.__rn++; return r.apply(this, a); }; });
const rate = async (ms = 2000) => { await page.evaluate(() => { window.__rn = 0; }); await sleep(ms); return +(await page.evaluate(() => window.__rn) / (ms / 1000)).toFixed(1); };
// the canvas as the player sees it: its size, and how bright it is (black would be ~0)
const canvas = () => page.evaluate(() => { const c = R.renderer.domElement; return { w: c.width, h: c.height, aa: Settings.get('aa'), resH: Settings.get('resH') }; });
const shot = async (name) => { const f = `${PRE}-${name}.png`; const b = await page.screenshot({ path: f }); return f; };
const out = { play: await rate() };
await page.evaluate(() => Game.pause()); await sleep(600);
out.paused = await rate(); out.pausedCanvas = await canvas(); await shot('pause-a'); await sleep(1500); await shot('pause-b');
// Resolution, then Anti-aliasing, changed while paused
const r0 = out.pausedCanvas.resH, a0 = out.pausedCanvas.aa;
const change = async (k, v) => { await page.evaluate(([k, v]) => { window.__rn = 0; Settings.set(k, v); }, [k, v]); await sleep(1000); return page.evaluate(() => window.__rn); }; // (renders in the second from the change)
out.resChanged = { renders: await change('resH', r0 === 1 ? 3 : 1), canvas: await canvas() }; await shot('pause-res');
await page.evaluate((v) => Settings.set('resH', v), r0); await sleep(800);
out.aaChanged = { renders: await change('aa', a0 === 0 ? 2 : 0), canvas: await canvas() }; await shot('pause-aa');
await page.evaluate((v) => Settings.set('aa', v), a0); await sleep(800);
// the settings' live window: drawn every frame while it's on; drawn again when it closes, then still
// (its tick stood in for: with no settings row under it, the real one closes itself at once)
out.preview = await page.evaluate(async () => { const w = (ms) => new Promise((r) => setTimeout(r, ms)), tk = Preview.tick; Preview.tick = () => {}; Preview.on = true; window.__rn = 0; await w(1000); const on = window.__rn; Preview.on = false; Preview.tick = tk; window.__rn = 0; await w(300); const closing = window.__rn; window.__rn = 0; await w(1000); return { rendersWhileOn: on, rendersAsItCloses: closing, rendersSecondAfter: window.__rn }; });
out.afterSettings = await rate(); out.afterSettingsCanvas = await canvas();
await shot('pause-c');
await page.evaluate(() => Game.resume()); await sleep(500); out.resumed = await rate(); out.resumedState = await page.evaluate(() => Game.state);
const where = () => page.evaluate(() => ({ x: Player.x, z: Player.z, t: Time.game }));
const w0 = await where(); await page.keyboard.down('KeyS'); await sleep(1200); await page.keyboard.up('KeyS'); const w1 = await where();
out.afterResume = { moved: +Math.hypot(w1.x - w0.x, w1.z - w0.z).toFixed(2), gameSeconds: +(w1.t - w0.t).toFixed(2) };
// the death menu (the Playground puts you back instead, so it's shown as the arcade's death would)
await page.evaluate(() => { Game.state = 'deadmenu'; Menu.showDead(); Input.unlock(); }); await sleep(600);
out.deadmenu = await rate(); await shot('dead-a'); await sleep(1500); await shot('dead-b');
await page.evaluate(() => { Game.state = 'play'; Menu.close(); }); await sleep(500); out.afterDead = await rate(1000);
out.errors = H.errs.slice(0, 5);
await H.close();
fs.writeFileSync(PRE + '.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
