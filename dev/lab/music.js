// Dev-only: the Lab's Music tab. Bring your own tracks (Suno stems or sections: drag them in; nothing is uploaded or
// saved to the repo) and hear them as an adaptive score: layers come in and out with the fight's heat, on the bar;
// gathering a Counter pulls the music back to one held voice; the release lands a hit on the exact frame and the bars
// restart from it. That is CS-020 ("the bowstring") as something to audition before anything is built in the game.
// The research: "Music that waits for the player" (RESEARCH.md: the music follows, never the player's action), the
// Action Direction bible §13 (sync selectively; adaptive layers; hard negative-space cuts for Counters), FFVII's
// state-based arrangements, and the sound pass's ducking (CS-050).

export default {
  id: 'music', title: 'Music',
  mount(el, Lab) {
    const { ui } = Lab;
    const M = window.LabMusic = { bpm: 120, bar: 4, offset: 0, stems: [], playing: false, t0: 0, heat: 0, heatMode: 'fight', manual: 0, counterCut: true, gathered: false, vol: 0.9 };
    const ctx = () => { Sound.init(); return Sound.ctx; };
    const bus = () => Sound.musicIn() || ctx().destination;
    const barDur = () => (60 / M.bpm) * M.bar;
    const nextBar = (c) => { const rel = c.currentTime - M.t0 - M.offset; return M.t0 + M.offset + Math.ceil(Math.max(0, rel) / barDur() + 1e-6) * barDur(); };

    ui.note(el, 'Drop audio files here (stems that play together, a stinger for the release, a held voice for the gather). They stay in this browser tab. Then set the tempo, give each stem a heat at which it comes in, press Play and fight in the dojo (Tab summons enemies).');
    const drop = ui.h('div', { text: 'drop files, or click to choose' }, el);
    drop.style.cssText = 'border:1px dashed #5a4a60;padding:16px;text-align:center;color:#b8aeb8;cursor:pointer;margin:6px 0';
    const pick = ui.h('input', { type: 'file', multiple: '', accept: 'audio/*' }, el); pick.style.display = 'none';
    drop.addEventListener('click', () => pick.click());
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.style.borderColor = '#ff8a3a'; });
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.style.borderColor = '#5a4a60'; load([...e.dataTransfer.files]); });
    pick.addEventListener('change', () => load([...pick.files]));
    async function load(files) {
      for (const f of files) { try { const buf = await ctx().decodeAudioData(await f.arrayBuffer()); M.stems.push({ name: f.name, buf, role: M.stems.length ? 'layer' : 'layer', heat: M.stems.length * 0.25, vol: 1, fade: 1.5, gain: null, src: null, on: false }); } catch (e) { msg.textContent = `${f.name}: couldn't decode (${e.message})`; } }
      paint();
    }

    ui.title(el, 'Tempo');
    const bpm = ui.slider(el, 'beats a minute', 40, 220, 0.5, M.bpm, (x) => { M.bpm = x; });
    ui.slider(el, 'beats a bar', 2, 8, 1, M.bar, (x) => { M.bar = x; });
    ui.slider(el, 'first downbeat (s)', 0, 4, 0.01, M.offset, (x) => { M.offset = x; });
    let taps = []; ui.button(el, 'Tap the tempo', () => { const t = performance.now(); taps = taps.filter((x) => t - x < 4000); taps.push(t); if (taps.length > 2) { const d = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); M.bpm = Math.round(60000 / d * 2) / 2; bpm.set(M.bpm); } });

    ui.title(el, 'Stems');
    const list = ui.h('div', {}, el);
    function paint() {
      list.innerHTML = '';
      M.stems.forEach((s, i) => {
        const box = ui.h('div', {}, list); box.style.cssText = 'border:1px solid #2a2430;margin:6px 0;padding:4px 6px';
        const hr = ui.row(box); ui.h('b', { text: s.name.slice(0, 34) }, hr); ui.h('span', { class: 'note', text: `${s.buf.duration.toFixed(1)} s` }, hr); ui.button(hr, '×', () => { stopStem(s); M.stems.splice(i, 1); paint(); });
        ui.select(box, 'role', [['layer', 'layer: in by heat'], ['base', 'base: always in'], ['held', 'held: the gather\'s one voice'], ['stinger', 'stinger: on the release']], s.role, (x) => { s.role = x; });
        ui.slider(box, 'comes in at heat', 0, 1, 0.01, s.heat, (x) => { s.heat = x; });
        ui.slider(box, 'level', 0, 1.5, 0.01, s.vol, (x) => { s.vol = x; });
        ui.slider(box, 'fade (s)', 0.05, 8, 0.05, s.fade, (x) => { s.fade = x; });
        s.meter = ui.h('div', {}, box); s.meter.style.cssText = 'height:4px;background:#2a2430;margin-top:4px';
      });
    }

    ui.title(el, 'Heat');
    ui.select(el, 'heat comes from', [['fight', 'the fight (streak tier, enemies near, Weight, danger)'], ['manual', 'this slider']], M.heatMode, (x) => { M.heatMode = x; });
    ui.slider(el, 'manual heat', 0, 1, 0.01, 0, (x) => { M.manual = x; });
    const meter = ui.canvas(el, 760, 70);
    ui.check(el, 'gathering a Counter pulls back to the held voice; the release lands the stinger and restarts the bars', true, (x) => { M.counterCut = x; });
    const pr = ui.row(el);
    ui.button(pr, '▶ Play', () => start(), 'b hot');
    ui.button(pr, '■ Stop', () => stop());
    ui.button(pr, 'Copy the music map', () => ui.copy(JSON.stringify({ bpm: M.bpm, bar: M.bar, offset: M.offset, stems: M.stems.map((s) => ({ file: s.name, role: s.role, heat: s.heat, vol: s.vol, fade: s.fade })) }, null, 1)));
    const msg = ui.note(el, '');

    function stopStem(s, when = 0) { if (s.src) { try { s.src.stop(when); } catch (e) { /* stopped */ } s.src = null; } }
    function startLoops(at) { // every looping stem, started together so they stay in time
      const c = ctx();
      for (const s of M.stems) {
        if (s.role === 'stinger') continue;
        stopStem(s, at);
        if (!s.gain) { s.gain = c.createGain(); s.gain.gain.value = 0; s.gain.connect(bus()); }
        const src = c.createBufferSource(); src.buffer = s.buf; src.loop = true; src.connect(s.gain); src.start(at); s.src = src;
      }
      M.t0 = at - M.offset;
    }
    function start() { const c = ctx(); c.resume?.(); if (!M.stems.length) { msg.textContent = 'Drop some audio files in first.'; return; } startLoops(c.currentTime + 0.1); M.playing = true; for (const s of M.stems) s.on = null; msg.textContent = ''; }
    function stop() { const c = ctx(); for (const s of M.stems) { if (s.gain) s.gain.gain.setTargetAtTime(0, c.currentTime, 0.2); stopStem(s, c.currentTime + 1); } M.playing = false; }

    // the fight's heat: the streak's tier, enemies within 12 m, stored Weight, and being hurt recently
    let hp0 = Player.hp, hurtT = 0;
    function fightHeat(dt) {
      const near = Enemies.list.filter((e) => e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 12).length;
      if (Player.hp < hp0) hurtT = 1; hp0 = Player.hp; hurtT = Math.max(0, hurtT - dt * 0.3);
      return Math.min(1, Combat.tier * 0.15 + Math.min(near, 6) * 0.08 + Math.min(Combat.debt, 40) / 40 * 0.2 + hurtT * 0.15);
    }
    let prevState = Player.state, heatS = 0, lastT = performance.now();
    Lab.onFrame(() => {
      const now = performance.now(), dt = Math.min(0.5, (now - lastT) / 1000); lastT = now; // real time: a slow frame mustn't slow the music's response
      const raw = M.heatMode === 'manual' ? M.manual : fightHeat(dt);
      heatS += (raw - heatS) * Math.min(1, dt * (raw > heatS ? 2 : 0.4)); M.heat = heatS; // quick up, slow down: a lull lets the music breathe
      if (M.playing) {
        const c = ctx(), gathering = Player.state === 'gather', released = prevState === 'gather' && Player.state !== 'gather' && !!Game.release;
        if (M.counterCut && gathering !== M.gathered) { // the player leads: these move now, never waiting for a bar
          M.gathered = gathering;
          for (const s of M.stems) { if (!s.gain) continue; const want = gathering ? (s.role === 'held' ? s.vol : 0) : 0; if (gathering) { s.gain.gain.cancelScheduledValues(c.currentTime); s.gain.gain.setTargetAtTime(want * M.vol, c.currentTime, s.role === 'held' ? 0.4 : 0.12); s.on = s.role === 'held'; } }
        }
        if (M.counterCut && released) { // the release: the stinger on this frame, and the bars start again from it
          for (const s of M.stems.filter((x) => x.role === 'stinger')) { const src = c.createBufferSource(); src.buffer = s.buf; const g = c.createGain(); g.gain.value = s.vol * M.vol; src.connect(g); g.connect(bus()); src.start(c.currentTime); }
          startLoops(c.currentTime); for (const s of M.stems) { if (s.gain) { s.gain.gain.cancelScheduledValues(c.currentTime); s.gain.gain.setValueAtTime(0, c.currentTime); } s.on = null; }
        }
        if (!M.gathered) for (const s of M.stems) { // layers follow the heat, but only change on a bar line
          if (!s.gain || s.role === 'stinger') continue;
          const on = s.role === 'base' ? true : s.role === 'held' ? false : M.heat >= s.heat;
          if (on !== s.on) { s.on = on; const at = s.on === null ? c.currentTime : nextBar(c); s.gain.gain.cancelScheduledValues(at); s.gain.gain.setTargetAtTime(on ? s.vol * M.vol : 0, at, s.fade / 3); }
        }
      }
      prevState = Player.state;
      if (!el.offsetParent) return;
      for (const s of M.stems) if (s.meter) s.meter.style.background = `linear-gradient(90deg, #ff8a3a ${Math.round((s.gain ? s.gain.gain.value / Math.max(0.01, s.vol) : 0) * 100)}%, #2a2430 0)`;
      const g = meter.getContext('2d'), W = meter.width, H = meter.height; g.fillStyle = '#050407'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ff8a3a'; g.fillRect(0, H - 22, M.heat * W, 14); g.fillStyle = '#ffd27a'; for (const s of M.stems) if (s.role === 'layer') g.fillRect(s.heat * W - 1, H - 26, 2, 22);
      g.font = '11px Consolas, monospace'; g.fillStyle = '#e8e0d8';
      const c = Sound.ctx, rel = M.playing && c ? c.currentTime - M.t0 - M.offset : 0, b = Math.floor(rel / (60 / M.bpm));
      g.fillText(`heat ${M.heat.toFixed(2)}${M.gathered ? ' · GATHER: the held voice' : ''} · ${M.playing ? `bar ${Math.floor(b / M.bar) + 1}, beat ${(b % M.bar) + 1}` : 'stopped'} · ${M.bpm} BPM`, 6, 16);
    });
  },
};
