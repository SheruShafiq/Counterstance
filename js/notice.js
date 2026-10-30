'use strict';
// ─── Counterstance · the flash notice: one screen at the first launch (CS-055, HQ 2026-10-29) ──────────────────────────────────────────
// Release hygiene, photosensitivity: every parry cuts the world's light (rule 3) and the heaviest blows flash, so the first launch says so
// once, and names the setting that turns it down (Settings → Comfort → Flashes; the flash budget in fx.js keeps any of it to three a
// second). Dismissed for good (store: flashNotice). Never for the harness or the agents' profile (they drive the title themselves). In
// the menus' language (skin.js): a terminal window on true black, the heading in Saira, the words in JetBrains Mono, one white button.
const FlashNotice = {
  KEY: 'flashNotice',
  show() {
    if (typeof navigator !== 'undefined' && navigator.webdriver) return; if (typeof AGENT !== 'undefined' && AGENT) return;
    if (store.get(this.KEY, 0)) return;
    const el = document.createElement('div'); el.id = 'flash-notice'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'fn-h');
    el.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#000;padding:16px';
    el.innerHTML = `<div style="width:min(520px,100%);background:#050506;border:1px solid rgba(242,241,236,0.16);font:12px/1.6 'JetBrains Mono',ui-monospace,monospace;color:rgba(242,241,236,0.45)">
      <div style="padding:7px 14px;border-bottom:1px solid rgba(242,241,236,0.16)">~/counterstance/notice</div>
      <div style="padding:18px 22px 20px">
        <h2 id="fn-h" style="margin:0 0 12px;font:600 22px/1.1 'Saira Condensed','Arial Narrow',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#f2f1ec">Flashes and light</h2>
        <p style="margin:0 0 10px;font-size:15px;color:#f2f1ec">This game flashes. Every parry cuts the lights to black, and the heaviest blows flash the whole screen.</p>
        <p style="margin:0 0 18px">If flashing light is uncomfortable for you, or you have photosensitive epilepsy, turn it down here, or any time in Settings → Comfort → Flashes.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end">
          <button id="fn-down" type="button" style="font:600 15px 'JetBrains Mono',monospace;padding:9px 14px;background:transparent;color:#f2f1ec;border:1px solid rgba(242,241,236,0.45);cursor:pointer">Turn the flashes down</button>
          <button id="fn-ok" type="button" style="font:600 15px 'JetBrains Mono',monospace;padding:9px 16px;background:#f2f1ec;color:#000;border:1px solid #f2f1ec;cursor:pointer">Continue</button>
        </div>
      </div></div>`;
    document.body.appendChild(el);
    const done = (down) => { if (down) Settings.set('flashes', 0.4); store.set(this.KEY, 1); el.remove(); removeEventListener('keydown', keys, true); }; // (0.4: below 0.5 the colour frames and the kills' dark frames are off, fx.js)
    const keys = (e) => { e.stopPropagation(); if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') { e.preventDefault(); done(false); } }; // (the title never hears the key that closes this)
    addEventListener('keydown', keys, true);
    for (const t of ['pointerdown', 'mousedown', 'touchstart']) el.addEventListener(t, (e) => e.stopPropagation());
    el.querySelector('#fn-ok').addEventListener('click', () => done(false)); el.querySelector('#fn-down').addEventListener('click', () => done(true));
    setTimeout(() => { const b = el.querySelector('#fn-ok'); if (b) b.focus(); }, 0);
  },
};
FlashNotice.show();
