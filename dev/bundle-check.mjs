// Boot the packaged page itself: the source loader can work while the single-file build fails.
import { open } from './headless.mjs';
export async function checkBundle(at = '/dist/counterstance.html') {
  const H = await open({ path: at });
  try {
    const result = await H.page.evaluate(() => {
      if (document.compatMode !== 'CSS1Compat') throw new Error('Bundle is not in standards mode');
      if (!document.querySelector('meta[name="viewport"]')) throw new Error('Missing phone viewport');
      if (!window.THREE || !window.OutputPass) throw new Error('Missing title renderer adapters');
      document.getElementById('p-try').click();
      for (const id of ['embodiedMotion', 'embodiedImpact', 'embodiedMaterials']) {
        const button = document.querySelector(`[data-id="${id}"] [data-k="B"]`);
        if (!button) throw new Error('Missing option: ' + id);
        button.click();
      }
      Game.startPlayground(9); Player.setHero('clyde', true);
      Embodied.receive(Player, 1, 0, 2, .8, true); Player.animate(1 / 60); Player.render();
      if (!Embodied.on(Player) || !Player.embodied?.active || !Number.isFinite(Embodied.pose(Player).roll)) throw new Error('Body option failed');
      return { options: 3, hero: Player.hero, bodyActive: true };
    });
    await H.page.waitForTimeout(500);
    if (H.errs.length) throw new Error(H.errs.join(' | '));
    return result;
  } finally { await H.close(); }
}
