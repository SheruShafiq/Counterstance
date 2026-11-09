// ─── Counterstance 3D · the live mixer: mute or solo the fight's sounds by kind while playing (CS-232) ───
'use strict';
// The user, 2026-10-12: "All of these sound great go for it!" (FB-610; the pitch: "mute or solo sound groups during play, so you can
// tell me 'the hit disappears under the music' and we can hear it together"). Pause → Sound mixer opens a panel that stays over the game:
// each kind of sound muted (M) or soloed (S), the music as a level, and the last sounds heard by name, so a sound can be
// named ("what's that whoosh?" → dashTear). One-shots are gated where the game calls them (Sound.<name>); a held loop already playing
// (the wind, a charge's hum) carries on at its level until it's next started, and a stop always gets through. Nothing is wrapped until
// the mixer first opens: it costs nothing in a game that never opens it.
const Mixer = {
  // kinds of sound, by the name the game calls (the first that matches); say(name) is sorted by the name it's given
  KINDS: [
    ['parry', 'Parries', /parry|deflect|ricochet|reflect|^block|rust|whiff|coverClang|guardCounter/i],
    ['tell', "Enemies' warnings", /glint|enemySwing|pierceTell|thunderWarn|whistle|warn|enemyBlock|beamCharge|barrageCharge|fireball/i],
    ['hit', 'Hits, deaths, breaks', /hit|death|kill|felled|stagger|postureBreak|explo|debris|brutalTear|finisher|mercy|hurt|flyerDown|dropBoom|gasBurst|rumble|boom|crash/i],
    ['counter', 'Counters and charges', /gather|^release|iaiRelease|^tier|charge|^star|thunder|kagura|dragon|flame|streak|strain|halo|void|elim|chain|light(Spray|Tag)|taiko|jackpot|merged/i],
    ['attack', 'Your attacks', /swing|bladeAir|slash|cut|cleave|gunshot|sniper|bolt|blast|beam|zap|sheath|flash|reload|pump|shell|meathook|boot/i],
    ['move', 'Movement', /jump|land|dash|slide|dive|wave|rush|wind|grapple|yank|apex|sonic|cloud|slam|jet|inStep|lift|airLunge|wheel|reel|step|flip|wallKick|dodge/i],
    ['ability', 'Abilities and the partner', /ability|mend|revive|partner|shield|lance|surge/i],
    ['ui', 'Menus and the HUD', /^ui$|lockOn|lockSwitch|chirp|tick$|title/i],
  ],
  mute: new Set(), solo: new Set(), heard: [], on: false, wrapped: false,
  kindOf(name) { for (const [k, , re] of this.KINDS) if (re.test(name)) return k; return 'other'; },
  allowed(name) { if (/stop|lost|break$|end$|restore|unmuffle/i.test(name)) return true; const k = this.kindOf(name); return this.solo.size ? this.solo.has(k) : !this.mute.has(k); },
  wrap() {
    if (this.wrapped) return; this.wrapped = true;
    const SKIP = new Set(['setAmbienceLevel', 'init', 'deepPrepare', 'renderTake', 'uiOut', 'pulseClock', 'musicIn', 'setMuted', 'setVolume', 'now', 'guard', 'prebake', 'bakeStats', 'setPulse', 'muffle', 'unmuffle', 'hush', 'restoreMix', 'tickAmbience', 'setAmbience']);
    for (const k of Object.keys(Sound)) {
      const d = Object.getOwnPropertyDescriptor(Sound, k); if (!d || typeof d.value !== 'function' || k.startsWith('_') || SKIP.has(k)) continue;
      const f = d.value; Sound[k] = (...a) => { const name = k === 'say' ? String(a[0]) : k; if (this.on) this.hear(name); if (!this.allowed(name)) return; return f(...a); };
    }
  },
  hear(name) { const h = this.heard, last = h[h.length - 1]; if (last && last.name === name && Time.real - last.at < 0.4) { last.n++; last.at = Time.real; } else { h.push({ name, kind: this.kindOf(name), at: Time.real, n: 1 }); if (h.length > 9) h.shift(); } this.dirty = true; },
  // the level of what plays on its own: the music
  level(bus, v) { const ac = Sound.ctx; if (!ac) return; const g = bus === 'music' ? Sound.musicIn() : null; if (g) g.gain.setTargetAtTime(v, ac.currentTime, 0.02); this.levels[bus] = v; },
  levels: { music: 1 },
  toggle() { this.on ? this.close() : this.open(); },
  open() { this.wrap(); this.on = true; this.ui(); },
  close() { this.on = false; const el = document.getElementById('mixer'); if (el) el.hidden = true; },
  reset() { this.mute.clear(); this.solo.clear(); this.level('music', 1); this.ui(); },
  ui() {
    let el = document.getElementById('mixer');
    if (!el) {
      el = document.createElement('div'); el.id = 'mixer';
      const st = document.createElement('style'); st.textContent = `#mixer{position:fixed;top:12px;right:12px;z-index:9996;width:min(330px,calc(100vw - 24px));background:rgba(3,3,3,.9);border:1px solid #2c2c2c;padding:10px 12px;font:12px "JetBrains Mono",monospace;color:#d8d2cc}
#mixer .mx-h{display:flex;justify-content:space-between;color:#fff;letter-spacing:.18em;font-weight:600;margin-bottom:6px}#mixer .mx-r{display:flex;align-items:center;gap:6px;margin:3px 0}#mixer .mx-r span{flex:1}
#mixer button{background:#111;color:#bbb;border:1px solid #333;font:inherit;padding:2px 8px;cursor:pointer;min-width:28px}#mixer button.m{background:#ff5a4a;color:#000;border-color:#ff5a4a}#mixer button.s{background:#ffcf5a;color:#000;border-color:#ffcf5a}
#mixer input{flex:1}#mixer .mx-heard{margin-top:8px;border-top:1px solid #1e1e1e;padding-top:6px;opacity:.85;min-height:40px}#mixer .mx-heard div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mixer .mx-heard i{opacity:.5;font-style:normal}`;
      document.head.appendChild(st); document.body.appendChild(el);
      for (const t of ['keydown', 'keyup']) el.addEventListener(t, (e) => e.stopPropagation());
      el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const k = b.dataset.k;
        if (b.dataset.a === 'm') this.mute.has(k) ? this.mute.delete(k) : this.mute.add(k); else if (b.dataset.a === 's') this.solo.has(k) ? this.solo.delete(k) : this.solo.add(k); else if (b.dataset.a === 'reset') this.reset(); else if (b.dataset.a === 'close') this.close(); this.ui(); b.blur(); });
      el.addEventListener('input', (e) => { const r = e.target.closest('input[data-bus]'); if (r) this.level(r.dataset.bus, +r.value); });
      const tick = () => { if (this.on && this.dirty) { this.dirty = false; this.heardUI(); } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    }
    const kinds = [...this.KINDS.map(([k, label]) => [k, label]), ['other', 'Everything else']];
    el.innerHTML = `<div class="mx-h"><span>SOUND MIXER</span><span><button data-a="reset">reset</button> <button data-a="close">✕</button></span></div>${kinds.map(([k, label]) => `<div class="mx-r"><span>${label}</span><button data-a="m" data-k="${k}" class="${this.mute.has(k) ? 'm' : ''}">M</button><button data-a="s" data-k="${k}" class="${this.solo.has(k) ? 's' : ''}">S</button></div>`).join('')}<div class="mx-r"><span>Music</span><input type="range" min="0" max="1.5" step="0.05" value="${this.levels.music}" data-bus="music"></div><div class="mx-heard" id="mx-heard"></div>`;
    el.hidden = false; this.heardUI();
  },
  heardUI() { const h = document.getElementById('mx-heard'); if (!h) return; h.innerHTML = this.heard.length ? this.heard.slice().reverse().map((x) => `<div${this.allowed(x.name) ? '' : ' style="opacity:.4;text-decoration:line-through"'}>${x.name}${x.n > 1 ? ' ×' + x.n : ''} <i>${x.kind}</i></div>`).join('') : '<i>the last sounds heard show here, by name</i>'; },
};
