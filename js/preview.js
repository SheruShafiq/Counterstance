'use strict';
// ─── Counterstance · the settings, shown as they are (CS-139, FB-691) ───────────────────────────────────────────────────────────────────────
// The user, 2026-10-13: "There's an image and it takes real time effects of your settings, the picture selected to show per setting must be
// tailor made for that setting to give user the best understanding what that setting does. I keep asking you, please do proper research into
// the last of us's remake settings on PC"; and of the A|B wipe that was there: "it's not supposed to A|B, there's no A to compare to"; "I wish
// it was next to each setting not above it". Researched (RESEARCH "Settings that show what they do"): The Last of Us Part I on PC shows a
// comparison picture on the right of the list for the option you're on, with its description; Ghost of Tsushima shows the change live in the
// scene behind the menu; Resident Evil 2 a picture and a cost per setting; Digital Foundry asks for "visually responsive graphical options".
// So: beside the list, a window into the game itself (a hole cut in the menu, js/shell.js), the camera placed for the setting you're on and
// the moment it changes staged in a loop (a parry for the darkness, a cut landing for the damage numbers, the lamp in the rain), all drawn by
// the game's own renderer with every setting as it is: a change shows the moment it's made. The HUD's rows draw the HUD itself, as it would
// stand on a screen of the window's size; the ones you hear or that change how it runs say so in words, and the sound ones play a sound.
// Never in co-op (the world there isn't paused for a menu); nothing it does reaches the fight: no enemy spawned, the dice put back.
const PV_SHOT = { // the camera round the hero: a (radians off the way they face), d (m), h (m), the look's height, the lens added (degrees)
  hero: { a: 0.6, d: 3.4, h: 1.55, lh: 1.15, fov: -8 }, close: { a: 0.45, d: 2.0, h: 1.6, lh: 1.4, fov: -14 }, wide: { a: 0.95, d: 9, h: 3.6, lh: 1.3, fov: 4 },
  low: { a: 0.7, d: 3.0, h: 0.5, lh: 0.35, fov: -4 }, sky: { a: 0.8, d: 4.2, h: 1.1, lh: 3.4, fov: 6 },
};
// [shot ('play': the game's own camera), what happens (every `every` s), what you're looking at]
const PV_ROWS = {
  's-fov': ['play', null, 'The game\'s own camera, behind you: the field of view as you play.'],
  's-camd': ['play', null, 'The game\'s own camera: how far behind you it sits.'],
  's-duel': ['play', null, 'Locked on: the two of you seen from the side, both in frame.'],
  's-cine': ['hero', 'parry', 'A parry, framed: cinematic cameras compose the big moments.'],
  's-shake': ['hero', 'hit', 'A hit landing: how hard the camera shakes with it.'],
  's-tellsize': ['hero', 'parry', 'A blow coming: the glint before it lands.'],
  's-tellshape': ['hero', 'parry', 'A blow coming: its tell as a shape.'],
  's-flash': ['hero', 'parry', 'A parry: the flashes over the whole screen.'],
  's-ink': ['hero', 'heavy', 'A heavy parry: the ink frame, a held drawing in black and paper.'],
  's-finale': ['hero', 'hit', 'A cut landing: the last kill of a fight gets its finale.'],
  's-strainfx': ['hero', 'strain', 'A charge past its ceiling: the body labouring, the air bending round it.'],
  's-beatfist': [null, null, 'A charge held to its full: the light closes on your hand and the fist burns until you let go.'],
  's-beatflare': [null, null, 'A Counter\'s charge: the world drops, a pillar falls on you, and fire stands round your outline.'],
  's-beatcatch': ['hero', 'catch', 'A heavy parry on a streak: the body holds the glow, sparks drifting off it.'],
  's-speckle': ['hero', 'heavy', 'A heavy parry: the ink frame\'s speckle.'],
  's-brk': ['wide', null, 'The props and the walls round you, the ones that break.'],
  's-townlight': ['wide', null, 'The town round you: how much of it you can see at night.'],
  's-townglow': ['wide', null, 'The town\'s windows, and the light they throw back.'],
  's-townfx': ['low', 'crack', 'The roof under a blow: dust and chips as it breaks.'],
  's-rubble': ['low', null, 'What a fight leaves on the roof.'],
  's-bodies': ['low', null, 'The fallen, left where they fell.'],
  's-beamshafts': ['hero', 'shafts', 'A flash in the dark: the light shafts it throws.'],
  's-bodymarks': ['close', null, 'Up close: the lines on the hero\'s body.'],
  's-decals': ['low', 'crack', 'The roof under a blow: the marks it keeps.'],
  's-motion': ['hero', 'hit', 'A big hit: the zoom blur and the colour split.'],
  's-pglow': ['hero', 'parry', 'A parry: the world going dark round it.'],
  's-pdv': ['hero', 'parry', 'Vee\'s parry: how dark the world goes.', 'vee'],
  's-pdc': ['hero', 'parry', 'Clyde\'s parry: how dark the world goes.', 'clyde'],
  's-grade': ['wide', null, 'The whole image: the colour grade over everything.'],
  's-grain': ['hero', null, 'The image up close: the film grain over it.'],
  's-stop': ['hero', 'hit', 'A hit landing: the beat the world holds on it.'],
  's-hud': ['hud', 'hud', 'The HUD as it stands on a screen this size.'],
  's-hudback': ['hud', 'hud', 'The glass behind the panels.'],
  's-ghosts': ['hud', 'hud', 'The red and cyan ghosts on the words.'],
  's-dmg': ['hero', 'hit', 'A cut landing: its damage number.'],
  's-dmgs': ['hero', 'hit', 'A cut landing: how big its number is.'],
  's-pnum': ['hud', 'hurt', 'A blow taken: the number over you.'],
  's-huddmg': ['hud', 'hurt', 'Hurt: the HUD breaking up with you.'],
  's-hudbeat': ['hud', 'hud', 'The HUD breathing with the fight\'s beat.'],
  's-hudclear': ['hud', 'hud', 'The HUD: a Counter clears it from the screen.'],
  's-hints': ['hud', 'hud', 'The HUD with its control hints.'],
  's-rain': ['sky', 'listen', 'The rain against a lamp, and the wind you hear.'],
  's-vol': [null, 'listen', 'Everything you hear: a parry plays so you can set it.'],
  's-sspace': [null, 'listen', 'The room a sound is in: a parry plays so you hear its echo.'],
  's-pvol': [null, null, 'Your partner\'s sounds in co-op, against your own.'],
  's-resh': ['wide', null, 'The whole image: how many pixels it\'s drawn with.'],
  's-gpreset': ['wide', null, 'The whole image: every graphics setting at once.'],
  's-aa': ['close', null, 'Edges up close: antialiasing smooths their stairs.'],
  's-bloomq': ['sky', null, 'Bright lights in the dark: the glow round them.'],
  's-clothsim': ['close', 'turn', 'The hero turning: the cloth swinging with them.'],
};
const PV_WORDS = { // the rows you hear or that change how it runs: what they do, in words
  's-sens': 'How far the view turns for a move of the mouse or the stick.', 's-inv': 'Up on the mouse or the stick looks down.',
  's-soft': 'Cuts and shots turn toward the nearest enemy in front of you.', 's-newsl': 'Opens What\'s new when the game starts.',
  's-skipintro': 'Starts at the menu, past the solar system.', 's-uisnd': 'The sounds of the menus and the implant.',
  's-silent': 'On an iPhone: the silent switch mutes the game (and lets other apps\' music play under it).', 's-muteaway': 'Silent while another window has the focus.',
  's-astart': 'The Arcade\'s first wave.', 's-acount': 'How many come at once in the Arcade.', 's-haz': 'Lightning, beams and falling things in the Arcade.',
  's-one': 'Enemies die to a single cut.', 's-tmode': 'The touch controls: on a phone by itself, or always, or never.', 's-tvibe': 'Android phones buzz on a parry and a hit.',
  's-tsize': 'The touch buttons\' size.', 's-topa': 'How solid the touch buttons are.', 's-tlook': 'How fast a drag turns the view on a phone.',
  's-dynres': 'Drops the resolution by itself when the frame rate falls.', 's-fpscap': 'Never draws more frames a second than this.',
  's-workers': 'The cloth and the bodies worked out on your processor\'s other cores.', 's-burn': 'Compiles every look at launch, so nothing hitches the first time it appears.',
  's-bake': 'Sounds made once and kept, so a storm of shots doesn\'t choke the sound.', 's-perfhud': 'The frame rate and its timings in a corner.', 's-ff': 'In co-op, your hits can hurt your partner.',
  's-tvee': 'Which phone controls Vee plays with.', 's-tclyde': 'Which phone controls Clyde plays with.', 's-tstick': 'The phone\'s stick: where your thumb lands, or where you put it.',
  's-ttrav': 'On a phone: walk into a wall and you climb it.', 's-tedit': 'Drag the touch buttons where your thumbs want them.',
};
const Preview = {
  on: false, id: null, t: 0, next: 0, win: null, host: null, dice: 0, saved: null, fake: null, pvc: null,
  // the settings screen asks for it (shell.js), with the window it shows through and the row you're on
  show(host, win, id) {
    if (typeof Net !== 'undefined' && Net.connected) return this.words(win, id, 'Shown live outside co-op (there the world doesn\'t stop for a menu).');
    const live = Game.state === 'paused' || Game.state === 'title';
    if (!live) return this.words(win, id);
    if (typeof PlaceWarm !== 'undefined' && !PlaceWarm.isWarm()) { // (the world behind the title, never drawn yet: warmed first, its words meanwhile: main.js PlaceWarm.key)
      const pending = this.pending = [host, win, id];
      PlaceWarm.warmNow().then(() => { if (this.pending === pending && document.body.contains(win) && PlaceWarm.isWarm()) { this.pending = null; this.show(...pending); } });
      return this.words(win, id, 'The live view is being prepared.');
    }
    this.pending = null;
    this.host = host; this.win = win;
    if (!this.on) this.start();
    if (id !== this.id) { this.id = id; this.t = 0; this.next = 0.35; this.cut = (this.cut || 0) + 1; }
    const row = PV_ROWS[id];
    const cap = win.parentElement && win.parentElement.querySelector('.st-pv-t');
    if (cap) cap.textContent = row ? row[2] : PV_WORDS[id] || '';
    win.classList.toggle('words', !row || !row[0]);
    if (!row || !row[0]) { const w = win.querySelector('.st-pv-w'); if (w) w.textContent = PV_WORDS[id] || (row ? row[2] : ''); }
    this.hole();
  },
  words(win, id, extra) { // no window into the game: the words alone
    if (this.on) this.stop(); const row = PV_ROWS[id]; win.classList.add('words');
    const w = win.querySelector('.st-pv-w'); if (w) w.textContent = (PV_WORDS[id] || (row ? row[2] : '')) + (extra ? ' ' + extra : '');
  },
  start() {
    this.on = true; this.saved = { cine: Cam.cine, hero: Player.hero, mute: Sound.muted }; this.dice = Sim.s;
    this.fake = { center: [0, 0, 0], scale: 1, numT: null, alive: true };
    addEventListener('resize', this.onResize || (this.onResize = () => this.hole()));
  },
  stop() {
    if (!this.on) return; this.on = false; const S = this.saved || {};
    Cam.cine = S.cine || null; R.camera.clearViewOffset(); if (S.hero && Player.hero !== S.hero) Player.setHero(S.hero, true);
    if (Sound.muted !== S.mute) Sound.setMuted(!!S.mute); Sim.s = this.dice; // (the dice as they were: a replay of this fight stays exact)
    if (this.host) { this.host.style.clipPath = ''; this.host.classList.remove('pv-live'); } if (this.pvc) this.pvc.remove(); this.pvc = null;
    FX.blackout(0); if (HUD.notes) HUD.notes.length = 0; this.id = null; this.win = null; this.host = null;
  },
  // the window: a hole cut in the menu's dark (its own panel and the overlay round it), so the game drawn behind shows through it
  hole() {
    const h = this.host, w = this.win; if (!h || !w || w.classList.contains('words')) { if (h) { h.style.clipPath = ''; h.classList.remove('pv-live'); } return; }
    const a = h.getBoundingClientRect(), b = w.getBoundingClientRect(), x0 = b.left - a.left, y0 = b.top - a.top, x1 = x0 + b.width, y1 = y0 + b.height;
    h.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${x0}px ${y0}px, ${x1}px ${y0}px, ${x1}px ${y1}px, ${x0}px ${y1}px, ${x0}px ${y0}px)`;
    h.classList.add('pv-live'); this.rect = b;
  },
  // every frame while it's on (game.js, before the draw): the shot, the moment staged, the world breathing round it
  tick(dt) {
    const host = this.host, row = PV_ROWS[this.id];
    if (!host || host.hidden || !document.body.contains(host) || !(Game.state === 'paused' || Game.state === 'title')) return this.stop();
    if (!row || !row[0]) return;
    const P = Player; this.t += dt;
    if (row[3] && P.hero !== row[3]) Player.setHero(row[3], true); else if (!row[3] && this.saved && P.hero !== this.saved.hero) Player.setHero(this.saved.hero, true);
    const listen = row[1] === 'listen'; if (Sound.muted !== !listen && !(this.saved && this.saved.mute)) Sound.setMuted(!listen); // (quiet, except the rows you hear)
    // the shot: round the hero, aimed so they sit in the middle of the window, not of the screen
    const b = this.rect || this.win.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    if (row[0] === 'play') { Cam.cine = null; } else {
      const s = PV_SHOT[row[0] === 'hud' ? 'hero' : row[0]], f = P.yaw + s.a, V3c = THREE.Vector3, zk = clamp(H / Math.max(80, b.height), 1, 3) * 0.8, d = s.d * zk; // (framed for the window, not the screen: back as far as the window is smaller)
      Cam.cine = { menu: true, k: 8, cut: 'pv' + this.cut, fovAdd: s.fov, pos: new V3c(P.x + Math.sin(f) * d, P.y + s.lh + (s.h - s.lh) * zk, P.z + Math.cos(f) * d), look: new V3c(P.x, P.y + s.lh, P.z) };
    }
    Cam.update(dt, null); R.camera.setViewOffset(W, H, W / 2 - (b.left + b.width / 2), H / 2 - (b.top + b.height / 2), W, H);
    if (Game.state === 'paused') { P.animate(dt); World.update(dt, World.storm); FX.update(dt); } FX.realTick(dt); HUD.update(dt); // (the title's own idle already moves the world, the effects and the hero)
    if (row[1] && this.t >= this.next) { this.next = this.t + (row[1] === 'listen' ? 2.4 : row[1] === 'turn' ? 99 : 1.9); this.stage(row[1]); }
    if (row[1] === 'turn') P.yaw += dt * 2.2 * Math.sin(this.t * 1.3);
    if (row[0] === 'hud') this.hud(b);
    else if (this.pvc) this.pvc.style.display = 'none';
  },
  // what happens in the shot (the game's own effects, so each setting shows exactly what it does to them)
  stage(k) {
    const P = Player, fy = Math.sin(P.yaw), fz = Math.cos(P.yaw), x = P.x + fy * 0.75, y = P.y + 1.3, z = P.z + fz * 0.75, s0 = Sim.s;
    try {
      if (k === 'parry' || k === 'heavy' || k === 'listen') { const w = k === 'heavy' ? 'heavy' : 'light'; Deflect.fx({ kind: 'melee', weight: w, x, y, z, fx: x + fy * 1.2, fy: y + 0.2, fz: z + fz * 1.2 }, w); }
      else if (k === 'hit' || k === 'hurt') {
        const e = this.fake, tx = P.x + fy * 1.9, tz = P.z + fz * 1.9; e.center[0] = tx; e.center[1] = P.y + 1.1; e.center[2] = tz;
        if (k === 'hit') { dmgNumber(e, 20 + Math.round(crand(0, 40)), 'slash', false, null); Time.freeze(0.06); Cam.addTrauma(0.35); FX.zoomBlur(tx, P.y + 1.1, tz, 0.3); FX.chroma = Math.max(FX.chroma, 0.9); FX.burst(tx, P.y + 1.1, tz, 14, { dir: [fy, 0.3, fz], spread: 0.6, speed: [3, 9], colors: ['#ffffff', COL.gold], life: [0.1, 0.3] }); FX.slashLine(tx - fz * 0.8, P.y + 1.6, tz + fy * 0.8, tx + fz * 0.8, P.y + 0.6, tz - fy * 0.8, { color: '#ffffff', width: 0.06, life: 0.15 }); }
        else { HUD.anim.hurtT = 1; HUD.anim.shake = 0.8; FX.redFlash = Math.max(FX.redFlash, 0.6); Cam.addTrauma(0.4); if (Settings.get('playerNums') !== false) FX.text(P.x, P.y + 2.3, P.z, String(12 + Math.round(crand(0, 18))), { size: 22, color: '#ff4a5a', life: 1, num: true }); }
      }
      else if (k === 'shafts') { FX.blackout(0.4); FX.shafts(x, y, z, 1.2, '#fff2dc'); FX.keyLight(x, y, z, 1.4, '#fff2dc'); }
      else if (k === 'catch') Beat.fire('catch', P, { x: P.x, y: P.y + 1.2, z: P.z }); // (the Catch's afterglow alone, beatfx.js)
      else if (k === 'strain') { FX.ring(P.x, P.y + 0.05, P.z, 0.3, 2.4, { color: COL.gold, life: 0.4, thick: 0.08, ground: true }); FX.zoomBlur(P.x, P.y + 1, P.z, 0.2); }
      else if (k === 'crack') { const cx = P.x + fy * 2.2, cz = P.z + fz * 2.2; if (P.groundCracks) P.groundCracks(cx, P.y, cz, 6, 2.2, { color: COL.gold, width: 0.05 }); FX.dust(cx, P.y, cz, 14, { speed: 4 }); FX.chips && FX.chips(cx, P.y, cz, { dir: [0, 1, 0], n: 10, speed: [2, 7], size: [0.02, 0.06] }); Cam.addTrauma(0.3); }
    } catch (e) { /* a staged moment that throws is only a missed loop */ }
    Sim.s = s0; // (whatever it rolled, put back)
  },
  // the HUD's rows: the HUD drawn as it stands on a screen of the window's size (its own drawing, in a canvas in the window)
  hud(b) {
    let c = this.pvc; const d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(b.width * d), h = Math.round(b.height * d);
    if (!c) { c = this.pvc = document.createElement('canvas'); c.style.cssText = 'position:fixed;pointer-events:none;z-index:60'; document.body.appendChild(c); }
    c.style.display = 'block'; c.style.left = b.left + 'px'; c.style.top = b.top + 'px'; c.style.width = b.width + 'px'; c.style.height = b.height + 'px'; if (c.width !== w) c.width = w; if (c.height !== h) c.height = h;
    const g = c.getContext('2d'); g.clearRect(0, 0, w, h);
    try { const s = Math.min(h / 720, w / 1100) * Settings.get('hudScale') * 1.6; HUD.iDraw(g, w, h, s, () => null); } catch (e) { /* the HUD needs the fight: words then */ }
  },
};
