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
    embodiedMotion: { dev: true, def: 'D', name: 'Body and contact', short: 'Body', group: 'both', onSet: () => Embodied.reset(),
      opts: [['A', "Today's", 'the approved motion'], ['B', 'Grounded', 'a supporting foot, running weight and force reactions; small wrist adjustments to nearby targets'], ['C', 'Elastic', 'the same support, with stronger compression and follow-through in the torso and head'], ['D', 'Driven', 'Grounded, and the hips drive every cut (weight back in the wind-up, forward and down onto the front foot at contact, the pelvis turning before the chest), a parry and a hit big enough to see (the hips dip, the chest is knocked back, the head snaps), and feet that step instead of sliding']] },
    embodiedImpact: { dev: true, def: 'B', name: 'Impact composition', short: 'Impact', group: 'both', onSet: () => ImpactScore.reset(),
      opts: [['A', "Today's", 'the approved effects and sound'], ['B', 'Directed', 'shared contact points for flashes and sound; narrow force accents; material sounds leave room for a parry']] },
    embodiedMaterials: { dev: true, def: 'B', name: 'Rubble contacts', short: 'Rubble', group: 'both',
      opts: [['A', "Today's", 'the current debris bounce'], ['B', 'By material', 'metal skips, wood slides, stone grips; fragments knock other pieces loose. Enable Directed for scrape and roll sounds']] },
    // 2026-10-14 (the user: "rework the settings and menus ... a little chaotic and unintuitive to use"): Settings as a panel over the game,
    // or the whole screen as The Last of Us Part I on PC lays it out (shell.js, body.menu-full)
    // CS-020, 2026-10-16 (the user: "Menu, title screen to menu, score it, and put it in the game, I'll test it there directly"): devil 1 as
    // the title's music, over the approved title sound (js/title.js MUS; dev/music/title-cue.mjs). On by default on localhost, never shipped
    titleMusic: { dev: true, name: 'Title: devil 1', short: 'Title music', group: 'both', def: 'on', onSet: (k) => { if (typeof Title !== 'undefined') Title.music(k === 'on'); },
      opts: [['off', "Today's", 'the approved title sound alone'], ['on', 'Devil 1', "devil 1's theme over it: the hook slowed to the pull-back, the cello landing on the devil's interval as the system blooms, quiet for the flight, devil-idle under the menu"]] },
    // 2026-10-17 (the user: "I want these references studied endlessly in hopes that our characters and look, move, feel and sound
    // anything like them"; HQ's job from RESEARCH "Jhanzou's Combat Gods", part 7's four ⚠ standards): the films' presentation beside
    // today's; developer-only until the user picks. fx.js CG holds the timings
    combatGods: { dev: true, name: 'Combat Gods presentation', short: 'Combat Gods', group: 'both',
      opts: [['A', "Today's", 'the smear, the clash, kills and the shake as they are'], ['B', "The films'", "every cut's smear a solid white crescent filling the swing from the hilt, gone in about a tenth of a second; a clash in three layers (the whole frame washed white for a frame or two, a thin ring, spark dots that hang and drift); one dark frame on every kill (never a parry: its lights-out stays); a heavy blow jolts the frame about 1% for three or four frames and then it's still, instead of the shake (the parry's snap stays)"]] },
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
    // 2026-10-17 (the user: "her face shape, also clyde's shape still look a bit unnatural. Combat god's face guide or any of the previous
    // alien x examples are still great guides to match from"): each hero's head, today's beside one matched to the references (dress.js
    // VEE_HEAD_B, CLYDE_HEAD_B: the shape alone, still no face); developer-only until the user picks
    veeHead: { dev: true, name: 'Vee: her head', short: 'Head', group: 'vee', onSet: () => Variant.rebuild('vee'),
      opts: [['A', "Today's", 'her head as approved'], ['B', 'Matched', "an inverted egg as image 20's and the Combat Gods heads: the cheeks tapering at once into a long V to a fine chin, the chin less of a visor from the side, the skull a touch fuller"]] },
    clydeHead: { dev: true, name: 'Clyde: his head', short: 'Head', group: 'clyde', onSet: () => Variant.rebuild('clyde'),
      opts: [['A', "Today's", 'his head as approved'], ['B', 'Matched', "Alien X's male head and the Combat Gods men: a longer head, the jaw clearly narrower than the skull and square at its angle, a squared chin, so the neck shows under it"]] },
    menuLayout: { name: 'Settings: the layout', short: 'Layout', group: 'both', onSet: (k) => document.body.classList.toggle('menu-full', k === 'full'),
      opts: [['panel', 'Panel', 'Settings in a panel over the game, as today, made calmer'], ['full', 'Full screen', 'Settings over the whole screen, bigger: the sections large down the left, the settings in the middle, the live picture on the right (The Last of Us Part I on PC)']] },
    // Q139, 2026-10-15 (the user: "Make it a trial option"): rule 2 caps a parry's freeze at 55 ms; should the same cap hold every freeze?
    freezeCap: { name: 'The freeze on a hit', short: 'Freeze', group: 'both',
      opts: [['A', "Today's", "only a parry's freeze is capped at 55 ms; a kill holds up to about 160 ms, the dive's landing up to 300 ms"], ['B', 'Every freeze 55 ms', "kills, landings and big hits hold no longer than a parry: 55 ms at most"]] },
    // CS-238 step 5, 2026-10-15: the rig's limits (rig.js ik3): the limbs ease towards straight and never fold past a body's range; the hands and
    // feet land a little differently, the blade with them (coop: the pose stream carries the same channels, the joints differ)
    rigLimits: { dev: true, coop: true, def: 'on', name: "The limbs' limits", short: 'Limits', group: 'both', onSet: (k) => { RIG.limits = k === 'on'; },
      opts: [['off', "Today's", 'the arms and legs as today: straight the moment they reach, and folding as far as a pose asks'], ['on', 'Soft and floored', 'a limb eases into straight instead of snapping to it, and an elbow or knee stops where a body does']] },
    // (2026-10-17, the user: "all of Vee's animation progress so far is approved and can go live" (FB-938): Vee's animation pass is her plain
    // behaviour, its row gone with the eight it held (the motion pass, the legs, the frame a hit holds, the cut's weight, the ink, the sprint,
    // the dive) and every path they gated off; and Q167 picked (FB-939): Driven, Directed, By material, Soft and floored are the defaults,
    // Today's (A) kept until Codex's current pass on embodied.js lands, then it comes out.)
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
    if (d?.dev && !DEV_HOST) return this.def(id); return (d && this.v[id] && d.opts.some((o) => o[0] === this.v[id])) ? this.v[id] : this.def(id);
  },
  is(id, key) { return this.get(id) === key; },
  set(id, key) { const d = this.defs[id]; this.v[id] = key; this.save(); if (d && d.onSet) d.onSet(key); },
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
    for (const g of Object.keys(G)) { const r = Object.entries(this.defs).filter(([, def]) => !def.hide && def.group === g).map(([id, def]) => `${def.name} ${this.label(id)}`); if (r.length) rows.push(`${G[g]}: ${r.join(' · ')}`); }
    const off = this.active().filter((t) => !rows.join(' ').includes(t)); if (off.length) rows.push('also: ' + off.join(' · '));
    const bl = Object.entries(this.votes).filter(([id, v]) => v && v.blind && this.defs[id]).map(([id, v]) => `${this.defs[id].name}: ${(this.defs[id].opts.find((o) => o[0] === v.picked) || [0, v.picked])[1]} (of ${v.of}, ${v.at})`); if (bl.length) rows.push('picked blind: ' + bl.join(' · '));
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
