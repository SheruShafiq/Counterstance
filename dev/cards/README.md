# Move cards (CS-238 step 3, 2026-10-15)

A move said as intent, not as 42 numbers per key. Each key names where the body should be, in the hero's own terms, and
`node dev/tools/pose-solve.mjs dev/cards/<move>.mjs` finds the channels with the game's own solver (damped least squares through
`solveRig`), then prints the clip as code to paste into anims.js / clyde.js / veemove.js, how far each goal missed, and pose-read's
checks on the result (reach, folds, the blade through the body, contact at the fastest frame, sliding feet).

**Body terms:** `r` the hero's right, `f` forward, `u` up, metres from the root on the ground (the hips stand about 1 m up on Vee).
Directions (`blade`, `chest`) are vectors in the same frame; they needn't be unit length.

| goal | means |
|---|---|
| `{ hand: 'R', at: [r, f, u] }` | the right (or `'L'`) hand there |
| `{ tip: [r, f, u] }` | the blade's tip there |
| `{ blade: [r, f, u] }` | the blade pointing that way |
| `{ hip: [r, f, u] }`, `{ hipU: 0.86 }` | the hips there, or only their height |
| `{ foot: 'L', at: [r, f, u] }` | a foot there (`u` 0: on the ground) |
| `{ chest: [r, f, u] }` | the chest facing that way |
| `{ look: [r, f, u] }` | the face towards that point |

Any goal takes `w` (its weight, 1 by default). A key's `ch` fixes channels outright (degrees for angles, as in `PD()`: `grip: 1`
for both hands on the hilt); `free: [...]` limits which channels may move; `prior` names an approved pose to stay near (by default
the previous key, so what nobody asked about carries over). `e` and `chain` are the key's ease and kinetic-chain delay, as in `K()`.

Every solve also keeps the body a body: the elbows and knees stop short of their fold floor (pose-lib `FOLD`), no limb is asked for
more reach than it has, the blade stays out of the torso. What a solve can't see is the in-between: the clip blends channel by
channel, so read the checks (the swing plane, the clamps between keys) and add a key where the path goes wrong.

`example-cut.mjs` is a pattern to copy, not a move in the game.
