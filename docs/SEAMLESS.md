# Seamless Tombaugh: one connected route, no fades (a plan, 2026-11-04)

**Asked:** the user, 2026-11-04 (FB-1217): "Iam not a fan of fading in and out of places, it should all be one connected seemless
experience, not open world, but seemless." HQ: plan first, build nothing. This is the architecture lane's plan. Nothing here is built
except two measuring probes (`dev/scenarios/place-change.js`, `dev/scenarios/place-build-parts.js`).

## 1. The short version

- **What I recommend:** a **linear chain of places joined by seams**, the way Half-Life 2 joins its maps (a landmark the two maps share,
  and the same connector geometry built into both), with God of War 2018's rule on top: the camera never leaves the player and there's
  never a black frame. At most three places are resident at once (the last, the current, the next), each built **ahead of time, a few
  milliseconds a frame**. At the seam's landmark the world **rebases**: the next place becomes the origin, so every scene file keeps its
  place-local coordinates unchanged.
- **Two kinds of seam:** an **airlock** (a door, a lift, a tunnel's bend: at the moment of the swap nothing of the old place is in view)
  and an **open seam** (a street running into a square: both places are drawn at once). Airlocks come first. They are about a quarter of
  the work and cover more than half the route.
- **Fix first, whatever we decide** (live problems the probe found):
  1. **Entering Chapter 5 freezes the game for 9 to 15 s.** The Road's crowd is 519 townsfolk figures built in one frame
     (`Road.stand`, js/chapter5.js, about 17 to 29 ms each). The user will see this as a frozen black screen.
  2. **60 to 75% of every big place's build is one pass:** the look's seam bits (`TownLook.hide`, js/town.js, run once per node at
     instancing). Each node walks every neighbour within nine 8 m cells (up to 363 a cell), about 10 million callbacks on the Long Streets.
     Hashing faces by their top height makes it linear. The Long Streets' build drops from about 620 ms to an estimated 170 ms.
- **Stage 0, 2026-11-04 (HQ: "Go, in your stage order"):** the seam bits are one hashed pass (`TownLook.seams`, identical bits on
  every place: `dev/scenarios/seams-same.js`). Builds dropped from 270-620 ms to 70-300 ms; the Long Streets from 623 to about 250. The
  cast lane caches `CastFigure.build0` per look, and the first frames dropped with it (the Line 8,670 to about 510 ms). The Road's far
  crowd is still pinned one look a frame (about 40 frames of 150 ms): the cast lane has the numbers. Landed as 2eef91c5; the cast lane's
  cache was still queued, not on main, on 2026-11-05.
- **Stage 1a, 2026-11-05: the next place built ahead.** `js/streamer.js` runs the story's next place's build (`TownArt.steps`, the old
  build cut into resumable steps) in its own set of World/TownArt/TownStructure state for 2 ms a frame, swapping the place you're in
  back after each slice. The hop takes it ready. On the PC (1280×720, warm), the hop went from the whole build (25 to 340 ms) to 2 to 85
  ms (the people and light made on arrival, `TownArt.finish`). The building costs 5 to 60 frames, and every place built ahead matches a
  direct build field for field (`dev/scenarios/stream-same.js`, the check `streamed place`). Today's fade still covers the hop.
  **Not yet:** the worst single step is the Long Streets' own builder (22 to 40 ms, wrapped by town life) and the sign atlas (9 to 19
  ms), so a frame near the Long Streets still reaches 25 to 50 ms once. The first frame after the hop is still the people's bodies
  built on first sight (the club 12 bodies, 220 ms; the Line 519, 925 ms): stage 1b warms their looks ahead with the cast lane's cache.
- **What the user decided** (HQ, 2026-11-04, the finish mandate, answering §9): walk the skipped places, kept short with cut-throughs.
  Hour jumps get the chapter card's own style as you enter the connector, plus the light's time-lapse in place. Co-op uses the door both
  push at airlocks. At open seams there's a soft hold: the one ahead can't cross until the partner is within 25 m; a partner more than
  60 m behind is moved to the landmark. The connectors' kit: places lane, patch 93212202.
  **Refined** (HQ from the thinking room's review, 2026-11-04, KEEP): each passage through a skipped place carries one small scene of
  the town at that hour, not only a walk. For an in-place hour jump, the place's light is already at the new hour when you arrive. In
  co-op the airlock door opens when both of you are inside, with no prompt and no hold (the user on HOLD prompts for zones, FB-1170);
  the open seam keeps the 25 m rule, shown only by the partner's marker, with no text. The club's vestibule carries the clock from 00:12
  to 00:16, so the door has no jump, with one solo stand-in all night (if it must swap, in the vestibule's blind leg). Day 1's walk to
  the club is nearly empty. The connectors reshaped (577ca5b0, `handoff/2026-11-04-connectors/`): the same interface plus `path`, the
  way through; outs at the A exit's yaw 0: vestibule (0, −14), alley (9, −21), garage (0, −10), lane (4.8, −19), tunnel (−20.49,
  −8.49), braces (0, −18), gates (0, −16), all heading −z; the tunnel's collision includes plain `World.box` columns with no node (they
  go with the place's boxes); its gate is latent and open, turned on with `TownStructure.show`.
- **What the user must decide** (§9): whether places the story skips today are walked through as passages; how the hour-long time jumps
  read without a fade; and the co-op tether.

## 2. What the references actually do (sources)

- **God of War (2018):** one continuous shot, no camera cuts and no loading screens
  ([Wikipedia](https://en.wikipedia.org/wiki/God_of_War_(2018_video_game));
  [Push Square, 2018](https://www.pushsquare.com/news/2018/03/no_load_screens_no_camera_cuts_in_god_of_war_seemed_impossible_says_dev);
  [Game Developer](https://gamedeveloper.com/production/barlog-i-god-of-war-i-s-single-shot-camera-trick-was-a-tough-sell-for-devs)).
  The loads hide in tunnels, crawls and the realm-travel room (informal:
  [djcube](https://djcube.co.uk/games-of-the-generation-6-god-of-war/)). What we take from it: the camera never cuts, and a loading
  space is a physical space.
- **Uncharted 4:** seamless when played in order. Jumping between chapters loads for a long time
  ([Digital Foundry, via forum](https://vizioneck.com/forum/index.php?msg=160688)), and the cutscenes run in engine
  ([GameSpot](https://www.gamespot.com/articles/uncharted-4s-real-time-cutscenes-are-profound-dev-/1100-6438881)). Squeeze gaps act
  as valves: the old area unloads and the next starts loading only once you're through
  ([GamesRadar](https://www.gamesradar.com/final-fantasy-16-reignites-an-exhausting-debate-about-video-game-squeeze-holes)). What we
  take: only the route in play order has to be seamless. Continue and chapter select may load once.
- **Half-Life 2:** maps meet at an `info_landmark` both maps share, and the connector's geometry is built into both. "Include parts of one
  level inside the next" is what makes the change seamless. The two sides must line up in orientation, and the next map's trigger is
  disabled so you can't walk back ([Valve Developer Wiki, Level
  Transitions](https://developer.valvesoftware.com/wiki/Level_Transitions)). HL2 also shows chapter titles over live play. What we take:
  this is our airlock, and the landmark is our rebase point.

## 3. How places load today (read 2026-11-04)

- **One place in memory.** `World.load(def)` (js/world.js) drops the old group and calls `TownArt.build` (js/town.js). Everything is a
  singleton: `World.boxes`, `World.cells`, `World.area`, `World.floorY`, `TownStructure.nodes` and its 8 m grid, `TownArt.lights` (the
  32 sources the shader reads), `clocks`, `blinkers`, `TownHaze`, `TownFolk`, `Destruct`, plus scene globals like `TownArt.LINE`,
  `Roof.*` and `Strip`. Every place is centred on the origin, entered at `start` (+z) and left by `exit` (−z).
- **The change.** `Campaign.passage` (js/campaign.js, FB-1170): a quarter second in the exit's doorway (both players in co-op), then
  0.35 s to black, `use()` → `travel()` → `Campaign.start` → `enter`: `World.load`, `Game.begin(true)`, `Player.init` at the start,
  the camera reset, the place card (`Game.banner`), a checkpoint and a save. Then 0.6 s back from black. Story scenes jump on their own
  with `Campaign.start({place, stage: 5, clock})`: day2.js, story.js, roof.js, cycle.js, chapter4.js, chapter7.js. Nine files wrap
  `Campaign.start`, `enter` or `travel`.
- **Shaders are warm.** The launch burn (js/gfx.js `burn`) builds every place, so a warm change compiles 0 to 2 programs. Shader
  compilation is not the hitch. CPU build time and the scene's first frame are.
- **Co-op.** The host moves both players. The guest gets `campaignEnter` with the host's place stamp (`place@clock`, story.js), and
  `Partner.here` ignores a partner whose stamp differs. A late join enters the host's place at the host's clock (net.js `sendMode`).

## 4. What a place change costs today (measured on the PC, 2026-11-04)

The RTX 4090 at 1280×720, in the harness (`node dev/tools/run.mjs dev/scenarios/place-change.js --size 1280x720`). The story's route
hop by hop, programs warm. **Build** is `World.load`. **First frame** is the next game tick plus render, with `gl.finish`. A quiet frame
is **7.95 ms**. All of it is main-thread time, frozen under today's fade.

| # | Hop (story order) | Clock | Build ms | First frame ms | Nodes |
|---|---|---|---|---|---|
| 1 | prologue's wedding → Chapel Square | 23:57 | 353 | 124 | 14,264 |
| 2 | Chapel Square → the Long Streets | 00:00 | 623 | 360 | 29,977 |
| 3 | the Long Streets → the Club | 00:16 | 27 | 33 | 1,318 |
| 4 | the Club → Pod Row | 00:30 | 370 | 106 | 13,504 |
| 5 | Pod Row → Home (night, the oath) | | 29 | 99 | 1,979 |
| 6 | Home → Home, Day 2 morning | 06:02 | 0 (same place) | | |
| 7 | Home → the Scrapyard | 06:40 | 274 | 71 | 13,709 |
| 8 | the Scrapyard → Home (the garage) | 09:30 | 27 | 72 | 1,979 |
| 9 | Home → the Long Streets (the walk) | 12:17 | 578 | 346 | 29,977 |
| 10 | the Long Streets → the Lower Ring | 18:00 | 426 | 304 | 17,002 |
| 11 | the Lower Ring → Home (the clock) | 20:40 | 45 | 95 | 1,979 |
| 12 | Home → the Roof | 00:17 | 312 | 41 | 12,468 |
| 13 | the Roof → the Long Streets (the bike, reversed) | 00:52 | 562 | 277 | 29,977 |
| 14 | the Long Streets → Chapel Square (bike) | 00:56 | 373 | 115 | 14,264 |
| 15 | Chapel Square → the Lower Ring (bike) | 00:58 | 332 | 47 | 17,002 |
| 16 | the Lower Ring → the Outer Works | 01:40 | 24 | 32 | 2,067 |
| 17 | the Outer Works → the Strip | 03:00 | 418 | 279 | 18,780 |
| 18 | the Strip → the Strip (broadcast, wave, log) | 05:30 to 08:00 | 0 (same place) | 258 | |
| 19 | the Strip → the Spaceport | 08:30 | 41 | 50 | 2,348 |
| 20 | the Spaceport → the Quarantine Line (Ch5) | 15:00 | 315 | **8,670** | 18,284 |
| 21 | the Line → the Line (Ch6) | Day 4 00:17 | 0 (same place) | | |
| 22 | the Line → Chapel Square, late (Ch7) | Day 4 00:58 | 310 | 635 | 13,246 |

Cold (no burn), the first entry costs 3.0 s on its first frame (43 programs) and the Line 10.1 s. **Where a build goes**
(`place-build-parts.js` plus a self-time profile of the Long Streets): `TownStructure.near` called from `TownLook.hide` **~490 ms of
790**; `World.solidAt`/`groundAt` 77 (the furniture's flood fill); `TownStructure.add` 34; `TownFolk.build` 24; the rest small. The
foundations pass, instancing (`draw`), `World.index` and `lightFrame` are each under 7 ms. **The first frame's 100 to 360 ms in the big
places is not profiled yet** (scene entry, `TownFolk`, `TownShade`'s bake are the suspects). Profile it before Phase 2.

## 5. The route, pair by pair: how each would connect

The town plan (dev/maps/tombaugh-places.js) is kilometres wide: the club is 1.2 km from the chapel and the port 5 km. Walked to scale, it
would be an open world, which the user ruled out. So the route is **locally consistent**: each seam is believable from both sides, and the
district graph below keeps revisits facing the right way. Places never need one shared coordinate space, because only two or three are
resident and the landmark rebases.

**The district graph (proposed):** Chapel Square —north gate— the Long Streets —club door— the Club —service alley— Pod Row —roller
door— Home —back lane— the Scrapyard. Pod Row's corner also opens onto the Long Streets' club end (the Lanterns). Home's roof is Home,
upstairs. Chapel Square —east arch— the Lower Ring —service tunnel— the Outer Works —the braces— the Strip —the port road (bike)— the
Spaceport —the road south— the Quarantine Line —the barricade's end— Chapel Square.

| # | Seam | Kind | What you walk (the connector) | Notes |
|---|---|---|---|---|
| 1 | wedding → Chapel Square | none | the prologue already ends in the chapel | `World.load` already skips the same layout. Only `Campaign.enter`'s teleport and `Game.begin` must not run: hand over in place |
| 2 | Chapel Square → the Long Streets | **open** | the square's north gate, the street rising beyond it | the first open seam. A bend or rise past the gate keeps the 520 m street's far end out of view until it's built |
| 3 | the Long Streets → the Club | airlock | the club's door, a vestibule with a dogleg (coat check, the bouncer) | the street drops once the inner door shuts |
| 4 | the Club → Pod Row | airlock | the service exit, a back alley, **the corner** | Storyboard: "they turn a corner straight into a few friends". The corner is the seam |
| 5 | Pod Row → Home | airlock | the garage's roller door at the street's end | it's already the exit's look (`TownArt.exitGate`) |
| 6 | Home, night → morning | in place | the oath, sleep, the room's light rising | no load. A time-lapse of the room's light, not a fade (see 6.4) |
| 7 | Home → the Scrapyard | airlock | the garage's back lane to the yard's fence gap | a shortcut the map lacks: their sandbox backs onto the yard |
| 8 | the Scrapyard → Home | airlock | the same lane, back | 3 hours pass in the lane (the clock card, 6.4) |
| 9 | Home → the Long Streets | airlock + passage | out the roller door, **Pod Row as a passage**, the corner onto the street's club end | the walk scene starts at the club end (the route is reversed today too). Pod Row with no scene, about 30 s at a run: a §9 decision |
| 10 | the Long Streets → the Lower Ring | open + passage | the street's chapel end, **Chapel Square as a passage**, the east arch | 6 hours pass. A §9 decision, like 9 |
| 11 | the Lower Ring → Home | ride or passage | the long way home | needs a vehicle or a cut-through. A §9 decision |
| 12 | Home → the Roof | in place, upward | up through the torn roof | the roof is the same house, so it can be one place with two floors. Today it's two builds (312 ms) |
| 13 | the Roof → the Long Streets (bike) | **ride** | down to the bike, out along Pod Row onto the street, reversed | `Cycle`'s legs already run approach → chapel → ring. Streaming suits a ride best: the route is known, the speed even |
| 14 | the Long Streets → Chapel Square (bike) | open, at speed | the street's end, the gate | built while the street is ridden: 520 m at bike speed is 25 s or more |
| 15 | Chapel Square → the Lower Ring (bike) | open, at speed | the east arch, barricaded | as 14 |
| 16 | the Lower Ring → the Outer Works | airlock | the service tunnel between the containment braces | the place's own note: "Follow the service tunnel" |
| 17 | the Outer Works → the Strip | airlock | the braces open onto the promenade | 80 minutes pass in the tunnel (the card) |
| 18 | the Strip → the Strip (×3) | in place | the broadcast, the wave, the log | no load. Each re-entry's 258 ms first frame is the scene's own setup: slice it |
| 19 | the Strip → the Spaceport | **ride** | the port road (the bike, or the old road on foot) | 5.5 hours pass. The road is the ellipsis |
| 20 | the Spaceport → the Line | airlock + road | through the port's gates, the road south | **the crowd's 519 figures are built along the road, a few a frame**, or pooled (fix 1) |
| 21 | the Line, Ch5 → Ch6 | in place | the line at Day 4 00:17 | no load |
| 22 | the Line → Chapel Square, late | open | the barricade's far end opens on the square, the Heart above | the late chapel is a variant (`TownArt.variant`). It streams like any place |

Count: 22 hops. 5 in place (no load), 8 airlocks, 5 open seams, 3 rides (one overlapping), and 3 that walk a place the story skips today.

## 6. The design

### 6.1 A place becomes an instance

`Place = { def, variant, G, offset, nodes, grid, boxes, ramps, cells, area, floorY, lights, clocks, blinkers, haze, folk, mats,
textures, refs }`. The singletons become **the active place's** fields: `World.place` and `TownStructure.place`, plus a resident list.
Swapping the active place swaps references, so most code stays as written: everything reading `World.boxes` or `TownStructure.nodes`
reads the active place. The palette's materials are made **once**, not once a build (`TownArt.material`), with one shared source list
fed from every resident place's lights (they're world-space). Scene globals a builder leaves behind (`TownArt.LINE`, `Roof.panel`,
`Strip`) move under `place.refs` behind the same names.

### 6.2 The build runs as a job, sliced

- **The fix first:** the seam-bits pass becomes linear (a map keyed by top height and face line). The big builds drop to roughly 120 to
  250 ms of real work.
- **Sliced:** `TownArt.build` and the place builders become generators that yield in their loops (tiles, lamps, furniture, towers,
  signs). The `Streamer` runs `next()` while the frame's budget lasts. The default is **2 ms a frame**: a quiet frame is about 8 ms, and
  8.3 ms is a 120 Hz frame. Each slice runs with the building place's context swapped in and swapped back after. About 200 ms of build at
  2 ms a frame takes 100 frames, under a second of walking at 120 fps. The pure parts (instance matrices, seam bits, the furniture's flood
  grid) can go to a `Jobs` kernel later (js/jobs.js: workers already exist).
- **The GPU side:** instance buffers upload in ranges over a few frames. The new group's materials go through
  `renderer.compileAsync` (KHR_parallel_shader_compile) before the group is shown. The launch burn already covers every place's programs.
- **People:** `TownFolk` and a scene's cast (the Road's crowd, the club's dancers) are built a few a frame, or pooled and reused,
  never all at once.
- **Teardown:** the old place is disposed in slices once it's out of view.
- **Prefetch:** the route is linear and the next place always known (`def.next`, or the scene's next hop). Building starts **on
  arrival** in the current place, not at its exit, so scene-triggered hops (the roof's crack, Chapter 7's arrival) find it ready.
  Memory: the biggest place is about 30k nodes, around 10 MB of JS objects. Three resident places fit easily on desktop.

### 6.3 Seams and the landmark rebase

- Each `TOMBAUGH` def gains a seam per neighbour: `{ to, kind: 'airlock'|'open'|'ride'|'inplace', connector, landmark }`. The connector
  (a vestibule, a lane, a tunnel's dogleg) is a small builder **built into both places** (HL2's rule), at A's exit and before B's start.
- B is placed so its start continues A's exit through the connector (B's +z facing back up A's −z, rotated where the seam turns).
- **At the landmark** (the connector's middle, where neither place's scene lives):
  1. B becomes the active place: collision, area, floor and fog all come from B.
  2. **Rebase:** subtract B's offset from everything world-space: the player, the partner, the camera (position, look, its lag
     state), enemies, FX particles, breakables, destruction marks, positional sounds, `TownArt.lights`, and A's group (it moves behind,
     at −offset). Every scene file keeps its place-local constants (`PORT.SEAT`, `CH4.SCORCH`, the club's bar at z −21). That's why
     rebase beats one big coordinate space.
  3. `Campaign.arrive(s)`: `enter` without `World.load`, `Player.init`, the camera reset or `Game.begin`. The place, clock, stage,
     serial and stamp change, a checkpoint and save are made at the landmark, and the place card shows over the live view.
- **Airlock:** at the swap nothing of A is in view (the door is shut, the bend turned), so A can go at once and only B and the
  connector are drawn. **Open seam:** A and B are both drawn until A falls out of the view behind a bend, then A is torn down.
- Walking back past a landmark is closed by the seam's own fiction: the door locks behind you, the shutter drops. Same as HL2's
  disabled trigger.

### 6.4 Cards and the clock over a continuous camera

- The place card and the chapter card (`Game.banner`, `Story.over`) already draw over live play. They fire at the landmark instead of
  after a black frame. HL2 does the same.
- **The clock jumps inside the connector.** The passage is the ellipsis: "06:40" comes up as you walk the back lane, and the next place
  is dressed for its hour. A jump in the same place (Home's night to morning) is a **time-lapse of the room's light** over a few
  seconds, the camera held on the sleeping pair (rule 6: a watched moment where the story is better for it). It's a fast clock, not slow
  motion, so rules 2 and 4 are untouched, and both machines run the same ramp.
- Rule 5: a connector never turns the camera. Seams are drawn so the player walks into them.

### 6.5 Saves and Continue

- A save is still `{place, stage, clock, ...}`, written at each landmark (the checkpoint).
- **Continue, chapter select, Explore and the tests keep the direct load** (`Campaign.start` as today). Uncharted does the same: only
  the route in play order is seamless. Continue's one load hides under the title's own transition (the descent), never under a veil.
- A retry restores the place where you are (`TownStructure.reset`, 33 ms on the Long Streets), never a rebuild.

### 6.6 Co-op

- **One place at a time for the pair.** Two players in two places would mean two active collision sets and two scene clocks, against
  rule 11's spirit and today's host-runs-the-scene model. The tether is the connector: the landmark waits until both are past the
  connector's inner gate (a door both push, a two-person lift, a shutter). That's today's "pull, not a wall" (`passage`: "Your partner
  is at the way out") moved into the world.
- Both machines stream the same next place. The builders are seeded, so both build the same thing. The **host** decides the landmark
  moment and sends `arrive {save, offset, stamp}`. The guest rebases on it, and net positions carry a frame id beside the place stamp, so
  a message from the old frame is ignored or shifted.
- Late join: the joiner loads the host's current place directly (one load, behind the join screen), as it does today.

### 6.7 Cutscenes and the story's own hops

The cutscenes run in engine (js/cutscene.js) and play over the streamed world. A scene that ends in a hop today (`Campaign.start` in
day2.js, roof.js, cycle.js, chapter4.js, chapter7.js, story.js) calls `Campaign.stream(next)` instead. The next place is already resident
(prefetched on arrival), so the hop is the landmark: in place, a ride's leg, or the next street.

## 7. What changes in World and Campaign

- **World:** a `Place` record and the active-place swap. `load(def)` stays (the direct load). New: `stream(def, offset)`,
  `activate(place)`, `rebase(offset)`, `release(place)`. `index` and `cells` per place. Fog and floor per place, blended across a
  connector.
- **TownArt / TownStructure / TownLook:** the build as a generator, the linear seam pass, materials once, the shared light list across
  resident places, per-place clocks and blinkers.
- **Campaign:** `enter` split into `load` (direct) and `arrive` (seamless). `passage` and `fade` go. `Campaign.stream` and the route's
  prefetch come in. The nine files that wrap `start`, `enter` or `travel` move to `arrive`'s hook (grep every wrap first).
- **Net:** `arrive` with offset and stamp. A frame id on positions. Remote FX and destruction messages in the receiver's frame.
- **A setting** (rule 10): Streaming budget, ms a frame (1 to 4, default 2).

## 8. The stages, and how each is checked

0. **Fixes (now, independent):** the linear seam pass, the Road's crowd built in slices or pooled, the first-frame spike profiled. Check:
   `place-change.js` again, no hop's first frame over 50 ms warm.
1. **Place as an instance plus the sliced build** (1a landed 2026-11-05, 1b 2026-11-07, §1): behind today's fade at first, so nothing changes for the player. Check: a new
   `dev/scenarios/seam-walk.js` walks the route and reports the worst frame. Target: none over 17 ms (2× the quiet frame) at 1280×720.
2. **Airlock seams (8 hops) and the in-place hops (5):** no fade anywhere they run. **The first, the club's vestibule, landed 2026-11-07**
   (the first hour's card, `dev/refs/lanes/2026-11-06-seamless.md`, seams 3 and 4): Day 1's street ends in it, the club is entered past
   its landmark (`Campaign.seamPass`, solo at once, co-op once the one ahead is past it and both are past its gate line), you, the camera
   and the walk's stand-in carried by the copies' offset (0, 305.65), the clock 00:12 to 00:16 inside it, the club's doors open onto it;
   its floor one look in both copies and 1 cm over the street's tiles. Walked: `dev/scenarios/seam-walk.js`, `dev/seam-coop.mjs`; the
   check "the club's vestibule walked". The club's first sight made ahead (2026-11-08): once the club is built, the Streamer makes its 12 dancers' bodies (`CastAhead`, a body's build in 1-2 ms steps), then compiles its programs (its light rig built dry, which the burn never saw) and sends its buffers and pictures, a few ms a frame: the hop frame 201 → about 35 ms, the next 95 → 15-25 (`dev/scenarios/club-sight.js`); still over the 25 ms target on the hop frame (`Club.enter`, 11 ms, half of it each dancer's throwaway old figure). Co-op drawn (2026-11-08, `dev/seam-coop.mjs --render`, the real GPU, the title's burn run as a player's launch runs it): the airlock holds while the partner's state of the street hasn't arrived (it read as solo and the host went through alone), and a host held past the landmark keeps the built club (its clock at 00:16 had turned the Streamer to Pod Row and the club was built cold at the swap); the swap's frame 32.7 ms on the host, 39.9 on the guest. Then (2026-11-08) the dancers' figures made ahead too and handed in (`Extra`'s o.fig: no throwaway old figure), every piece of the club drawn once ahead on its own materials, and the Streamer still for 12 frames after a place change: the walk's worst frame is the swap's, 26.5 ms solo (Vee; Clyde 25.8) and 26.0 / 26.7 in co-op (host / guest), the burn run as a launch runs it. Check: the walk, both heroes, co-op through the
   harness's two browsers.
3. **Open seams and rides (8 hops):** two places drawn at once, the rebase with A in view. Check: the walk plus the draw-cost probe
   (`streets-draws.js`) at the seam.
4. **The connectors as content** (about 12 small builders): the art lane, each in the look, both sides.

## 9. Questions for the user (through HQ)

1. **Passages through places the story skips** (hops 9, 10, 11). Walk Pod Row and Chapel Square again, life changed for the hour (a
   minute each, the town felt), or keep the story's jumps and accept that those seams aren't "connected"? I recommend walking them, kept
   short with cut-throughs.
2. **Hour-long jumps.** The clock card in the connector as you walk ("06:40" in the back lane), plus the light's time-lapse for a jump in
   the same place. Or something else (a cut on action)? I recommend the card and the time-lapse.
3. **The co-op tether.** A door both push. Or let one run ahead into the next place with the other teleported at the landmark? I recommend
   the door: today's rule, moved into the world.

## 10. Risks

- **Singletons everywhere.** World, TownStructure, TownArt's scene refs, Destruct, Breakables, FX, CastFar, TownShade. A missed one shows
  as something drawn or colliding in the wrong place after a rebase. Mitigation: the rebase walks a registry (each system registers its
  `rebase(dx, dz)`), and the seam walk checks every system's positions against the player after each landmark.
- **The wraps.** Nine files patch `Campaign.start`, `enter` and `travel`. A missed wrap is a scene that never starts or starts twice.
- **Darkness can't be the curtain.** FB-1215 and FB-1216 (2026-11-04) move the look off "everything black", so streaming must hide behind
  geometry (bends, doors, rises), never fog or black.
- **The first frame's unknown 100 to 360 ms.** Unprofiled. If it's TownShade's bake or the scene's figures, it slices too, but that's
  not shown yet.
- **Two places drawn at an open seam.** The Long Streets alone is 122 draws and 175k triangles at its busiest (b1408bad). Two at once on
  a weaker desktop is unmeasured.
- **Floating point.** Avoided by the rebase: coordinates never grow past a place's size.
- **Testing.** Every chapter's checks teleport with `Campaign.start`. The direct load stays, so they keep working, but the seams need
  their own walk check.

## Not checked

The first frame's cause. The Mac, a weaker GPU, and WebKit. The seam-bits fix's real saving (estimated from the profile, not built).
Whether three resident places fit a phone (desktop first: FB-1167).
