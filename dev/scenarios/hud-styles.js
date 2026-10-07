// The HUD styles side by side (CS-202, 2026-10-07): the same moments of an arcade fight in each style (Settings → HUD style: 0 classic,
// 1 readouts, 2 status line), whole frames as the player sees them (dev/shots/hud_<style>_<moment>.png).
//   node dev/tools/run.mjs dev/scenarios/hud-styles.js [--arg styles=1,2] [--arg hero=vee]
const styles = String(ARGS.styles ?? '0,1,2').split(',').map(Number), out = [];
const moment = async (tag, setup) => {
  for (const st of styles) {
    Settings.v.hudStyle = st; __reseed(3); Game.start(1); Player.setHero(ARGS.hero || 'vee', true); __run(0.6);
    for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0;
    place(0, 5, 0); Player.yaw = Math.PI; Cam.pitch = 0.16; __run(0.2);
    const foes = [['ronin', -1.6, 0.5], ['brute', 2.2, -1.5], ['caster', -3.5, -3.5]].map(([t, x, z]) => Enemies.spawn(t, x, z, { spawn: 'drop' })); __run(1.2);
    for (const e of foes) { e.state = 'idle'; e.cooldown = 9; e.shownHpT = 3; e.hp = e.maxHp * 0.7; } Player.target = foes[0]; Game.banner = null; __run(0.1);
    await setup(foes);
    __shot(`hud_${st}_${tag}`); out.push(`hud_${st}_${tag}`);
  }
};
await moment('fight', async (f) => {
  Combat.streak = 9; Combat.tier = 1; HUD.seenTiers = 2; Combat.debt = 15; HUD.anim.debtPrev = 15; HUD.anim.births.length = 0; Player.hp = 72; HUD.hpShown = HUD.hpTrail = 72; HUD.anim.hpPrev = 72;
  FX.text(f[0].x, f[0].y + 2.4, f[0].z, 'GUARDED', { size: 13, color: '#bfe0ff', life: 2, pop: 1.2 }); FX.text(f[1].x, f[1].y + 2.6, f[1].z, '37', { size: 22, color: '#fff', life: 2, num: true, code: 'CTR' });
  FX.text(Player.x, Player.y + 2.6, Player.z, 'FLAME DANCE', { size: 24, color: '#ff3a55', life: 2, pop: 1.6 }); __run(0.25);
});
await moment('hurt', async () => { Combat.streak = 3; Combat.debt = 7; Player.hp = 60; HUD.hpShown = HUD.hpTrail = 60; HUD.anim.hpPrev = 60; __run(0.05); Player.hp = 38; __run(0.12); });
await moment('ready', async () => { Combat.debt = 5; __run(0.1); Combat.debt = 7; Combat.streak = 14; Combat.tier = 2; HUD.anim.tierAt = Time.real; __run(0.12); });
await moment('banner', async () => { Game.banner = { text: 'The Rooftops', t: 0, n: 3 }; __run(0.7); Prompt.cur = null; Prompt.show('Every parry is Weight.', { sub: 'HOLD E TO GATHER A COUNTER · LET GO TO UNLEASH IT', dur: 6 }); __run(0.6); });
await moment('wheel', async () => { Combat.debt = 20; Abilities.openWheel(); __run(0.2); });
Abilities.open = false; Settings.v.hudStyle = 1;
await Promise.all(__shots); return out;
