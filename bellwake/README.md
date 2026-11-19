# Bellwake

A standalone third-person parry-action game. Reed and Flint cross a drowned foundry to wake three bells. Play solo, on one keyboard, or on two computers.

[Play Bellwake](https://counterstance.vercel.app/bellwake/)

## Run locally

Open a terminal in this folder, run `node serve.mjs`, and open [localhost:8795](http://localhost:8795/). The folder can also be copied to an ordinary static HTTP server. The game ships ready to play. There are no build dependencies.

## Play

| Action | Mouse and keyboard | Controller |
|---|---|---|
| Move | WASD | Left stick |
| Orbit / focus | Q and E or drag / middle click or Tab | Right stick / R3 |
| Strike / parry | Left and right mouse, or J and K | X / LB |
| Dash / jump | Shift / Space | B / A |
| Plant or recall a resonator | C | LT |
| Release resonance | R or L | Y |
| Ring a bell, choose a relic or revive | F | RB |

Parry as the enemy weapon flares. The same read carries later hits in its flurry. A quick strike after the catch becomes a riposte. Two charges let you send a widening shockwave from your feet or from a resonator you planted earlier. Reed lunges through the air with the blade. Flint brings the hammer down over a wider arc.

The Glasswing enters after the first Salt vigil. Its two forewing lenses turn aside light cuts. Parry an amber shard as it glints near you, then strike within 2.4 seconds to send it back. Focus can redirect the shot to another enemy. Each returned shard breaks a lens. A third combo strike, an aerial strike or a resonance release can do the same up close. Cantor and Abbess projectiles can also be caught and returned.

Strike the hanging bell when each court is clear. Jump the missing spans on the next crossing. At the gate, the blade strengthens attacks and the bronze vessel increases vitality. The next court saves as a local checkpoint. The ending follows the third bell.

For two computers, open **Play together**. The host creates a room and sends its invite link. The guest joins and the host starts. Direct invite and reply codes provide a second connection method. Both use a WebRTC data channel. The host runs the fight and the guest controls the second hero. Shared keyboard and gamepad bindings are listed in the game.

## What was made

- `sim.js` runs the fixed-step combat, enemy decisions, co-op revives, bridges, relics and progression.
- `gl.js` is the WebGL 2 renderer and mesh builder. It batches geometry, renders directional shadows, cuts away scenery that obscures the fighters, and draws atmospheric lighting.
- `cast.js` defines the character meshes, joint hierarchies, weapon poses, two-bone grip and foot solvers. `glasswing.js` animates the mechanical moth’s four wings, lenses and trailing tails. `world.js` builds the three courts and their crossings. `view.js` handles the camera, combat trails, effects and staging.
- `audio.js` synthesizes the instruments and action sounds with Web Audio. `game.js` and `link.js` implement input, menus, save data and the multiplayer protocol.
- Counterstance provided the design reference for the parry, the carried flurry and player-controlled counters. All gameplay code, models, motion, music and sound effects in this folder were made for Bellwake. The optional room-discovery library is PeerJS 1.5.4. Its MIT license ships in `vendor/`. The distant landscape is original generated artwork. [Landscape source and prompt](../dev/refs/bellwake/art.md)

## Verification

From the repository root, `node dev/tools/bellwake-playtest.mjs` plays the full simulation using the same commands available to players. It covers both solo fighters, two players together, defeat and a carried flurry. With the local server running, `node dev/tools/slot.mjs -- node dev/tools/bellwake-browser.mjs` plays a browser ascent through its ending, exercises shared-keyboard controls and connects two browsers through WebRTC. Set `BELLWAKE_URL` to test another host. `node dev/tools/slot.mjs -- node dev/tools/bellwake-room.mjs` verifies the short-code invitation using the public room directory. The browser and performance tools use the repository's development dependencies.

[Glasswing duel with sound](../dev/refs/bellwake/glasswing.mp4) · [In-game footage with sound](../dev/refs/bellwake/ascent.mp4) · [Browser run](../dev/refs/bellwake/browser.json) · [Rendering measurements](../dev/refs/bellwake/performance.json)

