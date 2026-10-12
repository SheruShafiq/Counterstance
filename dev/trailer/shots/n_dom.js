window.SHOT = { pre: 0.1, dur: 0.1, hud: 'screen', setup() {
  const vis = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(), st = getComputedStyle(e); return r.width > 300 && r.height > 300 && st.display !== 'none' && st.visibility !== 'hidden' && e.innerText && e.innerText.length > 400; });
  for (const e of vis.slice(0, 6)) console.log('BIG', e.tagName, e.id, e.className, e.innerText.slice(0, 120).replace(/\n/g, ' | '));
  const t = document.getElementById('title3'); if (t && t.shadowRoot) { const big = [...t.shadowRoot.querySelectorAll('*')].filter((e) => e.innerText && e.innerText.length > 400); for (const e of big.slice(0, 4)) console.log('SHADOW', e.tagName, e.id, e.className, e.innerText.slice(0, 120).replace(/\n/g, ' | ')); }
} };
