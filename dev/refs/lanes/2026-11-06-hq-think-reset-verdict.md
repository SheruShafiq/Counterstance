# HQ's reset: the thinking room's verdict (2026-11-06)

On `2026-11-06-hq-think-reset.md`. The user, 2026-11-06: "do everything you must to put together the best possible game. As long as it's
revertible, you have permission to do all." Read-only: nothing built, nothing committed. One file was added: the user's opening frame,
cut from their own recording (below).

## The verdicts

| | Verdict | In one line |
|---|---|---|
| D1 the bar | **KEEP, three changes** | References by kind, the approved locks in every gate, sound checked by measurement (a model can't listen) |
| D2 the order | **KEEP, two additions** | The first hour's sound and its seams are part of "to the bar" |
| D3 lanes | **CHANGE** | Music and seamless keep working on the first hour; the parry teach rests (it waits on the user's play, by D5's own rule) |
| D4 docs | **KEEP the cut, three things stay** | Research notes for every design call, a short "waiting on the user" list where the digest reads it, one-page briefs |
| D5 the user's play | **KEEP, one change** | A fixed route plus a short before/after reel; it checks the bar, it never blocks what the user asked for |
| D6 overhead | **CHANGE the tech watch** | Daily and lean, not weekly: the user asked for "hourly" (FB-1186) |

## D1, the bar: KEEP, three changes

**For it:**
- It's the user's own bar:
  - FB-1213: "isn't nearly as cool as our opening shot";
  - FB-1214: "Our approach is to get the most visually impressive presentation, regardless of what tricks and techniques went into them
    behind the scenes";
  - the Combat Gods films, "the closest thing to what's brewing in my head" (2026-10-17).
- The full-speed capture is FB-1233's lesson: "not sped forward in places nearly as much as you thought it did".

**Change:**
1. **References by kind, not one pair for everything.** Combat Gods is the standard for combat (look, motion, FX, sound): a chapel or a
   street has no Combat Gods still to stand beside. Use three references:
   - **presentation and places:** the opening shot (below), plus the user's own references for that place (`node dev/tools/refs.mjs
     <place>` first, the memory "search refs before asking");
   - **combat and motion:** a Combat Gods still and clip;
   - **real places:** real imagery ("real places look real").
2. **The approved locks in every gate.** Run `node dev/tools/approved.mjs`.
   - The push for "impressive" will touch approved things: the heads ("The sheet"), Vee's ribbon, the implant HUD, the parry's
     darkness per hero.
   - FB-1088 lets HQ change them with evidence and a FEEDBACK row. CS-232's rule still stands: a locked look that moves is shown to the
     user before and after, and only their yes moves the lock.
   - Today's grant ("as long as it's revertible") makes code revertible; it doesn't make a regression the user played revertible
     (AGENTS: the fastest way to lose their trust).
3. **"Watched with sound" can't be done by HQ.** The harness is silent, and no model here hears audio (the club commit: "Not checked:
   the song's filter heard").
   - Check the sound's claims by measurement against the picture: which stems and cues play when, LUFS, a spectrogram strip under the
     frame strip. That is how the trailer's tiled loops were caught (FB-1233).
   - The user's ears are the real check, on the route (D5).

**What HQ hasn't considered:** cause (2) was "gates stood in for the user's eyes". A better reference still leaves HQ's eyes as the gate.
D5's reel is the cheap way to put the user's eyes back on taste without making them test everything ("stop making me test these
things", 2026-10-13: TO TEST is for feel, look and sound only).

## The opening shot: the exact frame

**It's the title's first shot: Earth in the Sun's beam.**
- The title opens on Earth, "its ring city, its beam to the Sun" (js/title.js:6).
- Since the user's ask of 2026-10-07 it is held until the key: "an endless shot of earth until u hit start" (js/title.js:651).
- The user's reading of it, 2026-10-07: "conveys alot of lore like earth getting all the sun's love". Approved: "I love the solar
  system representation SO MUCH", and its sound: "The SFX is DAMN NEAR perfect, I actually got chills" (BOARD §5).
- **FB-1213's answer already measured the intro against "the title shot's fine detail".**

**The fixed reference:**
- **The user's own recording**, `dev/refs/title/title-run-2026-10-07.mov` at 2.0 s, cut as
  `dev/refs/title/2026-10-07_opening-shot_2.0s_user-capture.png`. It's new in this pass, untracked, for HQ to land.
- The frame:
  - the Sun a point at the top left, its gold beam striking Earth's limb;
  - Earth a dark disc with a hairline blue-lit edge, its ring city a line of tiny amber lights;
  - `> counterstance` typed, the telemetry in grey code (`// sol · to scale · epoch 7755.000`, `sun.v = 246 km/s`, `target = earth`);
  - stars, and near-black everywhere else.
- **The bar it sets, in words:** near-black with a few very bright, very fine highlights (GDD 16.6's tiny bright highlights, made for
  OLED); nothing on screen without a meaning (the beam is the lore, the telemetry is the world's code); restraint; real scale.
- **For the gate:** lock HEAD's own boot frame (the same shot, today's sky and Earth, at 1920x1080) beside the user's capture. It goes
  through approved.mjs, so it needs the user's yes (CS-232). The title has changed since 10-07 (the real sky 10-13, Earth's textures
  10-25), and FB-1213 judged it on 11-04.
- **The intro's dive starts where the title ends:** Pluto backlit with the Sun in frame (the same recording at about 27-32 s) is the
  composition to match for the dive's first seconds.

## D2, the order: KEEP, two additions

**For it:** the user meets the first hour first, and every recent complaint is in it: FB-1170 to 1174, 1213, 1214, 1215/1216, 1223,
1224.

**Add:**
1. **The first hour's sound.** FB-1225: "No music currently playing during the intro, no sfx either to speak of" (built, to test). The
   club's choir must enter only "as soon as people start dying" (FB-794). The user judges by "perceived speed, impact, weight, sound"
   (AGENTS §2). D2 lists only pictures.
2. **The first hour's seams.** FB-1170 ("Not enjoying the whole hold F to enter a new zone, it should all transition seemlessly") and
   FB-1217 ("one connected seemless experience") both came from playing the first hour. It has four place changes before home, and the
   club's door is the lead-in's vestibule (SEAMLESS). So yes, it is first-hour critical: D3 asked.

**Sharpen:** "no new story beats" should read "none the user hasn't written" (the club's lead-in page's own rule). Staging the
Storyboard's beats better is the work; the club's lead-in lines stay the user's to write.

## D3, lanes: CHANGE the list, KEEP the number

**The number is right, for focus and for the pace.**
- 44% at 55 h is about 13 points over the pacing line (55/168 × 95 = 31%).
- The memory's rule then says no new cards, only landings and fixes, until the line catches up. HQ's own figure, 0.45% an hour to land
  at 95%, is that slowdown.
- Frame the six as focus (cause 5's queue fights), not thrift: the user wants the subscription used ("maximising this subscription",
  2026-11-05; "Spare no expense", FB-1210).

**The list:**
- **Music works:** the intro's and the club's scores (D2's first addition), and the club's choir moved out of the dance loop (the thinking room's review of
  369047e6).
- **Seamless works**, on the first hour's seams only (chapel → square → streets → club's vestibule).
- **The parry teach rests.** FB-1223 is "built, to test". By D5's own rule ("polish what the user has judged before adding what they
  haven't") it waits for the user's play. Keeping it working contradicts D5.
- **Seven listed:** prologue, cast, art-style (the places to the bar, the Long Streets included), coop-a (the club), music, seamless,
  and the first-hour QA lane. That's still about four continuous at the pace, because lanes idle between turns.
- **Before any lane rests,** its work is landed or saved as a patch in git (rule 15). See "not revertible" below.

## D4, docs: KEEP the cut, three things stay

**For it:** "its also getting enormous and a drag to keep up with" (AGENTS). Moving to docs/archive/ keeps it all in git, so "Iam sick
and tired of loosing my refrences" isn't touched; the refs themselves stay.

**Stays:**
1. **Research notes for every design call, not only references the user names.**
   - The retrospective's own cause (4) is "design calls unresearched (townsfolk colour, dance styles, Earth's rings, movement gating),
     all overturned".
   - The memory "research before calls" (2026-11-04) has the user's words: "alolt of bad calls lately".
   - Cutting where research is written makes cause (4) worse. Keep the notes short: sources and the conclusion, in RESEARCH.md or the
     lane's page.
2. **A "waiting on the user" list of ten lines at most, where `digest.mjs` reads it.** "Ask in chat" is fine for asking. But every
   session starts from the digest's "what waits on the user"; archive QUESTIONS.md and that line goes blank. The answers go in FEEDBACK
   rows as now.
3. **One-page briefs for any work of more than a few commits.** HQ decides most work (the mandate), so "no plans for work the user
   hasn't decided" would mean no plans at all. A page reviewed before building is what caught the club's step 6 problems before any
   code (369047e6's review). Cut the long plans, keep the page.

**Mechanics:**
- The TO_TEST rewrite into "Play this week" keeps news.mjs's format (the in-game what's new is the user's).
- It must say "allow-drop" in its landing, or every later check fails (the memory, d5865cf1).
- Move docs and update their readers (digest, news, feedback, safe-commit's doc guards) in one landing, so no session starts on a
  broken digest.

## D5, the user's play: KEEP, one change

- **Keep:** a fixed route, the same each week (New Game → the intro → the walk → the club through the cut), so the user judges the
  same beats getting better.
- **Add:** a two-minute before/after reel of what changed on it (D1's frames), with the sound.
- **Change:** "polish what the user has judged before adding what they haven't" must never block what they asked for (FB-1224's club,
  FB-1217's seams are asks, not things to judge). The route checks HQ's bar; it isn't a queue the work waits in. The user plays when
  they can.

## D6, HQ's overhead: CHANGE the tech watch, KEEP the rest

- **The tech watch:** the user asked for more, not less. FB-1186: "we should put all bleeding edge tech coming out on an hourly basis
  around the globe". Weekly reverses it. Keep it daily and lean (the memory: "under pressure ... the tech watch run lean"), adoption
  only through a lane on a first-hour card.
- **The pacing watch hourly while lanes work, and relays only when a note needs the user: KEEP** ("a lot of information, be more
  concise", 2026-10-17).

## What isn't revertible (git can't bring these back)

1. **Lanes' unlanded work on disk.** The digest shows 150+ modified or untracked files in the shared checkout, plus the landing copies in
   `~/.cs-<lane>`. A reset that checks out, cleans, stashes or resets them loses them for good. Land each lane's work, or save it as a
   patch in git, before resting it.
2. **The user's saves and settings in their browser.** A change to the save format, or to a setting's key or the settings version, wipes
   their progress or their picks on the live site. Only with a migration.
3. **Deleting sessions.** Their transcripts are design history (the memory "origin threads"). Rest or archive, never delete.
4. **Rewriting git history** (slimming the repo, force pushes). That's against rule 15 and "everything in git", and breaks every copy.
5. **Anything published:** a trailer upload, a post. Releases stay the user's (FB-1230 speaks of "our first ever released trailer").
6. **Quota spent.** A reset that redoes work across many lanes spends the week for good. The pace above.
7. **A regression the user plays.** The code reverts, their trust doesn't (AGENTS' opening lines; rule 12). That's why D1 has the approved locks.
