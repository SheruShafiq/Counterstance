# The orchestrator's own measurements (2026-10-14)

Our 89 keyed clips (pose-lib on the game's own rig) against three tracked references (`dev/tools/ref_pose.py`, MediaPipe world landmarks,
confident frames only: the Coloso parkour 27.9-33.1 s of Grey's reel, the ronin's wide shots 0-3.5 s, Victor's Heat Smash from dev/refs).

| | ours | parkour | ronin | Victor (approved) |
|---|---|---|---|---|
| legs mirrored | 70% of frames | 10% | 5% | 15% |
| spread range inside a move | 0.07 (median clip) | 0.36-0.72 | 0.41-0.67 | 0.37-0.76 |
| spread change per 0.2 s | 0.04 | 0.13 | 0.08 | 0.11 |
| hip height over leg | 0.87 | 0.63 | 0.73 | 0.66 |
| body tilt from vertical (camera-relative for refs) | 14° | 49° | 49° | 56° |

Caveats: MediaPipe's world landmarks are camera-oriented (tilt is inflated under a rolled camera); few ronin frames (the effects hide him).
Mirroring and spread are camera-independent and the strongest signals. Agent I8 (json/r2/r2-I8-report-card.json) reproduced ours and found
the same numbers do NOT separate approved from rejected clips: use them for defects and description, never as targets.
Scripts: posemetrics.mjs (ours), refmetrics.py (a reference); the per-clip report card agent I8 built is agent-report-card.csv.
These scripts were recreated here after a research agent deleted the scratch originals.
