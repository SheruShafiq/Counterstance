# Counterstance · Afterlight

A standalone browser edition of Counterstance. Six encounters take Vee and Clyde across the Meridian Line above Tombaugh. Finishing the Conductor opens endless Arcade. Campaign, Playground and the solar title are also available from departures.

## Play

Run `node afterlight/serve.mjs` from the repository root and open [localhost:8794](http://localhost:8794/). The entire folder can also be served from another static host. The shipped game needs no install or build.

Choose a hero and **Enter the line**. Move with WASD, jump with Space and lock onto an opponent with the middle mouse button. Right-click a melee blow, then left-click while **Return** is visible. Vee cuts across the opening. Clyde drives in with his palm. A second player can join from **Co-op**. Both players need this edition. Saves and room names are scoped to Afterlight.

## What was built

The rail district, wet platform, distant moving train, skyline art, six encounter rosters, track current, return animations, impact effects, synthesized action sounds, responsive station score, departures screen and station HUD are original to this edition. It builds on Counterstance's characters, rigs, parry and Wall, seven-chapter campaign, training, menus and multiplayer. The edition's generated runtime uses committed game code from `19407556`. Its handwritten systems sit alongside it.

## Rebuild and verify

With the repository's development dependencies installed, `node afterlight/build.mjs` regenerates the bundled runtime and copies its game assets. Keep the local server running and use `node dev/tools/slot.mjs -- node afterlight/check.mjs` to exercise both heroes, the six stops, rail hits, campaign entry, two-browser co-op and the transition to endless. The six-stop progression fixture supplies damage to exercise the clear conditions.

At 1280 × 768 on an RTX 4090, the empty-platform comparison measured 75 draw calls against 97 in the original rooftop and 20 script requests against 126. Median draw time was 3.78 ms against 4.27 ms. The 95th percentile was 5.05 ms against 5.02 ms. These measurements cover an idle scene. [Raw comparison](../dev/refs/afterlight/bench.json) · [First exchange with sound](../dev/refs/afterlight/first-exchange.mp4)
