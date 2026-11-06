# hq-think: HQ's reset, for a verdict (2026-11-06)

The user, 2026-11-06, after HQ's retrospective of its own work since the mandate (2026-10-25): "Alright, address all the issues, like I
have said you have full access, do everything you must to put together the best possible game. As long as it's revertible, you have
permission to do all."

## What the retrospective found (HQ's own, not the user's input)

- 514 commits since 2026-10-25: 232 game (45%), 219 docs/refs/plans/scenarios (43%), 63 tooling (12%). About 2.5 weekly quotas.
- Breadth over quality: the story plays New Game to Day 4 01:02, but every play the user found the bar missed: FB-1170..1174 ("drafty",
  "the long streets aren't long at all", no way out of the club), FB-1213 (the intro "isn't nearly as cool as our opening shot"), FB-1214
  (babies "sized down versions", people "extremely generic"; "Our approach is to get the most visually impressive"), FB-1215 ("Our art
  direction is a mess"), FB-1223 (the parry tutorial "so half assed"), FB-1224 (the club "50 times more creative"), FB-1226 ("Everyone is
  shades"), FB-1233 (trailer v5).
- Causes: (1) FINISH.md defined finished as coverage ("the story plays from New Game to The End"); gates asked "works, reads, no
  soft-lock", never "as impressive as the opening shot". (2) Gates stood in for the user's eyes and missed taste. (3) Built faster than
  the user plays (ten FEEDBACK rows "built, to test", 82 TO_TEST sections). (4) Design calls unresearched (townsfolk colour, dance styles,
  Earth's rings, movement gating), all overturned. (5) 16-18 lanes: queue fights, coordination docs, HQ's relays.
- Docs: about 2.1 MB (FEEDBACK 531 KB, RESEARCH 430 KB, GDD 197 KB, TO_TEST 102 KB, BOARD 98 KB, FINISH 52 KB). Tooling that reads them:
  TO_TEST -> dev/tools/news.mjs -> js/news.js -> js/whatsnew.js (the in-game "what's new", the user sees it); safe-commit and check.mjs
  guard TO_TEST, FEEDBACK, BOARD, QUESTIONS; digest.mjs reads BOARD and QUESTIONS; feedback.mjs, refs.mjs read FEEDBACK/RESEARCH.

## HQ's proposed decisions (judge each: keep, change, or drop, with why and evidence)

- **D1, the bar.** "Finished" becomes: each place and beat at the standard of the title's opening shot and the Combat Gods films, at the
  play camera. HQ's gate for anything reaching the user: a frame beside the opening shot and a Combat Gods still, plus a full-speed
  capture watched with sound and checked against its claims (music, length, what's on screen).
- **D2, the order.** No new story beats. The first hour to the bar first, in the order the player meets it: the intro (FB-1213), the
  birth/babies and pencil look (FB-1214), the people (FB-1214, the cast), the places' look (FB-1215/1216: the lifted night is live; verify
  it reads), the parry teach (FB-1223, built), the Long Streets (FB-1172), the club (FB-1224). Then onward, chapter by chapter.
- **D3, lanes.** At most about six working at once. The pace: the week at 44% at 55 h of 168, about 51% left for 113 h (about 0.45%/h,
  roughly four lanes working continuously). Proposed working: prologue (intro, babies), cast (the people), art-style (the first hour's
  places to the bar), coop-a (the club), parry teach, and one QA lane that plays the first hour as the user does. Resting after their
  landings: townlife, places-lamps, seamless (FB-1217; the user's ask, is it first-hour critical?), music, body-cost, access, text-audit,
  anim-clips, qa-modes, story-wave.
- **D4, docs.** Keep: AGENTS.md (short), FEEDBACK.md (the user's words and a one-line verdict; reasoning goes in commits), PROJECT0.md and
  Storyboard.md (canon), GDD.md (settled rules and approvals), BOARD.md (the frozen card list), git log. Cut (moved to docs/archive/, so
  revertible): FINISH.md's reviews to one paragraph; TO_TEST.md to a "Play this week" of at most ten items (it feeds the in-game what's
  new: keep its format); QUESTIONS.md (ask in chat); RESEARCH.md only for references the user names; no lane briefs or plans for work the
  user hasn't decided; checks that police docs only where they prevent data loss. Conflicts: AGENTS §4 "Everything goes in git"
  ("Iam sick and tired of loosing my refrences", 2026-10-15) and §6.
- **D5, the user's play.** A weekly route of about 15 minutes; lanes polish what the user has judged before adding what they haven't.
- **D6, HQ's overhead.** Tech watch weekly; the pacing watch hourly only while lanes work; relay a lane's note only when it needs the user.

## What HQ needs back

Per decision: your verdict, what worries you (canon, approvals, rules 1-16, the user's words), what HQ hasn't considered, and the better
version. Identify the exact "opening shot" frame the user means (FB-1213; the title's opening) so the gate has a fixed reference. Name
anything here that is not revertible. Read-only; Haiku subagents at xhigh only if needed. Report to HQ in one message: a short verdict
list, then detail in dev/refs/lanes/2026-11-06-hq-think-reset-verdict.md.
