# The master's true-peak limiter, proven in capture (2026-11-08)

QA's reel (`../../qa-reel/2026-11-08/`) measured the club at +0.7 dBTP and the fight at +1.6 through the curve of 358a2975 (their
samples at -0.4 and -0.3 dBFS: the 4x curve overshoots coming back to the clock's rate). With the look-ahead limiter on the audio
thread, the same shots taken from this tree as the player hears them (`PLAYER=1 DRY=1`, music in), measured by ffmpeg's ebur128:

| Take | Integrated | Sample peak | True peak | QA's reel (through the curve) |
|---|---|---|---|---|
| v5_club | -10.3 LUFS | -1.5 dBFS | **-1.2 dBTP** | -10.6, TP +0.7 |
| qa_fight | -10.1 LUFS | -1.5 dBFS | **-1.1 dBTP** | -10.3, TP +1.6 |

The loudness barely moved: the limiter only takes the overs. Both still sit about 26 LU over the chapel; the level note went to HQ.
