# The blade's air, measured against the blade (2026-11-09; audio.js bladeAir, player.js airDrive)

The old swing: one 40 ms tick of noise, fired 100 ms before the hit (frame 30 for a contact on 36), the same for every cut. The air: a
held voice driven every frame by the tip's speed against the hero's own body.

`air.js` (`node dev/tools/eye.mjs js "$(cat air.js)"` after the take `gs` of ../../animation/2026-11-09-play-camera/README.md): the
tip's speed every frame as airDrive reads it, the same drive rendered offline (`Sound._renderTimeline`), the level in each 1/60 s.

| frame | clip | tip, m/s | the air, dBFS RMS (raw) | |
|---|---|---|---|---|
| 30 | slash1 | 15 | -71.5 | the wind-up: silent |
| 34 | slash1 | 9 | -75.7 | |
| 35 | slash1 | 46 | -43.4 | |
| 36 | slash1 | 120 | -28.2 | the hit |
| 37 | slash1 | 30 | -27.8 | the freeze (one frame) |
| 38 | slash1 | 83 | -30.7 | the follow-through |
| 40 | slash1 | 22 | -40.5 | |
| 44 | slash1 | 5 | -69.2 | gone |
| 56 | slash2 | 118 | -28.3 | the hit |
| 120 | the thrust | 79 | -32.6 | the hit: a thrust is 4 dB softer than a slash |

- The level follows the speed: r = 0.78 frame for frame, 0.79 one frame later (the audio trails the picture by under a frame).
- Level, at AIR_G 1 as measured above: raw peak -13.0 dBFS, through the master -6.3, a hit's raw peak +2.1. Shipped at AIR_G 0.7
  (3 dB lower: the check reads -15.8 dBFS on its own drive against a hit's -0.7), so a whiff sits about 15 dB under a hit before the
  master and well under it after (the user, 2026-10-12, of the deep kit: "swinging around is louder than getting a hit in").
- The check `bladeAir`: the air's loudest frame is the blade's fastest (10 and 10 on a plain cut), it lets go when the cut ends, the old
  tick is quiet for the one who swings and still sent to a partner, Clyde never drives it, 8 m/s is silent.

**Not checked:** by ear (the user's, TO_TEST "The blade's air"); the air on a real 144 Hz screen (the driver smooths over frames with no
simulation step, measured only at the harness's 60); the partner's own air from the puppet's blade (not built: a partner hears the old
tick); Clyde's whip and kick (their own sounds, untouched); the pitch law (260 + 34 Hz per m/s at the tip) against any reference.
