# The grey picture on Day 3's roof and Day 2's Lower Ring (QA, 2026-11-09)

HQ: "the art lane sees the whole picture turn grey in play at two moments, Day 3's roof at 00:12 and Day 2's Lower Ring at 18:17 + 26 s
... Find which effect does it." The art lane's frames: `roof_art-lane_vs_alive_6s.jpg` (left) and `ring_art-lane_sirens.jpg` (the +26 s
panel).

**It's the death screen, both times.** The art lane's scripts (`~/.cs-art/siren.mjs`, `inplay.mjs`) set `PG.invulnerable = true`, but that
only protects in the Playground (`js/player.js:715`, `if (PG.active && PG.invulnerable)`). So in the story the standing hero is killed:
- `Game.onPlayerDeath` (`js/game.js:189`) sets `Game.state = 'dead'`.
- `R.render` (`js/render.js`, the `deathK` line, "dying: the colour drains, the view closes") raises:
  - `uGrey` 0 → 0.9 over 1.6 s, from 0.12 s after the death;
  - `uVig` 0.55 → 1.15.

Their grab is the WebGL canvas alone, so the HTML "SIGNAL LOST / YOU FELL." menu over it was missing, and the grey looked unexplained.

- **The Lower Ring, at full speed as the player sees it** (`PLAYER=1`, `qa_grey_ring_720p.mp4`; `ring_death_drain_strip.jpg` at +18.0,
  +19.4, +20.6 and +26 s):
  - Vee standing at z 40 from the turn dies at 18:17 + 19.3 s;
  - the drain is full at +21.0 s;
  - the death menu is up from +21.2 s, so +26 s is the menu.
  - Per-frame state in `capture_logs.txt`.
  - In the harness at 0.05 s steps (`r_ring.json`): dead at +17.65 s, grey from +18.3 s.
  - With her health topped up every step (`r_ring_keep.json`), nothing greys in 30 s. Nothing else in the post chain moves (every scalar
    uniform, the light, the fog and the exposure, logged per frame by `tools/grey-probe.js`); the only other changes are the red hurt
    floods.
- **The roof:**
  - Vee starts the scene at 15% health by design (`js/roof.js:33`, "getting up, bleeding"), so an idle Vee is dead in about 7 s in the
    harness (`tools/grey-repro.js`).
  - With her health kept, no grey (`r_roof_keep.json`).
  - The roof's full-speed take (`qa_grey_roof_720p.mp4`, `roof_fullspeed_sheet.jpg`, a frame a second) never greyed: there her first fall
    came as the scene's own down and came back at 50%.
  - The 00:12 roof (explore, `DAY2.WAIT`) isn't grey either.

**Owner: the art lane's harness, not the game.** Keep the hero up in those scripts (`Player.hp = Player.maxHp` each step), or draw the frame
before the death. No game change is asked for. Nothing was changed in `js/`.

**Not checked:**
- co-op (a down there is a revive, not this screen);
- whether the drain itself reads right (it's the game's death look, unchanged);
- Clyde as the hero.
