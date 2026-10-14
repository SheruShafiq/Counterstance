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
    embodiedMotion: { name: 'Body and contact', short: 'Body', group: 'both', onSet: () => Embodied.reset(),
      opts: [['A', "Today's", 'the approved motion'], ['B', 'Grounded', 'a supporting foot, running weight and force reactions; small wrist adjustments to nearby targets'], ['C', 'Elastic', 'the same support, with stronger compression and follow-through in the torso and head']] },
    embodiedImpact: { name: 'Impact composition', short: 'Impact', group: 'both', onSet: () => ImpactScore.reset(),
      opts: [['A', "Today's", 'the approved effects and sound'], ['B', 'Directed', 'shared contact points for flashes and sound; narrow force accents; material sounds leave room for a parry']] },
    embodiedMaterials: { name: 'Rubble contacts', short: 'Rubble', group: 'both',
      opts: [['A', "Today's", 'the current debris bounce'], ['B', 'By material', 'metal skips, wood slides, stone grips; fragments knock other pieces loose. Enable Directed for scrape and roll sounds']] },
    // CS-228, 2026-10-09 ("Yeah go for it"): the redesigns never stop (a fight within 20 dB of its loudest 86-99% of the time; ours
    // 16-24%). A layer under the fight that rises with it and ducks under every tell (js/deep-bed.js)
    fightBed: { name: 'Fight bed: a layer under fights', short: 'Bed', group: 'both', onSet: () => Sound.bedPrepare(),
      opts: [['off', 'Off', 'no bed: a fight is its own sounds, as today'], ['low', 'Low', 'a low rumble, embers and air under the fight, rising with it, ducking under every enemy\'s glint; quiet'], ['full', 'Full', 'the same bed, louder: closer to the redesigns\' wall of sound']] },
    // FB-614 to FB-623, 2026-10-12, the user: "I want all the old sounds back, none of these sounds are great... at least they feel and
    // sound matching to the visual on screen"; "classic sounds is a try option... why is it in settings!?". The Settings row went; the
    // deep kit (CS-228, at the levels re-matched by CS-230) stays here to try. Vee's own sounds play in every set (nothing came before them)
    sounds: { name: 'Sounds: the fight and movement', short: 'Sounds', group: 'both', onSet: (k) => { Settings.set('classicSfx', k === 'classic'); Sound.deepPrepare(); },
      opts: [['classic', 'Classic', 'the original sounds, as before the rebuild: the ones that match what you see'], ['new', 'New', 'the redesigned set of 2026-10-02 (what "Classic sounds" off gave)'], ['deep', 'Deep kit', 'the rebuild of 10-09 and 10-10: the swing\'s air, the hit, the landing, the enemy\'s sounds, steps, jumps, dash, block, hurt, the kill; at the re-matched levels']] },
    // FB-597 to 599, 2026-10-12 (@yablochyizombie's bird; the user: "understand the idea beneath it ... Extreme moments ... figure out
    // the rest on your own"): the ink phrase (FX.phrase) on extreme moments only: a Counter's biggest hit (level 3 and up; the Release
    // when it collects 12+), a dive or Clyde's meteor that costs health, a jump or sprint charged past its ceiling
    inkPhrase: { name: 'Ink phrase on extreme moments', short: 'Phrase', group: 'both',
      opts: [['off', 'Off', 'as today'], ['crackle', 'Crackle', 'only the break: three frames, each a new drawing; the world black, the bodies in the moment\'s colour, white brush chunks thrown along the blow'], ['ring', 'Crackle + ring', 'the break, then everything bright in the frame walks through the moment\'s colours a frame at a time, with a hot core where it hit'], ['phrase', 'The whole phrase', 'the break and the ring, then the energy collapsing into one line of light through the contact, and your outline left behind, fading; a sprint leaves dry-brush streaks']] },
    // CS-207, 2026-10-09: Vee's motion pass (veemove.js; docs/VEE_MOTION.md, every move settled in the info dump): off by default until the
    // user plays it (rule 15). The user: "Alright let's start building what we can in whatever order you think is best"
    veeMotion: { name: 'Vee: the motion pass', short: 'Motion', group: 'vee',
      opts: [['off', 'Today\'s', 'her moves as they are today'], ['on', 'The motion pass', 'the sword at her hip (sheathed, reversed along her forearm in a fight, forward when she cuts; R by hand), the idle ladder and her dance, the walk and run per grip, the air and the fall that warns, the knee slide, the dash glide, the dive, Pitou\'s coil']] },
    // CS-207, 2026-10-10 (FB-555, FB-565): Vee's dive with the motion pass, three to pick from (veemove.js dive, heroLand); each its own landing
    veeInk: { name: 'Vee: ink brush trails (with the motion pass)', short: 'Ink', group: 'vee',
      opts: [['off', 'Off', 'the white smear as today'], ['air', 'In the air', 'her air string, the plunge and the wheel leave strokes of black ink with an amber rim (the white smear hidden under them), and each step round the target leaves her body\'s stroke'], ['all', 'Every cut', 'the same ink on every cut, the ground string too']] },
    veeSprint: { name: 'Vee: the sprint (with the motion pass)', short: 'Sprint', group: 'vee',
      opts: [['bound', 'The bound', 'Ninja Gaiden: long leaping strides with a real flight between them, the knee driven high, the back leg long, both arms pumping big, the reversed blade pumping with hers'], ['skim', 'The skim', 'low and fast, short quick steps, the free arm pumping low, the reversed blade trailing behind as a rudder, its tip scraping sparks off the roof'], ['glide', 'The glide', 'almost no bob, the upper body still, both arms swept back, afterimages left along her path']] },
    veeDive: { name: 'Vee: the dive (with the motion pass)', short: 'Dive', group: 'vee',
      opts: [['coil', 'The coil', 'curled over the blade, knees to her chest, both hands on the hilt, the point straight down; lands crouched, the blade driven into the roof between her feet'], ['stoop', 'The stoop', 'head first like a falcon, arms back along her sides; flips feet first into the coil in the last third of a second; lands the same'], ['kneel', 'The kneel', 'one knee drawn up, the other leg long, the blade reversed point-down at her side, the free hand reaching for the roof; lands in your wife\'s pose']] },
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
  get(id) { const d = this.defs[id]; return (d && this.v[id] && d.opts.some((o) => o[0] === this.v[id])) ? this.v[id] : this.def(id); },
  is(id, key) { return this.get(id) === key; },
  set(id, key) { this.v[id] = key; this.save(); const d = this.defs[id]; if (d && d.onSet) d.onSet(key); },
  rebuild(h) { for (const P of [typeof Player !== 'undefined' && Player, typeof Partner !== 'undefined' && Partner]) { if (!P || !P.figs || !P.figs[h]) continue; P.figs[h].setVisible(false); P.figs[h].dispose(); delete P.figs[h]; if (P.hero === h && P.useFig) P.useFig(h); } }, // a body option: the figure made again
  // what is switched from its default right now, in words, for the HUD's corner and a bug report
  label(id) { const d = this.defs[id], o = d.opts.find((q) => q[0] === this.get(id)); return o ? o[1] : this.get(id); },
  active() { return Object.keys(this.defs).filter((id) => this.get(id) !== this.def(id)).map((id) => `${this.defs[id].short || this.defs[id].name} ${this.label(id)}`); },
  picks() {
    const d = new Date().toISOString().slice(0, 10), G = { both: 'Both', vee: 'Vee', clyde: 'Clyde' }, rows = [];
    for (const g of Object.keys(G)) { const r = Object.entries(this.defs).filter(([, def]) => !def.hide && def.group === g).map(([id, def]) => `${def.name} ${this.label(id)}`); if (r.length) rows.push(`${G[g]}: ${r.join(' · ')}`); }
    const off = this.active().filter((t) => !rows.join(' ').includes(t)); if (off.length) rows.push('also: ' + off.join(' · '));
    return `MY PICKS (${d}): ` + rows.join(' | ');
  },
  // the pause menu's page (built once; index.html has the empty section)
  build() {
    const box = document.getElementById('try-rows'); if (!box || box.dataset.built) return this.sync(); box.dataset.built = '1';
    for (const [g, title] of [['both', 'Both heroes'], ['vee', 'Vee'], ['clyde', 'Clyde']]) {
      if (!Object.values(this.defs).some((d) => !d.hide && d.group === g)) continue; // (Vee's design is final: no rows, no heading)
      const head = document.createElement('div'); head.className = 'try-g'; head.textContent = title; box.appendChild(head);
      for (const [id, def] of Object.entries(this.defs)) {
        if (def.hide || def.group !== g) continue;
        const row = document.createElement('div'); row.className = 'try-row'; row.dataset.id = id;
        row.innerHTML = `<div class="try-h">${def.name}</div><div class="try-opts"></div><div class="try-what"></div>`;
        const opts = row.querySelector('.try-opts');
        for (const [k, label] of def.opts) {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'mi try-opt'; b.dataset.k = k; b.innerHTML = `<span class="mi-k">${label}</span>`;
          b.addEventListener('click', () => { this.set(id, k); Sound.ui(); this.sync(); }); opts.appendChild(b);
        }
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
      for (const b of row.querySelectorAll('.try-opt')) b.setAttribute('aria-pressed', b.dataset.k === cur);
      row.querySelector('.try-what').textContent = `${opt[2][0].toUpperCase() + opt[2].slice(1)}.`;
    }
  },
};
Variant.load();
