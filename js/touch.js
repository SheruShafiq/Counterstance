// ─── Counterstance 3D · touch: phone controls, fullscreen, and the assists ──────
// The user, 2026-09-26: "any shot we could get mobile controls live so that I can test it on my phone on the
// go? ... make sure you can enter full screen mode on phone ... we are gonna need quite a bit of assistance/
// simplification for it to be an easy enough experience on mobile. With an option to turn those off."
//  - A floating stick on the left half (it appears where your thumb lands); drag anywhere else to look.
//  - A thumb cluster on the right: PARRY and ATTACK big, JUMP and DASH next, then SLIDE, COUNTER,
//    ABILITIES, GRAPPLE, LOCK. Holds work like the keys (hold parry = guard, hold attack = charge...).
//  - Fullscreen from the first tap (Android). An iPhone can't go fullscreen in Safari: the page says to add
//    it to the Home Screen (the manifest makes it open fullscreen, in landscape).
//  - Assists (Settings → Touch; each can be switched off): parry timing (wider, or automatic), a camera
//    that follows you, auto-lock when you attack, auto-sprint at full tilt, a one-tap grapple that finds
//    something to bite, and abilities you just tap.
'use strict';

const Touch = {
  on: false, el: null, stick: null, look: null, abilityEl: null, shown: false,
  get assist() { return this.on; },
  a(k) { return this.on && Settings.get(k); }, // an assist, only while playing by touch

  detect() {
    const m = Settings.get('touchMode'); // 0 auto · 1 on · 2 off
    if (m === 1) return true; if (m === 2) return false;
    return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
  },
  isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
  standalone() { return matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true; },
  canFullscreen() { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen); },
  fullscreen() { // needs a tap to call it
    const d = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    try { const p = (d.requestFullscreen || d.webkitRequestFullscreen).call(d, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not here */ }
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* not here */ }
  },

  init() {
    this.on = this.detect();
    this.build();
    this.apply();
    matchMedia('(pointer: coarse)').addEventListener?.('change', () => this.apply());
  },
  apply() { // (called again when the setting changes)
    this.on = this.detect();
    document.body.classList.toggle('touch', this.on);
    const q = Settings.get('renderScale') || (this.on ? 0.7 : 1); // phones: fewer pixels, steadier frames
    if (R.renderer) { R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5) * q); if (R.composer && R.composer.setPixelRatio) R.composer.setPixelRatio(R.renderer.getPixelRatio()); R.resize(); }
    const size = Settings.get('tSize') * clamp(Math.min(window.innerHeight, window.innerWidth) / 430, 0.72, 1.15), op = Settings.get('tOpacity'); // a small phone gets smaller buttons
    this.el.style.setProperty('--ts', size); this.el.style.setProperty('--to', op);
    this.refreshHint();
  },
  refreshHint() {
    const h = document.getElementById('t-fs');
    if (!h) return;
    const need = this.on && !this.standalone() && !(document.fullscreenElement || document.webkitFullscreenElement);
    h.hidden = !need;
    h.textContent = this.isIOS() && !this.canFullscreen() ? 'For full screen: Share → Add to Home Screen' : 'Tap for full screen';
  },

  build() {
    const st = document.createElement('style');
    st.textContent = `
      #touch { position: fixed; inset: 0; z-index: 20; display: none; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; --ts: 1; --to: 0.75; }
      body.touch #touch.live { display: block; }
      #touch .tb { position: absolute; display: grid; place-items: center; border-radius: 50%; width: calc(var(--s) * var(--ts)); height: calc(var(--s) * var(--ts)); background: rgba(10,8,14,calc(0.55 * var(--to))); box-shadow: inset 0 0 0 2px rgba(244,239,228,calc(0.45 * var(--to))); color: rgba(244,239,228,calc(0.95 * var(--to))); font: 600 calc(10px * var(--ts))/1 var(--mono, monospace); letter-spacing: 0.12em; text-transform: uppercase; transform: translate(50%, 50%); }
      #touch .tb b { display: block; font: 400 calc(var(--s) * 0.34 * var(--ts))/1 var(--num, sans-serif); letter-spacing: 0; margin-bottom: 2px; }
      #touch .tb.on { background: rgba(255,45,74,0.55); box-shadow: inset 0 0 0 2px #ff2d4a; color: #fff; }
      #touch .tb.big { box-shadow: inset 0 0 0 3px rgba(244,239,228,calc(0.6 * var(--to))); }
      #touch .tb.gold { box-shadow: inset 0 0 0 2px rgba(255,207,90,calc(0.8 * var(--to))); color: rgba(255,207,90,var(--to)); }
      #touch .sm { position: absolute; top: calc(env(safe-area-inset-top, 0px) + 96px); width: 40px; height: 40px; border-radius: 8px; display: grid; place-items: center; background: rgba(10,8,14,0.5); box-shadow: inset 0 0 0 1px rgba(244,239,228,0.35); color: rgba(244,239,228,0.85); font: 600 16px/1 var(--mono, monospace); }
      #touch .stick-base { position: absolute; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%; box-shadow: inset 0 0 0 2px rgba(244,239,228,0.3); background: rgba(10,8,14,0.25); pointer-events: none; display: none; }
      #touch .stick-knob { position: absolute; width: 54px; height: 54px; margin: -27px 0 0 -27px; border-radius: 50%; background: rgba(244,239,228,0.55); pointer-events: none; display: none; }
      #touch .stick-hint { position: absolute; left: calc(env(safe-area-inset-left, 0px) + 70px); bottom: 70px; width: 90px; height: 90px; margin: 0 0 -45px -45px; border-radius: 50%; box-shadow: inset 0 0 0 2px rgba(244,239,228,0.14); pointer-events: none; }
      #t-abil { position: fixed; inset: 0; z-index: 21; display: none; pointer-events: none; }
      #t-abil.live { display: block; }
      #t-abil .ab { position: absolute; width: 74px; height: 74px; margin: -37px 0 0 -37px; border-radius: 50%; pointer-events: auto; display: grid; place-items: center; text-align: center; background: rgba(12,10,16,0.85); box-shadow: inset 0 0 0 2px var(--c); color: var(--c); font: 400 26px/1 var(--num, sans-serif); touch-action: none; }
      #t-abil .ab small { display: block; font: 600 8px/1.2 var(--mono, monospace); letter-spacing: 0.1em; color: #f4efe4; margin-top: 2px; }
      #t-abil .ab.off { opacity: 0.35; }
      #t-abil .arr { position: absolute; top: 50%; width: 56px; height: 56px; margin-top: -28px; border-radius: 50%; pointer-events: auto; display: grid; place-items: center; background: rgba(12,10,16,0.8); box-shadow: inset 0 0 0 1px rgba(244,239,228,0.4); color: #f4efe4; font: 600 22px/1 var(--mono, monospace); touch-action: none; }
      #rotate { position: fixed; inset: 0; z-index: 60; display: none; place-items: center; background: #07060a; color: #f4efe4; font: 600 13px/1.6 var(--mono, monospace); letter-spacing: 0.2em; text-transform: uppercase; text-align: center; padding: 24px; }
      #rotate b { display: block; font: 400 64px/1 var(--num, sans-serif); color: #ff2d4a; margin-bottom: 16px; }
      @media (orientation: portrait) { body.touch #rotate { display: grid; } }
      #t-fs { margin-top: 14px; font: 600 11px/1.4 var(--mono, monospace); letter-spacing: 0.2em; text-transform: uppercase; color: var(--gold, #ffcf5a); }
      body.touch .t-foot, body.touch #title .hint { display: none; }`;
    document.head.appendChild(st);
    const el = document.createElement('div'); el.id = 'touch';
    const B = (a, label, glyph, r, b, s, cls = '') => `<div class="tb ${cls}" data-a="${a}" style="right:calc(env(safe-area-inset-right, 0px) + ${r}px * var(--ts));bottom:calc(${b}px * var(--ts));--s:${s}px"><div><b>${glyph}</b>${label}</div></div>`;
    el.innerHTML = `<div class="stick-hint"></div><div class="stick-base"></div><div class="stick-knob"></div>` +
      B('parry', 'Parry', '◆', 70, 76, 96, 'big') + B('attack', 'Attack', '✕', 178, 56, 86, 'big') +
      B('jump', 'Jump', '▲', 64, 186, 70) + B('dash', 'Dash', '»', 166, 158, 62) +
      B('slide', 'Slide', '▼', 268, 44, 58) + B('release', 'Counter', '✺', 262, 128, 58, 'gold') +
      B('ability', 'Ability', '✚', 160, 244, 54) + B('grapple', 'Hook', '⌖', 64, 278, 54) + B('lock', 'Lock', '◎', 244, 214, 48) +
      `<div class="sm" data-k="pause" style="left:calc(env(safe-area-inset-left, 0px) + 14px)">❚❚</div><div class="sm" data-k="fs" style="left:calc(env(safe-area-inset-left, 0px) + 62px)">⤢</div>`;
    document.body.appendChild(el); this.el = el;
    const rot = document.createElement('div'); rot.id = 'rotate'; rot.innerHTML = '<div><b>⟳</b>Turn your phone sideways</div>'; document.body.appendChild(rot);
    const ab = document.createElement('div'); ab.id = 't-abil'; document.body.appendChild(ab); this.abilityEl = ab;
    // the title: a line about full screen, under "press any key"
    const press = document.getElementById('t-press'); if (press) { const h = document.createElement('div'); h.id = 't-fs'; h.hidden = true; h.addEventListener('click', (e) => { e.stopPropagation(); this.fullscreen(); }); press.after(h); }
    document.addEventListener('fullscreenchange', () => this.refreshHint()); document.addEventListener('webkitfullscreenchange', () => this.refreshHint());
    // the buttons
    for (const b of el.querySelectorAll('.tb')) {
      const a = b.dataset.a;
      const down = (e) => {
        e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
        b.classList.add('on'); Sound.init();
        if (a === 'ability') { this.toggleAbilities(); return; }
        if (a === 'grapple' && this.a('tGrapple')) { Player.autoGrapple(); return; } // one tap: it finds something
        Input.lastDevice = 'touch'; Input.touchHeld.add(a); Input.press(a);
      };
      const up = (e) => { e.preventDefault(); b.classList.remove('on'); if (a === 'ability' || (a === 'grapple' && this.a('tGrapple'))) return; Input.touchHeld.delete(a); Input.release(a); };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    }
    for (const s of el.querySelectorAll('.sm')) s.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (s.dataset.k === 'pause' && Game.state === 'play') Game.pause();
      if (s.dataset.k === 'fs') this.fullscreen();
    });
    // the stick (left half) and looking (anywhere else)
    const knob = el.querySelector('.stick-knob'), base = el.querySelector('.stick-base');
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.tb, .sm')) return;
      e.preventDefault(); Sound.init();
      if (e.clientX < window.innerWidth * 0.45 && !this.stick) {
        this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 };
        base.style.left = knob.style.left = e.clientX + 'px'; base.style.top = knob.style.top = e.clientY + 'px'; base.style.display = knob.style.display = 'block';
      } else if (!this.look) this.look = { id: e.pointerId, lx: e.clientX, ly: e.clientY };
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
    });
    el.addEventListener('pointermove', (e) => {
      const s = this.stick, l = this.look;
      if (s && e.pointerId === s.id) {
        const R = 60, dx = e.clientX - s.ox, dy = e.clientY - s.oy, L = Math.hypot(dx, dy), k = L > R ? R / L : 1;
        s.x = dx * k / R; s.y = -dy * k / R;
        knob.style.left = s.ox + dx * k + 'px'; knob.style.top = s.oy + dy * k + 'px';
        Input.touchStick = [s.x, s.y];
      } else if (l && e.pointerId === l.id) {
        Input.touchLook[0] += e.clientX - l.lx; Input.touchLook[1] += e.clientY - l.ly; l.lx = e.clientX; l.ly = e.clientY;
      }
    });
    const end = (e) => {
      if (this.stick && e.pointerId === this.stick.id) { this.stick = null; Input.touchStick = [0, 0]; base.style.display = knob.style.display = 'none'; }
      if (this.look && e.pointerId === this.look.id) this.look = null;
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    window.addEventListener('resize', () => this.apply());
  },

  // ── abilities, by touch: tap the button to open the radial, then tap an ability (hold it to pour) ──
  toggleAbilities() {
    if (Abilities.open) { Input.touchHeld.delete('ability'); return; }
    Input.touchHeld.add('ability');
  },
  drawAbilities() {
    const el = this.abilityEl, want = this.on && Abilities.open && Game.state === 'play';
    el.classList.toggle('live', want);
    if (!want) { if (el.childElementCount) el.textContent = ''; return; }
    if (!el.childElementCount) {
      const cx = window.innerWidth / 2, cy = window.innerHeight * 0.5, R = Math.min(130, window.innerHeight * 0.32);
      ABILITIES.forEach((ab, i) => {
        const a = -Math.PI / 2 + i / ABILITIES.length * TAU, b = document.createElement('div');
        b.className = 'ab'; b.style.setProperty('--c', ab.color); b.style.left = cx + Math.cos(a) * R + 'px'; b.style.top = cy + Math.sin(a) * R + 'px';
        b.innerHTML = `<div>${ab.glyph}<small>${ab.name} ${ab.cost}${ab.charge ? '+' : ''}</small></div>`;
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
          if (Abilities.sel !== i) { Abilities.sel = i; Abilities.tgtI = Abilities.defaultTarget(ab, Abilities.targetsFor(ab)); }
          Input.touchHeld.add('use'); Input.press('use'); // hold to pour
        });
        const up = (e) => { e.preventDefault(); if (!Input.touchHeld.has('use')) return; Input.touchHeld.delete('use'); setTimeout(() => Input.touchHeld.delete('ability'), 60); }; // it fires on letting go, then the radial closes
        b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        el.appendChild(b);
      });
      for (const [d, side] of [[-1, 'left'], [1, 'right']]) {
        const b = document.createElement('div'); b.className = 'arr'; b.style[side] = `calc(50% - ${R + 120}px)`; b.textContent = d < 0 ? '◂' : '▸';
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Abilities.cycleTarget(d); });
        el.appendChild(b);
      }
      const close = document.createElement('div'); close.className = 'arr'; close.style.left = 'calc(50% - 28px)'; close.style.top = `calc(50% + ${R + 70}px)`; close.textContent = '✕';
      close.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Input.touchHeld.delete('ability'); });
      el.appendChild(close);
    }
    ABILITIES.forEach((ab, i) => { const b = el.children[i]; if (b) { b.classList.toggle('off', !Abilities.usable(ab)); b.style.transform = i === Abilities.sel ? 'scale(1.15)' : ''; } });
  },

  // every frame: show the controls only while playing (menus take taps themselves)
  tick(dt) {
    const live = this.on && (Game.state === 'play' || Game.state === 'dead') && !Menu.cur && !(typeof CoopUI !== 'undefined' && CoopUI.el && !CoopUI.el.hidden);
    if (live !== this.shown) {
      this.shown = live; this.el.classList.toggle('live', live);
      if (!live) { Input.touchHeld.clear(); Input.touchStick = [0, 0]; this.stick = null; this.look = null; for (const b of this.el.querySelectorAll('.on')) b.classList.remove('on'); }
    }
    if (this.on) { this.drawAbilities(); const cb = this.el.querySelector('[data-a="release"]'); if (cb) cb.style.opacity = Combat.debt >= RELEASE_MIN_DEBT ? 1 : 0.45; const lb = this.el.querySelector('[data-a="lock"]'); if (lb) lb.classList.toggle('on', !!Player.hardLock); }
  },

  // ── the assists that live in the sim (called from player.js / render.js) ──
  sprintT: 0,
  assistSprint(P, st, dt) { // full tilt for a moment: sprinting, no dash needed
    if (!this.a('tSprint')) return;
    const full = Math.hypot(st[0], st[1]) > 0.92 && P.onGround && P.state === 'free' && !P.guarding;
    this.sprintT = full ? this.sprintT + dt : 0;
    if (this.sprintT > 0.3 && !P.sprint) { P.sprint = true; P.walkToggle = false; P.lostT = 0; }
  },
  camFollow(Cam, P, dt) { // the camera eases in behind you while you move and aren't looking yourself
    if (!this.a('tCamera') || Cam.idleT < 0.6 || P.hardLock) return;
    const sp = Math.hypot(P.vx, P.vz); if (sp < 1.5) return;
    const want = Math.atan2(-P.vx, -P.vz);
    Cam.yaw += wrapAngle(want - Cam.yaw) * Math.min(1, dt * 1.4 * Math.min(1, sp / 7));
    Cam.pitch += (0.2 - Cam.pitch) * Math.min(1, dt * 0.8);
  },
};
