# The first hour in co-op, New Game to Chapter 5's 18:17 card (2026-11-03)

HQ's ask: "Re-run the co-op first hour from New Game, then Day 3 through Chapter 5's road to the 18:17 card, on current main (the hook fix
b77ab34c, the place stamp 04fbdcf7). Report stalls with both players' snapshots; fix your harness, route game faults to HQ."

Run on main exactly: 16015e0d exported with `git archive` (the other lanes' uncommitted js/chapter5.js, js/town.js and the rest left out),
with only this lane's dev/playthrough.js and dev/playthrough-coop.mjs copied in.

**The route now goes on past the port** (dev/playthrough.js `port()`, `road()`; `--arg from=port` starts at the 10:30 save): up to Rafe
(12:14), the talk to 12:17, the fight, the tickets (Vee's HOLD F; the guest's Vee in co-op when the host is Clyde), the four lines, the
gates and the plan (13:00), both at the gates; the line at 15:00, down the road through 16:30 and 18:10 (a woken one fought), and the
18:17 card where main's story stops.

## The runs

- **Solo, from the port** (`port_solo_to_1817.log`): 10:30 to the 18:17 card in 198 game seconds; 0 failed waits, 0 errors; Rafe 18.4 s,
  26 HP; the walk down the road's middle woke 8 of 519 (a fight of 41 s, 118 HP). `solo_1500_card.png`, `solo_1817_card.png`.
- **Co-op, New Game to the 18:17 card** (`firsthour_coop_to_1817.log`, `node dev/playthrough-coop.mjs --shots 0`): both machines reach the
  card, 2245 game seconds, 44 minutes of wall time on the 4090; 0 errors on either, 0 deaths (3 downs), 11 rings by 08:00, restores 37 of
  40 into play (the 3 home saves restore into their cutscene, as on 2026-11-02).
- **Co-op, from the port, after the fix below** (`port_coop_to_1817_guestfix.log`): 0 failed waits, 0 errors, 8 of 8 restores into play;
  16:30 and 18:10 at their checkpoints on both machines. The guest's machine didn't show the 18:17 card this run (it did in the New Game run).

## Stalls and faults

- **15:00 to 18:10 in half a second on the line, both machines (the harness's):** the guest is sent to the port's gates (`guestAt`); one
  step after the change of place it still held that spot, so it stood at (1, -53) on the line, past both legs' checkpoints. A sent spot
  now applies only in the place it was sent for (dev/playthrough-coop.mjs); confirmed by the run from the port.
- **The empty rounds after the card (the harness's):** "as far as it is built" looked for something after the route's end, four rounds,
  nine failed waits. A route that ends at the story's card now ends there.
- **The club's wall at 00:18, seen once:** right after the host was down 14.9 s in the police wave, the bot stuck walking to the glass,
  (-0.3, -17.1) to (-0.4, -31.6), 41 s, then the route teleported; the wall opened and both went on. It passed on 2026-11-02; no snapshot
  of the guest (a walk's stuck isn't a stall record yet).
- **The cycle at 00:52 waited 20 s** ("the flight: on the bike": host Vee (-7.1, 8, 12.4), guest Clyde (-6.1, 8, 8.8), both free, nothing
  offered); 3 s later "The door waits for you both" and it rode. The guest's keep-up only closes past 6 m.
- **The roof's fight** left one standing after 30 s and was cut down, as on 2026-11-02 (the bot).

**For HQ (the game's, from the frames):** a move's chip shows over place cards ("HOLD Q · CHOOSE AN ABILITY" over 18:17 and 18:10,
"X · GRAPPLE" over 15:00, "HOLD L.Shift · SPRINT" over the port's 12:14 and 13:00): Teach.quiet covers a composed shot and a line, not a card.

`sum.mjs` summarises any of the logs: `node sum.mjs <log>`.
