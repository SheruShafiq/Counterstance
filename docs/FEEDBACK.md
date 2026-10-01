# Feedback ledger

Every line the user writes in `TEST_FEEDBACK.md` (and `THINGS_THE_ USER_WAS_WONDERING.md`) lands here with where it went, so nothing is silently dropped (AGENTS §2: "Address every item"). `node dev/tools/feedback.mjs` lists any line of `TEST_FEEDBACK.md` that isn't here yet (and `node dev/check.mjs` warns about it). Newest batch first. The user's words are quoted exactly; a status is one of **built** (and where), **approved** (nothing to do), **open** (the card), **question** (QUESTIONS #), **noted** (no action, and why).

Batches before the 10-01 playtest were sorted straight onto the board at the time (BOARD session log, 2026-09-30 and 2026-10-01); `node dev/tools/feedback.mjs --history` lists their lines for an audit.

## THINGS_THE_ USER_WAS_WONDERING.md

| # | The user | Status |
|---|---|---|
| FB-W01 | "All counters need an air variant, with distinct poses more matched for air use, star for example needs an air freindly pose, thunder clap and flash needs to be Z axis to begin with, same for dragon as well, release too." | **open** CS-143 |
| FB-W02 | "DESTRUCTABLE ENVOIRNMENTS." | **open** CS-121 |

## 2026-10-01 evening (after the 10-01 build)

| # | The user | Status |
|---|---|---|
| FB-020 | "The level 3 charged attack isn't nearly as visually impactful, cool or fun as victors... Also it keeps getting blocked, I think level 3 shouldnt be blocked, it should break enemies gaurd." | **open** CS-155: rebuild it 1:1 from the clip with the reference pipeline (TOOLING §6), and make it break guards |
| FB-021 | "The wheel's ending on nothing is good, it does look like a bunch a turd on the ground though, should be more like stone particles flyin about" | **open** CS-156: the ending kept; its ground effect becomes flying stone chips |
| FB-022 | "Also why can't I parry fall damage??" | **open** CS-157: a parry on landing that cancels fall damage (one parry, rule 1: the same parry, carried by the ground) |

## 2026-10-01 playtest (built in 8ce61b9, CS-142)

| # | The user | Status |
|---|---|---|
| FB-001 | "Counter kills are beautiful and perfect" | **approved** (BOARD DONE) |
| FB-002 | "I like the sliders for tuning alot, but our UI in general needs a revamp, all be it that's a much bigger pass, also not enough sliders, give me even more tuning options." | **built** more sliders (CS-142); **open** the UI revamp, CS-127 |
| FB-003 | "The colors improved on counters are nice, but I wish that the parry bars also represented which counter am I on right now, with some kinda rough indicator how long until the next one, previous one, etc." | **built** the Counter ladder on the HUD (CS-142) |
| FB-004 | "Thunderclap pose is indeed improved but at some points it still doesn't quite add up, he's randomly up and then back down again without a clear transition or intent." | **built** the pose held (CS-142); **open** a 1:1 redo with the reference pipeline (the user, 2026-10-01: "None of the current comprimises") |
| FB-005 | "Mercy kill does look alot better, the death animation is just a bit sad though, the character in the crouching pose just turned 180 degrees, clipped through the ground and disapeared." | **built** the body laid on its side, motes (CS-142) |
| FB-006 | "The brutal kill is great, keep the blood red not green and the SFX for both mercy kill and brutal are not great" | **built** red blood, new sounds (CS-142) |
| FB-007 | "I see the lightshafts indeed, all be it, I have a feeling they can look much prettier than they currently do, they don't look great yet" | **open** CS-133 |
| FB-008 | "Even though there's no impact frame with the wheel when nobody's there, it now feels a bit unstisfying, as if it never ended... which isn't great, it does need a conclusionary feeling without feeling like it acc hit something." | **built** the wheel bites the stone (CS-142); its look followed up in FB-021 |
| FB-009 | "The wave is much much more sane now, it does however now lacks some sfx at the smaller levels" | **built** `Sound.waveRoll` (CS-142) |
| FB-010 | "We need FAR more marks in the world, I really really really badly want a physics based, destructive envoirnment, where every little player's move leaves a visible impact on the environment, maybe something even more needed now to look into Bruno Simon's guidance." | **open** CS-121 (louder), CS-125 |
| FB-011 | "Let's do resonance in a different way, maybe DMC style combo grade system?" | **open** CS-136 (research first) |
| FB-012 | "I like that I can summon 60 dudes, make it unlimited though." | **built** (CS-142) |
| FB-013 | "Catch cut works now, all be it, it isn't exactly great. Visually I mean, I was thinking more in the lines of Levi Ackerman, in S3, in the Arfumi Imai cut, he grapples a guy from a distance, launches himself into the guy and uses his blade with his iconic grip style to cut through the guy." | **open** CS-137 (a reference-pipeline candidate) |
| FB-014 | "Damage numbers are still alright, it's okay though, we have too much samurai, japan katana lingo and feel already going on, we'll eventually fix it all when we do a lore pass." | **open** CS-138 (later, with the lore pass) |
| FB-015 | "Yeah the counter failing on a single hit is good if being mid charge, idk how the wall could have protected you inside it to begin with" | **approved** |
| FB-016 | "Star is great too, I like just nuking the whole battle field." | **approved** |
| FB-017 | "Grapple is still not letting go in time, but it's oke, this is fine, I let go and time myself using the jump button to cancel out of it" | **noted** the user is fine with it; no change |
| FB-018 | "I havent tested the iPhone audio but the UI and game palcement accoutning for dynamic island is indeed much nicer" | **approved** the layout; the phone audio still in TO_TEST |
| FB-019 | "ALso why can I move forward when charging a jump" | **question** QUESTIONS 114 |
