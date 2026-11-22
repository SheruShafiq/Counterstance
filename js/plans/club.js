// MOTOR / OFF, the Lower Ring's old crawler depot (design sheet 5, approved 2026-11-22: https://claude.ai/artifact/3Wjpcfc8QBxXm26V5HYjXc).
// The high bay where the ice crawlers came in from the surface, were washed of ice dust and serviced; the night happens inside what it
// was. The lock's inner door at the south (the vestibule joins there); the old suit room is the coat check; the main service pit, under
// glass, is the dance floor; the light rigs ride the crane rails; the bar is the parts counter, its back the wash bay's windows, and
// beyond them the great vehicle door, its lock now a service way inside the newer dome, the depot's name painted over it. The DJ is up
// on the bridge between the galleries, facing the floor. The scenes read the bar, the floor and the panes where the plan puts them
// (js/club.js atBar, onFloor, wallOpen; the campaign's gate and exit in js/campaign.js).
'use strict';

{
  const pitFloor = (x, z) => (Math.abs(x) < 10 && z > -18 && z < 14 ? -0.6 : 0);
  // the walls' light under the galleries: bars of white along each side wall, washing down over the booths
  const washers = []; for (let z = -28; z < 22; z += 6) { washers.push([-29.66, 4.25, z, -29.66, 4.25, z + 4.5, 'white', [1, 0, 0]], [29.66, 4.25, z, 29.66, 4.25, z + 4.5, 'white', [-1, 0, 0]]); }
  PLANS.club = {
    id: 'club',
    parts: [
      // the depot: 60 x 84 m, 15.5 m to the roof; the lock's door at the south, the vehicle door's opening in the north wall
      { k: 'hall', w: 60, d: 84, h: 15.5, t: 0.6, mat: 'dark', floor: 'pave', tile: 4, holes: [[-10, 10, -18, 14]], roof: 'dark', truss: 6,
        openings: [{ side: 's', at: 0, w: 6, h: 4.2 }, { side: 'n', at: 0, w: 16, h: 10 }] },
      { k: 'door', name: 'vehicleDoor', x: 0, z: -42.15, w: 16, h: 10, wicket: [1.8, 2.3] },
      { k: 'sign', text: 'MOTOR / OFF', x: 0, y: 12.2, z: -41.84, w: 12, h: 2.2, colour: '#e23cff', on: 'n' },
      { k: 'glows', list: [[-6, 1.2, -40.4, 9, '#ffd2a0'], [6, 1.2, -40.4, 9, '#ffd2a0']] },
      // the dance floor: the main service pit, 0.6 m down, glass over light (lit from below by the show); a few steps in at its ends
      { k: 'pit', x: 0, z: -2, w: 20, d: 32, depth: 0.6, mat: 'lumen', tile: 2 },
      { k: 'stairs', mat: 'pave', list: [{ x: 0, z: 13.4, w: 4, len: 1.2, rise: 0.6, base: -0.6, up: 1 }, { x: 0, z: -17.4, w: 4, len: 1.2, rise: 0.6, base: -0.6, up: -1 }] },
      // the galleries, the old parts galleries, +4.8 m on their columns, railed and lit along their fronts; the bridge between them over
      // the floor's far end, the DJ on it
      { k: 'slab', name: 'galleryW', x: -24, z: -2, w: 12, d: 56, y: 4.8, mat: 'metal', columns: { xs: [-18.3], zs: [-29.6, -18, -6, 6, 18, 25.6] }, rails: ['e'], edge: { colour: 'rose', face: { e: [1, 0, 0] } } },
      { k: 'slab', name: 'galleryE', x: 24, z: -2, w: 12, d: 56, y: 4.8, mat: 'metal', columns: { xs: [18.3], zs: [-29.6, -18, -6, 6, 18, 25.6] }, rails: ['w'], edge: { colour: 'rose', face: { w: [-1, 0, 0] } } },
      { k: 'slab', name: 'bridge', x: 0, z: -23.1, w: 36, d: 2.6, y: 4.8, mat: 'metal', rails: ['n', 's'], edge: { colour: 'blue', face: { s: [0, 0, 1], n: [0, 0, -1] } } },
      { k: 'counter', name: 'dj', x: 0, z: -23.1, y: 4.8, w: 4, d: 1, h: 1.05, mat: 'dark', glow: [[0.52, 'rose'], [-0.52, 'blue']] },
      { k: 'stairs', list: [{ x: -22, z: 29, w: 3.6, len: 6, rise: 4.8, up: -1 }, { x: 22, z: 29, w: 3.6, len: 6, rise: 4.8, up: -1 }] },
      // the sound: stacks at the floor's north corners and on the bridge either side of the DJ; behind the DJ, an LED wall the length of a
      // crawler, low enough to leave the depot's name over it in sight from the floor
      { k: 'speakers', list: [[-12.4, -19, 's'], [12.4, -19, 's'], [-11.6, 13.6, 'n'], [11.6, 13.6, 'n']], w: 1.3, h: 3.2 },
      { k: 'speakers', list: [[-4.6, -22.7, 's', 4.8], [4.6, -22.7, 's', 4.8]], w: 0.8, h: 1.7 },
      { k: 'screen', name: 'wall', x: 0, y: 5.35, z: -24.62, w: 8.4, h: 2.0, face: 's' },
      // the bar: the parts counter facing the floor; its back the wash bay's glass (each pane its own; a door in the middle, the way
      // out), bottles on glass shelves along it, the depot's shift clock over the door
      { k: 'counter', name: 'bar', x: 0, z: -29, w: 24, d: 1.2, h: 1.1, mat: 'dark', top: 'cream', front: ['white', 's'] },
      { k: 'stools', x0: -11, x1: 11, z: -27.5, step: 1.5 },
      { k: 'glazing', z: -34, panes: [-15, -12, -9, -6, -3, 3, 6, 9, 12, 15], pw: 2.95, h: 5, t: 0.28, hp: 2, frame: 'blue', face: 1 },
      { k: 'walls', list: [[-18, -34, -16.5, -34], [16.5, -34, 18, -34]], h: 5, t: 0.3, mat: 'metal', hp: 30 },
      { k: 'counter', name: 'lintel', x: 0, z: -34, y: 3.2, w: 3.2, d: 0.3, h: 0.3, mat: 'metal', hp: 30 },
      { k: 'sign', text: '00:16', x: 0, y: 4.3, z: -33.7, w: 2.6, h: 0.7, colour: '#ffdda5', clock: true, on: 'lintel' },
      { k: 'sign', text: 'EXIT', x: 0, y: 3.35, z: -33.82, w: 0.9, h: 0.26, colour: '#4fd18a', on: 'lintel' },
      { k: 'shelves', x0: -12, x1: 12, z: -33.66, ys: [1.3, 1.9, 2.5], gap: [-1.6, 1.6], light: 'amber' },
      // the light: eight heads on two gantries riding the crane rails, washes from the rig, a mirror ball; neon up the side walls over
      // the galleries
      { k: 'rig', rails: { xs: [-11, 11], z0: -30, z1: 20, y: 11 }, floor: pitFloor, spread: 2.6,
        gantries: [{ z: -12, heads: [[-7.5, 'rose'], [-2.5, 'blue'], [2.5, 'rose'], [7.5, 'blue']] }, { z: 4, heads: [[-7.5, 'blue'], [-2.5, 'rose'], [2.5, 'blue'], [7.5, 'rose']] }],
        washes: [[-5, -6, 9, 'rose'], [6, 4, 9, 'blue']], ball: [0, 8.4, -4] },
      { k: 'neon', list: washers },
      // under the galleries: booths along the walls, each with its lamp; standing tables between the floor and the columns
      { k: 'booths', list: [[-28.2, -20, 'e'], [-28.2, -8, 'e'], [-28.2, 4, 'e'], [-28.2, 16, 'e'], [28.2, -20, 'w'], [28.2, -8, 'w'], [28.2, 4, 'w'], [28.2, 16, 'w']], len: 3.6, lamp: true, base: 'rose' },
      { k: 'tables', list: [[-14, -12], [-14, 0], [-14, 10], [14, -12], [14, 0], [14, 10]], h: 1.1 },
      // the way in: the old suit room in the south-west corner is the coat check; a rope line before the floor
      { k: 'walls', list: [[-30, 32, -18.2, 32], [-18.2, 32, -18.2, 35.4]], h: 3, t: 0.3 },
      { k: 'counter', x: -18.2, z: 38.7, w: 0.8, d: 6.2, h: 1.1, mat: 'dark', top: 'cream' },
      { k: 'glows', list: [[-24, 2.6, 37, 5, '#ffcf90']] },
      { k: 'rope', z: 28, x0: -10, x1: 10, step: 2, gap: [-2, 2] },
      // the emergency doors, shut, and the exit signs over them and over the way in
      { k: 'counter', name: 'doorW', x: -29.55, z: 0, w: 0.3, d: 1.6, h: 2.3, mat: 'metal', hp: 30 },
      { k: 'counter', name: 'doorE', x: 29.55, z: 0, w: 0.3, d: 1.6, h: 2.3, mat: 'metal', hp: 30 },
      { k: 'sign', text: 'EXIT', x: -29.35, y: 2.7, z: 0, w: 0.9, h: 0.26, colour: '#4fd18a', yaw: Math.PI / 2, on: 'w' },
      { k: 'sign', text: 'EXIT', x: 29.35, y: 2.7, z: 0, w: 0.9, h: 0.26, colour: '#4fd18a', yaw: -Math.PI / 2, on: 'e' },
      { k: 'sign', text: 'EXIT', x: 0, y: 4.55, z: 41.85, w: 0.9, h: 0.26, colour: '#4fd18a', yaw: Math.PI, on: 's' },
      // the night's people (js/crowd.js): the floor full, thickest toward the DJ; along the galleries' rails looking down; at the bar;
      // round the floor's edges, by the booths, a few at the coat check
      { k: 'crowd', groups: [
        { area: [-9.6, 9.6, -16.4, -2], n: 170, kind: 'dance', face: [0, -23], y: -0.6, holes: [[-2.4, 2.4, -18, -16.4]] },
        { area: [-9.6, 9.6, -2, 12.4], n: 95, kind: 'dance', face: [0, -23], y: -0.6, holes: [[-2.4, 2.4, 12.4, 14]] },
        { area: [-21, -18.6, -28.5, 25], n: 34, kind: 'stand', face: 'in', y: 4.8 }, { area: [18.6, 21, -28.5, 25], n: 34, kind: 'stand', face: 'in', y: 4.8 },
        { area: [-11, 11, -27.9, -26.8], n: 20, kind: 'stand', face: [0, -40], gap: 0.72 },
        { area: [-17.2, -10.6, -17, 14], n: 32, kind: 'dance', face: [0, -12] }, { area: [10.6, 17.2, -17, 14], n: 32, kind: 'dance', face: [0, -12] },
        { area: [-25.4, -21.4, -26, 22], n: 16, kind: 'stand', face: 'in' }, { area: [21.4, 25.4, -26, 22], n: 16, kind: 'stand', face: 'in' },
        { area: [-27.5, -20, 33.5, 40], n: 7, kind: 'stand' },
      ] },
    ],
  };
}
