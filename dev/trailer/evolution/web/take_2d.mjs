import { installBot, Bot } from './bot2d.mjs';
const SC = (process.env.SC || '1,2,3,4,5,6').split(',').map(Number);
const NAME = process.env.TAKE_NAME || 'web_2d';

const SHOW = (c, msg) => c.log(msg);

// ---- generic helpers -------------------------------------------------------
async function setup(c) {
  await c.idle(2);
  await installBot(c);
  await c.js(() => {
    Prompt.show = () => {};
    const ft = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { if (typeof t === 'string' && (t.startsWith('A/D move') || t.startsWith('J attack'))) return; return ft.call(this, t, ...a); };
  });
}
const startWave = (c, n, px = 0, dist = 260) => c.js(([n, px, dist]) => {
  Game.interT = 0; Game.start(n); Game.interT = 0; Prompt.show = () => {};
  if (n > 1) Game.queue.forEach(q => { q.t = Math.max(0.1, q.t - 1.0); });
  if (px) { Player.x = px; Player.y = 0; Cam.snap(px, -300); }
  Game.spawnEnemy = function (q) {
    const side = q.opts.side || (Math.random() < 0.5 ? -1 : 1);
    const x = clamp(Player.x + side * dist, 80, World.W - 80);
    const fade = q.type === 'caster';
    const e = Enemies.spawn(q.type, x, fade ? -200 : 0, { ...q.opts, spawn: fade ? 'fade' : 'drop' });
    if (!fade) FX.ring(x, World.groundAt(x, -10), 40, 4, { color: e.cfg.rim, life: 0.5, top: false });
  };
  return Game.wave;
}, [n, px, dist]);

// move towards x using A/D with optional dash; returns when |px-x|<tol
async function goTo(b, x, { tol = 30, dashAt = 0, max = 6 } = {}) {
  const n = Math.round(max * 60);
  for (let i = 0; i < n; i++) {
    const s = b.last || await b.f();
    const dx = x - s.px;
    if (Math.abs(dx) < tol) break;
    const k = dx > 0 ? 'KeyD' : 'KeyA', o = dx > 0 ? 'KeyA' : 'KeyD';
    await b.key(o, false); await b.key(k, true);
    if (dashAt && Math.abs(dx) > dashAt && s.dashCD === 0 && s.st === 'free' && s.gnd) { await b.tapKey('ShiftLeft', 2); }
    await b.f();
  }
  await b.key('KeyA', false); await b.key('KeyD', false);
}

// fight loop against enemies until cond or timeout
async function fight(b, { max = 12, until = null, aggressive = true, dashClose = true, only = null, stopWhenFlow = false, keepDist = false, waitParry = false, hook = null } = {}) {
  const n = Math.round(max * 60);
  let atkCool = 0;
  for (let i = 0; i < n; i++) {
    const s = b.last || await b.f();
    if (until && until(s)) break;
    if (hook && await hook(s)) { continue; }
    atkCool--;
    let tgt = null, bd = 1e9;
    for (const e of s.en) { if (only && !only.includes(e.t)) continue; const d = Math.abs(e.x - s.px); if (d < bd) { bd = d; tgt = e; } }
    if (!tgt || s.st === 'dead' || s.release) { await b.key('KeyA', false); await b.key('KeyD', false); await b.f(); continue; }
    const dx = tgt.x - s.px, ad = Math.abs(dx);
    const toward = dx > 0 ? 'KeyD' : 'KeyA', away = dx > 0 ? 'KeyA' : 'KeyD';
    const reach = tgt.t === 'brute' ? 95 : 80;
    if (ad > reach && s.st !== 'attack') {
      await b.key(away, false); await b.key(toward, true);
      if (dashClose && ad > 300 && s.dashCD === 0 && s.st === 'free' && s.gnd && !s.thr) await b.tapKey('ShiftLeft', 2);
    } else {
      await b.key(away, false);
      // face the enemy with a tiny nudge
      if (aggressive && !(waitParry && b.parries === 0) && atkCool <= 0 && (s.st === 'free' || s.st === 'attack')) {
        await b.key(toward, true);
        await b.tapKey('KeyJ', 3); atkCool = 14;
        await b.key(toward, false);
        continue;
      } else await b.key(toward, false);
    }
    await b.f();
  }
  await b.key('KeyA', false); await b.key('KeyD', false);
}


const eager = s => s.en.some(e => Math.abs(e.x - s.px) < 520 && e.st !== 'spawn') || s.tth < 0.9 || s.pr > 0;
const nearest = (s, types) => { let t = null, bd = 1e9; for (const e of s.en) { if (types && !types.includes(e.t)) continue; const d = Math.abs(e.x - s.px); if (d < bd) { bd = d; t = e; } } return t; };

async function faceTo(b, tgt) {
  const s = b.last; const k = tgt.x > s.px ? 'KeyD' : 'KeyA';
  if ((tgt.x > s.px ? 1 : -1) !== s.face) { await b.key(k, true); await b.frames(2); await b.key(k, false); }
}
// hold attack until draw-cut level reached, release
async function drawCut(b, level = 3, types = null) {
  const tgt = nearest(b.last, types); if (tgt) await faceTo(b, tgt);
  b.autoParry = true;
  await b.key('KeyJ', true);
  await b.until(s => s.iai >= level || s.st === 'hurt' || s.st === 'dead', 2.2);
  await b.key('KeyJ', false);
  await b.secs(0.9);
}
async function airTrick(b, c) {
  // jump, air attack, second jump, plunge
  await b.tapKey('Space', 20);
  await b.until(s => s.vy > -150 || s.gnd, 0.6);
  await b.tapKey('KeyJ', 3);
  await b.secs(0.22);
  await b.tapKey('Space', 8);
  await b.until(s => s.vy > -100, 0.8);
  await b.key('KeyS', true); await b.tapKey('KeyJ', 3);
  await b.until(s => s.gnd, 1.5);
  await b.key('KeyS', false);
  await b.secs(0.5);
}
async function release(b, c, hold = 1.3) {
  b.autoParry = false;
  await b.key('KeyL', true);
  await b.secs(hold);
  await b.key('KeyL', false);
  b.autoParry = true;
  await b.until(s => s.debt === 0 || s.release, 2);
  await b.until(s => !s.release, 5);
  await b.secs(1.2);
}
async function idleUntil(b, pred, max) { return b.until(pred, max); }
// ---- scenes ----------------------------------------------------------------
async function scene1(c, b) {
  // WAVE 1: movement showcase, empty arena then single ronin
  b.parries = 0; await startWave(c, 1);
  await c.js(() => { Game.queue.forEach(q => q.t += 3.5); });
  c.log('S1 start frame ' + c.frame);
  await b.secs(1.0);
  await b.key('KeyA', true);
  await b.until(s => s.px < 170, 2);
  await b.key('KeyA', false); await b.key('KeyD', true);
  await b.until(s => s.vx > 300, 1);
  await b.tapKey('ShiftLeft', 2);
  await b.until(s => s.px > 395, 2);
  await b.tapKey('Space', 24);
  await b.tapKey('Space', 14);            // double jump flip
  await b.until(s => s.gnd && s.px > 620, 3);
  c.log('landed px=' + b.last.px);
  await b.secs(0.25);
  await b.key('KeyS', true); await b.secs(0.5); await b.key('KeyS', false);   // slide
  await b.secs(0.5);
  await b.key('KeyD', false);
  c.log('S1 move done frame ' + c.frame);
}

async function scene1b(c, b) {
  // ronin of wave 1: parry on glint, counter combo
  let g1 = false;
  await fight(b, { max: 16, until: s => s.rem === 0, waitParry: true, hook: async (s) => {
    if (!g1 && s.tth < 0.34 && s.tth > 0.2 && s.st === 'free') {
      g1 = true; c.log('guard frame ' + c.frame);
      b.autoParry = false; await b.key('KeyK', true); await b.frames(50); await b.key('KeyK', false); b.autoParry = true; return true;
    }
    return false;
  } });
  c.log('S1b end frame ' + c.frame + ' rem=' + b.last.rem + ' parries=' + b.parries);
  await b.secs(0.3); await airTrick(b, c);
  c.log('S1c airtrick end frame ' + c.frame);
}

async function scene2(c, b) {
  // WAVE 2: two ronin. combo (3-hit barrage -> flow), air attack + plunge, guard
  b.parries = 0; await startWave(c, 2, 1040, 250);
  await c.js(() => { Game.queue[0].t = 0.2; Game.queue[1].t = 2.2; });
  c.log('S2 start frame ' + c.frame);
  await b.secs(0.8); await b.fast(eager, 10); c.log('  skipped to frame ' + c.frame);
  let tricked = false, guarded = false;
  await fight(b, { max: 14, waitParry: true, until: s => s.rem === 0 && s.wave === 2, hook: async (s) => {
    const t = nearest(s);
    // guard beat: when first strike is about to land and we have not parried yet, hold K early
    if (!tricked && b.parries >= 1 && t && s.en.length >= 1 && s.st === 'free' && s.gnd && Math.abs(t.x - s.px) < 230 && Math.abs(t.x - s.px) > 70 && t.st !== 'attack' && t.st !== 'broken' && t.st !== 'stagger') {
      tricked = true; await faceTo(b, t); await airTrick(b, c); return true;
    }
    if (false && !guarded && s.tth < 0.34 && s.tth > 0.2 && s.st === 'free') {
      guarded = true; c.log('guard frame ' + c.frame);
      b.autoParry = false; await b.key('KeyK', true); await b.frames(60); await b.key('KeyK', false); b.autoParry = true; return true;
    }
    return false;
  } });
  c.log('S2 end frame ' + c.frame + ' parries=' + b.parries);
}

async function scene3(c, b) {
  // WAVE 3: gunner barrage -> flow, then debt release
  b.parries = 0; await startWave(c, 3, 1040, 300);
  await c.js(() => { Game.queue.forEach(q => { if (q.type === 'ronin') { q.t = 3.5; q.opts.delay = 7; } }); });
  c.log('S3 start frame ' + c.frame);
  await b.secs(0.8); await b.fast(eager, 10); c.log('  skipped to frame ' + c.frame);
  b.autoParry = true;
  // stand and wait for the volley
  await b.until(s => s.flow, 8);
  c.log('flow start frame ' + c.frame);
  await b.until(s => !s.flow, 6);
  c.log('flow end frame ' + c.frame + ' debt=' + b.last.debt);
  await b.secs(0.7);
  // gunner dead? wait for ronin present
  await b.until(s => s.en.some(e => e.t === 'ronin') && !s.en.some(e => e.t === 'gunner'), 5);
  await b.secs(0.5);
  if (b.last.debt >= 3) { c.log('release at frame ' + c.frame + ' debt=' + b.last.debt); await release(b, c, 1.3); }
  c.log('S3 end frame ' + c.frame);
}

async function scene4(c, b) {
  // WAVE 4: brute. heavy parries -> broken -> charged draw-cut
  b.parries = 0; await startWave(c, 4, 1760, 260);
  await c.js(() => { Game.queue = Game.queue.filter(q => q.type === 'brute'); });
  c.log('S4 start frame ' + c.frame);
  await b.secs(0.8); await b.fast(eager, 10); c.log('  skipped to frame ' + c.frame);
  let cut = false;
  await fight(b, { max: 22, waitParry: true, until: s => s.rem === 0 && s.wave === 4, hook: async (s) => {
    const br = s.en.find(e => e.t === 'brute');
    if (!cut && br && (br.st === 'broken' || (b.parries >= 1 && ['idle','stagger','hitstun'].includes(br.st) && Math.abs(br.x - s.px) < 400))) { cut = true; c.log('BROKEN -> draw-cut frame ' + c.frame); await drawCut(b, 3, ['brute']); return true; }
    return false;
  } });
  c.log('S4 end frame ' + c.frame + ' parries=' + b.parries);
}

async function scene5(c, b) {
  // WAVE 6: dancer hundred cuts -> flow, lightning
  b.parries = 0; await startWave(c, 6, 1040, 250);
  await c.js(() => { Game.queue = Game.queue.filter(q => q.type !== 'gunner'); });
  c.log('S5 start frame ' + c.frame);
  await b.secs(0.8); await b.fast(eager, 10); c.log('  skipped to frame ' + c.frame);
  let bolt = false, flowSeen = false;
  await fight(b, { max: 16, waitParry: true, until: s => s.rem === 0 && s.wave === 6, hook: async (s) => {
    if (s.flow) flowSeen = true;
    if (flowSeen && !s.flow && !bolt) { bolt = true; await c.js(() => Threats.lightning(Player.x + 10)); c.log('bolt frame ' + c.frame); await b.secs(1.6); return true; }
    return false;
  } });
  c.log('S5 end frame ' + c.frame);
}

async function scene6(c, b) {
  // WAVE 7: caster + brute
  b.parries = 0; await startWave(c, 7, 1760, 280);
  await c.js(() => { Game.queue = Game.queue.filter(q => q.type === 'caster' || q.type === 'gunner'); });
  c.log('S6 start frame ' + c.frame);
  await b.secs(0.8); await b.fast(eager, 10); c.log('  skipped to frame ' + c.frame);
  await fight(b, { max: 8, waitParry: true, until: s => s.rem === 0 && s.wave === 7 });
  c.log('S6 fight end frame ' + c.frame + ' debt=' + b.last.debt + ' rem=' + b.last.rem);
  if (b.last.debt >= 3 && b.last.rem > 0) { await b.until(s => s.tth > 0.8 && s.pr === 0, 3); c.log('S6 release frame ' + c.frame); await release(b, c, 1.3); }
  c.log('S6 end frame ' + c.frame);
}

export default {
  name: NAME, url: 'https://counterstance2d.vercel.app/',
  async run(c) {
    await setup(c);
    await c.page.click('#btn-start');
    const b = new Bot(c);
    await b.frames(2);
    if (SC.includes(1)) { await scene1(c, b); await scene1b(c, b); }
    if (SC.includes(2)) await scene2(c, b);
    if (SC.includes(3)) await scene3(c, b);
    if (SC.includes(4)) await scene4(c, b);
    if (SC.includes(5)) await scene5(c, b);
    if (SC.includes(6)) await scene6(c, b);
    await b.secs(0.8);
  }
};
