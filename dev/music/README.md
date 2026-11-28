# Written music

Music written as a score, in code, and rendered with sampled instruments (since 2026-10-14: the user, "write music as musical
notes sheet. You become quite litteraly an orchestrator"; sampled instruments allowed for music, FEEDBACK FB-754). Sound
effects stay synthesized in `js/audio.js`.

| File | What |
|---|---|
| `score.mjs` | The shared tools: notation (`"E5:3 B4:1 \| B5:4"`), chords (`Emadd9`, `Cmaj7`, `Dsus2`...), tracks, MIDI, the render |
| `mix.py` | The mixer: each track's level, pan, EQ, gate, tape stop, sidechain ducking (`duck: { by: 'dr', db: 6 }`) and stereo width (`width: 0.45`), one hall (no lows sent into it), glue compression on the mix, hard silences (`S.hush`), a stem per layer |
| `mixer.html` | **The stem mixer for the user**: a take's layers with a fader, mute and solo each (through the dev server: `/dev/music/mixer.html?take=identity`); settings kept per take and readable as `window.mixerState` |
| `fx.py` | The synthesized layer: braams, risers, sub booms, a synth-bass pulse, the drone, the machine arpeggio, doom, electronic drums, a sliding reese bass |
| `vst.py` | Plays a track through a VST3 instrument, headless (pedalboard): Surge XT and its 3,500 patches by name (`{ synth: 'Surge XT', patch: 'Basses/Bass 3' }`), and Spitfire's BBC SO Discover by instrument and technique (`{ synth: 'BBC Symphony Orchestra', patch: 'Celli/Short Spiccato' }`; installed by hand) |
| `host.py` | **The instrument host since 2026-10-16** (DawDreamer): a track's MIDI through a VST3 offline, with parameters by name (`params: { Dynamics: 90 }`), any parameter moving over time (`auto: { Dynamics: [[beat, v], ...] }`) and inserts after it (`inserts: [{ type: 'filter', mode: 'low', freq: 800, auto: { freq: [[beat, hz], ...] } }]`, also `compressor`, `reverb`, `plugin`). A track opts in with `host: 'dd'`, or every synth track with `MUSIC_HOST=dd`. Any track (the code voices, sfizz, FluidSynth) with `inserts` gets them after it renders; `saturate` too (devil 1's moves: `devil.mjs 1 --moves`). Surge renders sample-identical to vst.py; BBC SO needs no wait (sketch 2: 85 s → 11 s) |
| `patchmatch.py` | Ranks patches by how close they sound to a reference stem (log-mel shape and movement) on the real part: how a part moves to a plugin keeping its character. A proxy for the same character, not for better: devil 1's closest Surge voices lost to its code voices (FB-863) |
| `title-variants.mjs` | **The title theme's set** (2026-10-16): devil 1 is the title; menu, idle, battle and romance on its grid (124 BPM, E, 16-bar loops, each at its own loudness), and a walk through them: `node dev/music/title-variants.mjs [menu idle battle romance walk]` |
| `loopcut.py` | Cuts a seamless loop from a two-cycle render, the seam blended over 30 ms into what preceded the loop's start (no click from a note held across) |
| `kits.py` | Drum kits (808, club, industrial) as .sfz from TidalCycles' Dirt-Samples: `{ sfz: 'dirt-samples/kits/club.sfz' }`; a sampled Rhodes: `{ sfz: 'jrhodes3c/jRhodes3c-looped-flac-sfz/_jRhodes-stereo-looped.sfz' }` |
| (bank) | The Salamander grand piano (CC-BY 3.0, Alexander Holm): `{ sfz: 'salamander/Salamander Grand Piano V3.sfz' }`, in place of the General MIDI piano |
| `audition.py` | Plays candidate Surge XT patches one after another (a phrase per role, equal loudness, harsh ones dropped by brightness) for the user to pick by ear |
| `theme.mjs` | Main theme take 1 (General MIDI; read as a fantasy RPG, FB-755) |
| `theme-space.mjs` | Take 2 (Interstellar's approach; the clock and the organ rejected, FB-760, FB-761) |
| `theme-strings.mjs` | Take 3 (strings, braams, choir, drums; RESEARCH "The user's music, measured") |
| `theme-pluto.mjs` | Take 4, Tombaugh (take 3 was "waay too hopeful": the black-hole drone, the machine arpeggio, hexatonic minor chords, doom) |
| `theme-zimmer.mjs` | Take 5 (take 4's world, Interstellar's engine: the rocking semitone over an arpeggio, one held note, swells; EQ per track) |
| `theme-halves.mjs` | Take 6, parked unsent (combat mode, the accelerando, the tape stop; it kept take 5's core, which the user didn't like) |
| `cores.mjs` | Six short core melodies to pick from (2026-10-15): `node dev/music/cores.mjs [1-6]` |
| `devil.mjs` | Ten tracks on core 4's hook (2026-10-15; the user wanted ten melodies, not ten versions: kept for devil 1's club scene, 9's reveal, 10's chase) |
| `ushio.mjs` | Ten different title melodies in Devilman Crybaby's measured style (RESEARCH "Devilman Crybaby's score, measured") |
| `sketches.mjs` | Eight melody sketches on the user's palette ("Drums, Piano, Violin, and heavy strings"): the tunes the only thing that changes |
| `sketch2-bbc.mjs` | Sketch 2 (the favourite) rebuilt on Spitfire, the violins low, busy and chromatic as in the user's references |
| `sketches-bbc.mjs` | Sketches 5–8 rebuilt on Spitfire the same way |
| `sketch2-hybrid.mjs` | Sketch 2 as a hybrid: Spitfire strings riding a Devilman-style electronic spine |
| `title.mjs` | **The title track** (take 1, 2026-10-15): sketch 2's hybrid in full, with a payoff where the harmony finally moves |
| `identity.mjs` | **The identity theme** (after the brief, 2026-10-15): an E pedal, a Buddy Ryo ostinato, the motif E–F–E, a Coward build; title.mjs (takes 1–3) parked |
| `violins.mjs` | One melody, seven string sounds at equal loudness, to find "the kinda violin I like" |
| `production.py` | Measures production and performance (loudness, density, stereo width, presence and air, attack, room, vibrato, swells) against references |
| `violin-lines.py` | What a recording's violin plays: register, note lengths, steps and leaps, repetition, an excerpt of the notes |
| `timeline.py` | How a recording unfolds window by window: level, bands, density, brightness, pitches, the bass note |
| `strings_modern.py` | VSCO sustain strings that speak at once (`vsco2/modern/*.sfz`): each sample started where it reaches 60% of its peak |
| `read-midi.mjs` | Reads a MIDI file in words: key, parts, harmony bar by bar, figures |
| `analyze-audio.py` | Measures a recording: tempo, key, the loudness story, builds, drops, bands, named moments |
| `read-riff.py` | Reads a reference's Demucs stems and Basic Pitch notes: the sixteenth grid from the drums, how many beats the riff runs, the downbeat, the drum map, levels and notes on that grid (2026-10-19) |
| `look.py` | Look before you send, from a take's stems: each layer's level per section, who owns each octave band, the silences against the hits, the width (2026-10-21) |
| `hal-score.mjs` | **Hal's fight** (Day 2, 18:17; CS-020, 2026-10-29): three layers over the fight score's six (sub, top, wall: phases 2-4, after Judgement and Night Hawk, `dev/refs/music/transcribed/21-judgement/`), one-shots for 18:16 (dread), 18:17 (turn), phase 3's console and the end (letgo: the cell resolved), and a walk through the whole fight; `--game` writes them into `music/combat/` |
| `roof-score.mjs` | **The roof's moments** (Day 3 00:17, FB-1146): the fall (a sub boom after the floor's crash, a heartbeat), the oath (the romance's resolved cell, looped, soft), the down (one low E); `--game` writes music/combat/roof-*.flac |
| `works-score.mjs` | **The outer works** (Day 3 01:40, Chapter 4; 2026-10-30): a rough standalone take, placed nowhere: a 16-bar lo-fi bed at 124 felt as 62, the reactor's hum, Rhodes chords under a held E, the romance's cell on the piano, the turn to Bb as the beat drops out ("It used to be a joke") |
| `flight-score.mjs` | **The flight** (Day 3 00:50 to 01:40, js/cycle.js; 2026-10-30): a rough standalone take, placed nowhere: a 32-bar ride on the fight's grid (124, E): the motorik pulse, the city (the devil's hook far up, over the voice band), the taken (the kick gone, celli on E and F), the chapel (E major held) |
| `scene-sheet.py` | A placed scene bed's sheet (js/scenemusic.js): the scene's beats above, the bed's sections on their bar lines, the fight score and the duck below |
| `take-sheet.py` | A take's sheet: its spectrogram over each stem's level per half bar, its sections marked (how a take is judged here, where nobody can hear) |
| `cue-sheet.py` | A fight's music against its own events on one sheet: a scenario's timeline and FightMusic.log (the level, the one-shots, the grid, the phases) |
| `join.py` | A hand-over heard as it would play: a cue entered while a loop plays, at any point of it (the loop's top closing, its level falling over a few seconds into a dark hall, the cue from the press); `--title` adds the title's cold chord and the jump's swell. The fall's openings after the menu: `fall-join-{a,b,c}-{1,2}.mp3` |
| `fall-cue.mjs` | **The fall** (New Game to the two windows, one minute; sketch, round 2, 2026-11-26: the opening in the title's own sound, no violins, and three 15 s takes A B C of devil 1's identity: `node dev/music/fall-cue.mjs [full a b c]`): in G after the title's flight chord; the lullaby's tune at three distances (eight times slower and cold, fragments in the town, the music box), a hard silence at 32-34 through the glass, two hearts at 1.08 and 1.15 Hz, ending on A unresolved; standalone, placed nowhere. `fx.py` gained `heart` and the title's voices (`tbraam`, `tbed`, `glass`, ported from js/title.js) |
| `swingband.py` | **The swing band engine** (2026-11-28): club-swing.py's band made reusable: `Band(bpm, bars, swing)`, players as MIDI through FluidSynth + MuseScore General, ornaments in the notation (`E4:2~` shake, `!` fall, `^` scoop), chords by name, walking/two-feel/oom-pah/la pompe, piano (offbeat, stride, charleston, comp), sax section and brass stabs on any rhythm, a guitar improviser, kits (house, jungle, charleston breakbeat, boom-bap), the pumping sub, low-pass sweeps, scratches, stutters, tape stops, key changes (`b.tr`); since the reference: a straight `club` kit, the `bounce` sub bass, `vintage`/`widen`/`presence` bus treatments, a `riser` from a reversed sampled crash over a noise uplifter (the old sine riser is gone), `drop`, a brighter master; devil 1's material as calls (`arp_hook` and `reese_cell` through fx.py, `choir`, `cello`, `parry`, `devil_end`, `DEVIL` chords) |
| `swing-tracks.py` | **Five electro swing tracks on devil 1** (2026-11-28, standalone, placed nowhere; all in E): each keeps its own verse tune and groove and carries devil 1 itself (swingband.py's devil section: the hook on devil 1's arp from fx.py and on the horns over Em F7 Em Bb7, the reese cell, the choir stabs, the breakdown's cello, the cut, the end on Bb): Blue Eyes Wide (124, jungle toms), Pressure-Suit Charleston (138, ragtime in E major, devil 1 as the minor bridge), Solar Gate Cabaret (96, swing hip hop), Heart Spire Hop (128, gypsy swing over French house, the accordion on the hook), Last Call at the Dome (126, the reference's recipe); `python dev/music/swing-tracks.py [blue charleston cabaret heart lastcall]` |
| `club-swing.py` | **Tourist Lounge** (2026-11-28, take 2): devil 1 as electro swing, standalone and placed nowhere; a sampled swing band (MuseScore General, MIT, through FluidSynth: one MIDI file and stem per player, pitch bends for glissandi, falls, shakes and plunger wahs) over club-0017.py's kick, clap and growl, with a gramophone, scratches, a stutter and tape stops in code; needs `$CS_BANKS` (default `~/.cs-music/banks`) and `pip install mido` |
| `club-score.mjs` | **The club's music** (CS-035, 2026-10-28): devil 1 as the club's song on its grid, after the sabbath cue transcribed (`dev/refs/music/transcribed/20-sabbath-i/`): dance, wrong (four stems the game thins), horror (the same chorus) and the drop; `--game` writes `music/club/*.flac` for `js/clubmusic.js` |
| `power-to-resist-3.mjs` | Take 3 (FB-1023): take 2 at 124 BPM, the doom at 0:21 (the riff twice, then 6 5 4), the drums driving (double kick under the doom's half-time guitars) and level with the bass, the rest under them; the balance then the user's in mixer.html |
| `power-to-resist-2.mjs` | Take 2 (FB-1022): take 1's riff as a wall in layers: a full kit that changes by section, big percussion (VSCO), the guitar modelled in code (fx.py's gtr), BBC SO low strings, violins and brass, a choir on its own stem; thinned before each landing (`S.hush`); `--clashes` |
| `power-to-resist.mjs` | Take 1 on Sumitomo's "The Power to Resist" (its first 22 s, FB-1015 to FB-1017): a 6-beat riff in E on code voices, shrinking, then doom; standalone, nothing in the game; `--clashes` lists its semitone rubs |
| `style-profile.py` | A composer's style across many tracks' `--deep` measurements: what holds (the DNA) and what varies |

`node dev/music/theme-strings.mjs` writes `out/strings.mp3` and its stems (about a minute). `out/` and `dev/refs/` are ignored.

**Setup on a new Mac** (all free; nothing goes into the repo):
- `brew install fluid-synth ffmpeg cmake yt-dlp`; `dev/.venv/bin/pip install librosa soundfile` (scipy and numpy come with it).
- MuseScore General (MIT, about 200 MB) to `~/Library/Audio/Sounds/Banks/musescore/MuseScore_General.sf2`, from
  `https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2`.
- VSCO 2 Community Edition (CC0, 2.3 GB): `git clone --depth 1 https://github.com/sgossner/VSCO-2-CE ~/Library/Audio/Sounds/Banks/vsco2`,
  then the `.sfz` files from the repo's `SFZ` branch into that folder's root (they point into the samples beside them).
- sfizz 1.2.3's renderer, built from source: `git clone --depth 1 --recursive --branch 1.2.3 https://github.com/sfztools/sfizz ~/src/sfizz`;
  in `cmake/SfizzConfig.cmake` make the ARM test `MATCHES "^arm(v[0-9].*)?$"` (Apple Silicon reports `arm64` and rejects `-mfpu`); then
  `cmake -B build -DCMAKE_BUILD_TYPE=Release -DSFIZZ_JACK=OFF -DSFIZZ_SHARED=OFF -DSFIZZ_TESTS=OFF -DSFIZZ_BENCHMARKS=OFF -DSFIZZ_DEMOS=OFF -DSFIZZ_DEVTOOLS=OFF -DCMAKE_CXX_FLAGS="-Wno-missing-template-arg-list-after-template-kw"`
  and `cmake --build build --target sfizz_render -j 6`. The tools look for `~/src/sfizz/build/library/bin/sfizz_render` (or `$SFIZZ`).
