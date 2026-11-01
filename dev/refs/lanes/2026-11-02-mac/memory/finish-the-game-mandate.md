---
name: finish-the-game-mandate
description: "Since 2026-10-25 HQ has full authority to finish the game A to Z: every 'continue' means keep finishing it; HQ makes all decisions; new sessions run Opus 5.5 at medium effort; the user looks in when they can"
metadata:
  node_type: memory
  type: user
  originSessionId: 85328b90-4d46-47ae-8715-6b86dcc0112e
  modified: 2026-10-25T19:31:15.347Z
---

The user, 2026-10-25: "I havent had the time to really work on the game at all lately... just try to finish it, finish the game, every
continue from now on is for you to continue finishing the game. And make sure you use opus 5.5 on medium whenever you initiate a new
thread. Fable at max especially is grinding away at my usage. I'll take a look whenever I can but as of now, you are allowed to make
all decisions and attempt completing the game. A to Z. best of luck, I trust you and have full faith that all my input so far will help
you create something truly special."

**Why:** they are out of time; the project only moves if HQ decides as they would, from everything they said (the memories, the
FEEDBACK ledger, BOARD §5's approvals and §6's rejections, the Combat Gods films, PROJECT0's canon).

**How to apply:** (1) a bare "continue" means: pick up the finish plan (docs/FINISH.md) and move the next piece. (2) HQ decides every
pick the user left open, writes the decision in FEEDBACK with the reasoning, and keeps the losing option gone (AGENTS §4 cleanup);
anything the user approved stays untouched (rule 12). (3) Every new session: `model: "claude-opus-5-5"`, `effort: "medium"`; HQ's own
tool use stays lean (the user minds usage). (4) HQ still gates every landing with its own eyes (hq-close.js, the sheets) before it
counts as done, and promotes to production only what it would ship. (5) When the user looks in, a handful of lines: what is finished,
what they can play, what HQ decided for them. Related: [[hq-session]], [[hq-reviews-every-view]], [[plan-and-multi-agent]].

2026-10-27: Fable's weekly limit ran out; the user switched HQ itself to Opus 5.5 at max effort ("to compensate"). New sessions
stay Opus 5.5 at medium.

2026-10-28, a further grant: "Beyond my ideas and visions, you have full creative liberties to make changes of any and all kind
or introduce whole new things or remove existing approved things, as long as you can deliver an impressive experience. Both visually,
feel, narrative, musical, sfx, fx etc work." HQ may change or replace approved things for a more impressive result: its own call,
with evidence, a FEEDBACK row (FB-1088), the old one kept in git; sessions never do it on their own (AGENTS rule 12's note).

2026-10-30, the user: "whys the new session at max effort". A session started with initiation "offer" takes no effort argument (the
brief's call allows only proposal_id, prompt and background), so it inherited HQ's max. **How to apply:** right after any start_session
returns, call set_session_effort(medium) on the new id; if its first turn is already running, stop it and send a one-line resume, since
the change applies only from its next turn. Prefer "user_asked" or "own_initiative" with effort "medium" set at the start.
