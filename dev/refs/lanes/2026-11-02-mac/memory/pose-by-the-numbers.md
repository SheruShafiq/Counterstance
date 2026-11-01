---
name: pose-by-the-numbers
description: "Placing a two-handed or hand-to-weapon pose (a catch, a grip) by solving candidates with pose-lib and measuring joint-to-line distances, not by eye"
metadata:
  node_type: memory
  type: project
  originSessionId: 0bc1be7c-abd5-475c-a03b-0633111f4858
  modified: 2026-10-24T19:42:39.429Z
---

A pose where two things must meet (Clyde's Catch, 2026-10-24: the open palm on the gun's barrel in front of the face) is not placed by
eye from the clay or the x-ray: the first sketch had the hands 34 cm apart and read as "hands up". The cheap way: a scratch .mjs that
imports `solve` and `loc` from dev/tools/pose-lib.mjs, builds candidate poses with `R.PD`, and prints for each the distance from the
joint to the segment it must meet (J.haL to J.pom→J.tip), where along the segment, and the meeting point against J.head (up, in front,
right). Six candidates ran in a second; the winner was 2 cm off the line at the face, 35 cm out. Then the gate sheet confirms it in clay.

**Why:** the rig's channels (aR, yR, bY, bP) are not where a hand ends up; only the solver knows, and the sheets show it late.

**How to apply:** for any "x meets y" pose, measure first (joint-to-segment distance, the meeting point against a landmark), iterate
numbers, then look. Related: [[reusable-recipes]], [[hq-reviews-every-view]].
