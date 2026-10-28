# PITCH: Arcade, the big one (CS-227), 2026-10-28

The user, 2026-10-07 (FB-431): "upto 6 co op people can join and everyone can use both Clyde and Vee and switch in realtime, absolute
mental chaose fun, dynamic difficulty, crazy fun terrain and constantly moving scenarios to be able to destroy new and bigger environment."

For HQ to pick. Numbers marked *measured* were measured on this machine today; the others are sourced at the end.

## 1. Where we start (measured)

- **The link is built for two.** `js/net.js` has one `Partner` (105 references outside net.js and bot.js, in ~30 files), messages that name
  people as `@P`/`@Q` ("me"/"you"), and one host that owns the enemies, the world and the score. A guest's blow on an enemy goes to the host;
  a host's enemy's blow at the guest goes to the guest to parry (`sk`/`sr`). That authority model holds for six; the naming does not.
- **What two players send** (*measured*, `dev/arcade-bw.mjs`, wave 5, 10 s, 3 enemies alive): each player's state 30 Hz ≈ **12.2 KB/s**
  (42 pose channels as JSON numbers, most of it); its effects and sounds ≈ **21.5 KB/s** (60 batches a second); the host's enemies 20 Hz ≈
  **5.4 KB/s** for 3 (≈ 1.8 KB/s per enemy). So a player is **~34 KB/s (~270 kbit/s) up**, the host ~40 KB/s plus 1.8 KB/s an enemy.
- **The other hero today** (CS-033, 433801de): the solo partner is a whole second copy of the game in a hidden frame, linked inside the page.
  It costs **119–168 MB** and **~0.6 ms a frame** on the iPhone simulator (46992ac7, dev/perf). V swaps you into it where it stands.
- **A hero's body** (*measured*): Vee **41 meshes, 46k triangles**; Clyde **95 meshes, 60k triangles**. The phone's whole arcade frame at
  wave 5 is **108–213 draw calls, 62–80k triangles** (dev/perf/2026-10-26-iphone15pro-sim.txt). An enemy adds ~25 draw calls.
- **The wave cap is 7 alive, not 8** (`js/game.js:407`, `Enemies.list.length < 7`).

## 2. The question under the ask: twelve heroes, or six that switch?

"Everyone can use both Clyde and Vee and switch in realtime" reads two ways:

1. **Twelve on the field:** every player's other hero fights beside them on autopilot, V swaps into it (pillar 9's solo rule, at six).
2. **Six that switch:** each player is one body, and V turns it into the other hero where it stands, live, mid-fight.

My read: **(2) is what he asked for, (1) is what the code makes easy to over-build.** Six humans are already "together" (pillar 9 exists
because solo has nobody else); six bots on top add noise, not chaos the players make, and they cost the most of anything here:

| | Six that switch | Twelve on the field |
|---|---|---|
| Bodies drawn | 6 heroes: 3×41 + 3×95 ≈ **408 meshes, ~320k tris** | 12: **~816 meshes, ~640k tris** |
| Against today's phone frame (≤213 calls, ≤80k tris) | ~2–4× the calls before LOD | ~4–8× before LOD |
| Memory per machine | +0 | +119–168 MB (your own other hero's frame) |
| Link | 6 streams | 12 streams (each other hero is one more player to relay) |
| Readability | six silhouettes, each a person | twelve, half of them nobody |

**Recommendation:** in three or more, V is an **instant switch in place** (your body becomes the other hero, health, streak and gun per
hero kept as today's swap does, a short flash and the new hero's own sound; the camera untouched, rule 5). Two players keep today's
model (each with their partner on V, if HQ wants that in co-op too); solo keeps CS-033 as built. A "tag-team" flourish worth having: a
switch inside a parry's window carries the parry (the new hero finishes it), so switching is a read, not a menu.

## 3. Topology for six (the network)

Sourced: full mesh is called practical for roughly 4–10 peers depending on traffic (the figures are mostly for video; nobody publishes a
data-channel game benchmark); roughly **20% of WebRTC sessions need a TURN relay** (callstats.io 2015–16, repeated by vendors since; old);
the free PeerJS cloud is signalling only and fine for prototypes, its TURN is "free" with no stated limits; UK median fixed **upload
≈ 45 Mbit/s** (Ookla 2025) but providers' medians run **10–37 Mbit/s**, and **mobile upload ≈ 8 Mbit/s**.

- **Star, the host relays (today's model, N guests).** The host has 5 links; each guest has 1. Raw host upload at today's encoding:
  each guest needs the other 5 players' 34 KB/s plus the enemies, ≈ 5 × (170 + 20) ≈ **950 KB/s ≈ 7.6 Mbit/s**: fine on most home
  fibre, too much for a phone host on mobile data, marginal on a 10 Mbit/s line. With an encoding pass (pose channels as 16-bit binary:
  ~84 B instead of ~250 B; effects culled by distance, as `replay` already fades them past 12 m) it should fall to **~2–3 Mbit/s**
  (to be measured, not promised). One connection per guest means **one** chance to need TURN per guest, not five. The host's machine is
  the authority already; nothing about who decides a hit changes.
- **Mesh for players, host for the world.** Each player sends its state to the 5 others (34 KB/s × 5 ≈ 1.4 Mbit/s up each, fine), the host
  still owns the enemies. But **15 links** must all connect: at ~20% needing TURN per link, almost every six-player room has several
  relayed pairs, and one pair that fails leaves two players invisible to each other while both see everyone else. Every message that names
  "the partner" has to learn which one, on every pair. More code, more failure shapes, for upload most homes already have.
- **A server** (an authoritative or relay server on Vercel/elsewhere): Vercel does not host long-lived sockets; a game server is a new
  service to run and pay for. Not for this card.

**Recommendation: star.** The host should be a desktop (the lobby says so, it does not forbid a phone). A host migration is not worth it
yet: when the host leaves, the room ends, as today.

## 4. Waves for six

Rules (one difficulty, §5): the **reads never change** (telegraphs, glints, timings, damage per blow); **how many, how often and how
tough the big ones are** follow the room.

- **Alive at once:** 7 + 2 per extra player, **cap 15** at six (17 is the arithmetic; 15 is what a phone can draw with LOD, §6).
- **The queue:** a wave's count × (1 + 0.5 per extra player): 3.5× at six, spread over more spawn points around the arena so six players
  are not all on one cluster.
- **Ordinary enemies:** their own health unchanged (a cut is a cut). **Elites and bosses:** health × (1 + 0.6 per extra player), posture
  likewise; a boss's phase count unchanged (`js/boss.js`'s phases read the same).
- **Pressure on people, not on the crowd:** the target rule spreads attackers so no player has more than 3 on them at once (today's
  `nearestHero` becomes "nearest under its share").
- **CS-191's cast:** the named kinds come as their builds land (Hal the template, FB-1085); a wave's twist picks kinds by tag, so new kinds
  join without a new wave table. Each new kind costs draw calls; the phone budget (§6) counts kinds, not only bodies.
- **Score:** shared, as now; In Step and merged Counters generalise to "any two within the window", and a **chain of three or more** in
  step is its own bigger beat (the pink thread through all of them).

## 5. "Dynamic difficulty" against pillar 7

Pillar 7 is "One difficulty ... no difficulty levels, no assist mode". The proposed line for GDD §0 (to replace the PROPOSED note):

> **7. One difficulty.** ... The arcade scales to who is in the fight and how it is going, never by a choice: more players bring more
> enemies and tougher big ones, and a director paces the waves (a lull after the room nearly falls, a surge when it is cruising). The
> scaling changes how many and how often, never how a blow reads, how fast it comes or how much it hurts: what you learned against one
> enemy holds against twenty. No setting, no rubber band on skill.

The director (Left 4 Dead's idea, applied lightly): an intensity number from the room's health lost, downs and parries in the last 20 s;
above a line the queue pauses (a "relax" of 4–8 s), below it the next spawns come sooner. It only ever moves the queue's clock and the
alive cap within its range. In co-op there is no slow motion (rule 4) and none is added.

## 6. The phone with six (or twelve) heroes

- Today a phone draws the whole arcade in 108–213 calls. **Six heroes at full detail add ~400 meshes**: that is the whole budget twice over.
- **The fix is a far body:** beyond ~10 m (and always for heroes off-screen-edge), a hero drawn as **one merged mesh per material**
  (BufferGeometryUtils-style merge of its static parts, skinned by the same rig channels at a lower rate), **3–5 draw calls, ~8k tris**.
  Near heroes (yours and the one or two closest) stay full. Same for enemies past ~15 m once the cap is 15.
- **Twelve heroes** would also add the other hero's frame (+119–168 MB, +0.6 ms) on every phone; with six that switch, nothing.
- **Effects:** a remote player's effects past 20 m are skipped on a phone (sounds already fade); the impact system's marks keep their cap.
- Measured target before it ships: `dev/scenarios/perf-wave5.js` with six heroes, iPhone simulator, p95 within today's (16.9 ms at 60).

## 7. The options, with their costs

**A. Six that switch, star (recommended).** Players become a list (`Partners`, keyed by a seat 1–6) on the host's relay; messages carry
seats instead of `@P`/`@Q`; V switches in place in 3+; waves and director as §4–5; far bodies for the phone. *Cost:* the Partner
refactor touches net.js and ~30 files' 105 references (mechanical, but every co-op script must still pass); the relay and seats; the
far body (new, in the renderer's lane); the waves (arcade.js, game.js). *Risk:* the host's upload, measured after the encoding pass.

**B. Twelve on the field, star.** A, plus every player's other hero on autopilot as today's solo partner, riding its owner's link (one more
seat each). *Cost:* A plus 6 more streams, +119–168 MB on every machine, the phone's budget doubled; the six bots also need a "stay out of
the humans' way" brain. *Worth it only* if HQ reads FB-431 as pillar 9 at six.

**C. Four first, then six.** A capped at four players (8 heroes would fit two players' partners), the link's seats built for six from the
start; six opened once the phone measures fine. *Cost:* A's, staged; nothing thrown away.

**My recommendation: A, landed as C's steps.** Each step on localhost behind `Settings → Arcade for six` (off by default; DEV_HOST), each
with a co-op script over real links like `dev/town-coop.mjs` (headless pages joined by WebRTC on this machine, no STUN):

1. **Seats** (net.js, small): the host accepts N guests, each a seat; `@P`/`@Q` become seats; `Partner` stays as seat 1's alias so the
   two-player game is byte-identical (the check's co-op set must pass unchanged). Script: three pages join, each sees the other two move.
2. **The relay and the encoding pass**: player states and effects forwarded by the host, poses binary, effects culled by distance;
   `dev/arcade-bw.mjs` measures again. Script: three players, wave 5, every enemy's health equal on all three.
3. **Hits and parries for N**: strikes at any seat, revives by any seat, In Step and merged Counters for any two (or three). Script: a host
   enemy's blow parried on seat 3; seat 2 revives seat 3.
4. **V in place** for 3+ (bot.js's swap kept for solo and two). Script: seat 2 switches mid-wave, all three see Clyde where Vee stood.
5. **Waves and the director** (arcade.js, game.js) and the GDD §0 line. Script: alive count and queue scale with seats; the reads unchanged.
6. **The far body** for the phone, then the six-seat run in the simulator. Then six seats open.

Done when (the card's): the picked option plays with at least three players over real links on localhost, gated by HQ, in TO TEST.

## Not checked

- The encoding pass's real saving (an estimate from the message shape).
- A real six-player room over the internet (only this machine's links; TURN not exercised).
- Safari's behaviour with five data-channel links on one host (the host is meant to be a desktop).
- "Crazy fun terrain and constantly moving scenarios" (the destructible, moving arenas of FB-431): out of this pitch, it is CS-239's last
  item and the arcade's arenas; noted for after the seats work.

## Sources

- Mesh vs SFU limits: [dev.to, mesh/MCU/SFU](https://dev.to/devalexiou/the-multiple-faces-of-webrtc-n-peer-calling-mesh-mcu-and-sfu-39dg),
  [Ant Media, WebRTC topologies](https://antmedia.io/webrtc-network-topology/), [peer_rtc (star with host migration)](https://pub.dev/packages/peer_rtc)
- TURN share: [fippo, "So I read that 20% of WebRTC calls fail"](https://medium.com/@fippo/67b185e49765),
  [No Jitter, Know Where to TURN](https://www.nojitter.com/know-where-turn-when-deploying-webrtc),
  [discuss-webrtc thread](https://groups.google.com/g/discuss-webrtc/c/5d_EJwM6iJM)
- PeerJS cloud: [PeerServer](https://peerjs.com/peerserver.html), [PeerJS FAQ](https://peerjs.com/client/faq), [peerjs issue 671](https://www.github.com/peers/peerjs/issues/671)
- Upload speeds: [ISPreview H2 2025](https://www.ispreview.co.uk/index.php/2025/12/the-h2-2025-top-fastest-uk-mobile-and-home-broadband-isps.html),
  [ISPreview, UK vs the world 2025](https://www.ispreview.co.uk/index.php/2025/12/2025-vs-2024-uk-broadband-and-mobile-speeds-vs-the-world),
  [Advanced Television, mobile medians](https://www.advanced-television.com/2025/12/17/data-uk-median-mobile-download-speed-up-15-yoy/)
- The director: Left 4 Dead's AI Director (Valve, Booth, "The AI Systems of Left 4 Dead", 2009), applied lightly.
