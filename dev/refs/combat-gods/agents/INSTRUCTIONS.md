# Instructions for a frame reader (Haiku, 2026-10-17)

You are reading an animated fight film frame by frame and writing one row of notes per frame. Research only: do not edit anything
except your one output file; never run git; never touch any other file. Repo root: /Users/sheru/Documents/CODE/Counterstance

**The film:** Jhanzou's "Combat Gods" (hand-drawn 2D, 24 fps). Two flat-coloured stick-figure fighters: SHINJI is YELLOW (cyan eyes),
JUN is DARK RED (white or orange eyes); in crowd scenes many dark red enemies. Effects: white sword smears (solid white crescents), white
flashes and blooms, thin rings, spark dots, dust, blood, dark frames, speed lines, X-ray skeleton frames.

**Input sheets:** `dev/refs/combat-gods/frames/<film>/<mm>-<ss>.jpg`, one per second of film. Each sheet holds that second's 24 frames
in a grid 6 wide by 4 tall, read left to right then top to bottom; each frame is labelled top-left as `m:ss+ff` (ff = 00 to 23).
**Machine table** for reference (cuts, flashes, dark frames, who the machine thinks moved, in pixels):
`dev/refs/combat-gods/tables/exchanges/<sequence>.csv`; its "frame" column is the absolute frame number = seconds × 24 + ff.

**Output:** `dev/refs/combat-gods/agents/<sequence>_p<part>/notes.csv`, columns `frame,time,cut_seen,camera,shinji,jun,fx`:
- `frame`: absolute frame number (seconds × 24 + ff). `time`: m:ss+ff.
- `cut_seen`: `CUT` if this frame starts a new shot (the picture changes to a different view), else empty.
- `camera`: framing and move, 2 to 4 words: "wide locked", "wide pans left", "medium", "close on Jun face", "insert fist", "top-down",
  "tilted", "black frame", "white frame".
- `shinji` / `jun`: what that fighter's body does in this frame, at most 8 words, concrete: which part moves and what the still parts
  do. Examples: "right arm punches; torso upright; head still"; "holds low crouch; blade level; still"; "runs; body leans 45 deg; arms
  back"; "flies back; limbs loose"; "not in shot". Same as the previous frame: "same".
- `fx`: effects in this frame, at most 6 words: "white crescent smear", "full white flash", "ring at contact", "spark dots drifting",
  "dust puff", "blood spray", "dark frame", "speed lines", "none".
Write "unclear" rather than guess. Commas only between columns: inside a note use a semicolon.

**Method:** Read each sheet with the Read tool, one at a time, in order. After each sheet append its 24 rows with Bash
(`mkdir -p` the folder and write the header line once; then per sheet `cat >> <file> <<'EOF'` … 24 lines … `EOF`). Every frame of
your stretch must have a row. At the end check the count with `wc -l` and fill any gap. Your final message, two lines: the row
count, and the frames you marked unclear.
