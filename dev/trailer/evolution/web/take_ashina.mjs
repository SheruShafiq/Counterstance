import fs from 'node:fs';
const lib = fs.readFileSync('D:/CSTrailer/web/ap_lib.js', 'utf8');
const MODE = process.env.MODE || 'rec';          // 'dev' = fast uncaptured stepping, 'rec' = captured frames
const STOP = process.env.STOP || '';              // stop after phase name (dev)

export default {
  name: 'web_ashina', url: 'https://ashina-chi.vercel.app/',
  async run(c) {
    let FR = 0;
    const frame = async (n = 1) => {
      FR += n;
      if (MODE === 'dev') await c.js(k => { for (let i = 0; i < k; i++) window.__vt.step(1000 / 60); }, n);
      else await c.wait(n / 60);
    };
    const adv = (sec) => frame(Math.max(1, Math.round(sec * 60)));
    const until = async (fn, max = 10, arg) => {
      const n = Math.round(max * 60);
      for (let i = 0; i < n; i++) { if (await c.js(fn, arg)) return true; await frame(1); }
      return false;
    };
    const simT = () => c.js(() => +window.__ashina.clock.simTime.toFixed(2));
    const mark = async (name) => c.log(`#### ${name}  frame=${FR}  sim=${await simT()}  ${JSON.stringify(await c.js(() => { const s = AP.snap(); return { hp: s.hp, ch: s.ch, t: s.tally, en: s.en.map(e => e.s[0] + e.hp + (e.a ? '' : 'x')).join(',') }; }))}`);
    const cfg = (o) => c.js(o => Object.assign(AP.cfg, o), o);
    const q = (...cmds) => c.js(cm => AP.q.push(...cm), cmds);
    const stopAt = (n) => STOP === n;

    await c.idle(2);
    await c.js(src => (0, eval)(src), lib);
    await c.js(() => { window.__tune.camLockDistance = 3.3; window.__tune.camLockShoulder = 0.62; });
    await c.page.click('#btn-play');
    await c.idle(0.3);

    // ---------------------------------------------------------------- P1 sprint / dash / step
    await c.js(() => { AP.vt0 = window.__vt.now; });
    await mark('P1 start');
    await cfg({ guard: true, attack: false, move: { mode: 'dir', x: 0, y: 1, sprint: true }, yawRate: -0.85, pitch: 0.12 });
    await adv(1.8);
    await q('dash');              // dash while sprinting
    await adv(1.2);
    await cfg({ move: { mode: 'dir', x: 1, y: 0.4, sprint: true } });
    await q('step');              // side step
    await adv(1.0);
    await cfg({ move: { mode: 'dir', x: 0, y: 1, sprint: true }, yawRate: -0.6 });
    await adv(1.8);
    await mark('P1 end');
    if (stopAt('P1')) return;

    // ---------------------------------------------------------------- P2 lock-on + cycle
    await cfg({ move: null, yawRate: 0, pitch: 0.34 });
    await q('lock');
    await adv(0.9);
    await q('cycleR');
    await adv(0.9);
    await q('cycleL');
    await adv(0.8);
    await mark('P2 end');
    if (stopAt('P2')) return;

    // ---------------------------------------------------------------- P3 combat: combos + deflects
    await cfg({ guard: true, attack: true, move: { mode: 'toward', stop: 1.0 } });
    await adv(8);
    await mark('P3 end');
    if (stopAt('P3')) return;

    // ---------------------------------------------------------------- P4 flurry -> riposte -> counter smash
    await cfg({ attack: false, autoCounter: true });
    await until(() => { const g = window.__ashina; return g.liveEnemies.every(e => e.state !== 'attack') && g.player.canAct; }, 4);
    await q('flurry');
    const gotCounter = await until(() => window.__ashina.tally.counter > 0, 6);
    await mark('P4 counter landed ' + gotCounter);
    await adv(2.2);
    await cfg({ autoCounter: false });
    await mark('P4 end');
    if (stopAt('P4')) return;

    // ---------------------------------------------------------------- P5 perfect dodge -> beam
    await cfg({ guard: true, attack: false, dodgeAt: 0.1, dodgeDir: null, autoBeam: true, move: { mode: 'toward', stop: 2.2 } });
    const pd = await until(() => AP.stats.perfect > 0, 8);
    await mark('P5 perfect dodge ' + pd);
    await adv(1.6);
    await cfg({ guard: true, dodgeAt: null, dodgeDir: null, autoBeam: false });
    await mark('P5 end');
    if (stopAt('P5')) return;

    // ---------------------------------------------------------------- P6 farm charges
    await cfg({ guard: true, attack: true, move: { mode: 'toward', stop: 1.0 } });
    await until(() => window.__ashina.player.charges >= 7, 12);
    await mark('P6 end');
    if (stopAt('P6')) return;

    // ---------------------------------------------------------------- P7 flow state -> rampage
    await cfg({ attack: false, move: null });
    await until(() => { const g = window.__ashina; return g.liveEnemies.every(e => e.state !== 'attack') && g.player.canAct; }, 5);
    await c.js(() => AP.freeze(true));
    await q('flow');
    await adv(0.5);
    await q('menuDown');
    await adv(0.5);
    await q('menuUp');
    await adv(0.5);
    await q('flow');
    await c.js(() => window.__ashina.input.scriptAbilityHeld(true));
    await adv(0.9);
    await c.js(() => window.__ashina.input.scriptAbilityHeld(false));
    await c.js(() => AP.freeze(false));
    await until(() => !window.__ashina.player.counterActive, 5);
    await adv(0.8);
    await mark('P7 end');
    if (stopAt('P7')) return;

    // ---------------------------------------------------------------- P8 sweep
    await cfg({ attack: true, move: { mode: 'toward', stop: 1.0 } });
    await until(() => window.__ashina.player.charges >= 6, 14);
    await cfg({ attack: false, move: null });
    await until(() => { const g = window.__ashina; return g.liveEnemies.every(e => e.state !== 'attack') && g.player.canAct; }, 5);
    await c.js(() => { AP.freeze(true); });
    await q('flow');
    await adv(0.5);
    await q('menuDown');
    await adv(0.7);
    await q('flow');
    await c.js(() => window.__ashina.input.scriptAbilityHeld(true));
    await adv(1.1);
    await c.js(() => { window.__ashina.input.scriptAbilityHeld(false); AP.freeze(false); });
    await until(() => !window.__ashina.player.counterActive, 4);
    await adv(1.0);
    await mark('P8 end');
    if (stopAt('P8')) return;

    // ---------------------------------------------------------------- P9 finale
    await cfg({ guard: true, attack: true, move: { mode: 'toward', stop: 1.0 } });
    await adv(4);
    await cfg({ attack: false, autoCounter: true });
    await until(() => { const g = window.__ashina; return g.liveEnemies.every(e => e.state !== 'attack') && g.player.canAct; }, 4);
    await q('flurry');
    const got2 = await until(() => window.__ashina.tally.counter > 1, 6);
    await mark('P9 counter2 ' + got2);
    await adv(2.5);
    await cfg({ autoCounter: false, attack: true });
    await adv(2.5);
    await mark('P9 end');
    const ev = await c.js(() => AP.ev);
    const vt0 = await c.js(() => AP.vt0);
    const out = ev.map(e => ({ f: Math.round((e.vt - vt0) / (1000 / 60)), ...e }));
    fs.writeFileSync('D:/CSTrailer/web/ashina_events_' + MODE + '.json', JSON.stringify(out));
    c.log(`TOTAL frames=${FR}`);
  }
};
