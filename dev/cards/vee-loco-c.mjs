// Option C, from the films (Combat Gods, Remake 4:06+10: running with the sword the body lies near flat, the sword arm stretches straight
// back and the blade continues the body's line behind; 1:10+16: the off forearm up across the face; FB-932): the sword arm and blade as
// one long line back off her shoulder, the off arm folded tight, the fist up before her face, the elbow down; one silhouette, nothing
// across the torso. dev/cards/vee-loco-legs.mjs says what's shared.
import { keys, body, still, shoulder, along, backArm, neck } from './vee-loco-legs.mjs';
export default {
  name: 'veeLocoC', build: 'vee', intent: "the films' run: the sword arm and blade one line back, the off fist up before the face", prior: 'STANCE',
  keys: keys((s, n) => { const nk = neck(s); return { say: n, ch: still(s), goals: [...body(s),
    { hand: 'R', at: along(shoulder(s, 1), backArm(s, 1), 0.52) }, { blade: backArm(s, 1) },
    { hand: 'L', at: [-0.07, nk[1] + 0.24, nk[2] + 0.06], w: 1.5 }, { elbow: 'L', at: [-0.14, nk[1] + 0.14, nk[2] - 0.2], w: 0.5 }] }; }),
};
