# What the user has asked for all along (the scan, 2026-11-09; FB-1254)

The user: "go deep, scan every single thing, even archived stuff." Three readers (Haiku) went through `docs/FEEDBACK.md` whole
(2,089 lines, about 1,290 rows) and `docs/archive/`; 37 of their quotes were checked against the files and all 37 stand. This is the
account: the user's words, where each is, and what is still owed. Nothing here is a new decision.

## The spine, in every build since the Unity project (`docs/archive/VISION.md:13-19`, 2026-09-24)

The parry answers everything · one read carries a barrage · success escalates without a ceiling · enemies are fast, not deceptive ·
movement worth practising · anime impact · together.

## What it should be, in the user's words

| | |
|---|---|
| The whole | "I am making a playable movie." (FB-596) · "a visual fidelity pass, absolutely make the game jaw dropping ... polished animation, post processing tricks, camera tricks, sound effects, timing, visualisation, pacing" (`changelog/2026-09.md:530`) · "we are no AAA studio, so all our charm comes from stylistic looks like these" (FB-591) |
| Two players | "the best possible CO OP experience me and my wife can have while sitting next to each other with our macbooks" (`changelog/2026-09.md:990`) |
| Vee | "a badass samurai, ninja, katana badass girly. Slick, clean, always effortlessly cool." (FB-932) · "as elegant as 2B" (FB-474) · and what she must never be: "a goofy kid holding a toy sword" (FB-857) |
| Clyde | "he doesnt need a weapon, he is the weapon" (FB-276) · "fast ... heavy ... extremely fun to move around with" (FB-269) |
| The fight | "it should just be another parry, right after the other" (`changelog/2026-09.md:1651`) · "I want her to swing her sword around the match the hits coming towards her rather than rotate around" (FB-514) · "Combat gods should be used more as a reference for combat and I like serious combat moments" (FB-1001) |
| The world | "DESTRUCTIBLE, REACTIVE, FUN ENVOIRNMENT!" · "Reactive enemies, reactive environment, EVERYWHERE!" (`changelog/2026-10-early.md:78`, `2026-10.md:240`) |
| Sound | "everything must be unique and impactful." (FB-025) · "diverse, in depth multi layered sounds" (FB-505) · "they feel and sound matching to the visual on screen" (FB-619) |
| Music | "Devil man cry baby vibe is roughly wht I want for this game" (FB-765) · "the music dynamically matches your moves and situation" (FB-759) |

## Asked more than once, and still owed

| The ask | Rows | Where it stands |
|---|---|---|
| Sounds that are each their own, layered, and heavier for a heavier blow | FB-025, FB-169, FB-503, FB-505, FB-508, FB-918 ("Can't tell the difference between different kinds of parries."), CS-050's "independent of how much you charge an attack the sfx is roughly always the same" | open since 2026-10-01; the SFX pass was rejected 2026-10-13 and nothing replaced it. The master bus is part of why (the review, finding 1). The blade's air is the first piece back |
| Audio cutting out in the big moments | FB-052, FB-059, FB-135, FB-516, FB-519 | five rows, the cause never confirmed; the master's 11 dB clamp on a heavy blow is a suspect nobody had measured |
| Vee's poses: the sprint, the dive, "goofy" | sprint FB-417, FB-462, FB-472, FB-532, FB-557; dive FB-537, FB-555; goofy FB-855, FB-857, FB-932, FB-935, FB-957 | redone 2026-10-31; from the side they now read, from the play camera half of each is lost (finding 2) |
| The same animation again and again | FB-438, FB-455, FB-555 | open |
| A world that breaks and keeps its marks | FB-010, FB-038, FB-125, FB-181, FB-W02 | partly built (Tombaugh's destruction, the impact system); "We need FAR more marks in the world" still stands |
| An air version of every Counter | FB-W01 (CS-143) | never built |
| The brush stroke left behind on a glide-in | FB-617 | noted, never built |
| "The absolute carnage that happens during brutal kill should be default for all kills" | FB-852 | to check against what plays today |
| The combat's systems are too many to hold in the head | FB-1182 ("a nightmare tryna remember all The systems we have in combat") | teaching by doing built; not re-tested by a newcomer |

## Said both ways (so nobody builds on half of it)

- **A lock.** Clyde: "No lock on actually Just a straight up free aim shooter, no soft lock, no hard lock." (FB-065). Vee: a soft lock and
  a hard lock on a key (`docs/archive/OVERVIEW.md:54`); the user's wife: "The lock feature on the joystick is beautiful." (FB-946). The
  duel view rides on Vee's lock; Clyde has none.
- **The camera's distance.** "the camera needs to be much much further back" (`changelog/2026-10.md:151`) against a trailer that
  only worked tight (FB-1233's rebuild: fov 45, distance 0.7).
- **Cloth.** Wanted to flow, then "pants are waay too reactive" four times (FB-176, FB-245, FB-247, FB-373) and "Her pants deform too
  much, making her legs look wonky at speed." (FB-992): a hem that carries a stance has to stay quiet at speed.
- **The scarf.** "I like the scarf" (FB-1008), then "ditch Vee's scarf not a fan" (FB-1162).

## How the user wants to be worked with (each said many times)

"how many times I have to specify that my messages aren't orders" (FB-194; five rows like it) · "stop making me test these things"
(FB-706) · "whatever I reference doesn't get researched properly" (FB-719) · "Do you not check anything?" (FB-1018) · and, when it
went wrong: "Iam loosing control of the situation." (FB-812).

## What it changes in the program

The sound front starts where the oldest unpaid ask is: each sound its own, and weight by the blow (the parries first, FB-918). The view
and motion fronts answer the pose rows without another repose. Two never-built asks join the list: the Counters' air versions and the
glide-in's brush stroke. Destruction's "more marks" joins the picture front.

**Not read:** the three changelogs, `TESTED.md`, `TOOLING.md` and the two archived TO TEST and QUESTIONS files were searched by
keyword, not read through (the archive reader's own list); the two origin threads (sessions "Action game about parrying" and "Sekiro
clone web game") were found on this PC and not opened; no statement dated 2022 was found anywhere, the earliest vision on file is
2026-09-24; `docs/GDD.md`, the story and `PROJECT0.md` were not part of this pass.
