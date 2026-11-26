// Chapel Square (design sheet 3, approved 2026-11-22: https://claude.ai/artifact/3Wjpcfc8QBxXm26V5HYjXc). The town's oldest public room,
// 110 m across in the Upper Ring, its buildings round it; over it, far up, the great dome that holds the whole town (the user, 2026-11-22:
// "It's one big dome", the lore; the design's small domes are gone), its cable net across the black sky. The chapel is the
// colony's first building: the founders' pressure hall, a metal-shelled barrel vault 14 x 32 m that stood on the open ice before the dome
// was raised over the town, the radio station's antennas on its back. Its doors open south onto the square: across the fountain (water is the
// one thing Pluto has plenty of), trees under grow lights, benches, a few stalls shut for the night, and opposite the chapel the pressure
// gate to the Long Streets, the square's clock over it, the street going on beyond. The place's frame is the design's: the dome's middle
// at 0, the chapel to the north (-z), the gate to the south (+z), the Heart ahead past it.
// Every day of the chapel stands here: the wedding night (23:57, the doors open and you are walking), the flight past it at 00:56, and
// Day 4, the house closed round the sheltered and the town lunging in (js/chapter7.js reads TownArt.CHAPEL and the panels held here).
'use strict';

{
  const late = (TA) => TA.chapelLate(), night = (TA) => !TA.chapelLate();
  // the benches round the fountain, facing it
  const benches = []; for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU, x = Math.cos(a) * 9.5, z = 10 + Math.sin(a) * 9.5; benches.push([x, z, Math.atan2(-Math.cos(a), -Math.sin(a))]); }
  PLANS.chapel = {
    id: 'chapel', own: true, gate: false, when: () => PLANNED_PLACES,
    parts: [
      // the town round it, far off, and the great dome over all of it (Chapel Square on the town's map: 935 m north of the Heart)
      { k: 'town', at: [0, -935], turn: 0, keep: [[-70, 70, -70, 80]] },
      // the square's buildings: five storeys round it, shut for the night, a street out to the west and the east; the Long Streets' gate
      // in its south side (a bulkhead: the town's districts can be shut off from each other), the square's clock over it, and the street
      // going on beyond with its first lamps and fronts
      { k: 'row', civic: true, side: -1, face: 55, z0: -55, dir: 1, steps: [[66, 17]], lots: [[0, 20], [22, 45], [63, 80], [82, 99.5]], lit: 0.22, words: [[1, 'TAILOR'], [2, 'BAKERY']] },
      { k: 'row', civic: true, side: 1, face: 55, z0: -55, dir: 1, steps: [[66, 17]], lots: [[0, 20], [22, 45], [63, 80], [82, 99.5]], lit: 0.22, words: [[0, 'FLOWERS'], [3, 'PHARMACY']] },
      { k: 'row', civic: true, axis: 'x', side: -1, face: 55, z0: -55, dir: 1, steps: [[66, 20.4]], lots: [[0, 26], [28, 52], [58, 82], [84, 110]], lit: 0.2 },
      { k: 'row', civic: true, axis: 'x', side: 1, face: 44.5, z0: -55, dir: 1, steps: [[56, 17]], lots: [[0, 18], [20, 37.5], [72.5, 90], [92, 110]], lit: 0.22 },
      { k: 'frame', z: 46, half: 17, crown: 24, face: 7, roof: 17, t: 3, gauge: '70.1 kPa', clock: '23:57', facing: -1, rib: false },
      { k: 'ground', x0: -17, x1: 17, z0: 60, z1: 76 },
      { k: 'row', side: -1, face: 7, z0: 47.5, dir: 1, steps: [[12, 17], [15, 12.4], [16.4, 7]], lots: [[2, 18], [20, 28]], lit: 0.2 },
      { k: 'row', side: 1, face: 7, z0: 47.5, dir: 1, steps: [[12, 17], [15, 12.4], [16.4, 7]], lots: [[2, 14], [16, 28]], lit: 0.2 },
      { k: 'lamps', list: [[56, -1], [68, 1]], x: 6.2, y: 5.5, colour: '#ffc47a', r: 4.5, reach: 7 },
      // the founders' hall: its doors at z -17 standing open onto the square; on Day 4 shut fast round the sheltered, the panels the town
      // breaks in held (TownArt.chapelBreak)
      { k: 'barrel', x: 0, z0: -48.5, z1: -17.25, w: 14, wall: 4.5, rise: 6, t: 0.5, mat: 'metal', bay: 4.5, door: [5, 6], slits: true, antennas: true,
        hold: late, holds: [['west', -34, -26], ['east', -34, -26], ['roof', -38, -30]] },
      // inside, the wedding night: copper pews either side of the aisle, the altar, the hall's own warm light, spilling out of its doors
      { k: 'pews', when: night, x: 0, z0: -42, z1: -19, step: 4, side: 3.6, len: 4.6, dir: 1, mat: 'copper', cap: 'cream' },
      { k: 'block', when: night, x: 0, z: -46, w: 4, d: 2, h: 2, mat: 'cream' },
      { k: 'glows', when: night, list: [[0, 7.2, -40, 13, '#ffc890'], [0, 7.2, -26, 13, '#ffc890']] },
      { k: 'spill', when: night, x: 0, z: -12.5, r: 4.5, colour: '#ffc890', reach: 7 },
      // Day 4: the pews dark, read by their edges, candles at every other one's aisle end; the altar dark, two candles on it
      { k: 'pews', when: late, x: 0, z0: -42, z1: -19, step: 4, side: 3.6, len: 4.6, dir: 1, mat: 'dark', candles: true },
      { k: 'block', when: late, x: 0, z: -46, w: 3.2, d: 1.2, h: 1.1, mat: 'dark' },
      { k: 'glows', when: late, list: [[0, 1.6, -45.4, 2.6, '#ffd9a8']] },
      // the square: the fountain, the trees under their grow lights, benches round the water, post lamps warm and low, the stalls shut
      { k: 'fountain', x: 0, z: 10, r: 5 },
      { k: 'trees', list: [[-26, 0], [-22, 14], [-12, 24], [12, 24], [22, 14], [26, 0], [-22, -14], [22, -14]], h: 6, light: '#fff0d8' },
      { k: 'benches', list: benches },
      { k: 'lamps', list: [[-8, -1, 10], [-8, 1, 10], [30, -1, 16], [30, 1, 16], [12, -1, 31], [12, 1, 31]], y: 3.6, colour: '#ffc47a', r: 3.5, reach: 6, spread: 2.4 },
      { k: 'stalls', shut: true, list: [[37, -12, -1], [39, -2, -1], [37, 8, -1]] },
      // its people at 23:57 (the guests who stayed out late): a pair talking by the shut stalls, someone at the fountain, one at the gate, a
      // couple walking home, someone crossing (TownLife sets down its own groups: js/townlife.js GROUPS.chapel)
      { k: 'folk', when: night, list: [[30.8, -5.6, -0.9, 'dancer'], [31.9, -6.4, 2.3, 'gunner'], [2.4, 4.4, Math.PI, 'dancer'], [-5, 40, 0, 'ronin'],
        [14, 38, Math.PI, 'gunner', [14, -6]], [14.8, 39, Math.PI, 'dancer', [14.8, -5]], [-20, 30, Math.PI / 2, 'ronin', [20, 30], { axis: 'x' }]] },
      { k: 'heart', x: 0, z: 100 },
    ],
  };
}
