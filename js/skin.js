'use strict';
// ─── Counterstance · the skin: every menu in the code language (CS-202, 2026-10-07) ───────────────────────────────────────────────────────
// The user: "everything should be represented in a coding/software developent like theme with small hints and refrences for any actual
// developers, but be still legible enough for anyone"; "continue on to revamp the whole UI and everything else". The title is js/title.js;
// this is everything else that's HTML (pause, death, victory, settings and controls, how it plays, the Playground's and the town's menus,
// Try options, Tuning, the co-op panel): the old fonts and accents swapped through the page's own variables (the serif, Anton and the red
// and gold gone), each panel a terminal window with a path bar, headings as prompts, the selection in inverse video (the title's own),
// checkboxes as [x]. Words stay plain; the paths and prompts are the developer's nods. Loaded after title.js, before menu.js.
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
  .sk-bar i { width: 9px; height: 9px; border-radius: 50%; background: rgba(242,241,236,0.18); }
  .sk-bar span { margin-left: 8px; }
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
  #coop .box { font-family: var(--mono); border-radius: 3px; }
  #coop h2 { font-family: "Saira Condensed", sans-serif !important; }
  #townmenu h2 { font: 600 30px/1 "Saira Condensed", sans-serif; letter-spacing: 0.14em; text-transform: uppercase; }
  `,
  // the path each window shows: where you are, as a developer would see it
  PATHS: { pause: '~/counterstance — paused (^Z)', dead: '~/counterstance — exited, code 1', victory: '~/counterstance — exited, code 0', options: '~/.config/counterstance', howto: 'man counterstance', pgmenu: '~/counterstance/playground', try: '~/counterstance/try --options', tune: '~/counterstance/tune.json', townmenu: '~/tombaugh' },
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
      const bar = document.createElement('div'); bar.className = 'sk-bar'; bar.innerHTML = `<i></i><i></i><i></i><span>${this.PATHS[sec.id] || '~/counterstance/' + sec.id}</span>`;
      panel.insertBefore(bar, panel.firstChild);
    }
  },
};
UISkin.init();
