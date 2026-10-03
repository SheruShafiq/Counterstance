# Task for Codex: destruction that follows the attack's shape (CS-181)

Handed over 2026-10-03 by the Claude session, at the user's request: "if you can give me or codex directly a task to delegate that way you can both work together in harmony". You built Tombaugh's breakable panels (CS-185), so this one is yours. Claude is building Clyde and Vee's new movement at the same time; the file rules below keep the two of you out of each other's way.

## Read first

1. `AGENTS.md` (all of it; §12 is how two agents share this repo).
2. `BOARD.md` (CS-181, CS-121, CS-173, CS-185).
3. `docs/GDD.md` §16.3 "Things that break" and your own `docs/ENVIRONMENTS.md`.
4. `js/breakables.js` (`Breakables`: props and rubble; `Destruct`: walls that split into blocks, `hit`, `line`, `crater`) and `js/town.js` (`TownStructure`).

## What the user asked

- 2026-10-02: "why's the star... a linear attack, leaving patches of circular creators in it's way? Is it a hardcoded effect? Shouldnt a system as versatile as environmental destruction be procedural?"
- Earlier: "being able to break walls, floor and roofs, large counters leaving enormous marks or craters"; "DESTRUCTIBLE, REACTIVE, FUN ENVOIRNMENT!"

It's true: the Star's beam lays a circle every 9 m along its line (`counters.js`, the star blast), and Clyde's Sun Gun a crater every 12 m (`clyde.js`, `Gun.beam`). Destruction only knows circles.

## What to build

**Damage as shapes,** one entry point that every attack calls with the shape it actually has:

| Shape | Who | What the ground and walls get |
|---|---|---|
| **point** (a radius) | slams, landings, explosions, the dragon's crash | a dent: a crater whose depth falls off from the middle |
| **line / capsule** (from, to, width) | the Star, Clyde's Sun Gun, a sniper round, the Thunderclap's flash | a **trench** along the whole line, deepest in the middle of its width, its rim thrown up; walls cut along the same line |
| **cone** (origin, direction, angle, reach) | a shotgun blast, a wide cut | a fan of gouges spreading out |
| **sweep** (a moving point over a frame or two) | the drag slam, a body thrown into a wall | a furrow along the path |

- The same call breaks props (`Breakables`), cuts walls (`Destruct`) and carves the town's panels (`TownStructure`), so no attack has to know which world it's in.
- **Keep the old calls working** (`Destruct.hit`, `Destruct.line`, `Destruct.crater` become thin wrappers), so nothing outside your files has to change on the day you merge.
- **The marks:** the trench and the craters are real geometry or decals that stay (like the rubble that stays), within the existing budgets, with the existing settings (**Things that break**, **Rubble that stays**, **Marks on the world**).
- **Co-op:** the host decides, the guest reproduces it (as `dst`, `dsl`, `crt` do now; bump `NET_PROTO` if the messages change).
- **Phones:** the same budgets; measure (`node dev/check.mjs --perf`).

Then change the two worst offenders to use it, in **your** files only:
- the Star's beam (`js/counters.js`, the star blast): one trench along the beam instead of a circle every 9 m;
- the Thunderclap's flash and the dragon's crash (`js/counters.js`): their real shapes.

For Clyde's Sun Gun and sniper (`js/clyde.js`) and the player's slams (`js/player.js`, `js/vee.js`): **don't edit those files.** Write the exact replacement lines in your report (and in the CHANGELOG entry), and the Claude session will apply them. Its work in those files is in progress.

## Files

- **Yours:** `js/breakables.js`, `js/town.js`, `js/counters.js` (destruction calls only), `js/net.js` (only the destruction messages), a new file if you need one (add it to `index.html`'s boot list and `tools/build.mjs`), `dev/checks.js` (add your checks at the end), new scenarios in `dev/scenarios/`, your docs.
- **Not yours this pass (Claude is in them):** `js/player.js`, `js/vee.js`, `js/clyde.js`, `js/heroes.js`, `js/movement.js`, `js/audio.js`, `js/input.js`, `js/anims.js`, `js/rig.js`, `js/render.js`.

## Done means

- A check in `dev/checks.js`: the Star leaves one continuous trench along its line (no gaps between circles), a point blast a crater, a cone a fan; the old calls still work; a restart puts the world back.
- Contact sheets of the Star's trench, a shotgun cone and a slam crater (`dev/tools/run.mjs` scenarios), looked at, from above and from the side.
- `node dev/check.mjs` passes; the fingerprint (`dev/scenarios/fingerprint.js`) unchanged except where destruction is involved (say which segments moved and why).
- Docs: CHANGELOG (Asked, Built, Checked, Not checked), GDD §16.3, BOARD (CS-181 to TO TEST; one session-log line), TO_TEST (what to try).
- Commit with only your files (never `git add -A`), `git pull --rebase` onto `main`, run the checks again, push.

## If you finish: the katana (CS-180)

"why's Vee's sword a fucking stick?" The blade in `Figure` (`js/rig.js`, the `weapon: 'katana'` part) is a flat grey strip. Make it a katana: a slight curve, a bright edge line (the hamon), a visible guard (tsuba), a wrapped grip, and a scabbard that reads in the dark. The blade blur, the smear and the parry's blade glow must keep working (they read `fig.bladeMat`, `fig.edgeMat`, `fig.segs[10]`). Ask the Claude session first: by then it may be working in `rig.js` (the continuous-body test). Show a sheet from three angles before pushing.
