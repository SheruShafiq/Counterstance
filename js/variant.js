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
    // (2026-10-06, the user: "Vee's figure is starting to come together but still looks no where near as sleek as the original design
    // reference". Measured off image 20: her thigh and shin are the reference's length; its legs are longer by its pointed feet and a
    // shorter torso)
    // (2026-10-06, evening, the user: "I like the pony tail the most on her but that's only because it's the one that looks the most
    // normal... I need something cooler for her": the ponytail the default, the loose hair and the braid gone, three new to try. Her hair
    // is black on black, so each is a different shape against the rim, and moves its own way)
    veeHair: {
      // (the blade tail her default, 2026-10-06, night: the user's pick, "I also love Vee's hair", then, seeing the ponytail in the renders: "where
      // are Vee's hair that I liked??")
      group: 'vee', def: 'blade', name: 'Hair', short: "Vee's hair",
      opts: [['tail', 'ponytail', 'high, fuller: four strands from the tie, each tip apart'],
        ['blade', 'blade tail', 'tied high on the crown, it rises before it falls: long flat locks to sharp points, two thin locks framing the face (yours)'],
        ['bob', 'sharp bob', 'cut to the jaw, the long neck bare under it; two long locks in front, past the chin, to points'],
        ['side', 'swept to one side', 'parted deep and swept over: one side short behind the ear, the other long over the shoulder in pointed locks']],
    },
    // (the clothes over the suits, 2026-10-06, night; the user: "lets put some clothes and accessories on them": on by default; off is the
    // bare suit they approved, to compare)
    veeClothes: {
      group: 'vee', def: 'on', name: 'Clothes', short: "Vee's clothes",
      opts: [['on', 'on', 'her wide trousers over the suit, to the floor'], ['off', 'the bare suit', 'the suit alone, as you approved it']],
    },
    clydeClothes: {
      group: 'clyde', def: 'on', name: 'Clothes', short: "Clyde's clothes",
      opts: [['on', 'on', 'his baggy trousers wrapped high up the calf, his forearms wrapped'], ['off', 'the bare suit', 'the suit alone, as you approved it']],
    },
    veeBody: {
      group: 'vee', def: 'B', name: 'Legs', short: "Vee's legs",
      opts: [['A', 'as before', 'her old proportions'],
        ['B', 'longer', "the shins 5 cm longer, the thighs 2, the torso 2 cm shorter: nearer the reference's proportions (the same moves on longer legs)"]],
    },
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
  set(id, key) { this.v[id] = key; this.save(); if (/^clyde(Body|Look)$/.test(id) && typeof applyClydeBody === 'function') { applyClydeBody(clydeBodyKey()); this.rebuild('clyde'); } if (/^vee(Body|Look)$/.test(id) && typeof applyVeeBody === 'function') applyVeeBody(); if (id === 'veeLook' || id === 'veeBody' || id === 'veeHair' || id === 'veeClothes') this.rebuild('vee'); if (id === 'clydeClothes') this.rebuild('clyde'); if (id === 'suitSkin') { this.rebuild('vee'); this.rebuild('clyde'); } if (/Look$|^suitSkin$|^clydeBody$|^veeBody$/.test(id) && typeof prebuildSuits === 'function') prebuildSuits(); },
  rebuild(h) { for (const P of [typeof Player !== 'undefined' && Player, typeof Partner !== 'undefined' && Partner]) { if (!P || !P.figs || !P.figs[h]) continue; P.figs[h].setVisible(false); P.figs[h].dispose(); delete P.figs[h]; if (P.hero === h && P.useFig) P.useFig(h); } }, // a body option: the figure made again
  // what is switched from its default right now, in words, for the HUD's corner and a bug report
  label(id) { const d = this.defs[id], o = d.opts.find((q) => q[0] === this.get(id)); return o ? o[1] : this.get(id); },
  active() { return Object.keys(this.defs).filter((id) => this.get(id) !== this.def(id)).map((id) => `${this.defs[id].short || this.defs[id].name} ${this.label(id)}`); },
  picks() {
    const d = new Date().toISOString().slice(0, 10), G = { vee: 'Vee', clyde: 'Clyde' }, rows = [];
    for (const g of Object.keys(G)) { const r = Object.entries(this.defs).filter(([, def]) => !def.hide && def.group === g).map(([id, def]) => `${def.name} ${this.label(id)}`); if (r.length) rows.push(`${G[g]}: ${r.join(' · ')}`); }
    const off = this.active().filter((t) => !rows.join(' ').includes(t)); if (off.length) rows.push('also: ' + off.join(' · '));
    return `MY PICKS (${d}): ` + rows.join(' | ');
  },
  // the pause menu's page (built once; index.html has the empty section)
  build() {
    const box = document.getElementById('try-rows'); if (!box || box.dataset.built) return this.sync(); box.dataset.built = '1';
    for (const [g, title] of [['vee', 'Vee, in her suit'], ['clyde', 'Clyde, in his suit']]) {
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
