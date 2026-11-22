// ─── Counterstance · the townspeople's lines (CS-031's remainder, HQ 2026-10-30) ─────────────────────────────────────────────────────────
// The board: "the Hollow Knight approach (short, NPCs changing per visit)". Each person TownFolk stands in a place (town.js; story.js's Pod
// Row) has a few lines of their own: one shows over them as you walk past, never a prompt to press (HQ, 2026-10-30, the user's first play:
// "Not enjoying the whole hold F"). They change two ways: with the story's time (A: Day 1, before the club; N: the night after it, nobody
// knows yet; B: from the morning, the feed's "crowd incident" out; C: Day 3 on, the quarantine, the town indoors: its doors talk, TOWN_DOORS
// in townlife.js) and with each pass inside it (the next line, the last one repeating).
// Matched to a spot by its place and where it stands, so a builder reordering its people moves nothing. Short, ordinary and in canon
// (PROJECT0 §2, §6: the gate always five years out, the curated feed, unplugging, spare parts, a church that struggles to matter).
// Co-op: the host decides (either hero walking past), shows it and sends it; the guest shows it over its own copy of that person.
'use strict';

const TOWN_LINES = {
  chapel: [
    { at: PLANNED_PLACES ? [30.8, -5.6] : [-5.6, 33.4], A: ['The benches are heated. That\'s most of my faith, honestly.', 'Third service this week. Six of us. He preached like it was full.', 'Go on, the club\'s that way. I won\'t tell him.'],
      B: ['They lit candles for the club. Thirty-one. Wax, in this century.', 'He read every name out. Took eleven minutes. Nobody left.'] },
    { at: PLANNED_PLACES ? [31.9, -6.4] : [-4.5, 32.6], A: ['She comes for the benches. I come for her.', 'I switched my overlay off in there once. It\'s just a room. Nice room.', 'Don\'t tell her I said that.'],
      B: ['My sister\'s boy was there. He\'s in a pod with new lungs.', 'He wants his old ones back. Says the new ones feel borrowed.'] },
    { at: PLANNED_PLACES ? [-5, 40] : [-6.4, 26.7], A: ['Gate\'s five years out. It\'s been five years out since I was ten.', 'Someone pinned up "LOST: DOG". Who has a dog on Pluto?', 'It\'s my dog. Don\'t laugh.'],
      B: ['Board\'s full of names today. Someone keeps pinning up faces.', 'The feed took the list down. The board didn\'t.'] },
    { at: PLANNED_PLACES ? [2.4, 4.4] : [1.6, -3.2], A: ['My overlay paints this square as a cathedral. You\'re in concrete? Brave.', 'I turned mine off once. The Heart looked smaller. I put it back on.'],
      B: ['I keep the overlay on now. All the time.', 'Everything\'s fine under the paint. I checked. Twice.'] },
    { at: PLANNED_PLACES ? [14, 38] : [12, 10], A: ['Unplugged since Tuesday. Stairs are so long.', 'Did long division by hand today. Took an hour. Best hour of my week.'],
      B: ['Plugged back in this morning. I timed the feed. Eleven minutes behind.'] },
    { at: PLANNED_PLACES ? [14.8, 39] : [12.8, 11], A: ['He\'s unplugged, so I do his maths. That\'s marriage now.', 'He asked me what nine times seven was. Twice.'],
      B: ['We were going to go to that club. He wanted to sleep instead.', 'He\'s very smug about sleeping.'] },
    { at: PLANNED_PLACES ? [-20, 30] : [-6, -20], A: ['Pod\'s late. Pods are never late. So I\'m walking it. Me. Walking.', 'Eleven floors, no lift. My suit says I\'m fine. My knees disagree.'],
      B: ['Half the Ring didn\'t open today. Nobody\'s ordering anything.', 'Flowers, mostly. All to the Lower Ring.'] },
  ],
  approach: [
    // the busker by the market (townlife.js sets him down, Day 2 and Explore): the title's hook, heard somewhere, never caught whole (written)
    { at: [-11.5, 58], A: ['Heard this off a broadcast years back. Only ever caught four bars.', 'Tip jar\'s real. The tune isn\'t mine.', 'Same four bars all night. Nobody\'s noticed.'],
      B: ['Heard this off a broadcast years back. Only ever caught four bars.', 'Playing it slow today. Seemed right, after the club.', 'Tip jar\'s real. The tune isn\'t mine.'] },
    { at: [10.55, 205], A: ['Kitchen\'s on manual tonight. Tastes worse, costs more. They queue for it.', 'Eat first. Motor-off on an empty stomach is how people end up on the floor.'],
      B: ['Quiet day. Feed says stay in. Feed says a lot.', 'Noodles are still hot. Hot\'s something.'] },
    { at: [-10.55, 160], A: ['Charms for the club. They glow on the beat. Two for one, mostly legal.', 'Fine. Entirely legal. Mostly.'],
      B: ['Nobody wants glowing things today. Can\'t think why.'] },
    { at: [10.55, 115], A: ['Vee! Clyde! You did my arm. It still waves at strangers.', 'It waved at a security drone. We\'re on a list now. Thanks.'], fixed: ['Still. Completely still. Weird.', 'I keep waving it myself. Habit.'],
      B: ['Vee! Clyde! It still waves. It waved at the news this morning.', 'It waved at a security drone. We\'re on a list now. Thanks.'],
      fixedB: ['Arm\'s stopped waving. Not sure I like that either.', 'I keep waving it myself. Habit.'] },
    { at: [-10.55, -65], A: ['Prayers by the month. Most cancel after a week. Hard sell, with a backup brain.'],
      B: ['Subscriptions are up. Funny, that.'] },
    { at: [10.55, -92], A: ['Eyes, ears, a left hand. Good as new. Mostly new.', 'Don\'t ask whose. They weren\'t using them.'],
      B: ['Sold out of lungs by noon. Don\'t ask.'] },
    { at: [-10.55, -137], A: ['Club\'s two streets down. You\'ll hear it before you see it.'],
      B: ['Club\'s shut. They hosed the front out this morning.'] },
    { at: [10.55, -185], A: ['Five years, they say. Then the gate. Then Mars, for anyone with the fare.', 'The fare\'s my whole life. I\'d sell the stall. Then the noodles. Then him.'] },
    { at: [-10.55, -230], A: ['Last stall before the club. Water. You\'ll want water. Trust me.'],
      B: ['Nobody came back for water.'] },
    { at: [-12.8, 215], A: ['Search the gate on the feed. Go on. Exactly. Nothing.', 'A gate is a hole. Five years for a hole?'],
      B: ['Thirty-one dead, says the feed. My mate counted forty.'] },
    { at: [12.8, 172], A: ['Motor-off club? Mum says that\'s how you forget your legs.'],
      B: ['Mum was right, wasn\'t she.'] },
    { at: [-4, 200], A: ['Lovely night. Every night\'s night. Still. Lovely.'],
      B: ['I\'m walking to my sister\'s. No reason. Just to check.'] },
    // the rest of the Long Streets' people (the town-life lane, 2026-11-04): the shopfronts, the walkers, the charm stall's buyer (written)
    { at: [-12.8, 118], A: ['Shutters at midnight. The overlay keeps the shop open after. Nobody can tell.', 'Six hours of selling nothing. Best hours I have.'],
      B: ['Shutters down at noon. First time in years.', 'The overlay\'s painting flowers on every door. I never asked it to.'] },
    { at: [15.9, -70], A: ['My daughter\'s in there tonight. Motor-off. I\'m not waiting up. I\'m just standing here.', 'Yellow coat. If you see her, you didn\'t see me.'],
      B: ['She came home. Yellow coat and all. She hasn\'t said a word since.', 'I\'m just standing here. Like last night.'] },
    { at: [-12.8, -118], A: ['Forty years on the cranes. Now I watch the street. Better view.', 'Heart\'s humming low tonight. Nobody listens like I do.'], B: ['Heart\'s humming high today. I don\'t like it high.'] },
    { at: [12.8, -176], A: ['Lost my overlay licence. The street looks like this to me all the time.', 'Grey. Honest, though.'], B: ['Funny. Today everyone looks the way I see them.'] },
    { at: [-12.8, -205], A: ['Bouncer said my implant\'s too cheap to switch off safely.', 'Cheap. It\'s older than he is.'], B: ['Too cheap to switch off. Lucky me, eh?'] },
    { at: [5, 140], A: ['Can\'t stop. Late. Late.', 'Is it midnight? It\'s always nearly midnight.'], B: ['Not stopping. Not today.'] },
    { at: [-6, -60], A: ['My mum says the gate\'s a myth. My mum also says the Moon\'s fake.'], B: ['Mum says the feed\'s lying about the club. First time she\'s been right.'] },
    { at: [3, -110], A: ['Walking off a fight with my brother. Going well. I\'m very far away now.'], B: ['Rang my brother. Said sorry. He said sorry. Strange day.'] },
    { at: [-7.7, 160], A: ['Don\'t buy the charms.', 'Fine. Buy one. Don\'t tell her.'], B: ['Took the charm back. She gave me a refund. That scared me more than anything.'] },
  ],
  podrow: [
    { at: [-11.8, 40], N: ['Late one? The Lantern\'s loud tonight.', 'You\'re shaking. Cold out. Get in.'],
      B: ['Thirty-one at the club. Feed says crowd crush. Feeds say a lot of things.', 'You two were out last night. You were fine, though. Yeah?'] },
    { at: [12.2, 28], N: ['Your shutter\'s half up again. Someone\'ll have that jar.', 'Laundry\'s never dry out here. Nothing\'s ever dry on Pluto.'],
      B: ['You two look like you slept in a drain.', 'Brought you soup. Don\'t argue. It\'s on the step.'] },
    { at: [-11.5, -38], N: ['Your sign buzzes in B-flat all night. I\'ve made my peace with it.'],
      B: ['Sign was quiet last night. You switched it off. First time in years.'] },
    { at: [-4, 30], N: ['Evening, you two. Good night out?'],
      B: ['Morning. Is it morning? Feels like it ought to be.'] },
  ],
  ring: [ // (the three stallholders world-look set at their counters, outside the 18:00 scene's crowd and its fight room)
    { at: [-19.3, 55], B: ['Venue\'s shut, prices aren\'t.', 'The club was two streets from here. I heard the music stop. Never heard that before.'] },
    { at: [19.3, -29], B: ['My cousin was at the club. She\'s fine. She keeps saying she\'s fine.', 'Eleven times today. I\'ve counted.'] },
    { at: [-19.3, -57], B: ['Tomatoes off the farm deck. Real ones. Don\'t ask the price.', 'Feed says stay calm. I\'m calm. I\'m selling tomatoes.'] },
  ],
  home: [ // (the two at the garage, set down here: HQ, 2026-10-30)
    { at: [-10, 31], add: 'gunner', yaw: Math.PI / 2, N: ['Heard you come in. You\'re never that quiet.'],
      B: ['Customers queuing already. Yours is the only shutter up on the row.', 'Tell Hal his wrist\'s clicking. I can hear it from here.'] },
    { at: [10, 30], add: 'dancer', yaw: -Math.PI / 2, N: ['Lights on at this hour? Building something again?'],
      B: ['Whatever you built last night, it hummed till four.', 'Nice hum, though. Like someone keeping watch.'] },
  ],
};

const TownLines = {
  NEAR: 2.5, LIFE: 3.6, GAP: 4, // (HQ: "within about 2.5 m ... for 3 to 4 s ... at least 4 s between any two")
  seen: new Set(), last: -99, shown: null,
  // the story's time: A before the club's 00:17, N the night after it, B from the morning (DAY2.MORNING) on
  phase() { const c = Campaign.clock; return c < 87420 ? 'A' : c < (typeof DAY2 !== 'undefined' ? DAY2.MORNING : 108120) ? 'N' : c < 172800 ? 'B' : 'C'; }, // (C: Day 3 on; nobody's lines but the doors')
  // a spot's lines in its place, by where it stands (a walker by where it starts)
  of(s) { const L = TOWN_LINES[Campaign.place]; return L && L.find((q) => Math.hypot(q.at[0] - s.x, q.at[1] - s.z) < 1.2); },
  // the line for this pass: the phase's own (N falls back to A, and A to N, for a place someone has only one of), the next one each pass
  line(q, i) {
    const ph = this.phase(), fx = store.get('tlArmFixed', false), set = ph === 'A' && q.fixed && fx ? q.fixed : ph === 'B' && q.fixedB && fx ? q.fixedB : ph === 'C' ? q.C : q[ph] || q[ph === 'N' ? 'A' : ph === 'A' ? 'N' : 'N'] || q.A; if (!set) return null;
    const key = `tl:${Campaign.place}:${i}:${ph}`, n = Dialogue.visits[key] || 0; Dialogue.visits[key] = n + 1; store.set('dlgVisits', Dialogue.visits);
    return set[Math.min(n, set.length - 1)];
  },
  // free to hear one: in a place's own play, walking (not sprinting or rushing), no fight near, nothing else being said
  // a hero's line up (a talk or an aside): the town's text waits, and one already up gives way (one text at a time, 2026-11-04)
  busy() { return !!Dialogue.cur || Dialogue.asides.length > 0; },
  // Day 1's Long Streets keep quiet (FB-1228)
  calm(P) { return Game.mode === 'campaign' && Game.state === 'play' && !Cam.cine && !this.busy() && !(Campaign.place === 'approach' && typeof TownLife !== 'undefined' && TownLife.day1()) && !P.sprint && !P.rush && Math.hypot(P.vx || 0, P.vz || 0) < 7.5 && !Enemies.list.some((e) => e.alive && Math.hypot(e.x - P.x, e.z - P.z) < 25); },
  show(i, text) {
    const w = TownFolk.list[i]; if (!w) return;
    this.shown = { w, t: HUD.worldText(w.x, w.y + 2.5 * (w.scale || 1), w.z, text, { size: 15, color: '#f2f1ec', life: this.LIFE, vy: 0, pop: 1.05 }) };
  },
  // a voice behind a door (Day 3): the line at the door's height, a little smaller and warmer, nobody to follow
  door(x, z, text) { this.shown = { w: null, t: HUD.worldText(x, 2.3, z, text, { size: 14, color: '#ffd9b0', life: this.LIFE + 0.8, vy: 0, pop: 1 }) }; },
  tick() {
    const s = this.shown; if (s) { if (s.t.life <= 0) this.shown = null; else if (this.busy()) { s.t.life = 0; this.shown = null; } else if (s.w) { s.t.x = s.w.x; s.t.z = s.w.z; } }
    if (Net.guest_ || Time.real - this.last < this.GAP || this.shown) return;
    const heroes = [Player].concat(Net.connected && typeof Partner !== 'undefined' && Partner.here ? [Partner] : []);
    if (!this.calm(Player)) return;
    TownFolk.list.forEach((w, i) => {
      if (this.shown || this.seen.has(i) || !heroes.some((h) => Math.hypot(h.x - w.x, h.z - w.z) < this.NEAR)) return;
      const q = this.of(w.spot); if (!q) return; this.seen.add(i);
      const text = this.line(q, TOWN_LINES[Campaign.place].indexOf(q)); if (!text) return;
      this.last = Time.real; this.show(i, text);
      if (Net.connected) Net.send('ev', { t: 'pro', k: 'tl', i, text });
    });
  },
};
// a fresh place, a fresh pass: each person once per visit (TownFolk.build runs as a place is made); home's two set down with it
{ const b0 = TownFolk.build; TownFolk.build = function () { TownLines.seen.clear(); TownLines.shown = null; return b0.apply(this, arguments); }; }
{ const h0 = TownArt.home; TownArt.home = function (G, L) { const r = h0.apply(this, arguments); for (const q of TOWN_LINES.home) TownFolk.add(q.at[0], q.at[1], q.yaw, { kind: q.add }); return r; }; }
{ const t0 = TownFolk.tick; TownFolk.tick = function (dt) { const r = t0.apply(this, arguments); try { TownLines.tick(); } catch (e) { console.warn('townlines', e); } return r; }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'tl') { TownLines.show(m.i, m.text); return; } if (m && m.k === 'tld') { TownLines.door(m.x, m.z, m.text); return; } return n0.call(this, m); }; }
