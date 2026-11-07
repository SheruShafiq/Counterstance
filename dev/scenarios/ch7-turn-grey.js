// QA 2026-11-05: a grey mannequin at Chapter 7's turn. Which figures show the old figure's parts (castHidden meshes visible) or no cast body
const P = Player, C = TownArt.CHAPEL; Settings.set('hero', ARGS.hero || 'vee'); P.setHero(ARGS.hero || 'vee', true);
Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); __run(0.5);
const S = Chapter7.scene, F = S.f; P.x = C.aisle; P.z = C.altar[1] + 9; P.y = World.groundAt(P.x, P.z, 1); __run(0.5);
const key = Input.binds.kb.release; Combat.debt = Tune.get('costRelease') + 1; Input.keys.add(key); P.startGather(); for (let i = 0; i < 60 * 20 && F.ph !== 'turn'; i++) __run(1 / 60); Input.keys.delete(key);
const scan = () => { const out = []; R.scene.traverse((o) => { if (o.isMesh && o.userData.castHidden && o.visible) { let p = o, vis = true; while (p) { if (!p.visible) vis = false; p = p.parent; } if (vis) { const w = new THREE.Vector3(); o.getWorldPosition(w); out.push(`${o.name || o.geometry.type} @${w.x.toFixed(1)},${w.y.toFixed(1)},${w.z.toFixed(1)}`); } } }); return out; };
const figs = [S.priest, ...(S.sleepers || [])].filter(Boolean).map((w) => ({ cast: w.fig && w.fig.kind, body: !!(w.fig && w.fig.body), vis: w.fig && w.fig.group.visible, risen: !!w.risen }));
const res = { ph: F.ph, q: F.q && F.q.k, scan0: scan().slice(0, 20), figs: figs.slice(0, 6), enemies: Enemies.list.map((e) => `${e.type} cast:${!!(e.fig && e.fig.body)}`).slice(0, 8) };
__run(0.6); res.scan1 = scan().slice(0, 20); return (async () => { Game.draw(1 / 60); await __shot('ch7_turn_grey'); await Promise.all(window.__shots || []); res.errs = __errs.slice(0, 5); return res; })();
