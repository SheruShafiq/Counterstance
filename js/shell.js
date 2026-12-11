'use strict';
// ─── Counterstance · the shell: the menus as the tools a developer would use (CS-202, 2026-10-07) ─────────────────────────────────────────
// The user: "I noticed your menu redesigns are essentially just re colors, feel free to change whatever, swap the whole UI/UX design". So each
// player-facing menu becomes a tool, its words still plain: pause is a command palette (type to filter), settings a config file you edit in
// place (settings.toml), controls a keybindings.json, death a crash log, victory a clean exit, how it plays a man page. The old panels stay
// underneath as the backend: every line reads the old control and drives it (the same input and change events), so menu.js keeps saving,
// capturing keys and running every action as before. Keys and the pad come in through Menu.onUi; typing is read from the key codes (never a
// text box), so no letter reaches the game. The dev panels (Playground, Try options, Tuning, the town's menu) keep the skin only (skin.js).
const UIShell = {
  CSS: `
  .sh-on > :not(.sk-bar):not(.sh-view) { display: none !important; }
  .sh-view { font: 400 15px/1.55 var(--mono); color: var(--paper); display: grid; gap: 10px; min-width: min(680px, 86vw); }
  .sh-dim { color: var(--sk-dim); } .sh-faint { color: rgba(242,241,236,0.3); }
  .sh-in { display: flex; gap: 10px; align-items: center; font-size: 20px; padding: 6px 0 8px; border-bottom: 1px solid var(--sk-faint); }
  .sh-in .p { color: var(--sk-dim); } .sh-cur { display: inline-block; width: 0.55em; height: 1.05em; vertical-align: -0.18em; background: var(--paper); animation: sh-b 1.1s steps(1) infinite; }
  @keyframes sh-b { 50% { opacity: 0; } }
  .sh-ph { color: rgba(242,241,236,0.3); }
  .sh-row { display: grid; grid-template-columns: 22px minmax(120px, auto) 1fr auto; column-gap: 12px; align-items: baseline; padding: 5px 10px 5px 4px; cursor: pointer; }
  .sh-row b { font-weight: 700; font-size: 17px; } .sh-row .d { color: var(--sk-dim); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .sh-row .s { color: rgba(242,241,236,0.35); font-size: 12px; }
  .sh-row.on { background: var(--paper); } .sh-row.on * { color: #000 !important; } .sh-row:not(.on):hover { background: rgba(242,241,236,0.08); }
  .sh-row mark { background: none; color: inherit; text-decoration: underline; text-underline-offset: 3px; }
  .sh-grp { font-size: 12px; color: var(--sk-dim); padding: 10px 4px 2px; } .sh-list { max-height: min(56vh, 520px); overflow: auto; scrollbar-width: thin; }
  .sh-flags { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: baseline; font-size: 13px; padding: 2px 0 6px; border-bottom: 1px solid var(--sk-faint); } .sh-flags b { font-weight: 600; padding: 0 4px; }
  .sh-hint { font-size: 12px; color: rgba(242,241,236,0.38); padding-top: 4px; border-top: 1px solid var(--sk-faint); }
  .sh-tabs { display: flex; gap: 2px; border-bottom: 1px solid var(--sk-faint); font-size: 13px; }
  .sh-tabs span { padding: 6px 14px; color: var(--sk-dim); cursor: pointer; } .sh-tabs span.on { color: var(--paper); box-shadow: inset 0 -2px 0 var(--paper); }
  .sh-file { max-height: min(58vh, 520px); overflow: auto; font-size: 14px; line-height: 1.75; scrollbar-width: thin; }
  .sh-ln { display: grid; grid-template-columns: 34px 1fr; column-gap: 12px; cursor: pointer; white-space: pre; }
  .sh-ln i { font-style: normal; color: rgba(242,241,236,0.22); text-align: right; } .sh-ln .k { color: var(--paper); } .sh-ln .sec { color: var(--sk-dim); }
  .sh-ln .v { color: #9fd8ff; } .sh-ln .vt { color: #b7f0c0; } .sh-ln .vf { color: #ff9e9e; } .sh-ln .c { color: rgba(242,241,236,0.32); }
  .sh-ln.on { background: rgba(242,241,236,0.1); box-shadow: inset 2px 0 0 var(--paper); } .sh-ln.on .arrow { color: var(--paper); }
  .sh-ln .arrow { color: transparent; } .sh-ln.wait .v { background: var(--paper); color: #000; }
  .sh-ln:hover { background: rgba(242,241,236,0.05); } .sh-ln:hover .arrow { color: var(--sk-dim); } .sh-ln .arrow b { font-weight: 400; padding: 0 5px; cursor: pointer; } .sh-ln .arrow b:hover { color: var(--paper); background: rgba(242,241,236,0.16); }
  .sh-ln span.v[data-c] { cursor: pointer; } .sh-ln span.v[data-c]:hover { box-shadow: inset 0 -1px 0 currentColor; } .sh-x { cursor: pointer; } .sh-x:hover { color: var(--paper) !important; }
  .sh-doc { font-size: 13px; color: var(--sk-dim); min-height: 2.6em; white-space: normal; border-top: 1px solid var(--sk-faint); padding-top: 8px; }
  .sh-log { white-space: pre-wrap; font-size: 15px; line-height: 1.7; } .sh-log .ln { opacity: 0; animation: shPrint 0.01s steps(1) forwards; } @keyframes shPrint { to { opacity: 1; } }
  .sh-log .fatal { color: #ff8f8f; font-weight: 700; } .sh-log .ok { color: #b7f0c0; font-weight: 700; } .sh-log .big { font: 600 clamp(34px, 6vw, 56px)/1 "Saira Condensed", sans-serif; letter-spacing: 0.14em; text-transform: uppercase; color: var(--paper); display: block; margin: 4px 0 10px; }
  .sh-man { max-height: min(62vh, 560px); overflow: auto; font-size: 14px; line-height: 1.65; white-space: pre-wrap; }
  .sh-moves { white-space: normal; } .sh-moves .tm { display: grid; grid-template-columns: 17ch 15ch 1fr; gap: 0 2ch; padding-left: 2ch; } .sh-moves .tm i { font-style: normal; color: var(--paper); } .sh-man.sh-moves .tm b { color: #ffb84d; white-space: nowrap; } .sh-moves .later { opacity: 0.38; } .sh-moves h5 { margin: 10px 0 2px; font: 700 11px/1 var(--mono); letter-spacing: 0.1em; color: var(--paper-dim); } .sh-moves h4.other { margin-top: 28px; opacity: 0.8; } .sh-moves .tm-more { margin-top: 12px; color: var(--paper-dim); font-style: italic; }
  .sh-man h4 { margin: 14px 0 4px; font: 700 13px/1 var(--mono); letter-spacing: 0.06em; } .sh-man .r { padding-left: 4ch; color: var(--paper-dim); } .sh-man .r b { color: var(--paper); }
  .st-top { display: flex; align-items: center; gap: 14px; border-bottom: 1px solid var(--sk-faint); padding-bottom: 6px; } .st-tabs { border: 0; font-size: 14px; } .st-tabs span { padding: 6px 12px; }
  .st-q { flex: 1; font-size: 14px; color: var(--paper); display: flex; align-items: center; gap: 8px; padding: 5px 10px; border: 1px solid var(--sk-faint); border-radius: 3px; } .st-q .p { color: var(--sk-dim); } .st-close { font-size: 15px; padding: 2px 6px; color: var(--sk-dim); }
  .st-body { display: grid; grid-template-columns: 170px 1fr; gap: 0; min-height: min(52vh, 460px); }
  .st-nav { display: flex; flex-direction: column; border-right: 1px solid var(--sk-faint); padding: 6px 0; } .st-nav span { display: flex; justify-content: space-between; padding: 7px 12px; font-size: 13px; color: var(--sk-dim); cursor: pointer; border-left: 2px solid transparent; }
  .st-nav span i { font-style: normal; font-size: 11px; color: rgba(242,241,236,0.25); } .st-nav span:hover { color: var(--paper); background: rgba(242,241,236,0.04); } .st-nav span.on { color: var(--paper); border-left-color: var(--paper); background: rgba(242,241,236,0.07); }
  .st-list { max-height: min(56vh, 520px); overflow: auto; padding: 0 4px 0 18px; scrollbar-width: thin; }
  .st-h { font: 600 12px/1 var(--mono); color: var(--sk-dim); letter-spacing: 0.06em; text-transform: uppercase; padding: 14px 0 6px; } .st-h.big { font: 600 22px/1.1 "Saira Condensed", sans-serif; letter-spacing: 0.08em; color: var(--paper); padding: 10px 0 8px; }
  .st-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 16px; align-items: center; padding: 9px 10px; border-left: 2px solid transparent; cursor: pointer; transition: background 0.12s; }
  .st-row:hover { background: rgba(242,241,236,0.04); } .st-row.on { background: rgba(242,241,236,0.08); border-left-color: var(--paper); }
  .st-l b { display: block; font: 600 15px/1.3 var(--mono); color: var(--paper); } .st-l span { display: block; font: 400 12px/1.45 var(--mono); color: var(--sk-dim); margin-top: 2px; max-width: 62ch; }
  .st-row:not(.on) .st-l span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .st-c { display: flex; align-items: center; gap: 8px; font: 500 13px var(--mono); justify-content: flex-end; min-width: 220px; }
  .st-v { min-width: 64px; text-align: right; color: var(--paper); }
  .st-tg { width: 38px; height: 20px; border-radius: 10px; background: rgba(242,241,236,0.16); position: relative; transition: background 0.18s; cursor: pointer; } .st-tg i { position: absolute; left: 3px; top: 3px; width: 14px; height: 14px; border-radius: 7px; background: #9a9890; transition: transform 0.18s, background 0.18s; }
  .st-tg.on { background: #9fd8ff; } .st-tg.on i { transform: translateX(18px); background: #000; }
  .st-sl { width: 140px; height: 6px; border-radius: 3px; background: rgba(242,241,236,0.14); position: relative; cursor: ew-resize; } .st-sl span { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 3px; background: #9fd8ff; transition: width 0.12s; } .st-sl span::after { content: ""; position: absolute; right: -6px; top: -4px; width: 12px; height: 14px; border-radius: 3px; background: var(--paper); }
  .st-st { font-weight: 400; color: var(--sk-dim); padding: 0 4px; cursor: pointer; user-select: none; } .st-st:hover { color: var(--paper); }
  .st-seg { display: flex; border: 1px solid var(--sk-faint); border-radius: 3px; overflow: hidden; } .st-seg span { padding: 5px 10px; font-size: 12px; color: var(--sk-dim); cursor: pointer; } .st-seg span + span { border-left: 1px solid var(--sk-faint); } .st-seg span.on { background: var(--paper); color: #000; } .st-seg span:not(.on):hover { color: var(--paper); }
  .st-key { min-width: 64px; text-align: center; padding: 5px 9px; border-radius: 3px; box-shadow: inset 0 -2px 0 rgba(0,0,0,0.5), inset 0 0 0 1px rgba(242,241,236,0.35); color: var(--paper); cursor: pointer; } .st-key:hover { background: rgba(242,241,236,0.1); } .st-key.wait { background: var(--paper); color: #000; animation: sh-b 0.9s steps(1) infinite; } .st-key.fixed { opacity: 0.5; cursor: default; }
  .st-btn { padding: 6px 14px; border-radius: 3px; box-shadow: inset 0 0 0 1px rgba(242,241,236,0.35); cursor: pointer; } .st-btn:hover { background: var(--paper); color: #000; }
  #options > .panel { width: min(1240px, 100%); }
  .st-body.pv { grid-template-columns: 170px minmax(0, 1fr) min(40vw, 520px); }
  .st-pv { display: flex; flex-direction: column; gap: 8px; padding: 6px 0 4px 16px; min-width: 0; }
  .st-pv-win { position: relative; flex: 1; min-height: 220px; }
  .st-pv-win.words { background: rgba(242,241,236,0.03); box-shadow: inset 0 0 0 1px var(--sk-faint); display: grid; place-items: center; padding: 18px; }
  .st-pv-w { display: none; font: 400 14px/1.6 var(--mono); color: var(--paper-dim); text-align: center; max-width: 36ch; } .st-pv-win.words .st-pv-w { display: block; }
  .st-pv-t { font: 400 12px/1.5 var(--mono); color: var(--sk-dim); min-height: 3em; }
  /* calmer (the user, 2026-10-14: "while pretty from a design prespective they are a little chaotic and unintuitive to use"): one size
     whatever the section (it jumped), labels on one line, a row's words only on the row you're on (the rest were cut off with "…"), the
     words once (not again under a text-only preview), white controls as the rest of the language, a dot on what differs from its default */
  @media (min-width: 761px) and (min-height: 521px) { .st-body { height: min(68vh, 640px); min-height: 0; } .st-list { max-height: none; height: 100%; } }
  .st-body, .st-body.pv { grid-template-columns: 228px minmax(0, 1fr); } .st-body.pv { grid-template-columns: 228px minmax(0, 1fr) min(34vw, 460px); }
  .st-nav span { white-space: nowrap; gap: 10px; }
  .st-l b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .st-row:not(.on) .st-l span { display: none; }
  .st-pv-win.words { flex: 0 0 auto; min-height: 0; } .st-pv-win.words ~ .st-pv-t { display: none; }
  .st-tg.on { background: var(--paper); } .st-sl span { background: var(--paper); }
  .st-dot { display: inline-block; width: 6px; height: 6px; border-radius: 3px; background: var(--paper); margin: 0 0 1px 8px; vertical-align: middle; }
  .st-h.big { display: flex; align-items: baseline; justify-content: space-between; } .st-reset { font: 400 12px var(--mono); letter-spacing: 0; color: var(--sk-dim); cursor: pointer; } .st-reset:hover { color: var(--paper); }
  /* a phone (the user, 2026-10-13: "The menus and UI or HUD, nothing is optimised for the phone"): the sections a strip of tabs along the top,
     rows a thumb can hit (44 px), each row's words only when it's the one you're on, no keyboard hints, no search (no keyboard to type it) */
  @media (max-height: 520px), (max-width: 760px) {
    #options > .panel { width: 100%; padding: 0 10px 6px; gap: 6px; }
    body.touch .st-q { display: none; } .st-top { gap: 6px; } .st-tabs span { padding: 9px 10px; } .st-close { font-size: 20px; padding: 6px 12px; }
    .st-body, .st-body.pv { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); min-height: 0; } .st-body.pv { grid-template-columns: minmax(0, 1fr) 40%; }
    .st-nav { grid-column: 1 / -1; flex-direction: row; overflow-x: auto; border-right: 0; border-bottom: 1px solid var(--sk-faint); padding: 0; scrollbar-width: none; }
    .st-nav span { flex: none; padding: 10px 12px; border-left: 0; border-bottom: 2px solid transparent; } .st-nav span.on { border-bottom-color: var(--paper); } .st-nav span i { display: none; }
    .st-list { max-height: calc(100dvh - 118px); padding: 0 4px 0 2px; }
    .st-row { padding: 10px 8px; min-height: 44px; } .st-row:not(.on) .st-l span { display: none; }
    .st-c { min-width: 0; gap: 10px; } .st-sl { width: 96px; height: 10px; } .st-st { padding: 6px 8px; font-size: 16px; }
    .st-pv { padding: 6px 0 4px 10px; } .st-pv-win { min-height: 0; } .sh-hint { display: none; }
    #options .sk-bar, .st-h.big { display: none; } .st-list { max-height: calc(100dvh - 92px); } /* (the tabs say where you are: every line for the rows) */
  }
  @media (max-width: 700px), (max-height: 460px) { .sh-view { min-width: 0; } .sh-row { grid-template-columns: 18px auto 1fr; } .sh-row .s { display: none; } .sh-file { max-height: 52vh; font-size: 13px; } }
  /* the menus on a phone, fitted (FB-688, CS-202, 2026-10-25, from the CS-119 session's measures: pause rows 32 px tall, Safari's tab bar
     showing 5 of 8, Settings 16-22 px past the bottom, the summon flags 20 px, "^Z" and "F3" on a phone): every row a thumb's 44 px; each
     window as tall as the screen at most, its list taking what's left and scrolling inside it (a fade at the bottom says there's more);
     sideways, the commands in two columns so pause fits whole even with the tab bar; no path bar, no keys */
  @media (max-height: 520px), (max-width: 760px) {
    .overlay > .panel > .sk-bar { display: none; } .overlay:not(#title) > .panel.sh-on { padding-top: 8px; }
    .overlay > .panel.sh-on { display: flex; flex-direction: column; max-height: 100%; overflow: hidden; } /* (the overlay's own box: its padding keeps the notch and the home bar clear) */
    .overlay > .panel.sh-on > .sh-view { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: 6px; }
    .overlay .sh-view .sh-list { flex: 1 1 auto; min-height: 0; max-height: none; }
    .sh-list.more { -webkit-mask-image: linear-gradient(#000 calc(100% - 28px), transparent); mask-image: linear-gradient(#000 calc(100% - 28px), transparent); }
    .sh-row { min-height: 44px; align-items: center; grid-template-columns: 18px minmax(0, 1fr); padding-block: 0; } .sh-row .d, .sh-row .s { display: none; }
    .sh-row b { font-size: 15px; line-height: 1.25; } .sh-grp { padding-top: 6px; }
    body.touch .sh-flags { gap: 6px; } body.touch .sh-flags .sh-x { min-height: 44px; min-width: 44px; display: inline-flex; align-items: center; justify-content: center; padding: 0 10px; box-shadow: inset 0 0 0 1px var(--sk-faint); border-radius: 3px; }
    .overlay > .panel.sh-on:has(.st-body) { height: 100%; }
    .sh-view .st-nav { padding-right: 32px; -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 32px), transparent); mask-image: linear-gradient(90deg, #000 calc(100% - 32px), transparent); } /* (the sections run on past the edge: the fade says so, a swipe brings them) */
    .sh-view .st-body, .sh-view .st-body.pv { flex: 1 1 auto; height: auto; min-height: 0; grid-template-rows: auto minmax(0, 1fr); } .sh-view .st-list { max-height: none; height: 100%; min-height: 0; }
  }
  /* any touch screen, a tablet too (1180x820: rows 21 px, "esc", "F2", "^Z" and "type to search" with no keyboard): thumbs' rows, no keys */
  body.touch .overlay > .panel > .sk-bar, body.touch .sh-row .s, body.touch .st-q, body.touch .sh-view:has(.st-body) > .sh-hint { display: none; }
  body.touch .overlay:not(#title) > .panel.sh-on { padding-top: 8px; display: flex; flex-direction: column; max-height: 100%; overflow: hidden; }
  body.touch .overlay > .panel.sh-on > .sh-view { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; } body.touch .overlay .sh-view .sh-list { flex: 1 1 auto; min-height: 0; max-height: none; }
  body.touch .sh-row { min-height: 44px; align-items: center; padding-block: 0; } body.touch .st-row { min-height: 44px; }
  @media (max-height: 520px) and (min-width: 540px) { .sh-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 10px; align-content: start; } .sh-list > .sh-grp, .sh-list > .sh-dim { grid-column: 1 / -1; } }
  @media (min-width: 761px) and (max-width: 960px) and (min-height: 521px) { .sh-view .st-body.pv { grid-template-columns: 228px minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; } .sh-view .st-nav { grid-row: 1 / span 2; } .st-pv { grid-column: 2; grid-row: 2; padding: 10px 0 0 18px; } } /* (a tablet upright, 820 wide: beside the list the preview left the labels no width at all; under it, both fit) */
  @media (max-width: 480px) { .st-row { grid-template-columns: minmax(0, 1fr); gap: 2px; } .st-l b { white-space: normal; } .st-c { justify-content: flex-start; } } /* (upright: the label cut to "Look se…" beside its control; the control goes under it) */
  @media (max-width: 700px) { .sh-view .st-body.pv { grid-template-columns: minmax(0, 1fr); } .st-pv { display: none; } } /* (a narrow phone: the preview took 40% and cut the labels to "Tou…") */
  `,
  views: {}, cur: null,
  // every menu that's a tool now; the dev panels joined 2026-10-07 ("Redo the ones that aren't done yet"): the Playground and the town's
  // menu are palettes like pause, Tuning a tune.toml and Try options a try.toml edited like settings (the co-op panel is styled in skin.js)
  IDS: ['pause', 'options', 'dead', 'howto', 'moves', 'pgmenu', 'try', 'tune', 'townmenu'], PALETTES: ['pause', 'pgmenu', 'townmenu'], CONFIGS: ['options', 'tune', 'try'],
  ensure(id) { if (this.views[id]) return; const panel = document.querySelector(`#${id} > .panel`); if (!panel) return; const v = document.createElement('div'); v.className = 'sh-view'; panel.appendChild(v); panel.classList.add('sh-on'); this.views[id] = { panel, el: v, sel: 0 }; },
  init() {
    const st = document.createElement('style'); st.id = 'shell'; st.textContent = this.CSS; document.head.appendChild(st);
    for (const id of this.IDS) this.ensure(id);
    const bb = document.getElementById('binds-body'); if (bb) new MutationObserver(() => { if (this.cur === 'options' && this.file === 'keys') this.render(); }).observe(bb, { childList: true, subtree: true, characterData: true, attributes: true });
  },
  untyped: (t) => typeof Touch !== 'undefined' && Touch.on ? String(t).replace(/\s*\([^()]*\b(?:F\d{1,2}|Esc|Tab)\b[^()]*\)/g, '').replace(/[^.]*\bF\d{1,2}\b[^.]*\.\s*/g, '').trim() : t, // a key's name on a phone, with nothing to press it on (FB-688)
  esc: (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
  snake: (t) => String(t).trim().toLowerCase().replace(/[·&/]+/g, ' ').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
  opened(id) { this.ensure(id); this.cur = this.views[id] ? id : null; if (!this.cur) return; const v = this.views[id]; v.sel = 0; v.q = ''; if (id === 'options') { this.file = 'settings'; Menu.tab('settings'); } this.render(); }, // (Settings first, always: the user, 2026-10-12: "why would I ever rebind my keys so often that it needs to be the default..?")
  // ── the views ──
  render() {
    const id = this.cur, v = this.views[id]; if (!v) return;
    if (this.PALETTES.includes(id)) this.palette(v); else if (this.CONFIGS.includes(id)) this.config(v); else if (id === 'dead' || id === 'victory') this.log(v, id); else if (id === 'howto') this.man(v); else if (id === 'moves') this.moves(v);
  },
  items(id) { // a palette's commands: the old panel's buttons, their words, and (in the Playground) the column they sat in
    const k = (b) => (b.querySelector('.mi-k') || b).textContent.trim().toLowerCase(), d = (b) => (b.querySelector('.mi-s') || {}).textContent || '';
    // Try options only while there's something to try (2026-10-09: every row was picked and removed; rows come back with the next experiment)
    if (id === 'pause') { const t = document.getElementById('p-try'); if (t && typeof Variant !== 'undefined') t.hidden = !devTools() || !Object.values(Variant.defs).some((q) => !q.hide); }
    // (2026-10-14, the user: "keep the tools off of production": they already are; on a dev host they sit under ## dev, after the player's own)
    if (id === 'pause') { const all = [...document.querySelectorAll('#pause .menu .mi')].filter((b) => !b.hidden).map((b) => ({ b, k: k(b), d: d(b), g: b.hasAttribute('data-dev') ? 'dev' : null })); return [...all.filter((r) => !r.g), ...all.filter((r) => r.g)]; }
    if (id === 'townmenu') return [...document.querySelectorAll('#townmenu [data-town], #townmenu [data-back]')].map((b) => b.dataset.town ? { b, k: 'cd ' + this.snake(k(b)).replace(/_/g, '-'), d: d(b) } : { b, k: 'back', d: '' });
    const out = []; for (const nav of document.querySelectorAll('#pgmenu nav.menu')) { const h = nav.previousElementSibling, g = h && h.matches('.sgrp') ? h.textContent.trim().toLowerCase() : 'playground'; for (const b of nav.querySelectorAll('.mi')) if (!b.hidden) out.push({ b, k: k(b).replace(/^\d+ · /, ''), d: d(b), g }); }
    if (typeof Touch !== 'undefined' && Touch.on) return [...out.filter((r) => r.g === 'summon'), ...out.filter((r) => r.g !== 'summon')]; // on a phone the enemies first: under ten stations they were off the screen (2026-10-17, the user's wife)
    return out;
  },
  flags() { // the Playground's options as flags you click: how many, elite, alien, invulnerable
    const n = document.getElementById('pg-n'), on = (id) => { const e = document.getElementById(id); return e && e.checked; }, st = [(document.getElementById('pg-state') || {}).textContent, (document.getElementById('pg-power-state') || {}).textContent].filter(Boolean).join(' · ');
    return `<div class="sh-flags"><span class="sh-dim">summon</span> <span class="sh-x" data-f="pg-n" data-n="-1">‹</span><b>--count ${n ? n.value : 1}</b><span class="sh-x" data-f="pg-n" data-n="1">›</span> <span class="sh-x" data-f="pg-elite">[${on('pg-elite') ? 'x' : ' '}] --elite</span> <span class="sh-x" data-f="pg-alien">[${on('pg-alien') ? 'x' : ' '}] --alien</span> <span class="sh-x" data-f="pg-safe">[${on('pg-safe') ? 'x' : ' '}] invulnerable</span>${st ? `<span class="sh-dim" style="margin-left:auto">${this.esc(st)}</span>` : ''}</div>`;
  },
  palette(v) { // pause, the Playground, the town's menu: the commands, filtered as you type
    const id = this.cur, all = this.items(id);
    const q = v.q.toLowerCase(), hit = (s) => { let i = 0; for (const ch of s) if (ch === q[i]) i++; return i === q.length; }, mark = (s) => { if (!q) return this.esc(s); let i = 0, out = ''; for (const ch of s) { if (ch === q[i]) { out += `<mark>${this.esc(ch)}</mark>`; i++; } else out += this.esc(ch); } return out; };
    v.items = q ? all.filter((r) => hit(r.k) || (r.g && hit(r.g + ' ' + r.k)) || r.d.toLowerCase().includes(q)) : all; v.sel = Math.max(0, Math.min(v.sel, v.items.length - 1));
    const keys = { resume: 'esc', 'quit to title': '', 'co-op': 'F2' }, ph = { pause: 'type a command', pgmenu: 'go to, summon, hazards, fights, powers…', townmenu: 'cd to a place' }[id], back = `${typeof Touch !== 'undefined' && Touch.on ? '←' : 'esc'} ${id === 'pause' ? 'resume' : 'back'}`;
    let g0 = null; const rows = v.items.map((r, i) => { const head = !q && r.g && r.g !== g0 ? `<div class="sh-grp">## ${this.esc(r.g)}</div>` : ''; g0 = r.g; return `${head}<div class="sh-row${i === v.sel ? ' on' : ''}" data-i="${i}"><span>${i === v.sel ? '›' : ''}</span><b>${mark(r.k)}</b><span class="d">${this.esc(r.d)}</span><span class="s">${id === 'pause' ? keys[r.k] || '' : q && r.g ? this.esc(r.g) : ''}</span></div>`; }).join('');
    { const l0 = v.el.querySelector('.sh-list'); if (l0) v.scroll = l0.scrollTop; }
    v.el.innerHTML = `<div class="sh-in"><span class="p">›</span><span>${this.esc(v.q)}${v.q ? '<span class="sh-cur"></span>' : `<span class="sh-cur"></span><span class="sh-ph">${ph}</span>`}</span></div>${id === 'pgmenu' ? this.flags() : ''}
      <div class="sh-list">${rows || '<div class="sh-dim">no command matches</div>'}</div>
      <div class="sh-hint">${typeof Touch !== 'undefined' && Touch.on ? 'tap a line · ' : 'type to filter · ↑↓ or click · enter run · '}<span class="sh-x" data-close>${back}</span></div>`;
    v.el.querySelector('[data-close]').onclick = (e) => { e.stopPropagation(); Menu.goBack(); };
    v.el.querySelectorAll('[data-f]').forEach((f) => { f.onclick = (e) => { e.stopPropagation(); const inp = document.getElementById(f.dataset.f); if (inp) this.nudge(inp, +(f.dataset.n || 1)); this.palette(v); }; });
    this.clicks(v, () => this.run(v));
    v.el.querySelector('.sh-in').onclick = (e) => e.stopPropagation();
    const list = v.el.querySelector('.sh-list'); if (list) { list.scrollTop = v.scroll || 0; const more = () => list.classList.toggle('more', list.scrollTop + list.clientHeight < list.scrollHeight - 2); list.onscroll = () => { v.scroll = list.scrollTop; more(); }; requestAnimationFrame(more); const on = list.querySelector('.sh-row.on'); if (on && v.keyed) { on.scrollIntoView({ block: 'nearest' }); v.keyed = false; v.scroll = list.scrollTop; } }
  },
  // rows answer the mouse as well as the keys (2026-10-07: "they should also still be clickable"): a hover moves the highlight in place
  // (re-rendering under the pointer split a click's press and release across two rows, so it never counted), a click runs it
  clicks(v, run) { const rows = [...v.el.querySelectorAll('.sh-row')]; rows.forEach((el) => { el.onpointerenter = () => { v.sel = +el.dataset.i; rows.forEach((r) => { const on = r === el; r.classList.toggle('on', on); r.firstElementChild.textContent = on ? '›' : ''; }); }; el.onclick = (e) => { e.stopPropagation(); v.sel = +el.dataset.i; run(); }; }); },
  // ── settings, controls, Tuning, Try options: a settings screen you read at a glance (2026-10-08, the user: "as much as I love the toml
  // settings, they are a nightmare to navigate and understand at a glance"). Like VS Code's settings editor rather than its settings.json:
  // the sections down the left, every setting in plain words with what it does under it, its control drawn as what it is (a switch, a
  // bar you click or drag, the choices side by side, the keys as keys), and typing searches them all. The old controls stay the backend
  model(file) { // the rows, from the old panel's own controls: { sections: [{ name, rows: [{ label, desc, kind, inp | row | bs | btn }] }] }
    const secs = [], sec = (name) => { secs.push({ name, rows: [] }); }, add = (r) => { if (!secs.length) sec(''); secs[secs.length - 1].rows.push(r); };
    if (file === 'settings' || file === 'tune') {
      for (const el of document.querySelectorAll(file === 'tune' ? '#tune-rows > *' : '#pane-settings .opt-scroll > *')) {
        if (el.matches('.sgrp')) { sec(el.textContent.trim()); continue; }
        if (!el.matches('.set') || el.hidden) continue; const inp = el.querySelector('input, select'); if (!inp) continue;
        add({ label: ((el.querySelector('label') || {}).textContent || '').trim(), desc: this.untyped(((el.querySelector('.d') || {}).textContent || '').trim()), kind: inp.type === 'checkbox' ? 'switch' : inp.tagName === 'SELECT' ? 'select' : 'range', inp, out: el.querySelector('output') });
      }
      if (file === 'tune') add({ label: 'Reset to defaults', desc: 'Every number back to where it started.', kind: 'act', btn: 'tune-reset' });
    } else if (file === 'try') {
      for (const el of document.querySelectorAll('#try-rows > *')) {
        if (el.matches('.try-g')) { sec(el.textContent.trim()); continue; } if (!el.matches('.try-row')) continue;
        add({ label: ((el.querySelector('.try-h') || {}).textContent || '').trim(), desc: ((el.querySelector('.try-what') || {}).textContent || '').trim(), kind: 'opt', row: el });
      }
      add({ label: 'Copy my picks', desc: (document.getElementById('try-copied') || {}).textContent || 'One line with every pick, to paste into the chat.', kind: 'act', btn: 'try-copy' });
    } else {
      for (const tr of document.querySelectorAll('#binds-body tr')) {
        if (tr.classList.contains('grp')) { sec(tr.textContent.trim()); continue; } const tds = tr.querySelectorAll('td'), bs = tr.querySelectorAll('.bind'); if (!tds.length) continue;
        add({ label: tds[0].textContent.split(/[(·]/)[0].trim(), desc: tds[0].textContent.includes('(') ? tds[0].textContent.slice(tds[0].textContent.indexOf('(')).replace(/[()]/g, '').trim() : '', kind: 'keys', bs });
      }
      add({ label: 'Reset to defaults', desc: 'Every binding back to its default.', kind: 'act', btn: 'bind-reset' });
    }
    return secs.filter((x) => x.rows.length);
  },
  control(r, i, on) { // a row's control, drawn as what it is
    if (r.kind === 'switch') return `<span class="st-tg${r.inp.checked ? ' on' : ''}" data-act="tg"><i></i></span><span class="st-v">${r.inp.checked ? 'On' : 'Off'}</span>`;
    if (r.kind === 'range') { const mn = +r.inp.min, mx = +r.inp.max, f = mx > mn ? (+r.inp.value - mn) / (mx - mn) : 0; return `<b class="st-st" data-n="-1">‹</b><span class="st-sl" data-act="sl"><span style="width:${(f * 100).toFixed(1)}%"></span></span><b class="st-st" data-n="1">›</b><span class="st-v">${this.esc(r.out && r.out.textContent || r.inp.value)}</span>`; }
    if (r.kind === 'select') return `<b class="st-st" data-n="-1">‹</b><span class="st-v">${this.esc(r.inp.options[r.inp.selectedIndex] ? r.inp.options[r.inp.selectedIndex].text : '')}</span><b class="st-st" data-n="1">›</b>`;
    if (r.kind === 'opt') return `<span class="st-seg">${[...r.row.querySelectorAll('.try-opt')].map((b, k) => `<span data-o="${k}" class="${b.getAttribute('aria-pressed') === 'true' ? 'on' : ''}">${this.esc(b.textContent.trim())}</span>`).join('')}</span>`;
    if (r.kind === 'keys') return [...r.bs].map((b, k) => `<span class="st-key${b.classList.contains('wait') ? ' wait' : ''}${b.classList.contains('fixed') ? ' fixed' : ''}" data-c="${k}">${this.esc(b.classList.contains('wait') ? 'press a key…' : b.textContent.trim() || '—')}</span>`).join('');
    if (r.kind === 'note') return '';
    return `<span class="st-btn" data-act="btn">${this.esc(r.label)}</span>`;
  },
  config(v) {
    const id = this.cur, file = id === 'options' ? this.file : id, secs = this.model(file), q = (v.q || '').toLowerCase();
    v.sec = Math.max(0, Math.min(v.sec || 0, secs.length - 1));
    const shown = q ? secs.map((x) => ({ name: x.name, rows: x.rows.filter((r) => (r.label + ' ' + r.desc).toLowerCase().includes(q)) })).filter((x) => x.rows.length) : [secs[v.sec]].filter(Boolean);
    v.rows = shown.flatMap((x) => x.rows); v.sel = Math.max(0, Math.min(v.sel || 0, v.rows.length - 1));
    const tabs = id === 'options' ? `<span data-f="settings" class="${file === 'settings' ? 'on' : ''}">Settings</span><span data-f="keys" class="${file === 'keys' ? 'on' : ''}">Controls</span><span data-how>How it plays</span>` : `<span class="on">${id === 'tune' ? 'Tuning' : 'Try options'}</span>`;
    const msg = file === 'keys' ? ((document.getElementById('bind-msg') || {}).textContent || '') : '';
    { const l0 = v.el.querySelector('.st-list'); if (l0) v.scroll = l0.scrollTop; }
    let n = 0; const list = shown.map((x) => `${q || shown.length > 1 ? `<div class="st-h">${this.esc(x.name)}</div>` : `<div class="st-h big">${this.esc(x.name)}${x.rows.some((r) => this.changed(r)) ? '<span class="st-reset" data-reset>reset this section</span>' : ''}</div>`}${!q && file === 'settings' && /^Graphics/.test(x.name) && typeof Gfx !== 'undefined' ? Gfx.html() : ''}${x.rows.map((r) => { const i = n++, on = i === v.sel; return `<div class="st-row${on ? ' on' : ''}" data-i="${i}"><div class="st-l"><b>${this.esc(r.label)}${this.changed(r) ? '<i class="st-dot" title="changed from its default"></i>' : ''}</b>${r.desc && r.kind !== 'act' ? `<span>${this.esc(r.desc)}</span>` : ''}</div><div class="st-c">${this.control(r, i, on)}</div></div>`; }).join('')}`).join('');
    v.el.innerHTML = `<div class="st-top"><div class="sh-tabs st-tabs">${tabs}</div><div class="st-q"><span class="p">⌕</span>${v.q ? this.esc(v.q) + '<span class="sh-cur"></span>' : '<span class="sh-cur"></span><span class="sh-ph">type to search</span>'}</div><span class="sh-x st-close" data-close>✕</span></div>
      <div class="st-body${file === 'settings' ? ' pv' : ''}"><nav class="st-nav">${secs.map((x, k) => `<span data-s="${k}" class="${!q && k === v.sec ? 'on' : ''}">${this.esc(x.name)}<i>${x.rows.length}</i></span>`).join('')}</nav><div class="st-list">${list || '<div class="sh-dim" style="padding:12px">nothing matches</div>'}</div>${file === 'settings' ? '<aside class="st-pv"><div class="st-pv-win"><div class="st-pv-w"></div></div><div class="st-pv-t"></div></aside>' : ''}</div>
      <div class="sh-hint">${msg ? `<span style="color:var(--paper)">${this.esc(msg)}</span> · ` : ''}↑↓ choose · ←→ change · enter toggle${id === 'options' ? ' · tab: settings / controls' : ''} · [ ] section · type to search · esc saves and closes</div>`;
    v.el.querySelectorAll('.st-tabs span[data-f]').forEach((t) => { t.onclick = (e) => { e.stopPropagation(); this.switchFile(t.dataset.f); }; });
    { const h = v.el.querySelector('.st-tabs span[data-how]'); if (h) h.onclick = (e) => { e.stopPropagation(); Menu.howto('options'); }; } // (the man page, its own view: back comes here)
    v.el.querySelector('[data-close]').onclick = (e) => { e.stopPropagation(); Menu.goBack(); };
    { const rs = v.el.querySelector('[data-reset]'); if (rs) rs.onclick = (e) => { e.stopPropagation(); for (const r of (shown[0] || { rows: [] }).rows) this.reset(r); if (typeof Sound !== 'undefined' && Sound.ui) Sound.ui(); this.config(v); }; }
    v.el.querySelectorAll('.st-nav span').forEach((t) => { t.onclick = (e) => { e.stopPropagation(); v.q = ''; v.sec = +t.dataset.s; v.sel = 0; v.scroll = 0; this.config(v); }; });
    v.el.querySelectorAll('.st-row').forEach((el) => { const i = +el.dataset.i, r = v.rows[i];
      el.onclick = (e) => { e.stopPropagation(); v.sel = i; const n2 = e.target.closest('[data-n]'), o = e.target.closest('[data-o]'), c = e.target.closest('[data-c]'), act = e.target.closest('[data-act]');
        if (n2 && r.inp) this.nudge(r.inp, +n2.dataset.n); else if (o && r.row) { const b = r.row.querySelectorAll('.try-opt')[+o.dataset.o]; if (b) b.click(); } else if (c && r.bs) { const b = r.bs[+c.dataset.c]; if (b && !b.classList.contains('fixed')) b.click(); } else if (act && act.dataset.act === 'sl') { /* (the drag below sets it) */ } else if (act || r.kind === 'switch') this.enterRow(r); this.config(v); };
      const sl = el.querySelector('.st-sl'); if (sl && r.inp) sl.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); v.sel = i; const set = (ev) => { const b = sl.getBoundingClientRect(), f = clamp01((ev.clientX - b.left) / b.width), mn = +r.inp.min, mx = +r.inp.max, st = +r.inp.step || 1; r.inp.value = (Math.round((mn + f * (mx - mn)) / st) * st).toFixed(6); r.inp.dispatchEvent(new Event('input', { bubbles: true })); r.inp.dispatchEvent(new Event('change', { bubbles: true })); const fill = sl.firstElementChild; if (fill) fill.style.width = (f * 100).toFixed(1) + '%'; const val = el.querySelector('.st-v'); if (val) val.textContent = r.out && r.out.textContent || r.inp.value; };
        set(e); const mv = (ev) => set(ev), up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (typeof Sound !== 'undefined' && Sound.ui) Sound.ui(); this.config(v); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); }; // click or drag along the bar
    });
    if (typeof Gfx !== 'undefined') Gfx.mount(v.el); // the graphics' cost line (gfx.js)
    // the row you're on, shown beside the list (preview.js: The Last of Us Part I's picture on the right, live); a row only pointed at shows
    // too, as the menu's own highlight does, without a redraw
    if (typeof Preview !== 'undefined') { const win = v.el.querySelector('.st-pv-win'), host = v.el.closest('.overlay'), idOf = (r) => (r && r.inp ? r.inp.id : null);
      if (win && host) { Preview.show(host, win, idOf(v.rows[v.sel]));
        v.el.querySelectorAll('.st-row').forEach((el) => { const i = +el.dataset.i; el.addEventListener('pointerenter', () => { if (i === v.sel) return; v.sel = i; v.el.querySelectorAll('.st-row').forEach((q) => q.classList.toggle('on', +q.dataset.i === i)); Preview.show(host, win, idOf(v.rows[i])); }); }); }
      else if (Preview.on) Preview.stop(); }
    const box = v.el.querySelector('.st-list'); if (box) { box.scrollTop = v.scroll || 0; box.onscroll = () => { v.scroll = box.scrollTop; }; }
    const onEl = v.el.querySelector('.st-row.on'); if (onEl && v.keyed) { onEl.scrollIntoView({ block: 'nearest' }); v.keyed = false; if (box) v.scroll = box.scrollTop; }
  },
  // a setting changed from its default (menu.js tags each control with its key; on localhost the shared ones are the defaults: input.js)
  changed(r) { const k = r && r.inp && r.inp.dataset.key; return !!k && typeof Settings !== 'undefined' && Settings.def && k in Settings.def && Settings.get(k) !== Settings.def[k]; },
  reset(r) { if (!this.changed(r)) return; const d = Settings.def[r.inp.dataset.key]; if (r.inp.type === 'checkbox') { r.inp.checked = !!d; r.inp.dispatchEvent(new Event('change', { bubbles: true })); } else { r.inp.value = d; r.inp.dispatchEvent(new Event('input', { bubbles: true })); r.inp.dispatchEvent(new Event('change', { bubbles: true })); } },
  enterRow(r) { if (!r) return; if (r.kind === 'switch' || r.kind === 'range' || r.kind === 'select') this.nudge(r.inp, 1); else if (r.kind === 'opt') this.pickOpt(r.row, 1); else if (r.kind === 'keys') { const b = r.bs[0]; if (b && !b.classList.contains('fixed')) b.click(); } else if (r.kind === 'act') { const b = r.el || document.getElementById(r.btn); if (b) b.click(); } },
  log(v, id) { // death: a crash log; victory: a clean exit
    const t = (s) => (document.getElementById(s) || {}).textContent || '', dead = id === 'dead';
    const acts = dead ? [['r', 'd-retry', t('d-retry-k').toLowerCase() || 'retry', t('d-retry-s')], ['q', 'd-top', t('d-top-k').toLowerCase() || 'quit to title', ''], ['?', 'd-moves', 'moves', 'every move, its key, what it does']] : [['t', 'v-title', 'back to the title', ''], ['a', 'v-arcade', 'arcade', 'endless waves on one rooftop']];
    // the implant's version (2026-10-10, the user picked "death is a flatline"): SIGNAL LOST, the stats printed line by line as the
    // implant's log, and retrying is a reboot. It's all there at once to act on: the lines only print in, no key waits for them
    if (dead) acts[0][2] = 'reboot · ' + acts[0][2];
    v.acts = acts; v.sel = Math.max(0, Math.min(v.sel, acts.length - 1));
    const ln = (i, h) => `<span class="ln" style="animation-delay:${0.15 + i * 0.07}s">${h}</span>`;
    const stat = (i, id) => { const el = document.getElementById(id), lb = el && el.nextElementSibling ? el.nextElementSibling.textContent.toLowerCase() : id; return ln(i, `› ${this.esc(lb.padEnd(14))} <b>${this.esc(t(id))}</b>`); }; // (arcade relabels them: score, wave reached, best streak)
    const body = dead
      ? `<span class="fatal">SIGNAL LOST</span> resolve 0 · vitals flat<span class="big">You fell.</span>${stat(0, 'd-streak')}\n${stat(1, 'd-wall')}\n${stat(2, 'd-rel')}\n${t('d-best') ? ln(3, `<span class="sh-dim">› ${this.esc(t('d-best'))}</span>`) + '\n' : ''}\n${ln(4, '<span class="sh-dim">neural link: waiting to reboot</span>')}`
      : `<span class="ok">✓</span> ${this.esc(document.querySelector('#victory .eyebrow') ? document.querySelector('#victory .eyebrow').textContent : 'cleared')}<span class="big">Cleared.</span><span class="sh-dim">${this.esc((document.querySelector('#victory .sub') || {}).textContent || '')}</span>\n\n    time          <b>${this.esc(t('v-time'))}</b>\n    best streak   <b>${this.esc(t('v-streak'))}</b>\n    biggest wall  <b>${this.esc(t('v-wall'))}</b>\n    counters      <b>${this.esc(t('v-rel'))}</b>\n\n<span class="sh-dim">exit 0</span>`;
    v.el.innerHTML = `<div class="sh-log">${body}</div><div>${acts.map(([k, , w, d], i) => `<div class="sh-row${i === v.sel ? ' on' : ''}" data-i="${i}"><span>${i === v.sel ? '›' : ''}</span><b>[${k}] ${this.esc(w)}</b><span class="d">${this.esc(d)}</span><span class="s"></span></div>`).join('')}</div>`;
    this.clicks(v, () => this.run(v));
  },
  man(v) { // how it plays: a man page
    const rules = [...document.querySelectorAll('#howto .rules li')].map((li) => ({ k: li.querySelector('.k').textContent, t: li.querySelector('.k').nextElementSibling.innerHTML }));
    v.el.innerHTML = `<div class="sh-man"><h4>NAME</h4><div class="r">counterstance — answer every blow</div><h4>SYNOPSIS</h4><div class="r">parry what you see coming; let the weight of it answer for you</div>${rules.map((r) => `<h4>${this.esc(r.k)}</h4><div class="r">${r.t}</div>`).join('')}<h4>SEE ALSO</h4><div class="r">keybindings.json(5), settings.toml(5)</div></div><div class="sh-hint sh-x" data-close>↑↓ scroll · esc or enter back ×</div>`;
    v.el.querySelector('[data-close]').onclick = (e) => { e.stopPropagation(); Menu.goBack(); };
  },
  moves(v) { // every move, its input, what it does (teach.js): a man page of commands
    v.el.innerHTML = `<div class="sh-man sh-moves">${Teach.html(this.esc)}</div><div class="sh-hint sh-x" data-close>↑↓ scroll · ? esc or enter back ×</div>`;
    v.el.querySelector('[data-close]').onclick = (e) => { e.stopPropagation(); Menu.goBack(); };
  },
  // ── acting ──
  run(v) {
    if (this.PALETTES.includes(this.cur)) { const r = v.items && v.items[v.sel]; if (r) r.b.click(); if (this.cur === 'pgmenu' && Menu.cur === 'pgmenu') this.palette(v); }
    else if (this.cur === 'dead' || this.cur === 'victory') { const a = v.acts[v.sel], b = a && document.getElementById(a[1]); if (b) b.click(); }
  },
  switchFile(f) { this.file = f; const v = this.views.options; v.sel = 0; v.col = 0; v.scroll = 0; v.sec = 0; v.q = ''; Menu.tab(f === 'keys' ? 'controls' : 'settings'); this.render(); },
  nudge(inp, dir) { // one step of the old control, and its events, so menu.js saves it
    if (inp.type === 'checkbox') inp.checked = !inp.checked;
    else if (inp.tagName === 'SELECT') inp.selectedIndex = Math.max(0, Math.min(inp.options.length - 1, inp.selectedIndex + dir));
    else { const st = +inp.step || 1, mn = +inp.min, mx = +inp.max; inp.value = Math.max(mn, Math.min(mx, +inp.value + dir * st)).toFixed(6); }
    inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
    if (typeof Sound !== 'undefined' && Sound.ui) Sound.ui();
  },
  pickOpt(row, dir) { const opts = [...row.querySelectorAll('.try-opt')], i = opts.findIndex((b) => b.getAttribute('aria-pressed') === 'true'); const b = opts[(i + dir + opts.length) % opts.length]; if (b) b.click(); },
  enter(v) { const l = v.lines[v.pick[v.sel]]; if (!l) return; if (l.t === 'set') { this.nudge(l.inp, 1); this.config(v); } else if (l.t === 'opt') { this.pickOpt(l.row, 1); this.config(v); } else if (l.t === 'act') { const b = document.getElementById(l.btn); if (b) b.click(); setTimeout(() => this.config(v), 0); } else if (l.t === 'bind') { const b = l.bs[v.col || 0]; if (b && !b.classList.contains('fixed')) b.click(); setTimeout(() => this.config(v), 0); } },
  // a move through a list ticks (the implant's sounds, uisound.js); a choice sounds through the buttons' own click (menu.js, Sound.ui)
  key(id, code) { const v = this.views[id], s0 = v && v.sel, r = this.keyIn(id, code); if (r && v && v.sel !== s0 && typeof UISound !== 'undefined') UISound.play('move'); return r; },
  keyIn(id, code) {
    if (!this.views[id] || id !== this.cur) return false;
    const v = this.views[id], up = code === 'ArrowUp' || code === 'pad:12', down = code === 'ArrowDown' || code === 'pad:13', left = code === 'ArrowLeft' || code === 'pad:14', right = code === 'ArrowRight' || code === 'pad:15', ok = code === 'Enter' || code === 'NumpadEnter' || code === 'pad:0';
    if (code === 'Escape' || code === 'pad:1') return false; // menu.js goes back
    if (this.PALETTES.includes(id)) {
      if (up || down) { v.sel = Math.max(0, Math.min((v.items || []).length - 1, v.sel + (up ? -1 : 1))); v.keyed = true; this.palette(v); return true; }
      if (ok) { this.run(v); return true; }
      if (code === 'Backspace') { v.q = v.q.slice(0, -1); v.sel = 0; this.palette(v); return true; }
      const ch = /^Key([A-Z])$/.exec(code) ? code.slice(3).toLowerCase() : /^Digit(\d)$/.exec(code) ? code.slice(5) : code === 'Space' ? ' ' : code === 'Minus' ? '-' : null;
      if (ch) { v.q += ch; v.sel = 0; this.palette(v); return true; }
      return true;
    }
    if (this.CONFIGS.includes(id)) {
      if (id === 'options' && (code === 'Tab' || code === 'pad:4' || code === 'pad:5')) { this.switchFile(this.file === 'keys' ? 'settings' : 'keys'); return true; }
      const secs = this.model(id === 'options' ? this.file : id);
      if (code === 'BracketLeft' || code === 'BracketRight' || code === 'PageUp' || code === 'PageDown') { const dn = code === 'BracketRight' || code === 'PageDown' ? 1 : -1; v.q = ''; v.sec = ((v.sec || 0) + dn + secs.length) % secs.length; v.sel = 0; v.scroll = 0; this.config(v); return true; }
      if (up || down) { const rows = v.rows || []; if (!v.q && (up && v.sel === 0 || down && v.sel >= rows.length - 1)) { v.sec = ((v.sec || 0) + (up ? -1 : 1) + secs.length) % secs.length; v.sel = up ? 999 : 0; v.scroll = up ? 1e6 : 0; } else v.sel = Math.max(0, Math.min(rows.length - 1, v.sel + (up ? -1 : 1))); v.keyed = true; this.config(v); return true; } // past the ends: the next section
      const r = (v.rows || [])[v.sel];
      if ((left || right) && r) { if (r.inp) this.nudge(r.inp, left ? -1 : 1); else if (r.row) this.pickOpt(r.row, left ? -1 : 1); this.config(v); return true; }
      if (ok) { this.enterRow(r); setTimeout(() => this.config(v), 0); return true; }
      if (code === 'Backspace') { v.q = (v.q || '').slice(0, -1); v.sel = 0; this.config(v); return true; }
      const ch = /^Key([A-Z])$/.exec(code) ? code.slice(3).toLowerCase() : /^Digit(\d)$/.exec(code) ? code.slice(5) : code === 'Space' && v.q ? ' ' : null;
      if (ch) { v.q = (v.q || '') + ch; v.sel = 0; v.scroll = 0; this.config(v); return true; }
      if (code === 'Space' && r) { this.enterRow(r); this.config(v); return true; }
      return true;
    }
    if (id === 'dead' || id === 'victory') {
      if (up || down || left || right) { v.sel = (v.sel + 1) % v.acts.length; this.log(v, id); return true; }
      if (ok) { this.run(v); return true; }
      const hot = v.acts.findIndex((a) => code === 'Key' + a[0].toUpperCase()); if (hot >= 0) { v.sel = hot; this.run(v); return true; }
      return true;
    }
    if (id === 'howto' || id === 'moves') { const m = v.el.querySelector('.sh-man'); if (up || down) { m.scrollTop += up ? -60 : 60; return true; } if (ok) { Menu.goBack(); return true; } return true; }
    return false;
  },
};
UIShell.init();
