# The playthrough and tooling lane, 2026-11-03: the handoff

Run on Claude Work (Opus 5.5) for HQ ("Counterstance HQ (PC)"), stopped at 76% of the account's week (the cap 80%).

## What landed (main, in order)

| Hash | What |
|---|---|
| 749d20cc | The playthrough past the port: Rafe, the tickets, the gates, the line's road; co-op from New Game to Chapter 5's end on both machines |
| b44af0a8 | Vision spike: `dev/tools/vision-screen.mjs` (Qwen3-VL 4B on Ollama, per-user install; blanks by pixels, a chip over a card) |
| 12ba0fae | The route through 18:17's turn to 00:16; the guest walks up to a story card; `--cards` on the co-op runner |
| d706664a | Sound spike: `dev/tools/sound-rate.mjs` + `clap-embed.py` (CLAP likeness, EBU R128 loudness and trim) |
| 131cb78c | Chapter 6, the last dance (`js/chapter6.js`) |
| 6ebc7162 | Chapter 7, the oath, to the silence (`js/chapter7.js`; `Oath.mode` in `js/oath.js`); Chapter 6's exit shut; enemy smears returned on quiet removal |
| 2bce8703 | The 00:16 → 00:17 handoff with the sit's camera let go; the chapel's flash-hold comment; `dev/scenarios/cast-flash.js` |

Evidence and notes: `dev/refs/playthrough/2026-11-03-pc/README.md`, `dev/refs/tooling/2026-11-03-{vision,sound}/README.md`, the eye
sheets `dev/refs/eye/2026-11-03_cs030_ch6*.jpg`, `_ch7*.{jpg,png}`, `_seam_0016_0017.jpg`, `_castflash_*.png`.

## Open

- **The mass's cost, re-measured quiet.** Chapter 7's town at the breaks (`CH7.MASS`, cut from 300 to 180). In the slot at 80-88% CPU:
  the fight ~26 ms, the mass +5 to 7 ms at 300 (HQ's budget +4, the road's). Re-measure at 180 when the machine is quiet:
  `node dev/tools/slot.mjs -- node dev/tools/run.mjs dev/scenarios/ch7-run.js --size 1280x720 --arg measure=1` (info.msWith /
  msWithout / msSquare). Then one frame from inside looking out through the west break, for the record (HQ asked).
- **Co-op A or C, the user's pick** (HQ asked them): one constant, `CH6.COOP` in `js/chapter6.js`, covers both chapters. 'C' (default):
  Clyde's player beside her, unseen. 'A': Chapter 6, his presses slow the strings and the last hug melts only while his player holds F;
  Chapter 7, his attack press picks whom his body throws itself at.
- **Codex's four clips** (HQ's mailbox requests HQ-2026-11-03-001/002), their hooks ready: `Chapter6.pose.{her, him, melt, asleep}`
  (each `(body, out) → out`, null = the placeholder), `Chapter6.guarding()` for her open-arms guard (`Chapter6.pose.guard`),
  `Chapter7.pose.{corpse, walk}`. When the embrace lands: "her lowering him" as one more held beat before Chapter 6's side shot (HQ).
  A rise-and-wheel from the bench at the 00:17 handoff also wants a pose.
- **For the story lane** (reported): a load at the 00:16 save keeps Chapter 5's place card up through the sit.
- **Seen once, re-check next time a run passes it:** the club's glass at 00:18 (the bot stuck 41 s after a down, 2026-11-03 morning).

## How to run the routes

- Solo: `node dev/tools/run.mjs dev/scenarios/playthrough.js --size 1280x720 [--arg from=day3|port|sit|ch6|ch7] [--arg hero=clyde]`
- Co-op: `node dev/tools/slot.mjs -- node dev/playthrough-coop.mjs --shots 0 [--from day3|port|sit|ch6|ch7] [--cards]` (nothing is
  drawn in co-op: frames come from the solo runs). `--cards`: both machines' state whenever a story card shows.
- From New Game the route goes through Day 3, the port, the line, the turn, the sit, Chapters 6 and 7, to 01:02.
- Summaries: `node dev/refs/playthrough/2026-11-03-pc/sum.mjs <log>`.
- Chapters alone: `dev/scenarios/ch6-run.js`, `ch7-run.js` (frames, `--arg measure=1`), `ch6-asleep.js`; checks 'the last dance at
  00:17 (CS-030)', 'the oath in the chapel (CS-030)'.
- Run on main exactly: `git archive HEAD | tar -x -C <dir>`, junction `node_modules`, copy in only your own changed files.
- The PC's tools: Ollama per-user (`%LOCALAPPDATA%/Programs/Ollama`, `qwen3-vl:4b-instruct`, `:8b-instruct`); the CLAP venv
  `~/.venvs/clap` (Python 3.12, torch cu128, transformers 5).
