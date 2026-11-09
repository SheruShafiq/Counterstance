# The duel view: a lock frames the two of you from the side (2026-11-09; js/render.js Cam, js/player.js worldMove)

Why: `../2026-11-09-play-camera/README.md`. The moves are posed in the plane the fight runs along, as the films pose theirs, and the
play camera looked along that plane: behind the hero, the target stacked beyond her. A lock already took the camera's yaw ("behind you,
facing it"); now it takes it to the side instead, by how much of a duel it is.

`whole-frame_behind-above_locked-below.png`: Vee's ground string on a swordsman, whole 1600x1000 frames at the same five moments
(slash1's wind-up and hit, slash2's hit, the knife's first hit, the thrust's hit). Above: no lock, the camera behind. Below: the lock
held. The three `*_1600x1000.png` are frames from it at their own size.

| | no lock (behind) | locked, alone with it |
|---|---|---|
| the camera, round from behind her | 11° (the shoulder) | 77° to 79° |
| the hero's height on screen: standing, slash1's lunge, the thrust | 27%, 21%, 16% | about the same standing, 27%, 29% |
| where the two stand in the frame | stacked at the middle | either side of it (the check: +0.63 and -0.52 of the half-width) |
| one more of them within 11 m | | about 42° |
| a crowd | | 17° |

How it behaves:
- It turns only on the player's own lock, to the side the camera was already on, and keeps that side while the two circle.
- The view looks at the point between the two, from far enough for both and 1.5 m each side (3.2 to 9 m); no shoulder offset.
- A direction held when the view swings keeps its meaning until it is let go (a held push closed 2.8 m on the target through the
  swing); a new push reads the view as it is, so left and right run along the fight's line, as in a fighting game.
- A cut with a lock and no push faces the lock, however far it is (the camera's forward is the fight's side now).
- Settings → Camera → Duel view: off puts the lock's camera back behind (3° in the check).

**What the pictures show that is not right yet:** from the side the white smear is a slab across both fighters for several frames
(slash1's hit, the thrust); the films' is an edge that lives one to three of their frames. Next on the picture front. The camera sits
18° above level, as the player left it; the films' duels are level or low.

**Checked:** `node dev/check.mjs --only duelView` (79° alone, 17° in a crowd, 3° off, the held push); elimFree, elimLast, parry,
campaign, moves, determinism and abilities still pass; the frames above.
**Not checked:** by hand (the swing's feel, whether left and right along the line reads at once: TO_TEST "The duel view"); a
gamepad; a phone; co-op on two machines (each has its own camera; nothing is sent); a boss; a flying target; the lock flicked between
two targets while the view is side-on; the share of each pose change in the picture with the lock held (the camera reads 77° round,
so the side's figures of the play-camera table should hold: not re-measured).
