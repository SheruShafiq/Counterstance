// The club's saves restored as a reload would (the playthrough's #3 and #4, 2026-10-29): stages 1 to 4 and the ring at 18:00, each from a
// fresh Campaign.start; after 3 s and 15 s: the scene's phase, the objective, the enemies alive and queued, the other hero beside you.
//   node dev/tools/run.mjs dev/scenarios/club-restore.js
await import('/dev/drive.js'); Settings.v.partner = false; Settings.set('hero', ARGS.hero || 'vee'); Player.setHero(ARGS.hero || 'vee', true);
{ const st0 = Combat.strike; Combat.strike = function (q) { Player.hp = Math.max(Player.hp, 60); return st0.call(this, q); }; }
const other = () => { const S = Club.scene, A = S && S.sp, k = (A && A.mate) || (Day2.scene && Day2.scene.mate) || (Story.scene && Story.scene.mate); return k ? [+k.x.toFixed(1), +k.z.toFixed(1), k.fig && k.fig.group.visible !== false] : null; };
const look = () => ({ stage: Campaign.stage, ph: Club.scene && Club.scene.sp ? Club.scene.sp.ph : (Day2.scene && Day2.scene.f.ph) || null, obj: Campaign.objective(), alive: Enemies.list.filter((e) => e.alive).length, q: Campaign.queue.length, other: other() });
const out = {};
for (const [k, s] of [['club1', { place: 'club', stage: 1, clock: 87420 }], ['club2', { place: 'club', stage: 2, clock: 87440 }], ['club3', { place: 'club', stage: 3, clock: 87460 }], ['club4', { place: 'club', stage: 4, clock: 87480 }], ['ring', { place: 'ring', stage: 5, clock: 151200 }]]) {
  Campaign.start({ v: 1, explore: false, serial: 0, ...s }); __run(3); const a = look(); __run(12); out[k] = { at3: a, at15: look() }; }
return { out, errs: __errs.slice(0, 3) };
