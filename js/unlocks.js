// ─── Counterstance · unlock gating: what the story has given you (CS-032) ───────────────────────────────────────────────────────────────
// Chapters 3 and 4 grant theirs from js/unlockbeats.js, at their beats. The card: "start with walk, sprint, the basic string, a level-1 charge and a tier-1 Counter; everything else unlocked by the story, each
// with a showcase room" (the user agreed to the system and the order, 2026-09-28: docs/STORY.md, "A proposed order (to react to)").
// HQ, 2026-10-27: "one table the story reads ... Unlocks.has(id) gates each ability where it is pressed (the press does nothing, no message),
// Unlocks.grant(id) from the story with the staged first use ... saved with the campaign, co-op shared (the host's set for both), the arcade
// and the Playground everything". HQ's call: the dash joins the starting set (the club's tutorial teaches it, and it shares sprint's key).
// One row per ability, in the story's order; each names where its press is gated (site) or that it is always yours (start). A row whose
// chapter is not built yet waits for it (UNLOCK_BUILT), as does a row whose beat is not built (wait); the check "unlock table" walks it
// against the code: every Unlocks.has/go id is a row, every row is gated somewhere or is the start's, every built chapter's row is granted
// by the story somewhere.
// Only the campaign gates (not exploring); localhost first (DEV_HOST): production keeps everything until HQ promotes it.
// For the story: Unlocks.grant(id, onFirst) (the host; saved, sent to the guest), onFirst(id) runs once for the pair on the first use after
// it, whichever machine's (a guest's first use sends one message, the host runs it; HQ, 2026-10-28: in co-op the Flame Dance is often the
// guest's), on that use's frame on the host (a Counter's: the hand's, where the bowstring lands, CS-020) and saved as used; the story stages
// the moment for both machines from it. Unlocks.has(id) asks; Unlocks.go(id) asks for a press that starts it.
'use strict';

const UNLOCKS = [
  // the start: the montage and the club teach them
  { id: 'walk', at: 'start', what: 'walk and run' },
  { id: 'sprint', at: 'start', what: 'the sprint, its rush (the charged sprint), the wall run, the climb, the vault' },
  { id: 'dash', at: 'start', what: 'the dash and the step back (Clyde: the blasts that move him)' },
  { id: 'jump', at: 'start', what: 'the jump and the double jump (not in the order: the montage\'s)' },
  { id: 'string', at: 'start', what: 'the basic string, its rising cut, the catch cut, the air lunge, the finisher (Clyde: his gun-fu, the boot, the props, the reload)' },
  { id: 'parry', at: 'start', what: 'the parry and the guard' },
  { id: 'wall', at: 'start', what: 'the Wall (the parry carried)' },
  { id: 'charge1', at: 'start', what: 'the level-1 charge (Vee: the pass-through cut; Clyde: two shells loaded)' },
  { id: 'counter1', at: 'start', what: 'a tier-1 Counter (Vee: the Release; Clyde: his first)' },
  // every movement ability from the start (the user, 2026-11-01: "Why do I not have access to all movement abilities in the longstreet... the
  // whole point of long streets is to have a good long exploration of movement abilities"; on HQ's proposal, "Yes, all movement"): the story's
  // beats still grant them, each a staged moment played once on its next use (day2.js's slope and bridge, unlockbeats.js's works), never a lock
  { id: 'slide', at: 'start', what: 'the slide, the landing slide, the vault\'s slide (Clyde: Apex\'s, and the Power Slide)', site: 'movement.js (C), heavy.js (the Power Slide)' },
  { id: 'grapple', at: 'start', what: 'the grapple (Clyde: the meathook)', site: 'movement.js (X)' },
  { id: 'chargedJump', at: 'start', what: 'the charged jump (Clyde: the held launch)', site: 'movement.js' },
  { id: 'bigAir', at: 'start', what: 'big air: the long flight\'s stretched clock', site: 'movement.js' },
  { id: 'dive', at: 'start', what: 'the dive (Clyde: the meteor)', site: 'movement.js (C held in the air)' },
  { id: 'diveWave', at: 'start', what: 'the dive\'s wave', site: 'movement.js' },
  // the story's (the Q wheel's six placed by HQ, 2026-10-28, FB-1077: each where it is taught or first needed)
  { id: 'heal', at: 'club', when: 'the club\'s reunion, where it is taught', what: 'heal (Q)', site: 'abilities.js' },
  { id: 'revive', at: 'club', when: 'the club\'s reunion, Vee down and brought back', what: 'revive (Q; standing beside a downed partner revives them always)', site: 'abilities.js' },
  { id: 'shield', at: 'ch2', when: 'Day 2, the 18:17 street', what: 'shield (Q)', site: 'abilities.js' },
  { id: 'flameDance', at: 'club', when: 'the club, the police wave (beat 6)', what: 'the Flame Dance, tier 2 (Clyde: his second Counter)', site: 'counters.js counterForm' }, // (granted at the police wave by Club.flameDance, which stages its first use)
  { id: 'charge2', at: 'ch3', when: 'Chapter 3, early', what: 'charge level 2 (Vee: the spray and its chain; Clyde: the slug, three shells and more)', site: 'vee.js iai, clyde.js' },
  { id: 'followup', at: 'ch3', when: 'Chapter 3, early', what: 'the follow-up after a launch (FOLLOW)', site: 'vee.js, player.js' },
  { id: 'launch', at: 'ch3', when: 'Chapter 3, early, with charge level 2', what: 'launch (Q)', site: 'abilities.js' },
  { id: 'wheel', at: 'ch3', when: 'Chapter 3, late', what: 'the wheel (Vee)', site: 'vee.js' },
  { id: 'lance', at: 'ch4', when: 'Chapter 4', what: 'lance (Q)', site: 'abilities.js' },
  { id: 'thunderclap', at: 'ch3', when: 'the roof at 00:17: Hal\'s module teaches the Counter tiers above 1 (roof.js; the storyboard wins, HQ)', what: 'Thunderclap and Flash, the map (Clyde: his third Counter)', site: 'counters.js counterForm' },
  { id: 'charge3', at: 'ch5', when: 'Chapter 5, late', what: 'charge level 3 (Vee: the chase, the beam; Clyde: the breach and the cannon, five shells and more)', site: 'vee.js iai, heavy.js' },
  { id: 'blink', at: 'ch5', when: 'Chapter 5, late', what: 'the blink behind the one the beam found', site: 'vee.js' },
  { id: 'surge', at: 'ch5', when: 'Chapter 5', what: 'surge (Q)', site: 'abilities.js' },
  { id: 'star', at: 'ch6', when: 'Chapter 6', what: 'the Star (Clyde: the Sun Gun and the Gigaflare)', site: 'counters.js counterForm' },
  { id: 'finale', at: 'ch7', when: 'Chapter 7', what: 'the finale\'s Counter (not built)', site: null },
];
const UNLOCK_BUILT = new Set(['start', 'club', 'ch2', 'ch3', 'ch4']); // the chapters the story has built: their rows must be granted by it
const COUNTER_UNLOCK = { kagura: 'flameDance', thunder: 'thunderclap', star: 'star' }; // a Counter's form (counters.js) → its row

const Unlocks = {
  row: Object.fromEntries(UNLOCKS.map((r) => [r.id, r])), firsts: {}, sent: new Set(), // (firsts: the story's onFirst per id, the host's; sent: a guest's first uses told)
  // gating holds in the campaign only (not exploring), on localhost until HQ promotes it
  get on() { return DEV_HOST && typeof Game !== 'undefined' && Game.mode === 'campaign' && !(typeof Campaign !== 'undefined' && Campaign.explore); },
  known(id) { return !!this.row[id]; },
  has(id) { const r = this.row[id]; if (!r || !this.on || r.at === 'start') return true; return Campaign.got.includes(id); },
  // a press that starts the ability: has(), and its first use since the story granted it runs the story's staging
  go(id) {
    if (!this.has(id)) return false;
    if (this.on && Campaign.fresh.includes(id)) { if (Net.guest_) { if (!this.sent.has(id)) { this.sent.add(id); Net.send('ev', { t: 'unlockUse', id }); } } else this.first(id); }
    return true;
  },
  // the first use, once for the pair (the host's: its own press, or a guest's message): the story's staging, then saved as used
  first(id) {
    if (Net.guest_ || !Campaign.fresh.includes(id)) return; Campaign.fresh = Campaign.fresh.filter((k) => k !== id);
    const f = this.firsts[id]; delete this.firsts[id]; if (f) { try { f(id); } catch (e) { console.error(e); } }
    Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true);
  },
  // the story gives it (the host's: saved with the campaign, sent to the guest at once)
  grant(id, onFirst = null) {
    if (!this.known(id) || typeof Campaign === 'undefined' || Net.guest_) return false;
    if (!Campaign.got.includes(id)) { Campaign.got.push(id); Campaign.fresh.push(id); } if (onFirst) this.firsts[id] = onFirst;
    if (Game.mode === 'campaign' && !Campaign.explore) { Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); }
    return true;
  },
  // what a Counter of this form needs (counters.js): its row, or the tier-1's
  counter(form) { return COUNTER_UNLOCK[form] || 'counter1'; },
};
