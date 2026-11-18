# What Claude's review finds wrong with the movement (2026-11-18), before the user said where

Made from `out/review/` alone: a recording of the page (stand, run, stop, run, hard turn back, stop; and a 5 s run) beside one
real performer from Carnegie Mellon's library (subject 16: `16_55` a run, `16_57` a run to a sudden stop), scaled to her legs.
The real one is a man jogging without a sword, and one stride of him: a measure of what a body does, not a style to copy.

## The steady run (`strip_`, `arcs_`, `graphs_`, `table_run_vs_16_55`)

1. **She bounds instead of running.** Both feet are off the ground for 62% of a stride (real: 38%); a foot is down for 19% of it
   (real: 31%). Her hips rise and fall 9 cm (real: 4). Her heels kick up to 60 cm (real: 40). Each stride covers 3.1 leg lengths
   (real: 2.8) at the same step rate. It reads as floating: long hang, little push.
2. **Her body is a post.** She leans 13 degrees (real: 20) and the lean changes by 5 degrees through a stride (real: 15). Her head
   stays fixed over her hips (a dot in the arcs; the real head travels). Her hips swing side to side half as far as his.
3. **Her arms are dead.** The sword arm hangs nearly straight (bent 25 degrees; real: 112) and swings 27 degrees (real: 63).
   Neither elbow opens and closes (12 to 14 degrees; real: 42 to 76). In the arcs the sword hand is a small flat smear.
4. **Her feet skate.** Every landing arrives still moving 2 to 4 m/s over the ground. The left foot slides 11 cm in each contact
   (real: 3.5, about the noise of the capture).
5. **Every stride is the same stride.** Eight strides lie on top of each other in the arcs; stride length varies by 2 cm.

## The start (`time_loco`, `mesh_loco_side_26_72`)

6. **No start.** Standing to full speed in 0.07 s, and she is in full stride two pictures after the key (frame 30 to 34). No
   gathering, no short first steps; the first planted foot slides at 5 m/s.

## The stop (`stop_loco_vs_16_57`)

7. **She stops like a switch.** Still after 0.23 s and half a metre, on one footfall; the real one, from a slower run, takes 1.4 s,
   1.9 m and five short steps. Her hips drop 20 cm in four frames (faster than falling), and 0.45 s after the key is let go she is
   an upright stand that does not move again. Nothing settles.

## The hard turn back (`time_loco`, frame 342)

8. **She flips.** Reversed in 0.22 s, with the hardest jolt of the whole recording (a joint changing speed at 345 m/s2, three
   times anything in the run).

## What this cannot say

Whether it feels good in the hand. A real stop of 1.4 s would feel slow in a game; the fault is not that ours is fast but that
her body shows none of the force a fast stop takes.

---

# After the fix (2026-11-18, at the user's "Yes, fix them")

**A correction to finding 1 first.** The "real" stride it was measured against (`16_55`) turned out to be a man still gathering
speed from a stand, whose hips hardly bounce. A steady run of his (`16_45`) bounces 7 cm, not 4. So "she bounces twice what a
real runner does" was overstated. What was true: the old run was a jog (its own speed 3.3 m/s) played a third too fast.

Measured again the same way, beside his steady run (`table_run_vs_16_45.md`, `strip_`, `arcs_`, `graphs_`, `time_loco`, `stop_`):

| | before | now | real |
|---|---|---|---|
| stride, in leg lengths | 3.1 | 3.2 to 3.3 | 3.3 |
| a foot on the ground, share of a stride | 19% | 21% | 24% |
| hips rise and fall | 9.2 cm | 7.6 cm | 7.2 cm |
| heels kick up to | 60 cm | 42 to 48 cm | 39 to 46 cm |
| left elbow opens and closes | 12 degrees | 40 to 47 | 40 |
| sword arm: bend, and how much it opens and closes | 25, 14 | 57, 15 | (118, 38: his free arm) |
| a planted foot slides, per step | 11 cm | 4 cm | 3 to 5 cm (the capture's noise) |
| stride to stride | one stride, repeated | two different real strides, and a real start before them | |
| standing to nine tenths of full speed | 0.07 s | 0.13 s, in a real runner's first driving steps | 1.2 s |
| a stop from a run | 0.23 s, one footfall, then frozen | 0.48 s and 0.9 m, in real short steps that settle | 1.4 s, 1.9 m |
| hard turn back: hardest jolt | 345 m/s2 | 307 | |

Still open, by the review's own account:
- Her trunk still rocks less than his through a stride (lean changes 5 to 7 degrees; his 10).
- The sword arm is alive but quiet: by choice (a carry, with 45% of his arm's swing), not measured against anything.
- An arm still brushes her chest in the run (up to 4 to 6 cm against the rough stand-in for her chest; not visible in the stills).
- The turn back is a real braking step, then a turn on the spot in 0.16 s, then a real start. The turn itself is still a turn
  on the spot: there is no capture of a person reversing at a run.
- The stop is a man slowing down: soft. It has no hard brake in it.
- None of this says how it feels.

---

# What the review missed (2026-11-18, the user's verdict after playing)

The user: "She really has butt out during any kind of run" and "The turns during movement are a bit \"slidy\"". Neither was in
the review's list. Claude had looked at the side pictures of the run and not seen the first; the second had no stretch of play
recorded for it at all. Both now have a measure, and the movement as it was fails both:

| | as it was | now | real |
|---|---|---|---|
| hips tipped forward in the run (`review.py run`) | 20.7 degrees | 2.1 | 6.4 |
| chest's lean less hips' tip (below 0: a hollow back, the seat out) | -5.5 | +1.2 | +5.3 |
| a planted foot's slide in a hard turn (`turn_check.py`) | 13.4 cm (31.9 at worst) | 4.3 (8.5) | |
| travel off the way she faces in a turn | 11 degrees (48 at worst) | 0 | |

The rule this leaves: when the user catches a fault the review did not, the review gets a measure for it the same day.
