// Chapter 6, "The Last Dance", solo from a load at 00:17 (CS-030): the slash, the beg (three hugs held by HOLD F beside him), the chorus
// (his blows parried by a fair reader: 70% of those that reach), the glance, the last hug and the cut on her own attack press in his second.
// Every phase stamped with the time and her health; frames at each beat. As Vee, or as Clyde (the chapter switches a solo Clyde to Vee).
//   node dev/tools/run.mjs dev/scenarios/ch6-run.js --size 1280x720 [--arg hero=clyde] [--arg miss=1] → dev/shots/ch6_<hero>_<n>.png
// --arg miss=1: the first last hug's second passes with no press (he fights on), the second one is cut
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = { ph: [], hp: [] };
Settings.set('hero', hero); P.setHero(hero, true);
const shot = async (n) => { await __shot(`ch6_${hero}_${n}`); out.push(n); };
const F = () => Chapter6.scene && Chapter6.scene.f, boss = () => Chapter6.scene && Chapter6.scene.boss;
let last = '', T = 0; const step = (s) => { for (let i = 0; i < Math.round(s * 60); i++) { __run(1 / 60); T += 1 / 60; const f = F(); if (f && f.ph !== last) { last = f.ph; info.ph.push([+T.toFixed(1), last, Math.round(P.hp), Campaign.clockText()]); } } };
// the parries: a fair reader (Combat.strike, as the playthrough's): 70% of his blows that reach her parried
let pn = 7; { const st0 = Combat.strike; Combat.strike = function (q) { pn = (pn * 16807 + 7) % 2147483647; if (pn % 10 < 7) { P.caught = false; P.rust = 0; P.parryWin = PARRY_WINDOW; } return st0.call(this, q); }; }
const near = () => { const e = boss(); if (!e) return; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); Cam.yaw = Math.atan2(-dx, -dz); P.yaw = Math.atan2(dx, dz); Input.touchStick = d > 1.6 ? [0, 1] : [0, 0]; return d; };
const hug = async (n) => { for (let i = 0; i < 400; i++) { near(); if (Dialogue.offerOn && Dialogue.offerOn.id === 'ch6hug') break; step(0.05); } info['offer' + n] = !!(Dialogue.offerOn && Dialogue.offerOn.id === 'ch6hug'); hold('KeyF', true); for (let i = 0; i < 30 && !(F() && F().hug); i++) { near(); step(1 / 60); } Input.touchStick = [0, 0]; hold('KeyF', false); info['hugged' + n] = !!(F() && F().hug); }; // (walking in while held, as a player does)
Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 }); step(0.2); await shot('00_load');
step(0.6); await shot('01_slash'); step(1.6); await shot('02_card'); info.hpAfterSlash = Math.round(P.hp);
// the beg: three hugs
for (let n = 1; n <= 8 && F().ph === 'beg'; n++) { await hug(n); step(0.4); if (n <= 3) await shot('03_hug' + n); step(1.2); } info.hugs = F().hugs;
step(1); info.afterBeg = F().ph;
// the chorus: stand by him and let him come; the parries counted by the chapter
for (let i = 0; i < 60 * 120 && F().ph === 'chorus'; i += 3) { near(); if (i % 30 === 0) tap('Mouse0'); step(3 / 60); if (F().q && !F().q.done && F().q.t > 0.2 && !info.look) { info.look = Combat.stats.parries; await shot('04_look'); } if (P.state === 'dead') { info.died = (info.died || 0) + 1; Game.retry && Game.retry(); step(1); } }
info.parries = Combat.stats.parries; step(0.3); await shot('05_glance'); step(3);
// the last hug and the cut (or, with miss, one second let pass first)
const lastHug = async (cut) => { for (let k = 0; k < 8 && !(F().hug && F().hug.melt); k++) { await hug('L'); if (!(F().hug && F().hug.melt)) step(1.2); } info.lastTries = (info.lastTries || 0) + 1; for (let i = 0; i < 90 && !(F().hug && F().hug.melt && F().hug.t > 0.3); i++) step(1 / 60); await shot(cut ? '06_melt' : '06_melt_missed'); if (cut) { tap('Mouse0'); step(0.2); } else step(1.6); };
if (ARGS.miss) { await lastHug(false); info.afterMiss = F().ph; step(1.5); }
await lastHug(true); step(0.6); info.end = [F().ph, Campaign.clockText(), boss() ? boss().alive : null]; await shot('07_cut');
step(2.6); await shot('08_body'); info.restCam = F().restCam && [F().restCam.pos.x, F().restCam.pos.y, F().restCam.pos.z].map((v) => +v.toFixed(2)); info.bodyAt = F().body && [+F().body.x.toFixed(2), +F().body.z.toFixed(2)]; { const B = F().body; if (B) { P.x = B.x + 1; P.z = B.z + 1; P.vx = P.vz = 0; } } step(5.5); info.card = Game.banner && [Game.banner.over, Game.banner.text]; await shot('09_card');
info.obj = Campaign.objective(); info.hero = P.hero; info.music = Music.playing;
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
