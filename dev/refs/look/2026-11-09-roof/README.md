# The roof to the bar (the art lane, 2026-11-09; brief: dev/refs/lanes/2026-11-09-art-day3.md, HQ's go)

- **The speckle:** the tar and gravel speckle goes from .95 to .3 (`TownLook.GROUND.roof`). At the play camera .95 read as TV static, as
  the yard's first try did.
- **The pools:** `TownLook.ART.roof = 1`, the ground lit in pools by its own lights.

**Frames:** `before_after.jpg` shows the street view, then the roof in play at 00:12.

**The 00:12 frame's grey** was the probe's own fault: it let the hero die (roof.js starts Vee at 15% by design, and `PG.invulnerable`
holds only in the Playground), and the death screen greyed the frame (QA 0516afe8). `inplay_hp_kept.jpg` shows it re-shot with the hp
kept full: colour.

**The floor** (measurements.txt): solo mean 30.8 / 34.6% (HEAD 32.5 / 35.1%); co-op 29.9-36.3%, under 15% at most 2.7%.

**Not checked:** the roof's own decks at the play camera (the probe reads the street's ground); the run at full speed; the Mac.
