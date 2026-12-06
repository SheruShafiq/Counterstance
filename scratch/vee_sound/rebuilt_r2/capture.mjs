// Vee's rush, Rebuilt round 1 (2026-12-06; copied from scratch/vee_sound/round2/capture.mjs). OLD=1: HEAD's sound files served instead.
// Round 2: each wind call carries her velocity, clock and ground state, set on Player before it replays (RB reads her turns off Player).
// SKIPB=1: pass A only (the per-tick Sound log). Vee locomotion SFX audit (2026-12-03). Pass A: the scripted run stepped frame by frame (video + a per-tick log of every Sound.* call
// and the feet's heights). Pass B: that log replayed into the live AudioContext in real time, recorded off the master bus (a recorder
// worklet spliced in front of the harness's mute gain: nothing reaches the speakers). Then each scene's video is muxed with its audio.
//   node scratch/vee_sfx_audit/capture.mjs [walk,run,sprint,showcase]
import '../../../dev/tools/hide-windows.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { open, ROOT } from '../../../dev/headless.mjs';

const OUT = path.join(ROOT, 'scratch', 'vee_sound', 'rebuilt_r2', 'cap');
fs.mkdirSync(OUT, { recursive: true });
const W = 960, H_PX = 540, FPS = 30;
const ONLY = (process.argv[2] || 'rush').split(',');
const TAG = process.argv[3] || '';
const t0 = Date.now();
const H = await open({ path: '/?off=burn,rehearse#playground/1', w: W, h: H_PX, gpu: true, seed: 7, wait: false });
const page = H.page;
{ // other sessions' uncommitted files always served as HEAD has them (this run differs from HEAD only in this track's files); OLD=1: this track's too
  const { execFileSync } = await import('node:child_process');
  const mine = ['js/audio.js', 'js/samples.js', 'js/movement.js', 'js/deep-vee.js', 'js/variant.js'];
  const dirty = execFileSync('git', ['diff', '--name-only', 'HEAD', '--', 'js'], { cwd: ROOT, encoding: 'utf8' }).split(String.fromCharCode(10)).map((x) => x.trim()).filter((f) => f && (process.env.OLD || !mine.includes(f)));
  for (const f of dirty) { const body = execFileSync('git', ['show', 'HEAD:' + f], { cwd: ROOT, maxBuffer: 1 << 26 }); await page.route('**/' + f + '*', (r) => r.fulfill({ body, contentType: 'text/javascript' })); }
  console.log('served from HEAD:', dirty.join(' '));
  await page.reload();
}
if (process.env.PATCH) { // measurement only: js/audio.js served with [find, replace] pairs applied (a layer muted to solo the others)
  let body = fs.readFileSync(path.join(ROOT, 'js', 'audio.js'), 'utf8');
  for (const [f, r] of JSON.parse(process.env.PATCH)) { if (!body.includes(f)) throw new Error('PATCH not found: ' + f); body = body.split(f).join(r); }
  await page.route('**/js/audio.js*', (q) => q.fulfill({ body, contentType: 'text/javascript' })); await page.reload();
}
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));

try {
  await page.waitForFunction(() => typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play' && window.WGPU && WGPU.ready, null, { timeout: 60000 });

  if (process.env.VS) await page.evaluate((v) => { window.__VS = v; }, process.env.VS);
  if (process.env.RC) await page.evaluate((v) => { window.__RC = v; }, process.env.RC);
  await page.evaluate(({ W, H_PX }) => {
    Game.startPlayground(1); // Station 2: 100 m Runway (+X)
    Loading.hide();
    for (const id of ['loadveil', 'title3', 'hud']) { const el = document.getElementById(id); if (el) el.style.display = 'none'; }
    Settings.set('motionFx', 1); Settings.set('shake', 1); Settings.set('muteAway', false);
    Sound.init();
    if (window.__VS) Variant.v.veeSound = window.__VS; // (in memory only, never saved: other sessions share the profile)
    if (window.__RC) Variant.v.rushControl = window.__RC;
    Player.setHero('vee', true);
    Combat.debt = 95;
    for (let i = 0; i < 16; i++) { Game.tick(1 / 60); Player.render(); }

    // ── the log: every Sound.* call from outside audio.js, by tick ──
    const LOG = window.__AUD = { on: false, tick: 0, calls: [], feet: [], ev: [] };
    for (const k of Object.keys(Sound)) {
      const d = Object.getOwnPropertyDescriptor(Sound, k);
      if (!d || typeof d.value !== 'function' || k.startsWith('_')) continue;
      const f = d.value;
      Sound[k] = function (...a) {
        if (LOG.on && !LOG.depth) { let c; try { c = structuredClone(a); } catch (e) { c = a.map((x) => (typeof x === 'object' && x ? { ...x } : x)); } LOG.calls.push([LOG.tick, k, c, +Player.time.toFixed(4)].concat(k === 'wind' ? [[Player.vx, Player.vz, Player.time, !!Player.onGround]] : [])); } // (wind: her motion as it was, for audio.js RB.motion on the replay)
        LOG.depth = (LOG.depth || 0) + 1; try { return f.apply(this, a); } finally { LOG.depth--; }
      };
    }
    const wf = VeeMove.walkFoley.bind(VeeMove);
    VeeMove.walkFoley = (e, events, sig) => { if (LOG.on && events.length) LOG.ev.push([LOG.tick, events.map((v) => v.type + ':' + (v.side || ''))]); return wf(e, events, sig); };

    const RUN = { x: Player.x, z: Player.z, yaw: Player.yaw, cam: Cam.yaw };
    const rt = new THREE.RenderTarget(W, H_PX);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H_PX;
    const ctx = cv.getContext('2d', { alpha: false });
    const imgData = ctx.createImageData(W, H_PX);
    const clearIn = () => { Input.keys.clear(); Input.latched.clear(); Input.unheld.clear(); Input.pressed.clear(); Input.released.clear(); };
    const keyDown = (a) => { const c = Input.binds.kb[a]; if (c) Input.keys.add(c); Input.down(a); };
    const keyUp = (a) => { const c = Input.binds.kb[a]; if (c) Input.keys.delete(c); Input.up(a); };

    const baseReset = (xOff) => {
      Game.state = 'play'; clearIn(); FX.reset(); Player.stopSprint();
      Player.state = 'free'; Player.stateT = 0; Player.anim.overlay = null;
      Player.x = RUN.x + xOff; Player.z = RUN.z; Player.y = World.groundAt(RUN.x + xOff, RUN.z, 2);
      Player.vy = 0; Player.onGround = true; Player.yaw = RUN.yaw;
      Cam.cine = null; Cam.yaw = RUN.cam; Cam.pitch = 0.14;
      Cam.dist = 4.2; Cam.distTarget = 4.2; Cam.fovSpeed = 0; Cam.rushDrop = 0; Cam.surgeLag = 0; Cam.roll = 0; Cam.rollBias = 0;
      Cam.look.set(Player.x, Player.y + 1.35, Player.z);
      Combat.debt = 95;
    };
    const resetRunway = ({ drawn = false, speed = 10.5, rushBonus = 0, xOff = 1, cine = false } = {}) => {
      baseReset(xOff);
      Player.vx = Math.sin(RUN.yaw) * speed; Player.vz = Math.cos(RUN.yaw) * speed;
      Player.walkToggle = false;
      Player.sprint = speed > 8; Player.rush = speed > 12; Player.broke = speed > 12; Player.rushBonus = rushBonus;
      Player.vGrip = drawn ? VG.HAND : VG.SHEATH;
      keyDown('fwd');
      for (let i = 0; i < (cine ? 14 : 10); i++) { Game.tick(1 / 60); Player.render(); }
    };
    const resetStand = ({ walk = false, drawn = false, xOff = 1 } = {}) => {
      baseReset(xOff);
      Player.vx = 0; Player.vz = 0; Player.walkToggle = walk; Player.sprint = false; Player.rush = false; Player.broke = false; Player.rushBonus = 0;
      Player.vGrip = drawn ? VG.HAND : VG.SHEATH;
      for (let i = 0; i < 30; i++) { Game.tick(1 / 60); Player.render(); }
    };

    const setTrackCam = (deg, dist, camY, lookY, lookFwd = 0.12, fov = 46) => {
      const baseYaw = Player.yaw, rad = baseYaw + (deg * Math.PI) / 180, x = Player.x, y = Player.y, z = Player.z;
      const cx = x + Math.sin(rad) * dist, cz = z + Math.cos(rad) * dist;
      const lx = x + Math.sin(baseYaw) * lookFwd, lz = z + Math.cos(baseYaw) * lookFwd;
      Cam.cine = { pos: new THREE.Vector3(cx, y + camY, cz), look: new THREE.Vector3(lx, y + lookY, lz), k: 99, fov };
      R.camera.fov = fov; R.camera.aspect = W / H_PX; R.camera.updateProjectionMatrix();
      R.camera.position.set(cx, y + camY, cz); R.camera.lookAt(lx, y + lookY, lz); R.camera.updateMatrixWorld(true);
    };

    const drawHud = (title, sub, accent, badge = '') => {
      const sp = Math.hypot(Player.vx, Player.vz);
      ctx.fillStyle = 'rgba(8, 10, 16, 0.72)'; ctx.fillRect(18, 14, 304, 28);
      ctx.fillStyle = accent; ctx.fillRect(18, 14, 4, 28);
      ctx.fillStyle = '#dce6f4'; ctx.font = 'bold 13px Consolas, monospace'; ctx.fillText('COUNTERSTANCE · VEE SFX AUDIT', 30, 32);
      const tel = `${sp.toFixed(1)} m/s${badge ? ' | ' + badge : ''}`;
      const tw = ctx.measureText(tel).width + 24;
      ctx.fillStyle = 'rgba(8, 10, 16, 0.78)'; ctx.fillRect(W - tw - 18, 14, tw, 28);
      ctx.fillStyle = accent; ctx.fillRect(W - tw - 18, 14, 3, 28);
      ctx.fillStyle = '#f4f8ff'; ctx.fillText(tel, W - tw - 7, 32);
      ctx.font = '700 20px Segoe UI, sans-serif'; const w1 = ctx.measureText(title).width;
      ctx.font = '500 12px Segoe UI, sans-serif'; const w2 = ctx.measureText(sub).width;
      const bw = Math.max(w1, w2) + 32;
      ctx.fillStyle = 'rgba(8, 10, 16, 0.84)'; ctx.fillRect(18, H_PX - 70, bw, 52);
      ctx.fillStyle = accent; ctx.fillRect(18, H_PX - 70, 5, 52);
      ctx.fillStyle = '#ffffff'; ctx.font = '700 20px Segoe UI, sans-serif'; ctx.fillText(title, 32, H_PX - 44);
      ctx.fillStyle = '#b9c8dc'; ctx.font = '500 12px Segoe UI, sans-serif'; ctx.fillText(sub, 32, H_PX - 26);
    };
    const grabFrame = async (title, sub, accent, badge = '') => {
      Game.state = 'paused';
      Player.render(); HeroFigure.finishAll(); FX.sync();
      R.renderer.setRenderTarget(rt); WGPU.frame(R); R.renderer.setRenderTarget(null);
      const src = await R.renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H_PX);
      imgData.data.set(src.subarray(0, imgData.data.length)); ctx.putImageData(imgData, 0, 0);
      drawHud(title, sub, accent, badge);
      Game.state = 'play';
      return cv.toDataURL('image/jpeg', 0.9);
    };
    // one tick, logged: the calls it makes, then where her feet are
    const tick1 = () => {
      LOG.on = true; Game.tick(1 / 60); LOG.on = false; Player.render();
      const J = Player.J, v = Player.anim.pose && Player.anim.pose._vee, row = [LOG.tick, +Math.hypot(Player.vx, Player.vz).toFixed(2), Player.state, v ? v.gait || (v.idle ? 'idle' : '') : ''];
      for (const s of ['R', 'L']) {
        const b = (J && J['boot' + s]) || (v && v['boot' + s]), tw = b && b.treadWorld, ft = J && J['ft' + s];
        const p = tw || ft; const g = p ? World.groundAt(p.x, p.z, p.y + 0.5) : 0;
        row.push(tw ? +(tw.y - g).toFixed(4) : null, ft ? +(ft.y - g).toFixed(4) : null);
      }
      const r = Player.vm && Player.vm.run; row.push(r && r.feet ? r.feet.map((q) => (q.down ? 1 : 0)).join('') : '');
      row.push(+Player.x.toFixed(1), +Player.z.toFixed(1)); LOG.feet.push(row);
      LOG.tick++;
    };
    const stepRealFrame = (loopX = true) => {
      for (let k = 0; k < 2; k++) tick1();
      if (loopX && Player.x > 102) { const dx = (RUN.x + 2) - Player.x; Player.x += dx; Cam.look.x += dx; Cam.pos.x += dx; }
      if (Math.abs(Player.z - RUN.z) > 3.4) { const dz = RUN.z - Player.z; Player.z += dz; Cam.look.z += dz; Cam.pos.z += dz; }
    };

    // ── the scenes ──
    const SC = {};
    SC.walk = { len: 150, title: 'WALK · START, CRUISE, STOP (SHEATHED)', sub: 'walk toggle on, W held 3 s, released', accent: '#9fe0ff',
      start() { resetStand({ walk: true }); },
      frame(lf) { if (lf === 15) keyDown('fwd'); if (lf === 105) keyUp('fwd'); stepRealFrame(false); return lf < 15 ? 'STAND' : lf < 105 ? 'WALK' : 'STOP'; } };
    SC.run = { len: 165, title: 'RUN · START, TURN, STOP (SHEATHED)', sub: 'W held 3.5 s with a right turn at 1.5 s, released', accent: '#a8ffcf',
      start() { resetStand({ xOff: 1 }); },
      frame(lf) { if (lf === 15) keyDown('fwd'); if (lf === 60) keyDown('right'); if (lf === 72) keyUp('right'); if (lf === 120) keyUp('fwd'); stepRealFrame(false); return lf < 15 ? 'STAND' : lf < 120 ? 'RUN' : 'STOP'; } };
    SC.sprint = { len: 180, title: 'SPRINT · START (SHIFT TAP), TURN, STOP', sub: 'W held, Shift tapped at 0.5 s (dash + latched sprint), left turn, released at 4 s', accent: '#ffd48a',
      start() { resetStand({ xOff: 1 }); },
      frame(lf) { if (lf === 15) keyDown('fwd'); if (lf === 30) keyDown('dash'); if (lf === 32) keyUp('dash'); if (lf === 90) keyDown('left'); if (lf === 102) keyUp('left'); if (lf === 135) keyUp('fwd'); stepRealFrame(false); return lf < 15 ? 'STAND' : lf < 30 ? 'RUN' : lf < 135 ? 'SPRINT' : 'STOP'; } };
    SC.charge = { len: 270, title: 'CHARGE + BURN WEIGHT, MACH BREAK, STOP (THEN DRAW / SHEATHE)', sub: 'sprint, Shift held 2.5 s past full, released; W released; draw, sheathe', accent: '#ffcf5a',
      start() { resetRunway({ speed: 10.5, xOff: 2 }); },
      frame(lf) { if (lf === 15) keyDown('dash'); if (lf === 90) keyUp('dash'); if (lf === 135) keyUp('fwd'); if (lf === 180) VeeMove.manualDraw(Player, true); if (lf === 225) VeeMove.manualDraw(Player, false); stepRealFrame(true);
        return lf < 15 ? 'SPRINT' : lf < 90 ? `CHARGE ${Math.round(Player.rushCharge * 100)}% +${Player.rushBonus.toFixed(1)}` : lf < 135 ? 'SUPERSONIC' : lf < 180 ? 'STOP' : lf < 225 ? 'DRAW' : 'SHEATHE'; } };
    SC.slalom = { len: 150, title: 'SLALOM AT 33 M/S', sub: 'turns every 0.67 s, then every 0.2 s', accent: '#9fffd0',
      start() { resetRunway({ drawn: false, speed: 33, rushBonus: 18, xOff: 5 }); },
      frame(lf) { const P = lf < 60 ? 20 : 6, ph = Math.floor((lf - 5) / P) % 2; if (lf >= 5 && lf < 130) { keyUp(ph ? 'left' : 'right'); keyDown(ph ? 'right' : 'left'); } if (lf === 130) { keyUp('left'); keyUp('right'); }
        const sp = Math.hypot(Player.vx, Player.vz); if (sp > 1 && lf < 135) { Player.vx = Player.vx / sp * 33; Player.vz = Player.vz / sp * 33; }
        if (lf === 135) keyUp('fwd'); stepRealFrame(true); return lf < 60 ? 'SLOW SLALOM' : lf < 130 ? 'FAST SLALOM' : 'STOP'; } };
    // round 2: one scripted rush (charge, break, three gear shifts, a hard turn each way, a 33 m/s slalom, a hard stop), the live play cam
    const hold = (v) => { const sp = Math.hypot(Player.vx, Player.vz); if (sp > 1) { Player.vx = Player.vx / sp * v; Player.vz = Player.vz / sp * v; } };
    SC.rush = { len: 390, title: 'THE RUSH · CHARGE, BREAK, GEARS, TURNS, SLALOM, STOP', sub: 'Shift held 1.5 s mid-sprint, released; up through 15.5 / 22.5 / 30 m/s; 33 m/s turns; W released', accent: '#ffcf5a',
      start() { resetRunway({ speed: 10.5, xOff: 2 }); },
      frame(lf) {
        if (lf === 15) keyDown('dash'); if (lf === 60) keyUp('dash');
        if (lf === 165) keyDown('right'); if (lf === 177) keyUp('right'); if (lf === 186) keyDown('left'); if (lf === 198) keyUp('left');
        if (lf >= 212 && lf < 282) { const ph = Math.floor((lf - 212) / 10) % 2; keyUp(ph ? 'left' : 'right'); keyDown(ph ? 'right' : 'left'); } if (lf === 282) { keyUp('left'); keyUp('right'); }
        if (lf === 310) keyUp('fwd');
        const sp = Math.hypot(Player.vx, Player.vz);
        if (lf > 62 && lf < 135) { const want = 12 + (lf - 62) / 73 * 21.5; if (sp < want) hold(want); } else if (lf >= 135 && lf < 310) hold(33);
        stepRealFrame(true);
        return lf < 15 ? 'SPRINT' : lf < 60 ? `CHARGE ${Math.round(Player.rushCharge * 100)}%` : lf < 135 ? 'BREAK · GEARS' : lf < 165 ? '33 m/s' : lf < 210 ? 'HARD TURNS' : lf < 282 ? 'SLALOM' : lf < 310 ? '33 m/s' : 'HARD STOP';
      } };
    // loudness against speed: 13 -> 33 m/s held by the script over 7 s (no charge, no break; the gear shifts fire on the way), 1 s at 33
    SC.ramp = { len: 270, title: 'LOUDNESS AGAINST SPEED · 13 -> 33 M/S', sub: 'speed set by the script, straight, no charge', accent: '#9fe0ff',
      start() { resetRunway({ speed: 13, rushBonus: 6, xOff: 2 }); },
      frame(lf) { hold(Math.min(33, 13 + lf / 210 * 20)); if (lf === 255) keyUp('fwd'); stepRealFrame(true); return 'RAMP'; } };
    // the supersonic showcase:scratch/vee_ultra_v2/capture.mjs's four acts, unchanged
    const ACTS = [
      { len: 105, title: 'LIVE PLAY CAM · IANSAN CHARGE -> MACH BREAK (SHEATHED)', sub: 'Shift held mid-sprint 0.8 s, released: the break, then an S-curve at ~26 m/s', accent: '#7ce4ff' },
      { len: 105, title: 'LIVE PLAY CAM · WEIGHT-GOLD OVERDRIVE (DRAWN KATANA)', sub: 'Shift held 1.1 s burning Weight, released; ~33 m/s with turns', accent: '#ffcf5a' },
      { len: 75, title: 'PROFILE · SHEATHED 29 m/s, THEN DRAWN 32 m/s', sub: 'speed held by the script (no input)', accent: '#e0f6ff' },
      { len: 75, title: 'FRONT 3/4 & HIGH CHASE · 33 m/s', sub: 'speed held by the script, right then left turn', accent: '#ffd878' },
    ];
    let curAct = -1;
    SC.showcase = { len: ACTS.reduce((a, b) => a + b.len, 0), title: '', sub: '', accent: '#fff',
      start() { curAct = -1; },
      frame(f) {
        let ai = 0, lf = f;
        while (ai < ACTS.length - 1 && lf >= ACTS[ai].len) { lf -= ACTS[ai].len; ai++; }
        const act = ACTS[ai]; this.title = act.title; this.sub = act.sub; this.accent = act.accent;
        if (ai !== curAct) {
          curAct = ai;
          if (ai === 0) resetRunway({ drawn: false, speed: 10.5, rushBonus: 0, xOff: 5 });
          else if (ai === 1) resetRunway({ drawn: true, speed: 10.5, rushBonus: 0, xOff: 5 });
          else if (ai === 2) resetRunway({ drawn: false, speed: 29, rushBonus: 14, xOff: 5, cine: true });
          else resetRunway({ drawn: true, speed: 32, rushBonus: 18, xOff: 5, cine: true });
          LOG.marks.push([LOG.tick, 'act' + ai]);
        }
        let badge = '';
        if (ai === 0) {
          if (lf === 14) keyDown('dash'); if (lf === 39) keyUp('dash');
          if (lf === 68) keyDown('right'); if (lf === 82) { keyUp('right'); keyDown('left'); } if (lf === 96) keyUp('left');
          if (lf >= 46 && lf < 105) { const sp = Math.hypot(Player.vx, Player.vz); if (sp < 25) { const s = 26.5 / Math.max(sp, 1); Player.vx *= s; Player.vz *= s; } }
          stepRealFrame(true);
          badge = lf < 14 ? 'SPRINT' : lf < 39 ? `CHARGE ${(Player.rushCharge * 100).toFixed(0)}%` : lf < 68 ? 'MACH BREAK' : 'SUPERSONIC CARVE';
        } else if (ai === 1) {
          if (lf === 10) keyDown('dash'); if (lf === 43) keyUp('dash');
          if (lf === 76) keyDown('left'); if (lf === 90) { keyUp('left'); keyDown('right'); }
          if (lf >= 48) { const sp = Math.hypot(Player.vx, Player.vz); if (sp < 31) { const s = 33.5 / Math.max(sp, 1); Player.vx *= s; Player.vz *= s; } }
          stepRealFrame(true);
          badge = lf < 10 ? 'DRAWN SPRINT' : lf < 43 ? `OVERDRIVE CHG (${Player.rushBonus > 0 ? 'GOLD +' + Player.rushBonus.toFixed(1) : Math.round(Player.rushCharge * 100) + '%'})` : 'GOLD OVERDRIVE';
        } else if (ai === 2) {
          if (lf === 38) { Player.vGrip = VG.HAND; Player.rushBonus = 18; }
          const sp = Math.hypot(Player.vx, Player.vz), want = lf < 38 ? 29 : 32;
          if (sp > 1) { Player.vx = Player.vx / sp * want; Player.vz = Player.vz / sp * want; }
          stepRealFrame(true); setTrackCam(88, 3.05, 0.92, 0.68, -0.22, 44);
          badge = lf < 38 ? 'SIDE · SHEATHED' : 'SIDE · DRAWN';
        } else {
          if (lf === 40) keyDown('right'); if (lf === 56) { keyUp('right'); keyDown('left'); }
          const sp = Math.hypot(Player.vx, Player.vz); if (sp > 1) { Player.vx = Player.vx / sp * 33; Player.vz = Player.vz / sp * 33; }
          stepRealFrame(true);
          if (lf < 37) { setTrackCam(36 + lf * 0.4, 3.2, 1.05, 0.70, 0.1, 46); badge = 'FRONT 3/4'; } else { setTrackCam(145 + (lf - 37) * 0.55, 3.85, 1.75, 0.72, -0.35, 52); badge = 'HIGH 3/4'; }
        }
        return badge;
      } };

    window.__CAP = {
      scenes: SC,
      begin(id) { LOG.tick = 0; LOG.calls = []; LOG.feet = []; LOG.ev = []; LOG.marks = []; Game.state = 'play'; SC[id].start(); },
      async batch(id, start, count) {
        Game.state = 'play';
        const S = SC[id], out = [];
        for (let f = start; f < Math.min(start + count, S.len); f++) { const badge = S.frame(f); out.push(await grabFrame(S.title, S.sub, S.accent, badge)); }
        Game.state = 'paused'; // (no stray real-time ticks between batches)
        return out;
      },
      end() { clearIn(); return { calls: LOG.calls, feet: LOG.feet, ev: LOG.ev, marks: LOG.marks, ticks: LOG.tick }; },
    };
  }, { W, H_PX });

  console.log('marks/narrow', JSON.stringify(await page.evaluate(() => [World.marks && World.marks.length, World.boxes.filter((b) => b.x1 - b.x0 < 4 && b.z1 - b.z0 < 4 && b.z0 > 20 && b.z0 < 50).map((b) => [b.x0, b.z0, b.y0, b.y1].map((v) => +v.toFixed(1)))])));
  // ── pass A: the stepped run, one video per scene ──
  const logs = {};
  const REPLAY = process.env.REPLAY, SOLO = process.env.SOLO && new RegExp(process.env.SOLO); // (REPLAY=<tag>: that run's logs again, audio only; SOLO: the calls it keeps)
  if (REPLAY !== undefined) for (const id of ONLY) { const L = logs[id] = JSON.parse(fs.readFileSync(path.join(OUT, `_${id}_log${REPLAY === '0' ? '' : REPLAY}.json`))); if (SOLO) L.calls = L.calls.filter((c) => SOLO.test(c[1] === 'say' ? c[2][0] : c[1])); }
  else for (const id of ONLY) {
    const len = await page.evaluate((id) => { window.__CAP.begin(id); return window.__CAP.scenes[id].len; }, id);
    const mp4 = path.join(OUT, `_${id}_video.mp4`);
    const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-vcodec', 'mjpeg', '-i', '-',
      '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-vf', 'scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p',
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', mp4], { windowsHide: true, stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = once(ff, 'close'); ff.stdin.on('error', () => {});
    try {
      for (let f = 0; f < len; f += 15) {
        const batch = await page.evaluate(([id, s, n]) => window.__CAP.batch(id, s, n), [id, f, 15]);
        for (const d of batch) { const buf = Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'); if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain'); }
      }
    } finally { ff.stdin.end(); }
    const [code] = await closed; if (code !== 0) throw new Error('ffmpeg exited with ' + code);
    logs[id] = await page.evaluate(() => window.__CAP.end());
    fs.writeFileSync(path.join(OUT, `_${id}_log${TAG}.json`), JSON.stringify(logs[id]));
    console.log(`scene ${id}: ${logs[id].ticks} ticks, ${logs[id].calls.length} Sound calls`);
  }

  if (process.env.SKIPB) { console.log(`Errors: ${errs.length}`, errs.slice(0, 8)); await H.close(); process.exit(0); }
  // ── pass B: the log replayed in real time, recorded off the master bus ──
  const rec = await page.evaluate(async (logs) => {
    Game.state = 'paused';
    const C = Sound.ctx; if (C.state !== 'running') await C.resume();
    Sound.deepPrepare();
    if (window.__VS) { Variant.v.veeSound = window.__VS; if (typeof Samples !== 'undefined') { Samples.decoding = null; await Samples.decode(); } }
    for (let i = 0; i < 200 && Sound.deepStats.queued > 0; i++) await new Promise((r) => setTimeout(r, 50));
    const deep0 = { ...Sound.deepStats.played };
    const src = `class CsRec extends AudioWorkletProcessor { constructor() { super(); this.on = true; this.N = 16384; this.L = new Float32Array(this.N); this.R = new Float32Array(this.N); this.i = 0; this.f0 = 0;
        this.port.onmessage = (e) => { if (e.data === 'flush') { this.flush(); this.port.postMessage('done'); } }; }
      process(ins) { const x = ins[0] || [], l = x[0], r = x[1] || x[0]; if (this.i === 0) this.f0 = currentFrame;
        if (l) { this.L.set(l, this.i); this.R.set(r, this.i); } else { this.L.fill(0, this.i, this.i + 128); this.R.fill(0, this.i, this.i + 128); }
        this.i += 128; if (this.i >= this.N) this.flush(); return true; }
      flush() { if (!this.i) return; this.port.postMessage({ f: this.f0, L: this.L.slice(0, this.i), R: this.R.slice(0, this.i) }); this.i = 0; } }
      registerProcessor('cs-rec', CsRec);`;
    await C.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    const m = C.__mute; if (!m) throw new Error('no mute gain (HEAR set?)');
    const node = new AudioWorkletNode(C, 'cs-rec', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit' });
    const chunks = []; let flushed = null;
    node.port.onmessage = (e) => { if (e.data === 'done') flushed && flushed(); else chunks.push(e.data); };
    m.disconnect(); m.gain.value = 1; m.connect(node);
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    await sleep(1500);
    const S = {}, mc = new MessageChannel();
    const yieldNow = () => new Promise((r) => { mc.port1.onmessage = r; mc.port2.postMessage(0); });
    for (const [id, L] of Object.entries(logs)) {
      const byTick = []; for (const c of L.calls) (byTick[c[0]] || (byTick[c[0]] = [])).push(c);
      const T0 = C.currentTime + 0.3, fired = [];
      let i = 0;
      while (i < L.ticks) {
        const t = C.currentTime - T0;
        while (i < L.ticks && i / 60 <= t) {
          const late = C.currentTime - (T0 + i / 60);
          for (const [, k, a, , pv] of byTick[i] || []) { if (pv) { Player.vx = pv[0]; Player.vz = pv[1]; Player.time = pv[2]; Player.onGround = pv[3]; } try { Sound[k](...a); } catch (e) { /* replay keeps going */ } }
          if (byTick[i]) fired.push([i, +late.toFixed(4)]);
          i++;
        }
        await yieldNow();
      }
      S[id] = { T0, fired }; Sound.wind(0, false, 0); Sound.rushHum(0); Sound.slideScrape(0); Sound.strainHold('rush', 0);
      await sleep(2500); // tails
    }
    await new Promise((r) => { flushed = r; node.port.postMessage('flush'); });
    const deep1 = Sound.deepStats.played, deepDiff = {}; for (const k in deep1) if (deep1[k] !== (deep0[k] || 0)) deepDiff[k] = deep1[k] - (deep0[k] || 0);
    // pack the recording
    chunks.sort((a, b) => a.f - b.f);
    const f0 = chunks[0].f, f1 = chunks[chunks.length - 1].f + chunks[chunks.length - 1].L.length, n = f1 - f0;
    const out = new Float32Array(n * 2);
    for (const c of chunks) for (let j = 0; j < c.L.length; j++) { const o = (c.f - f0 + j) * 2; out[o] = c.L[j]; out[o + 1] = c.R[j]; }
    const u8 = new Uint8Array(out.buffer); let bin = ''; for (let j = 0; j < u8.length; j += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(j, j + 0x8000));
    return { rate: C.sampleRate, f0, n, b64: btoa(bin), scenes: S, deepDiff, deepStats: { ready: Sound.deepStats.ready, worker: Sound.deepStats.worker } };
  }, logs);

  const pcm = Buffer.from(rec.b64, 'base64'); const all = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4);
  const wav = (file, a, b) => { // float32 stereo, so anything over full scale shows
    const data = Buffer.from(all.buffer, all.byteOffset + a * 8, (b - a) * 8), h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22);
    h.writeUInt32LE(rec.rate, 24); h.writeUInt32LE(rec.rate * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
    fs.writeFileSync(file, Buffer.concat([h, data]));
  };
  wav(path.join(OUT, `_replay_all${TAG}.wav`), 0, rec.n);
  const meta = { rate: rec.rate, deepPlayed: rec.deepDiff, deepStats: rec.deepStats, scenes: {} };
  for (const id of Object.keys(logs)) {
    const S = rec.scenes[id], lag = S.fired.map((x) => x[1]).sort((p, q) => p - q)[S.fired.length >> 1], a = Math.round((S.T0 + lag) * rec.rate) - rec.f0, dur = logs[id].ticks / 60, b = Math.min(rec.n, a + Math.round((dur + 0.6) * rec.rate));
    const w = path.join(OUT, `${id}_audio${TAG}.wav`); wav(w, a, b);
    const late = S.fired.map((x) => x[1] * 1000).sort((p, q) => p - q);
    meta.scenes[id] = { startSample: a, dur, firedTicks: S.fired.length, lateMs: { p50: +late[Math.floor(late.length * 0.5)]?.toFixed(1), p95: +late[Math.floor(late.length * 0.95)]?.toFixed(1), max: +late[late.length - 1]?.toFixed(1) } };
    const name = id === 'showcase' ? 'vee_sprint_with_sound' : id === 'sprint' ? 'vee_sprint_start_stop' : `vee_${id}_start_stop`;
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(OUT, `_${id}_video.mp4`), '-i', w, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', path.join(OUT, `${name}${TAG}.mp4`)], { encoding: 'utf8' });
    if (r.status) console.error(r.stderr);
  }
  fs.writeFileSync(path.join(OUT, `_meta${TAG}.json`), JSON.stringify(meta, null, 1));
  console.log(JSON.stringify(meta, null, 1));
  console.log('variant', await page.evaluate(() => Variant.get('veeSound')), 'samples played', await page.evaluate(() => (typeof Samples !== 'undefined' ? Samples.n : -1)));
  console.log(`Errors: ${errs.length}`, errs.slice(0, 8));
  console.log(`Total: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
} finally {
  await H.close();
}
