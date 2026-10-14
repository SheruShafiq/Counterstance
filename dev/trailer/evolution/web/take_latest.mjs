import { boot, PAGE2, PAGE3, PAGE4, stepUntil } from './lib.mjs';
const CAP = process.env.CAP !== '0';
const WIN = process.env.WIN === '1';
const WINS = [[0,420],[695,1010],[1259,1500],[1625,1900],[2125,2300],[2364,2565],[2745,3010],[3190,3390],[3506,3790],[3880,3995],[4196,4545],[4835,5135],[5150,5560],[5700,5825],[6230,6640]];
let gf = 0; const inWin = () => WINS.some(([a, b]) => gf >= a && gf < b);
const ONLY = (process.env.SEGS || '').split(',').filter(Boolean);
const want = (n) => !ONLY.length || ONLY.includes(n);
const M = [];
export default {
  name: process.env.TAKE || 'web_latest', url: 'https://counterstance.vercel.app/',
  async run(c) {
    await boot(c);
    await c.js(PAGE2); await c.js(PAGE3); await c.js(PAGE4);
    await c.js(() => { Settings.set('hints', false); Settings.set('camDist', 0.85); NIGHT_ONE.zones.length = 0; Game.seed = 20261012; });
    const mark = (s) => { M.push([c.frame, s]); c.log(`F${c.frame} GF${gf} ${s}`); };
    const st = (max) => stepUntil(c, max, () => { const cap = CAP && (!WIN || inWin()); if (process.env.LOGEV) c.js((g) => { D.gf = g; D.evOn = true; }, gf); gf++; return cap; });
    const start = async (k, label) => {
      await c.js((k) => { Game.startStory(k); }, k);
      await c.idle(3.2);
      await c.js(() => { D.reset(); Combat.debt = 0; });
      mark('START ' + label);
    };
    let pc = 0; const probe = async (tag, every = 30) => { if ((pc++ % (+process.env.PCN || 3)) !== 0) return; c.log(tag + ' ' + JSON.stringify(await c.js(() => { const P = Player; return { f: D.f, st: P.state, x: +P.x.toFixed(1), y: +P.y.toFixed(1), z: +P.z.toFixed(1), hp: P.hp | 0, deb: Combat.debt | 0, en: D.alive().map(e => e.type[0] + (e.hp | 0)).join(',') + (Level.boss ? ' B' + (Level.boss.hp|0) : ''), fight: !!Level.fight, cl: Level.cleared, pl: D.plan ? D.plan.name + D.plan.i : '-', ak: P.attack && P.attack.key, gl: P.gatherLevel, lp: P.landPhase, sT: +P.stateT.toFixed(2), wc: +(P.waveCharge||0).toFixed(2), hs: Input.held('slide'), rel: Game.release && Game.release.form }; }))); };

    // ================= A : traversal + room 1 (LEAD) =================
    if (want('A')) {
      await start(1, 'A traversal');
      await c.js(() => {
        Combat.debt = 30; Cam.yaw = 0; D.parry = true; const P = Player;
        D.script = [
          { at: 20, d: () => D.k('Space', true) },                       // charge the jump
          { at: 108, d: () => { D.k('KeyW', true); } },
          { at: 112, d: () => { D.k('Space', false); } },
          { w: () => !P.onGround && P.vy < 0 && P.z < -30, d: () => D.tap('Space', 3) },
          { w: () => P.onGround && P.z < -35, d: () => { D.tap('ShiftLeft', 3); } },
          { w: () => P.z < -37 && P.onGround, d: () => { D.k('KeyA', true); } },
          { w: () => P.x < -3.0, d: () => { D.k('KeyA', false); } },
          { w: () => P.z < -43.8, d: () => { D.tap('Space', 4); } },
          { w: () => !P.onGround && P.z < -46.0, d: () => { D.tap('KeyA', 6); } },
          { w: () => P.state === 'wallrun' && P.z < -57, d: () => { D.tap('Space', 3); } },
          { w: () => P.onGround && P.z < -64, d: () => { D.tap('ShiftLeft', 3); } },
        ];
      });
      await c.js(() => { D.cond = () => Level.fight; });
      for (let i = 0; i < 12; i++) { await st(60); if (i % 2 == 0) await probe('A' + i); if (await c.js(() => !!Level.fight)) break; }
    }

    if (want('A')) {
      // ---- R1 fight ----
      mark('R1 fight begins');
      await c.js(() => { D.ai = D.fight; D.parry = true; D.script = [ { at: D.f + 40, d: () => D.drawCut() }, { at: D.f + 300, d: () => D.launch() } ]; });
      await c.js(() => { D.cond = () => !Level.fight; });
      for (let i = 0; i < 40; i++) { await st(60); await probe('R1_' + i); if (await c.js(() => !Level.fight)) break; }
      await st(1);
    }

    // ================= B : plank, slide, dive  +  R2 (WEIGHT) =================
    if (want('B')) {
      await start(2, 'B plank/dive');
      await c.js(() => {
        Combat.debt = 30; Cam.yaw = 0; D.parry = true; const P = Player;
        D.script = [
          { at: 10, d: () => D.k('KeyW', true) },
          { at: 16, d: () => D.tap('ShiftLeft', 3) },
          { w: () => P.z < -118.5, d: () => { D.tap('KeyC', 6); } },
          { w: () => P.z < -124.6, d: () => { D.tap('Space', 4); } },
          { w: () => !P.onGround && P.y < 0.8 && P.vy < -8, d: () => { D.k('KeyC', true); } },
          { w: () => P.state === 'heroLand', d: () => { D.k('KeyW', false); } },
          { w: () => P.state === 'heroLand' && P.stateT > 0.7, d: () => { D.k('KeyC', false); } },
        ];
        D.cond = () => P.state === 'heroLand' && P.stateT > 0.6;
      });
      for (let i = 0; i < 30; i++) { await st(60); await probe('B' + i); if (await c.js(() => !!Level.fight)) break; }
      await c.js(() => { D.cond = () => Player.state !== 'heroLand' || (Player.landPhase === 'charge' && Player.stateT > 0.9); });
      await st(300);
      await c.js(() => { D.k('KeyC', false); });
      await st(40);
      mark('R2 fight begins');
      await c.js(() => { Combat.debt = 16; D.ai = D.fight; D.parry = true; D.cond = () => !Level.fight;
        D.script = [ { at: D.f + 50, d: () => D.lance(10) }, { at: D.f + 200, d: () => D.launch() }, { at: D.f + 520, d: () => D.counter(2, null, 6) } ]; });
      for (let i = 0; i < 40; i++) { await st(60); await probe('R2_' + i); if (await c.js(() => !Level.fight)) break; }
      await st(1);
    }

    // ================= C : sign run + R3 (A HUNDRED CUTS) =================
    if (want('C')) {
      await start(3, 'C sign run');
      await c.js(() => {
        Combat.debt = 14; Cam.yaw = 0; D.parry = true; const P = Player;
        D.script = [
          { at: 10, d: () => D.k('KeyW', true) },
          { at: 16, d: () => D.tap('ShiftLeft', 3) },
          { w: () => P.z < -161.2, d: () => { D.tap('KeyC', 5); } },
          { w: () => P.z < -167.8, d: () => { D.tap('KeyC', 5); } },
          { w: () => P.z < -171.0, d: () => { D.tap('KeyC', 5); } },
          { w: () => P.z < -175.6, d: () => { D.tap('KeyC', 5); } },
          { w: () => P.z < -179.6, d: () => { D.tap('Space', 4); } },
          { w: () => !P.onGround && P.vy < 0 && P.z < -183, d: () => { D.tap('Space', 3); } },
        ];
        D.cond = () => Level.fight;
      });
      for (let i = 0; i < 30; i++) { await st(60); await probe('C' + i); if (await c.js(() => !!Level.fight)) break; }
      mark('R3 fight begins');
      await c.js(() => { Combat.debt = 12; D.ai = D.fight; D.parry = true; D.cond = () => !Level.fight;
        D.script = [ { at: D.f + 120, d: () => D.launch() }, { at: D.f + 330, d: () => D.counter(2, null, 12) } ]; });
      for (let i = 0; i < 50; i++) { await st(60); await probe('R3_' + i); if (await c.js(() => !Level.fight)) break; }
      await st(1);
    }
    // ================= D : climb + grapple swing + R4 (FIRE AND LIGHT) =================
    if (want('D')) {
      await start(4, 'D climb/grapple');
      await c.js(() => {
        Combat.debt = 16; Cam.yaw = 0; D.parry = true; const P = Player;
        D.script = [
          { at: 10, d: () => D.k('KeyW', true) },
          { at: 14, d: () => D.tap('ShiftLeft', 3) },
          { w: () => P.z < -216.6 && P.onGround, d: () => { D.tap('Space', 4); } },
          { w: () => !P.onGround && P.vy < 2 && P.z < -217, d: () => { D.tap('Space', 3); } },
          { w: () => P.z < -224.0 && P.onGround, d: () => { D.tap('Space', 4); } },
          { w: () => !P.onGround && P.vy < 2 && P.z < -224.5, d: () => { D.tap('Space', 3); } },
          { w: () => P.z < -232.9 && P.onGround && P.y > 0, d: () => { D.k('KeyW', false); D.sched.length = 0; P.x = 0; P.z = -233.0; P.vx = P.vz = 0; D.k('KeyX', true); D.aimFn = () => { if (D.f < D.gEnd) D.aimAt(4, 3.5, -246); }; D.gEnd = D.f + 26; } },
          { w: () => D.f >= D.gEnd, d: () => { D.k('KeyX', false); D.aimFn = null; } },
        ];
        D.cond = () => Level.fight;
      });
      for (let i = 0; i < 30; i++) { await st(60); await probe('D' + i); if (await c.js(() => !!Level.fight)) break; }
      mark('R4 fight begins');
      await c.js(() => { Combat.debt = 16; D.ai = D.fight; D.parry = true; D.cond = () => !Level.fight; D.fo.noAttack = false;
        D.script = [ { at: D.f + 260, d: () => D.counter(3, null, 16) } ]; });
      for (let i = 0; i < 50; i++) { await st(60); await probe('R4_' + i); if (await c.js(() => !Level.fight)) break; }
      await st(1);
    }

    // ================= E : run to the pagoda, grapple, duel, the Star =================
    if (want('E')) {
      await start(5, 'E boss');
      await c.js(() => {
        Combat.debt = 24; Cam.yaw = 0; D.parry = true; const P = Player;
        D.script = [
          { at: 10, d: () => D.k('KeyW', true) },
          { at: 14, d: () => D.tap('ShiftLeft', 3) },
          { w: () => P.z < -299.6, d: () => { D.tap('Space', 4); } },
          { w: () => P.onGround && P.z < -304, d: () => { D.tap('ShiftLeft', 3); } },
          { w: () => P.z < -308.6, d: () => { D.tap('Space', 4); } },
          { w: () => !P.onGround && P.vy < 0 && P.z < -311, d: () => { D.tap('Space', 3); } },
        ];
        D.cond = () => Level.fight;
      });
      for (let i = 0; i < 30; i++) { await st(60); await probe('E' + i); if (await c.js(() => !!Level.fight)) break; }
      mark('BOSS fight begins');
      await c.js(() => { Combat.debt = 24; D.ai = D.fight; D.parry = true; D.cond = () => !Level.fight; D.fo.noAttack = false;
        D.script = [
          { at: D.f + 20, d: () => D.startPlan('zip', [
            { until: () => Level.boss && Level.boss.alive && D.dist(Level.boss) > 8 && D.dist(Level.boss) < 24, max: 200 },
            { do: () => { D.fo.noAttack = true; D.k('KeyW', false); D.k('KeyX', true); D.zipT = D.f + 20; D.aimFn = () => { Level.boss && D.aimAt(Level.boss.center[0], Level.boss.center[1], Level.boss.center[2]); }; } },
            { until: () => D.f >= D.zipT, max: 40 },
            { do: () => { D.k('KeyX', false); D.aimFn = null; } },
            { wait: 50 },
            { do: () => { D.fo.noAttack = false; } },
          ]) },
          { w: () => Level.boss && Level.boss.hp < Level.boss.maxHp * 0.45, d: () => D.counter(4, null, 24) },
        ]; });
      for (let i = 0; i < 80; i++) { await st(60); await probe('BOSS_' + i); if (await c.js(() => !Level.fight)) break; }
      await c.js(() => { D.cond = null; D.ai = null; D.parry = true; });
      await st(170);
    }
    mark('END');
    if (process.env.LOGEV) { const fs = await import('node:fs'); fs.writeFileSync('D:/CSTrailer/web/events.json', JSON.stringify(await c.js(() => D.ev))); }
  }
};
