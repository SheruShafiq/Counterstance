// ─── Counterstance 3D · menus: title, pause, death, options ────────
// Every overlay is driven the same way by mouse, keyboard or pad: up/down
// moves between entries, Enter / A selects, Esc / B goes back. The options
// overlay opens over whichever menu asked for it and returns there.
'use strict';

const $ = (id) => document.getElementById(id);

const Menu = {
  cur: null, back: null, ready: false, capturing: null, swallowUntil: 0,
  OVERLAYS: ['title', 'pause', 'dead', 'options', 'howto', 'moves', 'pgmenu', 'tune', 'try'],

  init() {
    const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', (e) => { e.stopPropagation(); if (performance.now() < this.swallowUntil) return; Sound.ui(); fn(); }); };
    const DEMO_LOCKED = true; // (demo branch, the user 2026-12-11: "the main campaign and stuff locked, only playground and arcade enabled")
    if (!DEMO_LOCKED) on('m-continue', () => { const save = store.get(Campaign.SAVE, null); Loading.run(() => Campaign.start(save), undefined, save ? null : (p) => PlaceWarm.fall(p)); }); // (no save: a new campaign, its fall rehearsed first)
    if (!DEMO_LOCKED) on('m-story', () => (typeof Descent !== 'undefined' && Descent.on() ? (WGPU.Fall && WGPU.Fall.pre || !window.CS_GPU ? setTimeout(() => Campaign.start(), 30) : Loading.run(() => Campaign.start(), undefined, (p) => PlaceWarm.fall(p))) : Loading.run(() => Campaign.start()))); // (from the title's row the fall is rehearsed before its dive, js/title.js; here only if something else pressed it) // (the descent: no loading veil, the work done under the title's flash, its own build compiling the scene as the fall lights it, js/descent.js build; a second compile here, after the fall had hidden the town and its two lights, made 55 programs keyed for no lights that nothing drew with, 2026-11-23; 2026-10-13: "why's there a loading screen")
    if (!DEMO_LOCKED) on('m-town', () => Campaign.openLocations());
    on('m-arcade', () => Loading.run(() => Game.start(Settings.get('arcadeStart'))));
    on('m-playground', () => Loading.run(() => Game.startPlayground(0)));
    on('m-hero', () => { Player.setHero(Settings.get('hero') === 'clyde' ? 'vee' : 'clyde', true); this.refreshTitle(); }); // who you play, on the title (the user, 2026-10-12: "Why is there still a setting called play as clyde??"); V in the Playground
    on('m-coop', () => CoopUI.open());
    // the title's rows cut to seven (the user, 2026-10-14: "There's far too many I feel like", then "Sounds good"): controls is Settings'
    // second tab, How it plays its third and a row in pause (where you'd want it mid-fight), the model viewer in pause's ## dev
    on('p-howto', () => this.howto('pause'));
    on('p-moves', () => this.moves('pause'));
    on('m-howto', () => this.moves('title')); // (demo, the user 2026-12-11: "a litle 'How To' or guide in the menu to let the players know all the possible mechannics")
    on('d-moves', () => this.moves('dead'));
    on('h-back', () => this.goBack());
    $('title').addEventListener('click', () => { if ($('title').classList.contains('splash') && this.ready) this.unsplash(); });
    on('m-settings', () => this.options('settings'));
    on('p-resume', () => Game.resume());
    on('p-restart', () => Game.retry());
    on('p-options', () => this.options('settings')); // (Settings first: FB-620)
    on('p-coop', () => CoopUI.open());
    on('p-quit', () => Game.toTitle());
    on('p-pg', () => PG.active ? PG.open() : Campaign.openLocations());
    on('p-news', () => WhatsNew.open()); // (whatsnew.js, CS-232)
    on('p-watch', () => Theatre.watchLive(10)); on('p-watchfile', () => Theatre.pickFile()); // the replay theatre (theatre.js, CS-232)
    on('p-bot', () => { Bot.toggle(); Game.resume(); }); // a second player for testing co-op alone (bot.js, CS-232)
    on('p-report', () => Report.open()); // the fight in numbers (report.js, CS-232)
    on('p-mixer', () => { Mixer.open(); Game.resume(); }); // the live mixer stays over the game (mixer.js, CS-232)
    on('p-moment', () => Replay.mark()); // the fight so far, to replay exactly (replay.js, CS-232)
    on('p-try', () => { Variant.build(); this.open('try'); }); // options to switch between and pick (CS-199)
    on('p-viewer', () => Viewer.open('pause')); // the model viewer (viewer.js)
    on('d-retry', () => Game.retry());
    on('d-top', () => (Game.mode === 'arcade' ? Game.toTitle() : Game.mode === 'campaign' ? Game.toTitle() : Game.start(1)));
    on('opt-back', () => this.goBack());
    on('tab-controls', () => this.tab('controls'));
    on('tab-settings', () => this.tab('settings'));
    on('bind-reset', () => { Input.resetBinds(); this.renderBinds(); this.msg('Every binding is back to its default.'); });
    // hovering an entry selects it, so the keyboard picks up where the mouse left off
    document.addEventListener('mouseover', (e) => { const el = e.target.closest && e.target.closest('.mi, .bind:not(.fixed)'); if (el && this.cur && !this.capturing) el.focus({ preventScroll: true }); });
    window.addEventListener('contextmenu', (e) => { if (this.cur === 'options') e.preventDefault(); });
    // the selection is drawn from a class, so it shows even when the window itself isn't focused
    document.addEventListener('focusin', (e) => { for (const el of document.querySelectorAll('.focus')) el.classList.remove('focus'); if (this.cur && e.target.closest && e.target.closest('.overlay')) e.target.classList.add('focus'); });
    this.initSettings();
    this.renderBinds();
    // the title (CS-202): the solar system and the terminal, over the game; this menu stays its backend. A Playground link starts it only
    // when the title is first opened (open, below): its own GPU device and pipelines are nothing the Playground draws (2026-12-08)
    if (typeof Route !== 'undefined' && Route.playground()) this.titleLater = true; else Title.init();
    this.open('title');
  },
  setReady() {
    this.ready = true; Loading.hide(); // the boot veil lifts, and the title's cut plays
    if (Net.invited) setTimeout(() => { this.unsplash(); CoopUI.open(); Net.connectRoom(Net.invited).catch((e) => { Net.status = e.message; CoopUI.refresh(); }); CoopUI.refresh(); }, 300); // arrived by an invite link: straight in
    for (const b of document.querySelectorAll('#title .mi')) b.disabled = false;
    this.refreshTitle();
    if (this.cur === 'title') this.focusFirst();
    // (no list of what's new at launch: the user, 2026-11-26, "remove the feature of having a list of things whenever I play the game"; Pause → What's new still opens it, whatsnew.js)
    if (/viewer/.test(location.hash) && !Net.invited) setTimeout(() => { this.unsplash(); Loading.run(() => Viewer.open('title')); }, 200); // counterstance.vercel.app/#viewer: straight to the model viewer (its hero warmed behind the veil: main.js PlaceWarm)
    else Route.boot(); // #playground/3, #arcade/20 ...: straight into a mode; the agents' profile: straight to the menu (route.js)
  },
  refreshTitle() {
    const save = Campaign.clean(store.get(Campaign.SAVE, null));
    $('m-continue').hidden = !save;
    $('m-continue-s').textContent = save ? TOMBAUGH.find((d) => d.id === save.place).name + ' · checkpoint' : '';
    $('m-story').querySelector('.mi-k').textContent = 'New campaign';
    // (what the story holds today, true to a player: the old 'first playable · solo AI partner not built yet' read as a WIP that needs a
    // second player, the partner built since CS-033; the user, 2026-10-31: "I also wasnt able to test thr wip story mode in production")
    $('m-story-s').textContent = `The story · Chapters 1 to ${typeof CHAPTERS !== 'undefined' ? CHAPTERS.length : 3} · solo or with a partner`; // (from the story's own list, story.js: the fixed '1 to 3, into 4' outlived Chapters 5 to 7, the modes QA 2026-11-04)
    const sw = Settings.get('arcadeStart');
    $('m-arcade-s').textContent = `Endless waves on one rooftop${sw > 1 ? ` · from wave ${sw}` : ''}${Game.bestWave ? ` · best wave ${Game.bestWave}` : ''}`;
    const co = typeof Net !== 'undefined' && Net.connected;
    $('m-story').disabled = !this.ready; $('m-continue').disabled = !this.ready; $('m-town').disabled = !this.ready;
    if (co) {
      $('m-story-s').textContent = 'Chapter 1 · play together · both meet at area exits';
      $('m-arcade-s').textContent = Net.role === 'guest' ? 'Together · join your partner, or start a run' : 'Together · waves scale for two';
    }
    // (demo branch: the campaign and the town shown, locked; Arcade, the Playground, the hero, co-op and Settings open)
    $('m-continue').hidden = true;
    for (const id of ['m-story', 'm-town']) { $(id).disabled = true; $(id).setAttribute('aria-disabled', 'true'); $(id).style.opacity = '0.4'; $(id).querySelector('.mi-s').textContent = 'Locked in the demo'; }
    // a phone's words have no keys in them (2026-10-17: the user's wife had "a lot of trouble navigating the menu"; "Enter" and "F2" on an iPhone),
    // and the Playground says it's where the enemies are summoned
    const tch = typeof Touch !== 'undefined' && Touch.on, sel = tch ? 'Tap' : 'Enter';
    $('m-hero-s').textContent = Settings.get('hero') === 'clyde' ? `Clyde · the shotgun, his limbs parry · ${sel}: play as Vee` : `Vee · the blade · ${sel}: play as Clyde`;
    $('m-coop').querySelector('.mi-s').textContent = co ? `Connected${Partner.name ? ' with ' + titleCase(Partner.name) : ''}${tch ? '' : ' · F2'}` : tch ? 'Two devices, one room name' : 'Two computers, one room name (F2 any time)';
    $('m-playground').querySelector('.mi-s').textContent = 'Every move to try · summon any enemy';
    Title.refresh();
  },

  // ── overlays ───────────────────────────────────────────────────────────────
  open(id) {
    for (const o of this.OVERLAYS) $(o).hidden = o !== id;
    if (id === 'title' && this.titleLater && this.ready) { this.titleLater = false; Title.init(); if (!$('title').classList.contains('splash')) Title.boot('route'); } // (straight to its menu: the press-any-key is long past)
    this.cur = id; Title.visible(id === 'title');
    Input.ui = (code) => this.onUi(code);
    if (id === 'title') this.refreshTitle();
    if (id === 'pause') {
      const pg = Game.mode === 'playground', co = typeof Net !== 'undefined' && Net.connected;
      $('p-restart-k').textContent = pg ? 'Restart the station' : `Restart the run${Settings.get('arcadeStart') > 1 ? ` (wave ${Settings.get('arcadeStart')})` : ''}`;
      $('p-restart-s').textContent = co && !pg ? 'For both of you' : '';
      $('p-quit').querySelector('.mi-k').textContent = co ? 'Quit to title (still connected)' : 'Quit to title';
      $('p-pg').hidden = !pg && Game.mode !== 'campaign';
      // in the Playground, summoning second and said plainly (2026-10-17: the user's wife "couldn't figure out how to summon enemies"; it was
      // sixth, "Go to · fights · powers"); elsewhere it keeps its place
      if (pg) $('p-resume').after($('p-pg')); else $('p-coop').before($('p-pg'));
      $('p-pg').querySelector('.mi-k').textContent = PG.active ? `Summon enemies · go to a ${pg ? 'station' : 'place'}` : 'Explore Tombaugh';
      $('p-pg').querySelector('.mi-s').textContent = PG.active ? `Any enemy or hazard, a fight, Weight${typeof Touch !== 'undefined' && Touch.on ? '' : ' (Tab)'}` : 'Any station, any enemy, any hazard (Tab)';
      if (Game.mode === 'campaign') { $('p-restart-k').textContent = 'Restart from checkpoint'; $('p-restart-s').textContent = Campaign.def.name; }
    }
    UIShell.opened(id); // the menus as tools (shell.js)
    requestAnimationFrame(() => this.focusFirst());
  },
  close() {
    for (const o of this.OVERLAYS) $(o).hidden = true;
    this.cur = null; Title.visible(false); UIShell.cur = null; this.cancelCapture(); Input.ui = null;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  },
  howto(from) { this.howBack = from; this.open('howto'); }, // How it plays: from Settings' tab or pause, back to it
  moves(from) { this.movesBack = from; this.open('moves'); }, // the moves list (teach.js): from pause or the down screen back to it, from ? in play back to play
  options(tab) { this.back = this.cur; this.open('options'); this.tab(tab); },
  goBack() {
    if (this.cur === 'options') { this.cancelCapture(); this.open(this.back || 'title'); return; }
    if (this.cur === 'pause' || this.cur === 'pgmenu') { Game.resume(); return; }
    if (this.cur === 'townmenu') { this.open(Campaign.menuBack || 'title'); return; }
    if (this.cur === 'howto') { this.open(this.howBack || 'title'); return; }
    if (this.cur === 'moves') { if (this.movesBack) this.open(this.movesBack); else Game.resume(); return; }
    if (this.cur === 'tune') { this.open('pgmenu'); PG.sync(); return; }
    if (this.cur === 'try') { this.open('pause'); return; }
  },
  tab(which) {
    const c = which === 'controls';
    $('tab-controls').setAttribute('aria-selected', c); $('tab-settings').setAttribute('aria-selected', !c);
    $('pane-controls').hidden = !c; $('pane-settings').hidden = c;
    requestAnimationFrame(() => { const first = this.items()[1]; if (first) first.focus({ preventScroll: true }); });
    if (UIShell.cur === 'options' && UIShell.file !== (c ? 'keys' : 'settings')) { UIShell.file = c ? 'keys' : 'settings'; UIShell.render(); }
  },
  showDead() {
    if (Game.mode === 'arcade') { // the run is over (no retrying the wave: the score has to mean something)
      const co = typeof Net !== 'undefined' && Net.connected, sw = Settings.get('arcadeStart');
      $('d-h').textContent = co ? `You both fell on wave ${Game.wave}.` : `The run ended on wave ${Game.wave}.`;
      $('d-streak').textContent = Math.round(Arcade.score).toLocaleString('en-US'); $('d-streak').nextElementSibling.textContent = 'Score';
      $('d-wall').textContent = Game.wave; $('d-wall').nextElementSibling.textContent = 'Wave reached';
      $('d-rel').textContent = Combat.best; $('d-rel').nextElementSibling.textContent = 'Best streak';
      $('d-best').textContent = `Best score: ${Arcade.best.toLocaleString('en-US')}${Game.bestWave ? ` · furthest wave: ${Game.bestWave}` : ''}`;
      $('d-retry-k').textContent = `A new run${sw > 1 ? ` from wave ${sw}` : ''}`; $('d-retry-s').textContent = co ? 'For both of you' : '';
      $('d-top-k').textContent = 'Quit to title';
      this.open('dead'); return;
    }
    $('d-streak').nextElementSibling.textContent = 'Best streak'; $('d-wall').nextElementSibling.textContent = 'Biggest wall'; $('d-rel').nextElementSibling.textContent = 'Counters';
    $('d-h').textContent = `You fell on wave ${Game.wave}.`;
    $('d-streak').textContent = Combat.best; $('d-wall').textContent = Combat.stats.bestWall; $('d-rel').textContent = Combat.stats.releases;
    $('d-best').textContent = `Best streak ever: ${Game.bestStreak}${Game.bestWave ? ` · furthest wave: ${Game.bestWave}` : ''}`;
    $('d-retry-k').textContent = `Retry wave ${Game.wave}`;
    $('d-retry-s').textContent = '';
    $('d-top-k').textContent = 'From the top';
    if (Game.mode === 'campaign') { $('d-h').textContent = `You fell in ${Campaign.def.name}.`; $('d-retry-k').textContent = 'Retry checkpoint'; $('d-retry-s').textContent = 'Return to the start of this encounter'; $('d-top-k').textContent = 'Quit to title'; }
    this.open('dead');
  },
  syncSettings() { for (const f of this.syncers || []) f(); }, // after a preset (the touch scheme) changes several at once

  // ── navigation ─────────────────────────────────────────────────────────────
  items() {
    const root = $(this.cur); if (!root) return [];
    return [...root.querySelectorAll('.mi, .tabs button, .bind:not(.fixed), #bind-reset, #opt-back, input')].filter((el) => !el.disabled && el.offsetParent !== null);
  },
  focusFirst() { const it = this.items(); if (it.length) it[0].focus({ preventScroll: true }); },
  move(d) {
    const it = this.items(); if (!it.length) return;
    let i = it.indexOf(document.activeElement);
    // in the bindings table, up/down stays in the column you're in
    const a = document.activeElement;
    if (a && a.classList.contains('bind')) {
      const col = a.dataset.dev, rows = it.filter((el) => el.classList.contains('bind') && el.dataset.dev === col);
      const j = rows.indexOf(a) + d;
      if (j >= 0 && j < rows.length) { rows[j].focus(); rows[j].scrollIntoView({ block: 'nearest' }); return; }
    }
    i = i < 0 ? 0 : clamp(i + d, 0, it.length - 1);
    it[i].focus(); it[i].scrollIntoView({ block: 'nearest' });
  },
  side(d) {
    const a = document.activeElement;
    if (!a) return false;
    if (a.type === 'range') { if (Input.lastDevice === 'pad') { a.value = +a.value + d * +a.step; a.dispatchEvent(new Event('input')); } return Input.lastDevice === 'pad'; }
    if (a.getAttribute('role') === 'tab') { this.tab(d > 0 ? 'settings' : 'controls'); return true; }
    if (a.classList.contains('bind')) {
      const row = a.closest('tr'), other = row && row.querySelector(`.bind:not(.fixed)[data-dev="${a.dataset.dev === 'kb' ? 'pad' : 'kb'}"]`);
      if (other) other.focus();
      return true;
    }
    return false;
  },
  // The splash: the logo, and "press any key". The first key (or click, or button) draws the blade and
  // opens the menu; it's also the gesture that lets the browser start the sound.
  unsplash(how) {
    const t = $('title'); if (!t.classList.contains('splash')) return;
    t.classList.remove('splash'); Sound.init(); if (Title.on) Title.boot(how); else if (how !== 'route') Sound.titleCut(); // the new title brings its own score (CS-202)
    if (Touch.on) Touch.fullscreen(); // the first tap on a phone: full screen, sideways
    requestAnimationFrame(() => this.focusFirst());
  },
  onUi(code) {
    if (!this.ready && this.cur === 'title') return false;
    if (this.cur === 'title' && Title.on) return Title.ui(code); // the terminal takes the keys and the pad
    if (UIShell.key(this.cur, code)) return true; // so do the menus' tools (shell.js)
    if (this.cur === 'title' && $('title').classList.contains('splash')) { if (!code.startsWith('Arrow')) this.unsplash(); return true; }
    if (this.capturing) { if (code === 'pad:9') { this.cancelCapture(); this.msg('Cancelled.'); } return true; }
    const up = code === 'ArrowUp' || code === 'pad:12', down = code === 'ArrowDown' || code === 'pad:13';
    const left = code === 'ArrowLeft' || code === 'pad:14', right = code === 'ArrowRight' || code === 'pad:15';
    if (up || down) { this.move(up ? -1 : 1); return true; }
    if (left || right) return this.side(left ? -1 : 1);
    if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space' || code === 'pad:0') {
      const a = document.activeElement;
      if (!a || !$(this.cur).contains(a)) { this.focusFirst(); return true; }
      if (a.type === 'checkbox') { a.checked = !a.checked; a.dispatchEvent(new Event('change')); return true; }
      if (a.type === 'range') return false;
      a.click(); return true;
    }
    if (code === 'Escape' || code === 'pad:1') { this.goBack(); return true; }
    if (code === 'pad:9' && this.cur === 'pause') { Game.resume(); return true; }
    return false;
  },

  // ── controls ───────────────────────────────────────────────────────────────
  renderBinds() {
    const body = $('binds-body'); body.textContent = '';
    let grp = null;
    for (const [a, label, g] of ACTIONS) {
      if (g !== grp) { grp = g; const tr = document.createElement('tr'); tr.className = 'grp'; tr.innerHTML = `<td colspan="3">${g}</td>`; body.appendChild(tr); }
      const tr = document.createElement('tr');
      const name = document.createElement('td'); name.textContent = label; tr.appendChild(name);
      for (const dev of ['kb', 'pad']) {
        const td = document.createElement('td'), b = document.createElement('button');
        b.type = 'button'; b.className = 'bind'; b.dataset.action = a; b.dataset.dev = dev;
        const fixed = dev === 'pad' && ['fwd', 'back', 'left', 'right', 'camL', 'camR'].includes(a);
        if (fixed) { b.classList.add('fixed'); b.textContent = ['camL', 'camR'].includes(a) ? 'Right stick' : 'Left stick'; b.tabIndex = -1; }
        else { b.textContent = Input.label(a, dev); b.setAttribute('aria-label', `${label}, ${dev === 'kb' ? 'keyboard' : 'gamepad'}: ${b.textContent}. Select to change.`); b.addEventListener('click', (e) => { e.stopPropagation(); if (performance.now() < this.swallowUntil) return; this.startCapture(b); }); }
        td.appendChild(b); tr.appendChild(td);
      }
      body.appendChild(tr);
    }
  },
  msg(t, warn = false) { const m = $('bind-msg'); m.textContent = t; m.classList.toggle('warn', warn); },
  startCapture(btn) {
    this.cancelCapture();
    const a = btn.dataset.action, dev = btn.dataset.dev, label = ACTIONS.find((q) => q[0] === a)[1];
    this.capturing = btn; btn.classList.add('wait'); btn.textContent = dev === 'kb' ? 'Press a key…' : 'Press a button…';
    this.msg(dev === 'kb' ? `${label}: press a key or mouse button. Esc cancels.` : `${label}: press a pad button. Esc or the Menu button cancels.`);
    const arm = () => {
      Input.capture = (code) => {
        const isPad = typeof code === 'number';
        if (code === 'Escape' || code === PAD_BACK && dev === 'kb') { this.cancelCapture(); this.msg('Cancelled.'); return; }
        if ((dev === 'kb') === isPad) { arm(); return; } // wrong device: keep waiting
        if (typeof code === 'string' && code.startsWith('Mouse')) this.swallowUntil = performance.now() + 250;
        const swapped = Input.bind(dev, a, code);
        this.capturing = null; this.renderBinds();
        const again = document.querySelector(`.bind[data-action="${a}"][data-dev="${dev}"]`); if (again) again.focus();
        this.msg(swapped ? `${label} is now ${Input.label(a, dev)}. ${ACTIONS.find((q) => q[0] === swapped)[1]} took its old binding (${Input.label(swapped, dev)}).` : `${label} is now ${Input.label(a, dev)}.`, !!swapped);
        Sound.ui();
      };
    };
    arm();
  },
  cancelCapture() {
    Input.capture = null;
    if (this.capturing) { const b = this.capturing; this.capturing = null; b.classList.remove('wait'); b.textContent = Input.label(b.dataset.action, b.dataset.dev); }
  },

  // ── settings ───────────────────────────────────────────────────────────────
  initSettings() {
    this.syncers = [];
    const range = (id, key, fmt, apply) => {
      const el = $('s-' + id), o = $('o-' + id); el.dataset.key = key; // (the settings screen marks what differs from its default: shell.js)
      el.value = Settings.get(key); o.textContent = fmt(+el.value);
      this.syncers.push(() => { el.value = Settings.get(key); o.textContent = fmt(+el.value); });
      el.addEventListener('input', () => { const v = +el.value; o.textContent = fmt(v); if (apply) apply(v); else Settings.set(key, v); });
    };
    const check = (id, key) => { const el = $('s-' + id); el.dataset.key = key; el.checked = !!Settings.get(key); el.addEventListener('change', () => Settings.set(key, el.checked)); this.syncers.push(() => { el.checked = !!Settings.get(key); }); };
    range('sens', 'sens', (v) => `×${v.toFixed(2)}`);
    const pct = (v) => (v <= 0 ? 'OFF' : `${Math.round(v * 100)}%`);
    range('flash', 'flashes', pct); range('motion', 'motionFx', pct); range('trail', 'trailStreak', pct); range('stop', 'hitstop', pct); range('grade', 'grade', pct); range('pglow', 'parryGlow', (v) => ['Swell', 'Steady', 'Tight'][v] || 'Swell'); range('pdv', 'parryDarkVee', (v) => (v <= 0 ? 'none' : `${Math.round(v * 100)}%`)); range('pdc', 'parryDarkClyde', (v) => (v <= 0 ? 'none' : `${Math.round(v * 100)}%`)); range('grain', 'grain', pct);
    range('hud', 'hudScale', (v) => `${Math.round(v * 100)}%`); range('hudback', 'hudBack', (v) => `${Math.round(v * 100)}%`); check('ghosts', 'lensGhosts'); range('capsize', 'capSize', (v) => `${Math.round(v * 100)}%`); range('capback', 'capBack', (v) => (v <= 0 ? 'NONE' : `${Math.round(v * 100)}%`)); range('captime', 'capTime', (v) => `×${v.toFixed(1)}`); range('dmgs', 'dmgSize', (v) => `${Math.round(v * 100)}%`);
    check('huddmg', 'hudDamage'); check('hudbeat', 'hudBeat'); check('hudclear', 'hudClear'); check('uisnd', 'uiSounds'); // the implant's life (hudlife.js, uisound.js)
    check('ink', 'inkFrames'); range('inkstyle', 'inkStyle', (v) => ['Classic', 'Cut-in'][v] || 'Classic'); check('finale', 'killFinale'); check('strainfx', 'strainFx'); range('beatfist', 'beatFist', pct); range('beatflare', 'beatFlare', pct); range('bossfx', 'bossFx', pct); range('beatcatch', 'beatCatch', pct); range('scars', 'scars', pct); range('bcloud', 'blastCloud', pct); range('scarseam', 'scarSeam', pct); range('impactdust', 'impactDust', pct); check('comiceyes', 'comicEyes'); check('speckle', 'speckle'); check('perfhud', 'perfHud'); check('skipintro', 'skipIntro'); check('newsl', 'newsAtLaunch'); check('silent', 'silentMutes'); check('muteaway', 'muteAway'); check('bake', 'bakeSfx'); check('bow', 'bowstring'); check('clubmusic', 'clubMusic'); check('mix', 'soundMix'); range('sspace', 'sfxSpace', pct); range('beamshafts', 'beamShafts', pct); range('bodies', 'bodies', (v) => String(Math.round(v))); check('brk', 'breakables'); range('townlight', 'townLight', pct); range('townglow', 'townGlow', pct); check('townmotion', 'townMotion'); check('townlife', 'townLife'); range('townnight', 'townNight', pct); range('townwet', 'townWet', pct); range('townfloor', 'townFloor', pct); range('townedges', 'townEdges', pct); range('townhaze', 'townHaze', pct); range('townshade', 'townShade', pct); range('heart', 'heart', pct); range('townfx', 'townDestructionFx', pct); range('rubble', 'rubble', (v) => String(Math.round(v))); range('decals', 'decals', pct); range('bodymarks', 'bodyMarks', pct); check('pnum', 'playerNumbers'); check('hints', 'hints');
    range('astart', 'arcadeStart', (v) => `WAVE ${v}${v % 5 === 0 ? ' · BOSS' : ''}`, (v) => { Settings.set('arcadeStart', v); this.refreshTitle(); });
    range('acount', 'arcadeCount', (v) => ['FEWER', 'NORMAL', 'MORE'][v]);
    range('haz', 'hazards', (v) => ['OFF', 'CALM', 'NORMAL', 'WILD'][v]);
    check('oath', 'oath'); // a downed body parries for the other (oath.js)
    check('blood', 'blood'); // the blood, the impact system's stain kind
    check('partner', 'partner'); // the solo campaign's partner (bot.js)
    check('arcade6', 'arcade6'); // the arcade for six: more seats in the co-op panel (seats.js; live since 2026-10-29)
    check('synergy', 'coopSynergy'); // co-op synergy without time: handoffs, cover, the chain, one target (synergy.js; localhost)
    const tApply = () => Touch.apply();
    range('tmode', 'touchMode', (v) => ['AUTO', 'ON', 'OFF'][v], (v) => { Settings.set('touchMode', v); tApply(); });
    check('tvibe', 'tVibe');
    range('tsize', 'tSize', (v) => `${Math.round(v * 100)}%`, (v) => { Settings.set('tSize', v); tApply(); });
    range('topa', 'tOpacity', (v) => `${Math.round(v * 100)}%`, (v) => { Settings.set('tOpacity', v); tApply(); });
    range('tlook', 'tLook', (v) => `×${v.toFixed(2)}`);
    // the graphics settings (gfx.js, CS-139): a preset, then every knob by hand (moving one makes the preset Custom)
    range('gpreset', 'gfxPreset', (v) => ['LOW', 'MEDIUM', 'HIGH', 'ULTRA', 'CUSTOM'][v] || 'CUSTOM', (v) => { if (v < 4) Gfx.applyPreset(v); else Settings.set('gfxPreset', 4); });
    range('resh', 'resH', (v) => RES_NAMES[v] + (RES_H[v] && RES_H[v] > (window.innerHeight || 0) * (window.devicePixelRatio || 1) ? ' (SCREEN)' : ''), (v) => { Settings.set('resH', v); Settings.set('resHHand', 1); Gfx.applyRes(); }); // (resHHand: set by hand, a newer detection leaves it, gfx.js)
    check('dynres', 'dynRes'); range('fpscap', 'fpsCap', (v) => (FPS_CAPS[v] ? `${FPS_CAPS[v]} FPS` : 'OFF'));
    { // anti-aliasing: Off / 4x where the frame is WebGPU's (it has no 2x), Off / 2x / 4x on WebGL 2 (gfx.js aaSteps)
      const el = $('s-aa'), o = $('o-aa'), two = () => Gfx.aaSteps() === 2; el.dataset.key = 'aa';
      const show = () => { const a = Settings.get('aa'); el.max = two() ? 1 : 2; el.value = two() ? (a > 0 ? 1 : 0) : a; o.textContent = two() ? (a > 0 ? 'MSAA 4×' : 'OFF') : ['OFF', 'MSAA 2×', 'MSAA 4×'][a]; };
      show(); this.syncers.push(show); el.addEventListener('input', () => { const v = +el.value; Settings.set('aa', two() ? (v ? 2 : 0) : v); show(); });
    }
    range('bloomq', 'bloomQ', (v) => ['OFF', 'HALF RES', 'FULL RES'][v]);
    range('vol', 'volume', (v) => `${Math.round(v * 100)}%`, (v) => Sound.setVolume(v));
    range('shake', 'shake', pct);
    range('rain', 'rain', (v) => (v <= 0 ? 'OFF' : `${Math.round(v * 100)}%`), (v) => { Settings.set('rain', v); Sound.setAmbience(v); });
    range('ambience', 'ambience', (v) => (v <= 0 ? 'OFF' : `${Math.round(v * 100)}%`), (v) => { Settings.set('ambience', v); Sound.setAmbienceLevel(v); }); // every place's bed (audio.js Ambience)
    range('fov', 'fov', (v) => `${Math.round(v)}°`);
    range('camd', 'camDist', (v) => `×${v.toFixed(2)}`);
    check('duel', 'duelView'); check('soft', 'softLock'); check('softdark', 'softDark'); range('clublights', 'clubLights', pct); check('holdpress', 'holdPress'); range('tellsize', 'tellSize', (v) => `${Math.round(v * 100)}%`); range('tellshape', 'tellShape', (v) => ['Classic', 'Clear', 'Every shape'][v] || 'Clear'); check('cine', 'cinematic'); check('clothsim', 'clothSim'); { const b = $('s-burn'); b.checked = Gfx.burnOn(); b.addEventListener('change', () => { Settings.set('shaderBurn', b.checked); Gfx.burnLabel(); if (b.checked && Game.state === 'title') Gfx.burn().catch((e) => console.error('shader burn', e)); }); this.syncers.push(() => { b.checked = Gfx.burnOn(); Gfx.burnLabel(); }); } // (the shader burn: on unless switched off)
    check('workers', 'workers'); // (it sat after the comment above until 2026-10-14, so it never ran)
    range('pvol', 'partnerVol', (v) => (v <= 0 ? 'OFF' : `${Math.round(v * 100)}%`));
    check('inv', 'invertY'); check('one', 'oneHit'); check('dmg', 'dmgNumbers');
    check('ff', 'friendlyFire'); $('s-ff').addEventListener('change', () => CoopUI.syncFF());
  },
};
// The loading veil (the user, 2026-09-26: on a phone "sometimes the app is obv loading but it looks frozen").
// Building a level and compiling its shaders holds the page for a moment; the veil is up first, and its bar
// is a compositor animation, so it keeps moving while the page is busy.
const Loading = {
  el() { return document.getElementById('loadveil'); },
  show(text = 'Loading') { const v = this.el(); if (!v) return; clearTimeout(this.hT); this.parts = []; this.shown = 0; if (this.fill) this.fill.style.width = '0'; document.getElementById('lv-t').textContent = text; v.hidden = false; v.classList.remove('gone'); },
  hide() { const v = this.el(); document.body.classList.remove('loading'); if (this.parts.length) { for (const p of this.parts) p.k = 1; this.tell(); } this.parts = []; this.shown = 0; if (!v || v.hidden) return; v.classList.add('gone'); clearTimeout(this.hT); this.hT = setTimeout(() => { v.hidden = true; if (this.fill) this.fill.style.width = '0'; }, 380); },
  // The page's opening is one loading screen (the user, 2026-11-23: "There's two loaders when u open to game, there should be one, and it
  // should account for all shaders and loading segments, ... once the initial loading is done the user shouldn't have to worry about massive
  // freezes"). Each part of the opening's preparing (the fonts, the title's maps and pipelines, the fall, the shader burn: main.js orders
  // them) takes a share by its weight and reports its own 0 to 1; the veil shows their sum as one percentage and a bar that fills, never
  // going back. main.js lifts it (Menu.setReady) when every part is done.
  parts: [], shown: 0,
  part(name, w = 1) { const p = { name, w, k: 0 }; this.parts.push(p); this.tell(); return (k) => { p.k = Math.max(p.k, Math.min(1, +k || 0)); this.tell(); }; },
  tell() {
    if (!this.parts.length) return; let W = 0, K = 0; for (const p of this.parts) { W += p.w; K += p.w * p.k; }
    const k = Math.max(this.shown, K / W); this.shown = k; const t = document.getElementById('lv-t'); if (t) t.textContent = 'loading ' + Math.floor(k * 100) + '%';
    if (!this.fill) { const b = document.querySelector('#loadveil .lv-bar'); if (!b) return; this.fill = document.createElement('div'); this.fill.style.cssText = 'position:absolute;left:0;top:0;height:1px;width:0;background:rgba(242,241,236,0.55);transition:width 0.25s linear'; b.appendChild(this.fill); }
    this.fill.style.width = (k * 100).toFixed(1) + '%';
  },
  busy: false,
  // the veil, a beat for it to paint, any background shader burn stopped and drained, pre (the fall's rehearsal, for the story), the work
  // with the game held and the place's pipelines made behind the veil (main.js PlaceWarm: 2026-12-09, the place picked is the one warmed;
  // R.renderer.compile here did nothing on WebGPU, js/webgpu/boot.js), then away
  run(fn, text, pre) {
    this.busy = true;
    this.show(text);
    const stop = typeof Gfx !== 'undefined' && Gfx.stopBurn ? Gfx.stopBurn().catch(() => {}) : Promise.resolve();
    setTimeout(async () => {
      try {
        await Promise.race([stop, new Promise((r) => setTimeout(r, 1500))]);
        if (pre) try { await pre(this.part('fall', 2)); } catch (e) { console.error('loading', e); }
        const warm = this.part('shaders', 3);
        if (typeof PlaceWarm !== 'undefined') await PlaceWarm.run(fn, warm); else fn();
      } catch (e) { console.error('loading', e); }
      finally { this.busy = false; setTimeout(() => this.hide(), 120); }
    }, 50);
  },
};
function titleCase(s) { return s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()); }
