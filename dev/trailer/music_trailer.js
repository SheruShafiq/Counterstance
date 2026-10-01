// Dev-only: the trailer's music, written for the game's own synth orchestra (js/music.js).
// render_music.mjs splices this into a copy of music.js in memory (the game's file is never changed).
// 120 BPM, a bar is 2 s, 30 bars = 60 s. D minor: Dm | Bb | C | A.
//   bars 0-3   the cold open: drone, heartbeat, a bell figure, one braam
//   bars 4-7   the build: the ostinato comes in, taiko, a riser, a dropout before bar 8
//   bars 8-15  the fight: full kit, chugs, brass theme
//   bars 16-19 the Counters: half time, choir, a braam every bar
//   bars 20-23 the climb: everything, the choir on top, a riser into the silence
//   bar 24     silence (the One Cut's parry plays alone)
//   bars 24.5+ the title: the last braam, then the tail
mk.trailer = () => {
  const S = Song(120, 60);
  const D = midi('D2'), prog = [0, -4, -2, -5]; // Dm Bb C A (roots from D)
  const triad = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
  const at = (bar) => prog[bar % 4], tri = (bar) => triad[bar % 4];
  // ── intro (0-3)
  S.add('drone', 0, 0, D, 4 * 7.5, 0.6);
  for (let b = 0; b < 4; b++) S.add('heart', b, 0, null, 1, 0.55 + b * 0.1);
  S.add('taiko', 0, 0, null, 1, 0.9);
  S.play('bell', 1, line('D5:1 F5:1 A5:1 Bb5:1 | A5:2 F5:2'), 0.55);
  S.play('bell', 3, line('D6:1 C6:1 A5:2'), 0.45);
  S.add('braam', 2, 0, D, 6, 0.8);
  S.add('strings', 2, 0, D + 12, 8, 0.6, { a: 2, r: 1.5, bright: 1400 }); S.add('strings', 2, 0, D + 15, 8, 0.5, { a: 2, r: 1.5, bright: 1400 }); S.add('strings', 2, 0, D + 19, 8, 0.45, { a: 2, r: 1.5, bright: 1400 });
  // ── build (4-7)
  const ost = [0, 0, 12, 0, 3, 0, 7, 5]; // the ostinato: eighths, the root's figure
  for (let b = 4; b < 8; b++) {
    const r = D + 12 + at(b), n = b === 7 ? 4 : 8; // bar 7: half the bar, then the dropout
    for (let i = 0; i < n; i++) S.add('stacc', b, i * 0.5, r + ost[i], 0.4, 0.55 + (b - 4) * 0.12);
    S.add('taiko', b, 0, null, 1, 0.8 + (b - 4) * 0.05); S.add('taiko', b, 2, null, 1, 0.6);
    if (b >= 6) { S.add('taiko', b, 1, null, 1, 0.45); S.add('taiko', b, 3, null, 1, 0.5); }
    S.add('bass', b, 0, D + at(b), 3.8, 0.7);
    for (const iv of tri(b)) S.add('strings', b, 0, D + 12 + at(b) + iv, 3.9, 0.45, { a: 0.3, r: 0.4 });
  }
  S.add('timp', 5, 0, D, 1, 0.8); S.add('timp', 5, 3, D, 1, 0.6); S.add('timp', 6, 0, D, 1, 0.9);
  S.add('riser', 6, 0, null, 6, 0.9); // into the dropout
  S.add('braam', 4, 0, D, 3, 0.7);
  // ── the fight (8-15)
  const fight = (b0, b1, v = 1) => {
    for (let b = b0; b < b1; b++) {
      const r = D + at(b);
      for (let i = 0; i < 16; i++) S.add('stacc', b, i * 0.25, D + 24 + at(b) + [0, 12, 7, 12, 3, 12, 7, 12, 0, 12, 7, 12, 5, 12, 3, 12][i], 0.2, 0.5 * v);
      for (const beat of [0, 1.5, 2.5]) S.add('kick', b, beat, null, 0.5, 0.9 * v);
      S.add('snare', b, 1, null, 0.5, 0.75 * v); S.add('snare', b, 3, null, 0.5, 0.8 * v);
      for (let i = 0; i < 8; i++) S.add('hat', b, i * 0.5, null, 0.25, (i % 2 ? 0.5 : 0.8) * v);
      S.add('taiko', b, 0, null, 1, 0.9 * v); S.add('taiko', b, 3.5, null, 1, 0.55 * v);
      for (const beat of [0, 0.75, 1.5, 2, 3, 3.5]) S.add('chug', b, beat, r + 12, 0.3, 0.8 * v);
      S.add('bass', b, 0, r, 1.4, 0.9 * v); S.add('bass', b, 1.5, r, 1, 0.8 * v); S.add('bass', b, 2.5, r, 1.4, 0.85 * v);
      if (b % 2 === 0) S.add('crash', b, 0, null, 1, 0.7 * v);
      for (const iv of tri(b)) S.add('strings', b, 0, D + 24 + at(b) + iv, 3.9, 0.4 * v, { a: 0.1, r: 0.3, bright: 3200 });
    }
  };
  fight(8, 16);
  S.add('braam', 8, 0, D, 2.5, 1); S.add('braam', 12, 0, D, 2.5, 0.9);
  const theme = 'D4:1.5 E4:.5 F4:1 A4:1 | Bb4:2 A4:1 F4:1 | G4:1.5 A4:.5 Bb4:1 C5:1 | A4:4 |';
  S.play('brass', 8, line(theme + ' ' + theme), 0.85);
  S.play('brass', 8, line(theme + ' ' + theme), 0.6, -12);
  // ── the Counters (16-19): half time, choir
  for (let b = 16; b < 20; b++) {
    const r = D + at(b);
    S.add('braam', b, 0, r, 2.8, 0.85); S.add('taiko', b, 0, null, 1, 1); S.add('taiko', b, 2, null, 1, 0.8); S.add('snare', b, 2, null, 0.5, 0.8);
    S.add('kick', b, 0, null, 0.5, 1);
    for (const iv of tri(b)) S.add('choir', b, 0, D + 24 + at(b) + iv, 3.9, 0.6, { a: 0.4, r: 0.6 });
    for (let i = 0; i < 8; i++) S.add('stacc', b, i * 0.5, D + 24 + at(b) + ost[i], 0.4, 0.45);
    S.add('bass', b, 0, r, 3.8, 0.9);
  }
  S.play('bell', 16, line('A5:1 Bb5:1 A5:1 F5:1 | D5:4 | A5:1 C6:1 A5:1 E5:1 | C#5:4'), 0.5);
  // ── the climb (20-23)
  fight(20, 24, 1.05);
  for (let b = 20; b < 24; b++) for (const iv of tri(b)) S.add('choir', b, 0, D + 24 + at(b) + iv, 3.9, 0.7, { a: 0.2, r: 0.4 });
  S.play('brass', 20, line('A4:1 Bb4:1 C5:1 D5:1 | F5:2 E5:1 D5:1 | E5:1 F5:1 G5:1 A5:1 | A5:4'), 0.95);
  S.add('braam', 20, 0, D, 2.5, 1);
  for (let i = 0; i < 8; i++) S.add('snare', 23, 2 + i * 0.25, null, 0.25, 0.5 + i * 0.07); // the roll into the silence
  S.add('riser', 22, 0, null, 7.9, 1);
  // ── silence (bar 24, 48-49.5 s), then the title (49.5 s)
  S.cuts = [[47.98, 49.5]];
  const T = 24.75; // 49.5 s
  S.add('braam', T, 0, D, 6, 1.1); S.add('taiko', T, 0, null, 1, 1.2); S.add('timp', T, 0, D, 1, 1); S.add('crash', T, 0, null, 1, 1); S.add('kick', T, 0, null, 1, 1.1);
  S.add('drone', T, 0, D, 16, 0.9);
  for (const iv of [0, 3, 7, 12]) S.add('choir', T, 0, D + 24 + iv, 10, 0.55, { a: 0.1, r: 3 });
  S.play('bell', 26, line('D5:1 F5:1 A5:2 | D6:4'), 0.5);
  S.add('taiko', 28, 0, null, 1, 0.9); S.add('braam', 28, 0, D, 4, 0.7);
  S.levels = [[0, -14], [3.5, -11], [7.9, -9], [8, -7], [15.5, -4], [16, 0], [47.9, 0], [49.5, 0], [55, -2], [60, -14]];
  return S;
};
