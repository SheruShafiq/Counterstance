# Counterstance

The one and only Counterstance project (GitHub `SheruShafiq/Counterstance`, live at https://counterstance.vercel.app). Earlier iterations (the 2D build, "Counterstance3D_Opus5.5_Test" and others) are retired; see BOARD.md, "One project". It began as a 3D remake of the 2D build. It's the same game: a lone swordsman on the rooftops of a burning city in a storm, where everything that can hurt you can be parried. This version is a third-person 3D arena. It uses Three.js r170 (loaded from jsDelivr) for rendering and post-processing. Every sound is synthesized in code.

To run it, serve the folder over HTTP, since ES modules don't load from `file://`:

```
python -m http.server 8000
```

Then open http://localhost:8000. **Playground** on the title screen is the movement test range: ten stations (keys 1-9 and 0), one per move. Or run `node tools/build.mjs` to get the single-file `dist/counterstance.html`.

**Where everything stands, and how to resume in a new session: [BOARD.md](BOARD.md). Agents (any model): read [AGENTS.md](AGENTS.md) first.** Design: [docs/GDD.md](docs/GDD.md) (source of truth). Every pass: the git log. History (never instructions): [docs/archive/](docs/archive/).

## Controls

Written from the game's own bindings (`js/input.js`) by `node dev/tools/readme-controls.mjs --write`; every one is remappable in
Settings → Controls. On a phone: open counterstance.vercel.app sideways (on an iPhone, Share → Add to Home Screen for full screen): the
stick on the left, drag to look, the buttons on the right; assists in Settings → Touch.

| | Action | Keyboard / mouse | Gamepad |
|---|---|---|---|
| Move | Move forward | W |  |
| Move | Move back | S |  |
| Move | Move left | A |  |
| Move | Move right | D |  |
| Move | Jump (hold: charge) · climb | Space | A |
| Move | Dash · sprint (sprinting: hold to charge) | L-Shift | RT |
| Move | Slide · stand (air: tap slide, hold dive) | C | B |
| Move | Grapple (hold: aim) | X | LT |
| Move | Walk / jog | L-Alt |  |
| Fight | Attack (hold: draw-cut) | L-Click | X |
| Fight | Parry (hold: guard) | R-Click | RB |
| Fight | Counter (hold to charge) | E | Y |
| Fight | Abilities: tap to use the ready one, hold to choose | Q | LB |
| Fight | Use the ready ability (hold to pour more) | F | LS |
| Fight | Reload (Clyde): press again in the gold to reload fast | R | D-Down |
| Fight | Melee (Clyde, the heavy): the boot, a finisher, a prop (tap: kick it, hold: lift it), a throw | Z | D-Up |
| Fight | Hard lock (flick to move it) | M-Click | RS |
| Fight | Swap to the other hero (solo, with the partner) | V | View |
| Camera | Turn camera left | ← |  |
| Camera | Turn camera right | → |  |
| Other | Mute | M |  |
| Fixed | Move · look | mouse (click to capture) | Left / right stick |
| Fixed | Pause · back | Esc | Menu |
| Fixed | Co-op panel | F2 |  |
| Fixed | Movement readout | F3 |  |
| Fixed | Playground: a station · summon (the Sandbox) · again · clear · +10 Weight | 1–9, 0 · Tab · T · H · G |  |

## The parry

- **One parry.** Every answer is the same parry, one after the other, whether you pressed the button or the Wall carried it: the same function, sound, look and freeze. The body snaps onto each blow and plays the same deflect, flicking forehand and backhand when blows come quickly. A blow from behind draws the path the blade took to get there.
- **The Wall.** Read the front of a barrage and every blow after it is answered for you, from any attacker and any direction, for as long as the blows keep coming. Nothing slows down. Each contact freezes like any parry: 45 ms, a heavy one up to the 55 ms cap (rule 2).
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

**The Lab** (creative tools on the running game: sounds, particles, cloth, motion, music): `python3 dev/serve.py 8767`, then open http://localhost:8767/lab (docs/guide/testing.md, "The Lab").
