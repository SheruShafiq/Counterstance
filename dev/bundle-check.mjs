// Boot the packaged page itself: the source loader can work while the single-file build fails.
import { open } from './headless.mjs';
export async function checkBundle(at = '/dist/counterstance.html') {
  const H = await open({ path: at });
  try {
    const result = await H.page.evaluate(async () => {
      if (document.compatMode !== 'CSS1Compat') throw new Error('Bundle is not in standards mode');
      if (!document.querySelector('meta[name="viewport"]')) throw new Error('Missing phone viewport');
      if (!window.THREE || !window.WGPU) throw new Error('Missing the renderer (three r187, js/webgpu/boot.js)');
      Game.startPlayground(9); Player.setHero('clyde', true);
      Embodied.receive(Player, 1, 0, 2, .8, true); Player.animate(1 / 60); Player.render();
      if (!Embodied.on(Player) || !Player.embodied?.active || !Number.isFinite(Embodied.pose(Player).roll)) throw new Error('the embodied body failed');
      Sound.init(); await Samples.load(); await Samples.decode();
      for (const name of Object.keys(Samples.LEVEL)) if (!Samples.ready(name)) throw new Error('Missing bundled sound: ' + name);
      return { hero: Player.hero, sounds: Object.keys(Samples.book).length };
    });
    await H.page.waitForTimeout(500);
    if (H.errs.length) throw new Error(H.errs.join(' | '));
    return result;
  } finally { await H.close(); }
}
