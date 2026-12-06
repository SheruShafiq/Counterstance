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
    diveFx: { def: 'shipped', name: 'Dive effects', short: 'Dive FX', group: 'both',
      opts: [['shipped', 'Shipped', 'the original descent, crater and wave'],
        ['astra', 'Astra', 'boot plasma, a rolling dust front and a gold blade pillar'],
        ['hybrid', 'Hybrid', 'boot plasma and a gold pillar with the original crater dust and wave ring']],
      onSet() { DiveFX.select(); } },
    // (2026-12-04, the user: "Ultra speed also doesn't feel great to control and she's still a little too floaty": movement.js TIGHT)
    rushControl: { def: 'tight', name: 'Rush control', short: 'Rush', group: 'vee',
      opts: [['shipped', 'Shipped', 'the charged sprint steers as it did'],
        ['tight', 'Tight', 'the charged sprint grips: it turns where you point without losing speed, brakes on a reversal, and drops back to the ground at once']] },
    // (2026-12-05, the user: "the speed lines are still poorly executed... they tilt alongside Vee when am turning her": webgpu/speedfx.js buildAir)
    speedLines: { def: 'world', name: 'Speed lines', short: 'Lines', group: 'vee',
      opts: [['shipped', 'Shipped', 'fine lines of air at the frame\'s sides and corners, in loose gusts, streaming past the camera (since 2026-12-05 pinned in the world round the camera\'s line, not painted on the screen: they sweep across the frame as it turns)'],
        ['world', 'World', 'streaks of air pinned in the world round her line, rushing past her and the props as she goes, more and longer the faster she runs; the white slipstreams off her thinner and shorter']] },
    // (2026-12-05, the rush's effects as a whole: "The FX need alot of improvement"; bold, clean, every mark tied to a force: webgpu/speedfx.js, veemove.js supersonicFx)
    rushFx: { def: 'shipped', name: 'Rush effects', short: 'Rush FX', group: 'vee',
      opts: [['shipped', 'Shipped', 'the rush\'s effects as they are'],
        ['clean', 'Clean', 'fewer, cleaner marks: the slipstreams off her a short taper that ends before the camera, the ground wake a low skim with no tall white crests, the vapour cone\'s arc over the frame faint, no needles of air round her (the speed lines carry the air), a gear shift one shock and its ring without the extra hoop']] },
    // (2026-12-05, the user: "the charging pose on Vee for high jump, and charged sprint need to be reviewed and improved upon"; round 2, Coiled
    // rejected: "her arms are just kinda pointing downwards, doesn't feel like she's preparing to be launched at inhuman pace": veemove.js blocksC, coilC;
    // round 4, 2026-12-06: Bow retired ("her face is literally upside down", "her legs are seeping into the ground", "her model is squeezed outwards"); Iai rebuilt)
    chargePose: { def: 'shipped', name: 'Charge poses', short: 'Charge', group: 'vee',
      opts: [['shipped', 'Shipped', 'the charge poses as they were'],
        ['iai', 'Iai', 'quiet and compact, both hands on the sword: the rush charge an arrow (a short stagger, a quarter turn that shows the saya, the left thumb at its mouth and the right hand on the hilt, the elbow tucked, leaning into the runway); the high jump a coiled spring (more upright, the feet close, the heels rising); no squash while she holds it']] },
    // (2026-12-05, the user: the rush's sound "very shit at the moment"; recorded takes through fal, audio.js Rec, samples.js)
    veeSound: { def: 'shipped', name: 'Her sound', short: 'Sound', group: 'vee',
      opts: [['shipped', 'Shipped', 'her sound as it is'],
        ['recorded', 'Recorded', 'recorded takes: the rush in layers (a held charge; the break a crack, a sub boom and a rolling thunder; a boot strike with the ground thumping under every footfall at speed; air rushing and tearing past, higher as she goes faster; pressure cracks at the gear shifts; whooshes past posts; a heavy carve on hard turns; a grinding halt as it stops), and her steps, dash, jump, landings, swings, draw and sheathe']] },
    // (2026-11-23 / 2026-12-03, Void-Ronin Shotgunner: bare circuit torso + existing prints, sculpted topknot head, braided dark rope obi,
    // pleated hakama + waist flaps, left obsidian cyber-gauntlet, right forearm wraps + bicep band, dark cyber-greaves & heavy treaded boots;
    // B is now default, with A preserved as Legacy in Try options)
    cLook: { def: 'B', name: 'His look', short: 'Look', group: 'clyde',
      opts: [['A', 'Legacy', 'the earlier suit, baggy cargo joggers and leg wraps'], ['B', 'Void-Ronin', 'bare circuit torso, braided dark rope obi, pleated hakama, left cyber-gauntlet, obsidian cyber-greaves and treaded boots']],
      onSet() { applyClydeBody(); Variant.rebuild('clyde'); } }, // (his build changes with it: dress.js CLYDE_B_BUILD)
    // (2026-12-03, user verdict on Vee Beat 3B: Iansan-style Running Overdrive mid-sprint charge locked in with zero momentum kill;
    // unified supersonic sprinting built on Shock-Step Shear with zero arm-pumping and multi-layered procedural WebGPU speed FX)
    // (2026-11-01, HQ's call: The arcade rooftop → At night built in; the dusk rooftop gone with its code, js/world.js.)
    // (2026-10-25, HQ's pick: Title: Earth's rings → The crown built in, production too; today's metal rings and The capital gone with
    // their code, js/title.js.)
    // CS-050 and CS-222, 2026-10-17 (HQ's brief, from RESEARCH "Jhanzou's Combat Gods" part 8's sound table): the films' hit sounds beside
    // Classic; developer-only until the user picks. audio.js "Combat Gods hits" holds the recipes
    cgHits: { dev: true, name: 'Combat Gods hits', short: 'CG hits', group: 'both',
      opts: [['A', 'Classic', 'the hit sounds as they are'], ['B', "The films'", "weight as the sub's length and the snap's height (a light cut or clash about 40 ms of sub, a heavy 300 ms, the finisher a crack and a low tone held most of a second); no ring on a hit (the parry keeps its ring); a heavy cut's whoosh rising into the contact and the music dipping under it; everything on the contact, nothing waiting out the freeze"]] },
    // CS-222 (5), 2026-10-25 (the user, FB-258: "I love Sojourns boosted slide in air and on ground, I really want it badly in my actual gameplay
    // for Clyde too"; the card: "Sojourn's Power Slide beside the approved Apex slide"): developer-only until the user picks; A is the approved
    // slide, untouched (heavy.js powerSlide holds B)
    cSlide: { dev: true, name: 'His slide', short: 'Slide', group: 'clyde', coop: true,
      opts: [['A', 'Apex', 'the approved slide: C at speed, no timer, the friction takes it; Shift in it boosts; a jump out of a fast one launches him'], ['B', "Sojourn's Power Slide", "C from any speed: a fixed slide, 13 m in a second; jump out of it at any moment and the leap goes long, 11 m; two charges, each back in 7 s (out of them, C is the Apex slide as before); he shoots all the way and knocks up who he slides into"]] },
    // (2026-10-25, FB-1043, HQ's pick for the user (docs/FINISH.md): Clyde: His parries → From the films built in, production too, the row
    // gone with Today's and Varied's code; Varied's limb picks kept inside the films' three shapes.)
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
// The default keeps its original emitters and never imports the particle engine.
const DiveFX = {
  choice: 'shipped', module: null, loading: null, live: null,
  // Legacy emitter arguments draw from Sim. Keep evaluating them in every version
  // so choosing a look cannot change the enemy AI, damage rolls or replay seed.
  silent: { spark() {}, ember() {}, shard() {}, dust() {}, slashLine() {} },
  cracks(player, show, x, y, z, count, radius, options) {
    if (show) { player.groundCracks(x, y, z, count, radius, options); return; }
    // groundCracks rolls an angle, a length and three segment turns per branch.
    for (let i = 0; i < count * 5; i++) Sim.next();
  },
  activeDive() {
    return typeof Player !== 'undefined' && Player.J &&
      (Player.state === 'dive' || Player.state === 'meteor' || Player.state === 'heroLand' || Player.waveFront);
  },
  select() {
    this.live?.dispose();
    this.choice = Variant.get('diveFx');
    if (this.choice !== 'shipped') { this.load(); if (this.activeDive()) this.begin(Player); }
  },
  load() {
    if (this.module || this.loading || window.WGPU?.backend !== 'webgpu' || !Settings.get('motionFx')) return;
    const url = window.CS_ASSETS ? 'cs:webgpu/vfx-astra-dive.js' : new URL('js/webgpu/vfx-astra-dive.js', document.baseURI).href;
    this.loading = import(url).then(m => {
      this.module = m;
      if (this.activeDive()) this.begin(Player);
    })
      .catch(e => console.warn('Dive effects could not load', e.message))
      .finally(() => { this.loading = null; });
  },
  begin(P) {
    if (this.choice === 'shipped' || P !== Player || window.WGPU?.backend !== 'webgpu' || !Settings.get('motionFx')) return;
    if (!this.module) { this.load(); return; }
    if (!this.live) this.live = this.module.attachDive(P, this.choice, () => { this.live = null; });
    this.live.wake();
  },
  mode(P) {
    if (this.choice === 'shipped' || P !== Player || window.WGPU?.backend !== 'webgpu') return 'shipped';
    if (!Settings.get('motionFx')) return 'off';
    if (!this.live) this.begin(P);
    return this.live ? this.choice : 'shipped';
  },
};
Variant.load();
DiveFX.choice = Variant.get('diveFx');
// The films' eyes picked, 2026-10-24: a saved trial choice can no longer hide them or colour them red.
if ('eyes' in Variant.v) { delete Variant.v.eyes; Variant.save(); }
