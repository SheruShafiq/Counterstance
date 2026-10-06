// ─── Counterstance · options to try (CS-199) ──────────────────────────────────────────────────────────────────────────────────
// The user, 2026-10-05: "I love the idea of options, the more the merrier, that way we can hopefully always get better out of what
// we already have". A change of look, sound or feel starts here: several versions, switched while playing (pause → Try options),
// each with the user's verdict (love / fine / no), and "Copy my picks" makes one line to paste into chat. Option A is always what
// the user approved: nothing changes until they pick. When they settle, the winner is built in and the option removed (AGENTS §4).
// Game code asks Variant.is('id', 'B'). Never offer a REJECTED thing as an option (BOARD.md §6).
'use strict';

const Variant = {
  // id: { name, where (how to see it), opts: [[key, label, what it does]], coop: true if it changes the simulation (both players should match) }
  defs: {
    hitFrame: {
      name: 'Hits freeze on', short: 'hit frame', where: 'every cut that lands: the string, the air cuts (a big enemy shows it best)',
      opts: [['A', 'the end of the cut, as now', 'the hit-stop holds the pose at the end of the cut, where the blade has already slowed (it is fastest 17-112 ms earlier)'],
        ['B', 'the blade at full speed', 'the hit-stop holds the blade mid-swing at its fastest, the trail at its longest']],
    },
    bladeArc: {
      name: "Overhead cuts' path", short: 'blade path', where: "the string's overhead cuts and the fall cut, level 3's overhead, the air split",
      opts: [['A', 'as now', "the blade's angles blend one by one, so an overhead swings round the right side"],
        ['B', 'in its own plane', 'the blade travels in the plane of its cut: overheads come over the top; flat cuts are unchanged']],
    },
    veeLook: {
      name: "Vee's outfit", short: 'vee outfit', where: 'play as Vee; it rebuilds her at once',
      opts: [['A', 'as she was', "the 10-04 outfit: the cropped shirt, the wide trousers"],
        ['B', 'the suit (in progress)', "the new design (GDD 16.1), being built in steps: the black latex bodysuit first"]],
    },
    clydeLook: {
      name: "Clyde's outfit", short: 'clyde outfit', where: 'play as Clyde (V in the Playground); it rebuilds him at once (on the athletic body unless you picked another)',
      opts: [['A', 'as he was', 'the 10-04 outfit: the henley, the joggers, the wraps'],
        ['B', 'the suit (in progress)', 'the new design (GDD 16.1), being built in steps: the black latex bodysuit first']],
    },
    // (2026-10-06: the tubes are A, the default, until the user picks; the one skin, B, is new. The suit itself is still an option)
    suitSkin: {
      name: "The suits' skin", short: 'suit skin', where: "either hero in the suit (Vee's or Clyde's outfit B): the shoulders, armpits, hips and neck; it rebuilds them at once",
      opts: [['A', 'tubes, as before', 'the torso, each limb and the neck their own surface, stuck together at the joints'],
        ['B', 'one skin', 'one continuous surface, the same shapes: the shoulders, armpits, hips, crotch and neck blend by construction']],
    },
    // (2026-10-06, the user: "Vee's figure is starting to come together but still looks no where near as sleek as the original design
    // reference". Measured off image 20: her thigh and shin are the reference's length; its legs are longer by its pointed feet and a
    // shorter torso)
    veeFeet: {
      name: "Vee's feet", short: 'vee feet', where: 'Vee in the suit (her outfit B); it rebuilds her at once',
      opts: [['A', 'as now', 'the suit foot: the heel lifted 3 cm, the toe a soft point'],
        ['B', 'heels', "she stands on a thin heel 9.5 cm high, the instep falling to a pointed toe: the leg's line runs on through the foot, as the reference's pointed feet do (her moves are the same poses, 9.5 cm higher)"]],
    },
    veeBody: {
      name: "Vee's body", short: 'vee body', where: 'play as Vee (either outfit); it rebuilds her at once',
      opts: [['A', 'as now', 'her proportions as they are'],
        ['B', 'long legs', 'the shins 5 cm longer, the thighs 2, the torso 2 cm shorter: she stands 5 cm taller (her moves are the same poses on longer legs)']],
    },
    // (2026-10-06, the user: "genuinely fuck that hair, we desperately need something else"; "We can skip the ears if it helps"; "What if
    // we give the chin some kind outline?")
    clydeHair: {
      name: "Clyde's hair", short: 'clyde hair', where: 'play as Clyde (V in the Playground); it rebuilds him at once',
      opts: [['A', 'as now', 'slicked back with heavy volume (the one the user hates)'],
        ['B', 'close crop', 'short, tight to the skull, a jagged fringe of short clumps at the hairline'],
        ['C', 'swept points', "sleek over the skull, the ends lifting off it behind in points, like the reference's horns"],
        ['D', 'topknot', 'pulled back tight into a short knot at the crown, pointing back'],
        ['E', 'shaved', "the skull bare, the reference's head"],
        ['F', "A with C's strands", "A's slicked-back volume as it is, with C's strands flicking out behind it in points (the user: C's silhouette, A's hair)"]],
    },
    clydeEars: {
      name: "Clyde's ears", short: 'clyde ears', where: 'play as Clyde; it rebuilds him at once',
      opts: [['A', 'as now', 'small ears close to the head'], ['B', 'none', 'no ears: one clean shape from the skull to the jaw']],
    },
    clydeChin: {
      name: "Clyde's chin", short: 'clyde chin', where: 'play as Clyde; close up, a Counter, the model sheet',
      opts: [['A', 'as now', 'no line'], ['B', 'a lit line', "a razor-thin line of the suits' white along the jaw and under the chin"],
        ['C', 'a ridge', 'a fine dark ridge along the jaw that only the rim light catches: an outline that appears and disappears with the light']],
    },
    clydeBody: {
      name: "Clyde's body", short: 'clyde body', where: 'play as Clyde (V in the Playground); it rebuilds him at once',
      opts: [['A', 'as he was', 'very wide: a 52 cm chest on huge shoulders, a long torso, a small round head'],
        ['B', 'lean', "a runner's frame: narrower shoulders, long legs, a bigger, longer head and a firmer jaw"],
        ['C', 'athletic', 'broad shoulders on a chest a person has, the arms slimmer, the bigger, longer head'],
        ['D', 'sturdy', 'thick through the middle and heavy, not ripped; shorter legs, the biggest head']],
    },
  },
  v: {}, votes: {},
  load() { try { const s = JSON.parse(localStorage.getItem('cs3_variants') || '{}'); this.v = s.v || {}; this.votes = s.votes || {}; } catch (e) { /* storage blocked: defaults */ } },
  save() { try { localStorage.setItem('cs3_variants', JSON.stringify({ v: this.v, votes: this.votes })); } catch (e) { /* fine */ } },
  get(id) { const d = this.defs[id]; return (d && this.v[id] && d.opts.some((o) => o[0] === this.v[id])) ? this.v[id] : d ? d.opts[0][0] : 'A'; },
  is(id, key) { return this.get(id) === key; },
  set(id, key) { this.v[id] = key; this.save(); if (/^clyde(Body|Look|Hair|Ears|Chin)$/.test(id) && typeof applyClydeBody === 'function') { applyClydeBody(clydeBodyKey()); this.rebuild('clyde'); } if (/^vee(Body|Feet|Look)$/.test(id) && typeof applyVeeBody === 'function') applyVeeBody(); if (id === 'veeLook' || id === 'veeBody' || id === 'veeFeet') this.rebuild('vee'); if (id === 'suitSkin') { this.rebuild('vee'); this.rebuild('clyde'); } if (/Look$|^suitSkin$|^clydeBody$|^vee(Body|Feet)$/.test(id) && typeof prebuildSuits === 'function') prebuildSuits(); },
  rebuild(h) { for (const P of [typeof Player !== 'undefined' && Player, typeof Partner !== 'undefined' && Partner]) { if (!P || !P.figs || !P.figs[h]) continue; P.figs[h].setVisible(false); P.figs[h].dispose(); delete P.figs[h]; if (P.hero === h && P.useFig) P.useFig(h); } }, // a body option: the figure made again
  vote(id, key, mark) { const k = id + ':' + key; if (this.votes[k] === mark) delete this.votes[k]; else this.votes[k] = mark; this.save(); },
  // what is being tried right now (not the approved A), for the HUD's corner and a bug report
  active() { return Object.keys(this.defs).filter((id) => this.get(id) !== this.defs[id].opts[0][0]).map((id) => `${this.defs[id].short || id} ${this.get(id)}`); },
  picks() {
    const MARK = { love: '♥ love', fine: '✓ fine', no: '✗ no' }, d = new Date().toISOString().slice(0, 10), rows = [];
    for (const [id, def] of Object.entries(this.defs)) {
      const v = def.opts.map(([k, label]) => this.votes[id + ':' + k] ? `${k} (${label}): ${MARK[this.votes[id + ':' + k]]}` : null).filter(Boolean);
      rows.push(`${def.name}: playing ${this.get(id)}${v.length ? ' · ' + v.join(' · ') : ''}`);
    }
    return `MY PICKS (${d}): ` + rows.join(' | ');
  },
  // the pause menu's page (built once; index.html has the empty section)
  build() {
    const box = document.getElementById('try-rows'); if (!box || box.dataset.built) return this.sync(); box.dataset.built = '1';
    for (const [id, def] of Object.entries(this.defs)) {
      const row = document.createElement('div'); row.className = 'try-row'; row.dataset.id = id;
      row.innerHTML = `<div class="try-h">${def.name}</div><div class="try-w">Where: ${def.where}${def.coop ? ' · in co-op, both of you should pick the same' : ''}</div><div class="try-opts"></div><div class="try-what"></div><div class="try-vote"></div>`;
      const opts = row.querySelector('.try-opts');
      for (const [k, label] of def.opts) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'mi try-opt'; b.dataset.k = k; b.innerHTML = `<span class="mi-k">${k} · ${label}</span>`;
        b.addEventListener('click', () => { this.set(id, k); Sound.ui(); this.sync(); }); opts.appendChild(b);
      }
      const vote = row.querySelector('.try-vote');
      for (const [mark, label] of [['love', '♥ love it'], ['fine', '✓ fine'], ['no', '✗ no']]) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'mi try-vb'; b.dataset.mark = mark; b.innerHTML = `<span class="mi-k">${label}</span>`;
        b.addEventListener('click', () => { this.vote(id, this.get(id), mark); Sound.ui(); this.sync(); }); vote.appendChild(b);
      }
      box.appendChild(row);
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
      row.querySelector('.try-what').textContent = `${cur}: ${opt[2]}`;
      const mine = this.votes[id + ':' + cur];
      for (const b of row.querySelectorAll('.try-vb')) b.setAttribute('aria-pressed', b.dataset.mark === mine);
    }
  },
};
Variant.load();
