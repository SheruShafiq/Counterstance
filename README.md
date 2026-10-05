# Counterstance

The one and only Counterstance project (GitHub `SheruShafiq/Counterstance`, live at https://counterstance.vercel.app). Earlier iterations (the 2D build, "Counterstance3D_Opus5.5_Test" and others) are retired; see BOARD.md, "One project". It began as a 3D remake of the 2D build. It's the same game: a lone swordsman on the rooftops of a burning city in a storm, where everything that can hurt you can be parried. This version is a third-person 3D arena. It uses Three.js r170 (loaded from jsDelivr) for rendering and post-processing. Every sound is synthesized in code.

To run it, serve the folder over HTTP, since ES modules don't load from `file://`:

```
python -m http.server 8000
```

Then open http://localhost:8000. **Playground** on the title screen is the movement test range: nine stations, one per move. Or run `node tools/build.mjs` to get the single-file `dist/counterstance.html`.

**Where everything stands, and how to resume in a new session: [BOARD.md](BOARD.md). Agents (any model): read [AGENTS.md](AGENTS.md) first.** Design: [docs/GDD.md](docs/GDD.md) (source of truth) and [docs/OVERVIEW.md](docs/OVERVIEW.md) (the whole game start to finish, plus open questions). Every pass: [docs/CHANGELOG.md](docs/CHANGELOG.md). [docs/VISION.md](docs/VISION.md) is historical.

## Controls

| | Keyboard / mouse | Gamepad |
|---|---|---|
| Move / look | WASD + mouse (click to capture), ← → to turn | Left / right stick |
| Jump ×2 (on the ground: hold to charge, let go to jump) · climb (hold into a wall) · wall-run kick | Space | A |
| Sprint (tap while moving) · sprinting: tap to dash, hold to charge · standing: step back | Shift | RT |
| Slide (tap; tap again to stand) · in the air: tap to land sliding, hold to dive | C | B |
| Grapple (hold to aim, let go to fire) · walk toggle | X · Left Alt | LT |
| Playground: stations · +10 Weight · movement readout | 1–9, 0 · G · F3 | |
| Playground: the ending music (off → Vow → The End) | J | |
| **On a phone:** open counterstance.vercel.app sideways. On an iPhone, Share → Add to Home Screen for full screen. Stick on the left, drag to look, buttons on the right; assists in Settings → Touch | touch | |
| Co-op: both type the same room name and press Connect (the first to connect hosts). In the Playground, number keys take only you | F2 · or Co-op on the title | |
| Hard lock: frames you and the enemy nearest the middle of the screen; a flick of the mouse or stick moves it; press again to let go | Middle mouse | R3 |
| Finisher: attack beside an opened (posture-broken) enemy. A dash, jump or parry cancels it | Left click | X |
| Grapple an enemy (a light one is yanked to you, a heavy one pulls you in) or your partner | X (aim at them) | LT |
| Clyde: reload (again in the gold: fast, a breaker round) | R | D-pad down |
| Abilities (hold): heal anyone from afar (past full: gold overflow), revive a downed partner from 40 m, shield (flash to your partner), lance, launch, surge. The wheel picks the ability, a sideways mouse move the target | Q (hold) | LB (d-pad picks) |
| Use the ability (hold to pour more Weight in) | F · or click | L3 (or tap LB) |
| The dojo (station 0): call a swordsman · brute · gunner · caster · dancer · duelist · clear | T · Y · U · I · O · P · H | |
| Attack: a five-cut string (the fifth slams); hold from the start to charge (1 pass-through, 2 launcher, 3 beam, then press to blink behind them); hold mid-string for a quick launcher; after any launch press to follow them up, and in the air C drags them down; in the air four cuts (rise, turn, split, send-off) and C plummets; the wheel: attack at a flyer from the ground, or at anyone from the air (hold in the air to charge it, Weight past level 1); jump beside an enemy in the air to step off them; right after a dash a dash-slash; out of a sprint a lunge | Left click | X |
| Counter: Weight picks it (6 Release · 12 Flame Dance · 16 Thunderclap and Flash, +1 strike per spare Weight; charged to level 10, rapid-click to strike everyone ten times, then stick to aim and click to drop · 22 the Star); hold to charge it bigger, let go to unleash. The Star: the mouse or A/D turn its aim while you hold. The Flame Dance: after letting go, each attack press is one cut (the stick picks the enemy) | E | Y |
| **Parry** (hold to guard) | **Right click** | **RB / B** |

## The parry

- **One parry.** Every answer is the same parry, one after the other, whether you pressed the button or the Wall carried it: the same function, sound, look and freeze. The body snaps onto each blow and plays the same deflect, flicking forehand and backhand when blows come quickly. A blow from behind draws the path the blade took to get there.
- **The Wall.** Read the front of a barrage and every blow after it is answered for you, from any attacker and any direction, for as long as the blows keep coming. Nothing slows down. Each contact freezes for 45 ms (100 ms heavy), the same as any parry.
- **The chain.** After any parry, a blow from anyone that arrives within 0.3 s is answered too, and each answer extends the chain. Two separate attackers swinging a beat apart need one read. The one exception is the middle of a barrage you didn't read from the front.
- **Lights out.** On every parry the world's light is cut: moon, fires, windows, sky and rain. Only a hot glint at the contact, the steel and a spray of welding sparks stay lit. The sparks arc out, bounce, break up and cool on the roof, and they light the fighters and the floor as they fall. The lights come back over about half a second. Another parry while it's dark keeps it dark, so a barrage is fought in the dark, lit only by its own sparks.
- **The sound** is Ashina's struck-steel parry: eight inharmonic partials near 2 kHz ringing for almost two seconds, a hard contact transient, a rising "shing" and a small thump. The rest of the world ducks while the lights are out. Each new clang cuts off the previous ring so a barrage stays a rhythm, and the sparks tick as they land.

## How it's built

- `js/rig.js`: a procedural 3D rig. Poses are authored as *hand position around the body + blade direction*, and arms and legs are solved with two-bone IK. Strikes use the same kinetic-chain animator as the 2D build (hips → chest → hand → blade), so the steel always arrives last.
- Figures use a custom ink shader: near-black bodies with a crisp rim band lit by the moon, the fires and any parry flash. Kills slice the figure in two with clipping planes.
- **Hitboxes never read the art.** Attacks are angular sectors authored in gameplay code.
- `js/fx.js`: one instanced quad engine draws all particles (billboards, velocity-stretched streaks, ground rings).
- `js/render.js`: one post pass handles impact frames, speed lines, shockwave distortion, the world split, grading and the vignette.
- `js/combat.js`: the same rules and numbers as the 2D build (150ms window, 70ms grace, 380ms rust, 420/550ms glints). A press that catches something gives the guard straight back; a press that catches nothing locks it out.
- `js/render.js` `Lit`: the lights-out switch. Shader materials share one `uLit` uniform; lights and plain materials register their resting values and are scaled from them.

`dev/` holds a test harness and a scripted player. They drive the game on a fake clock and capture frames, and they aren't part of the build.

**Checking a change:** `npm install` once (three r170, for the dev tools only), then `node dev/check.mjs`: it boots the game headless and runs every check in `dev/checks.js` and both co-op scripts in about 30 seconds (docs/guide/testing.md; agents start with AGENTS.md).

**The Lab** (creative tools on the running game: sounds, particles, cloth, motion, music): `python3 dev/serve.py 8767`, then open http://localhost:8767/lab (docs/TOOLING.md §5).
