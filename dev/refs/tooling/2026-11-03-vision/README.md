# A local vision model pre-screening frames (spike, 2026-11-03)

HQ's ask (the playthrough lane): "a local vision model pre-screening screenshots ... flags blank frames, missing bodies, HUD over a composed
shot, text off-screen in a sheet, run against dev/refs/eye/ sheets HQ already judged; report its hits and misses" (RESEARCH.md, "Tooling for
the PC": spike). The tool: `dev/tools/vision-screen.mjs`.

**Set up on the PC:** Ollama 0.40.13 (`winget install Ollama.Ollama --scope user`: per-user, no admin prompt), `qwen3-vl:4b-instruct` (3.3 GB)
and `qwen3-vl:8b-instruct` (6.2 GB) on the RTX 4090. The plain `qwen3-vl:8b`/`:4b` tags are the thinking models: they think past
`think:false`, answering nothing in 50 s a tile; removed.

**How it works:** pixels first (ImageMagick, free), then the model, per tile (a sheet's panels: `--tiles CxR --top --label`, or solved from our
montages' layout: a 38 px title band, rows of 20 px captions over 16:9 frames). The model is asked for parts (a title card? a close-up? a
prompt chip? a reticle? text cut? bodies? a framed empty spot?) and "HUD over a shot" is combined in code (a chip or reticle over a card or a
close-up): asked the fault directly, it flagged every ordinary prompt in play. About 1.1 to 1.4 s a frame.

## Hits and misses

**HUD over a shot, 18 single frames of the port and the line** (dev/shots of the playthrough lane's solo run on 16015e0d,
`frames_montage.jpg`, in file order; truth by eye):

| | true faults (6: a prompt chip over a place card) | false alarms | correct passes |
|---|---|---|---|
| 4b-instruct (the default) | 6 of 6 | 1 (the line's QUARANTINE / CHECKPOINT sign read as a title card) | 10 |
| 8b-instruct | 6 of 6 | 6 (the port's departures board read as a card, five restores; the sign) | 5 |

One frame is ambiguous (Rafe at 12:17, "L.Click · ATTACK" over his face shot's last moment): neither model called it a close-up.

**The sheets HQ judged** (8b-instruct, the grid given): `2026-11-02_cs030_road.jpg` (6x2): 2 hits (16:30's card with Vee's "M.Click · LOCK
ON" and Clyde's reticle and "L.Click · FIRE"), 1 miss (Clyde's reticle under the 18:10 card), 9 correct. `2026-11-02_cs030_1300.jpg` (5x2):
2 hits (the 15:00 card with "X · GRAPPLE" / "X · MEATHOOK"), about 5 false alarms (subtitles read as chips; the doorway's lit "THE
QUARANTINE LINE" sign read as a card).

**Blank frames** (synthetic, `ev_synth.json`): the pixel test caught a black frame and a black world under a HUD chip ("? · MOVES"), and
passed a dark frame with one amber point and a white line and an ordinary play frame. The model missed the black world under the chip
(it saw the chip). Pixels decide blanks.

**Missing bodies and text cut off:** not measured. No judged sheet has a real missing body (Rafe's "black silhouette" seated was a
lighting fault, not an absence), and on sheets cut at the wrong grid the model called a panel's own edge "text cut off" and an empty crop
"missing body" (the first run, before the layout solver: dozens of false flags). On whole frames it made one text-cut call (Rafe at
12:17, the departures board running off the top: true, but the board is meant to).

## What it is good for

Triage of a run's frames before anyone looks: blanks (pixels, reliable) and a chip over a card (4b: 6 of 6, 1 false alarm in 18). Not for
missing bodies or cut text yet, and not for anything about feel or look; HQ's eye stays the gate. Signs in the world (the departures board,
the checkpoint arch) are its main confusion: a card's black band and its red rules could be checked in pixels instead.

**A finding for HQ from the frames themselves:** a move's chip shows over place cards (the 12:14 and 13:00 port cards, 15:00, 18:10, 18:17;
16:30 and 18:10 on the road sheet with the reticle): `Teach.quiet` is quiet over a composed shot (`Cam.cine.menu`) and while a line is up, not
while a place card holds.
