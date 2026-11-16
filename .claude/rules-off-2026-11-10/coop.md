---
paths:
  - "js/net.js"
  - "js/game.js"
  - "js/arcade.js"
  - "js/campaign.js"
---

# Working on co-op and the modes

- Co-op first (rule 11). The host owns the world; the guest's enemies are replicas (`e.remote`): anything that spawns, damages or
  changes an enemy must work on the host or be sent to it. Bump `NET_PROTO` when the messages change.
- `node dev/check.mjs` runs both two-browser co-op scripts over a real link (campaign, town).
- Slow motion only in solo (`Time.coop`, rule 4).
- Game logic draws randomness with `rand`/`pick`/`chance` (the simulation's own stream); visuals and sound use `crand`.
