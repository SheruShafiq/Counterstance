import * as THREE from 'three';
import { G } from './g.js';
import { Figure } from './figure.js';
import { POSE, ARC, loco, aimPose, P } from './poses.js';
import { World } from './world.js';

// ?debug=poses&set=vee|clyde|move|foe|dance  — a line-up for checking silhouettes.
const SETS = {
  vee: ['veeCalm', 'veeGuard', 'veeWind1', 'veeHit1', 'veeHit2', 'veeHit3', 'veeParryHi', 'veeParryMid', 'veeParryLow', 'veeThrough', 'veeSheath'],
  clyde: ['clydeCalm', 'clydeGuard', '@aim0', '@aim-0.7', 'clydeFire', 'clydeParryA', 'clydeParryB', 'clydeBrace', 'clydeBlown', 'clydeStock'],
  move: ['stand', '@run0', '@run1.6', '@sprint0', '@sprint1.6', 'jump', 'tuck', 'fall', 'land', 'slide', 'wallL', 'dive', 'hook', 'hurt', 'mend'],
  foe: ['slack', '@turned0', 'windR', 'hitR', 'windL', 'hitL', 'windUp', 'hitDown', 'lunge', 'stagger', 'crawl', 'aimArm', 'held', 'cast', 'priest', 'staffGuard'],
  dance: ['casual', 'lean', 'sway1', 'sway2', 'sway3', 'sway4', 'offerWind', 'offer', 'meet', 'twirl', 'embrace', 'kneel', 'sit'],
};

export function poseViewer(q) {
  const set = q.get('set') || 'vee';
  const names = SETS[set];
  const W = G.world = new World();
  W.box('wall', 0, -0.05, 0, 60, 0.1, 30, [0.02, 0.02, 0.04], { solid: false });
  W.neon(0, 0.01, -3, 60, 0.02, 0.06, [1.6, 0.2, 0.8]);
  W.finish({ floor: false });
  G.scene.add(W.group);
  G.scene.add(new THREE.HemisphereLight(0x5540a0, 0x100820, 2));
  G.scene.fog.density = 0.004;
  const build = set === 'clyde' ? 'clyde' : set === 'foe' ? 'person' : 'vee';
  const figs = names.map((n, i) => {
    const f = new Figure({ build: n === 'priest' || n === 'cast' || n === 'staffGuard' ? 'priest' : build, weapon: set === 'clyde' ? 'gun' : set === 'foe' ? (n === 'staffGuard' ? 'staff' : null) : 'blade', tail: build === 'vee', sheath: true, coat: n === 'priest' || n === 'cast' || n === 'staffGuard', collar: n === 'priest' });
    f.armed = set === 'vee' || set === 'clyde' || n === 'staffGuard' || (set === 'move' && n !== 'stand');
    f.pos.set((i - (names.length - 1) / 2) * 1.5, 0, 0);
    let p;
    if (n[0] === '@') {
      p = P();
      if (n.startsWith('@aim')) aimPose(p, parseFloat(n.slice(4)));
      else if (n.startsWith('@run')) loco(p, parseFloat(n.slice(4)), 1, 0.2, build);
      else if (n.startsWith('@sprint')) loco(p, parseFloat(n.slice(7)), 1, 1, build);
      else if (n.startsWith('@turned')) loco(p, 0.8, 1, 0.6, 'turned');
    } else p = POSE[n];
    f.snap(p);
    f.yaw = parseFloat(q.get('yaw') || '0');
    return f;
  });
  const cam = G.camera;
  const ang = parseFloat(q.get('ang') || '0.5'), dist = parseFloat(q.get('dist') || (names.length * 0.82 + 2));
  const cx = parseFloat(q.get('cx') || '0');
  cam.position.set(cx + Math.sin(ang) * dist, parseFloat(q.get('cy') || '1.5'), Math.cos(ang) * dist);
  cam.lookAt(cx, 1.0, 0);
  cam.fov = 40; cam.updateProjectionMatrix();
  let t = 0;
  // one smear per slash pose so the arcs can be checked against the blade
  const arcFor = { veeHit1: 'vee1', veeHit2: 'vee2', veeHit3: 'vee3', hitR: 'hookR', hitL: 'hookL', hitDown: 'down' };
  function frame() {
    requestAnimationFrame(frame);
    const dt = 1 / 60; t += dt; G.time = t;
    G.batch.begin();
    for (const f of figs) { f.update(dt); f.draw(G.batch); }
    if (q.get('arcs') !== '0' && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) {
      figs.forEach((f, i) => {
        const a = ARC[arcFor[names[i]]]; if (!a) return;
        const s = Math.sin(f.yaw), c = Math.cos(f.yaw);
        const R = (v) => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
        const cc = R(a.c);
        G.fx.smear([f.pos.x + cc[0], cc[1], f.pos.z + cc[2]], R(a.d0), R(a.dm), a.sweep, a.r0, a.r1, [1.2, 0.5, 1.6], 0.45);
      });
    }
    G.fx.update(dt); G.fx.draw(G.batch);
    G.batch.end(G.scene);
    G.render(dt);
  }
  frame();
}

// ?debug=arena&foes=turned:4,blade:2  — a bare room for testing the fight.
import { Enemy } from './enemy.js';
import { addProp } from './world.js';
export function arena(q) {
  document.getElementById('title').style.display = 'none';
  const W = new World(), c = [0.035, 0.03, 0.06];
  W.cfg = { fogD: 0.012 };
  W.box('wall', 0, 5, -22.5, 46, 10, 1, c); W.box('wall', 0, 5, 22.5, 46, 10, 1, c);
  W.box('wall', -22.5, 5, 0, 1, 10, 46, c); W.box('wall', 22.5, 5, 0, 1, 10, 46, c);
  W.box('wall', -12, 1.5, -10, 6, 3, 6, c); W.box('wall', 12, 3, 8, 8, 6, 5, c); W.box('wall', 0, 4.5, -16, 10, 9, 4, c);
  W.neon(0, 9.6, -21.9, 44, 0.12, 0.1, [2.2, 0.3, 1.1]); W.neon(0, 9.6, 21.9, 44, 0.12, 0.1, [0.3, 1.6, 2.2]);
  W.neon(-21.9, 3, 0, 0.1, 0.12, 44, [0.3, 1.6, 2.2]); W.neon(21.9, 3, 0, 0.1, 0.12, 44, [2.2, 0.3, 1.1]);
  W.sign('THE FOREVER ROOM', 0, 6.5, -21.9, 0, 1.6, { color: '#ff3d9a', flick: 1 });
  for (let i = 0; i < 6; i++) addProp(W, 'table', -8 + i * 3.2, 0, 14);
  for (let i = 0; i < 5; i++) addProp(W, 'crate', 16, 0, -14 + i * 1.6);
  addProp(W, 'vend', -20, 0, 6, { ry: Math.PI / 2 }); addProp(W, 'stall', 14, 0, -18);
  W.bound = { x0: -21.6, x1: 21.6, z0: -21.6, z1: 21.6 };
  W.finish({});
  G.loadSet(W);
  G.state = 'play'; G.hud.show(true); G.hud.clock('00:17', true);
  G.flags.combat = true; G.vee.fig.armed = G.clyde.fig.armed = true;
  G.player.place(0, 0, 8, Math.PI); G.partner.place(3, 0, 9, Math.PI);
  G.cam.snapTo(G.player.pos, Math.PI);
  G.stored = parseInt(q.get('stored') || '0', 10);
  const spec = (q.get('foes') || 'turned:4,blade:2').split(',').filter(Boolean);
  let n = 0;
  for (const s of spec) {
    const [type, cnt] = s.split(':');
    for (let i = 0; i < parseInt(cnt || '1', 10); i++) {
      const a = n * 1.3, e = new Enemy(type, Math.sin(a) * (9 + (n % 3) * 2), 0, -4 + Math.cos(a) * 7, { side: q.has('solo') ? 0 : n % 3 === 2 ? 1 : 0 });
      e.fig.eye = e.eyeHost.slice(); e.wake(); G.enemies.push(e); n++;
    }
  }
  if (q.has('passive')) for (const e of G.enemies) e.cool = 1e9;
  addEventListener('mousedown', () => { G.audio.start(); G.audio.music(q.get('music') || 'fight', 0.4); }, { once: true });
}

// ?test — a driver that plays the story by itself (perfect parries, teleports to objectives).
// Used with G.step() to walk every chapter without a human: T.run(frames) in the console.
export function installTester() {
  const $ = (id) => document.getElementById(id);
  const NAMES = ['home', 'dance', 'hall_fight', 'street', 'vow', 'run', 'gate', 'back', 'clyde', 'avenue', 'chapel'];
  const T = window.T = {
    log: [], f: 0, parry: true, god: true,
    auto() {
      const S = G.story, P = G.player, I = G.input;
      const hint = $('hint').textContent, prompt = $('prompt').textContent, obj = $('objective').textContent;
      this.f++;
      const f = this.f;
      if (this.parry && !this.human) P.parryT = 0.2;
      G.flags.god = this.human ? false : this.god;
      if (this.human) {
        // a person: sees a flash, presses a quarter of a second later. No cheating.
        for (const e of G.enemies) {
          const b = e.bar; if (!b || e.target !== P || b._seen) continue;
          const k = b.kinds[b.i] || b.kinds[0];
          if (k === 'B') { if (b.i > 0) { b._seen = true; this.due = f + 12; } }
          else if (k === 'J') { if (b.jump === 2) { b._seen = true; this.due = f + 12; } }
          else { b._seen = true; this.due = f + 13 + ((Math.random() * 5) | 0); }
        }
        if (this.due && f >= this.due) { I.press('parry'); this.due = 0; this.rel = f + 2; }
        if (this.rel && f >= this.rel) { I.release('parry'); this.rel = 0; }
      }
      const ch = NAMES[S.idx];
      const tp = (x, y, z) => { P.pos.set(x, y, z); P.vel.set(0, 0, 0); };
      const tap = (a, every = 20) => { if (f % every === 0) I.press(a); else I.release(a); };
      for (const a of ['jump', 'counter', 'attack', 'two', 'one']) I.release(a);
      if (ch !== 'vow' && ch !== 'clyde') I.release('use');
      if (ch === 'home' && f > 300) { tp(6.6, 0, 7); tap('use'); }
      if (ch === 'dance') {
        if (P.pos.z > 5 && P.ctrl) tp(0, 0, 2.6);
        if (hint.includes('SPACE')) tap('jump', 14);
        if (hint.includes('give them')) tap('counter', 30);
      }
      if (G.flags.combat && !G.flags.noAttack) {
        const open = G.enemies.some((e) => e.state === 'stagger' && e.hostile && e.pos.distanceTo(P.pos) < 9);
        tap('attack', this.human ? (open ? 6 : 24) : 9); if (G.stored >= (this.human ? 4 : 5) && f % 50 === 25) I.press('counter');
        if (this.human && P.hero.missing().length && G.stored > 0) I.keys.add('KeyR'); else I.keys.delete('KeyR');
        // nobody came to her for a long while: note it, then go to them so the run can finish
        let nd = 1e9, ne = null; for (const e of G.enemies) if (e.hostile && !e.dead) { const d = e.pos.distanceTo(P.pos); if (d < nd) { nd = d; ne = e; } }
        this.idle = nd > 9 ? (this.idle || 0) + 1 : 0;
        if (ne && this.idle > 600) { this.idle = 0; this.log.push(`idle: ${ne.type}/${ne.state} at ${ne.pos.toArray().map((v) => v.toFixed(0))} tg=${ne.target === P ? 'P' : 'C'}`); tp(ne.pos.x + 1.5, ne.pos.y, ne.pos.z); }
      }
      if (ch === 'street' && !G.flags.combat && P.ctrl) {
        if (prompt.includes('go in')) tap('use');
        else if (obj.includes('home') && S.sub && $('clock-sub').textContent.includes('12:17')) tp(-6.4, 0, 57);
        else if (f > 300 && P.pos.z < 34) tp(0, 0, 36);
      }
      if (ch === 'vow') {
        const pt = G.world.points;
        if (P.ctrl) { if (obj.includes('bench')) tp(pt.bench[0], 0, pt.bench[2]); else if (obj.includes('envelope')) tp(pt.env[0], 0, pt.env[2] + 0.3); else if (obj.includes('leave')) tp(pt.door[0], 0, pt.door[2]); }
        if (f % 60 === 59) I.release('use'); else if (f % 60 === 0) I.press('use'); else I.keys.add('KeyE');
      }
      if (ch === 'run' && !G.flags.combat && P.ctrl) {
        if (P.pos.z > -58 && f > 250) tp(0, 0, -70);
        else if (P.pos.z < -58 && obj.includes('ferry') && f > 600) { tp(0, 0, -160); tap('use'); }
      }
      if (ch === 'gate') { if (P.ctrl) { tp(0, 0, -162); tap('use'); } if ($('choice').classList.contains('on')) tap(this.board ? 'one' : 'two', 30); }
      if (ch === 'back' && P.ctrl && f > 300 && P.pos.z < 52) tp(0, 0, 53);
      if (ch === 'clyde') I.keys.add('KeyE');
      if (ch === 'avenue' && S.hostile() === 0 && P.ctrl) { if (P.pos.z < 90) tp(0, 0, 92); else if (P.pos.z < 126) tp(0, 0, 128); else { tp(0, 2, 152.4); tap('use'); } }
      if (ch === 'chapel' && !G.flags.combat && P.ctrl) {
        if (obj.includes('Heart')) { tp(0, 0.8, -28); tap('attack'); }
        else if (P.pos.z > -6 && S.hostile() === 0) tp(0, 0, -8);
      }
    },
    run(n) {
      let last = G.story.idx, err = null;
      try {
        for (let i = 0; i < n; i++) {
          this.auto(); G.step(1);
          if (G.story.idx !== last) { this.log.push(`-> ${NAMES[G.story.idx]} @f${this.f} t=${G.time.toFixed(0)}`); last = G.story.idx; this.f = 0; }
          if (G.state !== 'play') { this.log.push('title @' + G.time.toFixed(0)); break; }
        }
      } catch (e) { err = e.stack.split('\n').slice(0, 6).join(' | '); }
      const P = G.player;
      return JSON.stringify({ err, ch: NAMES[G.story.idx], f: this.f, log: this.log.slice(-5), stored: G.stored, hostile: G.story.hostile(), en: G.enemies.length, hint: $('hint').textContent, obj: $('objective').textContent, prompt: $('prompt').textContent, pos: P.pos.toArray().map((v) => +v.toFixed(1)), dead: P.dead, limbs: P.hero.fig.limbsLeft(), ctrl: P.ctrl, fade: +G.post.fade.toFixed(2), boss: $('bossline').textContent, state: G.state });
    },
  };
}
