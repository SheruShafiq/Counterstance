window.SHOT = { pre: 1, dur: 3, setup() { Game.startPlayground(9); __run(0.4); Player.setHero('vee', true); autoParry(true); window.E = Enemies.spawn('ronin', -95, 5.5, {}); E.hp = E.maxHp = 9999; },
  each(k, t) { if (k % 25 === 0 && t > 0) press('Mouse0'); else up('Mouse0'); },
  log(k) { return k === 230 ? 'played ' + JSON.stringify(Sound.deepStats.played) + ' ctx ok ' + (Sound.ctx === window.AudioContext()) : null; } };
