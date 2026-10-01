// Dev-only: the Lab's Particles tab. Fire any effect with every knob exposed, aim it, stack several into one effect with
// timing, attach it to every parry or hit while you play, and copy it as code. The research: "author VFX as vector
// information" (every effect reveals direction, speed, scale or material: spark fans along the meeting angle, dust along
// the ground), "delayed secondary reactions" (hit → target → debris → dust), "pool and instance", and budgets
// (GPT_RESEARCH_ANIMATION_SFX "VFX"; the Action Direction bible §16; the engine report "Particles", "Performance should be
// authored too"). The game's own effects are not changed here.

const N = (lo, hi, step, v) => ({ k: 'n', lo, hi, step, v }), C = (v) => ({ k: 'c', v }), S = (opts, v) => ({ k: 's', opts, v }), B = (v) => ({ k: 'b', v }), T = (v) => ({ k: 't', v });
const cone = (v) => (v.aimed ? 'dir' : 'null');
// each effect: its knobs, and the code it makes (p: the point, dir: the aim as [x, y, z], right: the side vector)
const FXS = {
  burst: { help: 'sparks in a cone: the workhorse', p: { n: N(1, 300, 1, 24), aimed: B(true), spread: N(0, 3.14, 0.01, 0.7), speedLo: N(0, 60, 0.5, 4), speedHi: N(0, 90, 0.5, 14), colors: T('#ffffff,#ffd27a,#ff8a3a'), lifeLo: N(0.02, 3, 0.01, 0.15), lifeHi: N(0.02, 3, 0.01, 0.45), widthLo: N(0.005, 0.2, 0.005, 0.02), widthHi: N(0.005, 0.3, 0.005, 0.05), grav: N(-20, 60, 0.5, 14), drag: N(0, 20, 0.1, 3.5), len: N(0.005, 0.4, 0.005, 0.035) },
    code: (v) => `FX.burst(p[0], p[1], p[2], ${v.n}, { dir: ${cone(v)}, spread: ${v.spread}, speed: [${v.speedLo}, ${v.speedHi}], colors: ${JSON.stringify(v.colors.split(',').map((s) => s.trim()))}, life: [${v.lifeLo}, ${v.lifeHi}], width: [${v.widthLo}, ${v.widthHi}], grav: ${v.grav}, drag: ${v.drag}, len: ${v.len} })` },
  weld: { help: 'welding spatter: beads that bounce and cool (the parry\'s)', p: { n: N(1, 120, 1, 20), aimed: B(true), spread: N(0, 3.14, 0.01, 1.2), speedLo: N(0, 30, 0.5, 3), speedHi: N(0, 40, 0.5, 10) },
    code: (v) => `FX.weld(p[0], p[1], p[2], ${v.n}, { dir: ${cone(v)}, spread: ${v.spread}, speed: [${v.speedLo}, ${v.speedHi}] })` },
  clash: { help: 'the steel-meets-steel flash', p: { k: N(0.2, 3, 0.05, 1), accent: C('#ffffff') }, code: (v) => `FX.clash(p[0], p[1], p[2], ${v.k}, '${v.accent}')` },
  ring: { help: 'an expanding ring (flat on the ground, or facing you)', p: { r0: N(0, 10, 0.05, 0.2), r1: N(0, 40, 0.1, 3), color: C('#ffd27a'), life: N(0.05, 3, 0.01, 0.35), thick: N(0.005, 1.5, 0.005, 0.06), ground: B(false), ease: S(['outCubic', 'outQuad', 'outExpo', 'outQuint', 'linear'], 'outCubic'), add: B(true) },
    code: (v) => `FX.ring(p[0], p[1], p[2], ${v.r0}, ${v.r1}, { color: '${v.color}', life: ${v.life}, thick: ${v.thick}, ground: ${v.ground}, ease: '${v.ease}', add: ${v.add} })` },
  impactLines: { help: 'speed lines out of the contact', p: { n: N(1, 60, 1, 10), lenLo: N(0.1, 8, 0.05, 0.8), lenHi: N(0.1, 12, 0.05, 2), color: C('#ffffff'), life: N(0.02, 1, 0.01, 0.12), width: N(0.005, 0.2, 0.005, 0.025), aimed: B(false), spread: N(0, 3.14, 0.01, 3.14), r0: N(0, 3, 0.05, 0.3), flat: B(false) },
    code: (v) => `FX.impactLines(p[0], p[1], p[2], { n: ${v.n}, len: [${v.lenLo}, ${v.lenHi}], color: '${v.color}', life: ${v.life}, width: ${v.width}, dir: ${cone(v)}, spread: ${v.spread}, r0: ${v.r0}, flat: ${v.flat} })` },
  slashLine: { help: 'a line of light along the aim (a cut\'s trace)', p: { len: N(0.2, 20, 0.1, 3), width: N(0.005, 0.5, 0.005, 0.06), color: C('#ffffff'), life: N(0.02, 2, 0.01, 0.3) },
    code: (v) => `FX.slashLine(p[0] - dir[0] * ${v.len / 2}, p[1] - dir[1] * ${v.len / 2}, p[2] - dir[2] * ${v.len / 2}, p[0] + dir[0] * ${v.len / 2}, p[1] + dir[1] * ${v.len / 2}, p[2] + dir[2] * ${v.len / 2}, { color: '${v.color}', width: ${v.width}, life: ${v.life} })` },
  glow: { help: 'a soft light bloom', p: { r: N(0.05, 10, 0.05, 1), color: C('#ff8a3a'), life: N(0.02, 3, 0.01, 0.2), grow: N(0, 20, 0.1, 0) }, code: (v) => `FX.glow(p[0], p[1], p[2], ${v.r}, '${v.color}', ${v.life}, { grow: ${v.grow} })` },
  star: { help: 'a four-point glint', p: { size: N(0.05, 6, 0.05, 0.6), color: C('#ffffff'), life: N(0.02, 2, 0.01, 0.2), rot: N(0, 3.14, 0.01, 0) }, code: (v) => `FX.star(p[0], p[1], p[2], ${v.size}, { color: '${v.color}', life: ${v.life}, rot: ${v.rot} })` },
  dust: { help: 'dust along the ground, pushed along the aim', p: { n: N(1, 80, 1, 12), speed: N(0, 20, 0.1, 2), color: C('#a08c96'), sizeLo: N(0.05, 3, 0.05, 0.25), sizeHi: N(0.05, 4, 0.05, 0.6), lifeLo: N(0.05, 4, 0.05, 0.4), lifeHi: N(0.05, 6, 0.05, 0.9), up: N(0, 5, 0.05, 0.8) },
    code: (v) => `FX.dust(p[0], p[1], p[2], ${v.n}, { dir: [dir[0], dir[2]], speed: ${v.speed}, color: '${v.color}', size: [${v.sizeLo}, ${v.sizeHi}], life: [${v.lifeLo}, ${v.lifeHi}], up: ${v.up} })` },
  ink: { help: 'ink droplets with a coloured accent', p: { n: N(1, 80, 1, 14), aimed: B(true), spread: N(0, 3.14, 0.01, 0.8), speedLo: N(0, 30, 0.5, 2), speedHi: N(0, 40, 0.5, 6), sizeLo: N(0.005, 0.3, 0.005, 0.03), sizeHi: N(0.005, 0.5, 0.005, 0.08), color: C('#07060a'), accent: C('#ff3a55') },
    code: (v) => `FX.ink(p[0], p[1], p[2], ${v.n}, { dir: ${cone(v)}, spread: ${v.spread}, speed: [${v.speedLo}, ${v.speedHi}], size: [${v.sizeLo}, ${v.sizeHi}], color: '${v.color}', accent: '${v.accent}' })` },
  shards: { help: 'lit debris wedges that fall (rubble, steel chips)', p: { n: N(1, 60, 1, 8), aimed: B(true), spread: N(0, 3.14, 0.01, 1), speedLo: N(0, 30, 0.5, 3), speedHi: N(0, 40, 0.5, 9), size: N(0.02, 1, 0.01, 0.12), color: C('#2a2230'), life: N(0.2, 5, 0.1, 1.4), grav: N(0, 60, 0.5, 20) },
    code: (v) => `for (let i = 0; i < ${v.n}; i++) { const d = randomCone(${cone(v)}, ${v.spread}), s = rand(${v.speedLo}, ${v.speedHi}); FX.shard(p[0], p[1], p[2], d[0] * s, d[1] * s, d[2] * s, { size: ${v.size}, color: '${v.color}', life: ${v.life}, grav: ${v.grav} }); }` },
  smoke: { help: 'a slow soft puff', p: { r: N(0.1, 8, 0.1, 1), life: N(0.2, 8, 0.1, 2), color: C('#1a1018'), vy: N(-2, 6, 0.1, 1.2), alpha: N(0.02, 1, 0.01, 0.3) }, code: (v) => `FX.smoke(p[0], p[1], p[2], { r: ${v.r}, life: ${v.life}, color: '${v.color}', vy: ${v.vy}, alpha: ${v.alpha} })` },
  mark: { help: 'a mark left on the ground (Decals: a splat or a scorch)', p: { size: N(0.1, 8, 0.05, 1), color: C('#0a1a12'), alpha: N(0.05, 1, 0.01, 0.9), kind: S(['splat', 'scorch'], 'scorch'), life: N(1, 120, 1, 30), heat: N(0, 1, 0.01, 0.6), cool: N(0.05, 3, 0.05, 0.4) },
    code: (v) => `Decals.add(p[0], p[2], p[1], { size: ${v.size}, color: '${v.color}', alpha: ${v.alpha}, kind: '${v.kind}', life: ${v.life}, heat: ${v.heat}, cool: ${v.cool} })` },
  afterimage: { help: 'a ghost of the hero\'s pose', p: { color: C('#8ff4ff'), alpha: N(0.05, 1, 0.01, 0.5), life: N(0.05, 2, 0.01, 0.25) }, code: (v) => `FX.ghost(Player, '${v.color}', ${v.alpha}, ${v.life})` },
  impactFrame: { help: 'an ink frame (punctuation: rare)', p: { dur: N(0.02, 0.3, 0.01, 0.06), mode: S(['parry', 'color', 'black', 'release', 'due'], 'parry'), color: C('#8ff4ff') }, code: (v) => `FX.impactFrame(p[0], p[1], p[2], { dur: ${v.dur}, mode: '${v.mode}', color: '${v.color}' })` },
  flash: { help: 'a screen flash (scaled by the flashes setting)', p: { a: N(0.02, 1, 0.01, 0.3), color: C('#ffffff') }, code: (v) => `FX.screenFlash(${v.a}, '${v.color}')` },
  blackout: { help: 'the lights-out (every parry\'s)', p: { sec: N(0.05, 2, 0.01, 0.4) }, code: (v) => `FX.blackout(${v.sec})` },
  shafts: { help: 'light shafts from the point', p: { a: N(0.05, 1.4, 0.01, 0.8), color: C('#fff2dc') }, code: (v) => `FX.shafts(p[0], p[1], p[2], ${v.a}, '${v.color}')` },
  shockwave: { help: 'a screen-space ripple', p: { strength: N(0.1, 3, 0.05, 1), speed: N(0.2, 5, 0.05, 1.4) }, code: (v) => `FX.shockwave(p[0], p[1], p[2], ${v.strength}, ${v.speed})` },
  zoomBlur: { help: 'a radial blur toward the point', p: { a: N(0.05, 1, 0.01, 0.5) }, code: (v) => `FX.zoomBlur(p[0], p[1], p[2], ${v.a})` },
};
const PRESETS = {
  'a directional parry fan': [
    { fx: 'weld', at: 0, v: { n: 26, aimed: true, spread: 0.55, speedLo: 4, speedHi: 13 } },
    { fx: 'impactLines', at: 0, v: { n: 8, lenLo: 0.6, lenHi: 1.8, color: '#ffffff', life: 0.1, width: 0.02, aimed: true, spread: 0.5, r0: 0.2, flat: false } },
    { fx: 'glow', at: 0, v: { r: 1.2, color: '#ffd27a', life: 0.12, grow: 4 } },
  ],
  'a heavy landing, in order (hit → dust → debris)': [
    { fx: 'ring', at: 0, v: { r0: 0.3, r1: 6, color: '#ffd27a', life: 0.35, thick: 0.12, ground: true, ease: 'outExpo', add: true } },
    { fx: 'dust', at: 0.05, v: { n: 30, speed: 7, color: '#a08c96', sizeLo: 0.4, sizeHi: 1.2, lifeLo: 0.5, lifeHi: 1.4, up: 0.6 } },
    { fx: 'shards', at: 0.08, v: { n: 14, aimed: false, spread: 1.2, speedLo: 3, speedHi: 9, size: 0.14, color: '#2a2230', life: 1.6, grav: 22 } },
    { fx: 'mark', at: 0, v: { size: 2.2, color: '#0a0608', alpha: 0.85, kind: 'scorch', life: 40, heat: 0.7, cool: 0.5 } },
  ],
  'empty': [],
};

export default {
  id: 'fx', title: 'Particles',
  mount(el, Lab) {
    const { ui } = Lab;
    const where = { dist: 2.5, h: 1.2, yaw: 0, pitch: 10 };
    const pt = () => { const f = Cam.forward(new THREE.Vector3()); f.y = 0; f.normalize(); return [Player.x + f.x * where.dist, Player.y + where.h, Player.z + f.z * where.dist]; };
    const aim = () => { // the aim: yaw from the view's forward, pitch up from level (degrees)
      const f = Cam.forward(new THREE.Vector3()), base = Math.atan2(f.x, f.z), a = base + where.yaw * Math.PI / 180, e = where.pitch * Math.PI / 180;
      return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
    };
    const run = (code, p, dir) => new Function('p', 'dir', code)(p, dir);
    ui.note(el, 'Effects fire in front of the hero, toward where the view looks. Pause the game (Shift+P) and step (Shift+.) to study one frame by frame. Every effect here is the same call the game makes, so "Copy code" pastes into js/.');

    // ── one effect ──
    ui.title(el, 'One effect');
    let curFx = 'burst'; const v = {}; for (const [k, d] of Object.entries(FXS)) { v[k] = {}; for (const [n, s] of Object.entries(d.p)) v[k][n] = s.v; }
    ui.select(el, 'effect', Object.keys(FXS).map((k) => [k, `${k}: ${FXS[k].help}`]), curFx, (k) => { curFx = k; knobs(); });
    const kb = ui.h('div', {}, el);
    function knobs() {
      kb.innerHTML = '';
      for (const [n, s] of Object.entries(FXS[curFx].p)) {
        if (s.k === 'n') ui.slider(kb, n, s.lo, s.hi, s.step, v[curFx][n], (x) => { v[curFx][n] = x; });
        else if (s.k === 'b') ui.check(kb, n, v[curFx][n], (x) => { v[curFx][n] = x; });
        else if (s.k === 's') ui.select(kb, n, s.opts, v[curFx][n], (x) => { v[curFx][n] = x; });
        else { const r = ui.row(kb, n), i = ui.h('input', { type: s.k === 'c' ? 'color' : 'text', value: v[curFx][n] }, r); i.style.flex = '1'; i.addEventListener('input', () => { v[curFx][n] = i.value; }); }
      }
    }
    knobs();
    const fr = ui.row(el);
    ui.button(fr, 'Fire', () => run(FXS[curFx].code(v[curFx]), pt(), aim()), 'b hot');
    let auto = 0, autoT = 0; ui.button(fr, 'Repeat every 1 s', (e) => { auto = auto ? 0 : 1; e.target.classList.toggle('hot', !!auto); });
    ui.button(fr, 'Add to the composer', () => { stack.push({ fx: curFx, at: 0, v: { ...v[curFx] } }); paint(); });
    ui.button(fr, 'Copy code', () => ui.copy(FXS[curFx].code(v[curFx]) + ';'));

    ui.title(el, 'Where and which way');
    ui.slider(el, 'distance (m)', 0, 15, 0.1, where.dist, (x) => { where.dist = x; });
    ui.slider(el, 'height (m)', -1, 8, 0.05, where.h, (x) => { where.h = x; });
    ui.slider(el, 'aim: turn (°)', -180, 180, 1, where.yaw, (x) => { where.yaw = x; });
    ui.slider(el, 'aim: up (°)', -90, 90, 1, where.pitch, (x) => { where.pitch = x; });

    // ── the composer: several effects with timing, one "effect" ──
    ui.title(el, 'Composer');
    ui.note(el, 'Stack effects with delays: the research\'s "delayed consequence" (the hit, then the target, then debris, then dust) is a timing, not more particles.');
    const stack = [];
    const pr = ui.row(el, 'start from'), psel = ui.h('select', {}, pr);
    const loadPresets = () => { psel.innerHTML = ''; for (const k of Object.keys(PRESETS)) ui.h('option', { value: k, text: k }, psel); for (const k of Object.keys(ui.store.get('fxPresets', {}))) ui.h('option', { value: 'mine: ' + k, text: 'mine: ' + k }, psel); };
    loadPresets();
    ui.button(pr, 'Load', () => { const src = psel.value.startsWith('mine: ') ? ui.store.get('fxPresets', {})[psel.value.slice(6)] : PRESETS[psel.value]; stack.length = 0; for (const s of src) stack.push(JSON.parse(JSON.stringify(s))); paint(); });
    const sb = ui.h('div', {}, el);
    function paint() {
      sb.innerHTML = '';
      stack.forEach((s, i) => { const r = ui.row(sb); ui.h('b', { text: `${i + 1}. ${s.fx}` }, r); r.querySelector('b').style.width = '110px';
        const at = ui.h('input', { type: 'number', step: '0.01', min: '0', value: s.at, title: 'starts after (s)' }, r); at.style.width = '60px'; at.addEventListener('input', () => { s.at = +at.value; });
        ui.h('span', { class: 'note', text: 's' }, r);
        ui.button(r, 'edit', () => { curFx = s.fx; v[s.fx] = { ...s.v }; knobs(); const btn = ui.button(r, 'keep', () => { s.v = { ...v[s.fx] }; btn.remove(); }, 'b hot'); });
        ui.button(r, '×', () => { stack.splice(i, 1); paint(); }); });
    }
    const name = ui.h('input', { type: 'text', value: 'myEffect' }, ui.row(el, 'name'));
    const cr = ui.row(el);
    const fireStack = (p = pt(), dir = aim()) => { for (const s of stack) { const c = FXS[s.fx].code(s.v); if (s.at > 0) setTimeout(() => run(c, p, dir), s.at * 1000 / Lab.timeScale); else run(c, p, dir); } };
    ui.button(cr, 'Fire it', () => fireStack(), 'b hot');
    ui.button(cr, 'Save', () => { const all = ui.store.get('fxPresets', {}); all[name.value] = stack; ui.store.set('fxPresets', all); loadPresets(); });
    ui.button(cr, 'Copy as code', () => {
      const body = stack.map((s) => { const c = FXS[s.fx].code(s.v) + ';'; return s.at > 0 ? `  setTimeout(() => { ${c} }, ${Math.round(s.at * 1000)});` : `  ${c}`; }).join('\n');
      ui.copy(`// p: the point [x, y, z]; dir: the force, a unit [x, y, z] (a blow's direction, the meeting angle)\nfunction ${name.value}(p, dir) {\n${body}\n}`);
    });
    // fire the composed effect on every parry or hit while you play: feel it in context
    ui.title(el, 'Try it in play');
    const on = { parry: false, hit: false };
    ui.check(el, 'on every parry (at the contact, along the blow)', false, (x) => { on.parry = x; });
    ui.check(el, 'on every hit you land (at the enemy, along the cut)', false, (x) => { on.hit = x; });
    ui.note(el, 'It plays on top of the game\'s own effect. Tab → summon swordsmen in the dojo, then parry or attack.');
    const dfx = Deflect.fx.bind(Deflect);
    Deflect.fx = function (s, cls) { const r = dfx(s, cls); if (on.parry && stack.length) { let ix = s.x - s.fx, iy = s.y - s.fy, iz = s.z - s.fz; const L = Math.hypot(ix, iy, iz) || 1; fireStack([s.x, s.y, s.z], [-ix / L, -iy / L, -iz / L]); } return r; };
    const hit = Player.onHitEnemy.bind(Player);
    Player.onHitEnemy = function (e, power, def, at) { const r = hit(e, power, def, at); if (on.hit && stack.length) { const c = e.center || { x: e.x, y: e.y + 1, z: e.z }, f = Cam.forward(new THREE.Vector3()); fireStack([c.x, c.y, c.z], [f.x, 0.1, f.z]); } return r; };

    // ── what it costs ──
    ui.title(el, 'Pools (live / capacity)');
    const pool = ui.out(el, '');
    Lab.onFrame((dt) => {
      if (auto && (autoT += dt) > 1) { autoT = 0; run(FXS[curFx].code(v[curFx]), pt(), aim()); }
      if (el.offsetParent) pool.textContent = `additive quads ${FX.add_.n} / ${FX.add_.cap} · normal quads ${FX.norm_.n} / ${FX.norm_.cap}\nshards ${FX.shardMesh.count} / 500 · afterimages ${FX.ghostMesh.count} / 1400 · ground marks ${Decals.list.length} / ${Decals.cap}\nparticles alive ${FX.list.length}`;
    });
    // the aim, drawn: a line from the point along the direction
    Lab.onDraw((g) => {
      if (!el.offsetParent) return;
      const p = pt(), d = aim(), a = Lab.toPx(...p), b = Lab.toPx(p[0] + d[0], p[1] + d[1], p[2] + d[2]);
      if (a[2] > 1 || b[2] > 1) return;
      g.strokeStyle = '#ffd27a'; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(a[0], a[1], 4, 0, 7); g.fill();
    });
    window.LabFX = { FXS, PRESETS, stack, fireStack, run, pt, aim, paint };
  },
};
