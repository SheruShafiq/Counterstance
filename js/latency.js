'use strict';
// ─── Counterstance · the audio delay: tap to the beat (CS-055, HQ 2026-10-29) ───────────────────────────────────────────────────────────
// Release hygiene, audio latency: Bluetooth headphones play a sound 150-300 ms after the game makes it, so a player who parries to a blow
// they hear presses late (the user's wife, on a phone). A tap to a steady click measures it, and the parry's late grace (combat.js,
// PARRY_GRACE: a blow that lands waits that long for a press) grows by it. Nothing else changes, and at 0 (the default) nothing at all.
// Settings → Audio: "Audio delay" (the number, set by hand too) and "Tap to the beat" (a switch that runs the measure and turns itself off).
const AudioLag = {
  BEATS: 12, SKIP: 3, GAP: 0.5, // (twelve clicks half a second apart; the first three are for finding the beat, not measured)
  rows() {
    const vol = document.getElementById('s-vol'), at = vol && vol.closest('.set'); if (!at || document.getElementById('s-audiolag')) return;
    at.insertAdjacentHTML('afterend', `<div class="set"><label for="s-audiolag">Audio delay</label><div class="ctl"><input type="range" id="s-audiolag" min="0" max="400" step="5"><output id="o-audiolag"></output></div><p class="d">How late your speakers or headphones play a sound: Bluetooth adds 150 to 300 ms. A parry pressed that much late, to a blow you heard, still counts. 0 (the default): nothing changes. Set it with Tap to the beat, below.</p></div>
      <div class="set"><label for="s-audiocal">Tap to the beat</label><div class="ctl"><input type="checkbox" id="s-audiocal"></div><p class="d">A steady click plays: tap (any key, a click or the screen) on each one you hear. Twelve clicks set the audio delay above.</p></div>`);
    const r = document.getElementById('s-audiolag'), o = document.getElementById('o-audiolag'), c = document.getElementById('s-audiocal');
    const show = () => { r.value = Settings.get('audioLag') || 0; o.textContent = `${Math.round(+r.value)} ms`; };
    r.addEventListener('input', () => { Settings.set('audioLag', +r.value); show(); }); show(); this.show = show;
    c.addEventListener('change', () => { if (c.checked) this.measure().finally(() => { c.checked = false; show(); if (typeof UIShell !== 'undefined' && UIShell.cur === 'options' && UIShell.render) UIShell.render(); }); });
  },
  // the measure: the clicks scheduled on the audio clock, each one's moment on the page's clock taken as it's scheduled; every tap matched
  // to the nearest click; the median lateness of the taps after the first three is the delay (clamped 0-400 ms)
  async measure() {
    Sound.init(); const ctx = Sound.ctx; if (!ctx) return; try { if (ctx.state !== 'running') await ctx.resume(); } catch (e) { return; }
    const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:9998;display:grid;place-items:center;background:rgba(0,0,0,0.92);font:15px/1.6 "JetBrains Mono",ui-monospace,monospace;color:#f2f1ec;text-align:center;padding:16px';
    el.innerHTML = '<div><div style="font:600 22px \'Saira Condensed\',sans-serif;letter-spacing:.06em;text-transform:uppercase;margin-bottom:10px">Tap to the beat</div><div id="al-s">Tap on every click you hear</div><div id="al-n" style="margin-top:10px;color:rgba(242,241,236,0.45)"></div></div>';
    document.body.appendChild(el);
    const at = [], taps = [], t0 = ctx.currentTime + 0.8, p0 = performance.now() + 800; // (the page's moment of each click, as the audio clock schedules it)
    for (let i = 0; i < this.BEATS; i++) { const t = t0 + i * this.GAP, osc = ctx.createOscillator(), g = ctx.createGain(); osc.frequency.value = i < this.SKIP ? 660 : 990; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35 * (Settings.get('volume') ?? 0.85), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); osc.connect(g); g.connect(ctx.destination); osc.start(t); osc.stop(t + 0.1); at.push(p0 + i * this.GAP * 1000); }
    const tap = (e) => { e.stopPropagation(); if (e.type === 'keydown' && e.repeat) return; taps.push(performance.now()); el.querySelector('#al-n').textContent = '·'.repeat(Math.min(taps.length, this.BEATS)); };
    for (const t of ['keydown', 'pointerdown']) addEventListener(t, tap, true);
    await new Promise((res) => setTimeout(res, 800 + this.BEATS * this.GAP * 1000 + 600));
    for (const t of ['keydown', 'pointerdown']) removeEventListener(t, tap, true);
    const late = []; for (let i = this.SKIP; i < at.length; i++) { let best = null; for (const tp of taps) { const d = tp - at[i]; if (Math.abs(d) < this.GAP * 500 && (best === null || Math.abs(d) < Math.abs(best))) best = d; } if (best !== null) late.push(best); }
    late.sort((a, b) => a - b);
    const ok = late.length >= 5, ms = ok ? Math.round(clamp(late[late.length >> 1], 0, 400) / 5) * 5 : null;
    if (ok) Settings.set('audioLag', ms);
    el.querySelector('#al-s').textContent = ok ? `Audio delay: ${ms} ms` : 'Not enough taps on the beat: try again';
    await new Promise((res) => setTimeout(res, 1400)); el.remove();
  },
};
AudioLag.rows();
