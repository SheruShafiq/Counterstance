# The first hour: the beats before the club

The user, 2026-11-04 (FB-1224): "Also I need you to be 50 times more creative with the club scene. ... Also the story beats before are too
short..." (the club half is the club lane's). HQ's card the same
day: play every beat from the end of the prologue to the club, time each, find why it feels short, and propose how to make it richer
and longer **without inventing story the user hasn't written**. The prologue (the montage) is the prologue lane's; the club is the club
lane's; the town's people and their lines are "Town life". This file covers the seam between them: the chapel doors at 23:57, Chapel
Square, the Long Streets and the club's door.

## The timings (main at b86f6649 to ae54ca66, 2026-11-04)

| Beat | Storyboard | In the game | Time to play it |
|---|---|---|---|
| The montage, birth to wedding | watched, the song's 1:33 | the prologue lane's | 97 s (the QA run's co-op, `dev/refs/playthrough/2026-11-04-qa`) |
| Chapel doors → Chapel Square | "The chapel doors open onto Chapel Square at 23:57, and the player is already walking. The clock appears ... and counts toward 00:17" | the square at 23:57: lanterns, the shut flower stall, seven townspeople with lines (townlines.js), the exit 87 m off | **16 s** (the QA bot, straight to the exit); a player who talks to people: about a minute |
| The Long Streets | "The long walk teaches movement: charged sprint, jump, double jump, wall-run and more. Their talk fills in why tonight matters." Three lines and a half (gate, five years, Mars, the jar) | 500 m of shopfronts, stalls, ten movement pieces (town.js MOVES), MOTOR / OFF counting the metres down, eight stallholders and four walkers with lines, the five lines as asides | **69 s** holding W (`dev/scenarios/longstreet.js`, with or without sprint); 92 s by the QA bot |
| The club's door | the clock behind the bar turns to 00:17 inside | the clock jumps 23:58 → 00:16 at the door (the place card says so) | |

So the player has **about 1.5 to 2 minutes of the two of them** between the wedding and the club, after a 97 s montage they watch. The
storyboard calls window-to-oath "the first half hour".

## Why it feels short

1. **In solo, Clyde isn't there.** Chapel Square and the Long Streets have no stand-in partner: in every frame of the walk Vee is alone
   (dev/shots/long_*.png, 2026-11-04), and the walk's five lines are said by someone who isn't beside her. Day 2 (day2.js `mate`), Pod
   Row (story.js `mate`) and the club (club.js `A.mate`) each bring one; these two places never did. The beat is "their wedding night",
   and the one thing on screen is a single person running down a street. This is most of it.
2. **Nothing holds you.** Both places are a straight line to an exit. The square's exit is in view from the doors; the street is 500 m
   at 7 m/s (W alone is already a run), and the movement pieces are off to the sides, optional and untaught.
3. **The talk is front-loaded.** The five lines fire at z 215, 125, 35, −55, −145: all in the first 360 m, then the last 100 m and the
   door are silent. Five lines over a minute is a line every 12 s, and they are the walk's only story.
4. **The walk doesn't teach what the storyboard says it does.** Only the sprint chip shows (Teach's own rule, by the run's length). The
   charged jump, double jump and wall-run pieces are built (FB-1193) but nothing points at them, so most players run past.
5. **The clock gives the hurry away.** It sits at 23:57 for the whole walk, then jumps 17 minutes at the club's door. The storyboard's
   clock "counts toward 00:17, and nothing explains it": here it doesn't count.

## Staging: build now (no new story)

Each one is the game's own pieces, the storyboard's words, and no new line.

1. **Built (2026-11-04, js/story.js NightWalk).** **The partner walks with you in solo** on Chapel Square and the Long Streets: the stand-in body Day 2 and Pod Row use (Kid 'adult',
   their follow at your shoulder), there when the doors open, beside you when the lines are said; gone the moment a real partner joins (as
   day2.js does). The five lines then have a speaker on screen, and the night is the two of them.
2. **Built (walking side by side; solo for now).** **Their hands.** The storyboard's motif ("their hands keep touching", "they'll always hold each other's hand"): walk close beside your
   partner and the two hands meet (the club's handTo, already built for the reunion), while you walk (the walk toggle), not run. Let go
   by running, jumping or moving apart. No prompt, no line: you find it. (Co-op: either player walking close; both machines see it.)
3. **Built (js/campaign.js).** **The talk spread over the whole walk**, and said only while the two of them are near each other: the five lines from the first
   bridge to the last arch, the last ("Well. After the jar's full.") as MOTOR / OFF fills the frame before the door. Same words, same
   speakers.
4. **Built.** **The movement pieces taught where they stand:** Teach's chip for the piece's own move as you near it, once (the awning: the hook; the
   front: the wall-run; the escape: the charged jump; the bay: the slide; the gantry: the hook and swing), so "the long walk teaches
   movement" is true. Plain street between, as built.
5. **Built (js/campaign.js walkClock; HQ: "driven by progress, not by wall time").** **The clock counts on the walk:** from 23:57 to the club's door the colony clock moves by how far along you are, not by wall time:
   the square to 23:59, the street to about 00:12 (the furthest of you in co-op). Standing still holds it; walking fast brings nothing
   early; the club's own 00:16 and 00:17 are unchanged. Says nothing.
6. **Handed to the prologue lane (its file, js/prologue.js finish(); HQ) and Town life (the guests).** **Chapel Square holds a breath before it lets you go:** the doors open on the composed shot of the square, the lanterns and the Heart,
   and glide back to the play camera as you take control (rule 5: a composed shot that glides back). The square's guests turn to see the
   newlyweds come out (Town life's behaviour; I'll hand that lane the hook, not build their side).

With these, a player who walks it, holds hands and tries the pieces takes about 4 to 6 minutes from the doors to the club, without a
line added.

## Story: for the user (questions, section by section, nothing built)

These add events or words, so they're yours. One section at a time, as always.

**Chapel Square, 23:57.** The storyboard goes from vows straight to "the player is already walking".
- Do the guests who stayed out say anything to the two of them (a congratulation, a joke about the club)? Today the square's people
  have their own lines about faith and the gate, none about the wedding. A few lines, or nothing: the quiet is the point?
- The priest at the doors as they leave, one last look: yes or no? (It's the only time the player sees him before Day 2, and he matters
  at the end; nothing in his look may give anything away.)

**The Long Streets.** The storyboard gives the gate, Mars and the jar.
- Do you want more of their talk here, and what about: the club itself (why Vee has always wanted it, what Clyde promised), the jar
  (how full it is), the day they've just had? Three or four more exchanges, triggered by places on the street (a stall, the bridge's
  view of the Heart), would double the walk without padding it. I'd write them only with you.
- A stop on the way: a stall where they buy something for the club (the charm stall's "Two for one, mostly legal" is already there)?
  That's a small event: your call.

**The clock.** If (5) above isn't enough: do you want the walk itself to take the twenty minutes (a longer route, a stop, the queue at
the club's door), or is a time-skip card fine on the night it's the only one?

## What I didn't check

The square timed by a player who talks to everyone (estimated); co-op's version of the walk (the QA run's co-op passed it with no
partner gap: a real partner walks there); the feel of a walking pace while hand in hand (yours).
