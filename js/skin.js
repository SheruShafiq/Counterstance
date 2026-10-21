'use strict';
// ─── Counterstance · the skin: every menu in the code language (CS-202, 2026-10-07) ───────────────────────────────────────────────────────
// The user: "everything should be represented in a coding/software developent like theme with small hints and refrences for any actual
// developers, but be still legible enough for anyone"; "continue on to revamp the whole UI and everything else". The title is js/title.js;
// this is everything else that's HTML (pause, death, victory, settings and controls, how it plays, the Playground's and the town's menus,
// Try options, Tuning, the co-op panel): the old fonts and accents swapped through the page's own variables (the serif, Anton and the red
// and gold gone), each panel a terminal window with a path bar, headings as prompts, the selection in inverse video (the title's own),
// checkboxes as [x]. Words stay plain; the paths and prompts are the developer's nods. Loaded after title.js, before menu.js.
// THE LANGUAGE (written down 2026-10-21, CS-202, from the approved pieces: the title, the implant HUD, the settings panel FB-1014). Every
// menu, old or new, is built from these:
//   colour: true black ground, the panel #050506 behind a 1 px line at 16% paper; one ink, paper #f2f1ec, at 100% (what you act on), 45%
//     (what explains it) and 16% (lines). No accent colours in a menu: the selection is the accent. Red and green only mean fatal and ok.
//   type: JetBrains Mono for everything you read (rows 15 px 600, explanations 12 px, hints 12 px); Saira Condensed, upper case, 22 px, only
//     for the one heading of what you're looking at. Sentence case, plain words; the path bar (~/counterstance/...) is the one nod to code.
//   a row: label left, its control right, drawn as what it is (a switch, a bar, the choices side by side, keys as keys, a button outlined);
//     the row you're on gets a 2 px paper bar on its left and an 8% wash, and only it shows its explanation. A command list (pause, the
//     Playground, the town) inverts the row you're on instead. One white filled button per window at most: the thing you came to do.
//   spacing: rows 9-10 px high padding, 16-22 px window margins; a phone (height <= 520 or width <= 760): no path bar, no key hints, rows 44 px.
//   motion: a window arrives (0.28 s fade, a 12 px slide); states change in 0.12-0.18 s; nothing else moves but the text cursor.
const UISkin = {
  CSS: `
  :root {
    --ink: #000; --paper: #f2f1ec; --paper-dim: rgba(242,241,236,0.62); --red: #f2f1ec; --gold: #f2f1ec; --cyan: #9fd8ff;
    --serif: "Saira Condensed", "Arial Narrow", sans-serif; --mono: "JetBrains Mono", "SFMono-Regular", Consolas, monospace; --num: "JetBrains Mono", monospace;
    --sk-dim: rgba(242,241,236,0.45); --sk-faint: rgba(242,241,236,0.16);
  }
  .overlay:not(#title) { background: rgba(0,0,0,0.74); backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px); }
  .overlay:not(#title) > .panel { background: #050506; border: 1px solid var(--sk-faint); border-radius: 3px; box-shadow: 0 24px 80px rgba(0,0,0,0.65); padding: 0 26px 22px; gap: 16px; }
  .sk-bar { display: flex; align-items: center; gap: 7px; margin: 0 -26px; padding: 9px 14px; border-bottom: 1px solid var(--sk-faint); font: 400 12px/1 var(--mono); color: var(--sk-dim); letter-spacing: 0.02em; }
  .overlay:not(#title) .eyebrow { font: 400 13px/1.4 var(--mono); letter-spacing: 0.02em; text-transform: none; color: var(--sk-dim); }
  .overlay:not(#title) .eyebrow::before { content: "$ "; color: var(--sk-dim); }
  .overlay:not(#title) h2 { font: 600 clamp(30px, 5vw, 48px)/1 "Saira Condensed", sans-serif; letter-spacing: 0.14em; text-transform: uppercase; }
  .overlay:not(#title) .sub { font: 400 14px/1.5 var(--mono); color: var(--paper-dim); }
  .overlay:not(#title) .menu { gap: 0; max-width: none; }
  .overlay:not(#title) .mi { display: grid; grid-template-columns: 18px auto 1fr; column-gap: 10px; align-items: baseline; padding: 6px 12px 6px 4px; border-left: 0; border-radius: 0; }
  .overlay:not(#title) .mi::before { content: " "; font: 700 14px var(--mono); color: inherit; white-space: pre; }
  .overlay:not(#title) .mi .mi-k { font: 700 18px/1.3 var(--mono); color: var(--paper); text-transform: lowercase; }
  .overlay:not(#title) .menu.small .mi .mi-k { font-size: 17px; }
  .overlay:not(#title) .mi .mi-s { font: 400 13px/1.3 var(--mono); color: var(--sk-dim); }
  .overlay:not(#title) .mi:hover, .overlay:not(#title) .mi:focus, .overlay:not(#title) .mi.focus { background: var(--paper); outline: none; }
  .overlay:not(#title) .mi:hover::before, .overlay:not(#title) .mi:focus::before, .overlay:not(#title) .mi.focus::before { content: "›"; color: #000; }
  .overlay:not(#title) .mi:hover *, .overlay:not(#title) .mi:focus *, .overlay:not(#title) .mi.focus * { color: #000 !important; }
  .overlay:not(#title) .mi:disabled { opacity: 0.4; }
  .overlay:not(#title) .stats { gap: 28px; }
  .overlay:not(#title) .stat .v { font: 300 40px/1 var(--mono); }
  .overlay:not(#title) .stat .l { font: 400 11px/1.4 var(--mono); letter-spacing: 0.08em; text-transform: lowercase; color: var(--sk-dim); }
  .overlay:not(#title) .stat .l::before { content: "// "; }
  .rules li .k { font: 700 13px/1.4 var(--mono) !important; letter-spacing: 0.06em; color: var(--paper) !important; }
  .rules li b { font-weight: 700; }
  .overlay:not(#title) button:not(.mi):not(.bind) { font: 500 13px/1 var(--mono); letter-spacing: 0.04em; text-transform: none; border-radius: 2px; }
  .tabs button { font: 500 14px/1 var(--mono) !important; text-transform: lowercase !important; letter-spacing: 0.02em !important; }
  .tabs button[aria-selected="true"] { background: var(--paper) !important; color: #000 !important; }
  .sgrp { font: 600 12px/1 var(--mono) !important; letter-spacing: 0.04em !important; text-transform: none !important; color: var(--paper) !important; }
  .sgrp::before { content: "## "; color: var(--sk-dim); }
  .set label { font: 500 15px/1.35 var(--mono); }
  .set .d { font: 400 13px/1.45 var(--mono); color: var(--sk-dim); }
  .set output { color: var(--paper) !important; font-family: var(--mono) !important; }
  input[type="range"] { accent-color: #f2f1ec; }
  input[type="checkbox"] { appearance: none; -webkit-appearance: none; width: 36px; height: 20px; margin: 0; border: 1px solid rgba(242,241,236,0.45); border-radius: 2px; position: relative; cursor: pointer; background: transparent; }
  input[type="checkbox"]::after { content: " "; position: absolute; inset: 0; display: grid; place-items: center; font: 700 12px/18px var(--mono); color: var(--paper); text-align: center; }
  input[type="checkbox"]:checked { background: var(--paper); }
  input[type="checkbox"]:checked::after { content: "x"; color: #000; }
  .binds th, .binds td, .binds tr.grp td { font-family: var(--mono) !important; } .binds td { font-size: 14px; }
  .binds tr.grp td { color: var(--paper) !important; letter-spacing: 0.04em !important; text-transform: none !important; }
  .binds tr.grp td::before { content: "## "; color: var(--sk-dim); }
  .bind { font-family: var(--mono) !important; }
  .bind.wait { background: var(--paper) !important; color: #000 !important; }
  .hint, .pg-state, .try-w, .try-what { font-family: var(--mono) !important; }
  .try-g { color: var(--paper) !important; } .try-h { font: 700 17px/1.2 var(--mono) !important; }
  .try-row .mi[aria-pressed="true"] { background: var(--paper) !important; } .try-row .mi[aria-pressed="true"] * { color: #000 !important; }
  kbd { font-family: var(--mono); background: transparent; color: var(--paper); box-shadow: inset 0 0 0 1px rgba(242,241,236,0.45); }
  /* the co-op panel in the settings panel's language (CS-202, 2026-10-21; it was the last menu only skinned, a terminal session with
     bracketed buttons and pink and blue words): one window with its path, the heading the panel's, each field a row (the label on the left,
     what you type on the right), Connect the one white button, the status a plain line, friendly fire the panel's switch. net.js keeps
     the markup and every function */
  #coop { background: rgba(0,0,0,0.74) !important; backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px); font: 400 13px/1.55 var(--mono) !important; animation: ov-in 0.28s cubic-bezier(0.2, 0.9, 0.3, 1); }
  #coop .box { width: min(600px, calc(100vw - 32px)) !important; background: #050506 !important; border: 1px solid var(--sk-faint) !important; border-radius: 3px; padding: 0 22px 16px !important; box-shadow: 0 24px 80px rgba(0,0,0,0.65); animation: pn-in 0.34s cubic-bezier(0.2, 0.9, 0.3, 1); }
  #coop .box::before { content: "~/counterstance/coop"; display: block; margin: 0 -22px 12px; padding: 9px 14px; border-bottom: 1px solid var(--sk-faint); font: 400 12px/1 var(--mono); color: var(--sk-dim); }
  #coop h2 { display: flex; align-items: baseline; gap: 12px; margin: 0 0 2px !important; font: 600 22px/1.1 "Saira Condensed", sans-serif !important; letter-spacing: 0.08em !important; text-transform: uppercase !important; color: var(--paper); }
  #coop h2 b { font: 400 12px/1 var(--mono); letter-spacing: 0; text-transform: none; color: var(--sk-dim) !important; }
  #coop p { color: var(--sk-dim) !important; font-size: 12px; margin: 4px 0 10px !important; }
  #coop .row { margin: 0 !important; gap: 10px !important; }
  #coop .row:has(.field) { display: grid !important; grid-template-columns: 110px minmax(0, 1fr); align-items: center; padding: 6px 10px; border-left: 2px solid transparent; transition: background 0.12s; }
  #coop .row:has(.field):focus-within { background: rgba(242,241,236,0.06); border-left-color: var(--paper); }
  #coop label.lab { width: auto !important; font: 600 15px/1.3 var(--mono) !important; letter-spacing: 0 !important; text-transform: none !important; color: var(--paper) !important; }
  #coop input.field { min-width: 0 !important; background: transparent !important; border: 0 !important; border-bottom: 1px solid var(--sk-faint) !important; border-radius: 0; font: 600 18px/1.2 var(--mono) !important; letter-spacing: 0.12em !important; color: var(--paper) !important; padding: 6px 2px !important; caret-color: var(--paper); }
  #coop input.field:focus { outline: none; border-bottom-color: var(--paper) !important; } #coop input.name { font-size: 15px !important; letter-spacing: 0.02em !important; text-transform: none !important; }
  #coop input.field::placeholder { color: rgba(242,241,236,0.3); }
  #coop .row:has(#co-connect-room) { padding: 12px 0 2px; }
  #coop button { font: 500 13px/1 var(--mono) !important; letter-spacing: 0.02em !important; text-transform: none !important; background: transparent !important; color: var(--paper) !important; box-shadow: inset 0 0 0 1px rgba(242,241,236,0.35) !important; border-radius: 3px; padding: 9px 14px !important; transform: none !important; transition: background 0.12s, color 0.12s; }
  #coop button.small { padding: 7px 11px !important; color: var(--paper-dim) !important; box-shadow: inset 0 0 0 1px rgba(242,241,236,0.2) !important; } /* secondary, but a first-time host finds them (HQ, 2026-10-21) */
  #coop #co-connect-room, #coop button:hover, #coop button:focus-visible { background: var(--paper) !important; color: #000 !important; outline: none; }
  #coop #co-connect-room { padding: 9px 22px !important; font-weight: 700 !important; } #coop #co-connect-room:disabled { opacity: 1; background: transparent !important; color: var(--paper) !important; }
  #coop .status { color: var(--paper) !important; font-size: 13px; margin-top: 8px !important; min-height: 1.4em; } #coop .status:not(:empty)::before { content: ""; display: inline-block; width: 6px; height: 6px; border-radius: 3px; background: var(--paper); margin: 0 10px 1px 2px; vertical-align: middle; }
  #coop .row:has(#co-ff) { padding: 8px 10px; } #coop .row:has(#co-ff) label { font: 600 15px/1.3 var(--mono); color: var(--paper); gap: 12px !important; }
  #coop #co-ff-s { font: 400 12px var(--mono); color: var(--sk-dim) !important; }
  #coop input[type="checkbox"] { order: 2; width: 38px; height: 20px; border: 0; border-radius: 10px; background: rgba(242,241,236,0.16); transition: background 0.18s; }
  #coop input[type="checkbox"]::after { content: ""; inset: 3px auto 3px 3px; width: 14px; height: 14px; border-radius: 7px; background: #9a9890; transition: transform 0.18s, background 0.18s; }
  #coop input[type="checkbox"]:checked { background: var(--paper); } #coop input[type="checkbox"]:checked::after { content: ""; transform: translateX(18px); background: #000; }
  #coop input[type="checkbox"]:disabled { opacity: 0.5; }
  #coop .how { color: var(--sk-dim) !important; border-top: 1px solid var(--sk-faint) !important; font-size: 12px !important; line-height: 1.6; margin-top: 10px !important; } #coop .how b, #coop .k { color: var(--paper) !important; font-weight: 600; }
  #coop textarea { background: transparent !important; border: 1px solid var(--sk-faint) !important; color: var(--paper) !important; font-family: var(--mono) !important; }
  #coop summary { font: 400 12px var(--mono); color: var(--sk-dim) !important; } #coop summary:hover { color: var(--paper) !important; }
  #coop .row:has(#co-close) { padding-top: 10px; }
  @media (max-height: 520px), (max-width: 760px) { /* a phone: the rows a thumb can hit, nothing to read but what you need */
    #coop { place-items: start center; padding-top: 8px; } #coop .box { padding: 0 14px 10px !important; } #coop .box::before { display: none; } #coop h2 { margin-top: 10px !important; }
    #coop .row:has(.field) { min-height: 44px; padding: 2px 8px; grid-template-columns: 70px minmax(0, 1fr); } #coop button { padding: 12px 14px !important; } #coop .row:has(#co-ff) { min-height: 44px; }
  }
  #co-badge { font-family: var(--mono) !important; letter-spacing: 0.04em !important; text-transform: lowercase; }
  #townmenu h2 { font: 600 30px/1 "Saira Condensed", sans-serif; letter-spacing: 0.14em; text-transform: uppercase; }
  `,
  // the path each window shows: where you are, as a developer would see it
  PATHS: { pause: '~/counterstance — paused (^Z)', dead: '~/counterstance — exited, code 1', victory: '~/counterstance — exited, code 0', options: '~/.config/counterstance', howto: 'man counterstance', pgmenu: '~/counterstance/playground', try: '~/counterstance/try --options', tune: '~/counterstance/tune.json', townmenu: '~/tombaugh — explore' },
  init() {
    const st = document.createElement('style'); st.id = 'skin'; st.textContent = this.CSS; document.head.appendChild(st);
    this.dress(); new MutationObserver(() => this.dress()).observe(document.body, { childList: true }); // menus built later (the town's) get dressed too
    // the old words that were the prototype's theme (2026-10-07: "these things are remnants of the original prototype")
    const set = (sel, text) => { const el = document.querySelector(sel); if (el) el.textContent = text; };
    set('#dead .eyebrow', 'process exited'); set('#victory h2', 'Cleared.');
  },
  dress() {
    for (const sec of document.querySelectorAll('section.overlay:not(#title), div.overlay')) {
      const panel = sec.querySelector(':scope > .panel'); if (!panel || panel.querySelector(':scope > .sk-bar')) continue;
      const bar = document.createElement('div'); bar.className = 'sk-bar'; bar.innerHTML = `<span>${this.PATHS[sec.id] || '~/counterstance/' + sec.id}</span>`; // the path alone: no window dots (the user, 2026-10-13: "Also don't like macbook window interaction buttons")
      panel.insertBefore(bar, panel.firstChild);
    }
  },
};
UISkin.init();
