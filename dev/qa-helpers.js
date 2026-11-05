// Dev-only: the QA lane's page helpers (dev/qa-modes.mjs, dev/qa-modes-coop.mjs), on top of dev/drive.js. `await import('/dev/qa-helpers.js')`.
//   __qa.fight(sec)  plays as the perf bot does (hud.js PerfBot) plus a parry on 80% of the blows that reach the hero; hp held at 30% (counted)
//   __qa.walk(sec, keys) · __qa.vis() the open overlays · __qa.rows(sel) a menu's visible rows · __qa.click(id) · __qa.settle() menus' fades landed
await import('/dev/drive.js');
// a parry on 80% of the blows that reach the hero (the harness's auto-parry, dev/harness.js, made a good player rather than a perfect one)
if (!Combat.__qaStrike) { Combat.__qaStrike = Combat.strike; Combat.strike = function (s) { if (window.__qaParry && Player.state !== 'gather' && Math.random() < window.__qaParry) { Player.caught = false; Player.rust = 0; Player.parryWin = PARRY_WINDOW; } return Combat.__qaStrike.call(Combat, s); }; }
window.__qaParry = 0.8;
// the harness stubs requestAnimationFrame (dev/harness.js), so a menu's "focus the first row next frame" and the co-op panel's focus never
// happened, and Esc then missed the panel (a harness fault, not the game's): every callback but the game's loop and the title's own (drawn
// by hand through __titleIntro.draw) runs on the harness's next frame
if (!window.__qaRaf) { window.__qaRaf = true; window.requestAnimationFrame = (fn) => (fn.name === 'frame' || /this\.frame\(t\)|Game\.frame/.test(String(fn)) ? 0 : setTimeout(() => fn(performance.now()), 1)); }
window.__qa = {
  settle: () => { for (const el of document.querySelectorAll('.overlay:not([hidden]), .overlay:not([hidden]) > .panel, #coop, #coop .box, #news')) { el.style.animation = 'none'; el.style.opacity = '1'; } },
  vis: () => [...document.querySelectorAll('.overlay:not([hidden]), #coop:not([hidden]), #news:not([hidden])')].map((e) => e.id),
  rows: (sel) => [...document.querySelectorAll(sel)].filter((b) => b.offsetParent && !b.hidden).map((b) => ({ id: b.id, text: (b.querySelector('.mi-k') || b).textContent.trim().slice(0, 50), disabled: b.disabled })),
  click: (id) => { const b = document.getElementById(id); if (!b) throw new Error('no #' + id); b.click(); },
  holds: 0,
  fight(sec, { hold = true } = {}) {
    const P = Player, K = Input.keys; let cd = 0, holds = 0, minHp = P.hp; const par0 = Combat.stats ? Combat.stats.parries : 0;
    __run(sec, () => {
      const dt = 1 / 60; let b = null, bd = 1e9;
      for (const e of Enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; b = e; } }
      K.delete('KeyW'); K.delete('KeyS');
      if (b) { Cam.yaw = Math.atan2(b.x - P.x, b.z - P.z) + Math.PI; const near = P.hero === 'vee' ? 2.2 : 7; if (bd > near) K.add('KeyW'); else if (P.hero !== 'vee' && bd < 4) K.add('KeyS');
        if (bd < (P.hero === 'vee' ? 3.5 : 16) && (cd -= dt) <= 0) { Input.press('attack'); cd = P.hero === 'vee' ? 0.28 : 0.2; } }
      else if (Game.interT > 1) Input.press('attack'); // (the break: attack calls the next wave, as the HUD says)
      minHp = Math.min(minHp, P.hp);
      if (hold && P.hp < P.maxHp * 0.3 && P.hp > 0) { P.hp = P.maxHp * 0.6; holds++; }
    });
    K.delete('KeyW'); K.delete('KeyS'); this.holds += holds;
    return { holds, minHp: Math.round(minHp), parries: (Combat.stats ? Combat.stats.parries : 0) - par0, wave: Game.wave, alive: Enemies.list.filter((e) => e.alive).length, queue: (Game.queue || []).length, inter: +(Game.interT || 0).toFixed(2) };
  },
  walk(sec, keys = ['KeyW']) { for (const k of keys) hold(k, true); const y0 = Player.y, x0 = Player.x, z0 = Player.z; let minY = Player.y; __run(sec, () => { minY = Math.min(minY, Player.y); }); for (const k of keys) hold(k, false); return { moved: +Math.hypot(Player.x - x0, Player.z - z0).toFixed(1), dy: +(Player.y - y0).toFixed(2), minY: +minY.toFixed(1), finite: Number.isFinite(Player.x + Player.y + Player.z) }; },
  // the co-op desync alarm's log (desync.js): 'silent' is timed on the real clock, which the harness's turn-by-turn stepping of two machines
  // trips by itself (a harness artefact); 'mode', 'ghost', 'stuck', 'enemies' are the game's
  desync: () => (typeof Desync !== 'undefined' ? Desync.log.map((x) => `${x.k}@${x.at}:${x.mode}`) : []),
  state: () => ({ desync: typeof Desync !== 'undefined' ? Desync.log.filter((x) => x.k !== 'silent').map((x) => `${x.k}@${x.at} ${x.text}`).slice(-4) : [], focus: (() => { const a = document.activeElement; return a && a !== document.body ? `${a.tagName}#${a.id}` : null; })(), mode: Game.mode, state: Game.state, menu: Menu.cur, hero: Player.hero, hp: Math.round(Player.hp), pos: [+Player.x.toFixed(1), +Player.y.toFixed(1), +Player.z.toFixed(1)], pstate: Player.state, wave: Game.wave, enemies: Enemies.list.filter((e) => e.alive).length, queue: (Game.queue || []).length, place: typeof Campaign !== 'undefined' ? Campaign.place : null, net: typeof Net !== 'undefined' ? { role: Net.role, connected: Net.connected, status: Net.status, seats: typeof Seats !== 'undefined' && Seats.links ? Seats.links.filter((l) => l.open).length : null } : null, partner: typeof Partner !== 'undefined' && Partner.net ? [+Partner.x.toFixed(1), +Partner.z.toFixed(1)] : null }),
};
export default true;
