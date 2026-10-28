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
- 2026-10-26: Codex's bodies from the sheets (B, 90507bcd): not the sheet and no closer than the approved A (FB-1048); A stays, round 2
  by ratios (the paste below). Codex's open lead hand in the drawn rush: passed at 0.7 m, built in for production (FB-1049).
- 2026-10-26: the story's intro end (FB-1050): the "END OF THE INTRODUCTION" stamp cut (black, then the date stamp, as the montage does);
  Rafe's line reads the night out, not the fear. The impact system is in production (603ef26f, 0.37 ms a frame; FB-1051).

## Blocked on the user (2026-10-25, late)

- **GitHub Actions does not start jobs**: every run since 787ee83 carries "The job was not started because recent account payments
  have failed or your spending limit needs to be increased". The user clears it in GitHub's billing settings; until then a Vercel
  deployment check on `check` holds every deploy, so that check stays off. safe-commit's local check covers every push meanwhile.
  **The workflow is disabled since 2026-10-25 23:00** (`gh workflow disable check.yml`): every push had sent the user a failure
  mail ("at least a 100 emails"). When billing is cleared: `gh workflow enable check.yml`, then re-run the latest and confirm green.
- **Codex's next pastes** (below, "Pastes for Codex"): the open hand built in for production, the bodies' round 2, the white shading landed.
- **The club's song** (CS-035): the music in the club is the user's; none is in the repo. Is the Street Fighter recording (FB-1038) it?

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

## Pastes for Codex, ready (the user pastes them; one commit each)

1. **The open hand, built in**: "Read AGENTS.md. Vee's open free hand in the drawn rush (88289ae9) passed HQ's gate (docs/FEEDBACK.md
   FB-1049): build it in for production, its localhost gate gone; the sheathed grips, attacks, air and ordinary sprint stay closed as they
   are. node dev/tools/safe-commit.mjs --msg <file> --check --push with js/dress.js and your files only; BOARD.md and docs/TO_TEST.md as
   `git show origin/main:<path>` plus only your lines (never a copy read earlier). The ledger row is written."
2. **The bodies from the sheets, round 2 (CS-208)**: "Read AGENTS.md and docs/guide/models-from-sheets.md §4. HQ's verdict on B
   (90507bcd, FB-1048): in the eight clay views beside the sheets B is no closer than A and stockier at the hips and thighs; the sheets'
   figures are long and lean, B's legs thick columns with no knee or calf, the arms tubes, the torso a block from the front; B also widens
   the ribbon's drape at the front (the ribbon is the user's: exactly as approved). The sheet's widths were read against its own height;
   the rig's segments are shorter, so the same widths read thick. Round 2: fit every section as a ratio of its own segment's length (the
   thigh's top, the knee, the calf, the ankle to the leg; the shoulder, the elbow, the wrist to the arm; the chest, the waist, the hip to
   the torso), read from the sheet's front and profile, and put the table in measurements.json: sheet, A, B2, per row. Then the eight clay
   views beside the sheet scaled to one height, and the play camera at 2 m with the suit on, both heroes, Clyde's hair on; the sheets'
   paths in the commit message; HQ gates by eye. B stays a localhost Try row, A the default, until it passes; the head, hip and feet
   anchors as now. safe-commit --check --push, your files only; the shared docs from origin/main plus your lines."
3. **The white shading, landed**: "Read AGENTS.md. Your Alien X white shading (js/dress.js, Try → Both heroes → White shading: B) passed
   HQ's gate at 0.7 m on both heads (docs/FEEDBACK.md FB-1054). Land it as it is, localhost, with one more sheet in the commit: a fight
   from the play camera at 2 to 10 m in the dark, A beside B, both heroes, three frames of real play (the line of action must read with
   the narrow contour as it does with today's rim: the ink figure's law); HQ decides the default on it. safe-commit --check --push, your
   files only; the shared docs from origin/main plus your lines (safe-commit now refuses a copy that loses rows)."

## Where it stands (2026-10-28)

- **This account:** wave 1 done and gated (CS-238, CS-222, CS-207, CS-050, CS-020, CS-234 closed), waiting on the user's hands or ears
  (BOARD §4). The impact system is in production (603ef26f, FB-1051) and on the walls (34bde084, FB-1053); CS-239 is in TO TEST
  (092c7b33). The oath in play is built on localhost and passed (566a4f8c, FB-1055: a downed hero's body parries for the one standing,
  co-op first; its first scene is Chapter 3's). The per-hit table landed (b65eedbd, FB-1058: identical answers before and after; GDD
  1.3: a parry keeps Vee's rush, a landed blow breaks it, her own cut ends it as before). The solo partner is built on localhost and
  passed (b6119c49, FB-1062: a second player over a link inside the page, the co-op path the one path, the oath working in solo; its
  phone memory owed). The check that shared docs never shrink between commits is in (e5db2388, dev/check.mjs) and the blood stain is
  built on localhost and passed (c552b444, FB-1063; the hacked stay spared gore, GDD 3.5). The partner's phone memory is measured
  (46992ac7: 119 to 168 MB more, the tab under half the soft limit) and it is in production with the phone default off (92bfa67e).
  The club's five sounds (fd3154e1, eb588a9c, FB-1064) and ambience per place (1f0eaade, FB-1066) are built and passed by the lab's
  numbers, the user's ears in TO TEST; safe-commit clears a stale lock itself. The oath is armed by the story (0dfc2647, FB-1069):
  Chapter 3's builder calls Oath.arm() at the drone scene; unarmed it leaves the body alone. Next on this account: the soundMix check's
  flake, then unlock gating (CS-032, FB-1067), then CS-033's V swap and one Weight pool. CS-239's last item (the arcade's roofs, parapets, railings) waits for the user's eye on the rest.
- **Claude Work:** the story's intro end landed (367ca93c: Pod Row with Rafe, home, the oath, Day 2 06:02; js/dialogue.js as CS-031's
  first use; 22 co-op steps pass) and passed HQ's gate (FB-1052); it is live, the campaign has no gate. CS-026, the HUD read off the
  bodies, landed and passed (01fbabfd, FB-1056). The club chapter (CS-035) is in build, one beat a commit on HQ's approved plan
  (FB-1057): the dance (6c1e4c66, FB-1059), something is wrong (46c384b6, FB-1060), 00:17 (2c53d199, FB-1061) and the separation with
  both tutorials (8304d9b9, FB-1065) are in and gated; the reunion (heal and revive taught, the downed player reaching for the other's
  hand) is at HQ's gate for its pose sheet, then the police wave (the Flame Dance staged there) and the breakout. The title is done and live (CS-202 closed).
- **Codex:** the open lead hand passed (FB-1049) and waits for its paste to production; the bodies' round 1 (B) did not pass (FB-1048),
  the round-2 paste is above; the Alien X white shading is on disk uncommitted (js/dress.js, 17:56) and passes HQ's 0.7 m pre-gate
  (FB-1054): its paste below lands it with the play-camera sheet that decides the default.
- **Next:** for Claude Work, after the club: the NPC lines (CS-031) and Day 2 (Chapter 2: Morning, from Storyboard.md); unlock gating
  (CS-032) moved to this account (FB-1067). The club's music is the user's song
  (docs/guide/cinematics.md: ours under their song failed twice) and none is in the repo: ask when they look in (the Street Fighter
  recording, FB-1038, may be the idea). On this account after the hit table: the club's sounds (the chapter fires club_scream,
  club_bodyland, club_horror and club_motor; in build on this account); the solo partner is built (above); the blood is built (FB-1063). The
  safe-commit guard against stale shared-doc copies landed (805f2507) and keys only the board's DONE and REJECTED rows since 01fbabfd.
- 2026-10-26, the user: the realistic orbit approved for the live site (FB-1047, 6ce2f6b6); CS-202 closed.
- 2026-10-26, 17:47: BOARD.md, docs/TO_TEST.md and docs/FEEDBACK.md on disk were replaced by a day-old copy; restored from origin/main at
  18:20, no line lost (docs/guide/lessons.md). 20:52: a direct commit from a terminal, 22f6f076 "quick backup", swept the whole working
  tree in past the door and its guard (stale BOARD and TO TEST rows, other sessions' unfinished files); the impact session put both docs
  back in b6119c49; a check that catches it after the fact is next.
- 2026-10-27: Fable's weekly limit ran out; HQ runs on Opus 5.5 at max effort from here (FB-1068). New sessions stay Opus 5.5 at medium.
