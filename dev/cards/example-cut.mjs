// An example move card (CS-238 step 3): a flat cut from the right to the left, said as intent, solved by dev/tools/pose-solve.mjs.
// Not in the game: a pattern to copy. Body terms: r = the hero's right, f = forward, u = up, metres from the root on the ground.
export default {
  name: 'exampleCut', build: 'vee', intent: 'a flat cut, right to left, chest height, the hips leading', prior: 'STANCE',
  keys: [
    { t: 0.08, e: 'outQuad', say: 'wind-up: the hands high by the right ear, the blade back over the shoulder, the hips already turning',
      ch: { grip: 1 }, goals: [{ hand: 'R', at: [0.32, -0.02, 1.62] }, { blade: [0.3, -0.8, 0.5] }, { hipU: 0.92 }, { foot: 'R', at: [0.16, -0.2, 0] }, { foot: 'L', at: [-0.16, 0.3, 0] }, { chest: [0.6, 0.8, 0] }] },
    { t: 0.15, e: 'snap', say: 'contact: arms long in front, the blade flat across the chest line, the weight onto the front foot',
      ch: { grip: 1 }, goals: [{ hand: 'R', at: [0.0, 0.55, 1.28] }, { tip: [-0.75, 0.95, 1.3] }, { hipU: 0.86 }, { foot: 'R', at: [0.16, -0.2, 0] }, { foot: 'L', at: [-0.16, 0.3, 0] }, { chest: [-0.5, 0.85, 0] }] },
    { t: 0.3, e: 'outBackSoft', say: 'follow-through: the blade carried on round to the left, low, the body wound the other way',
      ch: { grip: 1 }, goals: [{ hand: 'R', at: [-0.3, 0.3, 1.1] }, { blade: [-0.7, -0.4, -0.3] }, { hipU: 0.88 }, { foot: 'R', at: [0.16, -0.2, 0] }, { foot: 'L', at: [-0.16, 0.3, 0] }, { chest: [-0.9, 0.4, 0] }] },
    { t: 0.5, e: 'inOutSine', say: 'recovered', prior: 'STANCE', goals: [] },
  ],
};
