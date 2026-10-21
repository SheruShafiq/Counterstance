# HQ handoff, 2026-10-19 to 2026-10-21 (history: HQ took over again 2026-10-21 18:15; Codex's dress.js queue in §2 still stands)

Written by HQ before it went quiet. Whoever reads this in a Claude Work session or in Codex: this is the state, the rules and the
work, in order. The user said: "give me a list of things to work with Claude Work and CODEX until this account's usage resets".
When HQ is back it reads this file, the FEEDBACK rows and git, and takes over again. Delete this file then (docs/archive/).

## 1. Who does what while HQ is away

- **A Claude Work session is HQ for these 48 hours.** The user starts it with: "You are HQ until 2026-10-21: read
  docs/HQ_HANDOFF_2026-10-19.md, then the memory hq-session.md and hq-reviews-every-view.md; manage the sessions below, gate every
  landing yourself with the scenarios named here, report in a handful of lines." It judges before the user sees anything (§4).
- **Codex owns `js/dress.js`** (the heads, the neck, the eyes, the scarf, then the bodies) once the heads session below has landed or
  stalled. Nobody else edits dress.js meanwhile. Codex lands only through `node dev/tools/safe-commit.mjs --msg <file> --check --push <paths>`.
- **Claude Work sessions own everything else**: `js/veemove.js`, `js/rig.js`, `js/moves.js` (Vee's locomotion), `js/fx.js` (the FX pass),
  `js/embodied.js` and `js/bodies.js` (the victim's side of a hit), the docs.
- **If safe-commit's resync stops with "Unable to create .git/index.lock"** (2026-10-19, late): a git process was interrupted and left
  the lock. Check no git is running (`pgrep -f 'git (commit|checkout|merge)'`), then remove the empty, minutes-old `.git/index.lock` and
  retry. A resync that reports committed LFS images "missing on disk" means a session deleted them without committing: that session lands
  the deletion with the paths named, or puts them back from HEAD.
- One writer per file set, always. A shared doc (FEEDBACK.md, BOARD.md, TO_TEST.md) is committed as `<path>=<file>`: HEAD's copy plus
  your lines (AGENTS §4.7). The next free feedback id is FB-1015 (after any Codex commit, check the ids: twice it renumbered rows from a stale copy).

## 2. In flight on the HQ account (they stop when its usage runs out; the work on disk is what they left)

**Since 2026-10-19, 21:45: the stand-in HQ (Claude Work, "HQ handoff and session management") directs; the HQ account's HQ is quiet.**
Where things stand: the neck landed (a835cfb, Codex; its tools and refs ac662e1), gated at 0.7 m and in the eight clay views; the heads
session has stopped, so dress.js is Codex's alone (the eyes next). Vee's eight states landed (19636e9): run and sprint pass in both grips;
the rush is in a round 2 in the same session (the recovery leg folded under her belly in 3 of 8 frames; the line 67° against the
reference's ~80°); if that account runs out, a Claude Work session takes it from veemove.js/moves.js on disk. Item 5 below is already built
(8052d15, FB-964). Started in Claude Work: "Close the old Try rows by HQ's picks" (item 7 and the docs, item 8) and "The FX pass" (item 4).
**Codex, next after the scarf (before the shading): the hair refit, HQ-gated (FB-1020, CS-208).** The user: "there hairstyles were fine, just needed to be refined according to their new face shape". The styles stay; the caps are refitted to The sheet's heads: a clean hairline following the brow (no sawtooth, no visor line), down to the ears and the nape (no bare skull, no bowl rim), the roots faded to the head's near-black, Vee's comb lines at 55% relief and her ear locks rooted in the hair, Clyde's front crown at 80%. Every number is in FIT in dev/hair-lab.js (c0db693); sheets dev/refs/hair/2026-10-21_refit_{vee,clyde}.png. Build it into hairGeometry/clumpHair and judge it with hq-close.js at 0.7 m beside the refit sheet. Also: the eyes' `kind === 'kill' && Net.host_ && Net.muted ? Partner : P` (~1655) is dead code since 7b501f4: drop it.
**Codex: the eyes (5240a8a) passed HQ's look at 0.7 m and in the expressions sheet; three bugs in dress.js to fix first, each checked against the code:**
(1) EyeAccent.pulse, line ~1638: `if (age < 0.95) { if (red && age < 0.72) a.red = true; else return; }` drops a Counter landing 0.72 to 0.95 s after any beat: no red, no glint; a red beat should always (re)start its accent. (2) Line ~2169: a story cutscene glint (ent.eyeGlint, cutscene.js) calls pulse(ent, true) and turns the eyes red; a glint is white. (3) Line ~1655: `kind === 'kill' && Net.host_ && Net.muted ? Partner : P` credits by a look-only mute; the host never fires a guest's kill (enemies.js lastHitBy), so drop it. Add a check for (1). And the scarf on disk: at 0.7 m it reads as a chunky ruffled collar, not a scarf; at 2 m the pink reads well. Slimmer at the neck, the tail the one thing that moves.
**Vee's rush, round 4 (2026-10-21, HQ landed it):** the neck and arm fixed (FB-1018). **Codex, after the eyes: Vee's open hand.** dress.js builds openHandGeometry, HAND_SHAPES and ent.handPose for Clyde only ("if (he)"); built for Vee, veemove.js sets the rush's lead hand to handPose 0 (relaxed open, fingers spread, as the user's rush sheet draws it). Judge it at 0.7 m with dev/scenarios/vee-gate.js.
**The serious beats are one signal:** the FX pass lands `js/beats.js` (`Beat.fire(kind, P)`: the Counter, a heavy parry on a streak of
5+, a full charge, a boss's or elite's kill) before its effects; **Codex: the eyes' accent reads `Beat`, with no hooks of their own in
player, deflect or enemies.** If the eyes land first, the FX pass moves their hooks into Beat.


| Session | Doing | Where it stands | If it stalled |
|---|---|---|---|
| heads-shippable | the neck join (FB-994), then the eyes (FB-997 to FB-999), then the scarf (FB-1008) | the neck is on disk uncommitted in dress.js (the user: "the necks look much much better"); eyes and scarf not started | Codex: commit the neck through safe-commit --check (own it: review the diff first), then the eyes, then the scarf, each by its FEEDBACK row's brief |
| vee-s-animation-pass-res | Vee's eight locomotion states (FB-1003 to FB-1006) | edits on disk in veemove.js and moves.js, uncommitted | a Claude Work session: read the diff, finish by the rows' brief, land with --check |

Everything else is landed and clean: the heads (The sheet, f51614c, approved: "it's perfect, I LOVE IT"), the trail growing with the parry
streak (ff9e8cf), Vee's run on the films' pose (46cdb48), the sprint's trousers and arm (7974978), the recipe (docs/guide/models-from-sheets.md).

## 3. The work, in order of value

1. **The heads chain** (Codex, dress.js): the neck, the eyes, the scarf. Briefs: FEEDBACK rows FB-994, FB-997 to FB-999, FB-1008. The
   eyes in one line: the level streak and the red only on serious beats (the Counter, a heavy parry on a streak of 5+, a full charge, a
   heavy's or boss's kill), rising and fading in under a second, never through a whole fight; the expressions stay; the resting almond
   12 to 15% smaller; no slits. The scarf: the neck ribbon becomes a scarf with one trailing tail, Try options Red / Rosé (Super Saiyan
   Rosé, about #ff5fa6), flat cloth with the suit's sheen, no glow. Decided since: Rosé only, no Try row (FB-1013).
2. **Vee's eight locomotion states** (Claude Work, veemove.js): sheathed run and sprint, the hand on the hilt for real; unsheathed run,
   sprint and rush, the blade derived from the grip (never posed apart from the arm), the off arm still and trailing (no pumping: "Her arms
   going back and forth isn't very cool"); the rush rebuilt on dev/refs/eye/2026-10-19_user_rush_pose_sheet.webp (near horizontal, lead
   hand low ahead, knees under and behind the hips, within the rig's limits). Sheets of all eight states, side and play camera.
3. **The bodies from the user's model sheets** (Codex, dress.js, after 1): Vee and Clyde against dev/refs/bodies/2026-10-18_user_*
   by docs/guide/models-from-sheets.md §4: every row read off the sheet, a squareness per row, features as shallow dents, the eight-view
   clay sheet beside the detail panel before any beauty frame; Clyde's hair as part of his look (his sheet has none; today's reads as a
   glossy helmet). GO (FB-1011).
4. **The FX pass** (Claude Work, fx.js; the user: "I want to improve fx, like Vee's energy particles and what not, or charging things,
   they are all very basic and simple"; GO, FB-1012). The films' charge beats (docs/COMBAT_GODS_VOCABULARY.md): Fist Close (a hand
   closes, then glows), Flare-up (the world goes black, a pillar of light becomes a flame aura), Catch (the body glows, sparks drift).
   Serious moments only (FB-1001: "Combat gods should be used more as a reference for combat and I like serious combat moments. Not casual
   little fight here and there"); a setting each; the phone cost measured.
5. **The victim's side of a hit** (Claude Work, embodied.js/bodies.js, CS-234): Codex's baseline of 2026-10-17 is on disk uncommitted
   (dev/scenarios/embodied-victim.js, dev/refs/embodied/2026-10-17-victim/, docs/EMBODIED_COMBAT.md "Victim response"); the brief is
   FB-964 and RESEARCH's Combat Gods standards 3 and the hit section: on a heavy blow the defender drops a stance level and holds it.
6. **The Alien X white shading** (Codex, dress.js, after 1 and before 3; the user: "any chance we could pull off that Alien X like white
   shading? ... the one also found in the reference sheets I gave you? I think it's really nice!", FB-1009). A Try option beside today's
   look: the suit's fresnel rim thresholded to a crisp white band of constant screen width (antialiased with fwidth), the heads' sheen on
   the suits, the sheets' white flow lines along the anatomy where the data lines already run, the starfield as a cheap speckle in the
   same shader; judged with hq-close.js and from the play camera; the frame's white share no higher than today's; the phone cost measured.
   The standard (FB-1010, the user: "it doesnt look anywhere near as sleek as the reference sheet"): beside the sheet at 0.7 m, Clyde's neck
   and face first; done only when it reads as sleek as the sheet, not when the ingredients are there.
7. **The old Try rows, closed** (Claude Work, variant.js and the files the rows name; FB-1014): the Combat Gods presentation's clash wash,
   kill's dark frame and jolt built in with the trail; the freeze on a hit stays today's (a parry only, 55 ms); Settings: the layout stays
   the panel; Light shafts: Beams; the five rows and their losing code removed; BOARD's "Still to be settled" line emptied.
8. **Docs**: RESEARCH's Combat Gods "how to apply" gets FB-1001's line (serious fights only); TO_TEST trimmed to what is really left to play.

## 4. The gate (what HQ did, and what the stand-in HQ must do before the user sees anything)

- Heads, eyes, scarf, bodies: `node dev/tools/run.mjs dev/scenarios/hq-close.js --arg hero=vee` (and clyde): 0.7 m, hair on, four views;
  plus head8.js (eight clay views beside the sheets), head-orbit.js, head-expressions.js. Look at every cell as a stranger would.
- Locomotion: `node dev/tools/run.mjs dev/scenarios/moves.js --arg hero=vee --arg xray=1`, sheets from the side and the play camera, the
  reference's frames beside them.
- A round ends with a verdict and no caveats (docs/guide/lessons.md, the heads entry). Nothing with a known visible flaw goes to the user.
- The user's words are the standard: slick, clean, effortlessly cool; the Combat Gods films for the serious fights.

## 5. What the user does meanwhile (play on localhost, verdicts in TEST_FEEDBACK.md or chat)

- Play what lands and give verdicts; the old Try rows close by HQ's picks (item 7) unless the user objects.
- Items 3 and 4 are GO (2026-10-19, late). The scarf is Rosé.
- Codex and the Claude Work HQ must be told to stop editing a file when the other owns it (§1).
