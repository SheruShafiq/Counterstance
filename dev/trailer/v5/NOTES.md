# Trailer v5 (2026-11-06): notes, the review and the plan

The brief (dev/refs/lanes/2026-11-05-trailer.md): "a sick hype trailer showing all functionalities and aspects of the game ... every trailer
should be made like it's the first one ... There's plenty to learn from our first ever released trailer and the last released trailer ...
THe last one in terms of quality ... Critically review every aspect of the game, the trailer should get the viewer extremely excited."

## 1. The two released trailers, studied

**The first: the gameplay showcase (2026-10-01, 62 s, Mechanical Tension, `edit3.py`).** Its render was made on the old Mac and is on
neither this PC nor git (asked HQ for the file); studied from `edit3.py`'s cut list, the changelog (docs/archive/changelog/2026-10-early.md)
and the two takes left on disk (`out/raw/x_sky`, `x_rush`). It came after v2 was "a fully fleshed out beta release trailer, whereas all I
wanted was a cool looking gameplay showcase". Five extremes, each one unbroken take: the 250 m launch and the dive the whole way down,
landing on the song's drop (17 s); the Wall's streak from 0 past 175 (7 s); the rush, five Weight burns at 25 m/s into the spin (7 s); the
Thunderclap at level X (4 s); one chain (string, launcher, air string, wheel) into the Star, whose white is the cut to the title ("transition
of star into drop is BEAUTIFUL!"). No cards, no URL, small labels lower left in the HUD's voice. **What worked:** a feat is never cut away
from; the music's drop lands on a landing; the Counter's own white is the transition.

**The last: the evolution trailer (2026-10-13, 2:39, the God Counter Track at 130 BPM; `D:\CSTrailer\Counterstance_Evolution_Trailer_v3.mp4`,
published that night).** Looked at frame by frame (sheets every 2 s, then every 1 s over this game's part): 8 s of title card, 58 s of the
earlier builds under name cards, then from 66 s this game: a CLEARED card, the sky dive with the implant HUD, every move a bar or two, the
Counters under their banners, the Star's white at 138 s, co-op, a fast montage, and the last parry hard-cut on its ring's apex into
`> counterstance` with that parry's real sparks over it, then a terminal typing the release date (`undefined`), the platforms, and
`git log | wc -l` as a fact sheet (433 commits, 743M tokens, the models, devCount 1, the URL). Measured: 125 picture cuts in the game's
82 s (the montage at ~0.65 s a cut, elsewhere a bar or two); every cut on a bar, impact frames placed on bars (`edl3.json` `hit: [frame,
bar]`); each clip's own game sound under the song at 0.55; true peak -4.4 dB. **What made it "the quality":** the grid (bars, never by eye),
the impacts on the music's hits, the game's own sound under the song, the end card that is a joke and a fact sheet, the sparks over it.

**Carried into v5:** gameplay carries it, extremes in long takes (the showcase); every cut on the grid, impacts on hits, the game's sound
under the music, a fact card at the end (the evolution); the user's rules (memory showcase-extremes): the game's camera with the HUD on,
slow motion never on a parry or the Wall, co-op shown, the title's flight, honest casual words, only live work, no Try options.
**New from research** (2026-11-06, sources in RESEARCH.md "Trailer craft"): gameplay in the first seconds, readable with the sound off
(LinkedIn autoplays muted); one line of text at a time; 60-90 s is the norm (X's standard accounts stop at 140 s); end on the strongest
image, then the playable link; for Hacker News the post is the playable build, not the video.

## 2. The game on main, reviewed (b199c542, the live site's own defaults)

Every take dry-run from a `git archive` of origin/main (snap.mjs), with the live site's defaults (`?shared`: js/defaults.js); sheets in
`dev/trailer/out/dry/` (the takes `v5_r_*`, `g_*`, `n_tour`, `e_*`, `x_*`).

**Strong (the trailer leans on these):** the parry (the lights cut, the welding sparks, the ring) and the streak's coloured rings; the
white sword trail; the ink frames (white speed lines; the pink line art of the Flame Dance and co-op); Vee's draw-cut flashes from the
scabbard; the Flame Dance's ribbon dragon; the Star's pillar of light; big air over the rainy city and the crater it leaves; Clyde's blast
clouds and the loaded shot's ink frame; the club at its height (the lit floor in pink, gold and blue, the beams, the crowd); Chapel
Square's string lights; the spaceport hall's departure boards; the descent from Pluto through the dome's glass (`v5_r_descent`): a
procedural planet dive into a glass-domed town, the best new shot in the game.

**Weak (worst first; sent to HQ for the lanes):**
1. **The cycle's hop to Chapel Square** (`v5_r_cycle`, 6-11.5 s): after the Quarantine Line the ride cut to the square, the bike stuck at
   1.5 m/s and the lower half of the frame black for 5 s and more (the camera inside something?). Throttle held the whole way: maybe the
   script's, maybe the route's; needs a look by the story lane.
2. **Teaching words over the fight:** with hints on (the default), "HOLD Q · CHOOSE AN ABILITY" sits beside the hero, with "M-Click ·
   LOCK ON" and "HOLD E · COUNTER"; with hints off they go (Teach is quiet), but the streak's first-tier notes ("A STREAK ISN'T SPENT · EACH
   TIER: COUNTERS +12% · A HIT ENDS IT", "EMBER · SECOND WIND ...", game.js and combat.js) still show, a long line at the right edge, in
   every new session. The trailer records with hints off and the notes marked told.
3. **The hero lost in a crowd:** heroes and the taken are all black shades; in a wide fight (co-op in the port, the Wall, Clyde's drum)
   you find yourself only by your white lines; at the default distance the hero is about a tenth of the frame high. (The live site's ground
   shadow helps.) Recorded at camDist 0.8, a real setting.
4. **The Wall at its peak whites out:** the dancers' hundred puts 40-77 parries into 2 s and the sparks fill the whole frame (`v5_r_wall`
   0.5-2.5 s): nothing else reads. The sparks are approved (rule 3); whether they thin at that rate is HQ's call. The trailer frames it
   farther back.
5. **The Gigaflare from the play camera:** behind Clyde the six beams read as dark scorch streaks on the floor, and the barrels round his
   forearms can't be seen (his back is to us); the hold is 5.4 s.
6. **Lime wrist rings on the taken** (the market, the club): they read as glow sticks and pull the eye off the heroes.
7. **The Star's aftermath** (`g_vee_star` 4.5-7 s): the beam's trench leaves a huge dark striped shape on the floor in front of her, and the
   struck crowd stands on as white ghosts. Intended?
8. **A black capsule in the club** (`v5_r_club` 8.5-10.5 s): a dark pill shape passes close to the camera at the floor's edge (a crowd body's
   stand-in seen up close?).
9. **Hal reads as a bigger brute** from behind Vee: his tell (the wrist servo's light) is small at play distance and his phase changes
   don't show. (Not in the trailer: Day 2's turn is the story's.)
10. **Wide views of the places look empty:** from above or wide, the districts are flat tiled floors and boxy blocks with few props
    (`n_tour`). At street level, with the neon, haze and string lights, they look good. The trailer stays low (CS-029's business).
- Tooling, mine and fixed: the old trailer sets (Love Town's pads no longer fire; `Level` is gone), the recorder's clean profile was being
  reset (input.js's `_m5` mark), and the takes played the code's defaults, not the live site's.

## 3. The music: the game's own score

The music folder's songs can't go out: "Two Lives" is one of the user's 72 reference tracks (dev/refs/music/09-two-lives), and "Absolute
Rage" and "I'll never stop loving you" have no rights (QUESTIONS 27, 2026-09-25: references only). Mechanical Tension and the God Counter
Track are the user's and were used by the last two. **The pick: devil 1, the game's own score, arranged for the trailer from the game's
files** (`v5/score.json`, `v5/score.py` → `out/v5/music.wav`; the preview `out/v5/music_preview.mp3`): the user's own words for it, "Our
best work bar none" (FB-860) and for the fight score "the phased battle music is a DELIGHT ... I got goosebumps" (FB-933); it is ours to
publish; it is written in code, which is the trailer's point; and it does in the trailer what it does in play: the parry cuts it, the layers
climb with the heat, the club's song is devil 1, the Counter's drop lands on the strike. 124 BPM in E, a bar 1.9355 s. Take 2: 95 s to the
gong's end, -13.5 LUFS, true peak -1 dB.

## 4. The shot list (bars from 0 on the 124 BPM grid; every take on main, the game's camera and the HUD unless said)

| Bars | Time | Music | Shot (take) |
|---|---|---|---|
| 0-1 | 0.0-3.9 | the full band, cut by the parry on beat 4, the choir stab | **Hook** (`v5_hook`): Vee in the Lower Ring's market, a brute's slam (the gold star) parried on beat 4 (1.45 s): the lights cut, the sparks, the ring; a ronin's slash from the right, parried 1.4 s later |
| 2-5 | 3.9-11.6 | the title's pull | **The title** (`n_title`): Earth and its beam to the Sun, the pull back over the solar system (sped up), `> counterstance` typing at the top (the game's own words) |
| 6-9 | 11.6-19.4 | the title's wide | **The descent** (`v5_descent`): Pluto, the dive through the haze, the dome's glass, the swoop into the street |
| 10-13 | 19.4-27.1 | the pickup's crash on 10; bed and pulse | **The wedding night** (`v5_chapel`): the two of them out of the chapel doors at 23:57, the string lights, their hands meeting |
| 14-17 | 27.1-34.8 | +drive | **Vee runs** (`v5_vee_run`, one take): the sprint down the Long Streets, the coil, a charged jump high over the street, the dive, the wave landing on bar 18 |
| 18-21 | 34.8-42.6 | | **Clyde runs** (`v5_clyde_run`, one take): back-blasts for dashes and jumps, the slide's launch, the meteor down into the street |
| 22-25 | 42.6-50.3 | +hook | **Vee fights** (`v5_vee_fight`, one take): from the scabbard, the draw, the string, the held launcher, the air string, the plunge |
| 26-27 | 50.3-54.2 | the band cut by a parry on 26 | **The parry** (`v5_tells`): the white star, the gold star, the magenta diamond; each one parried, the lights out on the music's cut |
| 28-29 | 54.2-58.1 | | **Clyde parries** (`v5_clyde_parry`): his lit forearm, the lights on; a bullet slapped |
| 30-33 | 58.1-65.8 | +stabs | **The Wall** (`v5_wall`, one take): eight dancers' hundred cuts from every side, one Wall of 79 in about 5 s, framed back from the whiteout (the game ends a Wall when its barrages break: 79 is today's honest number, not 100) |
| 34-37 | 65.8-73.6 | the club's song | **The club** (`v5_club`): the floor at its height, the light rig, the crowd, her moves; the two of them (before 00:17) |
| 38-39 | 73.6-77.4 | the full band | **Clyde's kit** (`v5_clyde_kit`): eight shells loaded and let go, the cannon's cone into the crowd, its ink frame on bar 39, the run's FINALE |
| 40-41 | 77.4-81.3 | | **Co-op** (`v5_coop`, two pages, from Vee's camera with Clyde in frame): one blow at each in the same moment, both parried, IN STEP (the pink thread); their charges side by side (her gold, his cyan); both let go: TOGETHER ×1.75, the line of light between them, the ink frame |
| 42-43 | 81.3-85.2 | | **The Flame Dance** (`v5_flame`, the Arcade's rooftop in the rain) and **the Thunderclap** |
| 44-45 | 85.2-89.0 | the rise, a half beat of nothing | **The Star** (`v5_star`): the charge, the pillar of light |
| 46-47 | 89.0-92.9 | the hit and the gong on 46 | the Star's strike whites the frame: **`> counterstance`** (the title's own wordmark) on the white |
| 47-49+ | 92.9-~98 | the gong's ring | **The end card** (the terminal, below) |

## 5. Every word on screen (proposed)

- In the footage, the game's own: `> counterstance` typing over the title, the clock (23:57), the HUD, the Counters' banners.
- Labels, lower left above the HUD's panel, in its voice: bar 14 **VEE**, bar 18 **CLYDE**, nothing else. (Proposed first: VEE, THE BLADE;
  CLYDE, THE GUN; ONE PARRY. THE LIGHTS GO OUT.; THE WALL · NO SLOW MOTION; CO-OP FOR TWO. The user, 2026-11-06: "One parry, the lights go
  out... What game trailer has ever described their fx work in their marketing... really". Right: the footage shows the effects; a
  caption explaining them reads like a dev log. Co-op is said once, in the end card.)
- The title on the white (bar 46): **`> counterstance`**, the wordmark the game's title types.
- The end card, typed:
  `$ counterstance --play` → `counterstance.vercel.app` / `free, in your browser, solo or co-op`;
  `$ git log --oneline | wc -l` → the project's commits when the card is drawn (1329 on 2026-11-06; the evolution trailer's said 433);
  `$ ls models/ textures/ sfx/` → `ls: nothing there. it's all code.`

## 6. Open

- **Rebuilt (2026-11-06, after the user's verdict on the 97 s cut, FB-1233):** the cut below was judged "terrible ... except the counters
  footage"; reviewed frame by frame and rebuilt: dev/trailer/v5/REVIEW.md ("The rebuild") has what changed and why. What follows is the
  first cut's record.
- **2026-11-06, the user:** the music is devil 1, the game's own ("Devil 1, the game's own"). The 2 s parry before the title has no
  answer yet: cut in as planned (bars 0-1, two bars that come out cleanly if the user says no).
- **Recorded at 4K** (the p(doom) lesson, §7): `capture.mjs` SCALE=2 (the game's Ultra at its 2160p setting on a 2× display), every
  take by `v5/record.mjs`; the cut a 4K master (YouTube) and a 1080p copy scaled from it (the feeds). Tuned before recording: the hook's
  camera back inside the setting's range (0.62 was below Camera distance's 0.7) and aimed past the brute so his shape and hers don't
  merge, its ronin in reach; co-op rebuilt (the attackers held on their marks through the link's 3 s, Clyde past COVER_R so he parries his
  own blow, Weight 8 so both Counters are Releases); the descent a 14 s take; the end card 10.8 → about 8.7 s.
- **Cut (2026-11-06):** `out/v5/counterstance_trailer_v5.mp4` (the 4K master, 941 MB, for YouTube) and `_share.mp4` (1080p from it, 170 MB,
  for the feeds): 19 shots, 97.2 s, -14.0 LUFS, true peak -1.8 dB, flashes never more than 2 in a second (check5.py). Every take from main
  at c6591770 (`v5/record.mjs`, logs in `out/logs/v5_*.log`); the 4K raw takes (3.1 GB, `out/v5/raw`) land on their own after this pass.
  Learned in the recording: a forced blow (`startMelee`) never turns its enemy, and idle enemies wander off their marks before it: hold
  each attacker on its mark, turned to the hero, until its blow (`v5_hook`, `v5_tells`, `v5_coop`); a parry's wave puts a near enemy in
  hitstun for about 0.4 s; the club's crowd crosses the lens at 7.15 s (the shot ends at bar 37.5).
- **For the user to judge:** the first fight after the hook comes at 27 s (title, descent and the chapel walk between); halving the
  chapel walk (two bars, 3.9 s) would bring every fight forward, at the cost of re-cutting the score's bars 10-14.

- The user's OK on the shot list, the words and the music (through HQ), then the takes recorded, the cut, the frame checks.
- Prepared (2026-11-06), all dry-run on main: `shots/v5_hook, v5_bigair, v5_vee_run, v5_clyde_run, v5_vee_fight, v5_tells, v5_clyde_parry,
  v5_wall, v5_club, v5_clyde_kit, v5_coop, v5_flame, v5_thunder, v5_star, v5_chapel` (+ `n_title`, `v5_r_descent`), the draft cut
  (`v5/cut.json`), the cards (`v5/cards.mjs`) and the keys (`v5/keys.py`). Still to tune: co-op's camera (a brawl seen from above),
  Clyde's kit (the meathook's POINT BLANK doesn't read yet), the hook closer.
- The first trailer's render, if the user has it.

## 7. Learned from the p(doom) video (2026-11-06)

The user sent mexicat's "i'm upping my p(doom)" (a Claude Opus 5.5 music video, 2026-09-27) and its making-of: "could be something to
maybe learn from, unless our workflow is already superior". Sources and the whole comparison: docs/RESEARCH.md, "The p(doom) music video".
In short: their process is ours (a director's vision refined over many rounds, deterministic frames, the beat grid, contact sheets at
every cut); their render was ahead of ours in four ways. Taken: **the true 4K render** (the game's own settings, so honest), the feeds'
copy supersampled from it, a better encode (aq-mode 3 for the dark frames). Left: **motion blur** (it needs the game's fixed 120 Hz
simulation re-stepped in sub-steps: the takes would play differently, cost about 8x, and the ink frames' and the blackout's hard cuts
would fade over a frame), **film grain and halation** (a restyle of the approved look), **their typography** (a lyric video's). Their
tone rule fits ours word for word: "big changes land on the beat ... holds, then snaps".

