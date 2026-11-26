# Testing and the tools: how to see what you built

Moved here from AGENTS.md §8 on 2026-10-05. AGENTS.md §5 has the short table (a change → the cheapest evidence); this is the
detail. How the tools came to be: docs/archive/TOOLING.md (history, not instructions).

## The perception tools (2026-10-05): look with these, not with the game's look

The game's look (dark silhouettes, bloom, rain) was chosen because it hides flaws ("makes the animations look WAY better than
they are"), so it hides them from you too. Vision models are also weakest exactly where a pose or a swing needs judging (depth,
motion between frames). These show the same things as text and plain pictures. Use the beauty frame last, to confirm.

| What | Command | What you get | Cost |
|---|---|---|---|
| A clip or pose, in words | `node dev/tools/pose-read.mjs slash1` (`--brief`, `--build vee`, `--attacks`, `--list`, `--lint`: the body's checks over every clip) | each key in body terms, the motion in 60 fps frames, the blade's speed and path, the craft checks (fastest at contact, wind-up slower than the cut (on Vee's body read at her in-play pace, player.windWarp's 62%, as the user sees it: since 2026-10-25), the swing plane (a reading judged on the x-ray to be the pose's own is allowed per clip, with the reason, in pose-lib.mjs's ALLOW: since 2026-10-26), the hit window against the drawn blade, IK clamps; since 2026-10-15 the body's own: a joint folded past a body's range, the tip doubling back between keys, the weight outside the feet at a key, a foot moved on the ground without lifting) | 0.05 s, ~1k tokens (~150 brief) |
| A clip, as a picture | `node dev/tools/pose-sheet.mjs slash1` (`--frames 4`; `STANCE,GUARD` for poses) | the x-ray: back/side/top sticks, R red, L blue, blade yellow, the tip's path, IK rings, the hit area → `dev/shots/pose_*.png` | ~1 s, ~1k image tokens |
| **The live eye** (any move, any frame, any angle, the real bodies and effects) | `node dev/tools/eye.mjs take <name> --hero vee -- "E.hold('KeyW'); E.run(1.2)"`, then `chrono <name> --cam side --follow` (many frames in one picture, silhouettes tinted by time, the paths of the tip, hands, feet and hips at every 1/60 s), `shots <name> --frames 12,30 --cams play,side,plane`, `keys <name>`, `words <name>` | one game page kept open (dev/eye.js): a take replays exactly to any frame; the motion's own keys (extremes, the fastest blade, hits) | ~8 s to start, then 1-4 s a look |
| Pose by intent | `node dev/tools/pose-solve.mjs dev/cards/<move>.mjs` (dev/cards/README.md) | each key's goals in body terms (hand here, blade that way, hips this low) solved into channels by damped least squares through the game's solver, the fold floors, the reach and the blade kept out of the body; the clip as code to paste, each goal's miss, pose-read's checks | ~0.1 s |
| Did a pose move? | `node dev/tools/pose-golden.mjs` (`--against HEAD`: how far, in cm and degrees) | every pose, clip and attack solved at 120 Hz, all 42 channels and every joint at full precision, against dev/golden/poses.json; in the check as a warning | 0.3 s |
| Every clip's reach | `node dev/tools/clip-lint.mjs` | IK clamps (on the body that plays each clip), angle wraps, missing contacts | 0.1 s |
| A body | `node dev/tools/run.mjs dev/scenarios/model-sheet.js --arg hero=vee` | four views on a neutral card, silhouette and shaded, plus widths every 10 cm | ~10 s, ~900 image tokens |
| A body edit, before and after | `node dev/tools/run.mjs dev/scenarios/onion.js --arg hero=clyde --arg part=upper`, edit, then the same with `--arg cmp=1` | five sides as silhouettes: black where both are body, red what the edit took away, blue what it added (part: head, upper, full, feet) | ~15 s a run |
| A body from every side, by hand | the game's own model viewer: title → Model viewer (or pause, or `#viewer`); `dev/scenarios/viewer.js` drives it | the real hero posed by the game (turnaround, idle, walk to rush, jump), any angle, slowed or held; a grey sheet with lines a head apart; the silhouette | |
| A hero's basics in play | `node dev/tools/run.mjs dev/scenarios/moves.js --arg hero=clyde [--arg xray=1] [--arg only=run,stop,pivot]` (2026-10-07) | per move (idle, walk, run, strafe, backpedal, start and stop, a turn about, turning on the spot, jump, slide) frames from the side and the play camera, and the numbers (the hips' and head's rise and fall, the hand's travel, a planted foot's slip); `xray=1`: the joints as sticks from the side, the front or above, the gun gold, each foot's trail (a planted foot a dot) → `dev/shots/moves_<hero>_<name>_<move>.png` | ~30 s |
| An effect | `node dev/tools/run.mjs dev/scenarios/fx-booth.js --arg fx=heavy` (or `--arg code="FX.burst(...)"`) | the effect alone on black, every frame in one time-coded image, a 1 m bar; the screen in numbers every 4 frames | ~5 s, ~700 image tokens |
| What a frame shows | `node dev/tools/frame-metrics.mjs dev/shots/x.png` | mean light, % lit, % clipped, % near black, the tint of the darks, the hues of the brights | instant |
| A sound | `node dev/lab/report.mjs sound "Sound.parry({})"` | loudness in LUFS (and on a phone model), the start at 1 ms (click, then build), energy by band, a spectrogram | ~2 s, ~400 tokens |
| Can you hear it in a fight | `node dev/lab/report.mjs mask "hit;;parry"`, `... bed`, `... sheet [regex]` (2026-10-12, below; the bed and deep-take hooks went 2026-10-13 with CS-228, so these fail until rewired) | each sound's margin over a busy fight in its own band, laptop and a simulated phone, with the fight bed off, low and full; the flags (mostly bass, nothing above 150 Hz, a soft-starting hit, a riser that doesn't build); the fight bed's own audibility and how alike the fight's sounds are; a contact sheet of every sound | ~1 s a sound; the sheet ~5 min |
| The camera | `node dev/tools/run.mjs dev/scenarios/cam-trace.js --swiftshader` | one line per moment of a fight: yaw drift with no input (rule 5), shake, punch, FOV, distance, who covers whom | ~10 s, <1k tokens |
| The phone | `node dev/tools/run.mjs dev/scenarios/phone.js --size 852x393 --screenshot phone` | the whole page as the player sees it, touch buttons included (`__shot` can't see HTML) | ~5 s |
| The phone, by real touches (FB-747, 2026-10-25) | `node dev/tools/phone-touch.mjs --matrix` (the dev server on 8765; `ONLY=<size regex>`, `FULL=1`) | ten sizes (Safari, Safari with iOS 27's tab bar, a Home Screen app's full screen, Android) sideways and upright, both heroes, both schemes: every button on the screen, under no other and nothing over it, a real tap on each presses its action; at four sizes the stick, the camera, two thumbs, the ability wheel dragged, the swap, pause. `--menus`: every menu a phone reaches, measured (tap targets, off the screen, key words) | 10-60 min on a busy Mac |
| The real iPhone Safari | the iOS 27 simulator (memory: ios-simulator): `xcrun simctl openurl <udid> "http://localhost:8765/?agent#playground/1/vee"` (`?agent` silences the game), rotate and drag with the simulator tool's `touch_path`; shut it down when done | iOS Safari's own touches, toolbars and safe areas | minutes |
| Safari's engine (the iPhone's) | add `--webkit` to `dev/check.mjs` or any `run.mjs` scenario (once: `npx playwright install webkit`) | the same checks and frames in desktop WebKit, for what Chromium hides; co-op is skipped there (no local link without STUN) | as Chromium |
| A refactor changed nothing | `node dev/tools/run.mjs dev/scenarios/fingerprint.js` before and after | two hashes per segment of a fixed script for both heroes: `segments` (7 channels to 4 places, as before) and `poses` (every channel and joint, full precision); since 2026-10-15 also both heroes' locomotion (idle, walk, run and stop, dash and sprint, strafe and back, turns, jump, slide). dev/golden/fingerprint.json holds a run's hashes | ~10 s |
| Everything works | `node dev/check.mjs` | syntax, the boot list, the build, the clips, code hidden in comments, the feedback ledger, ~35 game checks headless, both co-op scripts over a real link, the baseline | ~30 s |
| Everything works, while another session is editing the tree | `node dev/check.mjs --snapshot` | the same check on a frozen copy of the index (HEAD plus what you staged): stage your files, run it, commit. Another session's half-written files can't change the tree under the check, and never again excuse skipping it (2026-10-12) | ~30 s + the copy |

## Can you hear it: masking, the phone, the contact sheet (2026-10-12, CS-230)

The user, 2026-10-10 (FB-517): "I don't know what fight bed is doing, I can't tell... It's all the same." A sound measured alone says
nothing about whether it reads in a fight. `dev/lab/mask.js` (driven by `dev/lab/report.mjs`) renders a sound through the game's whole
chain and puts it over a **bed**: a seeded, busy fight of our own sounds (`FIGHT`: the hero swinging, hitting, stepping, dashing, three
enemies stepping, swinging, being hit, blocking, a tell, a parry, a kill; about two hero actions and one enemy action a second; `--busy`
scales it), the fight bed at off, low or full (the game's bed went 2026-10-13 with CS-228; the tool's hook with it), and music if one is given (`--music file.mp3 --music-db -14`: a fight has none today;
Music holds only the prologue's lullabies). The method is borrowed from opus-sound-layer (MIT, a video-SFX tool built on recorded samples,
so none of its code or samples: rule 9).

- **The margin**: per octave band (63 Hz to 16 kHz), the sound's loudest 100 ms against the bed's typical moment (its 75th percentile
  frame), in dB. Its own bands are those within 12 dB of its strongest; the margin is the best of them ("it pokes out somewhere").
- **The bar** (`BAR`): +3 dB for an everyday sound, +6 for a big hit (`KIND` sorts the names), and a detail (steps, cloth, ticks) is
  flagged only past 10 dB under the fight. Why: opus-sound-layer uses 1.5 dB a band and 3 for big hits. An octave is wider than the ear's
  critical band, so a sound narrower than its octave is clearer than our figure (the numbers are conservative), but a fight sound has to
  read, not just be detectable. Calibrated on what the user said: the approved parry, the dive and the level-one Counter clear the
  fight by +23 to +25 dB; the swing the user approved but called "a bit too quite?" in game sits at +1.4. The bar sits between.
- **The phone**: a 4th-order high-pass at 400 Hz and a roll-off from 10 kHz (`PHONE`), applied to the sound and the bed, and the
  margins again; on the phone a sound's own bands are still judged against its laptop strongest, so the crumbs of a bass sound don't
  count ("gone on a phone"). Since 2026-10-12 the phone's numbers are information, not flags (the user: "all sounds that work on mac
  work on my iPhone"); `--phone` makes them flag again. The game's own phone help (the exciter in `buildGraph`: the subs near 70 Hz driven into
  160-900 Hz harmonics, on touch screens only) is added before the speaker. A model, not a measured iPhone; stricter than audio-analysis's 200 Hz `lufsPhone`, which stays as it was.
- **The flags**: mostly bass (over 50% under 150 Hz), no body above 150 Hz (under 10%), a phone loses more than 10 dB, a hit with a
  soft start (no click within 5 ms and over 15 ms to its peak), a riser that doesn't build (its last third under 3 dB over its first).
- **Commands**: `mask "a;;b"` (each sound with the fight bed off, low, full); `bed` (Q154: the fight
  bed's typical moment against the fight's, per band, what it adds, and how alike the fight's sounds are in shape); `sheet [regex]`
  (every name in the `SFX` registry, the deep takes and `EXTRA`, one tile each sound: envelope over spectrogram, the margins and flags,
  green, amber (flagged) or red (under its bar) → `dev/shots/mask_sheet_N.png` and `dev/shots/mask_table.md`).
- **Extending it**: everything is a table at the top of mask.js: `BAR`, `KIND`, `FIGHT` (the bed's events), `EXTRA` (calls the registry
  doesn't name, heavier versions, a registry name's arguments), `PHONE`, `BANDS`.
- **The two hooks are gone**: `Sound._deepOff(name, o)` and `Sound._bedOff(mode, E)` played a deep take and the fight bed into an offline
  render at the game's levels. Both left js/audio.js with the SFX pass (CS-228, 2026-10-13), so `mask`, `sheet`, `bed` and `levels` in dev/lab/ call a function that no longer exists until they are rewired or retired.
- **The pre-roll (a bug this found)**: an offline render's master compressor starts clamped; a sound made on the render's first sample
  lost up to 26 dB in its first 20 ms. `Sound._render` now starts the sound 0.25 s in and returns the buffer from there (`preroll: 0`
  is the old way). Every number measured through `_render` before 2026-10-12 understated a sharp sound's start, including the deep
  sounds' level matching of 2026-10-09 (dev/sound/booth.html measured the refs that way): QUESTIONS 157 (answered 2026-10-13, archive QUESTIONS (docs/archive/QUESTIONS_to_2026-10-13.md)).
- **Not modelled**: the rain and the ambience under a fight, the partner's sounds in co-op, the parry's dip and the hush ducking the
  bed (each piece is rendered through the chain on its own and summed, so the compressor never reacts to both at once).

**The browser pane (2026-10-06):** look at the game there through the local server, never the deployed site (the user: "Test it local my guy"): `preview_start` with `counterstance-node` (`node dev/serve.mjs 8765`, dev/serve.py's twin: no cache, `/shot`, `/lab`). The python3 config can't start from the pane (Xcode's python3 may not read ~/Documents); the first Node launch waits on macOS's Documents prompt. `#viewer` in the address opens the model viewer. Routes and the agents' profile: the next section.

## Which browser, and the address's switches (2026-10-14)

Every browser an agent opens the game in must be silent and must never touch the user's state (their defaults, their first-visit
intro, their What's New record). Which switches are on depends on the browser:

**One door (2026-10-14).** The user, after a week of it: "I have been having an excessive amount of issues with your use of headless
browsers ... The mouse hijack, the lag, the audio and now making my dock look insane". Every browser a script launches gets
Playwright from `dev/headless.mjs`'s `playwright()` (or `open()`), and that launch is always **headless** (a window takes the focus
and the cursor), **muted**, **out of the Dock** (the audio service in-process) and Playwright's **headless shell**, never the Chrome
app. Every run starts at once, at full speed: the only thing that holds it is the **quiet switch** (below), while the user has it on.
(The browser slots, their budget by cores and memory, and backstage on the efficiency cores, built 2026-10-12 to 10-14 for the MacBook
Air, were taken out 2026-10-16, e0f3252; the user on the MacBook Pro: "undo that whole performance thing, I am having to wait faar too
long for small requests". With no queue, several sessions' browsers can share the machine, so `SLACK` doubles the hang guards.)
- **The hook** `.claude/hooks/browser-door.mjs` refuses an agent's other doors: a script that imports Playwright itself, `--headed`,
  `open <url>` or `open -a <browser>`, a browser binary run by hand, Playwright's or Puppeteer's CLI (`install` is fine),
  any `CS_BROWSER_JOBS`, `HEAR=1`, `CS_FG=1` outside the timing tools, the Chrome DevTools MCP. Only when the user asked for
  exactly that in chat (to watch a run, to hear one): `CS_USER_ASKED="<their words>"` in the command. Its cases:
  `node dev/hook-tests/browser-door.mjs` (check.mjs runs them, with a scan for any dev script that launches outside the door).
- **Waiting costs nothing; polling does** (the user, 2026-10-14: "isn't that costing my my usage???"). A model is billed
  per turn, not per minute: a run held by the quiet switch, or started with `run_in_background` and left until the notification, spends no
  tokens however long it waits. A loop of "is it done yet?" checks spends a turn (the whole conversation re-read) on every check. So:
  start a long run in the background and wait for its notification, or one blocking command (`until ! kill -0 <pid>; do sleep 10; done`);
  never a sleep-and-check loop of tool calls.
- **The quiet switch, for the user:** `node dev/tools/quiet.mjs` ("I'm playing": every agent's run waits until it's off, never
  skips; it ends by itself after 2 hours; `on 45`, `off`, `status`).
- **Claude's browser pane** renders the game inside the Claude app, on the same machine: for looking at a page or a menu, then
  close the tab (`tabs_close`) when done; anything measured or captured goes through `dev/tools/run.mjs`.

| Browser | How it's recognised | What it gets by itself | Add |
|---|---|---|---|
| The harness: `node dev/check.mjs`, `node dev/tools/run.mjs`, the trailer recorder | `navigator.webdriver` | muted (`dev/headless.mjs`'s door adds `--mute-audio` and, for WebKit too, sends every AudioContext into a gain at 0; `HEAR=1` only when the user asked to listen), never writes `js/defaults.js`, ignores the shared defaults (the code's numbers: runs repeat; `?shared` to load them), no shader burn, the descent off (`window.__descent = 1` in a scenario turns it on). Scenarios call `Game.start`/`Game.startPlayground` directly, so the title never matters | nothing |
| Claude's browser pane (`preview_start counterstance-node`) | its user agent says `Claude/` | the agents' profile (`js/util.js` AGENT): silent, never writes `js/defaults.js`, straight to the menu with no key and no intro (the first time too), no What's New, no shader question | a route (below) to skip the menu too |
| The Chrome DevTools MCP | removed 2026-10-14 (it opened the full Chrome app; the hook refuses it) | | |
| Claude in Chrome: the user's own Chrome | nothing: it IS the user's browser | nothing | `?agent`, and know that settings you change still land in the user's own browser storage: prefer the pane |

The switches, all read from the address:

| Switch | Does | Where |
|---|---|---|
| `#playground/3` `#arcade/20` `#town/yard` (`#town`: the list) `#story` `#continue` `#settings`, + `/vee` or `/clyde` | straight into a mode, past the intro and the title, silently; the intro isn't marked seen. The address then follows play once a second; setting `location.hash` while playing switches mode with no reload. `?room=` beats a route | `js/route.js` |
| `?agent` | the agents' profile anywhere | `js/util.js` |
| `?sound=1` `?intro=1` `?news=1` `?burn=1` | inside the profile, bring one thing back to test it on purpose (sound, the intro, What's New, the shader question) | `js/util.js` agentWants |
| `#viewer` | the model viewer (dev host) | `js/menu.js` |
| `#cycle` `#cycle/2` `#cycle/3` | the cycle's flight (CS-030): its route's legs, from home, the chapel square, the quarantine line; Vee at the bars, Clyde behind | `js/route.js`, `js/cycle.js` |
| `#dev` | asks the developer password (unlocks the making tools on the public site) | `js/util.js` DevGate |
| `?bloom=old` | the title with the old bloom (three's UnrealBloomPass) instead of the round one, on localhost; B flips them live (2026-10-14, while the round one is compared) | `js/title.js` setBloom |
| `?public` | plays as the public site on localhost: the making tools hidden, nothing written | `js/util.js` DEV_HOST |
| `?nosw` | the installable app's offline copy taken away: its service worker unregistered, its cache emptied (CS-055); `sw.js?b=kill` does the same from the worker, for a build that must take it back from every device | `js/main.js` |
| `?perf=auto` `?device=name` | localhost: a measuring bot plays the arcade fight (never dies, closes on the nearest enemy, attacks) and 35 s in files the F3 report in `dev/perf/` (CS-139; `xcrun simctl openurl <udid> 'http://localhost:8765/?perf=auto&device=iphone15pro-sim#arcade/5/vee'`); `device` names the report's device | `js/hud.js` PerfBot, Perf.report |
| `?impact=ab` `?blood=1` | localhost, with `?perf=auto` (`?blood=1`: the cap laid in blood, the stain kind, instead of scars): the impact system's cost on that device; 5 s in, the cap of scars (96) is laid round the hero and drawn and hidden in turns of 60 frames, and the report's last lines give both halves' frame times and the scars' own GPU time (drawn alone, each render waited for), CS-239; `xcrun simctl openurl <udid> 'http://localhost:8765/?agent&perf=auto&impact=ab&device=iphone15pro-sim#arcade/5/vee'` | `js/impact.js` Impact.bench, benchGpu |
| `?scene=name` `?crowd=N` | localhost, with `?perf=auto`: `dev/perf-<name>.js` stages what is measured, once, at the run's start (the simulator has no hands, so a scene comes by its URL). `scene=crowd`: N of the cast (20 by default: two thirds the seven kinds fought round the hero, a third people and townsfolk past the far tier's 25 m), `crowd=0` the same with none (CS-191) | `js/hud.js` PerfBot, `dev/perf-crowd.js` |
| `?nowrite` | never write `js/defaults.js` (already true in the pane and the harness) | `js/input.js` |
| `?shared` | the harness loads the shared defaults | `js/input.js` |
| `?room=name` | joins a co-op room (an invite link) | `js/net.js` |
| `?gl=1` | The same renderer (three r187) on its WebGL 2 backend, as browsers without WebGPU get it (`?gpu=0` the same). r170's WebGL renderer is gone (2026-11-26). | `index.html`, `js/webgpu/boot.js` |
| `?places=0` / `?places=1` | Use the older place layouts or the authored plans (default on both r187 backends). | `js/town.js` |
| `?cmodel=1` / `?cmodel=0` | Enable or remove Clyde's Meshy model. The choice persists across reloads. | `js/modelskin.js` |
| `?crig=1` / `?crig=0` | Enable or remove the rigged Clyde model. It takes precedence over `?cmodel`. | `js/rigwear.js`, `js/modelskin.js` |
| `?ccloth=0` | Hold the model's hair, rope and clothing rigid for this visit. | `js/modelskin.js` |
| `?bot=1` | the co-op stand-in's own copy (Pause → Co-op stand-in opens it; not by hand) | `js/bot.js` |
| `?partner=1` | localhost: the solo partner joins in any mode (the phone's measurement: with `?perf=auto`, the report's `partner:` line is its own game's cost a frame on the page's thread); the campaign brings it by itself (Settings → Partner) | `js/bot.js` Bot.watch |
| `?seats=N` `?far=0` | localhost, measuring only: N puppet heroes (up to 5, Vee and Clyde in turn) round you 6 to 22 m out, wearing your pose, the page muted: what a phone draws with six of you; `?far=0` turns the far body off (a figure past 11 m drawn one call per material) to compare; with `?perf=auto` on the simulator, the phone's frame at six seats (CS-227) | `js/seats.js`, `js/farbody.js`, `dev/farbody-check.mjs` |
| `?devdescent` | the descent's previs on the title | `js/title.js` |

A new browser, tool or switch: add it to these tables in the same pass.

## Approved, locked (2026-10-13, CS-232; AGENTS rule 12)

`node dev/tools/approved.mjs` draws every look the user approved (`dev/approved/manifest.json`, with their words) and compares it with
the frame kept when they approved it (`dev/approved/<name>.png`). A look that moved gets `dev/shots/approved-diff-<name>.png` (approved |
now | where it moved) and the exit code 1. **It's a question for the user, never a silent re-approval:** show them before and after;
only their yes runs `node dev/tools/approved.mjs approve <name>`, which draws the lock from a clean `git archive` of HEAD (or `--at <commit>`),
never the working copy, and keeps the commit and the PNG's sha256 in `<name>.lock.json` beside it; the check's `approved locks` fails on a
PNG without one or copied over by hand (2026-11-05: 09ee73a6's clyde-parry lock came from a dirty working copy, 9.7% off every commit). SwiftShader and seed 1, so the same build draws the same pixels; a new
shot goes in only once it draws the same twice (through the title or the model viewer it didn't; the HUD isn't in the shots while
CS-202 changes it). About 3 minutes; `node dev/check.mjs --approved` runs it too. Run it after touching a body, an outfit, the parry's
look or the renderer. Locked: both heroes' model sheets, Clyde's lit limb on a parry.

## The moment: the user's play, replayed exactly (2026-10-12, CS-232)

Every fight is recorded (`js/replay.js`): its start (the mode's entry, the seed, the leftovers of the last fight, the settings), then
every frame's clock and devices and whatever arrived between frames (presses, and calls from menus and keys: a summon, a station, a
setting, a pause). The user presses **`** (or Pause → Save this moment), types what happened, and the fight so far is saved: on
localhost straight into `dev/moments/`, anywhere else as a download (`cs-moment-<date>-<hero>.json.gz`; on a phone, the share sheet).
- `node dev/tools/moment.mjs import` brings them in from ~/Downloads, the notes into TEST_FEEDBACK.md with the file's name.
- `node dev/tools/moment.mjs latest --sheet` replays the newest one headless and shows the 10 s before the mark (`--before`,
  `--after`, `--every`); `--video` makes an MP4 (ffmpeg); `--frames` keeps every frame. It always says whether the replay held: a hash
  of the fight (the hero, Weight, every enemy, the dice) every 60 frames, against the one the game wrote.
- **What it can't replay exactly:** co-op (the partner and the link aren't recorded: it plays without them), touch's own helpers (tap
  to lock), and anything that reaches the fight from a menu that isn't in `Replay.CMDS`. **A new menu button or key that changes the
  fight goes through a named call listed there** (playground.js's `PG.addWeight` is the pattern), or a moment that used it drifts.
- **The replay theatre** (`js/theatre.js`, Pause → Watch the last 10 seconds / Watch a moment file): the user's view of the same thing, in the game; it plays the fight again from its start (a frame back re-runs it), draws the free camera without touching the game's (`R.render` wrapped), and leaving plays the fight you were in to where you left it. The check `theatre` proves you come back exactly.
- **Stutters** (`js/stutter.js`): every frame timed; one past 25 ms and twice the recent median is kept with its tags (shaders, meshes, textures compiled or uploaded on it; a GC in Chrome; sounds rendered on the main thread; the sim's catch-up; our code or outside it) and what the fight held. F3 shows the ranked causes, a moment carries the log, `node dev/tools/stutter.mjs <moment>` ranks it (older moments: their long frames, from the frame times). The check `stutter`.
- **The live mixer** (`js/mixer.js`, Pause → Sound mixer): the game's calls to `Sound.<name>` gated by kind (parries, enemies' warnings, hits, Counters, your attacks, movement, abilities, the UI; by name, the first pattern that matches), mute or solo, a stop always through; the music's level; the last sounds by name. Wrapped only once it opens. The check `mixer`.
- **The fight report** (`js/report.js`, Pause → This fight's report): each pressed parry's time against the blow (the window opens 150 ms before, the grace 70 ms after: combat.js), each blow that landed and why (no press; pressed N ms after contact; pressed too early, its window closed), blocks, dodges, the streak and the Wall. Reads the fight, changes nothing. The check `report`.
- **The solo partner** (2026-10-26, `js/bot.js`): the stand-in as the solo campaign's second hero, linked inside the page (`Net.linkLocal`, a MessageChannel: no WebRTC, so iOS Safari links too); it draws nothing (`Game.noDraw`); `Partner.local.on()` / `off()`. Its test runs in real time, not the stepped harness (the harness's page crashes when the frame boots): `node dev/partner-solo.mjs [--shots]`.
- **The co-op stand-in** (`js/bot.js`, Pause → Co-op stand-in): a second copy of the game in a hidden same-origin frame (`?bot=1`) joins as the guest over the real WebRTC link (`Net.host/join/accept`, no ICE servers on one machine), draws nothing, plays nothing, writes nothing to storage; `BotBrain` plays it (follows, fights the nearest, parries 70% of blows). Its globals are reached with `frame.contentWindow.eval(name)`. Tried in the browser pane: joined in 12 s, killed three enemies in 25 s with no desync.
- **The desync alarm** (`js/desync.js`): each side, twice a second, from what's already sent: the partner's word still arriving, the same mode; on the guest, the host's enemies arriving, none only it has, no copy over 3 m from the host's. Two seconds wrong is an alarm: logged (moments carry it); with the tools on, a HUD line and the moment saved, once a minute at most.
- **The defaults are set in play** (CS-235, `js/input.js` DefaultsSync): on the dev server (`dev/serve.mjs`) a change to a shared setting or a Tuning number writes `js/defaults.js` at once. Your browser pane never writes (the agents' profile), nor does the harness (`navigator.webdriver`); anywhere else, `?nowrite`. Before a commit, read `git diff js/defaults.js`: the user's tweaks are theirs to ship, a stray one of yours isn't.
- **Where the tools show:** on localhost and on a device unlocked with the developer password (`DEV_HOST`, util.js `DevGate`: the title's build id tapped 7 times, or `#dev`). Players keep Watch the last 10 seconds, so the recorder runs everywhere.
- The check `moment` records a fight and replays it in the same page; `node dev/tools/moment.mjs selftest` (or `check.mjs
  --moment-pages`, 30 s) replays in a second page, the way a saved moment is.

## GitHub runs the check (CS-152, 2026-10-25)

`.github/workflows/check.yml` runs `node dev/check.mjs --snapshot` (the way safe-commit runs it) on every push to `main` and every pull request: Node 22, `npm ci`, Playwright's Chromium with its system libraries, a 6 GB `/dev/shm`, no LFS (the check never reads `dev/refs`). The suite runs as sixteen jobs, because the page's memory grows with every check and one browser running them all ate the 8 GB, GPU-less runner in six minutes (the runner then reports "received a shutdown signal" and every check after reads "browser has been closed"; the log's `[load]` lines show it). The jobs: `--part 1/12` to `12/12` (a twelfth of the page checks each), `--part pencil` (the one check that draws composer frames, alone: `ISOLATE` in `dev/check.mjs`), and three co-op jobs (`--part coop=town,prologue` runs just those scripts). The static steps run in each. On CI the browser also gets `--disable-audio-output` and the hang guards are twice as long again (`CI` in `dev/headless.mjs`).

**What the gate covers, and what it does not (HQ, 2026-10-25).** The job `check` is green only when the 13 page jobs are: syntax, the boot list, the build, the clips, the feedback ledger, the hook tests, and every page check. **The co-op scripts are local only:** the three co-op jobs run on every push and show their result, but are `continue-on-error` and never the gate, because two software-GL browsers on the runner's two cores don't finish (prologue hit its 480 s guard against 57 s on a Mac; one group hung for an hour). safe-commit runs them on the Mac before every push. Also not on the runner: the baseline comparison (`--part` skips it) and WebKit.

Run it by hand from the Actions tab or `gh workflow run check.yml` (`-f only=<check>` runs one check in every job); read it with `gh run list --workflow check.yml`. Locally the same split is `node dev/check.mjs --part 2/12`.

A check must not lean on what an earlier check left behind (`soundSpam` did too: its busiest sound was 12 to 21 a second by the order, against a limit of 20, so it now runs three seeds and takes the median; its margin is thin. `moves` did: it passed only after `heavy`, whose shots had started a fight, so Clyde turned with the camera; alone he doesn't. It now starts the fight itself). `--part` is how to find the next one.

**Holding the deploy needs the user's dashboard** (a repo file can't do it; `vercel.json` has no "wait for a check" key). Vercel → the project → Settings → Git → **Deployment Checks** (Pro plan), add the GitHub check `check`: production is then promoted only when it passes. Ignored Build Step is not a substitute (it can't see the check). The fallback, if the plan has no such row: turn off Vercel's Git deploys for `main` (`"git": {"deploymentEnabled": {"main": false}}` in `vercel.json`) and add a `deploy` job to the workflow with `needs: check` running `vercel deploy --prod`, with `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` as repo secrets; the user chooses that one, because a mistake there stops every deploy.

## Testing: the harness

**The quick way: `node dev/check.mjs`** (or `npm run check`). One command, no browser tab, the same answer on every machine, and it works in a cloud session too:
- it checks syntax, the boot list and the build; lints every animation clip through the real solver (`clips`: limbs that can't reach, blade angles that wrap); checks that every line of the user's feedback is in `docs/FEEDBACK.md` (`feedback`); then boots the game headless (Chromium through Playwright, three r170 from `node_modules`) and runs every check in `dev/checks.js`: the modes, the stations, each enemy, the parry, each Counter, each ability, movement, bindings, determinism, restarts, charge level 3 in both modes, the two finisher kills, the cutscene;
- options: `--only a,b` · `--changed [js/x.js,...]` (the static checks, then only the page checks and co-op scripts the changed files are read by, from `dev/tools/impact.mjs`'s map: each js/ file's globals against the names each check reads, derived on every run; no list: what's changed on disk against HEAD; `node dev/tools/impact.mjs js/x.js` shows the pick, `--map` every file's counts; for the reruns between landings, the landing's whole check stays the proof) · `--perf` (draw calls, triangles, shaders compiled mid-play; a few minutes) · `--shots` · `--bench` (the defence benchmark) · `--save-baseline`;
- results in `dev/shots/check.json`; exit code 1 on any failure;
- **no browser queue (since 2026-10-16):** every run that launches a browser through `dev/headless.mjs` (`check.mjs`, `run.mjs`, the lab, the sheets, the trailer) starts at once, headless, muted and out of the Dock (above, "One door"); it waits only while the user's quiet switch is on, and prints so. The trailer recorder keeps its own one-at-a-time lock.
- **set up once per machine: `bash dev/tools/setup.sh`** (`npm run setup`): the node tools, Playwright's Chromium, and the Python environment for reference tracking. On Windows it runs in Git Bash (2026-10-15): python 3.12 from the py launcher or uv, `dev/.venv/bin` a junction to the venv's `Scripts`, so every `dev/.venv/bin/python` in the tools works as written; the repo is LF everywhere (`.gitattributes`), whatever Git for Windows' autocrlf says. A cloud session's SessionStart hook installs the node part. The cloud container can't reach jsDelivr, which is why three comes from `node_modules` there.

**One experiment, headless: `node dev/tools/run.mjs dev/scenarios/<name>.js [--arg k=v]`.** A scenario is a file of harness code (the helpers below are in scope; `return` a result); it runs on the machine's real GPU (Metal on the Mac), so captures look like the game. `dev/scenarios/smoke.js` is the example. Use this instead of the preview pane for anything you'd have typed into a console.

**Proving a refactor changes nothing: `node dev/tools/run.mjs dev/scenarios/fingerprint.js`.** It plays a fixed script for both heroes (Vee's string, launcher, charge, level 3, the wheel, parries, a Counter; Clyde's shots, gun-fu, breaker and reload, a form, parries) and folds every frame's body, pose and enemies into a hash per segment. Same code, same hashes, every run (it reseeds per segment, `__reseed`). Run it before and after: any segment that changes changed behaviour. `poses` catches a body that moved by a hair where `segments` (rounded, 7 channels) can't; the clips themselves are the pose golden's (`node dev/tools/pose-golden.mjs`, no browser). Making a 3D object draws random numbers for its id, so building something earlier or later shifts the sequence (build it before the script starts).

**Animating from a reference** (the user, 2026-10-01: "If I give you a refrence you should be able to animate it 1:1"). Setup once per machine: `bash dev/tools/setup.sh` (`--node-only` skips the Python half: a venv in `dev/.venv` with MediaPipe **0.10.21**, as 1.0.1 crashes on macOS). The clip goes in `dev/refs/NAME/` (git-ignored: references are never committed or served).
1. **Track:** `dev/.venv/bin/python dev/tools/ref_pose.py CLIP --out dev/refs/NAME [--t0 a --t1 b] [--people 2]` → `pose.json`, `frames/`, and `check.png` (every skeleton over its frame: **look at it first**, a wrong detection is obvious there).
2. **Convert:** `node dev/tools/pose-to-clip.mjs dev/refs/NAME --pick t:x,y --t0 a --t1 b --name clipName [--grip 0] [--blade bY,bP] [--air]` → `clip.js` (paste into anims.js), `keys.json`, `report.json`. Retargets by bone direction on our proportions, solves every frame with the game's own `solveRig` (`rig-node.mjs`), reports the error per bone and joint and where the holds and the strike are. `--grip 0` when the reference's hands meet with no sword between them (Victor's overhead: 8.4° → 5.2° RMS).
3. **Look:** `node dev/tools/run.mjs dev/scenarios/compare-ref.js --arg ref=NAME [--arg every=2] [--arg clip=A.name]` → `dev/shots/compare_NAME.png`, each reference frame beside our figure (`clip=` poses an existing clip instead).
4. **Into the game:** paste the clip, mark its contact (`markers: { contact: t }`), then the harness and `node dev/check.mjs` (the `clips` lint).

Its limits (say them in a report): the sword is a guess (it follows the forearm or `--blade`; check it by eye); a camera cut needs its own `--pick`; no travel (lunges and blinks are authored in the attack); depth is the weakest axis; holds come from jittery hand speed; motion blur and anime lose the tracker (then pose by eye with `dev/scenarios/pose-side.js --arg poses=A,B`). Never call a pose done from the numbers alone: look at the comparison sheet.

**The user's feedback:** every line of `TEST_FEEDBACK.md` gets a row in `docs/FEEDBACK.md` (FB-###: their words, then built / approved / open card / question / noted). `node dev/tools/feedback.mjs` lists anything missing. Do this first when a new batch arrives, before building.

What the checks can't judge is feel, a pose or a sound: those still need frames you look at, and the user.

**The Lab** (`dev/lab/`, http://localhost:8767/lab through `dev/serve.py`): creative tools on top of the running game, for the user and for you. Sound (render, see, compare and build sounds from `audio.js`'s own kit), Particles (every FX call, a composer, fire on every parry), Cloth (rope tuning, a better solver, a cape), Motion (pause, step, fixed cameras, paths, a move measured: blade speed vs the strike key and the hit, IK clamps, a clip lint), Music (the user's stems mixed by the fight's heat). **Headless:** `node dev/lab/report.mjs sound "Sound.parry({})"` (a spectrogram and the checklist), `motion s1 s3` (a chart and numbers), `smoke` (every tab; run it after changing the Lab). Use it before changing a sound, an effect or an animation: measure first, then change, then measure again. The research behind each tab: `docs/archive/TOOLING.md` §5.

**By hand, in a page.** The in-app preview pane often doesn't fire `requestAnimationFrame`, and its screenshots time out. So the game is driven on a fake clock:

```
python dev/serve.py 8767          # no-cache server; saves captures to dev/shots/
# open http://localhost:8767, wait for the page to finish loading (Game must exist), then in the page:
await import('/dev/drive.js')     # loads dev/harness.js: stubs rAF, adds __run, __shot, __errs
Game.startPlayground(9)           # the dojo (the Playground's station 0)
__run(1.5)                        # step 1.5 s of game time at 60 steps/s
```

| Helper | What it does |
|---|---|
| `__run(sec, (i) => {...})` | Steps the game. Return `true` from the callback to stop early. Errors go to `__errs`. |
| `place(x, z, camYaw)` | Puts the player on the ground, at full health |
| `tap('Mouse0')`, `tap('Space')` | A one-frame press (bindings are in `Input.binds.kb`: attack Mouse0, parry Mouse2, jump Space, dash ShiftLeft, slide KeyC, grapple KeyX, reload KeyR (Clyde), Counter KeyE, ability KeyQ, use KeyF, lock Mouse1) |
| `hold(code, true/false)` | A held key. **A held mouse button also needs `Input.mouse.b[0] = true`** (or `b[2]`), because `Input.held` reads mouse buttons from there |
| `Enemies.spawn(type, x, z, {})` | Types: `ronin` (swordsman), `brute`, `gunner`, `caster` (flies), `dancer`, `duelist`. Set `e.hp` / `e.maxHp` high to measure damage; `e.guards = () => false` to skip guards; `e.cooldown = 99` to stop it attacking |
| `trace(sec, script)` | Logs state changes with position and speed |
| `__shot(name)` | Saves the current frame to `dev/shots/name.png` |
| `__cam(pos, look)`, `__camSide(dist, h)` | Pins the camera for captures (fixed, or beside the hero); `__cam(null)` releases it. The gameplay camera lags teleports and fast moves |
| `__errs` | Errors, including ones thrown inside a frame (the loop catches those and logs them; the harness mirrors `console.error`) |
| `__cell(label, x, y, z, size)`, `__sheet(name, cols)` | Contact sheets of frames around a point |
| `Sound._measure(fn)` | Offline peak and RMS of a sound (you can't hear it here) |
| `dev/bench-defence.js` | The defence benchmark: `(await import('/dev/bench-defence.js')).run(45, [1,2,3], 'mashBackstep')`. One strategy per call (each 45 s run takes ~3.5 s). **Rerun it after any change to the parry, guard, dodge or healing:** reading must beat every mash |

**Gotchas:**
- After editing JS, reload the page. Then wait until `typeof Game !== 'undefined'` before importing the harness.
- Import `drive.js` with a new query string (`?v=2`) after a reload if the module seems stale.
- Set `Player.jumpCut = true` when you give the player an upward `vy` by hand, or the short-hop rule halves it.
- Camera-relative directions: `const f = Cam.forward(new THREE.Vector3())`, flattened.
- The harness camera lags a teleported body, so pose contact sheets can frame badly. Say so if you couldn't check a pose.
- **Timers run on the game's clock in the harness:** `setTimeout` callbacks fire inside `__run`, at game time (so a run repeats). To really wait in a console script, use `__realTimeout`. Sound and music draw from their own random stream there, for the same reason.
- **Runs repeat exactly** (2026-10-05): the harness clock starts at a fixed time and every `__run` re-syncs `Game.lastT`; the simulation has its own random stream (`Sim`, `Game.seed = 1` in the harness), so sparks, the title screen and 3D objects made for the first time (which draw from `Math.random`) no longer shift the fight. `__reseed(n)` resets both streams. If a run stops repeating, something in game logic is drawing from `Math.random` (use `rand`) or reading the wall clock.
- **Cached sounds render in the background** (CS-183): a sound's first call plays live while its takes render, and the render only finishes between `__run` calls (it's async). To measure the cached path, `await Sound.prebake([...])` first. The bake rolls its own dice, so it never shifts the game's random sequence.
- **A Playground restart doesn't reset everything** (`node dev/check.mjs --only restart` lists it: `Player.backstep`, `parryVar`, `hitTick`...). A repeatable test resets those (`fresh()` in `dev/checks.js` does).
- Phone checks: `resize_window` with the mobile preset emulates touch. `Touch.on`, and `R.renderer.getPixelRatio()` tell you what the phone gets. Reset to desktop when done.

## Runtime motion evidence (CS-234/238, 2026-10-15)

`node dev/tools/motion-capture.mjs dev/scenarios/motion-review.js --arg mode=B --out dev/shots/motion_review_B` runs an ordinary-play scenario through the same harness and browser door, saving exact authored/gameplay/visual pose data and a readable frame index. Use `--arg mode=A` for the baseline. It accepts any existing scenario; bounds default to 1,800 frames and four actors and are reported explicitly. The sample also draws both heroes from two sides, with frame numbers linking sheets to JSON. See `docs/EMBODIED_COMBAT.md`, “Motion evidence”, for fields, limits and next work. This complements the clip tools; it is neither a second viewer nor a frame-rate benchmark.

## The cheapest evidence (moved from AGENTS §5, 2026-10-30)

The game's look hides flaws ("makes the animations look WAY better than they are"), from you too. Look with these first; the beauty frame
is the last check, not the first.

| You changed | Look with | Cost |
|---|---|---|
| a pose or a clip | `node dev/tools/pose-read.mjs <clip>` (words, frames, the craft checks), then `node dev/tools/pose-sheet.mjs <clip>` (the x-ray) | 0.05 s; ~1 s |
| did any pose move (an approved one above all) | `node dev/tools/pose-golden.mjs` (`--against HEAD`: how far); a change on purpose rewrites it: `... write` | 0.3 s |
| every clip's reach | `node dev/tools/clip-lint.mjs` | 0.1 s |
| a body or an outfit | `node dev/tools/run.mjs dev/scenarios/model-sheet.js --arg hero=vee` | ~10 s |
| an effect | `node dev/tools/run.mjs dev/scenarios/fx-booth.js --arg fx=heavy` | ~5 s |
| the look of a frame | `node dev/tools/frame-metrics.mjs dev/shots/<file>.png` | instant |
| a sound | `node dev/lab/report.mjs sound "Sound.parry({})"` (LUFS, the start at 1 ms, a spectrogram); `... mask "hit"` (heard in a fight? on a phone? `mask`, `bed`, `sheet` and `levels` need rewiring since CS-228 went: testing.md) | ~2 s |
| a gait, a stance, a jump (procedural moves) | `node dev/tools/run.mjs dev/scenarios/moves.js --arg hero=clyde --arg xray=1` (sticks of live play from the side, the front and above, the feet's trails; frames of each move) | ~30 s |
| the camera | `node dev/tools/run.mjs dev/scenarios/cam-trace.js --swiftshader` | ~10 s |
| the phone | `node dev/tools/run.mjs dev/scenarios/phone.js --size 852x393 --screenshot phone` | ~5 s |
| play it in a browser | `#arcade/20/clyde`, the pane's switches: testing.md, "Which browser" | |
| a refactor (nothing should change) | `node dev/tools/run.mjs dev/scenarios/fingerprint.js`, before and after: same hashes | ~10 s |
| anything | your landing's `--check` runs the whole check once (10 to 15 min); by hand, `node dev/check.mjs --changed` (what your edits touch) or `--only <names>` | seconds to minutes |
| one experiment of your own | write a scenario (harness code that returns a result), `node dev/tools/run.mjs <file>` | |
