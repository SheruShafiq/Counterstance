// Dev-only: the Lab's Sound tab. Hear any game sound alone, see it, compare two, save it, and build new ones.
// The research: "a hit is a stack" (transient + body + low + tail + sweetener, GPT_RESEARCH_ANIMATION_SFX "Audio is half
// the hit"; the Action Direction bible §14), "a production rule for SFX spectrograms" (§27), and the sound pass's "hits
// that grow with the charge" (CS-050). Existing sounds are never changed here (Q44): "Edit a copy" works on a copy.
import { analyse, describe, draw } from '/dev/lab/audio-analysis.js';

// the building blocks of audio.js (Sound._kit), with the range of each knob
const G = [0, 1.5, 0.01], D = (v, hi = 3) => [0.005, hi, 0.005, v];
const PRIMS = {
  crack: { help: 'a click of filtered noise: the transient', p: { f: [800, 12000, 50, 5000], d: D(0.02, 0.1), gain: [...G, 0.6] } },
  tone: { help: 'one oscillator, optionally gliding', p: { type: [['sine', 'triangle', 'square', 'sawtooth'], 'sine'], f: [20, 8000, 1, 440], f2: [20, 8000, 1, 110], a: [0.0005, 0.3, 0.0005, 0.002], d: D(0.3), gain: [...G, 0.3], verbAmt: [0, 1, 0.01, 0] } },
  noise: { help: 'filtered noise: body, air, grit', p: { buf: [['white', 'pink', 'brown'], 'pink'], filter: [['bandpass', 'lowpass', 'highpass'], 'bandpass'], f: [40, 12000, 10, 1000], f2: [20, 12000, 10, 300], q: [0.1, 20, 0.1, 1], a: [0.0005, 0.3, 0.0005, 0.001], d: D(0.15), gain: [...G, 0.4], verbAmt: [0, 1, 0.01, 0] } },
  ring: { help: 'struck steel: inharmonic partials (the parry family)', p: { f: [100, 6000, 10, 1400], d: D(0.8, 5), gain: [...G, 0.3], bright: [0, 2, 0.05, 1], verbAmt: [0, 1, 0.01, 0.4] } },
  sub: { help: 'a falling sine: weight you feel', p: { f: [30, 300, 1, 120], f2: [20, 200, 1, 38], d: D(0.18, 1.5), gain: [...G, 0.8] } },
  chirp: { help: 'a plunging, driven tone (Fire Force\'s big hit)', p: { f0: [100, 8000, 10, 2800], f1: [20, 400, 1, 40], d: D(0.5, 2), gain: [...G, 0.6], verbAmt: [0, 1, 0.01, 0] } },
  tail: { help: 'the rumble after: highs die first', p: { d: [0.2, 6, 0.05, 2], gain: [...G, 0.5], f: [200, 8000, 10, 2400] } },
  crackle: { help: 'a scatter of tiny cracks (fire, grit)', p: { d: D(0.4, 2), n: [1, 60, 1, 10], gain: [...G, 0.2] } },
  flange: { help: 'a pitched whoosh (speed)', p: { d: D(0.3, 2), f0: [50, 3000, 10, 600], f1: [50, 3000, 10, 300], gain: [...G, 0.3], fb: [0, 0.98, 0.01, 0.82] } },
};
// the research's hit stack, as a starting point
const RECIPES = {
  'hit stack (research)': [
    { prim: 'crack', at: 0, v: { f: 6000, d: 0.012, gain: 0.7 } },
    { prim: 'noise', at: 0, v: { buf: 'pink', filter: 'bandpass', f: 900, f2: 300, q: 1.2, a: 0.001, d: 0.12, gain: 0.6, verbAmt: 0.1 } },
    { prim: 'sub', at: 0.004, v: { f: 110, f2: 36, d: 0.22, gain: 0.8 } },
    { prim: 'tail', at: 0.02, v: { d: 1.2, gain: 0.3, f: 1800 } },
    { prim: 'ring', at: 0, v: { f: 1800, d: 0.5, gain: 0.12, bright: 0.8, verbAmt: 0.3 } },
  ],
  'steel ring': [{ prim: 'ring', at: 0, v: { f: 1400, d: 1.2, gain: 0.35, bright: 1, verbAmt: 0.4 } }, { prim: 'crack', at: 0, v: { f: 7000, d: 0.008, gain: 0.5 } }],
  'whoosh': [{ prim: 'flange', at: 0, v: { d: 0.35, f0: 900, f1: 250, gain: 0.35, fb: 0.8 } }, { prim: 'noise', at: 0, v: { buf: 'white', filter: 'bandpass', f: 2500, f2: 600, q: 0.8, a: 0.05, d: 0.25, gain: 0.25 } }],
  'big impact': [
    { prim: 'crack', at: 0, v: { f: 4000, d: 0.02, gain: 0.8 } }, { prim: 'chirp', at: 0, v: { f0: 2800, f1: 40, d: 0.6, gain: 0.6, verbAmt: 0.2 } },
    { prim: 'sub', at: 0, v: { f: 90, f2: 30, d: 0.5, gain: 1 } }, { prim: 'tail', at: 0.03, v: { d: 3, gain: 0.5, f: 2400 } }, { prim: 'crackle', at: 0.05, v: { d: 0.6, n: 14, gain: 0.15 } },
  ],
  'empty': [],
};
const INTERNAL = new Set(['init', '_force', '_measure', '_render', '_renderTimeline', '_deepOff', '_bedOff', '_kit', 'setPulse', 'setMuted', 'setVolume', 'now', 'muffle', 'unmuffle', 'hush', 'tickAmbience', 'musicIn', 'setAmbience', 'dip']);
// arguments worth trying first for sounds that want them (anything else: type your own)
const ARGS = { parry: '{ heavy: false }', block: '{ heavy: true }', swing: '{ power: 1 }', slashHit: '{ power: 1 }', cut: '0, 1', thunder: '{ near: true }', land: '{ h: 6 }', dragonCrash: '1', releaseLevel: '3', tierUp: '2' };

export default {
  id: 'sound', title: 'Sound',
  mount(el, Lab) {
    const { ui } = Lab;
    let cur = null, pinned = null; // { buf, A, label }
    ui.note(el, 'Every sound is rendered offline through the game\'s own chain, then drawn and played exactly as drawn. The top line is loudness over time; below it, frequency (low at the bottom) against time.');

    // ── the game's sounds ──
    ui.title(el, 'The game\'s sounds');
    const names = Object.keys(Sound).filter((k) => typeof Sound[k] === 'function' && !INTERNAL.has(k)).sort();
    const filt = ui.h('input', { type: 'text', placeholder: `filter ${names.length} sounds…` }, ui.row(el));
    const list = ui.list(el, names.map((n) => [n, n]), (n) => { args.value = ARGS[n] ?? ''; });
    filt.addEventListener('input', () => { for (const d of list.el.children) d.style.display = d.dataset.k.toLowerCase().includes(filt.value.toLowerCase()) ? '' : 'none'; });
    const ar = ui.row(el, 'arguments'), args = ui.h('input', { type: 'text', placeholder: 'e.g. { heavy: true }' }, ar); args.style.flex = '1';
    const secs = ui.slider(el, 'render length (s)', 0.5, 10, 0.5, 3, () => {});
    const callOf = (n) => () => { const a = args.value.trim() ? new Function('return [' + args.value + ']')() : []; Sound[n](...a); };
    const br = ui.row(el);
    ui.button(br, '▶ In the game', () => { const n = list.value; if (!n) return; Sound.init(); callOf(n)(); });
    ui.button(br, 'Render + show', () => list.value && render(callOf(list.value), list.value + (args.value ? `(${args.value})` : '')), 'b hot');
    ui.button(br, 'Edit a copy', () => { const n = list.value; if (!n) return; code.value = Sound[n].toString(); kArg.value = args.value; msg.textContent = `A copy of ${n}: change anything, then "Render the code". The game's ${n} is untouched.`; });

    // ── every action, New against Classic (CS-161, 2026-10-02: the game's Settings → Audio → Classic sounds, one action at a time) ──
    ui.title(el, 'Every action: New against Classic');
    ui.note(el, 'Each action in the game asks for its own sound (Sound.say). Pick one: "Compare" renders the Classic version as A and the New one below it, then plays A then B.');
    const acts = Object.keys(Sound.SFX || {}).sort(), sayArgs = { L: 2, k: 0.6, tier: 2, n: 2, power: 1.6, c: 1, p: 1.2, pan: 0 };
    const aFilt = ui.h('input', { type: 'text', placeholder: `filter ${acts.length} actions…` }, ui.row(el));
    const aList = ui.list(el, acts.map((n) => [n, n]), () => {});
    aFilt.addEventListener('input', () => { for (const d of aList.el.children) d.style.display = d.dataset.k.toLowerCase().includes(aFilt.value.toLowerCase()) ? '' : 'none'; });
    const sayAs = (n, classic) => () => { const c0 = Settings.v.classicSfx; Settings.v.classicSfx = classic; try { Sound.say(n, sayArgs); } finally { Settings.v.classicSfx = c0; } };
    const abr = ui.row(el);
    ui.button(abr, 'Compare', async () => { const n = aList.value; if (!n) return; await render(sayAs(n, true), n + ' · classic'); pinned = cur; draw(cvA, pinned.A, { label: 'A · ' + pinned.label }); outA.textContent = describe(pinned.A.m); cvA.style.display = outA.style.display = ''; await render(sayAs(n, false), n + ' · new'); play(pinned.buf); await new Promise((r) => setTimeout(r, pinned.buf.duration * 1000 + 300)); play(cur.buf); }, 'b hot');
    ui.button(abr, 'New only', () => aList.value && render(sayAs(aList.value, false), aList.value + ' · new'));
    ui.button(abr, 'Classic only', () => aList.value && render(sayAs(aList.value, true), aList.value + ' · classic'));

    // ── the view ──
    ui.title(el, 'View');
    const cvB = ui.canvas(el, 760, 300), outB = ui.out(el, 'Render a sound to see it here.');
    const vr = ui.row(el);
    ui.button(vr, '▶ Play', () => cur && play(cur.buf));
    ui.button(vr, 'Pin as A', () => { if (!cur) return; pinned = cur; draw(cvA, pinned.A, { label: 'A · ' + pinned.label }); outA.textContent = describe(pinned.A.m); cvA.style.display = outA.style.display = ''; });
    ui.button(vr, '▶ Play A', () => pinned && play(pinned.buf));
    ui.button(vr, 'A then B', async () => { if (!pinned || !cur) return; play(pinned.buf); await new Promise((r) => setTimeout(r, pinned.buf.duration * 1000 + 300)); play(cur.buf); });
    ui.button(vr, 'Save WAV', () => { if (!cur) return; const a = ui.h('a', { href: Music.wav(cur.buf), download: cur.label.replace(/[^\w.-]+/g, '_') + '.wav' }); a.click(); });
    const cvA = ui.canvas(el, 760, 300), outA = ui.out(el, ''); cvA.style.display = outA.style.display = 'none';

    // ── build a sound ──
    ui.title(el, 'Build a sound');
    ui.note(el, 'Layers from the same kit audio.js uses, so the code below pastes straight into it. <b>k</b> is the charge (CS-050: "hits that grow with the charge"): every layer\'s level follows it, and with "k lengthens" the ring and the tail grow too.');
    const layers = [];
    const rr = ui.row(el, 'start from');
    const recipe = ui.h('select', {}, rr); for (const r of Object.keys(RECIPES)) ui.h('option', { value: r, text: r }, recipe);
    ui.button(rr, 'Load', () => { layers.length = 0; for (const L of RECIPES[recipe.value]) layers.push(JSON.parse(JSON.stringify(L))); paint(); gen(); });
    const fnName = ui.h('input', { type: 'text', value: 'newHit' }, ui.row(el, 'function name'));
    const kS = ui.slider(el, 'k (charge)', 0.2, 3, 0.05, 1, () => {}), kArg = { value: '' };
    const grow = ui.check(el, 'k lengthens', true, () => gen());
    const lay = ui.h('div', {}, el);
    const addR = ui.row(el, 'add a layer'), addSel = ui.h('select', {}, addR);
    for (const [k, v] of Object.entries(PRIMS)) ui.h('option', { value: k, text: `${k}: ${v.help}` }, addSel);
    ui.button(addR, '+', () => { const v = {}; for (const [k, s] of Object.entries(PRIMS[addSel.value].p)) v[k] = Array.isArray(s[0]) ? s[1] : s[3]; layers.push({ prim: addSel.value, at: 0, v }); paint(); gen(); });
    const code = ui.h('textarea', { spellcheck: 'false' }, el); code.style.height = '170px';
    const cr = ui.row(el);
    ui.button(cr, 'Render the code', () => { let fn; try { fn = compile(code.value); } catch (e) { msg.textContent = 'The code doesn\'t compile: ' + e.message; return; }
      const a = kArg.value.trim() ? new Function('return [' + kArg.value + ']')() : [{ k: kS.value }];
      render(() => fn(...a), (fnName.value || 'sound') + ` k=${kS.value}`); }, 'b hot');
    ui.button(cr, 'k = 0.5, 1, 2 in a row', async () => { let fn; try { fn = compile(code.value); } catch (e) { msg.textContent = e.message; return; }
      for (const k of [0.5, 1, 2]) { await render(() => fn({ k }), `k=${k}`); play(cur.buf); await new Promise((r) => setTimeout(r, cur.buf.duration * 1000 + 200)); } });
    ui.button(cr, 'Copy code', () => ui.copy(code.value));
    ui.button(cr, 'Save recipe', () => { const all = ui.store.get('recipes', {}); all[fnName.value] = layers; ui.store.set('recipes', all); for (const [n, L] of Object.entries(all)) { RECIPES['mine: ' + n] = L; if (![...recipe.options].some((o) => o.value === 'mine: ' + n)) ui.h('option', { value: 'mine: ' + n, text: 'mine: ' + n }, recipe); } });
    for (const [n, L] of Object.entries(ui.store.get('recipes', {}))) { RECIPES['mine: ' + n] = L; ui.h('option', { value: 'mine: ' + n, text: 'mine: ' + n }, recipe); }
    const msg = ui.note(el, '');

    function paint() {
      lay.innerHTML = '';
      layers.forEach((L, i) => {
        const box = ui.h('div', {}, lay); box.style.cssText = 'border:1px solid #2a2430;margin:6px 0;padding:4px 6px';
        const hr = ui.row(box); ui.h('b', { text: `${i + 1}. ${L.prim}` }, hr); ui.h('span', { class: 'note', text: PRIMS[L.prim].help }, hr);
        ui.button(hr, '×', () => { layers.splice(i, 1); paint(); gen(); });
        ui.slider(box, 'starts at (s)', 0, 1, 0.002, L.at, (v) => { L.at = v; gen(); });
        for (const [k, s] of Object.entries(PRIMS[L.prim].p)) {
          if (Array.isArray(s[0])) ui.select(box, k, s[0], L.v[k], (v) => { L.v[k] = v; gen(); });
          else ui.slider(box, k, s[0], s[1], s[2], L.v[k] ?? s[3], (v) => { L.v[k] = v; gen(); });
        }
      });
    }
    function gen() { // the layers → audio.js-style code
      const lines = layers.map((L) => {
        const parts = [`t: t${L.at ? ' + ' + L.at : ''}`];
        for (const [k, v] of Object.entries(L.v)) {
          if (k === 'gain') parts.push(`gain: ${v} * k`);
          else if (k === 'd' && grow.checked && (L.prim === 'ring' || L.prim === 'tail')) parts.push(`d: ${v} * (0.6 + 0.4 * k)`);
          else if (k === 'buf') parts.push(`buf: ${v}`);
          else parts.push(`${k}: ${typeof v === 'string' ? `'${v}'` : v}`);
        }
        parts.push('dest: d');
        return `    ${L.prim}({ ${parts.join(', ')} });`;
      });
      code.value = `function ${fnName.value || 'newHit'}({ pan = 0, k = 1 } = {}) {\n    if (!ok()) return;\n    const t = now(); const d = out('sfx', pan);\n${lines.join('\n')}\n  }`;
      kArg.value = '';
    }
    // run code written against audio.js's names: they come from Sound._kit; anything else (clamp, rand...) is global
    function compile(src) { return new Function('K', 'with (K) { return (' + src + '); }')(Sound._kit); }
    async function render(fn, label) {
      msg.textContent = 'Rendering…';
      try {
        const buf = await Sound._render(fn, secs.value);
        cur = { buf, A: analyse(buf), label };
        draw(cvB, cur.A, { label: 'B · ' + label }); outB.textContent = describe(cur.A.m);
        if (pinned) draw(cvA, pinned.A, { label: 'A · ' + pinned.label, secs: Math.max(pinned.A.m.seconds, cur.A.m.seconds) });
        msg.textContent = '';
      } catch (e) { msg.textContent = (e instanceof ReferenceError ? `This uses "${e.message.split(' ')[0]}", which the Lab can't reach (a value inside audio.js that isn't in Sound._kit).` : 'Error: ' + e.message); }
    }
    function play(buf) { Sound.init(); const c = Sound.ctx; if (!c) return; c.resume?.(); const s = c.createBufferSource(); s.buffer = buf; s.connect(c.destination); s.start(); }
    window.LabSound = { render: (fn, label, s) => { if (s) secs.set(s); return render(fn, label); }, get cur() { return cur; }, compile, layers, gen, paint, RECIPES };
    layers.push(...JSON.parse(JSON.stringify(RECIPES['hit stack (research)']))); paint(); gen();
  },
};
