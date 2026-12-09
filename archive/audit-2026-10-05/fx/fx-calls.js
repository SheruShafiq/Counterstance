// what adds ~180 draw calls in the Release's last phase? count visible drawables by kind before and during it
const count = () => { const by = {}; let n = 0; R.scene.traverseVisible((o) => { if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return; n++; const k = (o.isInstancedMesh ? 'Instanced:' : o.type + ':') + (o.material && o.material.type) + (o.parent && o.parent.name ? '@' + o.parent.name : '') ; by[k] = (by[k] || 0) + 1; }); return { n, top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8) }; };
Settings.v.perfHud = true;
__reseed(9); Game.start(1); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0;
place(0, 6, Math.PI);
for (let i = 0; i < 5; i++) { const e = Enemies.spawn('ronin', Math.cos(i * 1.26) * 5, 6 + Math.sin(i * 1.26) * 5, { spawn: 'none' }); e.cooldown = 99; }
__run(0.5); const before = { ...count(), calls: Perf.calls };
Combat.debt = Math.ceil(COUNTER_FORMS.release.debt) + 1; hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.15); hold('KeyE', false);
let during = null; for (let i = 0; i < 240; i++) { __run(1 / 60); if (Game.release && Game.release.phase === 'due' && Game.release.t > 0.2 && !during) during = { ...count(), calls: Perf.calls, alive: Enemies.list.filter((e) => e.alive).length, dying: Enemies.list.filter((e) => e.dying).length }; }
const after = { ...count(), calls: Perf.calls };
return { before, during, after };
