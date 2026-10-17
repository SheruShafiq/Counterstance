// Option B, the samurai hold (Ghost of Tsushima's Jin and Sekiro's Wolf with the blade out; Combat Gods, Remake 4:01+20, the blade trailing
// from the hip to the ground, a rudder; GDD 1.1's settled run, "one-handed with the blade trailing low", and the sprint in waki-gamae; FB-932):
// the sword hand still at her right hip, the blade one fixed line trailing back and down until the tip skims the roof, flatter the faster she
// goes; the off hand calm on the scabbard's mouth at her left hip. Nothing swings. dev/cards/vee-loco-legs.mjs says what's shared.
import { keys, body, still } from './vee-loco-legs.mjs';
const DOWN = { run: 35, sprint: 28, charged: 18 }; // ° under level: the tip a few centimetres off the roof at each speed's hand height
export default {
  name: 'veeLocoB', build: 'vee', intent: 'the samurai hold: the sword hand still at the hip, the blade trailing to the roof; the off hand on the scabbard', prior: 'STANCE',
  keys: keys((s, n) => ({ say: n, ch: still(s), goals: [...body(s),
    { hand: 'R', at: [0.25, 0.02, s.hipU - 0.04] }, { blade: [0.3, -1, -Math.tan(DOWN[n] * Math.PI / 180) * 1.04] },
    { hand: 'L', at: [-0.15, 0.08, s.hipU - 0.04], w: 2 }, { elbow: 'L', at: [-0.3, -0.06, s.hipU + 0.14], w: 0.15 }] })),
};
