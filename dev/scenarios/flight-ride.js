// The story's 00:50 flight ridden whole, stepped (CS-030, FB-1163; HQ's GO 2026-10-31): solo as Vee from the roof, the stand-in's own driving
// at the bars (Cycle.botDrive: how a solo Clyde rides it; late and over-steering, never a crash of its own), F if thrown. A frame from the play camera at every beat: the Long Streets' club
// end, the talk at 30%, the ramp, the talk at 70%, the Chapel Square easing past the lit chapel, the Lower Ring, the works' card.
//   node dev/tools/run.mjs dev/scenarios/flight-ride.js --size 1280x720   → dev/shots/fride_<beat>.png
const P = Player, o = { beats: [], crashes: 0 }, L0 = Partner.local; Partner.local = { active: false, on() {}, off() {} }; // (the stand-in lives in its own frame)
P.setHero('vee', true); PG.invulnerable = true; Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(0.3);
Cycle.flight(); __run(1.2); Cam.pitch = 0.18; // (the camera as the leg leaves it: behind her)
const beat = async (n) => { Game.draw(1 / 60); await __shot('fride_' + n); o.beats.push({ n, place: Campaign.place, clock: Campaign.clockText(), u: Cycle.story && +Cycle.story.u.toFixed(2), v: Cycle.bike && +Math.abs(Cycle.bike.v).toFixed(1), ease: Cycle.ease, aside: Dialogue.asides.slice(0, 2).map((a) => a.who + ': ' + a.text), taken: (Cycle.storyKids || []).length, folk: TownFolk.list.length }); };
await beat('1_club_end'); Cycle.on('crash', () => o.crashes++);
const want = { approach: [[0.33, '2_talk_30'], [0.5, '3_ramp'], [0.73, '4_talk_70']], chapel: [[0.12, '5_chapel']], ring: [[0.1, '6_ring'], [0.6, '7_ring_mid']] }, got = {};
hold('KeyW', true); const t0 = Time.game;
for (let i = 0; i < 60 * 120 && Campaign.place !== 'works'; i++) {
  if (P.state !== 'ride' && Cycle.trip && i % 20 === 0) { hold('KeyF', true); __run(2 / 60); hold('KeyF', false); }
  Cycle.botDrive = true; if (Cycle.bike && P.state === 'ride') { Cam.yaw += wrapAngle(Cycle.bike.yaw + Math.PI - Cam.yaw) * 0.06; } // (the camera eased behind her, as a player's mouse follows: rule 5 is the game's, this is the hand)
  __run(1 / 60);
  const S = Cycle.story; if (S && want[S.leg]) for (const [u, n] of want[S.leg]) if (!got[n] && S.u >= u) { got[n] = 1; await beat(n); }
}
Cycle.botDrive = false; hold('KeyW', false); o.secs = +(Time.game - t0).toFixed(1);
__run(0.8); await beat('8_works_card'); o.end = { place: Campaign.place, clock: Campaign.clockText(), explore: Campaign.explore };
Partner.local = L0; if (Cycle.story) { Cycle.story = null; Cycle.stop(); } o.errs = __errs.slice(0, 3);
return o;
