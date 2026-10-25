// The title's opening at one moment, for Earth's rings' takes (CS-202, FB-407, FB-440): --arg t=<seconds into the pull>
//   node dev/tools/run.mjs dev/scenarios/title-rings.js --arg t=2 --screenshot rings_2
const P = window.__titleIntro;
try { localStorage.setItem('cs3_titleSeen', '1'); } catch (e) { /* blocked */ }
Game.toTitle(); __run(0.2); if (typeof WhatsNew !== 'undefined') WhatsNew.close();
const at = () => { P.restart(true); Title.ui('Space'); P.age(+ARGS.t || 0); };
at(); P.draw(4); await new Promise((r) => __realTimeout(r, 2500)); // the Earth maps land from their worker
at(); P.draw(30); P.finish(); const t0 = performance.now(); for (let i = 0; i < 120; i++) { P.draw(1); P.finish(); } const ms = (performance.now() - t0) / 120; // (CPU and GPU: each frame waited for with gl.finish)
at(); P.draw(1);
return { state: P.get().state, T: P.get().T, msPerFrame: +ms.toFixed(2) };
