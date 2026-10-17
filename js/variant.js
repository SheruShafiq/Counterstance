// ─── Counterstance · options to try (CS-199) ──────────────────────────────────────────────────────────────────────────────────
// The user, 2026-10-05: "I love the idea of options, the more the merrier, that way we can hopefully always get better out of what
// we already have". A change of look, sound or feel starts here: several versions, switched while playing (pause → Try options),
// each with the user's verdict (love / fine / no), and "Copy my picks" makes one line to paste into chat. Option A is always what
// the user approved: nothing changes until they pick. When they settle, the winner is built in and the option removed (AGENTS §4).
// Game code asks Variant.is('id', 'B'). Never offer a REJECTED thing as an option (BOARD.md §6).
// (2026-10-06, re-cut for the bodies; the user: "try options are confusing as hell I have no idea what am turning off or on" and "we
// have a sharp goal right now, which is to get the bodies right, nothing else matters". The page shows the options by hero, in words,
// each row saying what's on. `def` is a row's default where it isn't its first option; `group` the hero it sits under. A row the user
// has picked is deleted with its losing code the same pass, never hidden: `node dev/check.mjs` warns on any `hide` (tryHidden))
'use strict';

const Variant = {
  // id: { name, where (how to see it), opts: [[key, label, what it does]], coop: true if it changes the simulation (both players should match) }
  defs: {
    // ONE PASS for Vee's animation (CS-238, 2026-10-15; the user: "there's alot of try options with regards to Vee and her animations, I need it
    // all consolidated into a singular pass. It's getting exceedingly confusing with all the little improvements and options"): one switch
    // for everything below marked pass (the motion pass, its sprint, dive and ink, the legs, the cut's weight, the fastest frame), and with her
    // the body (Body and contact → Driven), the limbs' limits (on her body only) and calm trousers. Off: today's Vee, whatever was saved.
    // Where the user never picked among a pass's choices, the pass picks (the sprint: skim; the dive: coil; the ink: in the air).
    veePass: { dev: true, coop: true, name: 'Vee: the animation pass', short: 'Vee pass', group: 'vee', onSet: () => { if (typeof Embodied !== 'undefined') Embodied.reset(); },
      opts: [['off', "Today's", 'Vee as she is today'], ['on', 'The pass', "everything for her animation in one: the sword at her hip and the motion pass's moves, legs that plant and push like Clyde's, wind-ups held before the cut, every freeze on the blade's fastest frame, the hips driving each cut, parries and hits she visibly takes, limbs that never fold past a body, trousers that flow without shaking"]] },
    embodiedMotion: { dev: true, name: 'Body and contact', short: 'Body', group: 'both', onSet: () => Embodied.reset(),
      opts: [['A', "Today's", 'the approved motion'], ['B', 'Grounded', 'a supporting foot, running weight and force reactions; small wrist adjustments to nearby targets'], ['C', 'Elastic', 'the same support, with stronger compression and follow-through in the torso and head'], ['D', 'Driven', 'Grounded, and the hips drive every cut (weight back in the wind-up, forward and down onto the front foot at contact, the pelvis turning before the chest), a parry and a hit big enough to see (the hips dip, the chest is knocked back, the head snaps), and feet that step instead of sliding']] },
    embodiedImpact: { dev: true, name: 'Impact composition', short: 'Impact', group: 'both', onSet: () => ImpactScore.reset(),
      opts: [['A', "Today's", 'the approved effects and sound'], ['B', 'Directed', 'shared contact points for flashes and sound; narrow force accents; material sounds leave room for a parry']] },
    embodiedMaterials: { dev: true, name: 'Rubble contacts', short: 'Rubble', group: 'both',
      opts: [['A', "Today's", 'the current debris bounce'], ['B', 'By material', 'metal skips, wood slides, stone grips; fragments knock other pieces loose. Enable Directed for scrape and roll sounds']] },
    // 2026-10-14 (the user: "rework the settings and menus ... a little chaotic and unintuitive to use"): Settings as a panel over the game,
    // or the whole screen as The Last of Us Part I on PC lays it out (shell.js, body.menu-full)
    // CS-020, 2026-10-16 (the user: "Menu, title screen to menu, score it, and put it in the game, I'll test it there directly"): devil 1 as
    // the title's music, over the approved title sound (js/title.js MUS; dev/music/title-cue.mjs). On by default on localhost, never shipped
    titleMusic: { dev: true, name: 'Title: devil 1', short: 'Title music', group: 'both', def: 'on', onSet: (k) => { if (typeof Title !== 'undefined') Title.music(k === 'on'); },
      opts: [['off', "Today's", 'the approved title sound alone'], ['on', 'Devil 1', "devil 1's theme over it: the hook slowed to the pull-back, the cello landing on the devil's interval as the system blooms, quiet for the flight, devil-idle under the menu"]] },
    // 2026-10-16 (the user: "I want you to improve Vee's hair, they look fine but Iam sure they can look much prettier"): the approved blade
    // tail beside a fuller one (dress.js VEE_HAIR.bladeB); developer-only until the user picks
    veeHair: { dev: true, name: 'Vee: her hair', short: 'Hair', group: 'vee', onSet: () => Variant.rebuild('vee'),
      opts: [['A', "Today's", 'the blade tail as approved'], ['B', 'Fuller', 'the same high tie and arc, fuller: a mass that swells out of the tie and holds its width before it points, five locks fanning into a brush from behind, the tips curling softly out off her back, and the face locks fuller ribbons down to the collarbones'],
        // 2026-10-17 (the user: "give me some options to choose from. But I like the little upgrade he did"): four more ideas, each its own
        ['C', 'Whip', "the samurai's high tail: one lock from the crown in a short bound cuff, leaving near level and streaming back at speed as one line; no face locks"],
        ['D', 'Swallowtail', 'the high tie, the fall split in two long blades that fork apart: a V from behind, two lines streaming off her at speed'],
        ['E', 'Bound', 'tied low at the nape, the tail wrapped in bindings down its length to a short brush, swinging down her spine as a rope'],
        ['F', 'Crop', 'short and sharp, no tail: swept across from a side part, short points at the nape flicking out, one long blade down one side past her jaw']] },
    menuLayout: { name: 'Settings: the layout', short: 'Layout', group: 'both', onSet: (k) => document.body.classList.toggle('menu-full', k === 'full'),
      opts: [['panel', 'Panel', 'Settings in a panel over the game, as today, made calmer'], ['full', 'Full screen', 'Settings over the whole screen, bigger: the sections large down the left, the settings in the middle, the live picture on the right (The Last of Us Part I on PC)']] },
    // Q139, 2026-10-15 (the user: "Make it a trial option"): rule 2 caps a parry's freeze at 55 ms; should the same cap hold every freeze?
    freezeCap: { name: 'The freeze on a hit', short: 'Freeze', group: 'both',
      opts: [['A', "Today's", "only a parry's freeze is capped at 55 ms; a kill holds up to about 160 ms, the dive's landing up to 300 ms"], ['B', 'Every freeze 55 ms', "kills, landings and big hits hold no longer than a parry: 55 ms at most"]] },
    // CS-207, 2026-10-09: Vee's motion pass (veemove.js; docs/VEE_MOTION.md, every move settled in the info dump): off by default until the
    // user plays it (rule 15). The user: "Alright let's start building what we can in whatever order you think is best"
    veeMotion: { pass: 'on', name: 'Vee: the motion pass', short: 'Motion', group: 'vee',
      opts: [['off', 'Today\'s', 'her moves as they are today'], ['on', 'The motion pass', 'the sword at her hip (sheathed, reversed along her forearm in a fight, forward when she cuts; R by hand), the idle ladder and her dance, the walk and run per grip, the air and the fall that warns, the knee slide, the dash glide, the dive, Pitou\'s coil']] },
    // CS-207, 2026-10-10 (FB-555, FB-565): Vee's dive with the motion pass, three to pick from (veemove.js dive, heroLand); each its own landing
    // CS-238's pilot, 2026-10-15 (FB-783, Q166: "No charged sprint, or Vee's whole locomotion in general. It's sad compared to Clyde"): her run and
    // sprint on Clyde's gait (moves.js) with her own numbers and cadence; developer-only until the user plays it
    veeGait: { pass: 'on', dev: true, name: "Vee: the legs", short: 'Legs', group: 'vee',
      opts: [['off', "Today's", 'her run and sprint as they are'], ['on', "Clyde's way", "her run and sprint on Clyde's gait: the planted foot rolls onto its toes into a push-off, the knee drives through, the stance behind her hips (no sitting back), the arms on springs that dip at every footfall; her own fast steps kept, the charge's coil as today"]] },
    // Q163 settled 2026-10-15 (FB-787: "sure let's give it a shot, we'll do some AB testing. FF7 remake series uses Hit stop very effectively"):
    // the hit-stop held on the blade's fastest frame, on her first slash only; developer-only until the user plays it
    hitFrame: { pass: 'all', dev: true, name: 'Vee: the frame a hit holds (first slash)', short: 'Hit frame', group: 'vee',
      opts: [['key', "Today's", 'the freeze holds the contact key, just after the blade has slowed'], ['peak', 'The fastest frame', 'the freeze holds the frame the blade moves fastest, its smear longest: the cut caught at full speed'], ['all', 'The fastest frame, every cut', 'the same on every one of her attacks: the eye found all of them freezing a blade at 7-29% of its peak speed']] },
    // CS-238, 2026-10-15 (the user: "go for all of it", after the eye's read of her moveset): the cut's weight: her wind-ups slower than her cuts,
    // with a held beat at the extreme, and the freeze scaled to the blow; developer-only until the user plays it
    veeCut: { pass: 'weighted', dev: true, name: "Vee: the cut's weight", short: 'Weight', group: 'vee',
      opts: [['today', "Today's", 'her cuts as they are: the wind-up nearly as fast as the cut'], ['weighted', 'Wound up, then released', 'each wind-up at 62% speed into its extreme, a two-frame hold there, then the cut at full speed (about four frames longer to the hit); light cuts freeze shorter, heavy cuts and finishers longer']] },
    // CS-238 step 5, 2026-10-15: the rig's limits (rig.js ik3): the limbs ease towards straight and never fold past a body's range; the hands and
    // feet land a little differently, the blade with them (coop: the pose stream carries the same channels, the joints differ)
    rigLimits: { dev: true, coop: true, name: "The limbs' limits", short: 'Limits', group: 'both', onSet: (k) => { RIG.limits = k === 'on'; },
      opts: [['off', "Today's", 'the arms and legs as today: straight the moment they reach, and folding as far as a pose asks'], ['on', 'Soft and floored', 'a limb eases into straight instead of snapping to it, and an elbow or knee stops where a body does']] },
    veeInk: { pass: 'air', name: 'Vee: ink brush trails (with the motion pass)', short: 'Ink', group: 'vee',
      opts: [['off', 'Off', 'the white smear as today'], ['air', 'In the air', 'her air string, the plunge and the wheel leave strokes of black ink with an amber rim (the white smear hidden under them), and each step round the target leaves her body\'s stroke'], ['all', 'Every cut', 'the same ink on every cut, the ground string too']] },
    veeSprint: { pass: 'skim', name: 'Vee: the sprint (with the motion pass)', short: 'Sprint', group: 'vee',
      opts: [['bound', 'The bound', 'Ninja Gaiden: long leaping strides with a real flight between them, the knee driven high, the back leg long, both arms pumping big, the reversed blade pumping with hers'], ['skim', 'The skim', 'low and fast, short quick steps, the free arm pumping low, the reversed blade trailing behind as a rudder, its tip scraping sparks off the roof'], ['glide', 'The glide', 'almost no bob, the upper body still, both arms swept back, afterimages left along her path']] },
    veeDive: { pass: 'coil', name: 'Vee: the dive (with the motion pass)', short: 'Dive', group: 'vee',
      opts: [['coil', 'The coil', 'curled over the blade, knees to her chest, both hands on the hilt, the point straight down; lands crouched, the blade driven into the roof between her feet'], ['stoop', 'The stoop', 'head first like a falcon, arms back along her sides; flips feet first into the coil in the last third of a second; lands the same'], ['kneel', 'The kneel', 'one knee drawn up, the other leg long, the blade reversed point-down at her side, the free hand reaching for the roof; lands in your wife\'s pose']] },
    // (2026-10-13, night: the SFX pass's rows went with it (Sounds, Fight bed: "get rid of it"), the ink phrase's (invisible) and the meteor's
    // (Upright, then over approved).)
    // (the cleanup of 2026-10-07, the user: "Go for it, clean up": the six hidden design rows and their losing code went (the old outfits,
    // the suit as tubes, Clyde's old bodies, the hit frame and the blade's path), and the two picked rows (Reactive everything, Speed hits:
    // on, their off paths gone). Clyde's kit went 2026-10-09 (the shotgun "fully approved"); the curves row went 2026-10-08, "Keep")
  },
  v: {}, votes: {},
  // (rev 2, 2026-10-06: the picks saved before the re-cut were made blind, "I have no idea what am turning off or on": dropped once)
  REV: 2,
  load() { try { const s = JSON.parse(localStorage.getItem('cs3_variants') || '{}'); if (s.rev === this.REV) { this.v = s.v || {}; this.votes = s.votes || {}; } else { this.v = {}; this.votes = {}; this.save(); } } catch (e) { /* storage blocked: defaults */ } },
  save() { try { localStorage.setItem('cs3_variants', JSON.stringify({ rev: this.REV, v: this.v, votes: this.votes })); } catch (e) { /* fine */ } },
  def(id) { const d = this.defs[id]; return d ? d.def || d.opts[0][0] : 'A'; },
  get(id) {
    const d = this.defs[id];
    // a row inside Vee's pass: the pass decides (a pick saved before the pass is ignored; a test may still set one for the page: forced)
    if (d && d.pass) return this.forced[id] ?? (this.get('veePass') === 'on' ? d.pass : this.def(id));
    if (id === 'embodiedMotion' && this.get('veePass') === 'on' && typeof Player !== 'undefined' && Player.hero === 'vee') return 'D'; // (the body, with her pass)
    if (d?.dev && !DEV_HOST) return this.def(id); return (d && this.v[id] && d.opts.some((o) => o[0] === this.v[id])) ? this.v[id] : this.def(id);
  },
  forced: {},
  is(id, key) { return this.get(id) === key; },
  set(id, key) { const d = this.defs[id]; if (d && d.pass) { this.forced[id] = key; if (d.onSet) d.onSet(key); return; } this.v[id] = key; this.save(); if (d && d.onSet) d.onSet(key); },
  rebuild(h) { for (const P of [typeof Player !== 'undefined' && Player, typeof Partner !== 'undefined' && Partner]) { if (!P || !P.figs || !P.figs[h]) continue; P.figs[h].setVisible(false); P.figs[h].dispose(); delete P.figs[h]; if (P.hero === h && P.useFig) P.useFig(h); } }, // a body option: the figure made again
  // what is switched from its default right now, in words, for the HUD's corner and a bug report
  label(id) { const d = this.defs[id], o = d.opts.find((q) => q[0] === this.get(id)); return o ? o[1] : this.get(id); },
  active() { return Object.keys(this.defs).filter((id) => this.get(id) !== this.def(id)).map((id) => `${this.defs[id].short || this.defs[id].name} ${this.label(id)}`); },
  // ── blind (CS-232, the user 2026-10-12: "All of these sound great go for it!"; FB-610): a row's versions shuffled and named only by
  // number, so a close call is judged by feel and not by knowing which one is new ("I can't tell the difference between A and B really").
  // \ while playing swaps to the next; Pick says which felt better, then the names come back and the pick is kept as blind ──
  blind: null,
  blindStart(id) { const d = this.defs[id]; if (!d) return; const order = d.opts.map((o) => o[0]); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(crand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    this.blind = { id, order, cur: 0, was: this.get(id) }; this.set(id, order[0]); this.sync(); },
  blindNext(d = 1) { const b = this.blind; if (!b) return; b.cur = (b.cur + d + b.order.length) % b.order.length; this.set(b.id, b.order[b.cur]); if (typeof HUD !== 'undefined') HUD.notes.push({ text: `${this.defs[b.id].short || this.defs[b.id].name}: VERSION ${b.cur + 1} OF ${b.order.length} · \\ NEXT`, t: 0, color: '#ffcf5a' }); this.sync(); },
  blindPick(i) { const b = this.blind; if (!b) return; const k = b.order[i]; this.set(b.id, k); this.votes[b.id] = { blind: true, picked: k, of: b.order.length, at: new Date().toISOString().slice(0, 10) }; this.save(); this.blind = null; this.revealed = { id: b.id, i, k }; this.sync(); },
  blindStop() { const b = this.blind; if (!b) return; this.set(b.id, b.was); this.blind = null; this.sync(); },
  picks() {
    const d = new Date().toISOString().slice(0, 10), G = { both: 'Both', vee: 'Vee', clyde: 'Clyde' }, rows = [];
    for (const g of Object.keys(G)) { const r = Object.entries(this.defs).filter(([, def]) => !def.hide && !def.pass && def.group === g).map(([id, def]) => `${def.name} ${this.label(id)}`); if (r.length) rows.push(`${G[g]}: ${r.join(' · ')}`); }
    const off = this.active().filter((t) => !rows.join(' ').includes(t)); if (off.length) rows.push('also: ' + off.join(' · '));
    const bl = Object.entries(this.votes).filter(([id, v]) => v && v.blind && this.defs[id]).map(([id, v]) => `${this.defs[id].name}: ${(this.defs[id].opts.find((o) => o[0] === v.picked) || [0, v.picked])[1]} (of ${v.of}, ${v.at})`); if (bl.length) rows.push('picked blind: ' + bl.join(' · '));
    return `MY PICKS (${d}): ` + rows.join(' | ');
  },
  // the pause menu's page (built once; index.html has the empty section)
  build() {
    const box = document.getElementById('try-rows'); if (!box || box.dataset.built) return this.sync(); box.dataset.built = '1';
    for (const [g, title] of [['both', 'Both heroes'], ['vee', 'Vee'], ['clyde', 'Clyde']]) {
      if (!Object.values(this.defs).some((d) => !d.hide && !d.pass && d.group === g)) continue; // (Vee's design is final: no rows, no heading)
      const head = document.createElement('div'); head.className = 'try-g'; head.textContent = title; box.appendChild(head);
      for (const [id, def] of Object.entries(this.defs)) {
        if (def.hide || def.pass || def.group !== g) continue;
        const row = document.createElement('div'); row.className = 'try-row'; row.dataset.id = id;
        row.innerHTML = `<div class="try-h">${def.name}</div><div class="try-opts"></div><div class="try-what"></div><div class="try-vote"></div>`;
        const opts = row.querySelector('.try-opts');
        for (const [k, label] of def.opts) {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'mi try-opt'; b.dataset.k = k; b.innerHTML = `<span class="mi-k">${label}</span>`;
          b.addEventListener('click', () => { if (this.blind && this.blind.id === id) { this.blind.cur = this.blind.order.indexOf(k); } this.set(id, k); Sound.ui(); this.sync(); }); opts.appendChild(b);
        }
        if (def.opts.length > 1) { const bb = document.createElement('button'); bb.type = 'button'; bb.className = 'mi try-blind'; bb.innerHTML = '<span class="mi-k">Blind test</span>'; bb.addEventListener('click', () => { Sound.ui(); if (this.blind && this.blind.id === id) this.blindStop(); else { this.blindStop(); this.revealed = null; this.blindStart(id); } this.sync(); }); opts.appendChild(bb); }
        box.appendChild(row);
      }
    }
    document.getElementById('try-copy').addEventListener('click', () => {
      const t = this.picks(), out = document.getElementById('try-out'); out.hidden = false; out.value = t; out.select();
      try { navigator.clipboard.writeText(t).then(() => { document.getElementById('try-copied').textContent = 'Copied: paste it into the chat.'; }, () => { document.getElementById('try-copied').textContent = 'Select the text below and copy it.'; }); } catch (e) { /* the text box is there */ }
      Sound.ui();
    });
    document.getElementById('try-back').addEventListener('click', () => { Sound.ui(); Menu.open('pause'); });
    this.sync();
  },
  sync() {
    for (const row of document.querySelectorAll('.try-row')) {
      const id = row.dataset.id, def = this.defs[id], cur = this.get(id), opt = def.opts.find((o) => o[0] === cur);
      const bl = this.blind && this.blind.id === id ? this.blind : null, opts = row.querySelector('.try-opts'), vote = row.querySelector('.try-vote');
      for (const b of row.querySelectorAll('.try-opt')) { b.setAttribute('aria-pressed', b.dataset.k === cur); const i = bl ? bl.order.indexOf(b.dataset.k) : -1; b.querySelector('.mi-k').textContent = bl ? `Version ${i + 1}` : def.opts.find((o) => o[0] === b.dataset.k)[1]; }
      { const order = bl ? bl.order : def.opts.map((o) => o[0]), btns = [...opts.querySelectorAll('.try-opt')]; for (const k of order) { const b = btns.find((q) => q.dataset.k === k); if (b) opts.appendChild(b); } } // (in the shuffled order, as the menu reads them)
      const bb = row.querySelector('.try-blind'); if (bb) { opts.appendChild(bb); bb.querySelector('.mi-k').textContent = bl ? 'Stop the blind test' : 'Blind test'; }
      row.querySelector('.try-what').textContent = bl ? `Blind: the versions are shuffled and unnamed. Play, \\ swaps to the next (or the Watch the last 10 seconds theatre's "next version, again"), then pick the one that feels better.` : `${opt[2][0].toUpperCase() + opt[2].slice(1)}.`;
      vote.innerHTML = '';
      if (bl) for (let i = 0; i < bl.order.length; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'mi'; b.innerHTML = `<span class="mi-k">Pick version ${i + 1}</span>`; b.addEventListener('click', () => { Sound.ui(); this.blindPick(i); }); vote.appendChild(b); }
      else if (this.revealed && this.revealed.id === id) { const o = def.opts.find((q) => q[0] === this.revealed.k); vote.textContent = `You picked version ${this.revealed.i + 1}: ${o ? o[1] : this.revealed.k}. Kept, and on now. Copy my picks says it was blind.`; }
    }
  },
};
Variant.load();
// \ while playing: the blind test's next version (CS-232)
addEventListener('keydown', (e) => { if (e.code === 'Backslash' && DEV_HOST && !e.repeat && Variant.blind && typeof Game !== 'undefined' && Game.state === 'play' && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) { e.preventDefault(); Variant.blindNext(1); } });
