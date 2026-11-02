// The roof solo as Vee, the partner off (the phone's default): the story brings the stand-in Clyde for the roof (Partner.local.on(), js/roof.js),
// the drone's clip puts Vee down out cold, her body parries for him (the oath, judged on his machine), Noor down, the talk over her, and the
// stand-in handed back when the roof is left (Partner.local.off()). In real time, like partner-solo.mjs (the partner's game runs on its own
// frames in a hidden frame of the page). With --shots: play-camera frames → dev/shots/roof_solo_<n>.png.
import { open } from './headless.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SHOTS = process.argv.includes('--shots'), H = await open({ path: '/?agent#playground/1/vee', gpu: SHOTS, w: 1280, h: 720 }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = (fn, a) => H.page.evaluate(fn, a), out = {}; let shot = 0;
const waitFor = async (fn, secs = 15) => { const t0 = Date.now(); while (Date.now() - t0 < secs * 1000) { if (await fn()) return true; await sleep(250); } return !!(await fn()); };
const snap = async (n) => { if (SHOTS) await H.page.screenshot({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots', `roof_solo_${++shot}_${n}.png`) }); };
try {
  await H.page.waitForFunction(() => Game.mode === 'playground' && Game.state === 'play', null, { timeout: 60000 });
  await ev(() => { Settings.set('partner', false); Settings.set('oath', true); Player.setHero('vee', true); Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 1 }); });
  out.started = await ev(() => ({ place: Campaign.place, scene: !!Rooftop.scene, local: !!(Rooftop.scene && Rooftop.scene.f.local) }));
  let t = 0; while (t < 150 && !(await ev(() => Net.connected && Partner.here))) { await sleep(1000); t++; }
  out.linkedIn = t; if (t >= 150) throw new Error('the stand-in never came');
  out.partnerHero = await ev(() => Partner.hero);
  await sleep(2500); await snap('fight');
  await ev(() => { Player.hp = Math.max(Player.hp, 60); }); const o0 = await ev(() => Bot.frame.contentWindow.eval('Oath.count'));
  await ev(() => { Player.x = Partner.x + 0.9; Player.z = Partner.z + 0.4; Player.y = Partner.y; Rooftop.clip(Rooftop.scene); });
  await waitFor(() => ev(() => Player.state === 'dead')); out.down = await ev(() => ({ state: Player.state, armed: Oath.armed, vOut: !!Rooftop.scene.f.vOut }));
  await sleep(1500); await snap('clip'); await sleep(3500); await snap('oath');
  out.oathOnHim = (await ev(() => Bot.frame.contentWindow.eval('Oath.count'))) - o0;
  await ev(() => { const N = Rooftop.scene.f.noor; if (N && N.alive) N.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); });
  await waitFor(() => ev(() => Rooftop.scene && Rooftop.scene.f.ph === 'done')); await sleep(3200); out.end = await ev(() => ({ ph: Rooftop.scene.f.ph, aside: Dialogue.asides.map((a) => a.text).slice(0, 3) })); await snap('after');
  await ev(() => Campaign.start({ v: 1, place: 'home', stage: 5, clock: 160800, explore: false, serial: 2 })); await waitFor(() => ev(() => !Partner.local.active), 20); out.handedBack = await ev(() => !Partner.local.active);
  const errs = []; out.errs = errs;
  const ok = out.started.local && out.partnerHero === 'clyde' && out.down.state === 'dead' && out.down.armed && out.oathOnHim > 0 && out.end.ph === 'done' && out.handedBack && !errs.length;
  console.log(JSON.stringify({ ok, checks: [`the roof solo as Vee: the stand-in Clyde brought in (${out.linkedIn} s), Vee out cold by the clip and the oath armed, her body parried ${out.oathOnHim} for him, Noor down, the stand-in handed back`], out }, null, 1));
} catch (e) { console.log(JSON.stringify({ ok: false, errors: [[String(e.message)]], out }, null, 1)); }
finally { await H.close(); }
