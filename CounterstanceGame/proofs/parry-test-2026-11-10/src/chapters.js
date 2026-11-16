import * as THREE from 'three';
import { G } from './g.js';
import { rng, rand, clamp } from './util.js';
import { POSE } from './poses.js';
import { behead, C_WARM, C_WHITE, C_BLUE } from './combat.js';
import { EYE_BLUE, EYE_WHITE } from './figure.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const K = (k) => `<kbd>${k}</kbd>`;
const near = (p, r) => Math.hypot(G.player.pos.x - p[0], G.player.pos.z - p[2]) < r;

// people on the avenue: walkers on the pavements, a few standing about
function townsfolk(S, n, z0, z1, seed = 1) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const sx = i % 2 ? 6.2 : -6.2, a = R.range(z0, z1), b = clamp(a + R.range(14, 40) * (R.chance(0.5) ? 1 : -1), z0, z1);
    const walk = R.chance(0.7);
    const e = S.foe(R.chance(0.25) ? 'blade' : 'turned', sx + R.range(-0.8, 0.8), a, { civ: walk ? { kind: 'walk', a: [sx + R.range(-0.6, 0.6), a], b: [sx + R.range(-0.6, 0.6), b], dir: 1, speed: R.range(1.2, 1.9) } : { kind: 'stand', pose: R.pick([POSE.casual, POSE.lean, POSE.stand]) }, yaw: R.range(0, 6) });
    out.push(e);
  }
  return out;
}
function dancers(S) {
  const R = rng(99), out = [];
  for (let i = 0; i < 22; i++) {
    let x, z; do { x = R.range(-7.4, 7.4); z = R.range(-5.4, 5.4); } while (Math.hypot(x, z - 0.6) < 2.6);
    out.push(S.foe(i % 4 === 3 ? 'blade' : 'turned', x, z, { civ: { kind: 'dance', seed: R.range(0, 8) }, yaw: R.range(0, 6.28), mine: i % 3 !== 2 }));
  }
  for (let i = 0; i < 5; i++) out.push(S.foe('turned', -6 + i * 3 + R.range(-0.4, 0.4), -12.6, { civ: { kind: 'stand', pose: POSE.lean }, yaw: Math.PI }));
  return out;
}
// Clyde leads; you meet his hand. Returns how many were caught.
function* offer(S, n) {
  const C = G.partner, P = G.player, a = G.audio, beat = 60 / (a.bpm || 118);
  yield* S.wait(a.toBeat());
  const bid = 500000 + (S._bid = (S._bid || 0) + 1);
  const h = C.fig.J.haR; G.fx.star(h[0], h[1], h[2], 0.8, C_WARM, 0.25); a.play('tele'); C.fig.flash = 1;
  C.force = { pose: POSE.offerWind, rate: 10 };
  yield* S.wait(beat);
  let got = 0;
  for (let i = 0; i < n; i++) {
    C.force = { pose: i % 2 ? POSE.offerL : POSE.offer, rate: 70 };
    if (P.tryParry({ pos: C.pos, fig: C.fig, friendly: true }, bid) === true) got++; else a.play('whiff', { vol: 0.5 });
    if (i < n - 1) { yield* S.wait(beat * 0.22); C.force = { pose: i % 2 ? POSE.offerWind : POSE.offerWindL, rate: 24 }; yield* S.wait(beat * 0.28); }
  }
  yield* S.wait(0.4); C.force = null;
  return got;
}
const FEED = { head: 'DOME 4 PUBLIC FEED' };

export const CHAPTERS = [
  // ------------------------------------------------------------------ 23:52
  {
    id: 'home', name: '23:52 · HOME', *run(S) {
      const W = S.set('town'); S.cast('both'); S.mode({});
      G.flags.vow = false; G.hud.vow('');
      S.place([-4.6, 0, 58.4], Math.PI, [-3.8, 0, 56.6]);
      S.time(23, 52); S.runTo(24, 3, 150); S.sub('PLUTO · DOME 4');
      S.music('town', 0.45);
      S.news([{ t: 'HEART OUTPUT STEADY AT 61%', px: 54 }, { t: 'CHARON FERRY FARES UP 12% FROM THE 1ST', px: 34, c: '#9ab4d8' }, { t: 'TRITON DOCK STRIKE ENTERS WEEK NINE', px: 34, c: '#9ab4d8' }], { ...FEED, time: '23:52' });
      townsfolk(S, 14, -40, 120, 3);
      G.post.snapFade(1); yield* S.wait(0.4); yield* S.fadeIn(0.5);
      S.objective('go dancing');
      const C = G.partner; C.stay(G.player.pos);
      yield* S.wait(1.0); S.say('CLYDE', 'married.'); yield* S.wait(1.7); S.say('VEE', 'married.'); yield* S.wait(1.7);
      S.say('CLYDE', 'the forever room shuts at one. race you.');
      S.hint(`${K('WASD')} move ${K('SHIFT')} sprint`);
      let entered = false, stay = false, wp = 0;
      const way = [[2, 50], [5.5, 41], [5.5, 28], [3, 16], [5.4, 8.6]];
      S.use(W.points.hall, 2.6, 'go in', () => { entered = true; });
      S.use(W.points.shop, 1.3, 'go back inside', () => { stay = true; });
      while (!entered) {
        const z = G.player.pos.z, pd = Math.hypot(G.player.pos.x - C.pos.x, G.player.pos.z - C.pos.z);
        if (stay) { yield* S.ending(1, 'AN EARLY NIGHT', 'They stayed in.\n\nThe Forever Room managed without them\nfor twenty-five minutes.'); return; }
        if (!C.goal && wp < way.length && pd < 13) { C.go(way[wp][0], way[wp][1], 11.5); wp++; }
        if (wp >= way.length && !C.goal) C.stay(G.player.pos);
        if (z < 20) S.hint(G.player.pos.y > 3 ? `in the air: ${K('C')} dive` : `look at a ledge: ${K('E')} grapple`);
        else if (z < 39) S.hint(`${K('SPACE')} ${K('SPACE')} over it — or run along a wall`);
        else if (z < 51) S.hint(`${K('C')} slide under — or go over`);
        yield;
      }
      S.hint(''); yield* S.fadeOut(1.4); S.goto('dance');
    },
  },
  // ------------------------------------------------------------------ 00:04
  {
    id: 'dance', name: '00:04 · THE FOREVER ROOM', *run(S) {
      const W = S.set('hall'); S.cast('both'); S.mode({ noAttack: true, noHook: true, noSwap: true });
      S.place([0, 0, 14.4], Math.PI, [0, 0, 0.9]);
      const P = G.player, C = G.partner, a = G.audio;
      S.time(0, 4); S.runTo(0, 16, 110);
      S.music('club', 0.6);
      S.news([{ t: 'TONIGHT: COUPLES DRINK FREE', px: 54 }, { t: 'HEART OUTPUT STEADY AT 61%', px: 34, c: '#9ab4d8' }], { head: 'THE FOREVER ROOM', bar: '#a01060', time: '00:04' });
      const crowd = dancers(S);
      C.stay(P.pos); C.force = { pose: POSE.sway2, rate: 5 };
      G.post.snapFade(1); yield* S.fadeIn(0.7);
      S.objective('dance with him');
      yield* S.until(() => Math.hypot(P.pos.x - C.pos.x, P.pos.z - C.pos.z) < 3.4);
      S.objective('');
      C.force = null; P.faceTo = C.pos;
      S.hint(`he offers a hand — ${K('RMB')} when you see the flash`);
      let n = 0; while (n < 3) n += yield* offer(S, 1);
      S.hint('now he leads with three. read the first — the rest follow');
      while ((yield* offer(S, 3)) < 3) { /* again */ }
      yield* S.wait(0.5);
      while ((yield* offer(S, 5)) < 5) { /* again */ }
      S.mode({ noAttack: true, noHook: true, noSwap: true, stored: true });
      S.hint('every one you catch is kept');
      yield* S.wait(2.6);
      P.faceTo = null;
      S.hint(`${K('SPACE')} ${K('SPACE')} ${K('SPACE')} — the third jump costs one`);
      yield* S.until(() => P.jumps >= 3, 16);
      yield* S.until(() => P.body.grounded, 4);
      S.hint(`${K('F')} give them all back`);
      yield* S.until(() => G.input.hit('counter'), 25);
      S.hint('');
      // she spends the lot on one turn; he catches her
      P.ctrl = false; P.vel.set(0, 0, 0);
      const d = Math.atan2(C.pos.x - P.pos.x, C.pos.z - P.pos.z);
      P.force = { pose: POSE.twirl, rate: 16 };
      let t = 0, k = 0, acc = 0;
      while (t < 1.5) {
        t += S.dt; acc += S.dt; P.yaw += S.dt * 15;
        if (acc > 0.11 && G.stored > 0) { acc = 0; G.stored--; a.play('catch', { n: k++ }); const h = P.fig.J.haR; G.fx.spark(h[0], h[1], h[2], 9, C_WARM, 6, null, 1, 0.6, 0.03, 4); G.fx.star(h[0], h[1], h[2], 0.6, C_WARM, 0.12); }
        yield;
      }
      G.stored = 0;
      P.pos.set(C.pos.x - Math.sin(d) * 0.62, 0, C.pos.z - Math.cos(d) * 0.62); P.yaw = d; P.faceTo = C.pos;
      P.force = { pose: POSE.embrace, rate: 9 }; C.force = { pose: POSE.embrace, rate: 9 }; C.faceTo = P.pos;
      a.play('catch', { n: 9 });
      S.time(0, 16); S.runTo(0, 17, 9); G.flags.tick = true;
      yield* S.wait(2.4); S.say('CLYDE', 'they shut at one.'); yield* S.wait(2.2); S.say('VEE', 'plenty of time.');
      yield* S.until(() => S.clockTo === null, 12);
      // 00:17
      G.flags.tick = false;
      a.setMuffle(1, 0.1); a.music(null, 0, 0.15); W.floorMode = 'still';
      for (const e of crowd) e.freeze();
      yield* S.wait(2.0);
      P.force = { pose: POSE.casual, rate: 4 }; C.force = { pose: POSE.clydeCalm, rate: 4 };
      yield* S.wait(1.4);
      for (const e of crowd) e.turn(rand(0, 2.4), false);
      a.play('turn');
      yield* S.wait(3.0);
      W.floorMode = 'blue'; G.hud.big('00:17', 'blue', 1.5); a.play('big');
      yield* S.wait(1.5);
      S.goto('hall_fight');
    },
  },
  // ------------------------------------------------------------------ 00:17
  {
    id: 'hall_fight', name: '00:17', *run(S) {
      const W = S.set('hall'); S.cast('both'); S.mode({ armed: true, combat: true });
      W.floorMode = 'blue';
      S.place([-0.5, 0, 1.2], Math.PI, [0.7, 0, 0.4]);
      const P = G.player;
      S.time(0, 17); S.sub('PLUTO · DOME 4');
      const pool = dancers(S);
      for (const e of pool) { e.fig.eye = EYE_BLUE.slice(); e.fig.eyeTo = EYE_BLUE; e.state = 'watch'; e.fig.snap(POSE.slack); }
      G.post.snapFade(0);
      G.audio.play('slash'); G.fx.star(P.pos.x, 1.2, P.pos.z, 1.0, C_WHITE, 0.15);
      yield* S.wait(0.7);
      S.music('fight', 0.5);
      pool.sort((x, y) => x.pos.distanceToSquared(P.pos) - y.pos.distanceToSquared(P.pos));
      let hinted = 0, swapped = false;
      S.hint(`${K('RMB')} when you see the flash. cutting only takes limbs, and limbs mend.`);
      G.flags.maxAtk = 1;
      const total = pool.length;
      while (pool.length || S.hostile() || S.pendingTurn()) {
        if (S.hostile() < (pool.length < 14 ? 7 : 6) && pool.length) pool.shift().wake();
        if (P.stats.parries >= 4) G.flags.maxAtk = pool.length < 12 ? 3 : 2;
        if (hinted === 0 && P.stats.parries > 0) { hinted = 1; S.hint(`read a whole barrage and they are open — ${K('LMB')} takes the head`); }
        else if (hinted === 1 && G.stored >= 4) { hinted = 2; S.hint(`${K('F')} counter — spends what is stored: a head each, more for the big ones`); }
        else if (hinted === 2 && G.stored === 0) { hinted = 3; S.hint(`${K('Q')} trade places with Clyde`); }
        else if (hinted === 3 && P.hero.id === 'clyde') { hinted = 4; S.hint(`aim down and fire: the gun throws you`); swapped = true; }
        else if (hinted === 4 && pool.length < total - 14) { hinted = 5; S.hint(''); }
        if (P.hero.missing().length && G.stored > 0 && hinted !== 9 && hinted >= 2) { S.hint(`hold ${K('R')} mend — one stored blow per limb`); hinted = hinted > 5 ? hinted : 9; }
        else if (hinted === 9 && !P.hero.missing().length) { hinted = 5; S.hint(''); }
        yield;
      }
      S.hint(''); S.music('town', 0.3, 2.5); S.mode({ armed: true, combat: false });
      yield* S.wait(2.2);
      S.say('SUIT', 'implants recognised.', 'sys');
      yield* S.wait(1.4);
      const rows = ['KUIPER-2 ARM · REFURB', 'KUIPER-2 ARM · REFURB', 'HALLEY SPINE BRIDGE', 'KUIPER-1 KNEE', 'CERES OPTIC · REFURB', 'KUIPER-2 ARM · REFURB', 'SEDNA HAND · USED'];
      let html = '<span class="h">SCAN · 27 BODIES</span>';
      G.hud.panel(html);
      for (const r of rows) { html += `${r}  <span class="dim">FITTED BY</span> V&C\n`; G.hud.panel(html); G.audio.play('tick'); yield* S.wait(0.42); }
      html += '<span class="dim">… 20 MORE</span>\n\n<span class="big">27 OF 27</span>\n<span class="hot">INSTALLER: YOU</span>'; G.hud.panel(html); G.audio.play('ui');
      yield* S.wait(5.5); G.hud.panel(null);
      S.news([{ t: 'DISTURBANCE AT THE FOREVER ROOM', px: 50 }, { t: '27 DEAD. CAUSE UNKNOWN.', px: 50, c: '#ff9a9a' }, { t: 'ANYONE WITH INFORMATION: COLONY SERVICES', px: 30, c: '#9ab4d8' }], { ...FEED, time: '00:31' });
      S.time(0, 31);
      yield* S.wait(1.5);
      yield* S.draft('VEE → COLONY SERVICES', 'those were ours. all of them. we fitted');
      yield* S.wait(0.8); S.say('CLYDE', "don't."); yield* S.wait(2.6);
      yield* S.fadeOut(0.8); S.goto('street');
    },
  },
  // ------------------------------------------------------------------ 06:09
  {
    id: 'street', name: '06:09 · THE AVENUE', *run(S) {
      const W = S.set('town'); S.cast('both'); S.mode({ armed: true, combat: false });
      S.place([2.5, 0, -6], 0, [4, 0, -7.5]);
      const P = G.player;
      S.time(6, 9); S.runTo(6, 16, 70); S.sub('PLUTO · DOME 4');
      S.music('town', 0.45);
      S.news([{ t: '27 DEAD AT DANCE HALL', px: 54 }, { t: 'AUTHORITIES: AN ISOLATED INCIDENT', px: 38, c: '#9ab4d8' }, { t: 'RENT WEEK: KIOSKS OPEN LATE', px: 30, c: '#9ab4d8' }], { ...FEED, time: '06:09' });
      const folk = townsfolk(S, 12, 0, 70, 8);
      G.post.snapFade(1); G.hud.card('<span class="t">06:09</span><span class="s">ALWAYS NIGHT</span>', 2.2); yield* S.wait(2.6); yield* S.fadeIn(0.7);
      S.objective('go home');
      yield* S.wait(1.0); S.say('CLYDE', 'nobody knows it was ours.'); yield* S.wait(2.4); S.say('VEE', 'we know.');
      let report = false, turned = false;
      S.use(W.points.kiosk, 2.2, 'report a fault', () => { report = true; });
      while (!turned) {
        if (report) {
          P.ctrl = false;
          G.hud.panel('<span class="h">COLONY SERVICES · REPORT A FAULT</span>&gt; implants. refurbished. ours.\n&gt; all of them.\n\n<span class="blue">THANK YOU. YOUR REPORT MATTERS TO US.</span>\n\nPOSITION IN QUEUE: <span class="big">4,112</span>\nESTIMATED WAIT: <span class="big">6 HOURS</span>');
          yield* S.wait(6);
          yield* S.ending(2, 'ON HOLD', 'They reported it.\n\nTheir call was answered in the order it was received.');
          return;
        }
        if (P.pos.z > 34 || S.clockTo === null) turned = true;
        yield;
      }
      // 06:17
      S.time(6, 17); G.audio.setMuffle(1, 0.1); G.audio.music(null, 0, 0.2);
      for (const e of folk) e.freeze();
      yield* S.wait(1.5);
      for (const e of folk) e.turn(rand(0, 1.6), true);
      G.audio.play('turn'); yield* S.wait(1.2);
      G.hud.big('06:17', 'blue', 1.4); G.audio.play('big');
      S.mode({ armed: true, combat: true }); G.audio.setMuffle(0); S.music('fight', 0.5);
      S.objective('');
      yield* S.wait(1.6);
      const pz = P.pos.z;
      for (const [x, z, y] of [[6.2, 7, 4.56], [-12, 56, 7.4], [0, 76, 7.4]]) S.foe('gunner', x, z, { y, hostile: true, mine: true });
      for (const [x, z] of [[-20, pz - 16], [20, pz + 18], [-20, pz + 20], [20, pz - 14]]) S.foe('blade', x, z, { hostile: true });
      let told = false, more = false;
      while (S.hostile() || S.pendingTurn()) {
        if (!told && G.shots.length) { told = true; S.hint('a bolt can be parried too. it goes back.'); }
        if (!more && S.hostile() <= 6 && !S.pendingTurn()) {
          more = true;
          const z = P.pos.z;
          for (const [x, dz] of [[-20, -30], [20, -28], [-6, -34], [6, -36], [0, 34], [-20, 30], [20, 32]]) S.foe(Math.abs(x) > 10 ? 'blade' : 'turned', x, clamp(z + dz, -30, 118), { hostile: true });
        }
        yield;
      }
      S.hint(''); S.mode({ armed: true, combat: false }); S.music('town', 0.4, 2);
      S.time(6, 31);
      yield* S.wait(1.6);
      S.news([{ t: 'SECOND INCIDENT · 06:17', px: 52, c: '#ff9a9a' }, { t: 'SIX HOURS AFTER THE FIRST', px: 52 }, { t: 'AUTHORITIES: A COINCIDENCE', px: 34, c: '#9ab4d8' }], { ...FEED, time: '06:31' });
      S.say('SUIT', 'pattern: 6h. next: 12:17.', 'sys'); S.sub('NEXT · 12:17');
      yield* S.wait(2.8); S.say('CLYDE', 'home.');
      S.objective('go home');
      let home = false; S.use(W.points.shop, 2.2, 'go in', () => { home = true; });
      yield* S.until(() => home);
      yield* S.fadeOut(1.0); S.goto('vow');
    },
  },
  // ------------------------------------------------------------------ 11:40
  {
    id: 'vow', name: '11:40 · V&C IMPLANTS', *run(S) {
      const W = S.set('shop'); S.cast('both'); S.mode({ noAttack: true, noHook: true, noSwap: true, noParry: true });
      S.place(W.points.start, Math.PI, [3.2, 0, 0.4]);
      const P = G.player, C = G.partner, pt = W.points;
      S.time(11, 40); S.runTo(12, 2, 200); S.sub('NEXT · 12:17');
      S.music('vow', 0.5);
      S.news([{ t: 'DEAD: 43', px: 44, c: '#ff9a9a' }, { t: 'ALL HAD REFURBISHED IMPLANTS', px: 38 }, { t: 'INSTALLER SOUGHT', px: 38, c: '#ffcf70' }], { ...FEED, time: '11:40' });
      C.stay(P.pos); C.force = { pose: POSE.lean, rate: 4 };
      G.post.snapFade(1); G.hud.card('<span class="t">11:40</span>', 1.8); yield* S.wait(2.2); yield* S.fadeIn(0.6);
      let vow = false, env = false, out = false, busy = false;
      S.use(pt.ledger, 1.5, 'the ledger', () => {
        G.hud.panel('<span class="h">V&C IMPLANTS · THIS YEAR</span>FITTED      <span class="big">212</span>\nREFUNDS       0\nCOMPLAINTS    0\n\n<span class="dim">every one of them said thank you.</span>');
        setTimeout(() => { if (!busy) G.hud.panel(null); }, 5200);
      }, { once: false });
      S.use(pt.bed, 1.4, 'lie down', () => { G.hud.say('VEE', 'not yet.'); }, { once: false });
      S.use(pt.bench, 1.6, 'the bench', () => { busy = 'vow'; }, { hold: 0.6 });
      const envU = S.use(pt.env, 1.3, "Pell's envelope", () => { busy = 'env'; });
      const door = S.use(pt.door, 1.4, 'leave', () => { out = true; }); door.on = false;
      S.objective('the bench');
      while (!out) {
        if (busy === 'vow') {
          P.ctrl = false; G.hud.prompt(''); S.ownPrompt = true;
          C.force = null; C.go(pt.bench[0] + 1.3, pt.bench[2] + 0.2, 4);
          const head = '<span class="h">UNSIGNED PATCH · vow</span>IF OWNER DOES NOT ANSWER:\n   DEFEND    [ <span class="big">CLYDE</span> ]\n   PRIORITY  ABOVE SELF\n   REVOKE    NEVER\n\n';
          G.hud.panel(head + `SIGN WITH INSTALLER KEY\n\nhold ${K('E')}`);
          let h = 0; while (h < 1.6) { h = G.input.keys.has('KeyE') ? h + S.dt : Math.max(0, h - S.dt); G.hud.prompt('write it into him', h / 1.6); yield; }
          G.hud.prompt(''); G.audio.play('mend'); C.fig.flash = 1.5;
          G.hud.panel(head + '<span class="blue">WRITTEN TO CLYDE.</span>'); yield* S.wait(2.2);
          G.hud.panel(head.replace('CLYDE', 'VEE') + '<span class="dim">CLYDE IS WRITING…</span>'); yield* S.wait(2.6);
          G.audio.play('mend'); P.fig.flash = 1.5;
          G.hud.panel(head.replace('CLYDE', 'VEE') + '<span class="blue">WRITTEN TO VEE.</span>\n\n<span class="dim">KEY IN USE: 2 HOLDERS</span>'); yield* S.wait(4.2);
          G.hud.panel(null); G.flags.vow = true; G.hud.vow('VOW ○○', false);
          S.ownPrompt = false; P.ctrl = true; busy = false; vow = true; C.stay(P.pos);
          yield* S.wait(0.6); S.say('CLYDE', "even if i can't."); yield* S.wait(2.0); S.say('VEE', "even if i can't.");
          S.objective(env ? 'leave' : "Pell's envelope");
        } else if (busy === 'env') {
          P.ctrl = false;
          G.hud.panel('<span class="h">TO V & C</span><span class="dim">for when you have had enough of this rock.\ndon\'t open it till you mean it.          — Pell</span>\n\n<span class="big">CHARON FERRY</span>\nADMIT ONE × 2 · ONE WAY\nDEPARTS <span class="big">13:00</span> TODAY', 'ticket');
          yield* S.wait(6); G.hud.panel(null); P.ctrl = true; busy = false; env = true;
          S.say('CLYDE', '13:00.'); yield* S.wait(1.8); S.say('VEE', "we'd make it."); yield* S.wait(1.8); S.say('CLYDE', "we'd make it.");
          S.objective(vow ? 'leave' : 'the bench');
        }
        if (vow && env) door.on = true;
        yield;
      }
      yield* S.fadeOut(1.0); S.goto('run');
    },
  },
  // ------------------------------------------------------------------ 12:06
  {
    id: 'run', name: '12:06 · THE PLAZA', *run(S) {
      const W = S.set('town'); S.cast('both'); S.mode({ armed: true, combat: false });
      S.place([-6.2, 0, 55], Math.PI, [-5.2, 0, 53]);
      const P = G.player;
      S.time(12, 6); S.runTo(12, 16, 40); S.sub('NEXT · 12:17'); G.flags.vow = true; G.hud.vow('VOW ○○', false);
      S.music('town', 0.45);
      S.news([{ t: 'INSTALLER SOUGHT', px: 60, c: '#ffcf70' }, { t: 'DEAD: 43. ALL FITTED WITH REFURBS.', px: 36 }, { t: 'FERRY 13:00 ON TIME', px: 32, c: '#9ab4d8' }], { ...FEED, time: '12:06' });
      townsfolk(S, 8, -50, 50, 21);
      const R = rng(4), folk = [];
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = R.range(8, 20); folk.push(S.foe(i % 4 === 0 ? 'blade' : 'turned', Math.cos(a) * r, -85 + Math.sin(a) * r * 0.75, { civ: { kind: 'stand', pose: R.pick([POSE.casual, POSE.lean, POSE.stand]), look: [0, -85] } })); }
      G.post.snapFade(1); G.hud.card('<span class="t">12:06</span><span class="s">FERRY · 13:00</span>', 2.0); yield* S.wait(2.4); yield* S.fadeIn(0.7);
      S.objective('the ferry · 13:00');
      yield* S.wait(0.8); S.say('CLYDE', "don't stop for anyone.");
      yield* S.until(() => P.pos.z < -58);
      S.time(12, 17); G.audio.setMuffle(1, 0.1); G.audio.music(null, 0, 0.2);
      const close = G.enemies.filter((e) => e.pos.distanceTo(P.pos) < 75);
      for (const e of close) e.freeze();
      yield* S.wait(1.3);
      for (const e of close) e.turn(rand(0, 1.5), true);
      G.audio.play('turn'); yield* S.wait(1.1);
      G.hud.big('12:17', 'blue', 1.4); G.audio.play('big');
      S.mode({ armed: true, combat: true, maxAtk: 3 }); G.audio.setMuffle(0); S.music('fight', 0.52); S.objective('');
      yield* S.wait(2.2);
      for (const [x, z, y] of [[-14, -74, 2.5], [14, -98, 2.5], [0, -62, 7.4]]) S.foe('gunner', x, z, { y, hostile: true, mine: true });
      for (const [x, z] of [[-30, -100], [30, -72], [-30, -70]]) S.foe('blade', x, z, { hostile: true });
      yield* S.until(() => S.hostile() <= 6);
      for (const sx of [-1, 1]) { const b = S.foe('brute', sx * 9, -88, { y: 18, hostile: true, mine: sx < 0 }); b.vel.y = -4; b.body.grounded = false; }
      S.say('SUIT', 'heavy implants. read the first blow.', 'sys');
      yield* S.until(() => S.hostile() <= 4);
      for (const [x, z] of [[-40, -76], [40, -94], [-40, -96], [40, -74], [0, -106], [-8, -64], [8, -64], [0, -110]]) S.foe(Math.abs(x) > 30 ? 'blade' : 'turned', x, z, { hostile: true });
      yield* S.clear();
      S.mode({ armed: true, combat: false }); S.music('town', 0.4, 2); S.time(12, 41); S.runTo(12, 49, 30);
      yield* S.wait(1.5); S.say('CLYDE', 'ferry.');
      S.objective('the ferry · 13:00');
      let at = false; S.use(W.points.gate, 5, 'the gate', () => { at = true; });
      yield* S.until(() => at || P.pos.z < -150);
      yield* S.fadeOut(1.2); S.goto('gate');
    },
  },
  // ------------------------------------------------------------------ 12:49
  {
    id: 'gate', name: '12:49 · THE BORDER', *run(S) {
      const W = S.set('town'); S.cast('both'); S.mode({ armed: true, combat: false, noSwap: true });
      S.place([1, 0, -148], Math.PI, [2.4, 0, -147]);
      const P = G.player;
      S.time(12, 49); S.runTo(12, 58, 120); S.sub('NEXT · 18:17'); G.flags.vow = true; G.hud.vow('VOW ○○', false);
      S.music('town', 0.4);
      for (let i = 0; i < 7; i++) S.foe('turned', -3 + (i % 2) * 0.5, -153 - i * 1.25, { civ: { kind: 'stand', pose: [POSE.casual, POSE.stand, POSE.lean][i % 3] }, yaw: Math.PI });
      for (let i = 0; i < 4; i++) S.foe('turned', 3.2 + (i % 2) * 0.4, -154.5 - i * 1.4, { civ: { kind: 'stand', pose: POSE.stand }, yaw: Math.PI });
      G.post.snapFade(1); yield* S.fadeIn(0.8);
      S.objective('scan the tickets');
      let scan = false; S.use(W.points.gate, 2.4, 'scan tickets', () => { scan = true; });
      yield* S.until(() => scan);
      P.ctrl = false; S.objective('');
      const base = '<span class="h">CHARON FERRY · FARE RECORD</span><span class="big">2 × ONE WAY · 13:00</span>\n\n';
      G.hud.panel(base + '<span class="blue">VALID.</span>', 'ticket'); G.audio.play('ui'); yield* S.wait(1.8);
      const rows = ['PAID BY     PELL ORSO', 'PAID IN     KIND', 'ITEM        1 × INSTALLER KEY', '            <span class="hot">V&C IMPLANTS</span>', 'BUYER       <span class="hot">CHAPEL OF THE HEART</span>'];
      let html = base;
      for (const r of rows) { html += r + '\n'; G.hud.panel(html, 'ticket'); G.audio.play('tick'); yield* S.wait(1.15); }
      yield* S.wait(3.6);
      S.say('CLYDE', 'pell.'); yield* S.wait(2.4); S.say('VEE', 'our key. the chapel has our key.'); yield* S.wait(2.6);
      const r = yield* S.choice([{ key: '1', label: 'BOARD' }, { key: '2', label: 'TURN BACK' }]);
      G.hud.panel(null);
      if (r === 0) { yield* S.ending(3, 'HONEYMOON', 'They boarded.\n\nOn Charon they opened a small shop.\nRefurbished implants, fitted while you wait.\n\nBusiness was good.'); return; }
      S.say('CLYDE', 'colony office. public address. all of it.'); yield* S.wait(2.4); S.say('VEE', 'all of it.');
      yield* S.wait(2.0); yield* S.fadeOut(1.0); S.goto('back');
    },
  },
  // ------------------------------------------------------------------ 18:05
  {
    id: 'back', name: '18:05 · A FEW STREETS SHORT', *run(S) {
      const W = S.set('town'); S.cast('both'); S.mode({ armed: true, combat: false, noSwap: true });
      S.place([0, 0, -56], 0, [1.6, 0, -57.5]);
      const P = G.player, C = G.partner;
      S.time(18, 5); S.runTo(18, 16, 60); S.sub('NEXT · 18:17'); G.flags.vow = true; G.hud.vow('VOW ○○', false);
      S.music('town', 0.45);
      S.news([{ t: 'THIRD INCIDENT · 12:17', px: 50, c: '#ff9a9a' }, { t: 'STAY INDOORS AT 18:17', px: 50 }, { t: 'INSTALLER STILL SOUGHT', px: 34, c: '#ffcf70' }], { ...FEED, time: '18:05' });
      const folk = townsfolk(S, 14, 30, 78, 31);
      G.post.snapFade(1); G.hud.card('<span class="t">18:05</span><span class="s">THE FERRY LEFT WITHOUT THEM</span>', 2.4); yield* S.wait(2.8); yield* S.fadeIn(0.7);
      S.objective('the colony office · tell them');
      const talk = [[-40, 'CLYDE', 'what do we even say.'], [-22, 'VEE', 'that it was our work.'], [-4, 'CLYDE', "that we didn't know."], [14, 'VEE', 'that we do now.'], [32, 'CLYDE', 'nearly there.']];
      let ti = 0;
      while (P.pos.z < 52) { if (ti < talk.length && P.pos.z > talk[ti][0]) { S.say(talk[ti][1], talk[ti][2]); ti++; } yield; }
      // 18:17. It takes Clyde.
      S.time(18, 17); P.ctrl = false; S.objective('');
      G.audio.setMuffle(1, 0.1); G.audio.music(null, 0, 0.2);
      for (const e of folk) e.freeze();
      // he is beside her when it happens
      if (Math.hypot(C.pos.x - P.pos.x, C.pos.z - P.pos.z) > 4 || Math.abs(C.pos.y - P.pos.y) > 1) C.blink(P.pos.x + 1.7, G.world.floorAt(P.pos.x + 1.7, P.pos.z + 1.2, P.pos.y + 1), P.pos.z + 1.2);
      C.stay(null); C.vel.set(0, 0, 0); C.force = { pose: POSE.stand, rate: 2 };
      yield* S.wait(1.6);
      const cp = C.pos, pp = P.pos;
      P.faceTo = cp;
      { // over her shoulder, on his face
        const dl = Math.hypot(cp.x - pp.x, cp.z - pp.z) || 1, dx = (cp.x - pp.x) / dl, dz = (cp.z - pp.z) / dl;
        G.cam.setShot(V3(pp.x - dx * 1.3 + dz * 0.85, 1.72, pp.z - dz * 1.3 - dx * 0.85), V3(cp.x, 1.66, cp.z), 26);
      }
      S.say('CLYDE', 'vee'); yield* S.wait(1.5); S.say('CLYDE', 'v'); yield* S.wait(2.2);
      G.clyde.fig.eyeTo = EYE_BLUE; G.clyde.lost = true; G.clyde.fig.flash = 1; G.audio.play('turn'); C.force = { pose: POSE.slack, rate: 1.5 };
      yield* S.wait(1.6); S.say('SUIT', 'partner signal lost.', 'sys');
      for (const e of folk) e.turn(rand(0, 1.5), false);
      yield* S.wait(2.4);
      G.hud.big('18:17', 'blue', 1.5); G.audio.play('big');
      yield* S.wait(1.5); G.cam.setShot(null);
      S.at = [cp.x, cp.z, pp.x, pp.z];
      S.goto('clyde');
    },
  },
  // ------------------------------------------------------------------ 18:17
  {
    id: 'clyde', name: '18:17 · CLYDE', *run(S) {
      const W = S.set('town'); S.cast('alone'); S.mode({ armed: true, combat: true });
      W.bound.z0 = 37.5; W.bound.z1 = 74.5;        // the street closes round them
      const at = S.at || [1.6, 54.5, 0, 53]; S.at = null;
      for (const i of [1, 3]) at[i] = clamp(at[i], 42, 70);
      S.place([at[2], 0, at[3]], Math.atan2(at[0] - at[2], at[1] - at[3]));
      const P = G.player;
      G.clyde.lost = true; G.flags.vow = true; G.hud.vow('VOW ○○', false);
      S.time(18, 17); S.sub('PLUTO · DOME 4');
      // the street stands and watches
      const ring = [];
      for (let z = 40; z <= 72; z += 4) for (const sx of [-7, 7]) ring.push(S.foe(z % 8 ? 'turned' : 'blade', sx, z, { turned: true }));
      for (const x of [-4, 0, 4]) { ring.push(S.foe('turned', x, 38, { turned: true })); ring.push(S.foe('turned', x, 74, { turned: true })); }
      const B = S.foe('clyde', at[0], at[1], { mine: true });
      B.fig.eye = EYE_BLUE.slice(); B.fig.eyeTo = EYE_BLUE; B.yaw = Math.atan2(at[2] - at[0], at[3] - at[1]);
      G.post.snapFade(0);
      let down = false;
      B.onHold = (n) => { S.say('SUIT', n === 1 ? 'his vow is holding him still.' : "his vow is holding him. it can't for long.", 'vow'); G.audio.play('mend'); };
      B.onDown = () => { down = true; B.final = true; B.state = 'held'; B.t = 0; B.vel.set(0, 0, 0); };
      yield* S.wait(1.2);
      B.wake(); B.cool = 1.2; G.hud.boss('CLYDE'); S.music('duel', 0.5);
      yield* S.until(() => down);
      G.hud.boss(''); S.music('grief', 0.5, 1.5); S.mode({ armed: true, combat: false, noAttack: true });
      for (const s of G.shots) s.life = 0;
      S.say('SUIT', 'his vow is holding him still. for you.', 'vow');
      let held = false; const u = S.use([B.pos.x, B.pos.y, B.pos.z], 3.2, 'hold him', () => { held = true; }, { hold: 1.4 });
      while (!held) { u.p[0] = B.pos.x; u.p[2] = B.pos.z; yield; }
      // the embrace
      P.ctrl = false; G.hud.bars(true);
      const d = Math.atan2(B.pos.x - P.pos.x, B.pos.z - P.pos.z);
      P.pos.set(B.pos.x - Math.sin(d) * 0.62, B.pos.y, B.pos.z - Math.cos(d) * 0.62); P.vel.set(0, 0, 0); P.yaw = d; P.faceTo = B.pos;
      B.yaw = d + Math.PI; B.state = 'script'; B.over = POSE.embrace; B.overT = 99; B.overRate = 3;
      P.force = { pose: POSE.embrace, rate: 5 };
      const sx = Math.cos(d), sz = -Math.sin(d);
      G.cam.setShot(V3(P.pos.x + sx * 3.4, 1.5, P.pos.z + sz * 3.4), V3((P.pos.x + B.pos.x) / 2, 1.3, (P.pos.z + B.pos.z) / 2), 34);
      yield* S.wait(4.2);
      G.cam.setShot(V3(P.pos.x + sx * 1.9, 1.6, P.pos.z + sz * 1.9), V3((P.pos.x + B.pos.x) / 2, 1.45, (P.pos.z + B.pos.z) / 2), 26);
      yield* S.wait(2.6);
      // only the head is final
      G.post.dark(1.3); G.audio.music(null, 0, 0.05); G.audio.play('parry', { n: 0 }); G.audio.play('head');
      const hd = B.fig.J.head; G.fx.star(hd[0], hd[1], hd[2], 1.6, C_WHITE, 0.14); G.fx.spark(hd[0], hd[1], hd[2], 40, C_WHITE, 12, null, 1, 0.9, 0.04); G.fx.spark(hd[0], hd[1], hd[2], 18, C_BLUE, 7, null, 1, 1.2, 0.03);
      behead(B.fig, Math.sin(d) * 0.2, Math.cos(d) * 0.2, 1.5);
      yield* S.wait(0.5);
      // his body, in the dark, steps round to guard her back
      const cf = G.clyde.fig;
      for (const k of ['aL', 'aR', 'lL', 'lR']) { cf.parts[k] = B.fig.parts[k]; cf.hollow[k] = B.fig.hollow[k]; }
      cf.fil = [1.5, 1.5, 1.6]; S.cast('body'); B.dead = true;
      const C = G.partner; C.place(P.pos.x - Math.sin(d) * 0.75, P.pos.y, P.pos.z - Math.cos(d) * 0.75, d + Math.PI);
      C.stay(null); C.force = { pose: POSE.clydeGuard, rate: 6 }; G.clyde.fig.armed = true;
      yield* S.wait(1.0);
      yield* S.wait(2.8);
      S.say('SUIT', 'vow active. defending: VEE.', 'vow'); yield* S.wait(2.6);
      S.say('SUIT', 'owner: not found.', 'sys'); G.hud.vow('VOW · HOLDING', true);
      P.force = { pose: POSE.kneel, rate: 3 }; S.music('grief', 0.5, 2);
      G.cam.setShot(V3(P.pos.x + sx * 4.5 - Math.sin(d) * 2, 2.2, P.pos.z + sz * 4.5 - Math.cos(d) * 2), V3(P.pos.x, 1.1, P.pos.z), 36);
      yield* S.wait(5.5);
      P.force = { pose: POSE.veeGuard, rate: 3 };
      for (const e of ring) if (!e.dead) e.fig.flash = 1;
      G.audio.play('turn'); yield* S.wait(1.8);
      G.hud.bars(false); G.cam.setShot(null);
      S.at = [P.pos.x, P.pos.z];
      S.goto('avenue');
    },
  },
  // ------------------------------------------------------------------ 18:31
  {
    id: 'avenue', name: '18:31 · THE AVENUE', *run(S) {
      const W = S.set('town'); S.cast('body'); S.mode({ armed: true, combat: true, maxAtk: 4 });
      const at = S.at || [0, 54]; S.at = null;
      S.place([at[0], 0, at[1]], 0, [at[0] + 0.6, 0, at[1] - 0.8]);
      const P = G.player;
      G.flags.vow = true; G.hud.vow('VOW · HOLDING', true);
      S.time(18, 31); S.runTo(18, 58, 240); S.sub('PLUTO · DOME 4');
      for (let z = 40; z <= 72; z += 4) for (const sx of [-7, 7]) { if (Math.hypot(sx - at[0], z - at[1]) > 5) S.foe(z % 8 ? 'turned' : 'blade', sx, z, { hostile: true }); }
      for (const x of [-4, 0, 4]) { S.foe('turned', x, 38, { hostile: true }); S.foe('turned', x, 74, { hostile: true }); }
      G.post.snapFade(0); S.music('fight', 0.52);
      S.objective('the chapel');
      yield* S.wait(0.5);
      let w2 = false, w3 = false, inside = false;
      const door = S.use(W.points.chapel, 3.0, 'go in', () => { inside = true; }); door.on = false;
      while (!inside) {
        if (!w2 && (P.pos.z > 84 || S.hostile() === 0)) {
          w2 = true;
          for (const [x, z, y] of [[-4, 76, 7.4], [4, 76, 7.4], [-12, 106, 0]]) S.foe('gunner', x, z, { y: y || undefined, hostile: true, mine: true });
          for (const [x, z] of [[-6, 100], [6, 104], [-5, 110], [5, 96]]) S.foe('blade', x, z, { hostile: true });
          for (const sx of [-1, 1]) { const b = S.foe('brute', sx * 4, 98, { y: 16, hostile: true, mine: sx < 0 }); b.body.grounded = false; }
        }
        if (w2 && !w3 && (P.pos.z > 122 || S.hostile() === 0)) {
          w3 = true;
          for (let i = 0; i < 8; i++) S.foe('turned', -8 + i * 2.3, 144 + (i % 2) * 2, { hostile: true });
          for (const [x, z] of [[-10, 138], [10, 138], [0, 134], [-3, 150]]) S.foe('blade', x, z, { hostile: true });
          S.foe('brute', 0, 146, { hostile: true, mine: true });
          for (const x of [-9, 9]) S.foe('gunner', x, 151, { hostile: true, mine: true });
        }
        door.on = w3 && S.hostile() === 0;
        if (door.on) { S.objective('the chapel'); S.music('chapel', 0.5, 2); }
        yield;
      }
      yield* S.fadeOut(1.0); S.goto('chapel');
    },
  },
  // ------------------------------------------------------------------ the chapel
  {
    id: 'chapel', name: '19:00 · THE CHAPEL', *run(S) {
      const W = S.set('chapel'); S.cast('body'); S.mode({ armed: true, combat: false });
      S.place(W.points.start, Math.PI, [1.2, 0, 27.8]);
      const P = G.player;
      G.flags.vow = true; G.hud.vow('VOW · HOLDING', true);
      S.time(19, 0); S.sub('CHAPEL OF THE HEART');
      S.music('chapel', 0.55);
      // the congregation
      const flock = [], R = rng(12);
      for (const [x, z] of W.pews) { const n = R.chance(0.4) ? 2 : 1; for (let i = 0; i < n; i++) flock.push(S.foe(R.chance(0.3) ? 'blade' : 'turned', x + (n === 2 ? (i ? 0.8 : -0.8) : R.range(-1, 1)), z + 0.02, { civ: { kind: 'sit' }, yaw: Math.PI, turned: true, mine: true })); }
      for (const e of flock) e.state = 'civil';
      const Pr = S.foe('priest', 0, -24.5, { y: 0.8, mine: true }); Pr.yaw = Math.PI; Pr.fig.armed = true; Pr.civ = { kind: 'stand', pose: POSE.priest };
      G.post.snapFade(1); yield* S.fadeIn(0.5);
      S.objective('');
      let read = false;
      S.use(W.points.lectern, 2.0, 'the lectern', () => {
        read = true;
        G.hud.panel('<span class="h">TRIAL 7755-P · DOME 4</span>KEY ACQUIRED   2 TICKETS\nUNITS          212\nCYCLE          6 H\n\nHYPOTHESIS\n<span class="big">GIVEN CAUSE, ONE OF THEM\nWILL END ALL OF THEM.</span>\n\nSTATUS         <span class="blue">PENDING</span>');
        setTimeout(() => G.hud.panel(null), 9000);
      });
      yield* S.until(() => P.pos.z < -6);
      // he turns round
      let dead = false;
      Pr.onDeath = () => { dead = true; };
      Pr.onCall = (ph) => {
        const near2 = flock.filter((e) => !e.dead && !e.hostile).sort((a, b) => a.pos.distanceToSquared(P.pos) - b.pos.distanceToSquared(P.pos)).slice(0, 3 + ph);
        for (const e of near2) { e.civ = { kind: 'stand' }; e.fig.set(POSE.slack, 5); e.wakeT = rand(0.5, 1.2); }
      };
      Pr.civ = { kind: 'stand', pose: POSE.staffGuard, look: [0, 30] };
      yield* S.wait(2.2);
      S.mode({ armed: true, combat: true, maxAtk: 3 });
      Pr.fig.eye = EYE_WHITE.slice(); Pr.wake(); Pr.cool = 1.0; G.hud.boss('THE PRIEST'); S.music('duel', 0.52);
      yield* S.until(() => dead);
      G.hud.boss(''); S.music(null, 0, 0.3); G.hud.panel(null);
      for (const e of G.enemies) if (!e.dead) { e.hostile = false; e.bar = null; e.state = 'watch'; e.civ = { kind: 'stand' }; e.vel.set(0, 0, 0); }
      for (const s of G.shots) s.life = 0;
      S.mode({ armed: true, combat: false, noSwap: true });
      yield* S.wait(2.5); S.music('grief', 0.5, 3);
      S.objective('the Heart');
      S.ownPrompt = true;
      let cut = false;
      while (!cut) {
        const n = near(W.points.heart, 3.4) && P.pos.z < -24.5;
        G.hud.prompt(n ? `${K('LMB')} cut` : '');
        G.flags.noAttack = n;
        if (n && G.input.hit('attack')) cut = true;
        yield;
      }
      // she cuts the Heart open
      S.ownPrompt = false; G.hud.prompt(''); S.objective(''); P.ctrl = false; G.hud.show(false);
      P.yaw = Math.PI; P.force = { pose: POSE.veeWind1, rate: 14 };
      yield* S.wait(0.5);
      P.force = { pose: POSE.veeHit1, rate: 95 };
      G.fx.smear([P.pos.x, P.pos.y + 1.2, P.pos.z - 0.2], [-0.55, 0.75, -0.35], [-0.2, 0.1, -1], 2.6, 0.5, 2.4, C_WHITE, 0.3, 2.2);
      G.post.dark(1.6); G.audio.music(null, 0, 0.02); G.audio.play('parry', { n: 0 }); G.audio.play('slash');
      G.fx.spark(P.pos.x, P.pos.y + 1.4, P.pos.z - 1.6, 80, C_WHITE, 16, [0, 0.3, 1], 1.2, 1.2, 0.05);
      G.fx.spark(P.pos.x, P.pos.y + 1.4, P.pos.z - 1.6, 50, [3, 0.4, 0.6], 11, [0, 0.4, 1], 1.4, 1.6, 0.05);
      yield* S.wait(1.3);
      G.audio.play('white'); G.post.setFade(1, 0.34, 0xffffff);
      W.heart.amt = 6; W.heart.rate = 0.3;
      yield* S.wait(3.4);
      // from outside
      const Sp = S.set('space'); G.flags.hideHeroes = true; G.flags.camFree = true; G.partner.present = false;
      const camA = V3(70, 104, 178), camB = V3(480, 96, 30);
      G.cam.setShot(camA.clone(), V3(0, 10, 14), 34, true);
      Sp.setBite(0, 0);
      G.post.setFade(0, 0.45, 0xffffff); G.audio.play('big');
      let t = 0;
      const drift = () => { const e = clamp((t - 0.5) / 9, 0, 1), k = e * e * (3 - 2 * e); G.cam.shot.pos.lerpVectors(camA, camB, k).x += Math.max(0, t - 9.5) * 2.2; };
      while (t < 10) {
        t += S.dt;
        const b = clamp((t - 0.25) / 4.2, 0, 1);
        Sp.setBite(1 - (1 - b) * (1 - b) * (1 - b), Math.max(0, 1.5 - t * 0.12));
        Sp.townDot.visible = t < 0.25;
        drift();
        if (t < 4 && Math.random() < 0.6) G.fx.spark(rand(-50, 50), 60 + rand(-40, 60), 104 + rand(-40, 40), 3, [3, 1, 0.4], 70, [rand(-1, 1), rand(0, 1), rand(0, 1)], 0.5, 3, 1.4, 0);
        yield;
      }
      // credits, over what is left
      let done = false;
      G.hud.credits(`<div class="gap"></div><h2>COUNTERSTANCE</h2><h3>PLUTO · 7755</h3>
        <h3>VEE</h3><p>fitted implants for a living</p><h3>CLYDE</h3><p>kept his vow</p>
        <h3>PELL ORSO</h3><p>two tickets, one way</p><h3>THE FOREVER ROOM</h3><p>dancing till one</p>
        <h3>V&C IMPLANTS</h3><p>212 fitted · 0 complaints</p><h3>CHAPEL OF THE HEART</h3><p>weddings · funerals · notary</p>
        <h3>DOME 4</h3><p>population —</p><h3>THE HEART</h3><p>output 0%</p>
        <h3>&nbsp;</h3><p class="end">every blow you catch is stored</p><p class="end">three.js · no voices</p><div class="gap"></div>`, 44, false, () => { done = true; });
      S.music('grief', 0.5, 3);
      while (!done) { t += S.dt; Sp.setBite(1, Math.max(0, 1.5 - t * 0.12)); drift(); yield; }
      G.hud.creditsOff(); S.music(null, 0, 2.5);
      yield* S.fadeOut(0.6); yield* S.wait(3.2);
      // after the credits. somewhere very far away.
      const A = S.set('after');
      const man = S.foe('priest', 0, -7.5, { mine: true }); man.yaw = Math.PI; man.civ = { kind: 'stand', pose: POSE.priest }; man.fig.snap(POSE.priest);
      G.cam.setShot(V3(1.4, 1.75, 0.5), V3(0, 2.6, -13), 40, true);
      G.post.setFade(0, 0.3, 0xffffff); G.post.snapFade(1, 0xffffff); G.post.setFade(0, 0.3);
      yield* S.wait(5.5);
      G.audio.play('tick'); G.hud.card('Hypothesis confirmed.', 0, 'inv'); yield* S.wait(3.6);
      G.hud.card(null); yield* S.wait(1.3);
      G.audio.play('tick'); G.hud.card('Annihilation necessary.', 0, 'inv'); yield* S.wait(4.4);
      G.hud.card(null); G.post.snapFade(1, 0x000000); G.audio.play('big');
      yield* S.wait(4);
      G.clyde.headless = false; G.flags.vow = false;
      S.toTitle();
    },
  },
];
