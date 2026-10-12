window.MEM = 'wedding'; window.HERO = 'clyde'; window.DUR = 30;
// A prologue memory, played (CS-030, js/prologue.js): MEM and HERO set by the wrapper shot. The whole page is taken (the stamps, the boot
// log and the picks are HTML over the game).
const __M = () => Prologue.M, __at = (id) => MEMORIES.findIndex((m) => m.id === id);
const __PLAY = {
  birth: function* () { yield 120; tap('Space'); yield 120; __M().f.gaze = 1.3; yield 300; },
  robot: function* () { autoParry(true); for (let i = 0; i < 14; i++) { press('Mouse0'); yield 2; up('Mouse0'); yield 26; } yield () => __M().f.end >= 0 || !Enemies.list.some((e) => e.alive); yield 240; },
  walk: function* () { press('KeyW'); yield () => __M().f.phase !== 'walk'; up('KeyW'); if (HERO === 'vee') { press('KeyF'); yield 2; up('KeyF'); } yield 600; },
  proposal: function* () { press('KeyW'); yield () => Math.hypot(__M().f.clyde.x - __M().f.vee.x, __M().f.clyde.z - __M().f.vee.z) < 1.5; up('KeyW'); yield 60; press('KeyF'); yield 2; up('KeyF'); yield 120; press('KeyF'); yield 2; up('KeyF'); yield 600; },
  wedding: function* () { press('KeyW'); yield () => __M().f.phase !== 'aisle'; up('KeyW'); yield () => __M().f.line === 2; press('KeyF'); yield 2; up('KeyF'); yield () => __M().f.phase === 'out'; press('KeyW'); yield 900; up('KeyW'); },
  vending: function* () { yield 600; },
  steps: function* () { press('KeyW'); press('KeyD'); yield 400; up('KeyW'); up('KeyD'); yield 300; },
};
window.SHOT = { pre: 0.3, dur: window.DUR || 24, hud: 'screen',
  setup() { Settings.set('storyPrologue', true); Player.setHero(HERO, true); Prologue.start(); Prologue.hero = HERO; Prologue.go(__at(MEM)); __run(0.05); },
  script: function* () { yield 20; yield* __PLAY[MEM](); },
  log(k) { const m = __M(); return k % 60 === 0 ? `${k} ${m ? m.def.id + ' t=' + m.t.toFixed(1) + ' done=' + m.done + ' ph=' + (m.f.phase || '') : 'none'} ${Game.mode} ${Campaign.place || ''}` : null; },
};
