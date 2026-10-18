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
    // 2026-10-17 (the user: "I want these references studied endlessly in hopes that our characters and look, move, feel and sound
    // anything like them"; HQ's job from RESEARCH "Jhanzou's Combat Gods", part 7's four ⚠ standards): the films' presentation beside
    // today's; developer-only until the user picks. fx.js CG holds the timings. (2026-10-18: its smear built in, the user: "I really like the
    // new sword trail, the whitish one? It's sick!", FB-975; the rest of it, never named, stays here to pick: rig.js Smear, fx.js crescent)
    combatGods: { dev: true, name: 'Combat Gods: the clash, kills, the jolt', short: 'Combat Gods', group: 'both',
      opts: [['A', "Today's", 'the clash, kills and the shake as they are'], ['B', "The films'", "a clash in three layers (the whole frame washed white for a frame or two, a thin ring, spark dots that hang and drift); one dark frame on every kill (never a parry: its lights-out stays); a heavy blow jolts the frame about 1% for three or four frames and then it's still, instead of the shake (the parry's snap stays)"]] },
    // CS-190, 2026-10-17 (the user: "experiment with eyes as well to see if we can convey emotions that way, like how combat gods do in those
    // videos. Eyes alone can convey so much!"): two lights on each shadow head, the expression from the body (dress.js, the eyes). A mockup
    eyes: { dev: true, name: 'Eyes', short: 'Eyes', group: 'both',
      opts: [['A', 'None', 'the shadow heads as approved: no face'], ['B', "The films'", "two lit shapes in the hero's white and nothing else on the face: calm, focus in a fight, a squint on a charge, hurt, a glare on the Counter, and a blink"], ['C', 'Combat mode', "the films' eyes, turning the canon's red in a fight after a beat dark (the implant's combat mode), back to white when calm"]] },
    // CS-050 and CS-222, 2026-10-17 (HQ's brief, from RESEARCH "Jhanzou's Combat Gods" part 8's sound table): the films' hit sounds beside
    // Classic; developer-only until the user picks. audio.js "Combat Gods hits" holds the recipes
    cgHits: { dev: true, name: 'Combat Gods hits', short: 'CG hits', group: 'both',
      opts: [['A', 'Classic', 'the hit sounds as they are'], ['B', "The films'", "weight as the sub's length and the snap's height (a light cut or clash about 40 ms of sub, a heavy 300 ms, the finisher a crack and a low tone held most of a second); no ring on a hit (the parry keeps its ring); a heavy cut's whoosh rising into the contact and the music dipping under it; everything on the contact, nothing waiting out the freeze"]] },
    // 2026-10-14 (the user: "rework the settings and menus ... a little chaotic and unintuitive to use"): Settings as a panel over the game,
    // or the whole screen as The Last of Us Part I on PC lays it out (shell.js, body.menu-full)
    // 2026-10-18 (the user: "I asked an image gen model to create a reference sheet for both Vee and Clyde's face shape that I want"; a pass
    // matched to the films before it missed and went): each hero's head, today's beside the sheet's (dress.js HEAD_SHEET; the shape alone,
    // the eyes are their own row); developer-only until the user picks
    veeHead: { dev: true, name: 'Vee: her head', short: 'Head', group: 'vee', onSet: () => Variant.rebuild('vee'),
      opts: [['A', "Today's", 'her head as approved'], ['S', 'The sheet', "the face shape from your sheet: a long inverted teardrop, widest at the temples, straight in to a fine pointed chin; from the side a deep skull behind a sloped face, the chin well in front of a slim neck; no ears"]] },
    clydeHead: { dev: true, name: 'Clyde: his head', short: 'Head', group: 'clyde', onSet: () => Variant.rebuild('clyde'),
      opts: [['A', "Today's", 'his head as approved'], ['S', 'The sheet', "the face shape from your sheet: a long head, the jaw coming in in straight lines to a squared chin; from the side one flat plane from the brow to the chin, a tall skull, a wide neck; no ears"]] },
    // 2026-10-18 (the user: "can we try the Alien X heads too? Like the little horns? Exactly like the design sheet? Instead of our current
    // hair? We have been struggling with hair, so maybe that's the solution??"): the horns of the user's sheets beside the approved hair, per hero,
    // on either head (dress.js HORNS); developer-only until the user picks
    veeCrown: { dev: true, name: 'Vee: her crown', short: 'Crown', group: 'vee', onSet: () => Variant.rebuild('vee'),
      opts: [['A', 'Hair', 'her hair as approved (Fuller v2)'], ['H', 'Horns', "the horns of your sheet instead: the centre spike straight up from the forehead, the outer two from the temples sweeping out and back, then up; rigid, the hair gone"]] },
    clydeCrown: { dev: true, name: 'Clyde: his crown', short: 'Crown', group: 'clyde', onSet: () => Variant.rebuild('clyde'),
      opts: [['A', 'Hair', 'his hair as approved'], ['H', 'Horns', "the horns of your sheet instead: the centre straight up and arcing back over his skull, two shorter outer ones out then up, two small inner ones curving in; rigid, the hair gone"]] },
    menuLayout: { name: 'Settings: the layout', short: 'Layout', group: 'both', onSet: (k) => document.body.classList.toggle('menu-full', k === 'full'),
      opts: [['panel', 'Panel', 'Settings in a panel over the game, as today, made calmer'], ['full', 'Full screen', 'Settings over the whole screen, bigger: the sections large down the left, the settings in the middle, the live picture on the right (The Last of Us Part I on PC)']] },
    // Q139, 2026-10-15 (the user: "Make it a trial option"): rule 2 caps a parry's freeze at 55 ms; should the same cap hold every freeze?
    freezeCap: { name: 'The freeze on a hit', short: 'Freeze', group: 'both',
      opts: [['A', "Today's", "only a parry's freeze is capped at 55 ms; a kill holds up to about 160 ms, the dive's landing up to 300 ms"], ['B', 'Every freeze 55 ms', "kills, landings and big hits hold no longer than a parry: 55 ms at most"]] },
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
