# The Scrapyard to the bar (the art lane, 2026-11-09; brief: dev/refs/lanes/2026-11-09-art-day2.md)

The brief's line: "reads as another street: a clean tiled floor, barrels and lamp posts". Changes, all added round the layout (FB-1216):

- **The ground:** `TownLook.GROUND.yard`, packed gravel with a fine speckle and oil in the puddles. No tiles. The old slabs' joints still
  show faintly, as they do in every slate place at HEAD.
- **The pools:** `TownLook.ART.yard = 1`, the ground lit in pools by its own lights.
- **The piles:** crushed blocks along both sides of the way (|x| 8 to 12, solid, square), clear of the lane, the vessels and the stairs.
  The furnishing's street props give way to them.
  - `TownArt.junk()` builds them: stacked, offset and of mixed metals, the same every build, the way crushed cars stack in the refs.
- **The skyline:** bigger leaning piles past the stacks, out of reach.
- **The sign:** three clip lamps on "IF IT EXPLODES IT'S NOT FOR SALE".
- **The floodlight:** one mast over the far end, the yard's key light, on in the day's shift (`TownArt.hour`, `HOURS.yard`) and dark at
  night.

**Frames:**
- `before_after.jpg`: HEAD against after, the door view and the middle view.
- `inplay_before_after.jpg`: 06:40 in play with the Day 2 scene running.
- `beside_opening_shot.jpg`: the opening shot beside 06:40 in play.

**Refs** (`dev/refs/places/2026-11-09-yard/`, Wikimedia Commons):

| File | Source | Licence |
|---|---|---|
| `crushed-cars-cornbrook_ccbysa2.jpg` | crushed cars at Cornbrook, Gerald England, https://commons.wikimedia.org/wiki/File:Crushed_cars_at_Cornbrook_-_geograph.org.uk_-_2991297.jpg | CC BY-SA 2.0 |
| `daikoku-pier-scrap_cc0.jpg` | the metal scrap yard on Daikoku Pier, Syced, https://commons.wikimedia.org/wiki/File:Metal_scrap_yard_on_Daikoku_Pier.jpg | CC0 |
| `auto-graveyard_ccbysa2.jpg` | an automobile graveyard, William Starkey, https://commons.wikimedia.org/wiki/File:Automobile_graveyard_-_geograph.org.uk_-_3845183.jpg | CC BY-SA 2.0 |

What we took from them: bales stack in offset layers of mixed colour, piles rise into irregular mounds, and a handling crane stands over them
(not built).

**Not checked:**
- the night look in play (the yard is visited at 06:40 only);
- the old slabs' joints under the gravel;
- the run at full speed, and the Mac.
