// The prologue (prologue.js) in co-op over real local WebRTC channels: the host's New Game starts both; each picks a window (the second
// can't take the first's); in first steps the guest's child moves on the host's screen; a memory waits for both; both end at Chapel Square.
import { open } from './headless.mjs';
const H = await open(), G = await open();
const out = [], assert = (ok, text) => { if (!ok) throw new Error(text); out.push(text); };
try {
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; Settings.set('storyPrologue', true); });
  const offer = await H.page.evaluate(() => Net.host()); const answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  const step = async (n = 3, dt = 0.1) => { for (let i = 0; i < n; i++) { await H.page.evaluate((d) => __run(d), dt); await G.page.evaluate((d) => __run(d), dt); } };
  // what comes over the link, waited for while both clocks step, up to 15 s of wall time (a loaded Mac: HQ 2026-10-29, partner-swap's 54c815e1)
  const until = async (read, ok, ms = 15000, dt = 0.1) => { const t0 = Date.now(); let v; do { v = await read(); if (ok(v)) return v; await step(1, dt); } while (Date.now() - t0 < ms); return v; };
  await H.page.evaluate(() => { Campaign.start(); __run(0.1); }); await step(3);
  assert(await G.page.evaluate(() => Prologue.live && Prologue.M && Prologue.M.def.id === 'windows'), 'the host\'s New Game opens the windows on both');
  await step(50); // the fall to the street
  await H.page.evaluate(() => { hold('KeyA', true); __run(0.2); hold('KeyA', false); tap('Space'); }); await step(4);
  await G.page.evaluate(() => { hold('KeyA', true); __run(0.2); hold('KeyA', false); tap('Space'); }); await step(4);
  const picks = [await H.page.evaluate(() => Prologue.hero), await G.page.evaluate(() => Prologue.hero)];
  assert(picks[0] === 'clyde' && picks[1] === 'vee', `two windows, two heroes (host ${picks[0]}, guest ${picks[1]}: the taken one is dimmed and skipped)`);
  await step(40);
  const ids = async () => [await H.page.evaluate(() => Prologue.M && Prologue.M.def.id), await G.page.evaluate(() => Prologue.M && Prologue.M.def.id)];
  let now = await ids(); assert(now[0] === 'birth' && now[1] === 'birth', `both in the birth (${now})`);
  // the barrier: the host skips; it waits until the guest is done too
  await H.page.evaluate(() => Prologue.skip()); await step(30);
  now = await ids(); assert(now[0] === 'birth' && now[1] === 'birth', 'the host done alone: still the birth for both');
  await G.page.evaluate(() => Prologue.skip()); await step(35);
  now = await ids(); assert(now[0] === 'steps' && now[1] === 'steps', `both done: first steps on both (${now})`);
  // the guest's child (Vee, drawing) and the host's (Clyde, walking) cross the link
  await H.page.evaluate(() => hold('KeyW', true)); await step(30); await H.page.evaluate(() => hold('KeyW', false));
  const seen = await G.page.evaluate(() => { const M = Prologue.M; return M && M.other && M.other.net ? [M.other.hero, +M.other.z.toFixed(2)] : null; });
  const hostSees = await H.page.evaluate(() => { const M = Prologue.M; return M && M.other ? M.other.hero : null; });
  assert(seen && seen[0] === 'clyde' && hostSees === 'vee', `each sees the other's child over the link (guest sees ${seen}, host sees ${hostSees})`);
  // through the rest, both skipping
  for (let g = 0; g < 12; g++) { const live = await H.page.evaluate(() => Prologue.live); if (!live) break; await H.page.evaluate(() => Prologue.skip()); await G.page.evaluate(() => Prologue.skip()); await step(35); }
  await step(10);
  const end = [await H.page.evaluate(() => [Game.mode, Campaign.place, Prologue.live, Player.hero]), await G.page.evaluate(() => [Game.mode, Campaign.place, Prologue.live, Player.hero, Partner.here])];
  assert(end[0][0] === 'campaign' && end[1][0] === 'campaign' && end[0][1] === 'chapel' && end[1][1] === 'chapel' && !end[0][2] && !end[1][2], `both end at Chapel Square (${JSON.stringify(end)})`);
  // the montage (localhost's descent and the watched montage, CS-030 item 5): both watch it in step, the host's clock cutting for both, and
  // either player's skip ends it on both (the song left out: the slots run on each memory's own clock)
  for (const h of [H, G]) await h.page.evaluate(() => { window.__descent = true; window.__nosong = true; });
  await H.page.evaluate(() => { Campaign.start(); __run(0.1); }); await step(3);
  assert(await G.page.evaluate(() => Prologue.live && Prologue.montage && Prologue.M && Prologue.M.def.id === 'windows'), 'the montage: the host\'s New Game opens the descent on both');
  for (let g = 0; g < 80 && !(await H.page.evaluate(() => Prologue.M && Prologue.M.f.dv && Prologue.M.f.dv.ready && Prologue.M.t > Descent.T + 4.8)); g++) await step(4, 0.25);
  await G.page.evaluate(() => { Net.recv0 = Net.recv; Net.recv = function (m) { if (m && m.t === 'pro' && m.k === 'pick') { setTimeout(() => Net.recv0(m), 2500); return; } return Net.recv0(m); }; }); // (the host's pick held back 2.5 s: a loaded machine's late message, the guest past the windows on the same window)
  await H.page.evaluate(() => { tap('Space'); }); await G.page.evaluate(() => { tap('Space'); }); await step(4);
  for (let g = 0; g < 40 && (await ids())[0] !== 'birth'; g++) await step(2, 0.25);
  await new Promise((r) => setTimeout(r, 2800)); await step(2, 0.25); await G.page.evaluate(() => { Net.recv = Net.recv0; });
  const sides = [await H.page.evaluate(() => [Prologue.hero, ProUI.q('.pu-stamp').textContent.slice(11, 16)]), await G.page.evaluate(() => [Prologue.hero, Prologue.M && Prologue.M.def.id])];
  assert(sides[0][0] !== sides[1][0] && sides[1][1] === 'birth', `the montage: each their own side even when the host's pick arrives late (host ${sides[0]}, guest ${sides[1]})`);
  now = await ids(); assert(now[0] === 'birth' && now[1] === 'birth', `the montage: both in the birth (${now})`);
  const order = ['birth', 'steps', 'vending', 'robot', 'walk', 'proposal', 'wedding']; let ahead = 0, seen2 = new Set();
  let rejoin = null;
  for (let g = 0; g < 240; g++) { await step(2, 0.25); now = await ids(); if (!now[0]) break; seen2.add(now[0]); if (order.indexOf(now[1]) > order.indexOf(now[0])) ahead++; if (now[0] === 'walk') break;
    if (now[0] === 'vending' && !rejoin) { // a partner arriving mid-montage: the guest's montage dropped, the host's arrival message (what Net.sendMode sends on a connect), the guest on the host's frame
      await G.page.evaluate(() => { Prologue.leave(); Prologue.live = false; }); await H.page.evaluate(() => Prologue.joined()); await new Promise((r) => setTimeout(r, 300));
      rejoin = [await H.page.evaluate(() => [Prologue.M.def.id, +Prologue.M.t.toFixed(2)]), await G.page.evaluate(() => Prologue.live && Prologue.M ? [Prologue.M.def.id, +Prologue.M.t.toFixed(2)] : null)]; } }
  assert(rejoin && rejoin[1] && rejoin[1][0] === rejoin[0][0] && Math.abs(rejoin[1][1] - rejoin[0][1]) < 0.3, `a partner joining mid-montage lands on the host's memory and clock (${JSON.stringify(rejoin)})`);
  assert(seen2.has('robot') && seen2.has('walk') && ahead === 0, `the montage in step: the host's clock through ${[...seen2].join(', ')}, the guest never ahead of it (${ahead} times)`);
  await G.page.evaluate(() => Prologue.skip()); await step(12, 0.25);
  const mEnd = [await H.page.evaluate(() => [Game.mode, Campaign.place, Prologue.live]), await G.page.evaluate(() => [Game.mode, Campaign.place, Prologue.live])];
  assert(mEnd.every((e) => e[0] === 'campaign' && e[1] === 'chapel' && !e[2]), `the guest's skip ends the montage on both, at Chapel Square (${JSON.stringify(mEnd)})`);
  // the intro's end (story.js, dialogue.js): from the club's door to Pod Row, Rafe's talk seen on both and gone on by either, home, the
  // held moment on both, the oath built only while both hold, then Day 2 at 06:02 on both
  const at = (h, x, z) => h.page.evaluate(([x, z]) => { Player.x = x; Player.z = z; Player.vx = Player.vz = 0; }, [x, z]);
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'club', stage: 4, clock: 88000, explore: false, serial: 0 }); }); await step(6, 0.25);
  await at(H, 0, -36); await at(G, 1, -36); await step(4, 0.25); await H.page.evaluate(() => Campaign.use()); await step(8, 0.25);
  const pl = [await H.page.evaluate(() => Campaign.place), await G.page.evaluate(() => Campaign.place)]; assert(pl[0] === 'podrow' && pl[1] === 'podrow', `the club's door opens on Pod Row for both (${pl})`);
  for (let g = 0; g < 60 && !(await H.page.evaluate(() => Dialogue.offerOn)); g++) { const r = await H.page.evaluate(() => [Story.scene.f.rafe.x, Story.scene.f.rafe.z]); await at(H, r[0], r[1] + 3); await at(G, r[0] + 1, r[1] + 3); await step(1, 0.25); }
  await H.page.evaluate(() => hold('KeyF', true)); await step(3, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(4, 0.25);
  const ln = async (h) => h.page.evaluate(() => Dialogue.cur ? Dialogue.cur.lines[Dialogue.cur.i].text : null);
  let l = [await ln(H), await ln(G)]; assert(l[0] && l[0] === l[1], `the host's hold starts Rafe's talk, the same line on both (${l[0]})`);
  await G.page.evaluate(() => hold('KeyF', true)); await step(3, 0.2); await G.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25);
  const l2 = [await ln(H), await ln(G)]; assert(l2[0] && l2[0] === l2[1] && l2[0] !== l[0], `the guest's hold goes on for both (${l2[0]})`);
  for (let g = 0; g < 12 && (await ln(H)); g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(3, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await at(H, 0, -66); await at(G, 1, -66); await step(2, 0.25); await H.page.evaluate(() => Campaign.use()); await step(8, 0.25);
  const nh = [await H.page.evaluate(() => [Campaign.place, Story.night()]), await G.page.evaluate(() => [Campaign.place, Story.night()])]; assert(nh.every((n) => n[0] === 'home' && n[1]), `home at night on both (${JSON.stringify(nh)})`);
  await at(H, 0, 30); await at(G, 0.9, 30); await step(4, 0.25); await H.page.evaluate(() => hold('KeyF', true)); await step(3, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(4, 0.25);
  const held = [await H.page.evaluate(() => [Game.state, !!(Story.scene && Story.scene.f.held)]), await G.page.evaluate(() => [Game.state, !!(Story.scene && Story.scene.f.held)])]; assert(held.every((h) => h[0] === 'cutscene' && h[1]), `the host's hold opens the held moment on both (${JSON.stringify(held)})`);
  for (let g = 0; g < 14 && (await ln(H)); g++) { await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', true)); await step(3, 0.2); await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await step(4, 0.25); await H.page.evaluate(() => hold('KeyF', true)); await step(12, 0.25); const alone = await H.page.evaluate(() => Story.scene.f.prog);
  await G.page.evaluate(() => hold('KeyF', true)); await step(24, 0.25); const both = [await H.page.evaluate(() => Story.scene && Story.scene.f.prog), await G.page.evaluate(() => Story.scene && Story.scene.f.prog)];
  await H.page.evaluate(() => hold('KeyF', false)); await G.page.evaluate(() => hold('KeyF', false));
  assert(alone < 0.05 && both[0] >= 1 && both[1] >= 0.95, `the oath builds only while both hold (one alone ${alone}, both ${both})`);
  for (let g = 0; g < 40 && !(await G.page.evaluate(() => Campaign.clock > 100000 && Game.state === 'play')); g++) await step(2, 0.25);
  const day2 = [await H.page.evaluate(() => [Campaign.place, Campaign.clockText(), Game.state]), await G.page.evaluate(() => [Campaign.place, Campaign.clockText(), Game.state])];
  assert(day2.every((d) => d[0] === 'home' && d[1] === '06:02' && (d[2] === 'play' || d[2] === 'cutscene')), `the introduction ends on both: Day 2, 06:02, home, its morning scene (${JSON.stringify(day2)})`); // (06:02 opens on Day 2's morning, a held scene: day2.js)
  // the story's HUD in co-op (CS-026, diegetic.js): no implant panels on either; the guest hurt, the host sees it on the guest's body
  await G.page.evaluate(() => { Player.hp = Player.maxHp * 0.3; }); await step(8, 0.25);
  const dg = await H.page.evaluate(() => { Diegetic.before(); const c = Diegetic.cracks.get('partner'), r = [Diegetic.on(), !!(c && c.m.visible), c ? c.m.geometry.drawRange.count : 0]; Diegetic.after(); return r; });
  assert(dg[0] && dg[1] && dg[2] > 0, `the story's HUD in co-op: your partner's damage on their body (on ${dg[0]}, cracks ${dg[1]}, ${dg[2]} points)`);
  // the club's dance (club.js, CS-035): both release the motor and dance on both screens, the weapons away; a cup at each, parried on its own
  // machine and seen on the other, no damage either side
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); }); await step(8, 0.25);
  await at(H, -1, 4); await at(G, 1, 4); await step(4, 0.25);
  for (const h of [H, G]) { await h.page.evaluate(() => hold('KeyF', true)); await step(3, 0.2); await h.page.evaluate(() => hold('KeyF', false)); await step(2, 0.25); }
  const dn = [await H.page.evaluate(() => [Club.motorOff, Club.partnerOff, Club.away(Player), Club.away(Partner)]), await G.page.evaluate(() => [Club.motorOff, Club.partnerOff, Club.away(Player), Club.away(Partner)])];
  assert(dn.every((d) => d.every(Boolean)), `the dance in co-op: both motors off, each sees the other's, the weapons away on both screens (${JSON.stringify(dn)})`);
  const cupOn = async (h) => h.page.evaluate(() => { const hp0 = Player.hp, p0 = Combat.stats.parries; Player.iframes = 0; Club.scene.cupT = 0.01; let mirror = 0;
    for (let g = 0; g < 180; g++) { __run(1 / 60); const c = Threats.projs.find((p) => p.kind === 'cup' && !p.dead && !p.reflected && !p.ghost); if (c && Math.hypot(c.x - Player.x, c.z - Player.z) < 2.2) { Input.press('parry'); __run(0.2); break; } }
    __run(0.4); return { parried: Combat.stats.parries - p0, lost: hp0 - Player.hp }; });
  const seenOn = async (h) => h.page.evaluate(() => Threats.projs.filter((p) => p.kind === 'cup').length);
  const ch = await cupOn(H); await G.page.evaluate(() => __run(0.05)); const cg = await cupOn(G); const mir = [await seenOn(H), await seenOn(G)];
  assert(ch.parried >= 1 && cg.parried >= 1 && ch.lost <= 0 && cg.lost <= 0, `a cup at each, parried on its own machine, no damage (host ${JSON.stringify(ch)}, guest ${JSON.stringify(cg)}; cups on the screens ${mir})`);
  // something is wrong (beat 2): the host's turn reaches the guest; each gets their own swing; MOTOR ON at the bar on each machine
  await H.page.evaluate(() => { Club.scene.danceT = 19; Club.scene.cupT = 99; }); await G.page.evaluate(() => { Club.scene.cupT = 99; }); await step(6, 0.25);
  const ph = [await H.page.evaluate(() => Club.scene.phase), await G.page.evaluate(() => Club.scene.phase)];
  await step(40, 0.25); const sw = [await H.page.evaluate(() => !!Club.scene.swung), await G.page.evaluate(() => !!Club.scene.swung)];
  await at(H, -1, -22); await at(G, 1, -22); await step(3, 0.25); for (const h of [H, G]) { await h.page.evaluate(() => hold('KeyF', true)); await step(3, 0.2); await h.page.evaluate(() => hold('KeyF', false)); await step(2, 0.25); }
  const on = [await H.page.evaluate(() => [Club.motorOff, Club.partnerOff, Campaign.objective()]), await G.page.evaluate(() => [Club.motorOff, Club.partnerOff, Campaign.objective()])];
  assert(ph.every((p) => p === 'wrong') && sw.every(Boolean) && on.every((o) => !o[0] && !o[1] && o[2] === 'Stay by the bar.'), `something is wrong on both (${ph}), a swing on each machine (${sw}), the motors back on at the bar (${JSON.stringify(on)})`);
  // 00:17 (beat 3): the host's clock reaches it, the body and the dark on both, then the wave on both
  for (let g = 0; g < 40 && !(await G.page.evaluate(() => Club.scene && Club.scene.mid)); g++) await step(2, 0.25);
  const mid = [await H.page.evaluate(() => !!(Club.scene && Club.scene.mid)), await G.page.evaluate(() => !!(Club.scene && Club.scene.mid))];
  for (let g = 0; g < 40 && (await G.page.evaluate(() => Campaign.stage)) !== 1; g++) await step(2, 0.25);
  const st = [await H.page.evaluate(() => [Campaign.stage, Campaign.clockText()]), await G.page.evaluate(() => [Campaign.stage, Campaign.clockText()])];
  assert(mid.every(Boolean) && st.every((x) => x[0] === 1 && x[1] === '00:17'), `00:17 on both (${mid}), then the lights back for the separation on both (${JSON.stringify(st)})`);
  // the separation (beat 4): the host holds the guest's arm, the crowd tears them apart on both, each lands in their own half (Clyde right,
  // Vee left), each half its own tutorial: the host's enemies on both balconies, each machine's words its own hero's; both halves cleared, the next wave on both
  await at(H, -0.6, -22); await at(G, 0.6, -22); await step(2, 0.25); await H.page.evaluate(() => hold('KeyF', true)); await step(4, 0.2);
  const armHeld = await H.page.evaluate(() => !!(Club.scene.sp && Club.scene.sp.holding)); await step(14, 0.25); await H.page.evaluate(() => hold('KeyF', false)); await step(4, 0.25);
  const torn = [await H.page.evaluate(() => [Club.scene.sp.ph, Player.hero, Math.round(Player.x)]), await G.page.evaluate(() => [Club.scene.sp && Club.scene.sp.ph, Player.hero, Math.round(Player.x)])];
  assert(armHeld && torn.every((x) => x[0] === 'torn' && x[2] === (x[1] === 'clyde' ? 18 : -18)), `held, then torn apart on both, each in their own half (${JSON.stringify(torn)})`);
  await step(10, 0.25); const halves = await H.page.evaluate(() => [Enemies.list.filter((e) => e.alive && e.x > 10).length, Enemies.list.filter((e) => e.alive && e.x < -10).length]);
  const words = [await H.page.evaluate(() => Dialogue.asides.map((a) => a.text).join(' | ')), await G.page.evaluate(() => Dialogue.asides.map((a) => a.text).join(' | '))];
  assert(halves[0] > 0 && halves[1] > 0 && /ARM RIG|SHOOT/.test(words[0]) && /BLADE|CUT · /.test(words[1]), `a tutorial in each half (${halves}), each machine its own words (${words})`);
  // the reunion (beat 5): both halves cleared, the floor's fight; they meet, the words on both, the guest heals (the host hears it), Vee
  // (the guest) goes down on her own machine and Clyde, standing by her, brings her back; then the police wave on both
  const kill = () => H.page.evaluate(() => { for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); });
  for (let g = 0; g < 30 && (await G.page.evaluate(() => Club.scene.sp && Club.scene.sp.ph)) !== 'find'; g++) { await kill(); await step(4, 0.25); }
  for (const h of [H, G]) await h.page.evaluate(() => { Player.iframes = 999; });
  await at(H, 0.8, -2); await at(G, -0.8, -2); for (const h of [H, G]) await h.page.evaluate(() => { Player.y = 0; }); await step(6, 0.25);
  const met = [await H.page.evaluate(() => [Club.scene.sp.ph, Dialogue.asides.map((a) => a.text).join(' | ')]), await G.page.evaluate(() => [Club.scene.sp.ph, Dialogue.asides.map((a) => a.text).join(' | ')])];
  assert(met.every((x) => x[0] === 'met' && /Are you okay/.test(x[1])), `found each other on the floor: the words on both (${JSON.stringify(met)})`);
  await step(20, 0.25); for (let g = 0; g < 8 && !(await H.page.evaluate(() => Club.scene.sp.healed)); g++) { await G.page.evaluate(() => { Player.hp = Player.maxHp * 0.5; Combat.debt = Math.max(Combat.debt, 4); tap('KeyQ'); }); await step(2, 0.25); }
  const healed = await H.page.evaluate(() => Club.scene.sp.healed);
  for (let g = 0; g < 30 && (await G.page.evaluate(() => Club.scene.sp.ph)) !== 'down'; g++) await step(2, 0.25); await step(2, 0.25);
  const down = [await H.page.evaluate(() => [Club.scene.sp.ph, Partner.state, Dialogue.asides.map((a) => a.text).join(' | ')]), await G.page.evaluate(() => [Player.hero, Player.state])];
  // the hands: the downed guest holds F (REACH), the host stands by her; each machine's own hand on the meeting point, measured mid-revive
  await H.page.evaluate(() => { Player.x = Partner.x + 5; Player.z = Partner.z + 2; }); await step(4, 0.25); // (away first: the revive's clock runs only beside her)
  for (const h of [H, G]) await h.page.evaluate(() => Settings.set('oath', false)); await step(2, 0.25); // (the kneel: with the oath's setting on, oath.js lays the body and owns its joints; its arm takes up e.reachAt)
  await G.page.evaluate(() => hold('KeyF', true)); let hands = null;
  for (let g = 0; g < 30 && (await H.page.evaluate(() => Club.scene.sp.ph)) !== 'up'; g++) { await H.page.evaluate(() => { Player.x = Partner.x + 0.9; Player.z = Partner.z + 0.3; Player.y = Partner.y; }); await step(1, 0.25);
    if (g === 1) hands = [await H.page.evaluate(() => { const P = Player, h = P.handAt; return h ? [+P.handK.toFixed(2), +Math.min(P.J.haL.distanceTo(h), P.J.haR.distanceTo(h)).toFixed(3)] : null; }), await G.page.evaluate(() => { const P = Player, h = P.handAt; return [P.state, Dialogue.act && Dialogue.act.label, h ? +P.handK.toFixed(2) : 0, h ? +Math.min(P.J.haL.distanceTo(h), P.J.haR.distanceTo(h)).toFixed(3) : null]; })]; }
  await G.page.evaluate(() => hold('KeyF', false));
  assert(hands && hands[0] && hands[0][0] > 0.5 && hands[1][0] === 'dead' && hands[1][1] === 'REACH' && hands[1][2] > 0.5 && hands[0][1] < 0.05 && hands[1][3] < 0.05, `the hands mid-revive: the host's reaching down (${JSON.stringify(hands && hands[0])}), the downed guest's REACH held (${JSON.stringify(hands && hands[1])})`);
  const up = [await H.page.evaluate(() => Club.scene.sp.ph), await G.page.evaluate(() => [Club.scene.sp.ph, Player.state])];
  assert(healed && down[0][0] === 'down' && down[1][0] === 'vee' && down[1][1] === 'dead' && /STAND BY HER/.test(down[0][2]) && up[0] === 'up' && up[1][0] === 'up' && up[1][1] !== 'dead', `the guest's heal heard by the host (${healed}), Vee down on her machine with the host told to stand by her (${JSON.stringify(down)}), brought back on both (${JSON.stringify(up)})`);
  for (let g = 0; g < 30 && (await G.page.evaluate(() => Campaign.stage)) !== 3; g++) await step(2, 0.25);
  const st3 = [await H.page.evaluate(() => Campaign.stage), await G.page.evaluate(() => Campaign.stage)];
  assert(st3.every((x) => x === 3), `the reunion done, the next wave on both (${st3})`);
  const deaths = await G.page.evaluate(() => [Game.state, Player.state]); assert(deaths[0] === 'play' && deaths[1] !== 'dead', `the staged down cost nothing: the guest playing on (${deaths})`);
  // the police wave and the breakout (beat 6): the staging on both, the Flame Dance given by the host, the wave cleared, the wall broken, both out to Pod Row
  await step(4, 0.25); const po = [await H.page.evaluate(() => [!!Club.scene.po, typeof Unlocks === 'undefined' || Unlocks.has('flameDance')]), await G.page.evaluate(() => [!!Club.scene.po, Dialogue.asides.map((a) => a.text).join(' | ')])];
  assert(po[0][0] && po[0][1] && po[1][0], `the police staged on both, the Flame Dance given (${JSON.stringify(po)})`);
  // the Flame Dance's first use from the guest (Vee): her Weight readies it, the host brings the slow crowd to her; she gathers and lets go,
  // and the second blackout is staged on both machines
  await kill(); await step(2, 0.25); await G.page.evaluate(() => { Combat.debt = 14; }); await step(4, 0.25);
  const ready = [await H.page.evaluate(() => (Club.scene.slow || []).length), await G.page.evaluate(() => [Player.hero, typeof Unlocks === 'undefined' || Unlocks.has('flameDance'), Dialogue.asides.map((a) => a.text).join(' | ')])];
  await G.page.evaluate(() => hold('KeyE', true)); await step(4, 0.2); await G.page.evaluate(() => hold('KeyE', false)); await step(2, 0.1);
  const fd = [await H.page.evaluate(() => !!Club.scene.fd), await G.page.evaluate(() => [!!Club.scene.fd, Game.release && Game.release.form])];
  assert(ready[0] === 6 && ready[1][0] === 'vee' && ready[1][1] && fd[0] && fd[1][0] && fd[1][1] === 'kagura', `the guest's first Flame Dance: the slow crowd brought to her (${ready[0]}, ${JSON.stringify(ready[1])}), the second blackout on both (${JSON.stringify(fd)})`);
  for (let g = 0; g < 40 && (await G.page.evaluate(() => Campaign.stage)) !== 4; g++) { await kill(); await step(2, 0.25); } await step(4, 0.25);
  const brk = [await H.page.evaluate(() => [Campaign.stage, !!Club.scene.po.out]), await G.page.evaluate(() => [Campaign.stage, !!Club.scene.po.out])];
  await H.page.evaluate(() => TownStructure.hit(0, 1.5, -34, 1.6, 4)); await step(4, 0.25);
  const wall = [await H.page.evaluate(() => Club.wallOpen()), await G.page.evaluate(() => Club.wallOpen())];
  await at(H, 0, -37); await at(G, 1, -37); for (const h of [H, G]) await h.page.evaluate(() => { Player.y = 0; }); await step(2, 0.25); await H.page.evaluate(() => Campaign.use()); await step(8, 0.25);
  const pl2 = [await H.page.evaluate(() => Campaign.place), await G.page.evaluate(() => Campaign.place)];
  assert(brk.every((x) => x[0] === 4 && x[1]) && wall.every(Boolean) && pl2.every((x) => x === 'podrow'), `the wave cleared and the breakout on both (${JSON.stringify(brk)}), the wall open on both (${wall}), out to Pod Row together (${pl2})`);
  // Day 2, 06:02 at home (day2.js): the morning's held scene on both, its talk shared, the eyes needing both holds, both out into the morning
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.MORNING, explore: false, serial: 0 }); }); await step(8, 0.25);
  const dph = async (h) => h.page.evaluate(() => Day2.scene && Day2.scene.f.ph);
  for (let g = 0; g < 30 && (await dph(G)) !== 'talk'; g++) await step(2, 0.25);
  const mtalk = [await dph(H), await dph(G), await G.page.evaluate(() => Dialogue.cur && Dialogue.cur.lines[0].text)];
  for (let g = 0; g < 40 && (await dph(H)) !== 'eyes'; g++) { await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await H.page.evaluate(() => hold('KeyF', true)); await step(8, 0.25); const alone2 = await H.page.evaluate(() => Day2.scene.f.prog);
  await G.page.evaluate(() => hold('KeyF', true)); await step(14, 0.25); for (const h of [H, G]) await h.page.evaluate(() => hold('KeyF', false));
  for (let g = 0; g < 30 && !(await G.page.evaluate(() => Day2.scene && Day2.scene.f.placed)); g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  const mout = [await H.page.evaluate(() => [Game.state, Day2.beat(), Player.visible]), await G.page.evaluate(() => [Game.state, Day2.beat(), Player.visible])];
  assert(mtalk[0] === 'talk' && mtalk[1] === 'talk' && mtalk[2] === "You didn't sleep." && alone2 < 0.2 && mout.every((x) => x[0] === 'play' && x[1] === 'morningFree' && x[2]), `Day 2's morning on both (${JSON.stringify(mtalk)}), the eyes only while both hold (one alone ${alone2}), both out into the morning (${JSON.stringify(mout)})`);
  // 06:40, the Playground: out of the house together; the guest (Vee) on the mark, the host (Clyde) throws: her watchdog parries on her
  // machine; the talk; she throws it back: his parries on his; both free in the yard
  await H.page.evaluate(() => { const e = Campaign.def.exit; Player.x = e[0]; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await G.page.evaluate(() => { const e = Campaign.def.exit; Player.x = e[0] + 1; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await step(2, 0.25);
  await H.page.evaluate(() => Campaign.use()); await step(10, 0.25);
  const yin = [await H.page.evaluate(() => [Campaign.place, Day2.beat()]), await G.page.evaluate(() => [Campaign.place, Day2.beat()])];
  const pv = [await H.page.evaluate(() => Combat.stats.parries), await G.page.evaluate(() => Combat.stats.parries)];
  await G.page.evaluate(() => { const f = Day2.scene.f; Player.x = f.mark.x; Player.z = f.mark.z; Player.vx = Player.vz = 0; }); await H.page.evaluate(() => { const f = Day2.scene.f; Player.x = f.post.x; Player.z = f.post.z; }); await step(4, 0.25);
  await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.25); await H.page.evaluate(() => hold('KeyF', false)); await step(8, 0.2);
  const first = [await G.page.evaluate(() => Combat.stats.parries), await G.page.evaluate(() => Day2.scene.f.ph)];
  for (let g = 0; g < 14 && (await H.page.evaluate(() => Day2.scene.f.ph)) !== 'back'; g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await step(2, 0.25); await G.page.evaluate(() => hold('KeyF', true)); await step(2, 0.25); await G.page.evaluate(() => hold('KeyF', false)); await step(10, 0.2);
  const second = [await H.page.evaluate(() => Combat.stats.parries), await H.page.evaluate(() => Day2.scene.f.ph), await G.page.evaluate(() => Day2.scene.f.ph)];
  assert(yin.every((x) => x[0] === 'yard' && x[1] === 'yard') && first[0] - pv[1] === 1 && second[0] - pv[0] === 1 && ['end', 'free'].includes(second[1]) && ['end', 'free'].includes(second[2]), `the Playground together (${JSON.stringify(yin)}): the host's throw, the guest's watchdog parries it on her machine (${first[0] - pv[1]}); her throw back, his on his (${second[0] - pv[0]}); the scene done on both (${second[1]}, ${second[2]})`);
  // 09:30, the garage: back home together; Old Tobias in; the host serves him (the talk on both), the guest's hold does the job (his log on
  // both), the talk after, and he goes
  await H.page.evaluate(() => { const f = Day2.scene.f; f.done = true; const e = Campaign.def.exit; Player.x = e[0]; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await G.page.evaluate(() => { const e = Campaign.def.exit; Player.x = e[0] + 1; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await step(2, 0.25);
  await H.page.evaluate(() => Campaign.use()); await step(10, 0.25);
  for (const h of [H, G]) await h.page.evaluate((dx) => { Player.x = 5.2 + dx; Player.z = 6; Player.y = 0; }, h === H ? 0 : 1);
  for (let g = 0; g < 40 && !(await H.page.evaluate(() => Day2.scene && Day2.scene.f.cur && Day2.scene.f.cur.ph === 'wait')); g++) await step(2, 0.25);
  await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.25); await H.page.evaluate(() => hold('KeyF', false)); await step(2, 0.25);
  const gtalk = await G.page.evaluate(() => Dialogue.cur && Dialogue.cur.lines[0].text);
  for (let g = 0; g < 12 && (await H.page.evaluate(() => Day2.scene.f.cur.ph)) === 'talk'; g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await G.page.evaluate(() => hold('KeyF', true)); await step(14, 0.25); await G.page.evaluate(() => hold('KeyF', false));
  const gjob = [await H.page.evaluate(() => [Day2.scene.f.cur && Day2.scene.f.cur.jobDone, Day2.scene.f.cur && Day2.scene.f.cur.ph]), await G.page.evaluate(() => (Dialogue.act && Dialogue.act.rows.join(' / ')) || (Dialogue.cur && Dialogue.cur.lines[0].text))];
  for (let g = 0; g < 20 && (await H.page.evaluate(() => Day2.scene.f.cur && Day2.scene.f.cur.ph)) === 'after'; g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  const gout = [await H.page.evaluate(() => Day2.scene.f.cur ? Day2.scene.f.cur.ph : 'gone'), await G.page.evaluate(() => Day2.scene.f.cur ? Day2.scene.f.cur.ph : 'gone')];
  assert(gtalk === 'Lost an hour yesterday. Just gone. Sat down at four, stood up at five.' && gjob[0][0] && ['out', 'gone'].includes(gout[0]) && ['out', 'gone'].includes(gout[1]), `the garage together: Old Tobias served by the host, the talk on the guest's screen (${gtalk}), the job done by the guest's hold (${JSON.stringify(gjob)}), out on both (${gout})`);
  // 11:10, the priest: at the door on both; the guest's holds take the talk on as well; he leaves the sheet and goes on both
  await H.page.evaluate(() => { Campaign.clock = DAY2.PRIEST; Campaign.sync(true); }); await step(6, 0.25);
  for (let g = 0; g < 60 && (await G.page.evaluate(() => Day2.scene && Day2.scene.id === 'priest' && Day2.scene.f.ph)) !== 'talk'; g++) await step(2, 0.25);
  const pfirst = await G.page.evaluate(() => Dialogue.cur && Dialogue.cur.lines[0].text);
  for (let g = 0; g < 30 && (await H.page.evaluate(() => Day2.scene.f.ph)) === 'talk'; g++) { await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await step(12, 0.25); const pend = [await H.page.evaluate(() => [Day2.scene.f.ph, Day2.scene.f.sheet.visible]), await G.page.evaluate(() => [Day2.scene.f.ph, Day2.scene.f.sheet.visible])];
  assert(pfirst === 'You were at that place last night.' && pend.every((x) => ['leave', 'gone'].includes(x[0]) && x[1]), `the priest at the door on both (${pfirst}), the talk taken on by either's hold, the sheet left and him gone on both (${JSON.stringify(pend)})`);
  // 12:17, the walk home: out for parts together; the square's fight on both; the host comes to the man (his eyes, the talk on both), the
  // guest's hold does Clyde's lead (the session log on both), "It's 12:23.", the look on both; the guest goes over the roof first: it gives
  // way under her and the slide is given (the host's grant, both machines)
  await H.page.evaluate(() => { Day2.scene.f.out = true; const e = Campaign.def.exit; Player.x = e[0]; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await G.page.evaluate(() => { const e = Campaign.def.exit; Player.x = e[0] + 1; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await step(2, 0.25);
  await H.page.evaluate(() => Campaign.use()); await step(10, 0.25);
  const win = [await H.page.evaluate(() => [Campaign.place, Day2.beat()]), await G.page.evaluate(() => [Campaign.place, Day2.beat()])];
  for (const h of [H, G]) await h.page.evaluate((dx) => { Player.x = 1.2 + dx; Player.z = 79; Player.y = 0; }, h === H ? 0 : 1);
  for (let g = 0; g < 60 && (await H.page.evaluate(() => Day2.scene.f.ph)) !== 'down'; g++) await step(2, 0.25);
  const gdown = await G.page.evaluate(() => Day2.scene.f.ph);
  await H.page.evaluate(() => { const A = Day2.scene.f.A; Player.x = A.x + 1.2; Player.z = A.z + 1.6; }); await G.page.evaluate(() => { const A = Day2.scene.f.A; Player.x = A.x - 1.2; Player.z = A.z + 1.6; });
  for (let g = 0; g < 20 && !(await G.page.evaluate(() => Dialogue.cur)); g++) await step(2, 0.25);
  const wtalk = await G.page.evaluate(() => Dialogue.cur && Dialogue.cur.lines[0].text);
  for (let g = 0; g < 14 && (await H.page.evaluate(() => Day2.scene.f.cur && Day2.scene.f.cur.ph)) === 'talk'; g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await G.page.evaluate(() => hold('KeyF', true)); await step(14, 0.25); await G.page.evaluate(() => hold('KeyF', false));
  const wjob = [await H.page.evaluate(() => Day2.scene.f.cur && Day2.scene.f.cur.jobDone), await G.page.evaluate(() => Dialogue.act && Dialogue.act.rows.join(' / '))];
  for (let g = 0; g < 20 && (await H.page.evaluate(() => Day2.scene.f.cur && Day2.scene.f.cur.ph)) === 'after'; g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await step(4, 0.25); const wlook = [await H.page.evaluate(() => Day2.scene.f.ph), await G.page.evaluate(() => Day2.scene.f.ph)];
  for (let g = 0; g < 30 && (await G.page.evaluate(() => Day2.scene.f.ph)) !== 'roofs'; g++) await step(2, 0.25);
  await G.page.evaluate(() => { Player.x = 13.6; Player.z = 64; Player.y = 4.4; Player.vy = 0; }); await step(14, 0.25);
  const wslide = [await H.page.evaluate(() => Unlocks.has('slide')), await G.page.evaluate(() => [Unlocks.has('slide'), Day2.scene.f.fell])];
  assert(win.every((x) => x[0] === 'approach' && x[1] === 'walk') && gdown === 'down' && wtalk === "What's wrong with me? I don't know him." && wjob[0] && /SESSION/.test(wjob[1] || '') && wlook.every((x) => ['look', 'roofs'].includes(x)) && wslide[0] && wslide[1][0] && wslide[1][1], `the walk home together (${JSON.stringify(win)}): the man down on the guest's (${gdown}), his talk on hers (${wtalk}), the lead by her hold (${JSON.stringify(wjob)}), the look on both (${wlook}), the roof under her and the slide on both (${JSON.stringify(wslide)})`);
  // 18:00, the Lower Ring: the hook given on both; the guest (Vee) hooks the bridge's board (her first use, run on the host); the street
  // stops and turns on both (the shield given); Hal comes and swings; the street joins the fight on the guest's too; his fall on both, the
  // talk, the host's (Clyde's) hold takes the module; home is the way on both
  for (const h of [H, G]) await h.page.evaluate(() => { const st0 = Combat.strike; Combat.strike = function (q) { Player.hp = Math.max(Player.hp, 60); return st0.call(this, q); }; });
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.WAVE, explore: false, serial: Campaign.serial, got: Campaign.got }); }); await step(8, 0.25);
  for (const h of [H, G]) await h.page.evaluate((dx) => { Player.x = dx; Player.z = 58; Player.y = 0; }, h === H ? 1.5 : 0);
  for (let g = 0; g < 80 && !(await G.page.evaluate(() => Day2.scene && Day2.scene.f.gave)); g++) await step(2, 0.25);
  const rgave = [await H.page.evaluate(() => [Campaign.place, Day2.beat(), Unlocks.has('grapple')]), await G.page.evaluate(() => [Day2.beat(), !!Day2.scene.f.gave, Unlocks.has('grapple')])];
  await G.page.evaluate(() => { Player.x = 0; Player.z = 51; Player.y = 0; Player.vx = Player.vz = 0; __run(0.2); for (let p = 0; p >= -0.9; p -= 0.03) { Cam.pitch = p; __run(1 / 60); Player.updateAim(); if (Player.aim && Player.aim.ok && Player.aim.y > 7) break; } hold('KeyX', true); __run(0.2); hold('KeyX', false); });
  await step(10, 0.1); await until(() => H.page.evaluate(() => !!Day2.scene.f.hooked), (v) => v); await until(() => G.page.evaluate(() => Player.y), (v) => v > 6);
  const rhook = [await H.page.evaluate(() => !!Day2.scene.f.hooked), await G.page.evaluate(() => +Player.y.toFixed(1))];
  for (const h of [H, G]) await h.page.evaluate((dx) => { Player.x = dx; Player.z = 9; Player.y = 0; Player.vy = 0; Cam.pitch = 0.05; }, h === H ? 1.5 : 0);
  await until(() => G.page.evaluate(() => Day2.scene.f.ph), (v) => v === 'turn' || v === 'fight', 30000, 0.25); await until(() => G.page.evaluate(() => Unlocks.has('shield')), (v) => v);
  const rturn = [await H.page.evaluate(() => [Day2.scene.f.ph, Campaign.clockText(), Unlocks.has('shield')]), await G.page.evaluate(() => [Day2.scene.f.ph, Unlocks.has('shield'), Day2.scene.f.crowd.filter((w) => w.eyeG).length])];
  await until(() => G.page.evaluate(() => Day2.scene.f.ph), (v) => v === 'fight', 40000, 0.25); await step(16, 0.25); await until(() => G.page.evaluate(() => [...Net.remote.values()].some((e) => (e.boss && e.boss.id === 'hal') || e.bossId === 'hal')), (v) => v); await until(() => G.page.evaluate(() => Day2.scene.f.crowd.filter((w) => w.gone).length), (v) => v > 0); const rfight = [await H.page.evaluate(() => [Day2.scene.f.ph, !!Day2.scene.f.halE]), await G.page.evaluate(() => [Day2.scene.f.ph, Day2.scene.f.crowd.filter((w) => w.gone).length, [...Net.remote.values()].some((e) => (e.boss && e.boss.id === 'hal') || e.bossId === 'hal')])];
  await H.page.evaluate(() => Day2.scene.f.halE.die({ dir: [1, 0], kind: 'recoil', power: 0.8 })); await step(16, 0.25); await until(() => G.page.evaluate(() => !!Day2.scene.f.halB), (v) => v); await until(() => H.page.evaluate(() => Enemies.list.filter((e) => e.alive).length), (v) => v === 0);
  const rdown = [await H.page.evaluate(() => [Day2.scene.f.ph, Enemies.list.filter((e) => e.alive).length]), await G.page.evaluate(() => [Day2.scene.f.ph, !!Day2.scene.f.halB])];
  await H.page.evaluate(() => { const B = Day2.scene.f.halB; Player.x = B.x + 1.0; Player.z = B.z + 0.6; }); await G.page.evaluate(() => { const B = Day2.scene.f.halB; Player.x = B.x - 1.2; Player.z = B.z + 0.8; });
  for (let g = 0; g < 20 && !(await G.page.evaluate(() => Dialogue.cur)); g++) await step(2, 0.25);
  const rtalk = await G.page.evaluate(() => Dialogue.cur && Dialogue.cur.lines[0].text);
  for (let g = 0; g < 30 && (await H.page.evaluate(() => Day2.scene.f.ph)) === 'talk'; g++) { await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await H.page.evaluate(() => hold('KeyF', true)); await step(4, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(6, 0.25); await until(() => G.page.evaluate(() => Day2.scene.f.ph), (v) => v === 'home');
  const rhome = [await H.page.evaluate(() => [Day2.scene.f.ph, Day2.scene.f.took, Campaign.objective()]), await G.page.evaluate(() => [Day2.scene.f.ph, Day2.scene.f.took])];
  assert(rgave[0][0] === 'ring' && rgave[0][1] === 'street' && rgave[0][2] && rgave[1][0] === 'street' && rgave[1][1] && rgave[1][2] && rhook[0] && rhook[1] > 6 && rturn[0][0] === 'turn' && rturn[0][1] === '18:17' && rturn[0][2] && rturn[1][0] === 'turn' && rturn[1][1] && rturn[1][2] > 0 && rfight[0][0] === 'fight' && rfight[1][0] === 'fight' && rfight[1][1] > 0 && rfight[1][2] && rdown.every((x) => ['down', 'talk'].includes(x[0])) && rdown[0][1] === 0 && rdown[1][1] && rtalk === 'That was everything. Every log. Every capture.' && rhome.every((x) => x[0] === 'home' && x[1]),
    `18:00 the Lower Ring together: the hook given on both (${JSON.stringify(rgave)}), the guest up on the bridge by her hook (${JSON.stringify(rhook)}), 18:17 and the shield on both (${JSON.stringify(rturn)}), Hal and the street at you on both (${JSON.stringify(rfight)}), his fall and the taken down with him (${JSON.stringify(rdown)}), the talk on hers (${rtalk}), the module by the host's hold, home on both (${JSON.stringify(rhome)})`);
  const errs = await Promise.all([H.page.evaluate(() => __errs), G.page.evaluate(() => __errs)]);

  assert(errs.every((e) => e.length === 0), 'no frame errors on either client' + (errs.flat()[0] ? ': ' + errs.flat()[0].slice(0, 300) : ''));
  console.log(JSON.stringify({ ok: true, checks: out }, null, 2));
} catch (e) { console.log(JSON.stringify({ ok: false, errors: [[String(e.message)]], passed: out }, null, 2)); } // (check.mjs shows errors[0][0])
finally { await H.close(); await G.close(); }
