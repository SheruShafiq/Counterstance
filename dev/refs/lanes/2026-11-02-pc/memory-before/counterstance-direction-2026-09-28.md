---
name: counterstance-direction-2026-09-28
description: The user's answers of 2026-09-28 - OLED black+amber look, no anime frame rate, adaptive score with Odyssey "bowstring" sync, story v2 (scrap POC, less edgy), BOARD.md as the living state
metadata:
  type: feedback
---
The user's answers to QUESTIONS 39-56 (2026-09-28). Recorded in the repo's STORY.md v2, QUESTIONS.md and BOARD.md.

- **Look:** pitch black with tiny, very bright amber and flame highlights; always night, as dark as possible, made for OLED (the parry's lights-out is the model). Visuals get their own pass later. The current teal grade may conflict (QUESTIONS 59).
- **No anime frame rate.** "Frame rate remains standard game. We aren't trying to make an anime here", taking only anime's tricks for fluidity and impact. Animating on twos is an optional setting, off by default.
- **Sound:** don't touch the existing sounds for now.
- **Music is VERY important.** A dynamic, even procedural score, synced with combat and game moments. The dream is Nolan's *The Odyssey*: a stringless build, then the string lands exactly on the bow. Never cost the player agency (no quantised actions, no "whip back").
- **Finishers:** varied for normal enemies, Sifu-style special ones for important characters. The player's own action must *be* the finisher, with no lockout.
- **Story v2:**
  - the current story mode, levels and enemies are a proof of concept to scrap;
  - a much less edgy tone;
  - a character redesign is pending;
  - a playable opening montage (kids to marriage; she proposes, he has a ring too);
  - the club is Chapter 1 (the user's scene);
  - solo means the partner is on autopilot, with no switching;
  - linear Hollow Knight-style dialogue;
  - start with minimal abilities and unlock the rest with "mind-blowing" moments;
  - 4-5 hours;
  - FF7 Rebirth's time-based synergy doesn't fit co-op;
  - gun combat for Clyde is still to design.
- **Settings:** everything a PC game has, on every platform (The Last of Us PC as the benchmark), plus an auto-reset on a crash or under 10 fps. They wanted MetalFX; it isn't reachable from the web, so FSR 1 is the plan.
- **BOARD.md** (repo root) is the single-file board the user asked for, so any session or model can resume.

**Why:** the user can't hand the project to a fresh session without a clear state, and these answers set direction for months of work.
**How to apply:** read BOARD.md at the start of any Counterstance session and update it (cards, columns, session log) at the end of every pass, alongside CHANGELOG, GDD and the rest. Related: [[counterstance-project-vision]], [[counterstance-animation-direction]], [[counterstance-sound-profile]], [[counterstance-playtest-verdicts]]

Evening additions (2026-09-28):
- **Arcade is for fun first:** "The arcade mode should always prioritise and maximise the fun of the combat and movement system". The story is where seriousness lives.
- **Kills:** finishers on the hacked townsfolk are soft mercy kills. The aliens are brutalised. Any other kill (the Star, Counters) stays as it is ("an easy suspension of disbelief"). Built on an enemy `faction` flag.
- **Unlocks:** the user agreed. No currency; unlocks come from the story, each with a showcase room; optional mastery on top.
- The user shares research from other models (GPT papers, saved in the repo's docs/refs). Summarise and verify them, keep what fits, and ask when one conflicts with the user's answers (the per-move stepped poses and the sound priority system are QUESTIONS 64-65).

Defence rules (2026-09-28, late):
- **The dodge** is "a one off here and there life saver", never a good way out. Only the standing backstep dodges; dashes have no dodge in them. A backstep at nothing leaves you winded (spam never recovers).
- **The guard** blocks from every side ("that's the vision").
- **Healing:** parries heal nothing, and the story heals nothing except the ability. In Arcade a cleared wave brings you up to at least 40%.
- Rerun dev/bench-defence.js after any defence change: reading must beat every mash (numbers are in the GDD's reconciled table).
