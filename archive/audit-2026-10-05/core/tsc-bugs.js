// core audit: do the two bugs TypeScript's checker reported actually fire at runtime?
const out = {};
const errsAt = () => (window.__errs || []).length;
// 1) game.js:148 assigns Combat.tokens.melee, a getter-only accessor (combat.js:57), in strict mode
let threw = null;
try { Game.start(1); } catch (e) { threw = String(e); }
out.arcadeStartThrew = threw;
out.bannerAfterStart = Game.banner ? Game.banner.text : null; // set on the line after the assignment
out.meleeTokens = Combat.tokens.melee;
let threw8 = null; try { Game.startWave(8); } catch (e) { threw8 = String(e); }
out.wave8Threw = threw8; out.meleeTokensWave8 = Combat.tokens.melee; // the design wants 3 attackers from wave 8
// 2) counters.js:574 uses gy outside the block that declared it (Thunder God's landing)
Game.startPlayground(9); __run(0.6);
for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI);
const e = Enemies.spawn('ronin', -95, 2, {}); e.cooldown = 99; e.hp = e.maxHp = 5000; __run(1.2);
Combat.debt = 18;
const before = errsAt();
Game.startThunder(10);
const r = Game.release, P = Player;
out.god = !!(r && r.god);
// jump the route-drawing and the hundred cuts: put it where the storm ends (counters.js:535)
r.phase = 'rise'; r.t = 0; r.gx = P.x; r.gz = P.z; r.gy = P.y; r.shot = null; r.aim = [e.x, e.z];
let craterCalls = 0; const oc = Destruct.crater; Destruct.crater = function (...a) { craterCalls++; return oc.apply(this, a); };
let phases = [];
__run(4.2, () => { if (Game.release && phases[phases.length - 1] !== Game.release.phase) phases.push(Game.release.phase); });
Destruct.crater = oc;
out.phases = phases; out.craterCalls = craterCalls;
out.newErrs = (window.__errs || []).slice(before).map(String).slice(0, 4);
return out;
