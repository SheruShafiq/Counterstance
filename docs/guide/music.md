# Writing the music

Since 2026-10-14 the game's music is written as a score in code and rendered with sampled and synthesized instruments
(the user: "write music as musical notes sheet. You become quite litteraly an orchestrator"; "use whatever the hell you
want"). Sound effects stay synthesized in `js/audio.js` (rule 9). The work is CS-020 on the board.

## Set up and run

- **New machine:** `bash dev/music/setup.sh` (Homebrew on a Mac; apt on Linux, untested). It installs FluidSynth, ffmpeg,
  cmake and yt-dlp, a Python venv with librosa, downloads MuseScore General (General MIDI, 200 MB) and VSCO 2 (orchestra,
  2.3 GB) outside the repo, and builds sfizz's renderer with an Apple Silicon patch. Safe to re-run.
- **Render a piece:** `node dev/music/<piece>.mjs` writes `dev/music/out/<name>.mp3` and one stem per layer (about a minute).
  `out/` and `dev/refs/` are ignored by git; the scores are the source.
- The tools and the pieces are listed in `dev/music/README.md`.

## How a piece is built

A piece is a JavaScript file that declares its tracks and writes notes (`dev/music/score.mjs`):

- **Spitfire BBC Symphony Orchestra Discover** (the strings, since 2026-10-15): `{ synth: 'BBC Symphony Orchestra', patch: 'Celli/Short Spiccato' }`;
  instruments: Violins 1, Violins 2, Violas, Celli, Basses (Long, Short Spiccato, Short Pizzicato, Tremolo; the basses have no tremolo),
  Piano, and the brass, woodwinds and percussion; `params: { dynamics: 90 }`. It must be installed by hand through the Spitfire Audio app
  (free account) to `~/Spitfire/Spitfire Audio - BBC Symphony Orchestra` (or set SPITFIRE_BBCSO). Its long notes take ~0.55 s to reach half level:
  layer a quiet spiccato under a long note for an immediate start.
- **Tracks:** `{ ch, prog }` is a General MIDI instrument (FluidSynth), `{ sfz: 'CelloEnsSpic.sfz' }` a VSCO 2 instrument
  (sfizz), `{ fx: true }` a synthesized layer (`dev/music/fx.py`: braam, riser, boom, drone, arp, doom, kick, snare, hat,
  reese, fall...). Each track has `vol`, `gain` (dB), `pan`, `rev` (hall send), `stem`, `eq`, and optionally `gate` (chops it
  into rhythm) and `stop` (a tape stop).
- **Notes:** `S.play(track, beat, 'E5:2 B5:2 | A5:1 G5:1')`, `S.note(...)`, `S.voiced(track, beat, ['Em', 'Cmaj7'], { lo, hi })`
  (open voicing), `S.fx(track, kind, beat, {...})`, `S.ramp(track, from, to, a, b)` for swells (CC11).
- **Tempo:** `tempo: [[beat, bpm], ...]` ramps between points (accelerandos).
- **Mix:** every track renders dry and alone, then `dev/music/mix.py` sets level, pan and EQ, sends to one hall (no lows),
  writes the stems and the mix, normalised to -14 LUFS.
- **Controllers stay on their track** (2026-10-30): a track renders alone, and sfizz hears every MIDI channel, so until then each track's
  render carried every other track's CC7, CC10 and CC11 (the works' keys rose 12 dB with the cello's swell). Now the others' CCs keep
  their timing only. **An approved score re-renders with its own routing, or not at all, until the user hears the difference** (rule 12;
  HQ, 2026-10-30): devil.mjs (devil 1, the title), title-variants.mjs, title-cue.mjs, combat-score.mjs (the fight score) and
  power-to-resist-3.mjs call `legacyCC(import.meta.url)`, which keeps the old routing when that script is the one run (never for a
  score that only imports from it); `Score({ legacyCC: true })` does it for one score.

## Let the user set the balance

`dev/music/mixer.html` (through the dev server, e.g. `/dev/music/mixer.html?take=identity`) plays a take's layers together with a
fader, mute and solo each; every render writes `out/<name>.stems.json` for it. The user sets the balance by ear; read it from the
page (`window.mixerState`, or their copy of the settings) and write it into the score's `gain`s. Since 2026-10-15 ("drums that I can
barely hear cuz how loud the violin is"): balances are the user's to set, not guessed render by render.

## Look before you send (no one here can hear)

- **Balance:** measure each stem's loudness bar by bar, and the loudest section per octave band. What the user hears as
  "muffled" is two layers in the same band (take 4: doom, strings, choir and synth all at 160–640 Hz).
- **Contrast:** a drop lands only with 15–20 dB between the silence and the hit (take 3's 3 dB was "underwhelming").
- **Harmony:** scan the MIDI for semitone clashes between inner voices (take 3's choir sang F#4 on G4: "not all harmonies
  compliment each other"); `S.voiced` spaces chords properly, `S.chords` stacks every tone and clusters.
- **References:** `dev/music/read-midi.mjs` reads a score in words; `dev/music/analyze-audio.py` measures a recording.
- **All of it from the stems:** `dev/.venv/bin/python dev/music/look.py dev/music/out <take> <bpm> name=b0-b1 ... --gap b0-b1` prints each
  stem's level per section, which layer owns each octave band (FIGHT within 3 dB), each silence against the hit after it, and the width
  (2026-10-21). A score can list its own clashes: `node dev/music/power-to-resist.mjs --clashes` (semitones and sevenths sounding together;
  take 2's tells held clusters from passing neighbours). A gap meant to be silent needs `S.hush(from, to)`, not `S.silence`: a note-off
  leaves a kick's sub, a sample's release and the hall ringing (take 2's first render: 1 dB of contrast where 15-20 was meant).

## What the user wants (read before writing a note)

- The canon's own line (PROJECT0 §6): "Cyberpunk combat music, NieR / Expedition 33 vocal scores, doom metal for the big
  moments ... magic that sounds electronic". The world is dark: never hopeful, never fantasy-epic (take 3 was "early world of
  warcraft. Or some average HBO series about Vikings").
- **Not typical:** "none of them are typical, they are all full of surprises and breaking convention". No sustained strings
  that don't earn their place ("They all have this constant set of strings in the background, why?").
- **The direction, 2026-10-15:** core 4 (`cores.mjs`), "the devil's interval", and Devilman Crybaby: "an incredible vibe to
  chase after". Liked: core 1's 7/8 machine riff, core 2's cut and strike, core 5's waltz. Rejected: core 3, core 6, clocks,
  "a lot of organ".
- Their 72 favourites, measured: RESEARCH "The user's music, measured". Every line of their music feedback: FEEDBACK
  FB-753 onward.

## The violins the user loves (measured from their seven tracks, 2026-10-15)

The user sent seven tracks for their violins (`dev/refs/music/user-violins/`: Apple Seed and YouSeeBIGGIRL, Can You Hear
the Music, Die Mittsommernacht-Fantasie, Rondo Across Countless Kalpas and three they named "Modern orchestra done right with
hints of devil man", "Violin + drums combo", "Incredible sounding piano and violin combo"). Every take with a solo or high
lyrical violin was rejected ("stereotypical violin", "that specific violin sound. It's so bad"), and every VSCO rendering
"feel[s] like ... Early 90s anime. Like ancient." What theirs do (`violin-lines.py`, `production.py`; pitch tracked in full
mixes, so approximate):
- **Low and middle register:** the violin's median pitch is A3–E4 in six of seven (on the G and D strings), not the sweet
  E5–C6 our sketches used. Only "Violin + drums" sits high (median G5).
- **Busy and rhythmic, rarely held:** 35–50% of notes are under 0.15 s, only 2–12% over 0.6 s; 1.6–3.1 notes a second.
- **Steps with semitone neighbours and chromatic climbs** (50–77% steps): Rondo climbs C C# D Eb E; "Modern orchestra" rocks
  G–Ab; Apple Seed wiggles E Eb E Eb D. The same semitone Devilman lives on.
- **Harmony moving almost every bar** (65–90% of bars change).
- **Produced modern:** narrow and correlated (side/mid 0.26–0.63), body below 2 kHz (2–12% at 2–5 kHz), clean attacks
  (energy 80–400 ms after an onset below the onset: 0.81–0.99), little swell (3–6 dB), real vibrato (4.9–6.9 Hz, 8–16
  cents). VSCO's sustain samples swell slowly from silence (strings_modern.py cuts that); even fixed, the user found them
  dated, so the strings move to Spitfire's BBC Symphony Orchestra Discover (free; installed by the user through the Spitfire
  Audio app, which a script can't do: on a new machine, install it by hand).

## The title theme: the brief (the user, 2026-10-15)

- **Where:** the main menu, "maybe if it's good enough even during the solar system sequence. It's kinda like the game's
  identity." **One main theme, then versions of it:** "sad version, battle version, hype version etc". So its core must be
  a short motif that survives any arrangement.
- **No voices:** "Quite frankly, there's no human voice in the game to begin with, why bother now. Skip voices period." (2026-10-15; this
  also retires the choir and sopranos used in earlier takes.)
- **The sound:** "the closest to my game off of the 72 tracks ... is a marriage between budy ryo and interstellar's coward".
  Measured over time (`timeline.py`; both in `dev/refs/music/`):
  - *Buddy, Ryo* (Ushio): one bass note for the whole track: **F1** (transcribed, 661 of 711 bass notes; the earlier pitch
    tracking misread it as A1), in a syncopated rhythm; the upper parts circle F, Ab and C (F minor) with a rotating colour note; 6.6–7.8 notes a second; level flat within half a dB; dark (almost nothing above 2 kHz).
  - *Coward* (Zimmer): a pedal on E1 for minutes (85–90% of the energy in the sub at its height); E grinding against F and
    F#, later B against F, at the end A against Bb; glacial, swelling in steps (+15 dB over four minutes), a pulse only at 6:20.
  - **The marriage:** a pedal that never moves, semitones rubbing against it, a relentless rhythmic ostinato (Ushio), a slow
    massive build (Zimmer). The motif: the rub itself, E–F–E, on instruments.
- **Rejected on the way** (takes 1–6 of the main theme, the cores, the devil, ushio and sketch rounds, title takes 1–3):
  hopeful major lifts, fantasy and Viking epic, "stereotypical" high solo violin, General MIDI and VSCO sounds ("ancient"),
  synth leads made in code, sections that change mood without a transition, risers used more than once, a dead cut.

## The title theme: devil 1 and its variants (2026-10-16)

The user, 2026-10-16: "use the original devil 1 as our title track and make sub tracks based off of it, like main menu variant, a
battle variant, an idle variant and even a romantic variant" (FB-865; this replaces the parked title brief below and the separate
title.mjs takes). Devil 1 is the title, untouched (`devil.mjs` exports its DNA). `title-variants.mjs` makes the set on one grid: 124
BPM, in E, 16-bar loops, so the game moves between them on any bar line, each at its own loudness (menu -16, idle -21, battle -13,
romance -18 LUFS). Loops render two cycles and keep the second, the seam blended (`loopcut.py`: held notes clicked at the cut).
The romance is the theme's one big move: the devil's tritone resolved to a fifth (E F E B). Devil 1 was also earmarked for the
club scene (FB-794): a title theme that returns in the club is a leitmotif, not a clash, but the club's cue should be a variant
of its own when that scene is scored.

### In the game: the fight (2026-10-16, FB-876; CS-020)

`dev/music/combat-score.mjs` renders devil 1's DNA as six aligned 8-bar loops at 124 in E (bed, pulse, drive, hook, stabs, lead: one
render, one gain, every stem kept as WAV) and three one-shots (stab, hit, end) into `music/combat/` as FLAC (lossless, so the loops stay
sample-exact, at about a third of the WAV: 38.8 MB to 11.8 MB, HQ 2026-10-29, FB-1166; what a phone downloads on its first fight). `js/fightmusic.js` plays
them in the Playground: the fight's heat (enemies within 30 m, hits, parries and kills decaying over 5 s, the streak's tier) sets a level
1-6, changed on the music's next bar line (each layer in or out over a beat); the player's moments land on their frame (rule 6): a parry
cuts the music with the lights (0.36/0.48/0.62 s by weight) and returns on a stab, a Counter's charge strips it to the bed behind a
closing filter, the strike (Sound.release) drops it with every loop restarted from that frame and holds it two bars, a hurt muffles it,
the last kill plays devil 1's last chord. It listens by wrapping the Sound calls the fight already makes; the old pulse bed rests while
it plays. Checked in the browser pane: every transition; the bus carries -20 dB of music.
**Approved** the same night (FB-933: "a DELIGHT"); its doors rebuilt on the grid (2026-10-17): a fight enters on the first bar line a beat
away, the `in` one-shot placed so its one lands there (its file holds a bar of pickup first), every loop restarted from the top; it leaves
after 1.5 s with no one near, on the first even bar line the layers up can peel into (on their beats), the `out` tail on the line, called
off if anyone comes back first; the last kill (Game.onEnemyKilled, the last alive) lands `end` (E minor on a gong) on its frame, the grid
restarted there, the bed back on bar 2. Every render starts 2 ms late (the limiter's look-ahead): the game skips it. `FightMusic.test`
runs the decisions on the game's clock with a log (`dev/scenarios/fight-music.js`), or renders a scripted fight offline (`--arg render=1`).
`node dev/music/combat-score.mjs shots` re-renders the one-shots alone.

### In the game: the club (2026-10-28, CS-035)

`dev/music/club-score.mjs` renders devil 1 as the club's song in three 16-bar loops on its grid (124 in E), after Devilman Crybaby's club
cue, the sabbath, separated and transcribed first (`dev/refs/music/transcribed/20-sabbath-i/README.md`: a galloping kick, one pedal squeezed by
its semitones, the third rubbing, a stab every four bars, nothing bright): **dance** (-12 LUFS: the gallop and the pedal under devil 1's hook
and roaring lead), **wrong** (-14: the same groove out of tune, the pedal sagging, the kick dropping out, `S.hush` drop-outs for the screams;
four stems, floor, hook, stabs, drone, that `js/clubmusic.js` thins over the phase), **horror** (-15: the same chorus at half speed doubled
out of tune, a music box, the half-time heartbeat, doom on E with F, BBC SO tremolo celli swelling) and a **drop** one-shot. `--game` writes
`music/club/*.flac` (FLAC: lossless, so the loops stay sample-exact, a quarter of the WAV's size). `js/clubmusic.js` plays them on the club
scene's own events (dance from its start; wrong on the bar line after Club.turn, at the same place in the bar; a dead stop on the body's
landing, S.landed; the horror from its top and the drop on the lights going out, S.dark) and gives Club.songAt the music's own clock
(`ClubMusic.songAt(t)`); localhost, Settings → Sound → The club's music. Not heard by anyone yet (TO_TEST).

### In the game: the roof (Day 3 00:17, 2026-10-29, CS-020, FB-1146)

The roof's four beats over the fight score that plays there (js/roof.js is the story lane's; js/fightmusic.js hooks Rooftop's own methods, on
both machines: the host's calls, the guest's through Rooftop.net's 'hang' and 'done'):
- **The floor gives way** (`Rooftop.giveWay`): the band goes under with the floor: the bed alone, low-passed to 400 Hz, and `roof-fall` (a sub boom
  0.36 s in, after the floor's crash: break_metal's lows last 0.32 s, so the crash is heard alone first; low-passed at 60 Hz; then a slowing
  heartbeat), held while he hangs.
- **The haul** (`Rooftop.haul`, her hand, the stand-in's catch or his climb): the band back from its top on that frame, a level up, the Counter's
  `hit`.
- **The clip** (`Rooftop.clip`): the band and the ambience gone; `roof-oath` alone, looped (the romance variant's resolved cell, E F E B, on BBC SO
  celli and violins, soft); her body's parries ring in their own steel. Until **the oath's end** (`Rooftop.oathEnd`:
  Clyde turning to the three, or the three down; never on a bar count): the band back at full on the `hit`.
- **Noor down** (`Rooftop.noorDown`): a tape stop (every loop's playbackRate to nothing over 1.2 s, the drones' power dying), no chord, then
  `roof-down` (one low E for two bars), and the ambience back.
`dev/music/roof-score.mjs` renders the three one-shots (`--game`: music/combat/roof-*.flac, loaded with the roof, not at a fight's start).
Their levels against what plays there today: the band at the roof's drive is -12.8 LUFS (the bed alone -20.6); `roof-fall` -19.0 (the band's
place, under it), `roof-oath` -22.2 (a breath in the silence), `roof-down` -24.0 (where the last kill's chord, -15, used to land: no victory).
`dev/scenarios/roof-music.js` plays the beats solo, `dev/roof-music-coop.mjs` on two machines (through `dev/tools/slot.mjs`); the check
'roof music cues (CS-020)' fails if a wrapped method is renamed. A death ends the fight score in solo only: in co-op the partner fights on
(the clip knocks Vee out with `Player.die`, which stopped the band on both machines until 2026-10-30), and the run's end ends it there.

### In the game: the campaign's fights (2026-10-29, CS-020)

After the lore lane's playthrough ("No music after the montage", docs/PLAYTHROUGH_2026-10-29.md), `js/fightmusic.js` plays the fight score in every
campaign fight its scene doesn't score: not the prologue, not the club before 00:17's fights (`js/clubmusic.js`, whose horror gives way the moment
the score plays), not Hal's street before the story's `cue('turn')`. It starts only when an enemy comes within 30 m (the pickup's door), and when
the fight ends (the tail on its bar line, or the last kill's chord) it is gone a bar later, not the bed: the place's ambience takes over again,
ducked under the band while it plays (`Sound.Ambience.under`, audio.js's). **A chain of waves** (HQ, FB-1110: "the chord ends a fight; a step is only a pause in one"): while
`Campaign.more()` says another wave is coming (campaign.js's queue, or a scene's own `Campaign.moreWaves`, forgotten with the place), a wave's last kill drops the band to the bed on its next bar line and holds it, and the next wave's pickup lifts it; the chord,
the band gone and the ambience back only on the chain's last kill (in the club: the floor's, and the police wave's: Club.tutSay sets the flag and
Club.find clears it, both of which run on host and guest alike). `Campaign.more()` is campaign.js's own: co-op, the host's answer rides its
`campaignState` (`more`, every 0.5 s in a fight) and the guest reads it in net.js as `Campaign.moreHost`, so every scene's chain reaches the guest; `dev/club-music-coop.mjs` plays the club on two machines and draws each one's sheet. `dev/scenarios/story-music.js` plays the club from its door to the
breakout and samples the music's state; `dev/music/cue-sheet.py` draws it (`dev/refs/music/takes/story-2026-10-29/club-fights-timeline.png`).

### In the game: Hal's fight (2026-10-29, CS-020)

`dev/music/hal-score.mjs` adds three layers to the fight score's six for Day 2's 18:17 (after Judgement and Night Hawk,
`dev/refs/music/transcribed/21-judgement/`): `hal-sub` (phase 1 on), `hal-top` (phase 2 on, the console's) and `hal-wall` (phase 3), rendered
with the six so they sit at the shipped level, and four one-shots (`hal-dread`, `hal-turn`, `hal-console`, `hal-letgo`), all in `music/combat/`.
`js/fightmusic.js` plays them in that fight only: the story calls `FightMusic.cue('dread')` as the street stops, `cue('turn')` as the eyes go blue
(the hit on the frame, the band a bar later at drive), and `cue('letgo')` once Hal's eyes are brown (the band out on the frame, the cello's
resolution); Hal's phases come from `Boss.shift` (wrapped here, so the story's `Boss.on` hooks stay its own): each raises the floor of the heat
(drive, hook, stabs, lead) and its layer on the next bar line; the console (`cue('console')`, the story's frame: the punch through it, after
phase n = 2 begins) cuts the band and restarts the grid on the shot's hit 1.5 beats later, the top opening with it. No final chord on the kill there, no exit while it runs; leaving the place forgets it.
`dev/scenarios/hal-music.js` runs the decisions; `dev/music/cue-sheet.py` draws them against the fight's events (one sheet).

### In the game: the flight and the works (Day 3 00:50 to 01:40, 2026-10-31, CS-020)

`js/scenemusic.js` plays the places that are ridden or walked, not fought, each with a bed of its own on the fight score's grid (124 in
E), so the fight score takes the room on a bar line when a fight starts there:
- **The flight** (`Cycle.story`, from the cut to the chapel square to the works' card): `dev/music/flight-score.mjs --game` writes its four
  sections as 8-bar loops (`music/combat/flight-light.flac`, `-taken`, `-ride`, `-city`), each at its level in the whole take. They play in
  the ride's order, each a quarter of the whole ride by distance (the legs ridden so far and the bike's place along this one, each leg's
  ends from `Cycle.ends`, so a new route needs nothing here): the chapel's light, the taken at the kerbs, the ride (the bass walking the
  cell), the city. A section changes on a bar line once the one sounding has had two bars, one change pending, never a skip: a ride as a
  player takes it (the barricades, the chapel's ease, about 34 s) hears all four; a straight line at 30 m/s (about 12 s) gives the first
  three two bars each and reaches the city at the works' card.
- **The works** (`Chapter4.scene` at 01:40): `dev/music/works-score.mjs --game` (`music/combat/works.flac`, 16 bars), the bed under the
  talk; out with the place, so the strip's first group is the fight score's.
- **Levels** (against the fight score's stems as the game sums them, at gain 1: its bed alone -19.7 LUFS, bed and pulse -15.7, level 3
  -11.9, full -7.9): the flight's sections about -16 (the taken -19.7), a fight's opening, never louder, so the handover rises; the works
  -20.0, the fight's bed alone. Under the heroes' lines (Dialogue's talks and asides, not the drone's REMAIN INDOORS) the flight dips
  6 dB, the works 3.
- **The handover:** while the fight score plays the bed is out (faded to its next bar line); it comes back when the fight score ends. On the
  flight the fight score plays only while a fight is near (the legs are entered as explored; FightMusic counts the flight as a story place,
  and a calm fight score there goes out on its bar). Each source fades on its own gain, so the works can start on the bus while the flight's
  tail goes.
- `dev/scenarios/scene-music.js` plays it (`--arg speed=5`: every section, a fight on the line; `--arg speed=25`: a ride), drawn by
  `dev/music/scene-sheet.py`; `dev/scene-music-coop.mjs` on two machines (through `dev/tools/slot.mjs`); the check
  'scene music: the flight and the works (CS-020)'.

### In the game: the Last Dance and the Oath (Day 4 00:17 to 01:02, 2026-11-04, CS-020)

The music lane's map of Chapters 1 to 7 (the notes folder's `sound-map-ch1-7.md`, summed up in FEEDBACK) found the story's two last
chapters scored by nothing of their own: Chapter 6's "chorus from the club" was music.js's old synth lullaby over the generic fight score,
and Chapter 7's walk, oath and silence had the fight score or nothing. `js/storymusic.js` scores a beat from its scene's own state (the
phases, a hug, a hold, how near the door), each score one 16-bar loop on the fight grid (124 in E) split into stems, mixed per part (its
`MIX`), changed on the next bar line unless the player's frame says now; parries cut it with the lights (the fight score's rule).
While it plays the fight score stays out (`StoryMusic.owns()`, asked by FightMusic's campaignOn) and the ambience is held under.
- **The Last Dance** (`dev/music/lastdance-score.mjs --game`: `music/combat/ld-*.flac`): the club's song, devil 1, come back (the club's
  `dance`: the sabbath's gallop and pedal under devil 1's hook). The slash a hit (`ld-slash`); the beg, the gallop slowed to a heartbeat
  (`heart`), held down under each hug; the chorus from its top on the beat ("The song starts": `floor`, `hook`, the hook an octave up on
  a music box, `box`); the glance, the doom on E with F (`ld-glance`, then `rage` for the hook); the last, the box over the floor and the
  rage; the melt's second silent on its frame; after the beat of black, `ld-after`: the box on the romance's resolved cell over a low E.
- **The Oath** (`dev/music/oath-score.mjs --game`: `music/combat/oath-*.flac`): from the line once `ld-after` has gone, the walk (`box`:
  the chorus at half speed; `pulse`: a heartbeat; `fury`: the doom with F and the hook out of tune, rising as she nears the chapel door);
  inside, the box alone under the priest; the stance, `charge` (tremolo celli and violas on E, F and B) rising with her held time and
  falling back when she lets go; the turn, the club's own drop (`music/club/drop.flac`: 00:17 again) on its frame and `band` (the club's
  song at full speed gone wrong) from its top; the oath, the roof's oath cell (`roof-oath.flac`) over the band held down; the push back,
  all up; the silence, every source stopped on the frame (no tail).
- **Levels:** `dev/music/parts.py dev/music/parts-story.json` sums each part as the game mixes it (the MIX gains are set from it).
- **Checked by script:** `dev/scenarios/story-scores.js --arg ch=6|7` plays the chapter's own run with the music dry and logs each decision
  against the phases, and that the fight score never starts.
- **On the PC:** `bash dev/music/setup.sh` has a Windows path since 2026-11-04 (release zips of FluidSynth and sfizz, the banks in
  `~/.local/share`); its renders match the Mac's sample for sample (roof-down and roof-fall, correlation 1.000). BBC SO isn't installed
  there (the Spitfire app is the user's to run), so no BBC track renders on the PC yet. Never run two renders at once (one `out/.tracks`).

### In the game: the title (2026-10-16, FB-873)

`dev/music/title-cue.mjs` renders the title's music into `music/` (localhost only): `title-pull.wav` (16 s, started on the key: devil 1's
arp hook slowed to the pull-back, the BBC SO cello on E F E), `title-wide.wav` (on the bloom: the cello lands on Bb, the hook again
faster, a held low Bb), nothing for the flight (the approved Shepard build), `title-menu.wav` (devil-idle as it is, sample-exact,
looped after the arrival's hit). `js/title.js` plays them on its own sound's events (Snd: init, bloom, go, arrive, skip, reset; the
picture's clock is clamped per frame, so a single file would drift); the approved title sound is untouched. **Approved** (FB-874: "The
timing, the pacing, the selection of when to be quite, vs when to play what. It's all beyond perfect"): the Try row is gone. **Shipped** 2026-10-16
("compressed for phones, still loop-exact"): `audio/title-*.m4a` (AAC, 2 MB, served; the WAV masters stay in music/). AAC pads both
ends (Safari keeps 796 samples Chrome trims), so the menu's file holds its loop twice and js/title.js loops a one-cycle window from its
middle, the loop point moved to the flattest spot (wrap jump 0.0003 Chrome, 0.0001 iPhone Safari; `dev/ui/audio-check.html` measures it). The lesson for every cue: the timing and the silences sold it, scored to the picture. `window.__titleSnd` (localhost) taps the mix for measuring (the harness's clock is
simulated, so this is measured in a real page: `?sound=1&intro=1`, the limiter disconnected from the speakers).
**js/title.js is no longer a pure port of dev/ui/title.html** (the real sky, the menu rows, this): don't re-port without merging.

## The host: DawDreamer (2026-10-16)

`dev/music/host.py` renders a synth track through DawDreamer instead of pedalboard (`host: 'dd'` on the track, or `MUSIC_HOST=dd`),
after the research's finding that the host, not the library, was the gap (`docs/research/reports/Music tooling expansion.md`).
What it adds: automation of any parameter in beats, inserts after the instrument (filter, compressor, reverb, any VST3), and BBC SO
rendered with no wall-clock wait. Measured: Surge identical to `vst.py` (correlation 1.000); sketch 2 on it in 11 s instead of 85,
same loudness, 0.98 spectral match. Two quirks, handled in host.py: Surge crashes DawDreamer's `load_state` (its patch goes in as a
built `.vstpreset`), and Surge applies a patch on its first block (every render starts 0.5 s early, cut off).
Devil 1 rebuilt on it (the hook, lead and bass on Surge, chosen by `patchmatch.py` as the closest of 216 patches to the code voices;
the cello on BBC SO; levels matched): **rejected**, "The original devil 1 is better; keep the code voices" (2026-10-16, FB-863). The
code voices in fx.py are the sound; Surge replacing them is not. The `--dd` switch is gone; the take stays in dev/refs/music/takes.
What the host is for now: Spitfire renders (no wait, 8x faster), automation and inserts on any track, the code voices included
(`inserts` on a track runs its finished sound through them: `filter`, `saturate` (tanh relative to the track's peak, the peak held, 1 a
bypass), `compressor`, `reverb`, a VST3). Devil 1's moves (`devil.mjs 1 --moves`, FB-864): a filter opening on the drop, the cello's
BBC SO swell into the cut, saturation from the drop.

## Transcribed references (2026-10-15)

Separated with Demucs (`dev/refs/music/separated/htdemucs/<track>/{drums,bass,other,vocals}.mp3`) and transcribed with
Basic Pitch (`dev/refs/music/transcribed/<track>/*_basic_pitch.mid`), both in their own venv, `dev/.venv-transcribe` (python 3.11, made by
`dev/music/setup.sh`; in `dev/.venv` they fought MediaPipe over numpy): `dev/.venv-transcribe/bin/python -m demucs -n htdemucs --mp3 -o
<dir> <track>`, then `dev/.venv-transcribe/bin/basic-pitch <outdir> <stem.mp3>`. Do this first for any new reference (memory: "transcribe references first").
Then read the stems: `dev/.venv-transcribe/bin/python dev/music/read-riff.py <separated dir> --midi <transcribed dir> --from <s> --to <s>`
fits the sixteenth grid to the drums, finds how many beats the riff runs before it repeats (don't assume 4/4), guesses the downbeat
(check it against the snare and the bass's return; `--downbeat` and `--beats` override), and prints the drum map, each stem's level
and the notes on that grid (2026-10-19, written for FB-1015).
- **Buddy, Ryo:** the drums are as loud as the bass (-16.2 dB each), everything else 6 dB under: the drums lead. The kick
  on every beat, snare-range and hat hits on the off-beats (a 16-step map: kick `...X...X...X...X`, snare `..xX...X..xX..xX`,
  hats `..xX..xX.xxX..xX`, the grid's phase is the beat tracker's). The bass: F1 almost only, syncopated (lengths 1–5
  sixteenths, e.g. 3+1+3+1+3+1...). The upper parts: F5, Ab5, F6, C5/C6, G5, Eb; at ~110 s a chromatic climb F5 Ab5 A5 Bb5 C6
  C#6 D6 Eb6 E6 F6 F#6 G5 Ab6; at ~150 s the colour moves F → Ab → G → Eb.
- **Coward:** separated and transcribed, **not yet read** (the bass leads at -18 dB, the orchestra -21, percussion -28).
- **The Power to Resist, 0:00–0:22** (2026-10-19, FB-1015; the user: "only uptill the 0:22 mark"; source not known yet): modern metal
  at 104 BPM, no voice. **A 6-beat riff** (the snare on 2, 4, 6) on **a C pedal in C Phrygian**: chugged C with Db and Eb stabs on
  the off-beats, then Ab, Db, Eb/F, back to C. **A high C on every beat** over it. **The bass doubles the C and leaves for the
  turnaround.** The build: one guitar in mono with dead stops (to digital silence in 60–80 ms), a tom fill, then everything at once
  with the guitars panned hard (+3 dB only). At 0:21 a tom roll; at 0:22.8, after the cut, it resolves into an F-minor anthem.
  Guitars −16 LUFS, drums −17, bass −23; 62% at 60–250 Hz, 3.5% sub. Sumitomo's, from Dragon Ball Super (FB-1016), under Jiren's
  attack in episode 130. Placed nowhere yet (FB-1017: sketches first, "how many itterations it took before devil-1 was finalised");
  take 1, `power-to-resist.mjs` (2026-10-21), in devil 1's E; take 2, `power-to-resist-2.mjs` (FB-1022: "more drums ... I can only hear 3
  instruments ... the epicness"): a full kit, big percussion, a guitar modelled in code, BBC SO strings and brass, a choir on its own stem,
  entering in layers, thinned before each landing; take 3, `power-to-resist-3.mjs` (FB-1023: the drums "too quite", phase 2 "too long",
  not "fast and energetic"): 124 BPM, the doom at 0:21, the drums driving and level with the bass, the rest under them. **Take 3 approved**
  (FB-1024, 2026-10-21: "approved! lovely work, this could be one of the boss fights"): a candidate boss-fight theme, placed nowhere; where it plays is the user's later call. The readout: `dev/refs/music/transcribed/72-the-power-to-resist/README.md`;
  the lessons and the source: RESEARCH.

## Where we are (handoff, 2026-10-15, the MacBook going back)

**Superseded 2026-10-16 for the title theme:** devil 1 is the title, with its variants (above, FB-865 to FB-867); the identity
skeleton below is no longer the title's path.

- **The title theme** is the work: brief above. `identity.mjs` is its first skeleton (E pedal; rejected: "very retro" keys,
  the violins burying the drums). Next: read Coward's transcription, then rewrite the identity theme on what both actually
  play: the drums as loud as the bass (Ryo), the F-or-E pedal in a syncopated rhythm, the upper parts circling the minor triad
  with a rotating colour note, Coward's build; no voices; no retro keys.
- **The mixer** (`mixer.html`) is how the user sets balances; read `window.mixerState`.
- **On a new machine:** `bash dev/music/setup.sh` (FluidSynth, sfizz, VSCO, Salamander, Surge XT, Dirt-Samples, kits,
  pedalboard), then install **Spitfire BBC SO Discover by hand** (the Spitfire Audio app, a free account) to
  `~/Spitfire/Spitfire Audio - BBC Symphony Orchestra`; Demucs and Basic Pitch come with the setup (`dev/.venv-transcribe`);
  `git lfs pull` for the references and takes. Renders go to `dev/music/out/` (ignored); every take sent is kept in
  `dev/refs/music/takes/` (README there).
- Every line of the user's music feedback: `docs/FEEDBACK.md` FB-753 to FB-856.
