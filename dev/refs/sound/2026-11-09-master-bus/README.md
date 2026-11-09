# What the master bus does to each sound (2026-11-09, the review in dev/refs/lanes/2026-11-09-fable-review.md)

`dyn.js` runs in the game's page (`node dev/tools/eye.mjs js "$(cat dyn.js)"`): each sound rendered offline twice with
`Sound._render`, once with `raw: true` (the master's compressor, limiter and ceiling left out) and once through the whole chain, then
the peak and the RMS in four windows from the sound's own onset. dBFS; one run, the PC, main at 7ba322fc.

| sound | peak, raw | peak, chain | 0-5 ms RMS | 5-30 ms | 30-120 ms | 120-400 ms |
|---|---|---|---|---|---|---|
| `say('swing')` | -11.9 | -5.3 | -27.3 → -20.8 | -29.6 → -23.2 | -53.7 → -47.2 | silent |
| `say('hit')` | -0.5 | -2.7 | -9.0 → -11.8 | -11.4 → -12.6 | -24.4 → -21.8 | -58.1 → -52.0 |
| `say('hit', { power: 2 })` | +2.4 | -2.3 | -5.9 → -13.3 | -9.8 → -12.9 | -15.8 → -14.5 | -23.5 → -18.4 |
| `parry({})` | +2.6 | -2.1 | -9.2 → -13.6 | -10.6 → -13.6 | -14.7 → -13.1 | -22.8 → -17.4 |
| `parryHeavy({})` | +8.4 | -1.8 | +0.4 → -10.7 | -3.4 → -13.8 | -6.7 → -11.6 | -16.0 → -14.1 |
| `enemyHit({})` | -7.1 | -3.6 | -14.3 → -9.3 | -20.3 → -15.1 | -43.2 → -37.7 | silent |

**Read:** anything under the threshold comes out about 6.5 dB louder (the swing, the enemy's hit); anything over it is clamped to
about -2 dBFS inside its first milliseconds. Two `DynamicsCompressorNode`s in series (`js/audio.js:159-164`): the Web Audio spec gives
each a fixed make-up gain from its threshold, knee and ratio (about +5.4 dB for -12/8/4 and +1.7 dB for -3/0/20), which matches the
+6.6 dB measured. A heavy parry's 400 ms comes out as one level (-10.7, -13.8, -11.6, -14.1): the attack that makes it heavy is gone.
The music joins the same master (`musicIn` → `bed` → `master`, `js/audio.js:3432`, `:187`).

**Not checked:** `say('step')` and `say('land')` rendered silent with no arguments (they want theirs); the baked takes' path; the
live chain with the true-peak worklet in place of the ceiling curve (an offline render may fall back to the curve); nothing by ear.

## The punch stage: built, measured, parked (`punch.patch`, `punch.js`)

Tried the same day: a worklet after the two compressors that raises the first ~15 ms of a loud onset by three quarters of what they
took, capped under the ceiling, and passes everything else sample for sample. Measured with fixed dice (the harness hands every Sound
call its own stream, `window.__audioRnd`: `punch.js` fixes that one, or off and on differ by the noise alone): the swing, the enemy's hit
and the dash come out identical (0 difference); a hit, a parry and a heavy parry gain 0.5 dB in their first 5 ms, 1.3 to 3.0 dB from 5
to 15 ms and 0.5 to 2.0 dB from 15 to 30 ms; every body and tail within 0.1 dB of today's.

**Why it is parked:** the gain is small, and it does not restore the order. Every loud sound already sits at the ceiling (-1.8 dBFS), so
a heavy blow has no room to stand over a light one, whatever is given back. Taking the compressors out instead would cost what the
approved sounds are made of: their make-up gain is what holds the tails up (a parry's ring would fall about 11 dB after its first
100 ms, a strong hit's body 7 dB). The order has to come from the levels of the sounds themselves, class by class, with the tails
re-voiced: a pass of its own. `git apply punch.patch` on 7ba322fc brings the stage back.
