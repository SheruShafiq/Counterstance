// The first hour, solo, end to end (dev/playthrough.js has the beats and the monitor; HQ's first review, 2026-10-29).
//   node dev/tools/run.mjs dev/scenarios/playthrough.js --size 1280x720 [--arg hero=vee|clyde] [--arg phone=1 --size 852x393] [--arg time=1] [--arg shots=0] [--arg from=day3] [--arg to=day2]
// → dev/shots/pt_<hero>[_phone]_*.png; the timeline as the result
await import('/dev/drive.js');
// (QA 2026-11-05: as a player on the live site sees it: a dev row's pick stored in this browser's profile is not theirs; the cast check left
// 'A' saved once, and Chapter 7's turn played with the old grey mannequins)
if (typeof Variant !== 'undefined') for (const [id, d] of Object.entries(Variant.defs)) if (d && d.dev) delete Variant.v[id];
Settings.v.partner = false; // (the solo partner's hidden frame can't boot in the stepped harness: dev/partner-solo.mjs is its own test; the co-op runner plays the pair)
const hero = ARGS.hero || 'vee', tag = `pt_${hero}${ARGS.phone ? '_phone' : ''}`;
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('hero', hero); Player.setHero(hero, true);
Sound.init(); Sound.setVolume(0); if (Sound.ctx && Sound.ctx.state !== 'running') { try { await Sound.ctx.resume(); } catch (e) { /* no gesture */ } } // (a running context, so the music and the ambience change state as in play; nothing out loud)
const M = await import('/dev/playthrough.js?v=' + Date.now());
const S = async (s) => __run(s), opts = { hero, tag, shots: ARGS.shots !== '0', time: !!ARGS.time, upto: ARGS.upto, from: ARGS.from, to: ARGS.to }; window.__pt.every = +ARGS.every || 0; window.__pt.tag = tag; // (--arg upto=firsthour: New Game to 20 s into the club's separation; --arg every=5: a frame every 5 s) // (--arg upto=podrow: stop on reaching that place, no restores)
let err = null; try { await M.play(S, opts); } catch (e) { err = String(e && e.stack || e).slice(0, 600); }
const PT = window.__pt; let rest = null; if (!opts.upto) try { rest = await M.restores(S, opts); } catch (e) { rest = String(e && e.stack || e).slice(0, 300); }
await Promise.all(window.__shots);
return { hero, secs: +PT.t.toFixed(1), err, work: M.workSum ? M.workSum() : null, spikes: window.__pt.spikes || null, monitorErr: PT.monitorErr, places: PT.places, waits: PT.waits, fights: PT.fights, stalls: PT.stalls, saves: PT.saves.map((s) => s.key), restores: rest, ev: PT.ev, snaps: PT.snaps, at: PT.at, errs: __errs.slice(0, 8) };
