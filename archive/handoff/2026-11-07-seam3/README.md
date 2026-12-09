# Seam 3 (the club's vestibule), resting 2026-11-07

HQ, 2026-11-07: "rest em, we want to be careful with our usage" (the user). "Save seam 3's work, solo working with co-op still open, as a
patch in git (rule 15), with the logging runs' findings in its README."

**There is no patch: every line of seam 3 is on main** (647eb9a6; the New Game warm 0bc36316). Nothing of the seam lane is left on disk
(town, campaign, streamer, net, story, descent, seam-coop.mjs, seam-walk.js, seam-look.js, SEAMLESS.md all match HEAD). This note
is what the co-op logging runs found, so the next pass starts from it.

## Where it stands

- **Solo:** walked and checked (`dev/scenarios/seam-walk.js`, the check "the club's vestibule walked"). No fade, 00:16 at the door,
  carried by (0, 305.65), the stand-in beside you.
- **Co-op, drawing off** (`node dev/seam-coop.mjs`, two browsers on a local link): every step passes (run 9, 2026-11-07 07:59).
  The host alone past the landmark stays, the guest walks in and both go through, both are carried, there's no fade and each sees the other.
- **Co-op, drawn: done 2026-11-08** (the next pass's commit: the harness drew on SwiftShader, now the real GPU; two bugs found and fixed, the swap's frame 32.7 / 39.9 ms). Was: With `--render` the harness starves the link: the guest's `campaignEnter` never arrives. That's a harness
  limit, not proven in the game. The next step is a drawn run through `dev/tools/slot.mjs` on a quiet machine, or two real
  browsers.
- **The swap's frame:** 221 ms on the host and 205 ms on the guest, both CPU only with drawing off. Solo drawn it's about 210-220 ms.
  The cause is the club's 12 dancers built on first sight. `Cast.warm` is on main now (283b3e2f): wiring it into the club's
  build-ahead (`Streamer`) is the first job on waking (HQ's order: the dancers, then seam 3's co-op).

## What the logging runs found (the logs are kept in `~/.cs-seamless/coop1-9.log` on the PC)

| Run | What broke | What fixed it |
|---|---|---|
| 1-3 | `Campaign.along(null)` threw once the host was in the club: the club's def has no `seamOut` | The harness reads the street's seam (`TownArt.seamA`) before the walk |
| 4-7 | The host went through and the guest stayed on the street: its clock froze at 87116, and its log shows only ping, pong and fx (no `campaignEnter 'club'`). In run 7 the host sent the street's `campaignEnter` twice | By run 8 the guest received `campaignEnter 'club'` with the seam's shift (the exact change between runs 7 and 8 isn't in the logs; see 647eb9a6's net.js and campaign.js) |
| 8 | Both went through, but `carried` was false: the guest was 10 m past where the offset puts it, (−1.41, 53.76) | The guest's `campaignEnter` carries the seam, so the guest is carried by the same offset (647eb9a6, net.js) |
| 9 | All pass; the swap's frame ~220 ms on each | (Cast.warm, above) |

Frame times in runs 4-7 (worst 0.4-1.9 s) were taken under other lanes' landings, not the seam.

## Still open, not this lane's or not yet looked at

- One pink pool on the vestibule's wall, seen only from the street's side.
- `exits-coop`'s softLines fails on HEAD as well (not seam 3).
- The New Game co-op run: one guest frame of 408.8 ms (frame 56) with nothing compiled or uploaded. Likely `Prologue.joinAt` stepping the
  guest's scene to the host's clock in one go. Not confirmed.
- Seam 1 (wedding → Chapel Square, a hand-over in place) and seam 2 (bring HQ the draw-cost numbers before the gatehouse is chosen):
  not started.
