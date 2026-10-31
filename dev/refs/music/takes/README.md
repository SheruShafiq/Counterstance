# Music takes, as the user heard them

Each is a render of a score in `dev/music/` (the source); the stems re-render with `node dev/music/<file>.mjs`.
What the user said about each is in docs/FEEDBACK.md (FB-753 onward).

| File | Score | When |
|---|---|---|
| theme.mp3 | theme.mjs (take 1, General MIDI) | 2026-10-14 |
| space.mp3 | theme-space.mjs (take 2, Interstellar's approach) | 2026-10-14 |
| strings.mp3 | theme-strings.mjs (take 3, VSCO 2 strings) | 2026-10-14 |
| pluto.mp3 | theme-pluto.mjs (take 4, Tombaugh) | 2026-10-14 |
| zimmer.mp3 | theme-zimmer.mjs (take 5, Zimmer's way) | 2026-10-15 |
| halves.mp3 | theme-halves.mjs (take 6, parked, never sent) | 2026-10-15 |
| core-1..6.mp3 | cores.mjs (six core melodies) | 2026-10-15 |
| devil-1..10.mp3 | devil.mjs (ten tracks on core 4's hook) | 2026-10-15 |
| ushio-1..10.mp3 | ushio.mjs (ten different melodies in Devilman Crybaby's measured style) | 2026-10-15 |
| audition-synths.mp3 (.txt: where each starts) | audition.py: 26 Surge XT patches, a phrase per role, equal loudness | 2026-10-15 |
| audition-samples.mp3 (.txt) | the jRhodes3c Rhodes, then the 808, club and industrial kits | 2026-10-15 |
| sketch-1..8.mp3 | sketches.mjs (eight melodies on the user's palette: grand piano, solo violin, heavy strings, 808/club, a sub) | 2026-10-15 |
| violins.mp3 (.txt) | violins.mjs: sketch 6's hymn seven ways (solo, section held, spiccato, marcato, with cellos, tremolo, violas and cellos) | 2026-10-15 |
| violins-before-after.mp3 (.txt) | ways A, B, E before and after the fixes measured from the user's twelve tracks | 2026-10-15 |
| sketch-2-bbc.mp3 | sketch2-bbc.mjs: sketch 2 on Spitfire BBC SO Discover, the violins written as the user's references play theirs | 2026-10-15 |
| sketch-5..8-bbc.mp3 | sketches-bbc.mjs: sketches 5–8 on Spitfire, no solo violin, endings that ring | 2026-10-15 |
| sketch-2-hybrid.mp3 | sketch2-hybrid.mjs: sketch 2 on an electronic spine (808, sub, synth bass, Butter, Ghost Pad) with Spitfire strings, a tape-stop end | 2026-10-15 |
| title-1.mp3 | title.mjs: the title track, take 1 (sketch 2's hybrid in full: strings open, the drop, the peak and the parry cut, the payoff, the breakdown, the last climb, the tape stop) | 2026-10-15 |
| title-2.mp3 | title.mjs take 2: the breakdown after the cut, a Devilman "possession" interlude, the payoff as the opening's tune harmonized in minor with the devil underneath, the riff before the tape stop | 2026-10-15 |
| title-3.mp3 | title.mjs take 3: one riser, a ringing hit into the breakdown, possession toned down, a cut into the payoff | 2026-10-15 |
| identity-1.mp3 | identity.mjs: the identity theme's skeleton (the brief: Buddy Ryo and Coward; no voices) | 2026-10-15 |
| devil-1-dd.mp3 | devil.mjs 1 --dd: devil 1's score unchanged, the hook (Delay Pops 3), lead (Harsher) and bass (Metal Square) on Surge XT and the cello on BBC SO, through DawDreamer (host.py); levels matched to the original's layers. Rejected: "The original devil 1 is better; keep the code voices" (FB-863; the --dd switch removed) | 2026-10-16 |
| devil-1-moves.mp3 | devil.mjs 1 --moves: devil 1 as approved (its code voices), with production moves on top through DawDreamer: the drop's hook and bass behind a low-pass that opens over bars 32–36, the lone cello on BBC SO swelling across the breakdown into the cut, the bass driven from the drop (harder at the wobble), the drop's drums a little hotter. "I quite frankly can't tell the difference" (FB-866): the moves removed | 2026-10-16 |
| devil-menu.mp3 | title-variants.mjs: devil 1 (the title theme, FB-865) as the menu: its groove held back, the hook filtered, the clap from halfway, the cello answering; a 16-bar loop, -16 LUFS | 2026-10-16 |
| devil-idle.mp3 | title-variants.mjs: idle: no kick, the hook at half speed, dark and far, the cell as held bass, the BBC SO cello in the gaps, a tick for the grid; 16 bars, -21 LUFS | 2026-10-16 |
| devil-battle.mp3 | title-variants.mjs: battle: devil 1's drop as a loop, hotter (the bass driven, the hook an octave up, the lead, the stabs, anvils on the off-beat, a riser into the restart); 16 bars, -13 LUFS | 2026-10-16 |
| devil-romance.mp3 | title-variants.mjs: romance: the tritone resolved (E F E B), half time, the Salamander piano then the BBC SO violins over broken chords, the cello on the cell resolved; 16 bars, -18 LUFS | 2026-10-16 |
| devil-walk.mp3 | the four loops in a row as the game would move between them (menu, idle, battle ×2, idle, romance), one-bar crossfades on the bar lines | 2026-10-16 |
| power-to-resist-1.mp3 (.txt: the timeline, what was taken, the measurements) | power-to-resist.mjs: take 1 on the first 22 s of Sumitomo's "The Power to Resist" (a 6-beat riff in E, a lone mono guitar with dead stops, the wall, the riff shrinking 6 5 5 4 4, a tom roll, doom, the last E); standalone (FB-1017) | 2026-10-21 |
| power-to-resist-2.mp3 (.txt: the timeline, the instruments, the measurements) | power-to-resist-2.mjs: take 2 (FB-1022): the riff as a wall in layers, a full kit and big percussion, a guitar modelled in code, BBC SO strings and brass, a choir on its own stem, a breakdown, the top, the last E | 2026-10-21 |
| power-to-resist-3.mp3 (.txt: the timeline, what changed, the measurements) | power-to-resist-3.mjs: take 3 (FB-1023): 124 BPM, the doom at 0:21, the drums driving and on top with the bass; the balance the user's (mixer.html?take=power-to-resist-3) | 2026-10-21 |
| roof-2026-10-29/ (roof-fall, roof-oath, roof-down; the roof's sheets today and cued) | roof-score.mjs: the roof's moments (FB-1146): the fall -19.0, the oath loop -22.2, the down -24.0 LUFS; roof-timeline-today.png (nothing on the four beats) and roof-timeline-cued.png (the four cues); roof-sheet-solo.png (played as Clyde), roof-sheet-coop-host.png and roof-sheet-coop-guest.png (two machines, each cue once on each at the same beat) | 2026-10-29 |
| works-2026-10-30/ (works.mp3 and its stems; works-sheet.png) | works-score.mjs, take 7: the outer works' bed, -20 LUFS, the keys even (takes 1-5 fought the cello's CC11 reaching them through score.mjs, fixed) | 2026-10-30 |
| flight-2026-10-30/ (flight.mp3 and its stems; flight-sheet.png) | flight-score.mjs, take 3: the flight's ride, -16 LUFS, A's bass walking the cell (take 1: the pulse in Vee's range, the city and the chapel buried; take 2: A on one note) | 2026-10-30 |
| scenes-2026-10-31/ (scene-sheet-slow.png, scene-sheet-ride.png) | the flight and the works placed (js/scenemusic.js): a slow ride (every section, a fight's handover) and a ride at speed (what a player hears) | 2026-10-31 |
| roof-2026-10-29/roof-oath-live-vs-clean.png | the oath as rendered with the CC leak (a 6 dB hole where the violins join) and clean; the clean one replaced it in music/combat/ | 2026-10-30 |
| hal-2026-10-29/ (hal-walk, the four one-shots, halfight with Hal's three layers as stems; a spectrogram each) | hal-score.mjs: Hal's fight sketched standalone (CS-020): the walk is dread, the turn, phases 1-4 at 8 bars each over the fight score's shipped stems, the console's cut, the letgo; walk -17.9 LUFS, dread -20, turn -12, console -14, letgo -18 | 2026-10-29 |
| club-2026-10-28/ (club-dance, club-wrong, club-horror, club-drop and their stems; a spectrogram each) | club-score.mjs: the club's music (CS-035): devil 1 as the club's song on the sabbath's engine; dance -12, wrong -14, horror -15 LUFS, the drop -12; 16-bar loops at 124 in E | 2026-10-28 |
| fight-doors.mp3 (.txt: what happens when) | dev/scenarios/fight-music.js --arg render=1: a scripted Playground fight through js/fightmusic.js, the way in, the hold, the way out, a Counter, the last kill (CS-020, FB-933) | 2026-10-17 |
| bowstring-over-the-fight.mp3 | dev/scenarios/bowstring.js as of 70258fa (00:35): gathers of 0.5, 2 and 6 s, one broken and a stubbed partner's in one run, the string landing on the hand, the band's drop still on Vee's blow (CS-020) | 2026-10-25 |
| bowstring-0.5s.mp3, bowstring-2s.mp3, bowstring-6s.mp3, bowstring-broken.mp3 (bowstring.txt: what happens when, the measurements) | dev/scenarios/bowstring.js --arg hold=0.5|2|6 [--arg form=star] [--arg broken=1] --arg render=1 --arg save=1, through dev/tools/take.mjs: a Playground fight through js/fightmusic.js, the band at level 3, then E held 0.5, 2 or 6 s (the 6 s into the Star) and let go: the string climbing, landing on the hand's frame with the band's downbeat and the grid; the broken one hit out of the gather, falling (CS-020, the bowstring) | 2026-10-25 |
