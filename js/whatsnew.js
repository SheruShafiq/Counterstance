// ─── Counterstance 3D · what's new since you last played (CS-232) ───────────
'use strict';
// The user, 2026-10-12: "All of these sound great go for it!" (FB-610): the first launch of a new build says what changed and what to
// try, each with a way straight there, so the user doesn't read the board or a report to find where to look. The content is
// js/news.js (dev/tools/news.mjs: docs/TO_TEST.md's sections and the commits); what this browser has seen is kept in storage.
// Pause → What's new opens it any time; Settings → What's new at launch turns the opening off.
const WhatsNew = {
  seen() { return store.get('newsSeen', null); },
  unseen() {
    if (typeof NEWS === 'undefined') return { sections: [], commits: [] };
    const s = this.seen(); if (!s) return { sections: NEWS.sections.slice(0, 3), commits: [], first: true }; // a first visit: the newest three, no history
    const titles = new Set(s.titles || []);
    return { sections: NEWS.sections.filter((x) => !titles.has(x.title)), commits: NEWS.commits.filter((c) => c.date >= (s.date || '')).filter((c) => !(s.subjects || []).includes(c.s)) };
  },
  markSeen() { if (typeof NEWS === 'undefined') return; store.set('newsSeen', { id: NEWS.id, titles: NEWS.sections.map((x) => x.title), date: NEWS.commits[0] ? NEWS.commits[0].date : '', subjects: NEWS.commits.map((c) => c.s) }); },
  atLaunch() { if (Settings.get('newsAtLaunch') === false || (AGENT && !agentWants('news')) || Route.hash() || Net.invited || /viewer/.test(location.hash) || Game.state !== 'title' || !DEV_HOST) return; // only over the title: its timer fired over a game already started (2026-10-13, a phone player who couldn't move: every touch went to the panel)
    const u = this.unseen(); if (u.sections.length || u.commits.length) this.open(u); },
  md(t) { const e = String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); return e.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>'); },
  open(u = null) {
    if (!devTools()) return; // (a tool for making the game: the public site never shows it)
    if (!u) u = { sections: (typeof NEWS !== 'undefined' ? NEWS.sections : []).slice(0, 6), commits: (typeof NEWS !== 'undefined' ? NEWS.commits : []).slice(0, 12), all: true };
    let el = document.getElementById('news');
    if (!el) {
      el = document.createElement('div'); el.id = 'news'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', "What's new");
      const st = document.createElement('style'); st.textContent = `#news{position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.72);font:13px "JetBrains Mono",monospace;color:#d8d2cc}
#news[hidden]{display:none}
#news .nw{width:min(720px,calc(100vw - 32px));max-height:calc(100vh - 48px);overflow:auto;background:#030303;border:1px solid #333;padding:18px 20px}
#news .nw-h{color:#fff;font-weight:600;letter-spacing:.22em}#news .nw-s{opacity:.55;margin:4px 0 14px}
#news .sec{border-top:1px solid #1d1d1d;padding:12px 0}#news .sec-t{color:#fff;font-weight:600}#news .sec-d{opacity:.45;margin-left:8px;font-weight:400}
#news .sec-how{margin:6px 0;opacity:.85}#news ul{margin:6px 0 0;padding-left:18px}#news li{margin:4px 0;line-height:1.45}#news b{color:#fff}#news code{color:#ffcf9a}
#news button{background:#111;color:#e8e0d8;border:1px solid #3a3a3a;font:inherit;padding:6px 14px;cursor:pointer;margin-top:8px}#news button.go{color:#000;background:#e8e0d8}
#news details{border-top:1px solid #1d1d1d;padding-top:10px;margin-top:4px}#news summary{cursor:pointer;opacity:.7}#news .cm{opacity:.75;margin:3px 0}#news .cm span{opacity:.5;margin-right:8px}
#news .nw-f{display:flex;gap:8px;justify-content:flex-end;border-top:1px solid #1d1d1d;padding-top:10px;margin-top:6px}`;
      document.head.appendChild(st); document.body.appendChild(el);
      for (const t of ['keydown', 'keyup']) el.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'keydown' && e.key === 'Escape') { e.preventDefault(); this.close(); } });
    }
    const secs = u.sections.map((x, i) => `<div class="sec"><div class="sec-t">${this.md(x.title)}<span class="sec-d">${x.date}</span></div>${x.how ? `<div class="sec-how">${this.md(x.how)}</div>` : ''}${x.items.length ? `<ul>${x.items.map((t) => `<li>${this.md(t)}</li>`).join('')}</ul>` : ''}${x.go ? `<button type="button" class="go" data-go="${i}">Take me there</button>` : ''}</div>`).join('');
    const cms = u.commits.length ? `<details${u.sections.length ? '' : ' open'}><summary>Everything that changed (${u.commits.length})</summary>${u.commits.map((c) => `<div class="cm"><span>${c.date}</span>${this.md(c.s)}</div>`).join('')}</details>` : '';
    el.innerHTML = `<div class="nw"><div class="nw-h">${u.all ? "WHAT'S NEW" : 'SINCE YOU LAST PLAYED'}</div><div class="nw-s">${u.first ? 'The newest things to try. ' : ''}What to try, and how. Pause → What's new opens this again.</div>${secs || '<div class="sec">Nothing new to try.</div>'}${cms}<div class="nw-f"><button type="button" class="ok">Got it</button></div></div>`;
    el.querySelector('.ok').onclick = () => this.close();
    for (const b of el.querySelectorAll('[data-go]')) b.onclick = () => { const x = u.sections[+b.dataset.go]; this.close(); this.go(x.go); };
    el.hidden = false; this.shown = true; Input.unlock(); setTimeout(() => el.querySelector('.ok').focus(), 0);
  },
  // hidden alone didn't close it (2026-10-12, a reviewer's launch bug: the panel's own display:flex beat the attribute, and it sat over the
  // game until a reload): #news[hidden] is display:none above, and the check 'whatsNew' looks at the rendered page, not the attribute
  close() { const el = document.getElementById('news'); if (el) el.hidden = true; this.shown = false; this.markSeen(); },
  // a section's way there: "playground 10 vee", "arcade", "story", "try", "settings", "viewer"
  go(spec) {
    const [what, a, b] = spec.split(/\s+/), hero = [a, b].find((x) => x && HEROES[x]);
    if (Menu.unsplash) Menu.unsplash();
    const into = (fn) => Loading.run(() => { if (hero && Player.hero !== hero) Player.setHero(hero, true); fn(); });
    if (what === 'playground') into(() => Game.startPlayground(clamp((+a || 1) - 1, 0, PLAYGROUND.stations.length - 1)));
    else if (what === 'arcade') into(() => Game.start(1));
    else if (what === 'story') into(() => Campaign.start());
    else if (what === 'try') { into(() => Game.startPlayground(0)); setTimeout(() => { Game.pause(); Variant.build(); Menu.open('try'); }, 400); }
    else if (what === 'settings') Menu.options ? Menu.options('settings') : Menu.open('options');
    else if (what === 'viewer') Viewer.open('title');
  },
};
