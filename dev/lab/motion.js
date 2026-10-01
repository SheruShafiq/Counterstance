// Dev-only: the Lab's Motion tab (not the video-to-animation work, which another session does). Play any attack, pause,
// step it frame by frame, watch it from fixed cameras, see the blade's and hands' paths, and measure a move: when the
// blade is fastest against when it lands, how fast it crosses the screen, and where the IK quietly changed a pose.
// The research: the motion manual's "Claude motion lab" (fixed cameras, paths, "peak → contact offset", screen-space
// speed from a reference and the final camera, the silent IK clamp made visible, an angle-wrap lint, "a clip's contact
// is inferred from an easing name"), and the Action Direction bible's frame-step debugger (§29, CS-045).
// Nothing in the game's animation is changed: the Lab wraps ik3 and onHitEnemy and reads Player.J.

const ANGLES = ['yaw', 'cYaw', 'lean', 'cLean', 'roll', 'hdP', 'hdY', 'aR', 'aL', 'bY', 'bP', 'bR'];
const AIR = new Set(['air', 'air2', 'air3', 'airEnd', 'plummet']);

export default {
  id: 'motion', title: 'Motion',
  mount(el, Lab) {
    const { ui } = Lab;
    const keys = Object.keys(ATTACKS);
    let atk = 's1', camMode = 'game', trailOn = true, trailLen = 1.2;
    // ── recording what the rig does ──
    const ik0 = window.ik3; let ikLog = null;
    window.ik3 = function (S, H, a, b, pole, oe, oh) { // the IK, watched: a requested reach longer than the limb is clamped silently
      if (ikLog) { const d = S.distanceTo(H), max = a + b - 0.001, J = Player.J;
        if (d > max * 0.995) { const limb = S === J.shR ? 'right arm' : S === J.shL ? 'left arm' : S === J.hpR ? 'right leg' : S === J.hpL ? 'left leg' : null; if (limb) ikLog.push({ limb, ratio: d / max, over: d - max }); } }
      return ik0(S, H, a, b, pole, oe, oh);
    };
    const hits = []; const hit = Player.onHitEnemy.bind(Player);
    Player.onHitEnemy = function (e, power, def, at) { if (this.attack) hits.push({ t: this.attack.t, real: Time.real, x: e.x, y: (e.center ? e.center.y : e.y + 1), z: e.z }); return hit(e, power, def, at); };
    const trail = []; // [time, tip, haR, haL, ftR, ftL] world positions
    Lab.onFrame(() => {
      if (!trailOn || !Player.J || !Player.J.tip) return; const J = Player.J, t = Time.real;
      const last = trail[trail.length - 1]; if (last && last[0] === t) return;
      trail.push([t, J.tip.clone(), J.haR.clone(), J.haL.clone(), J.ftR.clone(), J.ftL.clone()]);
      while (trail.length && t - trail[0][0] > trailLen) trail.shift();
    });

    // ── the cameras ──
    const CAMS = { game: null, side: [6, 1.3, 0], front: [0, 1.4, 6], top: [0, 9, 0.01], threeQ: [4.2, 2.2, 4.2] };
    Lab.onFrame(() => { const c = CAMS[camMode]; if (!c) return; const F = Player.J && Player.J.F ? Player.J.F : { x: 0, z: 1 }, Rt = { x: F.z, z: -F.x };
      // offsets in the hero's frame: x along their right, z along their facing
      const px = Player.x + Rt.x * c[0] + F.x * c[2], pz = Player.z + Rt.z * c[0] + F.z * c[2];
      Cam.cine = { menu: true, k: 60, pos: new THREE.Vector3(px, Player.y + c[1], pz), look: new THREE.Vector3(Player.x, Player.y + 1, Player.z) }; });

    ui.note(el, 'Pause: <b>Shift+P</b>. One frame: <b>Shift+.</b> (works with the mouse captured). The view can slow down here only: the game itself never does (AGENTS rule 2).');
    ui.title(el, 'Play a move');
    ui.select(el, 'attack', keys.map((k) => [k, `${k} · ${ATTACKS[k].clip}${AIR.has(k) ? ' (air)' : ''}`]), atk, (k) => { atk = k; });
    const dummy = ui.check(el, 'a swordsman to hit (stands still)', true, () => {});
    const pr = ui.row(el);
    ui.button(pr, '▶ Play', () => play(atk), 'b hot');
    ui.button(pr, '▶ Play, paused at the start', () => { play(atk); Lab.setPaused(true); });
    ui.button(pr, '⏸ / ▶', () => Lab.setPaused(!Lab.paused));
    ui.button(pr, '+1 frame', () => { Lab.setPaused(true); Lab.step++; });
    ui.button(pr, '+5', () => { Lab.setPaused(true); Lab.step += 5; });
    ui.select(el, 'view speed', [['1', 'full speed'], ['0.5', '½'], ['0.25', '¼'], ['0.1', '⅒']], '1', (x) => { Lab.timeScale = +x; });
    ui.select(el, 'camera', Object.keys(CAMS).map((k) => [k, k === 'game' ? 'the game\'s' : k === 'threeQ' ? '¾ (fixed)' : k + ' (fixed)']), camMode, (m) => { camMode = m; if (m === 'game') Cam.cine = null; });
    ui.check(el, 'paths: blade tip (gold), hands (cyan), feet (violet)', trailOn, (x) => { trailOn = x; trail.length = 0; });
    ui.slider(el, 'path length (s)', 0.2, 4, 0.1, trailLen, (x) => { trailLen = x; });

    function setup(key, withDummy = dummy.checked) {
      if (Game.release) Game.endCounter();
      for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0;
      const P = Player, x = -95, z = 0; P.x = x; P.z = z; P.y = World.groundAt(x, z); P.vx = P.vy = P.vz = 0; P.state = 'free'; P.onGround = true; P.yaw = 0; P.hp = P.maxHp; Cam.yaw = Math.PI;
      if (withDummy) { const e = Enemies.spawn('ronin', x, z + 2.2, { spawn: 'none' }); e.hp = e.maxHp = 1e6; e.cooldown = 1e9; e.guards = () => false; if (AIR.has(key)) e.y = P.y + 3; }
      if (AIR.has(key)) { P.y += 3; P.onGround = false; P.vy = 0; P.jumpCut = true; }
      trail.length = 0; hits.length = 0;
    }
    function play(key) { setup(key); Player.startAttack(key, null); }

    // ── the report: one move, measured ──
    ui.title(el, 'Measure a move');
    ui.note(el, 'Plays the move on its own (the game held still around it), samples the blade every simulation step (1/120 s), and charts its speed against the clip\'s strike key, the attack\'s active window and the real hit.');
    const rr = ui.row(el); ui.button(rr, 'Measure', () => { const r = report(atk); out.textContent = r.text || r.error; }, 'b hot');
    const cv = ui.canvas(el, 760, 300), cv2 = ui.canvas(el, 760, 220), out = ui.out(el, '');
    function report(key) {
      const def = ATTACKS[key]; if (!def) return { error: 'no such attack: ' + key };
      const wasPaused = Lab.paused, wasCam = camMode; Lab.setPaused(true);
      // two passes: the motion on its own (when the blade connects, the game skips the clip to its strike key, a jump that
      // would read as the peak speed), then again against a swordsman, only for when the hit lands
      let hitT = null;
      const settle = () => { for (let i = 0; i < 24; i++) Lab.rawTick(1 / 120); hits.length = 0; }; // 0.2 s standing: the rig catches up with the teleport into place
      { setup(key, true); settle(); Player.startAttack(key, null); let n = 0; while (Player.state === 'attack' && !hits.length && n++ < 600) Lab.rawTick(1 / 120); hitT = hits.length ? hits[0].t : null; }
      setup(key, false); settle(); ikLog = [];
      const ref = new THREE.PerspectiveCamera(R.camera.fov, R.camera.aspect, 0.1, 500), F = Player.J.F; // a fixed side camera, 6 m to the hero's right
      ref.position.set(Player.x + F.z * 6, Player.y + 1.3, Player.z - F.x * 6); ref.lookAt(Player.x, Player.y + 1, Player.z); ref.updateMatrixWorld(); ref.updateProjectionMatrix();
      const W = R.w, H = R.h, pxOf = (v, cam) => { const p = v.clone().project(cam); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H]; };
      Player.startAttack(key, null);
      const S = []; let guard = 0; const raw = Lab.rawTick;
      while (Player.state === 'attack' && guard++ < 600) {
        const t0 = Player.attack.t; raw(1 / 120);
        const J = Player.J; S.push({ t: Player.attack ? Player.attack.t : t0, tip: J.tip.clone(), ha: J.haR.clone(), root: new THREE.Vector3(Player.x, Player.y, Player.z), fin: pxOf(J.tip, R.camera), ref: pxOf(J.tip, ref), clamps: ikLog.length });
      }
      const clamps = ikLog; ikLog = null; Lab.setPaused(wasPaused); camMode = wasCam;
      if (S.length < 3) return { error: `${key}: the move ended at once (state ${Player.state})` };
      // speeds by central differences over attack time (hit-stop frames hold attack time still: skipped)
      const sp = [];
      for (let i = 1; i < S.length - 1; i++) { const dt = S[i + 1].t - S[i - 1].t; if (dt <= 1e-6) continue;
        const v = S[i + 1].tip.distanceTo(S[i - 1].tip) / dt, rel = S[i + 1].tip.clone().sub(S[i + 1].root).distanceTo(S[i - 1].tip.clone().sub(S[i - 1].root)) / dt;
        const sf = Math.hypot(S[i + 1].fin[0] - S[i - 1].fin[0], S[i + 1].fin[1] - S[i - 1].fin[1]) / (2 / 120), sr = Math.hypot(S[i + 1].ref[0] - S[i - 1].ref[0], S[i + 1].ref[1] - S[i - 1].ref[1]) / (2 / 120);
        sp.push({ t: S[i].t, v, rel, sf, sr }); }
      const clip = A[def.clip], speed = Player.anim.speed || 1, strike = strikeT(clip), strikeAt = strike === null ? null : strike / speed;
      let pk = sp[0]; for (const s of sp) if (s.v > pk.v) pk = s;
      // the cut's own peak: around the active window (a move can snap into its wind-up faster than it cuts)
      let cp = null; for (const s of sp) if (s.t >= def.active[0] - 0.06 && s.t <= def.active[1] && (!cp || s.v > cp.v)) cp = s; cp = cp || pk;
      const diag = Math.hypot(W, H), inWin = (t) => t >= def.active[0] - 0.02 && t <= def.active[1] + 0.02;
      const lines = [
        `${key} · clip ${def.clip} (${clip.dur.toFixed(2)} s) · active ${def.active[0]}-${def.active[1]} s · strike key ${strikeAt === null ? 'NONE (no snap key)' : strikeAt.toFixed(3) + ' s'}${strikeAt !== null && !inWin(strikeAt) ? ' ⚠ outside the active window' : ''}`,
        `blade tip, the cut: fastest ${cp.v.toFixed(1)} m/s at ${cp.t.toFixed(3)} s (${cp.rel.toFixed(1)} m/s relative to the hero)${strikeAt !== null ? ` · ${Math.abs((strikeAt - cp.t) * 1000).toFixed(0)} ms ${cp.t <= strikeAt ? 'before' : 'after'} the strike key` : ''}${pk !== cp ? ` · fastest overall ${pk.v.toFixed(1)} m/s at ${pk.t.toFixed(3)} s (${pk.t < def.active[0] - 0.06 ? 'the wind-up' : 'the follow-through'})` : ''}`,
        `first real hit at ${hitT === null ? '— (nothing hit)' : hitT.toFixed(3) + ' s' + (strikeAt !== null ? ` (${Math.abs((hitT - strikeAt) * 1000).toFixed(0)} ms ${hitT >= strikeAt ? 'after' : 'before'} the strike key)` : '')}`,
        `on screen at the cut's peak: ${(cp.sf / diag).toFixed(2)} screen-diagonals/s in the game's view, ${(cp.sr / diag).toFixed(2)} from a fixed side view${cp.sf < cp.sr * 0.6 ? ' (the game\'s view sees less of it: the cut runs along the view or the camera follows it)' : ''}`,
        `IK: ${clamps.length ? `${clamps.length} clamped solves (${[...new Set(clamps.map((c) => c.limb))].join(', ')}), worst ${(Math.max(...clamps.map((c) => c.over)) * 100).toFixed(1)} cm short of what the pose asked` : 'no clamps: every pose reached'}`,
      ];
      drawChart(cv, sp, def, strikeAt, hitT === null ? [] : [hitT], clamps.length ? S.filter((s, i) => i && s.clamps > S[i - 1].clamps).map((s) => s.t) : [], key);
      drawPaths(cv2, S, strikeAt);
      return { text: lines.join('\n'), png: cv.toDataURL('image/png'), peakT: cp.t, peakV: cp.v, strikeAt, hitT, clamps: clamps.length };
    }
    function drawChart(c, sp, def, strikeAt, hitTs, clampTs, key) {
      const g = c.getContext('2d'), W = c.width, H = c.height, T = Math.max(...sp.map((s) => s.t)) + 0.02, V = Math.max(...sp.map((s) => s.v)) * 1.1 || 1, X = (t) => 40 + (t / T) * (W - 50), Y = (v) => H - 24 - (v / V) * (H - 44);
      g.fillStyle = '#050407'; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,138,58,0.14)'; g.fillRect(X(def.active[0]), 14, X(Math.min(def.active[1], T)) - X(def.active[0]), H - 38);
      g.font = '10px Consolas, monospace'; g.fillStyle = '#8a8090'; g.fillText('active window', X(def.active[0]) + 3, 24);
      g.strokeStyle = '#2a2430'; for (let v = 0; v < V; v += V > 40 ? 10 : 5) { g.beginPath(); g.moveTo(40, Y(v)); g.lineTo(W, Y(v)); g.stroke(); g.fillStyle = '#8a8090'; g.fillText(String(v), 6, Y(v) + 3); }
      for (let t = 0; t < T; t += 0.05) { g.fillStyle = '#8a8090'; g.fillRect(X(t), H - 22, 1, 4); if (Math.round(t * 100) % 10 === 0) g.fillText(t.toFixed(1), X(t) - 6, H - 8); }
      const line = (f, col, w = 2) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); sp.forEach((s, i) => (i ? g.lineTo(X(s.t), Y(f(s))) : g.moveTo(X(s.t), Y(f(s))))); g.stroke(); g.lineWidth = 1; };
      line((s) => s.rel, 'rgba(143,244,255,0.6)', 1); line((s) => s.v, '#ffd27a', 2);
      if (strikeAt !== null) { g.strokeStyle = '#8ff4ff'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(X(strikeAt), 14); g.lineTo(X(strikeAt), H - 24); g.stroke(); g.setLineDash([]); g.fillStyle = '#8ff4ff'; g.fillText('strike key', X(strikeAt) + 3, 36); }
      for (const t of hitTs) { g.fillStyle = '#ff3a55'; g.fillRect(X(t) - 1, 14, 2, H - 38); g.fillText('hit', X(t) + 3, 48); }
      for (const t of clampTs) { g.fillStyle = '#ff3a55'; g.fillRect(X(t) - 1, H - 30, 3, 6); }
      g.fillStyle = '#e8e0d8'; g.fillText(`${key}: blade-tip speed, m/s (gold: in the world; cyan: relative to the hero). Red ticks at the bottom: IK clamps`, 44, 10);
    }
    function drawPaths(c, S, strikeAt) { // the blade tip's path in the hero's frame: from the side (left) and from above (right)
      const g = c.getContext('2d'), W = c.width, H = c.height; g.fillStyle = '#050407'; g.fillRect(0, 0, W, H);
      const F = Player.J.F, Rt = { x: F.z, z: -F.x }, loc = (s) => { const d = s.tip.clone().sub(S[0].root); return { f: d.x * F.x + d.z * F.z, r: d.x * Rt.x + d.z * Rt.z, u: d.y }; };
      const L = S.map(loc), half = W / 2, sc = 50;
      const plot = (ox, oy, ax, ay, label) => { g.strokeStyle = '#2a2430'; g.strokeRect(ox - half / 2 + 6, 6, half - 12, H - 12); g.fillStyle = '#8a8090'; g.font = '10px Consolas, monospace'; g.fillText(label, ox - half / 2 + 12, 18);
        g.fillStyle = '#e8e0d8'; g.beginPath(); g.arc(ox, oy, 3, 0, 7); g.fill();
        L.forEach((p, i) => { const s = S[i], k = i / (L.length - 1); g.fillStyle = strikeAt !== null && Math.abs(s.t - strikeAt) < 0.006 ? '#8ff4ff' : `rgba(255,${Math.round(138 + 100 * k)},58,0.9)`; g.fillRect(ox + ax(p) * sc - 1.5, oy - ay(p) * sc - 1.5, 3, 3); }); };
      plot(half / 2, H - 30, (p) => p.f, (p) => p.u, 'side: forward →, up ↑ (the hero at the dot)');
      plot(half + half / 2, H / 2, (p) => p.r, (p) => p.f, 'above: right →, forward ↑');
    }

    // ── the clip lint: static checks over every clip ──
    ui.title(el, 'Check every clip');
    ui.note(el, 'Angle jumps over 180° between keys (a wrap the eye reads as a spin), attacks with no strike key, a strike key outside the attack\'s active window.');
    const lo = ui.out(el, '');
    ui.button(el, 'Lint the clips', () => { lo.textContent = lint().join('\n') || 'nothing found'; });
    function lint() {
      const out = [], spinClips = new Set(Object.values(ATTACKS).filter((d) => d.spin).map((d) => d.clip));
      for (const [name, c] of Object.entries(A)) {
        if (!c || !c.keys) continue;
        for (let i = 1; i < c.keys.length; i++) { const a = c.keys[i - 1].p, b = c.keys[i].p; if (c.keys[i].t < c.keys[i - 1].t) out.push(`KEY_ORDER ${name}: key ${i} at ${c.keys[i].t} comes before ${c.keys[i - 1].t}`);
          for (const ch of ANGLES) if (a[ch] !== undefined && b[ch] !== undefined && Math.abs(b[ch] - a[ch]) > Math.PI && !spinClips.has(name)) out.push(`ANGLE_WRAP ${name}: ${ch} turns ${Math.round((b[ch] - a[ch]) * 180 / Math.PI)}° in ${((c.keys[i].t - c.keys[i - 1].t) * 1000).toFixed(0)} ms (keys ${i - 1}→${i}). A spin on purpose?`); }
      }
      for (const [k, d] of Object.entries(ATTACKS)) { const c = A[d.clip]; if (!c) { out.push(`NO_CLIP ${k}: clip "${d.clip}" not found`); continue; } const s = strikeT(c);
        if (s === null) out.push(`NO_STRIKE ${k} (${d.clip}): no 'snap' key, so the hit-stop can't hold a contact frame`);
        else if (s < d.active[0] - 0.03 || s > d.active[1] + 0.03) out.push(`STRIKE_OUTSIDE_ACTIVE ${k} (${d.clip}): strike key ${s.toFixed(3)} s, active ${d.active[0]}-${d.active[1]} s`); }
      return out;
    }

    // ── the overlay: paths and hit points ──
    Lab.onDraw((g) => {
      if (!trailOn || trail.length < 2) return;
      const seg = (idx, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); let on = false; for (const s of trail) { const p = Lab.toPx(s[idx].x, s[idx].y, s[idx].z); if (p[2] > 1) { on = false; continue; } on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; } g.stroke(); };
      seg(4, 'rgba(180,140,255,0.7)', 1); seg(5, 'rgba(180,140,255,0.7)', 1); seg(2, 'rgba(143,244,255,0.8)', 1.5); seg(3, 'rgba(143,244,255,0.5)', 1); seg(1, '#ffd27a', 2.5);
      for (const h of hits) { const p = Lab.toPx(h.x, h.y, h.z); g.strokeStyle = '#ff3a55'; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], 10, 0, 7); g.stroke(); }
      g.lineWidth = 1;
    });
    window.LabMotion = { report: (k) => report(k), lint, play, setup };
  },
};
