// ─── Counterstance · the heroes, as definitions (CS-179) ─────────────────────────────────────────────────────────────
// The user, 2026-10-02: "Is the codebase too much of a mess for u to handle? Do you need to do some passes to get shit under
// control?" Clyde arrived as patches on Vee: wrappers round Player.update, render and init, and "is this Clyde?" checks in
// six files. Now each hero is a definition that the one body (player.js, movement.js) reads at its seams:
//   offence(P, mv, canAct)  what a press of attack does          hold(P, mv)      what holding it does
//   preUpdate(P, dt)        before the body's frame (a gun that reads its own presses and its own cooldown)
//   parryClip(P, cls, dy, pick)  which pose catches a blow (light, medium, shell, bolt, wave; heavy ones are the body's)
//   heavyParry(P, dy, s) / flick(P, side)  a heavy blow's strain clip, a bullet's (parryClip gets the blow s too)
//   deflect(P, s, cls, o) / strain(P, t, dt) / beamAt(P) / beamEnd(P) / flowEnd(P, n)  a parry by the body, not a blade (Clyde's limbs):
//                           its own layer on the shared parry (deflect.js skips the blade's parts), the strain's shove, a beam split on
//                           the hand, the Wall's end
//   pose(P, pose, dt)       what rides on the pose before the rig solves it (Clyde's arms carry the gun)
//   blade                   a blade that leaves a trail (and blurs)      render(ent)  what's in the hands, every frame
//   counter(form, level)    what a Counter becomes                       hud(ctx...)  the hero's own HUD (rounds, the reload)
//   reset(P)                its state at a fresh start                   enter(P) / leave(P)  taking it up, putting it down
//   carry(P) / restore(P, s)  what rides along to another Playground station, as the Weight does (Clyde's gun's rung)
//   postUpdate(P, dt)       after the body's frame (Clyde faces his crosshair, whichever way his legs go)
//   onStreak(P, n)          the streak grew by n parries       onHitLoss(P, n, share)  a hit took n Weight, that share of it (Clyde's gun)
//   states: { name(P, dt, mv) }  the hero's own states (Clyde's Counters: the Spree's dash and spin, the Dome)
//   dash(P, mv) / jumpHold(P) / hook(P) / slideJump(P, s) / onKill(P, e)  the body's moves taken over, and a kill (the heavy, heavy.js:
//                           no dash, a held jump loads a blast, X his meathook, a launch out of a fast slide, shells back)
//   gather(P, dt, form, CL) / gatherPose(e, out) / gatherTint(form)  its own charge for a Counter (Clyde's: no sword stance)
//   moves(P, proc) / gaitRate(P, v)  its own locomotion in place of the shared procs, and its cadence (Clyde's basics, moves.js:
//                           his stand, walk, run, strafe, jump, landing and slide)
//   landing(P, v)           a landing a hero's own state handles (true: the body's fall does nothing; the heavy's meteor lands as its crater)
//   lock                    false: no hard lock and no soft lock (a free-aim shooter)
//   cam                     the camera's profile: { shoulder, distK, aim } (over the shoulder, closer, the aiming pitch range)
//   name, rim               who it is, and the rim light it wears
// Vee is in vee.js, Clyde in clyde.js. The partner's puppet (net.js) reads the same definitions, and so will the one fighting
// beside you (CS-184).
'use strict';

const HEROES = {};
function defineHero(id, def) { return (HEROES[id] = Object.assign({ id, name: id, rim: '#efe8d8', blade: true }, def)); }

Player.hero = 'vee';
// (Clyde is the shotgun build, heavy.js's definition of him on top of clyde.js's: the user, 2026-10-09: "Clyde's new shotgun build is fully
// approved"; the gun kit and its Try row went the same day)
// the heroes a player picks: every definition but one another stands in for (heroDef maps clyde to clydeHeavy; picking clydeHeavy left you Clyde)
function heroPicks() { const ks = Object.keys(HEROES); return ks.filter((id) => !ks.some((k) => k !== id && heroDef(k) === HEROES[id])); }
function heroDef(h) { const d = HEROES[h] || HEROES.vee; return d.id === 'clyde' && HEROES.clydeHeavy ? HEROES.clydeHeavy : d; }
Object.defineProperty(Player, 'def', { get() { return heroDef(this.hero); }, configurable: true });
// Take up a hero (V in the Playground, the title's hero row): the one put down lets go of whatever it held.
// The solo hot swap (the user, 2026-12-11: "Shared health and everything but hot swappable Vee and Clyde with "V" unless CO OP"): alone in
// the arcade or the Playground, V puts down one hero and takes up the other where you stand, mid-fight; one body's health (Player.hp,
// which setHero never touches), one Weight, one streak. In co-op each player is one hero, so V there is the partner swap or nothing (bot.js).
Player.soloSwap = function () {
  if (Net.connected || Bot.on || Game.state !== 'play' || !(Game.mode === 'arcade' || (typeof PG !== 'undefined' && PG.active))) return false;
  if (typeof ClubSlice !== 'undefined' && ClubSlice.on) return false; // (the club slice's V is its Switch)
  if (['dead', 'ride', 'release', 'gather'].includes(this.state)) return false;
  const ids = heroPicks(); this.setHero(ids[(ids.indexOf(this.def.id) + 1) % ids.length]); return true;
};
Player.setHero = function (h, quiet = false) {
  const was = this.def, now = heroDef(h);
  if (was !== now && was.leave) was.leave(this);
  Settings.set('hero', now.id); this.hero = now.id; if (this.useFig) this.useFig(now.id); // (their own body: dress.js)
  this.faceSpine = 0; // (the last hero's face-on-the-spine, Vee's run (rig.js, FB-1018), never carried into the next hero's leans)
  if (now.enter) now.enter(this);
  if (this.fig) this.fig.setRim(now.rim);
  Net.send('ev', { t: 'hero', h: now.id });
  if (!quiet) { FX.text(this.x, this.y + 2.4, this.z, now.name.toUpperCase(), { size: 22, color: now.rim, life: 1.2, pop: 1.4 }); Sound.say('transform', { k: 0 }); }
};
