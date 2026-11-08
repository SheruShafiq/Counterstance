# The Long Streets: lamps down both sides (2026-11-08, the art lane)

FB-1172: "The long streets aren't long at all". The real streets (`dev/refs/places/2026-11-08-long-streets/`) read long by two lines of
small lamps at one height and one spacing, stepping down into the haze.

- **Built:** a small lamp every 6 m on a bracket off each side's shopfronts (2.9 m up, under the blade signs), along both outer
  stretches (|z| over 92 m: the middle has its terraces), none where a move's piece stands. Every third one pools its light on the pavement
  in front of the shops. The lamps go into the existing instanced amber, metal and pool sets, so they add no draws.
- **Measured** (`streets.mjs`: the square's script with three street views, solo and co-op host and guest, before and after): the walkable
  floor's mean 25.6-31.5% before, 25.7-31.6% after; patches under 15% 0.2-4.3% after (at most 4.3% before). Rendered frame at the play
  camera (`draws.mjs`, two runs each): 3.2-5.0 ms before, 3.3-4.2 ms after, within the noise. The harness's draw counter read 0, so draws
  weren't counted.
- `sheet.jpg`: top before, bottom after (start, the outer stretch, toward the club). `vanishing_point.jpg`: the start view's middle at 2x;
  the two lines of lamps step down to the middle stretch.

Not done from the brief: cables overhead (against this sky they don't read) and skyline variation per bay.
