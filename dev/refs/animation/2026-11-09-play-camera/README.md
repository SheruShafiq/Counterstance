# How much of a move the player's camera sees (2026-11-09, the review in dev/refs/lanes/2026-11-09-fable-review.md)

`ground-string_play-vs-side.png`: Vee's live ground string against a swordsman (slash1, slash2, vKnife, vThrustLong; main at
7ba322fc), fourteen frames, each as the play camera draws it (left) and as a side silhouette (right). The take:

```
node dev/tools/eye.mjs take gs --hero vee -- "E.foe('ronin', 0, -2.4, { guard: false }); E.run(0.4); for (let i = 0; i < 5; i++) { E.click(0); E.run(0.34); } E.run(1.0);"
node dev/tools/eye.mjs shots gs --frames 25,32,36,40,53,56,62,70,77,92,105,116,120,132 --cams play,side --back silhouette --size-px 300
```

`visibility.js` (`node dev/tools/eye.mjs js "$(cat visibility.js)"` after the take): between two keys, every joint's change relative to
the hips, and the share of it (RMS) that lies across a camera's view rather than along it. 1 is all of it seen; a camera at random
sees 0.82.

| keys | clip | change (cm, RMS) | play camera | side | body alone, play | body alone, side | hips forward (cm) | hips up |
|---|---|---|---|---|---|---|---|---|
| 25-32 | slash1, wind-up | 40.6 | 0.58 | 0.94 | 0.56 | 0.89 | 59 | -15 |
| 32-36 | slash1, the cut | 65.7 | 0.56 | 0.88 | 0.73 | 0.72 | 103 | -9 |
| 36-40 | slash1, follow | 53.2 | 0.55 | 0.96 | 0.74 | 0.79 | 46 | 4 |
| 46-53 | slash2, wind-up | 17.8 | 0.66 | 0.95 | 0.57 | 0.89 | -7 | -2 |
| 53-56 | slash2, the cut | 72.9 | 0.87 | 0.90 | 0.87 | 0.72 | 18 | 5 |
| 56-62 | slash2, follow | 42.1 | 0.20 | 0.99 | 0.36 | 0.98 | 1 | 6 |
| 67-77 | vKnife, first cut | 50.6 | 0.77 | 0.95 | 0.69 | 0.92 | 41 | -22 |
| 77-92 | vKnife | 29.8 | 0.69 | 0.78 | 0.65 | 0.82 | 5 | 4 |
| 109-116 | the thrust, wind-up | 41.8 | 0.71 | 0.89 | 0.40 | 0.95 | -34 | 4 |
| 116-120 | the thrust | 75.9 | 0.64 | 0.84 | 0.42 | 0.96 | 85 | -16 |

**The camera:** computed for straight behind and 22° down. The page's own play camera in this take: 15.7° down, 10.9° off her
facing (the shoulder), 5.58 m from her, fov 58; she is 27% of the screen's height standing, 21% in slash1's lunge, 16% in the thrust.
The hips' forward travel is depth to that camera.

**Not checked:** the shares with the real camera's direction (a few points either way); Clyde; any air move; the heavy moves the
user approved by name.
