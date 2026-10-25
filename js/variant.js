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
    // CS-202, 2026-10-25 (the user, 2026-10-07: "Also not a fan of the earth's rings still", FB-407; FB-440: "make it super obvious that Earth
    // is humanity's prized possesion ... the most decorated, followed closely by Mars"): two takes on the title's Earth beside today's.
    // Developer-only until HQ picks; title.js RK holds them (the title reads it every frame: switch it and watch the opening again)
    earthRings: { dev: true, name: "Title: Earth's rings", short: 'Earth', group: 'both',
      opts: [['A', "Today's", 'one ring on the equator with its elevators, seen edge-on from the opening, six hubs, the stations round it'], ['B', 'The crown', 'the rings done right: a hair of glass with one lit rail and its stations strung on it like pearls; the equatorial ring with its elevators climbing, and a polar ring opened toward the camera as a halo'], ['C', 'The capital', 'no rings: the night side ablaze, a second swarm of stations and traffic streaking between them, eight elevators standing off the equator to their stations; from afar a warm glint that outshines the planets, Mars the lesser']] },
    // CS-050 and CS-222, 2026-10-17 (HQ's brief, from RESEARCH "Jhanzou's Combat Gods" part 8's sound table): the films' hit sounds beside
    // Classic; developer-only until the user picks. audio.js "Combat Gods hits" holds the recipes
    cgHits: { dev: true, name: 'Combat Gods hits', short: 'CG hits', group: 'both',
      opts: [['A', 'Classic', 'the hit sounds as they are'], ['B', "The films'", "weight as the sub's length and the snap's height (a light cut or clash about 40 ms of sub, a heavy 300 ms, the finisher a crack and a low tone held most of a second); no ring on a hit (the parry keeps its ring); a heavy cut's whoosh rising into the contact and the music dipping under it; everything on the contact, nothing waiting out the freeze"]] },
    // CS-222, FB-1019, 2026-10-19 (the user: "maybe Clyde's parry should have different sound than Vee's parry ... His is heavy and
    // brutish. Similarly, I really want him to have varried parrying, parry some hits with his legs, others with arm, some with his hand, some
    // with his knees. Kick some hits away, punch or elbow the orhers down"): the limb picked by the blow and his motion, and his impact leading
    // the sound with the ring kept under it, shorter and darker. Developer-only until the user picks (clyde.js Limbs, audio.js pBrute)
    cParry: { dev: true, name: 'His parries', short: 'Parries', group: 'clyde', coop: true,
      opts: [['A', "Today's", 'the knife-hand for most blows, the forearm for the bigger, the knee and the elbow only for bosses and heavy blows; the ring over his limb'], ['B', 'Varied and heavy', "the limb picked by the blow and how he's moving: in the air or on the move, knees and kicks; planted, the hand, the elbow driven down, the fist punched down; at his shins, kicked away; a quick run goes hand, elbow, knee, kick. His impact leads the sound, a different one per limb (the hand's crack, the elbow's crunch, the knee's and the shin's thud), the ring under it, shorter and darker"], ['C', 'From the films', "the films' three shapes (FB-1035, the pitch of 2026-10-22): the Trap, a light or medium blow on the hand or forearm with the body still as the hand crosses and the after-pose held a beat; the Sink, a heavy check held a level lower on the spot instead of skidding back, to the knee only against a boss's heaviest; the Catch, a boss's heavy caught between the open hand and the gun's barrel and held while the sparks drift, until you press anything; the sound as Varied's"]] },
    // (2026-10-19, FB-1014, the user: "I thought I already gave a verdict on those....": HQ's picks built in, production too, the rows
    // gone with their losing code: Combat Gods: the clash, kills, the jolt (the films' clash wash, ring and dots, a kill's one dark frame,
    // a heavy blow's jolt in place of the shake: fx.js CG), The freeze on a hit (today's: only a parry capped at 55 ms), Settings: the
    // layout (the panel; full screen gone), and Settings → Light shafts look (Beams, shafts.js; the screen filter and Blades gone).)
    // (2026-10-17, the user: "all of Vee's animation progress so far is approved and can go live" (FB-938): Vee's animation pass is her plain
    // behaviour, its row gone with the eight it held (the motion pass, the legs, the frame a hit holds, the cut's weight, the ink, the sprint,
    // the dive) and every path they gated off; and Q167 picked (FB-939): Driven, Directed, By material, Soft and floored, built in that night
    // with Title: devil 1 (approved 2026-10-16), the rows and every other version's code gone (the user: "I still see a bunch of trial
    // options I already approved", FB-965), and the blind test with them ("more or less never used ... It's clutter").)
    // (2026-10-13, night: the SFX pass's rows went with it (Sounds, Fight bed: "get rid of it"), the ink phrase's (invisible) and the meteor's
    // (Upright, then over approved).)
    // (the cleanup of 2026-10-07, the user: "Go for it, clean up": the six hidden design rows and their losing code went (the old outfits,
    // the suit as tubes, Clyde's old bodies, the hit frame and the blade's path), and the two picked rows (Reactive everything, Speed hits:
    // on, their off paths gone). Clyde's kit went 2026-10-09 (the shotgun "fully approved"); the curves row went 2026-10-08, "Keep")
  },
  v: {},
  // (rev 2, 2026-10-06: the picks saved before the re-cut were made blind, "I have no idea what am turning off or on": dropped once)
  REV: 2,
  load() { try { const s = JSON.parse(localStorage.getItem('cs3_variants') || '{}'); if (s.rev === this.REV) this.v = s.v || {}; else { this.v = {}; this.save(); } } catch (e) { /* storage blocked: defaults */ } },
  save() { try { localStorage.setItem('cs3_variants', JSON.stringify({ rev: this.REV, v: this.v })); } catch (e) { /* fine */ } },
  def(id) { const d = this.defs[id]; return d ? d.def || d.opts[0][0] : 'A'; },
  get(id) {
    const d = this.defs[id];
    if (d?.dev && !DEV_HOST) return this.def(id); return (d && this.v[id] && d.opts.some((o) => o[0] === this.v[id])) ? this.v[id] : this.def(id);
  },
  is(id, key) { return this.get(id) === key; },
  set(id, key) { const d = this.defs[id]; this.v[id] = key; this.save(); if (d && d.onSet) d.onSet(key); },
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
// The films' eyes picked, 2026-10-24: a saved trial choice can no longer hide them or colour them red.
if ('eyes' in Variant.v) { delete Variant.v.eyes; Variant.save(); }
