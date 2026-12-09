<!-- the cue sheet, as written (scratch/vee_moves/fx/f2/cues.txt) -->

```text
VEE MOVEMENT FX: CUE SHEETS, SLICE 4 (sprint stop, 180 turn, plain sprint stride). Hub, 2026-12-08.
Built on d0/timelines.txt lines 189-300 and 502-620, and the language shipped in 9d6879f6 .. e594cd2f.

THE STANDARD (the director): "good FX isn't a million particles, but it's a well choreographed well timed movements and flow of many
moving parts that all need to compliment the animation and the sound." Intensity is "context/speed and ground dependent".

LOCKED, DO NOT TOUCH
The sprint stop's animation and every pose. The heel drag sound (heelScrape) and every other Sound.* call (logs identical). Every camera
event. The ultra sprint's stride, launch and charge effects (now approved: "looks ABSOLUTELY fantastic"), the restored SpeedFX layers, the
dash sheets (a tap-dash sprint start stays as it is), the charged jump, and slice 3 (jump, double jump, landings).

THE RULE ON EXISTING EFFECTS
Nothing that draws today is deleted. Keep, RE-TIME onto a beat, or reshape its curve (ease, order, where it is thrown). Do NOT recolour
in this slice: the brake still has warm sparks in places (#ffb070, #ffe2a8 and others in d0). Heel sparks may be right as hot metal; that
is the director's call. Leave every colour as it is and give me one labelled still of each warm element with its line. The one agreed
swap stands: a soft BROWN puff on Vee becomes a hard grey toon shape on the same beat; a soft grey one stays.

WHAT IS WRONG TODAY (d0)
Stop: 65 sparks and a dust puff on one frame (+6), a constant 5 sparks a frame through the skid, 30 sparks and a puff on the bite (+13),
then nothing at all from the lowest frame (+14) to the settle (+39). 180: the same, then 39 sparks on the plant and 20 on the launch.
Stride: light, dust, chips and spark all on the heel frame. All spawn-and-vanish; nothing follows the body or dies with the speed.

SCALE BY ENTRY SPEED s (m/s at the release): a jog stop (~7) gets the scuff, a short scar and two dust shapes; a sprint stop (~10.5) gets
the sheet as written; the stop out of the ultra sprint (~19-20) gets a longer scar, more spray, and the extra lines marked RUSH.

Frames are drawn frames at 60 fps (use the drawn-frame count you added in slice 3), offsets from the named anchor.

=====================================================================
1. SPRINT STOP          anchors: release (stick let go, heelScrape starts +1), skid (+6), bite (+13, brakeBite), deep (+14), end (+39)
=====================================================================
 release +1..+5    WIND-UP, with the first grains of the heel sound: the braking leg's seams climb boot -> knee; hair and hems are
                   thrown FORWARD as she leans back against her speed (cloth impulse, no hold).
 skid    +0        PRIMARY: the scar under the dragging heel starts here, brightest at its leading end, drawn as she travels (as now).
                   The spark burst is thrown FORWARD along her travel from the heel in a fan, biggest on this frame.
 skid    +1..bite  TRAIL, riding the heel: the per-frame spray DIES WITH HER SPEED (count and reach follow the speed she has left, not a
                   constant 5), and a low hard-edged dust wake peels off both sides of the heel like a bow wave, one shape a frame,
                   biggest first, shrinking as she slows. The wake stays on the floor behind the heel, it does not follow her.
 bite    +0        SECOND BEAT, with brakeBite: the planted foot. A short star under it drawn whole on this frame; seam light jumps from
                   the braking leg to her hips (the speed going into her) and fades over 10 f.
 bite    +1        one frame behind: the dust kick, 3-4 hard shapes thrown forward-and-out along her old travel, biggest first.
                   (Today's 30 sparks and puff: re-timed here, thrown forward, not round.)
 deep    +0..+8    hair and hems overshoot forward, then fall back; nothing new fires.
 deep .. end       RESIDUE, the 25 frames that are empty today: the scar cools from its OLDEST end toward her, white -> cool grey, reaching
                   her heel near 'end'; the wake settles and thins; her seams are dark by deep +10.
 RUSH only         the scar runs the whole longer skid (+6..+17); on 'bite' one pressure ripple leaves the planted foot along the floor
                   (2-3 m) and the floor takes a small dent; the restored SpeedFX layers must be seen to collapse INTO the brake (their
                   own fade as today, do not change it: just make sure the bite lands after they have gone, and say what you see).

=====================================================================
2. 180 TURN             anchors: release (+1), skid (+6), deep (+11), plant (+13, pivotPlant), launch (+17, pivotLaunch)
=====================================================================
 release .. plant  as the stop above (wind-up, scar, dying spray, wake), shorter.
 plant   +0        PRIMARY: star under the pivot foot drawn whole; the spray is thrown along the OLD direction (her speed leaving her).
 plant   +1..+3    the turn itself: a curved sweep of hard grey dust follows the turning foot round (a crescent on the floor, 3-4 shapes
                   laid one a frame along the arc), and a short curved scar where the foot twisted. Hair and hems whip round 2-4 f
                   behind the body.
 launch  +0        SECOND BEAT, smaller than a dash start: two short cracks at the push foot drawn whole, leg seams flash and then streak
                   for 6 f in the new direction.
 launch  +1        the kick, 3 hard shapes thrown back along the NEW direction's opposite. (Today's 20 sparks: re-timed here.)
 RESIDUE           the straight scar and the curved one cool from their oldest ends; dust settled by launch +30.

=====================================================================
3. PLAIN SPRINT STRIDE (~10 m/s)      importance: low, constant. Re-time only; it must stay quieter than the ultra sprint.
=====================================================================
 heel    +0        the two short cracks, drawn whole (as now); a seam pulse starts at that boot.
 heel    +1        the toon kick, chips and spark, thrown back, one frame behind the light.
 heel    +0..+3    the seam pulse travels boot -> hip on the striking leg only, so left and right alternate visibly.
 The soft dust on the in-between frames (movement.js:438): keep if it renders grey; swap for one small hard grey shape if it renders brown.
 Nothing else. Do not add to the stride.

EVIDENCE (small), in scratch/vee_moves/fx/f2/ev/
- Strips at the play camera, rows HEAD / new, cue names under the frames: sprint_stop, sprint_180, jog_stop, rush_stop (chain take), and
  three strides of sprint. Include frames through the residue (to 'end').
- Clips at 1x and 0.25x, chase and side: sprint_stop, sprint_180, rush_stop; HEAD at 1x for each.
- One labelled still per warm-coloured element left on these moves, with its line.
- The cue log per move beside the sound and camera lines. Numbers: frame time before/after; root/yaw 0.00 mm; Sound.* and camera logs
  identical; locked sheets' cues identical; WebGPU and ?gl=1.
- The list of every existing element re-timed or reshaped, with its line.

```
