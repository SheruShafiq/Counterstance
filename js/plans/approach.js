// The Long Streets on the wedding night (design sheet 4, approved 2026-11-22: https://claude.ai/artifact/3Wjpcfc8QBxXm26V5HYjXc).
// The spoke from the Upper Ring down to the Lower Ring: a street 14 m wide, five-storey buildings 10 m deep either side, under the great
// dome that holds the whole town (the user, 2026-11-22: "It's one big dome"; the design's glass vault over the street is gone with the
// small domes), a commercial street shut for the night (shutters down, a few signs left on, pink and cyan, the colours the club will
// be). Bulkhead gates cross it every 125 m, folded open, amber lights on them (the districts can be shut off). You come in at the
// Chapel Square end (s 0, z 250) and the club's door is at s 500 (z -250), across the Lower Ring's plaza. The race (beat 7) runs on the
// street and the roofs (+17), the gates' bridges between them: up a fire escape, along the west roofs, over gate 1's bridge to the east
// roofs, a drop and a wall-run; then past an awning, up another fire escape, the west roofs to gate 3, over its bridge, and the long drop
// to the street before the plaza. No signs point the way: the club's light, its bass and the people at its door do.
// (Not yet as drawn: the street's 18 m fall to the Lower Ring; it is level for now.)
// Built only on the wedding night: the Long Streets' other days (Day 2's walk, the 00:52 flight) stand on the old street until they are
// designed (js/town.js TownArt.approach).
'use strict';

{
  const F = 7, HALF = 17, CROWN = 24, ROOF = 17;
  const STEPS = [[12, ROOF], [15, 12.4], [16.4, 7]]; // (the buildings' section back from the street, sheet 4b: the front block to the roofs, two set-backs)
  // the lots, s along the street from Chapel Square's gate (sheet 4, as drawn; the race's roofs with the gaps the text asks, 3 to 6 m)
  const A = 250, B = 0; // (z at s 0 of each half: z = A - s, then B - s)
  const lotsAW = [[2, 22], [24, 40], [42, 66, 'escape'], [68, 85], [89, 110], [113, 123], [129, 149], [151, 177], [179, 196], [198, 222, 'balconies'], [224, 248]];
  const lotsAE = [[2, 18], [20, 42, 'balconies'], [44, 62], [64, 90], [92, 110], [112, 123], [129, 153], [157, 173], [176, 196], [199, 219, 'blank'], [221, 248]];
  const lotsBW = [[2, 26], [28, 46, 'awning'], [48, 70, 'escape'], [73, 92], [96, 122], [129, 147], [149, 173], [175, 195], [197, 217]];
  const lotsBE = [[2, 22], [24, 50], [52, 70, 'balconies'], [72, 96], [98, 122], [129, 151], [153, 171], [173, 197], [199, 217]];
  const row = (side, z0, lots, words) => ({ k: 'row', side, face: F, z0, dir: -1, steps: STEPS, storey: 3.4, lots, lit: 0.2, words });
  // street lamps every 25 m, from one side then the other, none at a frame
  const lamps = []; for (let s = 12.5, i = 0; s < 470; s += 25, i++) { const z = A - s, side = i % 2 ? 1 : -1, escape = side < 0 && [[184, 208], [-70, -48]].some(([a, b]) => z > a - 3 && z < b + 3); lamps.push([z, escape ? 1 : side]); } // (never on a fire escape's foot)
  // strings of bulbs across the street every 25 m, between the lamps, never at a gate or over a fire escape
  const strings = []; for (let s = 25; s < 460; s += 25) { const z = A - s; if (![252.5, 125, 0, -125, -219.5].some((g) => Math.abs(z - g) < 5) && ![[184, 208], [-70, -48]].some(([a, b]) => z > a - 3 && z < b + 3)) strings.push([z, 7 + (s / 25 % 2) * 1.2]); }
  const frame = (z, o = {}) => ({ k: 'frame', z, half: HALF, crown: CROWN, face: F, roof: ROOF, t: 3, gauge: '70.1 kPa', rib: false, ...o });
  PLANS.approach = {
    id: 'approach', own: true,
    when: () => PLANNED_PLACES && typeof TownLife !== 'undefined' && TownLife.day1(),
    parts: [
      // the town round it, far off, and the great dome over all of it (the street on the town's map: from 880 m north of the Heart to
      // 380; its frame turned half round from the map's)
      { k: 'town', at: [0, -630], turn: Math.PI, keep: [[-22, 22, -262, 262], [-45, 45, -350, -212]] },
      // the gates: Chapel Square's shut behind you, then one every 125 m, the last at the Lower Ring
      frame(252.5, { gate: 'shut', gauge: null }), frame(125), frame(0), frame(-125), frame(-219.5),
      // the buildings: the first half, then the second; a name painted on a shutter here and there
      row(-1, A, lotsAW, [[0, 'NOODLES'], [3, 'PAWN'], [6, 'TEA'], [9, 'BATTERIES']]), row(1, A, lotsAE, [[1, 'LAUNDRY'], [4, 'SOBA'], [7, 'REPAIR']]),
      row(-1, B, lotsBW, [[1, 'RAMEN'], [4, 'CLINIC'], [7, 'KARAOKE']]), row(1, B, lotsBE, [[0, 'HOTEL'], [3, 'ARCADE'], [6, 'CASH'], [8, 'BAR']]),
      // the light: lamps every 25 m, warm, pooled, dark between; a few signs left on, pink and cyan (sheet 4: 44, 94, 156, 205 m; two in
      // the second half)
      { k: 'festoons', face: F, list: strings },
      { k: 'lamps', list: lamps, x: 6.2, y: 5.5, colour: '#ffc47a', r: 4.5, reach: 7 },
      { k: 'blades', face: F, list: [[A - 47, -1, 'KARAOKE', '#ff4fa3', 5.6], [A - 96, 1, 'TEA', '#3fe0ff', 5.2], [A - 159, 1, 'IMPLANTS', '#ff4fa3', 6], [A - 208, -1, 'NOODLES', '#3fe0ff', 5.4], [B - 86, 1, 'HOTEL', '#ff4fa3', 6.4], [B - 162, -1, 'BAR', '#3fe0ff', 5.4]] },
      // the Lower Ring's plaza: the club's front across its far end, its door the depot's personnel lock,
      // pulsing with the kick through the wall; MOTOR / OFF's own name is on the far side of the hall, over its vehicle door
      { k: 'block', x: -11.5, z: -250.75, w: 17, d: 0.7, h: 12, mat: 'dark' }, { k: 'block', x: 11.5, z: -250.75, w: 17, d: 0.7, h: 12, mat: 'dark' },
      { k: 'block', x: 0, z: -250.75, w: 6, d: 0.7, h: 6.7, y: 5.3, mat: 'dark' },
      { k: 'walls', list: [[-8, -250.2, -8, -250.2], [8, -250.2, 8, -250.2], [-13, -250.2, -13, -250.2], [13, -250.2, 13, -250.2], [-18, -250.2, -18, -250.2], [18, -250.2, 18, -250.2]], h: 12, t: 0.9, mat: 'dark', hp: 40 },
      { k: 'beatdoor', x: 0, z: -250.75, w: 5.8, h: 5.2, colour: '#ff6fa0' },
      { k: 'lamps', list: [[-232, -1, 12], [-232, 1, 12], [-244, -1, 16], [-244, 1, 16]], y: 5.5, colour: '#ffc47a', r: 4, reach: 6 },
      // the race's pieces, for the story's teaching (js/story.js): the fire escapes, the wall to run, the awning the hook bites
      { k: 'moves', list: [[200, 'escape', -1], [47, 'front', 1], [-26, 'awning', -1], [-52, 'escape', -1]] },
      // its people that night: two far off, walking away down it (the club's smoker and the pair at its door are TownLife's)
      { k: 'folk', list: [[-6, -60, Math.PI, 'dancer', [-6, -150]], [3, -110, Math.PI, 'ronin', [3, -200]]] },
      { k: 'heart', x: 0, z: -400 },
    ],
  };
}
