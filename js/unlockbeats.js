// ─── Counterstance · the story's grants in Chapters 3 and 4 (CS-032) ─────────────────────────────────────────────────────────
// The unlock table (unlocks.js) gives each row a chapter; the club and Day 2 grant theirs in their own files. Chapters 3 and 4's are given
// here, at the beats they belong to, so the story's files stay their lanes' (HQ, 2026-10-30): the plug-in at 20:40 (Hal's module teaches the
// second charge, the follow-up and launch: "Chapter 3, early"), the roof's fight at 00:17 (the wheel: "Chapter 3, late"), the outer works
// at 01:40 (the charged jump and big air on arriving, a place of climbs and drops; lance at the seam), and the works' way on (the dive and
// its wave: "Chapter 4, late"). The host's grants (Unlocks sends them to the guest); silent, as every grant is. A save already past a beat's
// clock gets every row granted before it when it loads (a 21:45 save never sees the plug-in again). The guest's are the host's (campaignState).
'use strict';

{ const p0 = Day2.plugged; Day2.plugged = function () { const r = p0.apply(this, arguments); if (!Net.guest_) { Unlocks.grant('charge2'); Unlocks.grant('followup'); Unlocks.grant('launch'); } return r; }; }
{ const x0 = Rooftop.exchange; Rooftop.exchange = function () { const r = x0.apply(this, arguments); if (!Net.guest_) Unlocks.grant('wheel'); return r; }; }
{ const e0 = Chapter4.enter; Chapter4.enter = function () { const r = e0.apply(this, arguments); if (!Net.guest_ && this.beat()) { Unlocks.grant('chargedJump'); Unlocks.grant('bigAir'); } return r; }; }
{ const l0 = Chapter4.lay; Chapter4.lay = function () { const r = l0.apply(this, arguments); if (!Net.guest_) Unlocks.grant('lance'); return r; }; }
// the way on: the works' last phase, once the two of them turn from the wall toward the far exit
{ const t0 = Chapter4.tick; Chapter4.tick = function () { const r = t0.apply(this, arguments); const f = this.scene && this.scene.f;
  if (f && f.ph === 'on' && !f.diveGiven && !Net.guest_) { f.diveGiven = true; Unlocks.grant('dive'); Unlocks.grant('diveWave'); } return r; }; }
// a save past a beat: its rows on load (the beats themselves only fire when played)
{ const s0 = Campaign.start; Campaign.start = function () { const r = s0.apply(this, arguments);
  if (!Net.guest_ && Game.mode === 'campaign' && !this.explore) { const c = this.clock || 0;
    // every beat behind the save's clock (HQ, 2026-10-30: "a skipped beat loses its move for good" otherwise): the club's (a Day 2 save),
    // Day 2's (the slide at the yard's collapse, the grapple at the street, the shield at 18:17's turn), then Chapters 3 and 4's; idempotent
    if (c >= DAY2.MORNING) { Unlocks.grant('heal'); Unlocks.grant('revive'); Unlocks.grant('flameDance'); }
    if (c > DAY2.YARD) Unlocks.grant('slide'); if (c >= DAY2.WAVE) Unlocks.grant('grapple'); if (c > DAY2.TURN) Unlocks.grant('shield');
    if (c >= DAY2.PLUGGED) { Unlocks.grant('charge2'); Unlocks.grant('followup'); Unlocks.grant('launch'); }
    if (c > ROOFT.T) { Unlocks.grant('wheel'); Unlocks.grant('thunderclap'); } // (the roof itself grants the Counter tiers on entering: roof.js)
    if (c > CH4.WORKS) { Unlocks.grant('chargedJump'); Unlocks.grant('bigAir'); Unlocks.grant('lance'); Unlocks.grant('dive'); Unlocks.grant('diveWave'); } }
  return r; }; }
