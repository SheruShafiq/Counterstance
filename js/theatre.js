// ─── Counterstance 3D · the replay theatre: a moment watched again, any speed, frame by frame, from anywhere (CS-232) ───
'use strict';
// The user, 2026-10-12: "All of these sound great go for it!" (FB-610): load a moment (or the last seconds of the fight you're in) and
// watch it again from a free camera, slowed, frame by frame, with a timeline of what happened, and record it as a clip. The slow motion
// here is a way of looking, outside play: rule 2 is about the game. Pause → Watch the last 10 seconds; Pause → Watch a moment file.
// It runs the fight again from its start (js/replay.js), quietly up to the window, then plays the window. Going back re-runs it from
// the start (a replay can't run backwards), and leaving a fight you were in plays it to where you left it, so you're back in it.
//   Space play/pause · , . a frame back/on · [ ] slower/faster · C free camera (drag to orbit, wheel to zoom) · H the HUD · R record · Esc leave
const Theatre = {
  on: false, SPEEDS: [0.1, 0.25, 0.5, 1], speed: 1, paused: false, free: false, hud: true,
  cam: { yaw: 0, pitch: 0.25, dist: 5 },
  init() { this.wrapRender(); },
  // watch the last `sec` seconds of the fight being played (and come back to it after)
  watchLive(sec = 10) {
    if (!Replay.rec || Replay.playing) { HUD.notes.push({ text: 'NOTHING TO WATCH YET: START A FIGHT', t: 0, color: '#e8e0d8' }); return; }
    const rec = Replay.rec, m = Replay.pack({ mark: rec.f.length, rec, prev: null, hero: Player.hero, mode: Game.mode, state: Game.state, note: '' });
    this.open(JSON.parse(JSON.stringify(m)), { back: rec, before: sec });
  },
  // Pause → Watch a moment: on the dev server, the moments saved here (dev/moments/, newest first, each with its note); elsewhere, or "From a
  // file", one picked by hand (the user, 2026-10-13: "when I try to open a moment it asks me to give it a file, but saving a moment didn't give
  // me a file": on localhost they'd been saved, silently, into dev/moments/)
  async pickFile() {
    let list = null; try { if (DEV_HOST) { const r = await fetch('/moments'); if (r.ok) list = await r.json(); } } catch (e) { /* not the dev server */ }
    if (!list) return this.fromFile();
    let el = document.getElementById('mo-list'); if (el) el.remove(); el = document.createElement('div'); el.id = 'mo-list';
    el.innerHTML = `<style>#mo-list{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(0,0,0,.7);padding:max(12px,env(safe-area-inset-top)) 16px}#mo-list .ml{width:min(640px,100%);max-height:100%;overflow:auto;background:#050505;border:1px solid #333;padding:14px 16px;font:13px "JetBrains Mono",monospace;color:#e8e0d8}#mo-list .h{letter-spacing:.2em;color:#fff;font-weight:600;margin-bottom:8px}#mo-list button{all:unset;box-sizing:border-box;display:block;width:100%;padding:9px 10px;cursor:pointer;border-left:2px solid transparent}#mo-list button:hover,#mo-list button:focus{background:#e8e0d8;color:#000}#mo-list button i{font-style:normal;opacity:.55}#mo-list .b{display:flex;gap:8px;margin-top:10px}#mo-list .b button{width:auto;border:1px solid #444;padding:8px 14px}</style>`
      + `<div class="ml"><div class="h">MOMENTS SAVED HERE · dev/moments/</div>${list.length ? list.map((m, i) => `<button type="button" data-i="${i}">${new Date(m.at).toLocaleString()} · ${m.hero || '?'} · ${m.mode || ''} · ${m.secs}s<br><i>${(m.note || 'no note').replace(/</g, '&lt;')}</i></button>`).join('') : '<p>None yet: Pause → Save this moment (or `) in a fight.</p>'}<div class="b"><button type="button" data-k="file">From a file…</button><button type="button" data-k="x">Close</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      if (b.dataset.k === 'x') { el.remove(); return; } if (b.dataset.k === 'file') { el.remove(); this.fromFile(); return; }
      const m = list[+b.dataset.i]; el.remove(); try { const r = await fetch('/dev/moments/' + encodeURIComponent(m.name)), j = await r.json(); if (j.kind !== 'counterstance-moment') throw new Error('not a moment'); this.open(j, { back: null, before: 10 }); } catch (x) { HUD.notes.push({ text: "COULDN'T READ THAT MOMENT: " + x.message, t: 0, color: '#ff8a7a' }); } });
  },
  fromFile() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,.gz,application/json,application/gzip';
    inp.onchange = async () => { const f = inp.files && inp.files[0]; if (!f) return; try {
      let blob = f; if (/\.gz$/.test(f.name) && typeof DecompressionStream !== 'undefined') blob = await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
      const m = JSON.parse(await blob.text()); if (m.kind !== 'counterstance-moment') throw new Error('not a moment');
      this.open(m, { back: null, before: 10 });
    } catch (e) { HUD.notes.push({ text: "COULDN'T READ THAT MOMENT: " + e.message, t: 0, color: '#ff8a7a' }); } };
    inp.click();
  },
  open(m, { back = null, before = 10 } = {}) {
    if (this.on) return;
    this.on = true; this.m = m; this.back = back; this.wasMuted = Sound.muted; this.markers = []; this.paused = false; this.speed = 1; this.hud = false; // (the fight's own HUD off by default: replayed at speed its damage and boot effects went wild, "crazy HUD", 2026-10-13; H brings it back)
    if (back) Replay.rec = null; // (nothing records while the theatre plays; the fight you left is put back at the end)
    Menu.closeAll ? Menu.closeAll() : Menu.close(); Input.unlock(); this.ui(true);
    const s = m.segs[m.segs.length - 1], f = s.f, end = s === m.segs[m.segs.length - 1] ? Math.min(m.mark, f.length) : f.length, t1 = f[end - 1][0];
    let from = end - 1; while (from > 0 && t1 - f[from - 1][0] <= before * 1000) from--;
    this.win = { from, to: end }; this.seek(from, true, true);
  },
  // runs the fight from its start to frame i without drawing (a few ms of it each display frame, so the page stays alive), then plays
  seek(i, fresh, play) {
    const p = Replay.playing; this.busy = true; this.playAfter = !!play; this.label('Getting there…');
    if (fresh || !p || i < p.i) { Replay.begin(this.m); this.prevHp = Player.hp; this.prevParry = Player.lastParryAt; this.prevDebt = Combat.debt; }
    this.target = Math.max(0, i); this.paused = true;
  },
  tick(now) {
    if (!this.on) return;
    const p = Replay.playing; if (!p) return;
    if (this.busy) { // running ahead, quietly
      const t0 = performance.now(), mute = Sound.muted; Sound.setMuted(true);
      while (p.i < this.target && performance.now() - t0 < 60) { if (!Replay.step(true)) break; this.watch(p.i); } // (60 ms a display frame: behind the veil nothing else needs the time)
      Sound.setMuted(mute || (this.speed < 1)); this.clean();
      const pc = Math.round(100 * p.i / Math.max(1, this.target)), done = p.i >= this.target || p.i >= p.s.f.length; this.veil(!done, `${this.leaving ? 'back to your fight' : 'rewinding the fight to its last seconds'} · ${pc}%`, pc);
      if (done) { this.busy = false; if (this.leaving) return this.finishLeave(); this.label(''); Game.draw(0); if (this.playAfter) { this.paused = false; this.lastNow = now; this.acc = 0; } }
      else this.label(`${this.leaving ? 'Back to your fight' : 'Getting there'} · ${pc}%`);
      this.bar(); return;
    }
    let stepped = false;
    if (!this.paused) {
      this.acc = (this.acc || 0) + Math.min(50, now - (this.lastNow || now)) * this.speed;
      const f = p.s.f; while (p.i < this.win.to && p.i > 0 && this.acc >= f[p.i][0] - f[p.i - 1][0]) { this.acc -= f[p.i][0] - f[p.i - 1][0]; Replay.step(false); this.watch(p.i); stepped = true; if (this.speed < 1) break; }
      if (p.i >= this.win.to) { this.paused = true; this.acc = 0; if (this.rec) this.recStop(); }
    }
    this.lastNow = now;
    if (!stepped) Game.draw(0); // paused or slow: the same frame, drawn again (the camera may have moved)
    this.bar();
  },
  // what happened, for the timeline: a parry, a hit taken, a Counter, a kill
  watch(i) {
    const P = Player;
    if (P.lastParryAt !== this.prevParry) { this.mark(i, 'parry'); this.prevParry = P.lastParryAt; }
    if (P.hp < this.prevHp - 0.5) this.mark(i, 'hit'); this.prevHp = P.hp;
    if (Game.release && !this.inRelease) this.mark(i, 'counter'); this.inRelease = !!Game.release;
    const alive = Enemies.list.filter((e) => e.alive).length; if (this.alive != null && alive < this.alive) this.mark(i, 'kill'); this.alive = alive;
  },
  mark(i, kind) { if (i >= this.win.from && !this.markers.some((k) => k.i === i && k.kind === kind)) this.markers.push({ i, kind }); },
  step(d) { const p = Replay.playing; if (!p || this.busy) return; this.paused = true; if (d > 0) { if (p.i < this.win.to) { Replay.step(false); this.watch(p.i); } } else this.seek(Math.max(this.win.from, p.i - 1)); },
  setSpeed(d) { const k = clamp(this.SPEEDS.indexOf(this.speed) + d, 0, this.SPEEDS.length - 1); this.speed = this.SPEEDS[k]; Sound.setMuted(this.wasMuted || this.speed < 1); this.bar(); },
  toggle() { const p = Replay.playing; if (!p || this.busy) return; if (p.i >= this.win.to) { this.seek(this.win.from, false, true); return; } this.paused = !this.paused; this.lastNow = performance.now(); this.bar(); },
  // the rewind runs the whole fight again from its start, fast and unseen: its HUD notes and floating words would pile up on the screen (the user,
  // 2026-10-13: "it just gave me crazy HUD, and didn't show me shit. And didn't go away after I exited"), so they're cleared, and a veil hides it
  clean() { if (typeof HUD !== 'undefined') { if (HUD.notes) HUD.notes.length = 0; const a = HUD.anim; if (a) { a.hurtT = 0; a.shake = 0; a.healT = 0; a.hurtChunk = null; a.splats && (a.splats.length = 0); a.fly && (a.fly.length = 0); a.hpPrev = null; } } if (FX.texts) FX.texts.length = 0; if (typeof Prompt !== 'undefined') Prompt.cur = null; }, // (its glitches settled: a replay at speed had piled them up)
  veil(on, text = '', pc = 0) {
    let v = document.getElementById('th-veil');
    if (on && !v) { v = document.createElement('div'); v.id = 'th-veil'; v.style.cssText = 'position:fixed;inset:0;z-index:9996;display:grid;place-items:center;background:#000;font:13px "JetBrains Mono",monospace;color:#e8e0d8';
      v.innerHTML = '<div style="width:min(420px,80vw)"><div id="th-vt" style="margin-bottom:10px;text-transform:lowercase"></div><div style="height:2px;background:#222"><div id="th-vb" style="height:2px;width:0;background:#e8e0d8"></div></div></div>'; document.body.appendChild(v); }
    if (!v) return; v.style.display = on ? 'grid' : 'none'; if (on) { v.querySelector('#th-vt').textContent = '$ ' + text; v.querySelector('#th-vb').style.width = pc + '%'; }
  },
  // a blind test running (Try options): the same seconds again in its next version, unnamed (variant.js; the fight re-run from its start)
  again() { const b = Variant.blind; if (!b || this.busy) return; b.cur = (b.cur + 1) % b.order.length; Replay.variantOverride = { id: b.id, k: b.order[b.cur] }; this.seek(this.win.from, true, true); this.bar(); },
  leave() {
    if (!this.on || this.leaving) return; if (this.rec) this.recStop(); Replay.variantOverride = null;
    if (!this.back) { this.finishLeave(); return; }
    // back into the fight that was being played: run it to its last frame, quietly, then hand it back
    const m = this.m; m.segs[m.segs.length - 1].f = this.back.f; this.leaving = true; this.seek(this.back.f.length, true);
  },
  // (a blind test running: you go back into the fight in the version you last watched)
  finishLeave() {
    const back = this.back; Replay.stop(); this.ui(false); this.veil(false); this.clean(); Replay.variantOverride = null; const b = Variant.blind; if (b) { Variant.v[b.id] = b.order[b.cur]; Variant.save(); const d = Variant.defs[b.id]; if (d && d.onSet) d.onSet(b.order[b.cur]); } this.on = false; this.leaving = false; this.busy = false; Sound.setMuted(this.wasMuted); this.free = false; this.hud = true;
    if (back) { Replay.rec = back; Game.lastT = performance.now(); if (Game.state === 'play') Game.pause(); else if (Game.state === 'paused') Menu.open('pause'); }
    else Game.toTitle();
  },
  // ── the free camera: drawn from where the theatre's camera is, never touching the game's own (the fight is the recording's) ──
  wrapRender() {
    const orig = R.render.bind(R), cam = R.camera, pos = new THREE.Vector3(), quat = new THREE.Quaternion();
    R.render = () => {
      if (!this.on || !this.free) return orig();
      pos.copy(cam.position); quat.copy(cam.quaternion); const P = Player, c = this.cam, y = P.y + 1.1;
      cam.position.set(P.x + Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist, y + Math.sin(c.pitch) * c.dist, P.z + Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist); cam.lookAt(P.x, y, P.z); cam.updateMatrixWorld();
      try { orig(); } finally { cam.position.copy(pos); cam.quaternion.copy(quat); cam.updateMatrixWorld(); }
    };
    const hd = HUD.draw.bind(HUD); HUD.draw = (...a) => { if (this.on && !this.hud) { if (hudCanvas && hctx) hctx.clearRect(0, 0, hudCanvas.width, hudCanvas.height); return; } return hd(...a); };
  },
  // ── a clip: the 3D canvas as it plays, to a file ──
  recStart() {
    const gl = document.getElementById('gl'); if (!gl.captureStream || typeof MediaRecorder === 'undefined') { this.label('This browser can\'t record the canvas'); return; }
    const type = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
    const chunks = [], r = new MediaRecorder(gl.captureStream(60), type ? { mimeType: type, videoBitsPerSecond: 16e6 } : {});
    r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    r.onstop = () => { const blob = new Blob(chunks, { type: r.mimeType }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `cs-clip-${Date.now()}.${/mp4/.test(r.mimeType) ? 'mp4' : 'webm'}`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    r.start(); this.rec = r; if (this.paused) this.toggle(); this.bar();
  },
  recStop() { if (this.rec) { this.rec.stop(); this.rec = null; this.bar(); } },
  // ── the bar: the timeline (what happened, where you are), the speed, the buttons ──
  ui(on) {
    let el = document.getElementById('theatre');
    if (on && !el) {
      el = document.createElement('div'); el.id = 'theatre';
      el.innerHTML = '<div class="th-l" id="th-l"></div><div class="th-t" id="th-t"><canvas id="th-c" height="28"></canvas></div><div class="th-r"><button type="button" data-k="back">,</button><button type="button" data-k="play">Play</button><button type="button" data-k="fwd">.</button><button type="button" data-k="slow">−</button><span id="th-s"></span><button type="button" data-k="fast">+</button><button type="button" data-k="cam">Free camera</button><button type="button" data-k="hud">HUD</button><button type="button" data-k="rec">Record</button><button type="button" data-k="again" hidden>Next version, again</button><button type="button" data-k="leave">Leave</button></div><div class="th-h">Space play · , . a frame · [ ] speed · C free camera (drag, wheel) · H HUD · R record · Esc leave</div>';
      const st = document.createElement('style'); st.textContent = `#theatre{position:fixed;left:16px;right:16px;bottom:12px;z-index:9997;background:rgba(3,3,3,.86);border:1px solid #2c2c2c;padding:8px 10px;font:12px "JetBrains Mono",monospace;color:#d8d2cc}
#theatre .th-l{min-height:15px;color:#fff}#theatre .th-t{margin:6px 0;cursor:pointer}#theatre canvas{width:100%;height:28px;display:block}
#theatre .th-r{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#theatre button{background:#111;color:#e8e0d8;border:1px solid #333;font:inherit;padding:4px 10px;cursor:pointer}#theatre button.on{background:#e8e0d8;color:#000}
#theatre #th-s{min-width:44px;text-align:center}#theatre .th-h{opacity:.45;margin-top:6px}`;
      document.head.appendChild(st); document.body.appendChild(el);
      const act = (k) => ({ back: () => this.step(-1), fwd: () => this.step(1), play: () => this.toggle(), slow: () => this.setSpeed(-1), fast: () => this.setSpeed(1), cam: () => this.freeCam(), hud: () => { this.hud = !this.hud; this.bar(); }, rec: () => (this.rec ? this.recStop() : this.recStart()), again: () => this.again(), leave: () => this.leave() })[k]();
      for (const b of el.querySelectorAll('button')) b.onclick = (e) => { e.stopPropagation(); act(b.dataset.k); b.blur(); };
      el.querySelector('#th-t').onclick = (e) => { const r = e.currentTarget.getBoundingClientRect(), w = this.win; this.seek(Math.round(w.from + (w.to - 1 - w.from) * clamp01((e.clientX - r.left) / r.width))); };
      addEventListener('keydown', (e) => {
        if (!this.on) return; const k = e.code; const map = { Space: 'play', Comma: 'back', Period: 'fwd', BracketLeft: 'slow', BracketRight: 'fast', KeyC: 'cam', KeyH: 'hud', KeyR: 'rec', Backslash: 'again', Escape: 'leave' };
        if (map[k]) { e.preventDefault(); e.stopImmediatePropagation(); act(map[k]); }
      }, true);
      const gl = document.getElementById('gl'); let drag = null;
      gl.addEventListener('pointerdown', (e) => { if (this.on && this.free) { drag = [e.clientX, e.clientY]; e.preventDefault(); } });
      addEventListener('pointermove', (e) => { if (!drag) return; this.cam.yaw -= (e.clientX - drag[0]) * 0.008; this.cam.pitch = clamp(this.cam.pitch + (e.clientY - drag[1]) * 0.006, -0.3, 1.45); drag = [e.clientX, e.clientY]; });
      addEventListener('pointerup', () => { drag = null; });
      gl.addEventListener('wheel', (e) => { if (this.on && this.free) { this.cam.dist = clamp(this.cam.dist * Math.exp(e.deltaY * 0.0015), 1.2, 40); e.preventDefault(); } }, { passive: false });
    }
    if (el) el.hidden = !on; if (on) this.bar();
  },
  freeCam() { this.free = !this.free; if (this.free) { this.cam.yaw = Cam.yaw + Math.PI; this.cam.dist = 5; this.cam.pitch = 0.25; } this.bar(); },
  label(t) { const l = document.getElementById('th-l'); if (l) l.textContent = t; },
  bar() {
    const el = document.getElementById('theatre'), p = Replay.playing; if (!el || !p) return;
    const w = this.win, f = p.s.f, at = clamp(p.i, w.from, w.to - 1), end = f[w.to - 1][0];
    if (!this.busy) this.label(`${((f[Math.max(0, at - 1)][0] - end) / 1000).toFixed(2)} s · frame ${at - w.from} of ${w.to - 1 - w.from}${this.rec ? ' · RECORDING' : ''}${this.m.note ? ' · "' + this.m.note + '"' : ''}`);
    const ag = el.querySelector('[data-k="again"]'), bl = Variant.blind; ag.hidden = !bl; if (bl) ag.textContent = `Version ${bl.cur + 1} of ${bl.order.length} · next, again (\\)`;
    el.querySelector('[data-k="play"]').textContent = this.paused ? 'Play' : 'Pause'; el.querySelector('#th-s').textContent = '×' + this.speed;
    el.querySelector('[data-k="cam"]').classList.toggle('on', this.free); el.querySelector('[data-k="hud"]').classList.toggle('on', this.hud); el.querySelector('[data-k="rec"]').classList.toggle('on', !!this.rec);
    const c = el.querySelector('#th-c'), W = c.width = c.clientWidth * devicePixelRatio, H = c.height = 28 * devicePixelRatio, g = c.getContext('2d'), x = (i) => W * (i - w.from) / Math.max(1, w.to - 1 - w.from);
    g.clearRect(0, 0, W, H); g.fillStyle = '#1a1a1a'; g.fillRect(0, H * 0.4, W, H * 0.2); g.fillStyle = '#e8e0d8'; g.fillRect(0, H * 0.4, x(at), H * 0.2);
    const COLS = { parry: '#ffcf6a', hit: '#ff5a4a', counter: '#9ad8ff', kill: '#ffffff' };
    for (const k of this.markers) { g.fillStyle = COLS[k.kind]; g.fillRect(x(k.i) - 1.5 * devicePixelRatio, k.kind === 'kill' ? 0 : H * 0.15, 3 * devicePixelRatio, H * (k.kind === 'kill' ? 1 : 0.7)); }
    g.fillStyle = '#fff'; g.fillRect(x(at) - devicePixelRatio, 0, 2 * devicePixelRatio, H);
  },
};
