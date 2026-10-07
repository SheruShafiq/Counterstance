// ─── Counterstance · options to try (CS-199) ──────────────────────────────────────────────────────────────────────────────────
// The user, 2026-10-05: "I love the idea of options, the more the merrier, that way we can hopefully always get better out of what
// we already have". A change of look, sound or feel starts here: several versions, switched while playing (pause → Try options),
// each with the user's verdict (love / fine / no), and "Copy my picks" makes one line to paste into chat. Option A is always what
// the user approved: nothing changes until they pick. When they settle, the winner is built in and the option removed (AGENTS §4).
// Game code asks Variant.is('id', 'B'). Never offer a REJECTED thing as an option (BOARD.md §6).
// (2026-10-06, re-cut for the bodies; the user: "try options are confusing as hell I have no idea what am turning off or on" and "we
// have a sharp goal right now, which is to get the bodies right, nothing else matters". The page shows only the body parts being
// compared, by hero, in words, each row saying what's on. `def` is a row's default where it isn't its first option; `group` the hero
// it sits under; `hide` keeps a switch in the code, at its default, off the page: the old outfits, how the suit is built (one skin:
// cleaner and cheaper, 0.09 ms a frame against 0.2-0.3 for the tubes), Clyde's old bodies, and the two cut options)
'use strict';

const Variant = {
  // id: { name, where (how to see it), opts: [[key, label, what it does]], coop: true if it changes the simulation (both players should match) }
  defs: {
    hitFrame: {
      hide: true,
      name: 'Hits freeze on', short: 'hit frame', where: 'every cut that lands: the string, the air cuts (a big enemy shows it best)',
      opts: [['A', 'the end of the cut, as now', 'the hit-stop holds the pose at the end of the cut, where the blade has already slowed (it is fastest 17-112 ms earlier)'],
        ['B', 'the blade at full speed', 'the hit-stop holds the blade mid-swing at its fastest, the trail at its longest']],
    },
    bladeArc: {
      hide: true,
      name: "Overhead cuts' path", short: 'blade path', where: "the string's overhead cuts and the fall cut, level 3's overhead, the air split",
      opts: [['A', 'as now', "the blade's angles blend one by one, so an overhead swings round the right side"],
        ['B', 'in its own plane', 'the blade travels in the plane of its cut: overheads come over the top; flat cuts are unchanged']],
    },
    veeLook: {
      hide: true, def: 'B',
      name: "Vee's outfit", short: 'vee outfit', where: 'play as Vee; it rebuilds her at once',
      opts: [['A', 'as she was', "the 10-04 outfit: the cropped shirt, the wide trousers"],
        ['B', 'the suit (in progress)', "the new design (GDD 16.1), being built in steps: the black latex bodysuit first"]],
    },
    clydeLook: {
      hide: true, def: 'B',
      name: "Clyde's outfit", short: 'clyde outfit', where: 'play as Clyde (V in the Playground); it rebuilds him at once (on the athletic body unless you picked another)',
      opts: [['A', 'as he was', 'the 10-04 outfit: the henley, the joggers, the wraps'],
        ['B', 'the suit (in progress)', 'the new design (GDD 16.1), being built in steps: the black latex bodysuit first']],
    },
    // (2026-10-06: the tubes are A, the default, until the user picks; the one skin, B, is new. The suit itself is still an option)
    suitSkin: {
      hide: true, def: 'B',
      name: "The suits' skin", short: 'suit skin', where: "either hero in the suit (Vee's or Clyde's outfit B): the shoulders, armpits, hips and neck; it rebuilds them at once",
      opts: [['A', 'tubes, as before', 'the torso, each limb and the neck their own surface, stuck together at the joints'],
        ['B', 'one skin', 'one continuous surface, the same shapes: the shoulders, armpits, hips, crotch and neck blend by construction']],
    },
    // (Vee's rows went with her final design, 2026-10-06, night, the user: "I am happy to announce that Vee as of now is perfected ... This is
    // it, this is our final design": the blade tail, the longer legs and her clothes are simply hers now)
    // (Clyde's trousers and his wraps' ends settled, 2026-10-06, night, the user: "his straps on pants are great but maybe one too many, don't
    // bother with pockets, also his leg wraps knot shot be at the bottom end of his straps, like next to his ankles": the cargo cut is his,
    // without its pockets, a strap fewer; plain, none and the ends' rows went)
    // (his console and his lines, settled: the lines a circuit on sight ("WOW I just saw Clyde's pattern popup in my viewer, ITS SO GOOD!",
    // 2026-10-06, night), the console the deck ("I like the display on Clyde's arm alot", 2026-10-07: bigger now); the seams, the bracer and
    // the holo went. With them his design is done: "That would be it for our design pass I think")
    // (Clyde from scratch, 2026-10-07, CS-222: the fists prototype played and lost, "this doesnt feel great at all"; then "Doom's loop in
    // third person sounds awesome ... lets get building": the heavy, GDD 3.7d, behind the Kit row, off by default (rule 15))
    // (Vee's speed hits, 2026-10-07, CS-224: "the faster you come into enemies the more it delivers"; their pick: "a heavy slash through
    // on ground and Levi ackerman spinnning beyblade ... if you are coming from the air". A prototype, off by default (rule 15))
    // (the curves, 2026-10-07, CS-207: the evaluator rewritten, RESEARCH "Animation, from the engine up"; the user: "fix the animation
    // evaluator asap". Off is the old evaluator, kept one switch away until the user has played the approved moves on the curves)
    curves: {
      group: 'both', def: 'on', name: 'Motion curves', short: 'curves',
      opts: [['off', 'as before', "every key a full stop: each stretch of a move eases from rest to rest, so the blade is nearly still at the contact and a cancel drops the body's speed for a frame"],
        ['on', 'curves through the keys (new)', "one curve through every key: the body keeps its speed through a passing key and stops only where it turns back or holds; a cancel carries its speed into the next move; the blade and the hands travel their own paths (an overhead over the top). The keys, their timing and what hits are unchanged"]],
    },
    veeSpeed: {
      group: 'vee', def: 'on', name: 'Speed hits', short: "Vee's speed hits", coop: true,
      opts: [['off', 'as she is', 'the spin cut into a group, the dash cut, the sprint lunge: the same hit at any speed'],
        ['on', 'speed hits (prototype)', "the Flash. At a sprint or out of the rush, HOLD attack: she runs on with her hand on the hilt and a ring sits on the one ahead, closing as you close in. LET GO to flash: a streak through whoever's on the line (2 Weight). Let go when the ring turns gold (they're at the edge of her reach) and it's JUST: free and harder. She stops dead past them; the cuts land at once when the sheath clicks. Press again as they land to flash at the next one (2 Weight each). The air is as it was"]],
    },
    // (2026-10-07, evening, the user: "Yes reactive everything, speed hits are good, Clyde's kit is good and wip": reactive and the speed hits on by default; the losers go in the cleanup pass)
    // (the reactive bodies, 2026-10-07, CS-224: played with Clyde's heavy and approved, "ENEMIES SHOULD HAVE BEEN THIS REACTIVE TO EVERYTHING";
    // then "Reactive enemies, reactive environment, EVERYWHERE!". A full ragdoll was tried and taken out the same day: "The ragdoll is
    // ragdolling a bit too much, it doesnt look as clean as it did before"; the clutter loved: "it's funny, I like it alot")
    reactive: {
      group: 'both', def: 'on', name: 'Reactive everything', short: 'reactive', coop: true,
      opts: [['off', 'as approved', "bodies thrown whole and tumbling (Clyde's heavy kit), as you played them; everything else as it was"],
        ['on', 'reactive (new)', "the clean thrown bodies everywhere, springing back to their feet; every hit rocks the body where it lands (the head snaps back, the chest rocks, a knee gives); Vee's heavy hits and Clyde's rounds throw bodies too (her blade's kills still come apart, harder); crates, pots and pillars are shoved, tumble and slide before they break"]],
    },
    clydeKit: {
      group: 'clyde', def: 'gun', name: 'Kit', short: "Clyde's kit",
      opts: [['gun', 'the gun (as he is)', 'the gun-first kit: the pistol, the ladder, his Counters'],
        ['heavy', 'the shotgun (new)', "all shotgun, every move a blast: Shift fires one behind him and throws him on (standing, one in front that kicks him back), a jump in the air fires one under him (beside an enemy, down into them; on a wall, into it), Shift in a slide blasts it on; no double jump, no dash. Hold attack, jump or Shift to load more shells into one blast; past the magazine, Weight buys them. A kill puts shells back (more for bigger ones, past the magazine); an empty gun reloads, slowly. X is the meathook (at an enemy, from the barrel; a shell on the bite, point blank as you arrive). C held in the air: the meteor. The ladder, each moving you its own way: the pump, the double barrel (10 parries, both barrels), the drum (30, a jetpack held), the howitzer (50, every blast explodes). Chained kills build a run; the one that reaches 8 is a finale. Z is the boot and props"]],
    },
    // (Clyde's basics, 2026-10-07, CS-207: his own locomotion, moves.js, tried in three carries; settled the same day, the user: "I think low ready
    // is my personal favourite, he looks very cool, the leg work is great too, extremely happy with the animations there": the Moves row went)
    clydeBody: {
      hide: true,
      name: "Clyde's body", short: 'clyde body', where: 'play as Clyde (V in the Playground); it rebuilds him at once',
      opts: [['A', 'as he was', 'very wide: a 52 cm chest on huge shoulders, a long torso, a small round head'],
        ['B', 'lean', "a runner's frame: narrower shoulders, long legs, a bigger, longer head and a firmer jaw"],
        ['C', 'athletic', 'broad shoulders on a chest a person has, the arms slimmer, the bigger, longer head'],
        ['D', 'sturdy', 'thick through the middle and heavy, not ripped; shorter legs, the biggest head']],
    },
  },
  v: {}, votes: {},
  // (rev 2, 2026-10-06: the picks saved before the re-cut were made blind, "I have no idea what am turning off or on": dropped once)
  REV: 2,
  load() { try { const s = JSON.parse(localStorage.getItem('cs3_variants') || '{}'); if (s.rev === this.REV) { this.v = s.v || {}; this.votes = s.votes || {}; } else { this.v = {}; this.votes = {}; this.save(); } } catch (e) { /* storage blocked: defaults */ } },
  save() { try { localStorage.setItem('cs3_variants', JSON.stringify({ rev: this.REV, v: this.v, votes: this.votes })); } catch (e) { /* fine */ } },
  def(id) { const d = this.defs[id]; return d ? d.def || d.opts[0][0] : 'A'; },
  get(id) { const d = this.defs[id]; return (d && this.v[id] && d.opts.some((o) => o[0] === this.v[id])) ? this.v[id] : this.def(id); },
  is(id, key) { return this.get(id) === key; },
  set(id, key) { this.v[id] = key; this.save(); if (/^clyde(Body|Look)$/.test(id) && typeof applyClydeBody === 'function') { applyClydeBody(clydeBodyKey()); this.rebuild('clyde'); } if (id === 'veeLook') this.rebuild('vee'); if (id === 'clydeKit' && typeof Player !== 'undefined' && Player.hero === 'clyde' && typeof HEROES !== 'undefined') { const was = key === 'heavy' ? HEROES.clyde : HEROES.clydeHeavy, now = Player.def; if (was && was !== now && was.leave) was.leave(Player); if (now && now.enter) now.enter(Player); } if (id === 'suitSkin') { this.rebuild('vee'); this.rebuild('clyde'); } if (/Look$|^suitSkin$|^clydeBody$/.test(id) && typeof prebuildSuits === 'function') prebuildSuits(); },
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
