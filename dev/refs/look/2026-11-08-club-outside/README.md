# The club's outside (2026-11-08, the art lane)

The brief: "a steel door and a pink sign on a blank wall. The 500 m walk ends on nothing." The frames showed less than that: a lone lit
doorway standing in the open (`before.jpg`).

- **Built (js/town.js, approach()):**
  - A dark front across the street's end, 44 m wide and 10 m high, with the door set into it.
  - Piers every 5 m stepping it forward, a metal cornice, and a canopy over the door with a thin rose front edge.
  - Two rose lines down the door's sides.
  - The rose edges and a rose spill on the ground in front pulse with the kick you hear through the wall. They run on the song's own
    clock (`ClubMusic.clock()`, the music lane's street bass, 9704000f) as the speakers play it, the audio clock less its output latency.
  - With no street music playing (Day 2, or before the bass starts) they hold steady at 0.55. They follow the parry's blackout (`Lit.k`).
  - Picture only: nothing waits on the beat (rule 6).
  - One draw for the three edges (instanced) and one for the spill.
- **The kick against the light:**
  - In the drums stem (`music/club/dance-drums.flac`) the kick is on every beat at the grid line, the low band's energy peaking 48 ms in.
  - In a live capture at the doors (`pulse.mjs`, the street's music playing), the edge reaches 1.46-1.52 within 5-20 ms of each beat line
    and falls to 0.40 by the half beat (`pulse.json`).
  - `pulse_strip.jpg`: 8 frames across a beat; the fifth is on the beat.
- **The floor at the doors** (`door.mjs`, solo and co-op host and guest, before and after):
  - Walkable mean: 26.0-28.7% before, 26.0-28.6% after.
  - Patches under 15%: 0.8-2.7% before, 0.9-3.0% after.
  - Pure black: 5.6-14.6% of the frame before, 0-4.5% after; the void behind the door is now the club's front.
  - `sheet.jpg`: top before, bottom after (solo, host, guest).
- **Not mine:** the people outside are the cast lane's smoker and talk groups; the door's seam is seamless's.
