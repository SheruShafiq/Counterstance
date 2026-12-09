// core audit: vee.js:458 and :464 end in a // comment that swallowed code. What does level 3 actually do at its beats?
Game.startPlayground(9); __run(0.8);
for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); Settings.v.elimPress = false;
const e = Enemies.spawn('ronin', -95, 3, {}); e.cooldown = 99; e.hp = e.maxHp = 5000; e.guards = () => false; __run(1.2);
Player.yaw = Math.atan2(e.x - Player.x, e.z - Player.z);
const beats = [], P = Player; let kicks = 0, freezes = [];
const nx = P.elimNext; P.elimNext = function () { const r = nx.apply(this, arguments); beats.push({ step: this.elm && this.elm.step, t: +this.stateT.toFixed(3), eVy: +e.vy.toFixed(1), eY: +(e.y - P.y).toFixed(2) }); return r; };
const kd = Cam.kickDir; Cam.kickDir = function () { if (P.state === 'elim') kicks++; return kd.apply(this, arguments); };
const fz = Time.freeze; Time.freeze = function (s) { if (P.state === 'elim') freezes.push(+(+s).toFixed(3)); return fz.apply(this, arguments); };
hold('Mouse0', true); Input.mouse.b[0] = true; __run(1.5); P.yaw = Math.atan2(e.x - P.x, e.z - P.z); hold('Mouse0', false); Input.mouse.b[0] = false;
const hp0 = e.hp; const seen = new Set();
__run(4, () => { seen.add(P.state); return seen.has('elim') && P.state === 'free'; });
P.elimNext = nx; Cam.kickDir = kd; Time.freeze = fz;
const gaps = beats.map((b, i) => i ? +(b.t - beats[i - 1].t).toFixed(3) : 0);
return { reachedElim: seen.has('elim'), dmg: Math.round(hp0 - e.hp), beats, gapsBetweenBeats: gaps, kickDirCallsInElim: kicks, freezesInElim: freezes };
