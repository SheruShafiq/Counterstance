# camcheck: how its thresholds were set (2026-11-26)

Two known cases, filmed with `dev/newgame-film.mjs --log` (the logs in `dev/shots/f2/r4/cal/`, not committed):

- **The title's own opening flight** (`--opening`: Earth, the pull back, the flight to Pluto, the menu), the camera the user says
  "feels like it has intent behind it": **nothing flagged.** Its peaks set the limits just above them: whole-view turn 31.6 deg/s
  (limit 32), change of a turn rate 75 deg/s² (limit 80), ln-speed's acceleration 165/s² at the flight's start (limit 200, used only
  where there is no ground: in the solar system speed eases in log space and its share-per-second changes are large by design).
- **Round three's fall** (`?fall=2` at d4fdb797): flagged at each moment the user named after playing it:
  - "pluto's transition to the black star with halo is a little sudden": the look off the path 0.6–3.7 s, roll jolts 6.9–8.1 s
  - "still just a crossfade": 14.3 s, pitch change 1180 deg/s², every subject across the frame at 5 frame heights a second
  - "jolts left towards the giant gate": 18.4–19.9 s, fast turn 39 deg/s, the gate and the Sun crossing fast, the pace jolting
  - "we whiz right by it": 22.4–23.2 s, the gate crossing at 0.75–1.0 frame heights a second
  - "a little above mountains...? and then jump upwards twice": climbs at 24.8, 27.4–29.3 and 31.7 s
  - "pan down and ultra speed come down": 31.9–33.3 s, pace change 3.6–5.7/s per s, fast turn 36 deg/s
  - "right above our main focus street there's an awkward jolt": 38.2–40.6 s, turn 60 deg/s, roll jolt 316 deg/s²
  - "it clips through one of the fences": 51.0 s, the lens 0.05 m from a mesh of the street (`--solid`)

Where the look may be off the path by design, say so with `--free=a-b` (the fall: the eclipse, 0–10 s, looks at the disc).
