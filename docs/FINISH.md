# Finishing the game (HQ's plan, from 2026-10-25)

The user, 2026-10-25: "I havent had the time to really work on the game at all lately... just try to finish it, finish the game, every
continue from now on is for you to continue finishing the game. And make sure you use opus 5.5 on medium whenever you initiate a new
thread... I'll take a look whenever I can but as of now, you are allowed to make all decisions and attempt completing the game. A to Z."
And: "Make sure you utilise Claude work too, use appropriate efforts and models and let me know what to forward to codex too."

**Finished means:** every open card on BOARD.md has its Done-when met by HQ's judgment standing in for the user's (their words in
FEEDBACK, BOARD §5 and §6, the memories, the Combat Gods films, PROJECT0's canon); production carries only what HQ would ship; the story
plays from New Game to "The End", solo and co-op. The board stays frozen (rule 16): the open cards are the whole list. HQ decides every
pick the user left open and writes the decision in FEEDBACK with its reasoning; losing options go (AGENTS §4); approved work is never
dulled (rule 12). Every landing is gated by HQ's own eyes before it counts (hq-close.js at 0.7 m, the sheets, the takes).

## Who works where (one writer per file set)

| Where | Model | Files | Cards |
|---|---|---|---|
| This account (HQ's sessions) | Opus 5.5, medium | js/veemove.js, moves.js, rig.js, anims.js; js/clyde.js; js/audio.js, sound; js/impact.js, fx.js | CS-238, CS-207, CS-222, CS-050, CS-239's tuning, the closures |
| Claude Work | Opus 5.5, medium (the user starts them from HQ's pastes) | js/prologue.js, descent.js, cutscene.js, story.js, pencil.js; js/shell.js, skin.js, hud.js; docs/ (the bible, the map, the lore) | CS-030, CS-035, CS-031, CS-032, CS-141, CS-209, CS-039 (last); CS-202; CS-206, CS-210, CS-140, CS-138, CS-026 |
| Codex (the user forwards HQ's pastes) | its own | js/dress.js, js/manpu.js, the head and body scenarios, dev/hair-lab.js | CS-208 (the bodies from the sheets, the hair refit, the open hand, the Alien X shading), CS-190's last bits |

## The order

1. **Now (wave 1):** Vee's max-speed sprint, rush and wall run restored to the first pass (CS-238); Clyde's kit finished (CS-222: the
   film parries the default, the blasts' look, the loaded shot, the Gigaflare, the finale's spin and slam, the Power Slide); the sound
   pass (CS-050: priorities, voice limits, ducking, charges that grow); Codex lands its eyes-and-ribbon pass and starts the bodies;
   Claude Work takes the story's next items (CS-030: the memories' places, the birth, Vee's side, co-op) and the rings (CS-202).
2. **Then:** every animation through the new eyes (CS-207), the impact system to production (CS-239), the diegetic story HUD (CS-026),
   the club chapter (CS-035), dialogue (CS-031), unlock gating (CS-032), cutscenes (CS-141, CS-209), the bible and the map as the writing
   needs them (CS-206, CS-210, CS-140), the lore pass last (CS-138), the finale last of all (CS-039).
3. **Closing:** a card closes when its Done-when is met and HQ has played it; production gets it the same day; the user's verdict, when
   it comes, reopens it as a row, never a new card.

## Decisions HQ has taken for the user (each also a FEEDBACK row)

- 2026-10-25: Vee's max-speed sprint and rush go back to the first pass's cycle (5f61609, the motion pass's "skim", the default the user
  played from 10-10 to 10-16: "the original max speed sprint still looks the best"), with the hilt grip and the trousers' wrap kept; the
  run stays the films' pose C (approved); the wall run back to the same pass. The alternative, "bound", is in the version sheet if the
  user meant that one.
- 2026-10-25: Clyde's parries: "From the films" becomes the only row (the Trap, the Sink, the Catch wrapping the varied limbs).
- 2026-10-25: Combat Gods hits: built in for the serious beats only (FB-1001), the Try row gone.
- 2026-10-25: Earth's rings in the title: B, the crown (FB-1044); then Earth's surface from real imagery. The mix (CS-050) stays on
  localhost until an ear judges it beside the classic set.

## Blocked on the user (2026-10-25, late)

- **GitHub Actions does not start jobs**: every run since 787ee83 carries "The job was not started because recent account payments
  have failed or your spending limit needs to be increased". The user clears it in GitHub's billing settings; until then a Vercel
  deployment check on `check` holds every deploy, so that check stays off. safe-commit's local check covers every push meanwhile.
  **The workflow is disabled since 2026-10-25 23:00** (`gh workflow disable check.yml`): every push had sent the user a failure
  mail ("at least a 100 emails"). When billing is cleared: `gh workflow enable check.yml`, then re-run the latest and confirm green.
- **Codex's pass** (the eyes built in, the ribbon's material) sits uncommitted on disk until the user pastes it the commit instruction.
- **Earth from real imagery** (the title) waits for the user's yes to download NASA's Blue Marble and Black Marble.

## Pastes for Claude Work, ready (Opus 5.5, medium; one session each, started when the user looks in)

After the story's co-op montage lands (CS-030 item 5), in this order:

1. **The club chapter (CS-035)**: "Read CLAUDE.md, AGENTS.md and docs/FINISH.md. You own the club chapter, CS-035 (js/story.js, js/club.js
   if it exists, the chapter's set and waves; read Storyboard.md 'Chapter 1: The Club' and docs/PROJECT0.md first, the canon is private).
   Built: the first layout, the bar's outbreak trigger, two placeholder waves, the rear service wall that breaks. Build what remains, one
   commit each, in the chapter's order: the dance, the crowd, the musical turn (the user's song is the music; the picture is cut to it,
   docs/guide/cinematics.md), the separation and reunion, then the street and home scenes to the oath (the intro's end). Player driven
   (rule 6; the story's scenes may hold a watched moment where the scene is better for it). Every effect a setting; the phone's frame
   measured. Before each landing shoot the scene's key moments from the game's camera and send the sheet to the session 'Game development
   headquarters' by SendMessage; HQ gates by eye. Land through node dev/tools/safe-commit.mjs --msg <file> --check --push <paths>, your
   files only, BOARD and TO_TEST as HEAD plus your lines. Report to HQ in a handful of lines, never to the user."
2. **Dialogue (CS-031)**: "Read CLAUDE.md, AGENTS.md and docs/FINISH.md. You own the dialogue system, CS-031: linear lines, the Hollow
   Knight approach (short, NPCs changing per visit), plus hold interactions (docs/STORY.md v2 and v1 §4; Storyboard.md for the lines;
   docs/PROJECT0.md the canon, private). One system: a line's data (who, text, when it changes), its box in the implant HUD's language
   (js/hud.js, js/skin.js: approved, never dulled), a hold to continue, the phone's touch, co-op (both see the line, either continues).
   Localhost first. Sheets of the box at the play camera and on a phone at 852x393 to the session 'Game development headquarters' before
   landing. safe-commit --check --push, your files only. Report to HQ, never to the user."
3. **Unlock gating (CS-032)**: "Read CLAUDE.md, AGENTS.md and docs/FINISH.md. You own unlock gating, CS-032: start with walk, sprint, the
   basic string, a level-1 charge and a tier-1 Counter; everything else unlocked by the story, each with a showcase room (the order the
   user agreed on 2026-09-28, docs/STORY.md v2 Progression). Build it as one table the story reads (js/story.js or a file of its own),
   the Playground and arcade unaffected (everything unlocked there), co-op shared. A check that every move is reachable by the end.
   safe-commit --check --push, your files only. Report to HQ, never to the user."
- 2026-10-25, overturned by the user: Earth's rings. HQ's crown (FB-1044) rejected the same night ("they look even sillier. Go for
  something scientific. Realistic and practical.", FB-1047): the title's Earth gets a true-scale geostationary belt and space elevators
  (af59beab, localhost); production keeps the station swarm until the user approves. Lesson for HQ's picks: when the user has rejected a
  thing twice (FB-391's rings, FB-407), a prettier version of the same thing is not the answer; the ask was the opposite kind.

## Where it stands (2026-10-26, 01:00)

- **Wave 1 done on this account:** CS-238 (Vee's locomotion restored), CS-222 (Clyde's kit complete), CS-207 (every attack through the
  new eyes, both heroes), CS-050 (the mix, localhost), CS-020 (the bowstring, localhost), CS-234 closed. All gated by HQ; each now waits
  only on the user's hands or ears (BOARD §4).
- **Claude Work:** the story's montage is complete and co-op (ebf7df4b); the same session takes the street with Rafe, home and the oath
  to the intro's end, with the dialogue box they need (CS-031's first use); the title's scientific orbit waits on the user's verdict (CS-202).
- **Next on this account:** the impact system to production once a phone number is in, and onto the walls (CS-239's Done-when; proposed
  as a card); then CS-026 (the diegetic story HUD) with the story.
- **Next for Claude Work:** the club chapter (CS-035), unlock gating (CS-032), dialogue's NPC lines (CS-031) once the oath lands.
- **Codex:** the bodies from the sheets, the hair refit, the Alien X shading (its paste in the user's hands).
- 2026-10-26, the user: the realistic orbit approved for the live site (FB-1047, 6ce2f6b6); CS-202 closed.
