import { open } from './headless.mjs';
const target = process.argv[2], prior = process.argv[3];
const H = await open({ seed: 1, w: 960, h: 540 }); await H.page.evaluate(async () => { await import('/dev/drive.js'); await import('/dev/checks.js?v=' + Date.now()); });
await H.page.evaluate(async (n) => window.__runCheck(n, false), prior);
const s = await H.page.evaluate(() => ({ c7: Chapter7.scene && Chapter7.scene.f.ph, wt: Player.walkToggle, mode: Game.mode, cap: JSON.stringify(Player.vm && Player.vm.spCap), jump: Player.jumpV, tired: typeof Road !== 'undefined' && Road.tired && Road.tired(), road: typeof Road !== 'undefined' && !!Road.scene, g: Player.gaitSpeed && Player.gaitSpeed(), hero: Player.hero }));
const r = await H.page.evaluate(async (n) => window.__runCheck(n, false), target);
console.log(prior.slice(0, 30), JSON.stringify(s), r.ok, String(r.detail).slice(0, 160)); await H.close(); process.exit(0);
