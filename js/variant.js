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
    // (the cleanup of 2026-10-07, the user: "Go for it, clean up": the six hidden design rows and their losing code went (the old outfits,
    // the suit as tubes, Clyde's old bodies, the hit frame and the blade's path), and the two picked rows (Reactive everything, Speed hits:
    // on, their off paths gone). What stays is unpicked: Clyde's kit ("good and wip"); the curves row went 2026-10-08, "Keep")
    parryDark: { // (2026-10-08, the user: "I think we make the parry too dark, or darkness is prolonged for too long, I still can't make heads or tails of how Clyde parries each hit")
      group: 'both', def: 'short', name: 'Parry darkness', short: 'parry dark',
      opts: [['long', 'as it was', 'every parry drops the world to almost black for half a second (a heavy one most of a second), and a flurry is fought in the dark'],
        ['short', 'half as long (new)', 'the same black, gone in half the time: a light parry a quarter of a second, a heavy one under half'],
        ['light', 'half as long, not as deep (new)', 'half the time, and the world keeps about a third of its light, so you see the heroes and the enemy through it']],
    },
    veeRush: { // (2026-10-08, the user: "Not a fan of new Vee's sprint, I like her accelerated steps ... I want more cooler poses, like naruto run or something similar from Demon slayer at high speed"; the CS-222 session's row, anims.js reads it)
      group: 'vee', def: 'naruto', name: 'Charged sprint', short: "Vee's sprint",
      opts: [['bound', 'bounding (the last one)', 'long bounding strides, about 5.5 a second, upright'],
        ['naruto', 'the Naruto run (new)', 'her fast steps back (about 10 a second), the chest pitched low and forward, both arms and the blade streaming straight back, afterimages at speed'],
        ['iai', 'Thunderclap (new)', "her fast steps, crouched lowest, both hands at her left hip on the hilt as if about to draw (Zenitsu's dash), her feet skimming the roof, golden afterimages"]],
    },
    clydeKit: {
      group: 'clyde', def: 'gun', name: 'Kit', short: "Clyde's kit",
      opts: [['gun', 'the gun (as he is)', 'the gun-first kit: the pistol, the ladder, his Counters'],
        ['heavy', 'the shotgun (new)', "all shotgun, every move a blast: Shift fires one behind him and throws him on (standing, one in front that kicks him back), a jump in the air fires one under him (beside an enemy, down into them; on a wall, into it), Shift in a slide blasts it on; no double jump, no dash. Hold attack, jump or Shift to load more shells into one blast; past the magazine, Weight buys them. A kill puts shells back (more for bigger ones, past the magazine); an empty gun reloads, slowly. X is the meathook (at an enemy, from the barrel; a shell on the bite, point blank as you arrive). C held in the air: the meteor. The ladder, each moving you its own way: the pump, the double barrel (10 parries, both barrels), the drum (30, a jetpack held), the howitzer (50, every blast explodes). Chained kills build a run; the one that reaches 8 is a finale. Z is the boot and props"]],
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
  set(id, key) { this.v[id] = key; this.save(); if (id === 'clydeKit' && typeof Player !== 'undefined' && Player.hero === 'clyde' && typeof HEROES !== 'undefined') { const was = key === 'heavy' ? HEROES.clyde : HEROES.clydeHeavy, now = Player.def; if (was && was !== now && was.leave) was.leave(Player); if (now && now.enter) now.enter(Player); } },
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
