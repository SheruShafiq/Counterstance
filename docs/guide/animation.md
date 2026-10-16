# Animation: how we pose and time a move (for the animation pass, CS-207 and CS-222)

What the references taught, as rules a move is built and judged against. Read before authoring or fixing any clip or procedural
move. The sources and frame-by-frame notes are in RESEARCH.md ("Grey's reel"); the clip and its key frames are in `docs/refs/x/`
(`agreyperson-2110130711399448689*`). `pose-read.mjs` measures the mechanics (blade speed, planes, IK); **nothing yet measures
the pose itself** (§4 proposes the checks). Frame counts are at the reel's 24 fps; ×2.5 for our 60 fps.

## 1. Posing (the parkour piece, Coloso, 27.9 to 33.1 s; and the ronin's stances)

The user, 2026-10-14: "did you learn nothing from the parkour pass? The posing?" A grey mannequin with no effects, no face and no
costume, and it still reads from across the frame. Our heroes are ink-black shadows, so **a pose is all the eye gets**: this is the
reference that matters most for us.

1. **One line of action per key pose.** The launch is a single straight line from the push-off foot through the hips to the head
   (frame 47: arms at the sides, nothing breaking the line; frame 90: straight up, arms down, a pencil). The reach is one curve from
   the planted foot to the fingertips. If you can't draw the key pose as one stroke, it isn't a key pose yet.
2. **Extremes, then the other extreme: line, then ball.** He goes from the full extension (frame 90) to a tight tuck (knees to the
   chest, arms wrapped, frames 92 to 101) in two frames. The in-between hardly exists on screen. The eye remembers the extremes; a pose
   halfway between two extremes reads as nothing.
3. **The weight sits low.** Lunges with the knee far past the toes, the pelvis a hand above the ground, a stride split near 150° at
   the sprint (frames 37 to 41). The ronin's holds the same: feet two shoulder-widths apart, the back knee almost touching. Game
   characters stand too tall; ours should live a hip-height lower in every action pose.
4. **Nothing mirrors.** One arm reaches, the other trails; one leg folds, the other extends; the head turns from the chest. Never two
   limbs doing the same thing (the ronin: the sword arm out along the cut, the free arm back and up for balance).
5. **The hands act.** The planted hand is spread flat and slides (frames 63 to 75); the reaching hand is open, fingers apart, toward
   where he's going (frame 78); the gathering hands close near the head (frames 82 to 89). A fist or a limp hand is a lost pose.
6. **Twist the body against itself.** The hips face where he's going, the chest faces the camera (or the other way). The ronin's cut:
   the hips along the cut, the chest open, the blade continuing the arm's line. The twist is where the power reads.
7. **Pose for the silhouette from the camera we'll see it from.** Every key above reads in profile from a low camera: limbs clear of
   the body, no arm crossing the torso at the key. Our play camera sits behind and above: check the key poses from it (`node dev/tools/run.mjs dev/scenarios/moves.js
   --arg xray=1` has the side, the front and the top; add the play camera's view when judging).

## 2. Timing (both pieces)

8. **Anticipation is long and low, the action is two frames.** The crouch before the vertical jump gathers for about 12 frames (82 to
   89: deeper, the arms coiling to the head); the extension takes 2. The ronin's cuts are the same: a short wind-up, then the blade
   gone in one frame. Our checks already catch the opposite ("the wind-up moves the tip as fast as the cut").
9. **Fast up, long at the top, fast down.** The jump's apex is held for about 9 frames, the tucked body turning slowly, while the rise
   and the fall take 2 or 3 each. That's posing and the arc, not slow motion: the clock never changes (rule 2 and rule 4 safe).
10. **The landing eats the momentum over time; the body never just stops.** From a run he lands into a slide: the hand planted and
    dragging, the legs splayed, the free arm swinging wide to balance, 15 frames of skid, then a push up into a crouch (frames 60 to
    81). From a great height: the arms stay overhead until the feet hit (the arms land last: overlap), then the body folds into a
    deep crouch and keeps sinking, head bowed (105 to 124).
11. **The settle is held.** The landing crouch is held 0.6 s and more; the ronin's follow-through is held about 14 frames (0.6 s).
    The stillness after the action is what gives the action its weight. (§3, the hold.)
12b. **ABCA, never ABA** (GDC 2016, "Tricks of the Trade", the trick the user found: RESEARCH "Breakdown poses"). From the ready
    pose A to the strike B and back to A, the return retraces the strike and reads like a rewind. Add C, a recovery pose that is
    neither (lower, compressed, the weight caught), so the motion is a loop, not a line. Same reason a colour gradient through grey
    goes muddy: a straight path between two states passes through the dull middle; a third key off the line keeps it alive.
12. **The rhythm: quick, quick, big, still.** The ronin's air string hits every 5 to 6 frames, then one big hit, then a hold. Even
    spacing reads as a machine; the contrast reads as intent.

## 3. The hold: the body stops, the world doesn't (the ronin, 0 to 8.5 s)

13. **After a finishing hit the hero holds the follow-through pose (0.3 to 0.6 s) while everything else keeps moving at full
    speed:** the target flies, rocks tumble, dust rolls. The hit reads as done and heavy with no freeze of the world and no slow
    motion. For us: a render-only hold (the presentation layer the research bible asked for, now inside CS-239), scaled by the blow's
    weight, safe in co-op because the shared clock never changes. **Any input breaks it at once** (rule 6: a hold that eats a press
    is taking the controller away). Small micro-settle during the hold (the ronin sinks a few centimetres; the parkour crouch keeps
    compressing): a dead-still hold reads as a bug.
14. **The hold pose must be the best pose of the move**, because it's the one the eye gets time to read: §1 applies doubly.

## 4. Effects that serve the pose (the ronin's 2D effects, by Salvador Avila)

15. **The swing is one drawn shape for one frame:** the blade's whole path as a solid crescent at the contact frame, then 2 frames of
    thin wind arcs, then gone. Not a trail that follows the blade. Ours inverted for the dark look: bright on black (amber, or the
    moment's colour), Vee's ink trails as the family it extends.
16. **Every effect is short (2 to 5 frames) and points along the blow:** sparks fan along the cut, shards fly the way the target
    goes, a few stragglers linger. Nothing radial when the blow has a direction.
17. **Flat, shaped dust and debris:** two-tone cel clouds with hard edges, and chunky black and white rocks that hang in the air
    during the hold. Ours: dark ink clouds with an amber rim; the procedural impact system FB-720 asks for is CS-239.
18. **The light leaves during the charge, before the blow:** on the ronin's second charge the grey world dims to near black while he
    crouches; at the parkour jump's apex the sky turns to night and back. Our parry's lights out, moved earlier: a held charge (Vee's
    standing charge, a charged jump, the Counter's gather) dims the world as it fills. Clyde keeps the lights on by default (rule 3).
19. **The big moment is an ordered phrase that hides the in-between:** charge, one cut frame, black, white with the silhouette, ten
    frames of colour brush strokes filling the screen, which tear away to show him already in the after-pose. The wipe means the
    first thing seen is the finished pose (the reveal). Our ink phrase had the order (rejected and removed 2026-10-13, CS-231); the colour wipe and the reveal
    are the additions, for Counter finishers only (rarity is the power).

## 5. Checks to add to pose-read (proposed, not built)

- **line:** at each key marked as a launch or a reach, the angle between the foot-to-hip and hip-to-head segments (a straight line
  is under ~15°).
- **depth:** the pelvis height at the action keys as a share of standing height (the reference sits at roughly 0.45 to 0.6, judged by eye from the frames).
- **mirror:** the two arms' (and legs') joint angles too alike at a key.
- **contrast:** the change in the body's spread (its bounding size) between neighbouring keys; line-to-ball reads, half-to-half doesn't.
- **settle:** the time from the contact to the next big motion; a finisher with no hold gets flagged.
- **ABCA:** the hands' and the blade's path back to the ready pose overlapping the path out (a rewind); flagged when they retrace.
- **Measured, not targets (2026-10-14):** none of these separate what the user approved from what they rejected (approved slash1,
  wheel and riseCut are as tall and mirrored as the rejected dive). Use them to catch defects and to describe a pose; the user judges.
  Defects that are always wrong: reach past the arm (ik3 clamps silently), elbows or knees folded past human range (no fold floor
  today), the blade through the body, the contact key after the blade has slowed.

## 6. What the big research pass added (2026-10-14, RESEARCH "The animation breakthrough research")

The problem is the loop more than any technique: the author poses blind, in numbers, without the reference in view, on a rig that can't
make the shapes, with no net under approved work. BOARD CS-238 rebuilds the loop in order: a pose golden, then eyes (a readout and the
drawn body beside the reference), then intent compiled by a solver, then a pilot on one rejected move, then the rig, then the layers.
Rules the research supports, to use from now on:

19. **Reference in view, always.** The approved level 3 was posed by eye against frames; invented-from-words poses keep failing. No key
    pose is written without a frame, a drawing or a filmed take beside it, measured the same way as our clip (hips over leg, mirroring,
    spread, trunk angle).
20. **Pick the phase before the pose.** A sprint is a block exit (trunk 55-62° off vertical), top speed (8-14°) or the anime extreme
    (about 70°); ours leans 36°, none of them. Name which phase a key shows.
21. **Contact on the blade's fastest frame,** as a per-move option on approved strikes (rule 12): crowd the spacing into the hit (anime
    tsume; kendo's strike instant is the last frame before the blade slows; a throw's distal peak lands at release).
22. **Weight lives in the wind-up and the recovery,** not the hit: fighting-game lights recover in 7-11 frames, heavies 18-24; ours all
    land at 7-10 and recover 14-20 whatever the weight.
23. **Three named phases per strike** (Sifu): the build-up shows the limb and its direction, the impact is short, the release commits
    and never retraces (12b). The recovery key C sits below the A-B line, with the lowest hips of the move.
24. **The body leads, the blade follows; except inside a flurry's contact window,** where the blade meets each blow first and the feet
    stay planted for the whole barrage (Tanjiro against the sashes).
25. **One impulse line per blast** (Clyde): the push runs from the muzzle through the hips to the head; the chest answers, then the
    head, a beat late.
26. **A hold is loaded, never frozen:** the knees stay bent and the weight low while the body is still (Kyogen); micro-settle, any input
    ends it (rule 6), and only the body holds (rule 2).
27. **Secondary physics stays passive:** springs, cloth and wobble never write back into the authored keys (Spore's lesson); a spring
    that touches a strike is lead-compensated so the contact stays on its key.
28. **Name the channel, give its unit:** the author works from a named, unit-tagged channel list (an LLM given named parameters erred
    about 80x less in one study); PD() converts only 24 of the 42.
