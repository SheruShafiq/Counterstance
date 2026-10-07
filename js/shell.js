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
  .sh-log { white-space: pre-wrap; font-size: 15px; line-height: 1.7; }
  .sh-log .fatal { color: #ff8f8f; font-weight: 700; } .sh-log .ok { color: #b7f0c0; font-weight: 700; } .sh-log .big { font: 600 clamp(34px, 6vw, 56px)/1 "Saira Condensed", sans-serif; letter-spacing: 0.14em; text-transform: uppercase; color: var(--paper); display: block; margin: 4px 0 10px; }
  .sh-man { max-height: min(62vh, 560px); overflow: auto; font-size: 14px; line-height: 1.65; white-space: pre-wrap; }
  .sh-man h4 { margin: 14px 0 4px; font: 700 13px/1 var(--mono); letter-spacing: 0.06em; } .sh-man .r { padding-left: 4ch; color: var(--paper-dim); } .sh-man .r b { color: var(--paper); }
  @media (max-width: 700px), (max-height: 460px) { .sh-view { min-width: 0; } .sh-row { grid-template-columns: 18px auto 1fr; } .sh-row .s { display: none; } .sh-file { max-height: 52vh; font-size: 13px; } }
  `,
  views: {}, cur: null,
  // every menu that's a tool now; the dev panels joined 2026-10-07 ("Redo the ones that aren't done yet"): the Playground and the town's
  // menu are palettes like pause, Tuning a tune.toml and Try options a try.toml edited like settings (the co-op panel is styled in skin.js)
  IDS: ['pause', 'options', 'dead', 'victory', 'howto', 'pgmenu', 'try', 'tune', 'townmenu'], PALETTES: ['pause', 'pgmenu', 'townmenu'], CONFIGS: ['options', 'tune', 'try'],
  ensure(id) { if (this.views[id]) return; const panel = document.querySelector(`#${id} > .panel`); if (!panel) return; const v = document.createElement('div'); v.className = 'sh-view'; panel.appendChild(v); panel.classList.add('sh-on'); this.views[id] = { panel, el: v, sel: 0 }; },
  init() {
    const st = document.createElement('style'); st.id = 'shell'; st.textContent = this.CSS; document.head.appendChild(st);
    for (const id of this.IDS) this.ensure(id);
    const bb = document.getElementById('binds-body'); if (bb) new MutationObserver(() => { if (this.cur === 'options' && this.file === 'keys') this.render(); }).observe(bb, { childList: true, subtree: true, characterData: true, attributes: true });
  },
  esc: (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
  snake: (t) => String(t).trim().toLowerCase().replace(/[·&/]+/g, ' ').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
  opened(id) { this.ensure(id); this.cur = this.views[id] ? id : null; if (!this.cur) return; const v = this.views[id]; v.sel = 0; v.q = ''; if (id === 'options') this.file = document.getElementById('tab-controls').getAttribute('aria-selected') === 'true' ? 'keys' : 'settings'; this.render(); },
  // ── the views ──
  render() {
    const id = this.cur, v = this.views[id]; if (!v) return;
    if (this.PALETTES.includes(id)) this.palette(v); else if (this.CONFIGS.includes(id)) this.config(v); else if (id === 'dead' || id === 'victory') this.log(v, id); else if (id === 'howto') this.man(v);
  },
  items(id) { // a palette's commands: the old panel's buttons, their words, and (in the Playground) the column they sat in
    const k = (b) => (b.querySelector('.mi-k') || b).textContent.trim().toLowerCase(), d = (b) => (b.querySelector('.mi-s') || {}).textContent || '';
    if (id === 'pause') return [...document.querySelectorAll('#pause .menu .mi')].filter((b) => !b.hidden).map((b) => ({ b, k: k(b), d: d(b) }));
    if (id === 'townmenu') return [...document.querySelectorAll('#townmenu [data-town], #townmenu [data-back]')].map((b) => b.dataset.town ? { b, k: 'cd ' + this.snake(k(b)).replace(/_/g, '-'), d: d(b) } : { b, k: 'back', d: '' });
    const out = []; for (const nav of document.querySelectorAll('#pgmenu nav.menu')) { const h = nav.previousElementSibling, g = h && h.matches('.sgrp') ? h.textContent.trim().toLowerCase() : 'playground'; for (const b of nav.querySelectorAll('.mi')) if (!b.hidden) out.push({ b, k: k(b).replace(/^\d+ · /, ''), d: d(b), g }); }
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
    const keys = { resume: 'esc', 'quit to title': '', 'co-op': 'F2' }, ph = { pause: 'type a command', pgmenu: 'go to, summon, hazards, fights, powers…', townmenu: 'cd to a place' }[id], back = id === 'pause' ? 'esc resume' : 'esc back';
    let g0 = null; const rows = v.items.map((r, i) => { const head = !q && r.g && r.g !== g0 ? `<div class="sh-grp">## ${this.esc(r.g)}</div>` : ''; g0 = r.g; return `${head}<div class="sh-row${i === v.sel ? ' on' : ''}" data-i="${i}"><span>${i === v.sel ? '›' : ''}</span><b>${mark(r.k)}</b><span class="d">${this.esc(r.d)}</span><span class="s">${id === 'pause' ? keys[r.k] || '' : q && r.g ? this.esc(r.g) : ''}</span></div>`; }).join('');
    { const l0 = v.el.querySelector('.sh-list'); if (l0) v.scroll = l0.scrollTop; }
    v.el.innerHTML = `<div class="sh-in"><span class="p">›</span><span>${this.esc(v.q)}${v.q ? '' : `<span class="sh-ph">${ph}</span>`}<span class="sh-cur"></span></span></div>${id === 'pgmenu' ? this.flags() : ''}
      <div class="sh-list">${rows || '<div class="sh-dim">no command matches</div>'}</div>
      <div class="sh-hint">type to filter · ↑↓ or click · enter run · <span class="sh-x" data-close>${back}</span></div>`;
    v.el.querySelector('[data-close]').onclick = (e) => { e.stopPropagation(); Menu.goBack(); };
    v.el.querySelectorAll('[data-f]').forEach((f) => { f.onclick = (e) => { e.stopPropagation(); const inp = document.getElementById(f.dataset.f); if (inp) this.nudge(inp, +(f.dataset.n || 1)); this.palette(v); }; });
    this.clicks(v, () => this.run(v));
    v.el.querySelector('.sh-in').onclick = (e) => e.stopPropagation();
    const list = v.el.querySelector('.sh-list'); if (list) { list.scrollTop = v.scroll || 0; list.onscroll = () => { v.scroll = list.scrollTop; }; const on = list.querySelector('.sh-row.on'); if (on && v.keyed) { on.scrollIntoView({ block: 'nearest' }); v.keyed = false; v.scroll = list.scrollTop; } }
  },
  // rows answer the mouse as well as the keys (2026-10-07: "they should also still be clickable"): a hover moves the highlight in place
  // (re-rendering under the pointer split a click's press and release across two rows, so it never counted), a click runs it
  clicks(v, run) { const rows = [...v.el.querySelectorAll('.sh-row')]; rows.forEach((el) => { el.onpointerenter = () => { v.sel = +el.dataset.i; rows.forEach((r) => { const on = r === el; r.classList.toggle('on', on); r.firstElementChild.textContent = on ? '›' : ''; }); }; el.onclick = (e) => { e.stopPropagation(); v.sel = +el.dataset.i; run(); }; }); },
  config(v) { // settings.toml and keybindings.json; tune.toml (Tuning); try.toml (Try options): edited in place
    const lines = [], id = this.cur, file = id === 'options' ? this.file : id; let n = 0;
    if (file === 'settings' || file === 'tune') {
      for (const el of document.querySelectorAll(file === 'tune' ? '#tune-rows > *' : '#pane-settings .opt-scroll > *')) {
        if (el.matches('.sgrp')) { if (lines.length) lines.push({ t: 'blank' }); lines.push({ t: 'sec', html: `<span class="sec">[${this.snake(el.textContent)}]</span>` }); continue; }
        if (!el.matches('.set') || el.hidden || getComputedStyle(el).display === 'none' && !el.closest('.sh-on')) continue;
        const inp = el.querySelector('input, select'); if (!inp) continue;
        const label = (el.querySelector('label') || {}).textContent || '', out = el.querySelector('output'), d = (el.querySelector('.d') || {}).textContent || '';
        let val, cls = 'v';
        if (inp.type === 'checkbox') { val = inp.checked ? 'true' : 'false'; cls = inp.checked ? 'vt' : 'vf'; }
        else if (inp.tagName === 'SELECT') val = `"${inp.options[inp.selectedIndex] ? inp.options[inp.selectedIndex].text : inp.value}"`;
        else val = out && out.textContent ? out.textContent : inp.value;
        lines.push({ t: 'set', inp, d: d || label, html: `<span class="k">${this.snake(label)}</span> = <span class="${cls}">${this.esc(val)}</span>${inp.type === 'checkbox' ? '<span class="arrow">  ⏎ toggle</span>' : '<span class="arrow">  <b data-n="-1">‹</b><b data-n="1">›</b></span>'}` });
      }
      if (file === 'tune') { lines.push({ t: 'blank' }); lines.push({ t: 'act', btn: 'tune-reset', d: 'every number back to its default', html: '<span class="c">// </span><span class="k">reset to defaults</span>' }); }
    } else if (file === 'try') {
      for (const el of document.querySelectorAll('#try-rows > *')) {
        if (el.matches('.try-g')) { if (lines.length) lines.push({ t: 'blank' }); lines.push({ t: 'sec', html: `<span class="sec">[${this.snake(el.textContent)}]</span>` }); continue; }
        if (!el.matches('.try-row')) continue; const opts = [...el.querySelectorAll('.try-opt')], on = opts.find((b) => b.getAttribute('aria-pressed') === 'true');
        lines.push({ t: 'opt', row: el, d: (el.querySelector('.try-what') || {}).textContent || '', html: `<span class="k">${this.snake((el.querySelector('.try-h') || {}).textContent || '')}</span> = <span class="v">"${this.esc(on ? on.textContent.trim().toLowerCase() : '')}"</span><span class="arrow">  <b data-n="-1">‹</b><b data-n="1">›</b></span><span class="c">  # ${opts.map((b) => this.esc(b.textContent.trim().toLowerCase())).join(' | ')}</span>` });
      }
      lines.push({ t: 'blank' }); lines.push({ t: 'act', btn: 'try-copy', d: (document.getElementById('try-copied') || {}).textContent || 'one line with every pick, to paste into the chat', html: '<span class="c">// </span><span class="k">copy my picks</span>' });
    } else {
      lines.push({ t: 'sec', html: '<span class="c">// keyboard · mouse, gamepad. enter: rebind the selected one</span>' }); lines.push({ t: 'sec', html: '{' });
      for (const tr of document.querySelectorAll('#binds-body tr')) {
        if (tr.classList.contains('grp')) { lines.push({ t: 'sec', html: `  <span class="c">// ${this.esc(tr.textContent.trim().toLowerCase())}</span>` }); continue; }
        const tds = tr.querySelectorAll('td'), bs = tr.querySelectorAll('.bind'); if (!tds.length) continue;
        const col = v.col || 0, names = [...bs].map((b) => this.esc(b.textContent.trim() || '—'));
        lines.push({ t: 'bind', bs, d: tds[0].textContent, html: `  <span class="k">"${this.snake(tds[0].textContent.split(/[(·]/)[0])}"</span>: [${names.map((nm, i) => `<span class="v" data-c="${i}"${i === col ? ' data-col' : ''}>"${nm}"</span>`).join(', ')}],` });
      }
      lines.push({ t: 'sec', html: '}' }); lines.push({ t: 'blank' });
      lines.push({ t: 'act', btn: 'bind-reset', d: 'every binding back to its default', html: '<span class="c">// </span><span class="k">reset to defaults</span>' });
    }
    v.lines = lines; const pick = lines.map((l, i) => ['set', 'bind', 'act', 'opt'].includes(l.t) ? i : -1).filter((i) => i >= 0); v.pick = pick;
    v.sel = Math.max(0, Math.min(v.sel, pick.length - 1)); const on = pick[v.sel];
    const msg = file === 'keys' ? (document.getElementById('bind-msg') || {}).textContent : '';
    { const f0 = v.el.querySelector('.sh-file'); if (f0) v.scroll = f0.scrollTop; }
    const tabs = id === 'options' ? `<span data-f="settings" class="${file === 'settings' ? 'on' : ''}">settings.toml</span><span data-f="keys" class="${file === 'keys' ? 'on' : ''}">keybindings.json</span>` : `<span class="on">${file}.toml</span>`;
    v.el.innerHTML = `<div class="sh-tabs">${tabs}<span class="sh-faint sh-x" data-close style="margin-left:auto">${id === 'options' ? 'tab switches · ' : ''}esc saves and closes ×</span></div>
      <div class="sh-file">${lines.map((l, i) => `<div class="sh-ln${i === on ? ' on' : ''}${l.t === 'bind' && l.bs && [...l.bs].some((b) => b.classList.contains('wait')) ? ' wait' : ''}" data-l="${i}"><i>${++n}</i><span>${l.html || ''}</span></div>`).join('')}</div>
      <div class="sh-doc">${this.esc(msg || (lines[on] && lines[on].d) || '')}</div>`;
    v.el.querySelectorAll('.sh-tabs span[data-f]').forEach((t) => { t.onclick = (e) => { e.stopPropagation(); this.switchFile(t.dataset.f); }; });
    v.el.querySelector('[data-close]').onclick = (e) => { e.stopPropagation(); Menu.goBack(); };
    // one click does it: a switch flips, ‹ › step a value, a key's name starts its rebind; anywhere else on a line selects it
    v.el.querySelectorAll('.sh-ln').forEach((el) => { el.onclick = (e) => { e.stopPropagation(); const k = pick.indexOf(+el.dataset.l); if (k < 0) return; v.sel = k; const l = lines[+el.dataset.l], n = e.target.closest('[data-n]'), c = e.target.closest('[data-c]');
      if (l.t === 'set' && n) { this.nudge(l.inp, +n.dataset.n); this.config(v); } else if (l.t === 'opt') { this.pickOpt(l.row, n ? +n.dataset.n : 1); this.config(v); } else if (l.t === 'set' && l.inp.type === 'checkbox' || l.t === 'act') this.enter(v); else if (l.t === 'bind' && c) { v.col = +c.dataset.c; this.enter(v); } else this.config(v); };
    });
    // the file keeps where you'd scrolled it when it redraws (it reset to the top, then jumped to the selected line: 2026-10-07, "the menu
    // keeps teleporting around if I stop scrolling and continue scrolling"; the wheel also used to change any slider it passed over); it
    // follows the selection only when the keys moved it
    const box = v.el.querySelector('.sh-file'); if (box) { box.scrollTop = v.scroll || 0; box.onscroll = () => { v.scroll = box.scrollTop; }; }
    const onEl = v.el.querySelector('.sh-ln.on'); if (onEl && v.keyed) { onEl.scrollIntoView({ block: 'nearest' }); v.keyed = false; if (box) v.scroll = box.scrollTop; }
  },
  log(v, id) { // death: a crash log; victory: a clean exit
    const t = (s) => (document.getElementById(s) || {}).textContent || '', dead = id === 'dead';
    const acts = dead ? [['r', 'd-retry', t('d-retry-k').toLowerCase() || 'retry', t('d-retry-s')], ['q', 'd-top', t('d-top-k').toLowerCase() || 'quit to title', '']] : [['t', 'v-title', 'back to the title', ''], ['a', 'v-arcade', 'arcade', 'endless waves on one rooftop']];
    v.acts = acts; v.sel = Math.max(0, Math.min(v.sel, acts.length - 1));
    const body = dead
      ? `<span class="fatal">FATAL</span> resolve reached 0<span class="big">You fell.</span>    at <b>parry_streak</b>   <span class="sh-dim">best ${this.esc(t('d-streak'))}</span>\n    at <b>the_wall</b>       <span class="sh-dim">biggest ${this.esc(t('d-wall'))}</span>\n    at <b>counters</b>       <span class="sh-dim">${this.esc(t('d-rel'))}</span>\n${t('d-best') ? `<span class="sh-dim">    ${this.esc(t('d-best'))}</span>\n` : ''}\n<span class="sh-dim">process exited with code 1</span>`
      : `<span class="ok">✓</span> ${this.esc(document.querySelector('#victory .eyebrow') ? document.querySelector('#victory .eyebrow').textContent : 'cleared')}<span class="big">Cleared.</span><span class="sh-dim">${this.esc((document.querySelector('#victory .sub') || {}).textContent || '')}</span>\n\n    time          <b>${this.esc(t('v-time'))}</b>\n    best streak   <b>${this.esc(t('v-streak'))}</b>\n    biggest wall  <b>${this.esc(t('v-wall'))}</b>\n    counters      <b>${this.esc(t('v-rel'))}</b>\n\n<span class="sh-dim">exit 0</span>`;
    v.el.innerHTML = `<div class="sh-log">${body}</div><div>${acts.map(([k, , w, d], i) => `<div class="sh-row${i === v.sel ? ' on' : ''}" data-i="${i}"><span>${i === v.sel ? '›' : ''}</span><b>[${k}] ${this.esc(w)}</b><span class="d">${this.esc(d)}</span><span class="s"></span></div>`).join('')}</div>`;
    this.clicks(v, () => this.run(v));
  },
  man(v) { // how it plays: a man page
    const rules = [...document.querySelectorAll('#howto .rules li')].map((li) => ({ k: li.querySelector('.k').textContent, t: li.querySelector('.k').nextElementSibling.innerHTML }));
    v.el.innerHTML = `<div class="sh-man"><h4>NAME</h4><div class="r">counterstance — answer every blow</div><h4>SYNOPSIS</h4><div class="r">parry what you see coming; let the weight of it answer for you</div>${rules.map((r) => `<h4>${this.esc(r.k)}</h4><div class="r">${r.t}</div>`).join('')}<h4>SEE ALSO</h4><div class="r">keybindings.json(5), settings.toml(5)</div></div><div class="sh-hint sh-x" data-close>↑↓ scroll · esc or enter back ×</div>`;
    v.el.querySelector('[data-close]').onclick = (e) => { e.stopPropagation(); Menu.goBack(); };
  },
  // ── acting ──
  run(v) {
    if (this.PALETTES.includes(this.cur)) { const r = v.items && v.items[v.sel]; if (r) r.b.click(); if (this.cur === 'pgmenu' && Menu.cur === 'pgmenu') this.palette(v); }
    else if (this.cur === 'dead' || this.cur === 'victory') { const a = v.acts[v.sel], b = a && document.getElementById(a[1]); if (b) b.click(); }
  },
  switchFile(f) { this.file = f; const v = this.views.options; v.sel = 0; v.col = 0; v.scroll = 0; Menu.tab(f === 'keys' ? 'controls' : 'settings'); this.render(); },
  nudge(inp, dir) { // one step of the old control, and its events, so menu.js saves it
    if (inp.type === 'checkbox') inp.checked = !inp.checked;
    else if (inp.tagName === 'SELECT') inp.selectedIndex = Math.max(0, Math.min(inp.options.length - 1, inp.selectedIndex + dir));
    else { const st = +inp.step || 1, mn = +inp.min, mx = +inp.max; inp.value = Math.max(mn, Math.min(mx, +inp.value + dir * st)).toFixed(6); }
    inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
    if (typeof Sound !== 'undefined' && Sound.ui) Sound.ui();
  },
  pickOpt(row, dir) { const opts = [...row.querySelectorAll('.try-opt')], i = opts.findIndex((b) => b.getAttribute('aria-pressed') === 'true'); const b = opts[(i + dir + opts.length) % opts.length]; if (b) b.click(); },
  enter(v) { const l = v.lines[v.pick[v.sel]]; if (!l) return; if (l.t === 'set') { this.nudge(l.inp, 1); this.config(v); } else if (l.t === 'opt') { this.pickOpt(l.row, 1); this.config(v); } else if (l.t === 'act') { const b = document.getElementById(l.btn); if (b) b.click(); setTimeout(() => this.config(v), 0); } else if (l.t === 'bind') { const b = l.bs[v.col || 0]; if (b && !b.classList.contains('fixed')) b.click(); setTimeout(() => this.config(v), 0); } },
  key(id, code) {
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
      if (id === 'options' && code === 'Tab' || code === 'pad:4' || code === 'pad:5') { this.switchFile(this.file === 'keys' ? 'settings' : 'keys'); return true; }
      if (up || down) { v.sel = Math.max(0, Math.min(v.pick.length - 1, v.sel + (up ? -1 : 1))); v.keyed = true; this.config(v); return true; }
      const l = v.lines[v.pick[v.sel]];
      if ((left || right) && l) { if (l.t === 'set') { this.nudge(l.inp, left ? -1 : 1); this.config(v); } else if (l.t === 'opt') { this.pickOpt(l.row, left ? -1 : 1); this.config(v); } else if (l.t === 'bind') { v.col = left ? 0 : 1; this.config(v); } return true; }
      if (ok || code === 'Space') { this.enter(v); return true; }
      return true;
    }
    if (id === 'dead' || id === 'victory') {
      if (up || down || left || right) { v.sel = (v.sel + 1) % v.acts.length; this.log(v, id); return true; }
      if (ok) { this.run(v); return true; }
      const hot = v.acts.findIndex((a) => code === 'Key' + a[0].toUpperCase()); if (hot >= 0) { v.sel = hot; this.run(v); return true; }
      return true;
    }
    if (id === 'howto') { const m = v.el.querySelector('.sh-man'); if (up || down) { m.scrollTop += up ? -60 : 60; return true; } if (ok) { Menu.goBack(); return true; } return true; }
    return false;
  },
};
UIShell.init();
