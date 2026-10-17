// Option A, the ninja trail (Naruto's run, done straight-faced; Combat Gods, Jun's dash, Remake 1:00+20; FB-932): both arms straight back off
// the line, a little out so they read as a V from the play camera behind her, the blade drawn and carrying the sword arm's line on behind
// (standard 8). dev/cards/vee-loco-legs.mjs says what's shared.
import { keys, body, still, shoulder, along, backArm } from './vee-loco-legs.mjs';
export default {
  name: 'veeLocoA', build: 'vee', intent: 'the ninja trail: both arms long behind, the blade continuing the sword arm', prior: 'STANCE',
  keys: keys((s, n) => ({ say: n, ch: still(s), goals: [...body(s),
    { hand: 'R', at: along(shoulder(s, 1), backArm(s, 1), 0.5) }, { hand: 'L', at: along(shoulder(s, -1), backArm(s, -1), 0.5) }, { blade: backArm(s, 1) }] })),
};
