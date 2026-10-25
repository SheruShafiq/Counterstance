// Every menu as the player sees it (CS-202, 2026-10-21: the menus redone in the design language, before/after for each landing).
//   node dev/tools/run.mjs dev/scenarios/menus.js --arg menu=coop --size 1280x800 --screenshot menu_coop
//   menu: pause, options, coop, try, tune, pgmenu, townmenu; --arg touch=1 the phone's layout (with --size 852x393)
if (ARGS.touch) { Settings.set('tUpright', innerHeight > innerWidth); Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
// --arg old=1: without the phone fitting of 2026-10-25 (FB-688), for a before/after on the same tree
if (ARGS.old == 1) { const st = document.getElementById('shell'); st.textContent = st.textContent.replace(/\/\* the menus on a phone, fitted[\s\S]*?"Tou…"\) \*\//, ''); }
Game.startPlayground(9); __run(0.5); if (typeof Variant !== 'undefined') Variant.build();
const m = ARGS.menu || 'pause';
if (m === 'coop') CoopUI.open(); else if (m === 'townmenu') Campaign.openLocations(); else if (m === 'pgmenu') PG.open(); else if (m === 'tune') PG.openTune(); else Menu.open(m);
__run(0.1); // (a frame after opening: the touch layer hides on its next update)
// (menus fade in on the real clock, which the harness doesn't run)
for (const el of document.querySelectorAll('.overlay:not([hidden]), .overlay:not([hidden]) > .panel, #coop, #coop .box')) { el.style.animation = 'none'; el.style.opacity = '1'; }
await new Promise((r) => __realTimeout(r, 300));
const vis = [...document.querySelectorAll('.overlay:not([hidden]), #coop:not([hidden])')].map((e) => e.id);
return { open: vis, cur: Menu.cur };
