# Counterstance: the questions, to 2026-10-13 (archive)

History, not instructions (docs/archive/README.md). On 2026-10-13, night, the user: "I keep finding out that you have the most random things open
in tickets. Random UI things that I keep bringing up but never get cleaned up" (FB-718). So the open list was swept: every question below is
closed, and docs/QUESTIONS.md keeps only what waits on the user. How the last live ones closed:

- **139** (the 55 ms cap: parries only, or every freeze?): the user, "What? What freeze cap what are we talking about?" Closed, nothing changes:
  the cap is the parry's (rule 2), kills and the dive keep their longer stops. Found the same night: the Hit-stop slider scaled the parry *after*
  its cap (the user's 1.5 made a heavy parry 82 ms); it is capped after the slider now (time.js `freeze(sec, cap)`, the `parryCap` check).
- **140** (Camera follows you turns the camera by itself): "Camera follows you is not great, use PUBG/Fortnite mobile and Genshin's control
  scheme as your standard. Ditch both Classic and Modern" (FB-708). Gone with Modern.
- **142** (level 3's hidden beats as an option): "There's no open rising cut trial option, it's already approved and settled a while ago" (FB-710).
  Right: the row went in an earlier cleanup; the question was stale.
- **150** (the heroes redesigned from the canon): settled by the designs themselves (BOARD §5: Clyde's and Vee's final designs).
- **151** (things Clyde picks up and throws): "No it's moot for now, maybe he can pick up or do something with debris later" (FB-711; BOARD §7).
- **155** (the prologue's grown-ups as real bodies): the prologue's own thread (CS-030) holds it.
- **156** (Clyde at fourteen with his shotgun): "Sure just the basic level one shotgun, nothing special" (FB-712; for CS-030).
- **158** (the outside reviews' small ideas): "What are you talking about?" (FB-713). Closed; its one systemic idea (the world answering a big hit
  after the flash) is the impact system's.
- **159** (the reviews' story notes): "Yeah so why are you mentioning it right now?" (FB-714). It waits inside CS-123 for the next story session.
- **Still to decide 1 and 2** (split screen; the Counter list): parked (BOARD §7).
- Everything older (the story rounds of 09-28 to 10-01, the sound and look questions of 09-28, Clyde before his rebuild, the tooling pass):
  overtaken by what was built and decided since (Storyboard.md, STORY v5, CS-222, CS-228, the GDD).

---

# Counterstance: open questions

Everything not yet decided, after the answers of 2026-09-25. Answered questions have moved into `GDD.md`. Numbering restarts here.

## Open (2026-10-05, the sweep; details in docs/archive/AUDIT_2026-10-05.md §7)

139. **The 55 ms freeze cap: parries only, or every freeze?** Today only the parry is capped. Kills stop for up to 160 ms, Vee's finisher 140 ms, the dive up to 300 ms, and a guard break during level 3 for 60 ms.
140. **The touch "Camera follows you" assist** (on by default) turns the camera by itself: with the stick held sideways it spins about 120° a second. Keep it, make it opt-in, or remove it (rule 5)?
141. **Answered 2026-10-05:** the silent switch is fixed (and the sound now sleeps when the app is hidden), and "It also seems 120FPS now, with the safari 60 cap disabled, it's SO smooth". The 120 fps target stands; players get it without the flag only through our own app shell (CS-204).
142. **Level 3's hidden beats: now an option to try** (2026-10-05): pause → Try options → "Level 3: the rising cut's beat". A is level 3 as you approved it (the rising cut moves on at once, ~9 ms); B is as it was written (a 0.36 s beat on the rising cut, small freezes and camera kicks, the enemy driven into the roof). Which one stays?
143. **Answered 2026-10-06: lifted.** The user ran an expansive multi-agent loop on purpose: "I want the agent to have free hand, and do as perfect of a job as possible ... even if at cost of intensive time and tokens"; and "feel free to rewrite the rule book". AGENTS rule 13 now: multi-agent workflows when the user wants them; small passes stay single-agent; workflow agents never commit, push or branch. The question was: reword the no-multi-agent rule now that you're on 5x Max?
144. **Answered 2026-10-07: no.** "I still don't understand why I should bother finishing a vertical slice until I am satisfied with the mechanics and systems. So No on Q144, I am not gonna build a night that I might have to scrape later because I make a drastic lore change or system change." The mechanics and systems first; CS-201 rejected (BOARD §6). The question was: a vertical slice: finish and lock one rooftop night (about 10 minutes, solo and co-op, Mac and iPhone, both heroes, the approved combat core) before more story, club, campaign or districts?
145. **Answered 2026-10-05: yes, always.** "I love the idea of options, the more the merrier, that way we can hopefully always get better out of what we already have". In AGENTS §2 (options first for taste). The question was: show 3 options before building for every look or sound request?
146. **Answered 2026-10-05: yes.** "Yeah optimize the docs absolutely". Built (CS-195): AGENTS.md 40 → 12 KB, the digest printed at session start, `docs/guide/`, path-scoped hints, `atlas.mjs` and `doc.mjs`, BOARD.md 110 → 66 KB, the minimum-docs rule. The question was: the docs diet (AUDIT §6, move 3)?
147. **Answered 2026-10-05: (b), tag and chain.** "B sounds good, on charge let go at lvl 2 basic attack, she does a quick spray of light ... then if you lvl 1 basic she chains across them at lightning fast speed". Built (CS-218, GDD 3.2). The question was: which pair for levels 1 and 2 (line them up, tag and chain, anchor and return, open them then pass)?
148. **Answered 2026-10-05:** "counter doesnt spend all parries, only however many it costs. Counter charging further doesnt cost parries, that's just you taking the risk to get hit traded in for more damage/impact/range". Built (GDD 6.1). The question was: should the Counter pour in part of your Weight?
149. **Answered 2026-10-05: a hit ends it.** "streaks ending is the whole point, you dont loose the weight you have built up, but you still have a streak to defend!" Built; the option removed.

150. **The heroes, redesigned from the canon** (2026-10-06, the user: "he needs to look like how he's presented in the story, same for Vee ... neither of their attires, look and feel match whatever Humanity is upto in the Seven thousandth era"). What the canon gives: 7755, Tombaugh on Pluto (a faded honeymoon town, always night, neon over bare buildings); everyone in a suit with a fusion micro-reactor and thrusters; their trade (Clyde the tech man: firmware, rigs, firearms, hand-made rounds, an implant garage; Vee the salvage cutter: strips dead resorts, hauls, her sword was her cutting tool); implants (red eyes in combat, blue when hacked); a VR overlay painting the world. Four directions, pitched in chat: **(a) the suit and the trade**: a fitted powered undersuit (the reactor on the spine, thruster vents) with their work gear on top; **(b) the wedding night**: their going-out clothes over the suits, burned and torn away chapter by chapter until the suit is all that's left; **(c) the overlay and the real thing**: what everyone sees is a VR-painted outfit, and on every parry's lights-out the overlay drops to show the bare suit; **(d) Pluto workwear**: heavy, insulated, practical layers for the coldest place people live. They combine (a is the base the others dress). Which, and any references you love for the far future?


160. **Answered 2026-10-13: yes, it covers it** ("Yes I understand what rejecting the sfx pass means"): the sword's air goes with the rest. **The sword's air: does the SFX pass's rejection cover it?** (2026-10-13, CS-228) You rejected the SFX pass ("SFX pass is rejected"), so the deep kit, the 19 fight sounds of 10-10, the fight bed and the Try options → Sounds row go. One sound in it you approved on 2026-10-09 in the booth: the sword through air ("especially the sound through air, THIS, this is the depth I was looking for"). Rule 12 says never dull what's approved. (a) It goes with the rest: Classic's swing, as the game plays today. (b) That one sound stays, as Classic's swing. My view: (b), unless the swing was part of why the pass was rejected; it is one sound, and its trim against Classic is measured.

158. **From the three outside reviews (2026-10-12, FB-624): which of these go on the board?** Each is cheap, player-driven and inside the rules; none is built. (a) **Care in ordinary movement** (Astra): a partner braces under a hard landing, steadies a stumble, offers a hand over a ledge; it never blocks an input, and it must work with the autopilot partner (CS-033). (b) **One route, three times** (Astra): the same short walk as kids, on the wedding night and in the crisis; later its destruction takes a handhold you reached for before. (c) **The town goes quiet before 17 past** (Astra): a queue stops, a maintenance hum dies, people glance at clocks; no countdown, or the clock loses its dread. (d) **After the flash** (Astra): dust from a sign, a cable swinging, a line of light through a new crack, after a big hit; from the damage event, under the effects setting. (e) **Memories as implant playback** (Gemini, an answer to Q155): the prologue's people rendered as the implant's own log (lines, ink washes, lo-fi sound) instead of scaled adult bodies; the memories stay played, not watched. (f) **Vee's sheath spring** (Gemini): sheathing mid-sprint loads a spring, the draw launches her; her recoil, the way the shotgun is Clyde's. **My order:** a, b, c; e as the first option against Q155; d with CS-215; f as a pitch after CS-186. **Not taken:** per-hero parry looks and a Wall sound that retunes with the chain (rule 1); clocks running backwards and props leaning from Weight (noise in the dark, phone cost); a module system; a 2–3 player cap on the Arcade (argued from a netcode we don't have). **2026-10-13, against what changed since:** (d) is "expressive environment reactions", Codex's scope on `codex/embodied-combat` (CS-234, left alone): not for main while that branch lives. (a) is partner-to-partner, co-op and CS-033, outside Codex's file boundaries: still mine. (f) waits on Vee's motion pass, in progress again (FB-658). (e) still stands as the first option against Q155; the montage's descent is being built now (CS-030). The SFX pass's rejection (FB-659) settles the Wall-sound idea twice over.
159. **The reviews' story notes, for the next story session** (2026-10-12, Astra; CS-123): (a) "We were saving for two seats" must not equate the couple's hope with Rafe's betrayal: let it complicate their judgment, not erase his responsibility. (b) The priest announces his role too early (the sermon, the protected chapel, the pointed warnings all point one way): give him credible everyday use, shelter, organising, remembering people, so his later role lands harder. (c) The ending's spectacle must not read as vindication: her grief explains the act, the game never says it was right; the townspeople were established as people. (d) Clyde's player's final minutes need authoring from their side before the scene is staged (QUESTIONS 84). (e) The clock's contract: does the world wait, does a retry restore it, what happens if you arrive after 17 past; settle it in one small scene before every chapter leans on it. (f) The couple needs a little ordinary friction (an unfinished disagreement, a habit) for the affection to convince. My view: all six are right; (e) and (d) change the most work downstream.
157. **Answered 2026-10-13: the SFX pass is rejected; Classic stays as it is (the masking tools remain if Classic\'s own balance is ever wanted).** **The fight's sounds all sit in one band, and some don't come through** (2026-10-12, CS-230, FB-517: "It's all the same.")
    Measured with the new masking check (`node dev/lab/report.mjs mask`, `... sheet`: each sound over a busy fight, laptop and a
    simulated phone; docs/guide/testing.md, "Can you hear it"). Nothing changed yet: these are options.
    - **Why it's all the same:** 11 of the fight's 16 sounds put their weight at 63 Hz with nearly the same shape (alike 0.94-0.99 out
      of 1: the hit and the block 0.99, the enemy's death and the landing 0.99). Only the swings (1 kHz), the parry and the tell (4 kHz)
      and the enemies' steps (500 Hz) stand apart, and those are the ones you can tell apart. On a phone the 63 Hz band is gone, so the
      hit, the block, the kill and the enemy's death all shrink into the same leftover.
    - **Buried in a fight on a laptop:** the enemy's swing (14 dB under the fight: you hear an attack coming only by its glint, +9),
      the enemy being hit (-1), the landing (-0.6), the kill (+2.5, gone on a phone), the enemy's block (+2.7), and the sword's swing
      (+1.5; you approved its air and called it "a bit too quite?" in game).
    - **Why the swing is quiet (a measuring bug, fixed):** the offline render the Lab and the booth use started every sound on a
      compressor that hadn't settled, which shaved up to 26 dB off a sound's first 20 ms. The new sounds of 2026-10-09 were level-matched
      on those numbers: in game today the deep hit plays 6 dB under the hit it replaced (meant: equal) and the swing 1.4 dB under
      today's (meant: 5 dB over). The measuring is fixed; the levels aren't touched.
    - **Lost on a phone:** every big blast (the shotgun's boost and jump, the howitzer, the cannon, the Sun Gun, the God thunder and
      landing, the collapse, the dive's impact) is 92-98% under 150 Hz and nothing of its main body survives a phone speaker (CS-112).
    Options, any mix: **(a)** re-match the deep sounds' levels with the fixed measuring (the swing and the hit up about 6 dB; your
    approved sounds, only louder, as meant); **(b)** give each of the 63 Hz family its own band on top of its low end (the block a
    steel ring at 2-3 kHz, the kill a bright tick, the death a long tail, the landing a scuff at 500 Hz-1 kHz), so they differ in shape,
    not just level; **(c)** the enemy's swing up 10-14 dB, or brighter, so an attack is heard coming (or keep the glint as the only
    tell, on purpose); **(d)** for phones, a mid "body" (400 Hz-2 kHz) under every big blast, louder on a touch screen. My pick: (a)
    first (it's what was intended), then (b) for the hit and the block, one at a time, in the booth. Which?
    **The user, 2026-10-12: (a) to (c)** ("All the fixes sound great"); **(d) dropped** ("all sounds that work on mac work on my iPhone").
    Built as options, (a) first and measured before (b); waiting on a go.
    **(a) built and kept** ("definitely sounds better and more balanced across the board"); **then, the same day, the old sounds back as
    the default** ("I want all the old sounds back ... at least they feel and sound matching to the visual on screen"): (b) and (c) are
    on hold with the deep kit (Try options → Sounds), and so are the fight bed's versions (154).

155. **The prologue's grown-ups: proper bodies?** (2026-10-10, CS-030) The parents (birth, the pews) and the priest are the old ink stand-ins: lit from behind they read as silhouettes, but beside the heroes' bodies they look like mannequins. Make them real bodies in the heroes' style (four parents and the priest: a body pass of its own), or keep them as silhouettes? My pick: real bodies, after you've played the montage once and the scenes are settled.
156. **Clyde at fourteen fights with his shotgun** (2026-10-10, CS-030): the robot fight runs on the real Player, so the teenage Clyde has his whole kit. Keep it ("a rig he built", started early), or give him a smaller first version of it for this one fight? My pick: keep it for now; a younger gun is a model and a moveset of its own.

154. **Answered 2026-10-13: the SFX pass is rejected; the bed goes with it.** **The fight bed: remove it, or a version you can hear?** (2026-10-10, CS-228, FB-517: "I don't know what fight bed is doing, I can't tell... It's all the same.") It's a quiet layer under fights (a low rumble, embers, air), rising with the fight and ducking under every glint. On laptop speakers most of its low end is gone, and at Low and Full it sits 16 and 10 dB under a hit. Either (a) **remove it** (recommended: if you can't tell, it isn't earning its place, and every extra layer is more for the audio thread when a fight is busy), or (b) a clearly audible version (brighter, louder) to judge in a fight.
    **Measured 2026-10-12 (CS-230, `node dev/lab/report.mjs bed`): you can't hear it in a fight, on any speaker.** Over a busy fight
    (the hero and three enemies, about three actions a second), the bed's typical moment sits under the fight's typical moment in
    every band: at Low by 14 to 31 dB, at Full by 8 to 25 dB (its loudest band 63 Hz, the one every hit already fills). Switched on,
    it changes the fight by at most 0.9 dB in any band; on the simulated phone the same. Your ear was right. **My recommendation is
    still (a), remove it.** A version you could hear would have to come up about 15 dB at Full, into the band where the hits live,
    and would mask them more (see 157: they already share it). If you want what it was for (the fight never dropping to silence),
    the better tool is the fight's own sounds holding on longer, not a layer under them.
    **The user, 2026-10-12: not removed** ("The fight bed doesnt sound like a bad idea, I just can't test it, cuz I don't hear it").
    Next: versions you can hear, proposed in chat, waiting on a go.

153. **Answered 2026-10-09: (a), with Fable as a second designer** ("Yes please, a, rebuild it, and I request to involve a Fable instance of sub agent"). **The sounds are beeps: how to rebuild them** (2026-10-09, CS-228, FB-505). Measured (each sound rendered, the energy the ear hears above 150 Hz): half of each set is mostly a handful of clean tones (the classic set 56 of 164 sounds, the rebuilt set 75), about 40 of them a tone sliding over an octave (the "poom", the "pew"); the everyday ones (`ui`, `stagger`, `block`, `chargeTick`, `death`, `tierUp`, `hurt`) are 83-100%. The cause is the kit: every sound is three to six calls to the same ten primitives; a material is 4-6 modes (struck steel has dozens, stone is dense enough to be noise); every contact is the same 96-sample click; weight is a sine sub sliding down. Two ways: **(a)** rebuild the kit as deep synthesis, rendered offline into the takes the cache already plays (dense modal bodies, contact-shaped excitation, granular debris and cloth, weight from dense low-mids and air instead of sliding sines, five or six layers each changing over time), proven first on four everyday sounds (a sword through air, a blade into a body, a heavy landing, an enemy dying) against both sets; **(b)** loosen rule 9 for raw material (recorded CC0 or generated), designed and layered here: the highest ceiling, but the game stops being all code. Recommended: (a), with (b) only if (a) can't get there.

151. **Two settled rules, lifted for Clyde, the heavy?** (2026-10-07, CS-222, GDD 3.7d) Your Sifu and Doom asks change two of them, for him only, behind his Kit row: **things you can pick up and throw** (GDD 3.6 said "no throwable objects"; now a crate or a pot is lifted with Z held and thrown, or kicked along the roof) and **finishers that heal** (GDD 5 said no healing; his finisher gives 12 health, Doom's glory kill). Recommended: yes to both for him (they are the Sifu and Doom in him), Vee unchanged. Keep both, one, or neither? **(2026-10-07: his finisher is out, "I don't think we should bother with finishers": the healing half is moot; the throwing half is still open.)**
152. **Answered 2026-10-07 (the year too: D, "we'll stick to the original 7755"; the title runs 7755, Tombaugh at ~11°N).** Winter, domes, artificial gravity and the light delay are canon (LORE, added). **Open:** the heart's winter falls ~7640-7660 (or ~7890, after Project_0's war began), not ~7755. A: keep 7755, move the town south (~55°S, polar night that year). B: Counterstance in ~7645, the town on the heart's northern rim; Project_0's "a decade before" its prologue becomes ~a century (the title runs B now, one number to change). C: keep 7755 and the heart under opaque, shielded domes whose sky is the VR overlay. **D (2026-10-07, now recommended):** keep 7755 and put the town low on the heart (~10-15°N): even in that summer the Sun sets there, and Pluto's 6.4-day turn makes a night of ~2.4-2.7 Earth days (at δ ≈ 55°), longer than the story's ~44 hours (Day 1 evening to Day 3 afternoon); the storyboard already says Pluto's day is "six Earth days long and always dark". Why not B: the user asked "how consequential is it to our plot?": very, for the canon (Pluto's blast starts Project_0's war early, "before either side is ready"; the 7765 prologue and its hero born ~7757 follow from it; 7645 leaves a century between), not at all for play. D's cost: the title's last shot is rebuilt for 7755 (most of the heart sunlit, the colony's lights on its southern edge); the latitudes and the night length to verify against the map first. Charon (never over the heart): unanswered.
   - **Asked:** Pluto, as science has it, against the story (2026-10-07, CS-202; the user: "there's a chance my story doesn't match what's sceintifcially possible, in which case we'll address it"). Worked out for 7755 (JPL's elements, IAU's pole; checked against New Horizons' 2015 values). Where they differ, which way do we go?
   - **"Always pitch-black night"** (LORE 11, Storyboard): the **sky** is always black (Pluto's air is ~10 microbar, nothing to scatter light), and the Sun is a blinding point, as written. But the **ground** isn't always dark: in 7755 it's northern summer, and Tombaugh (~20°N) gets ~96 h of dim daylight in each 153 h Pluto day (NASA: noon on Pluto is about Earth's light ~10 minutes after sunset). Options: (a) the story's ~2 days happen inside one ~57 h night; (b) daylight stays, as a cold dusk under a black sky; (c) move the year to Pluto's winter (~124 years either way), when nights at 20°N are long.
   - **Rain, fire, open-air sound, breathing** (the town has rain and flames; the club is loud): impossible outdoors on Pluto (~40 K, near vacuum). Tombaugh must live under domes or in pressurised streets (PROJECT0 already powers "domes"). Then rain is the dome's own weather, and a breach is a weapon.
   - **Charon never rises over Tombaugh:** Sputnik Planitia sits on the side facing away from Charon. No Charon in the town's sky.
   - **Gravity is 0.063 g:** a gift for the superhuman movement (jumps and falls look plausible), but people, bodies and debris would fall six times slower than on Earth.
   - **Light from Earth takes 5.9 hours** in 7755. A message to Earth and its answer: ~12 h. Close to the six-hour clock; a coincidence worth using?
   - **"Where warp stops working":** fiction, no conflict. Pluto is 42.4 AU out in 7755 (between 29.7 and 49.3 over its orbit).
## Still to decide
1. **Split screen:** parked. Co-op is online only for now.
2. **The Counter list:** how several chargeable Counters relate to the tiers and to stored parries (its own session, after lore).

## Open (2026-10-01, the story; plain words)

86. **Answered 2026-10-01:** "the Counterstance story is in fact a decade or so before the opening scene of Project_0 ... Counterstance is when it all started and then grew into the interstellar war in a couple decades." So about **7755**. (Was: **What year is Counterstance?**) You said "50 years before the year 7777 opening scene". Project_0 *opens* in 7765 (the prologue battle) and is *played* from 7777. So: about 50 years before the prologue (≈7715), or 50 years before the playable part (≈7727)? Either way the war starts because of Vee's shot.
87. **The 2045 timestamp** is in Project_0's own storyboard (the first scene's on-screen date, "2045-11-23 14:32:10 UTC"). Keep it as a deliberate misdirect, change it to 7765, or drop it?
88. **Why was the alien on Pluto?** Round 1's three ideas (the lab, the test, the door) all have the aliens striking first, which the user doesn't want: "we need a very solid reason for them to initiate or do something else." Round 2's ideas are in STORY v5. Being worked out together.

89. **Partly answered 2026-10-01:** the hive isn't relatable; no aliens on Pluto "doesn't work the ending I have in mind"; they must be a real threat that fits Project_0. Now: QUESTIONS 91. (Was: **Aliens on Pluto: which direction?** (A) none: a fully human crime, the aliens stay in Project_0's later war; (B) the collective is human, the "aliens" began as people (a big change to Project_0); (C) keep the alien hive but give it a history and real reasons. Or none of these.
90. **The ending's scale:** a suit reactor can't plausibly turn half of Pluto to dust. Is the half-planet sacred, or open? (If it stays: Project_0 already plans a black-hole power plant disaster, and plants are built far from people.) **Answered 2026-10-01:** not sacred, "but it's a sick concept that I'd like to pull off if possible". Now: QUESTIONS 92.

91. **The alien on Pluto, round 4:** "the witness" (watches under a no-interference rule; humans do all of it; he can only tell the truth at the end), "the buyer" (bought the keys only to read people; a human does the takeover with the same keys), or neither?
92. **The ending:** framed as Vee's strike, really Pluto's black-hole plant opened with the stolen keys (the numbers work; Project_0's Ramblings already make a black-hole plant disaster the war's trigger). Yes, no, or tweak?

93. **Answered 2026-10-01 ("feel free to fix inconsistencies like mm and reactor position"): Pluto is the exception, fixed in Project_0's World.md.** (Was: Project_0 says plants are built far from people; Love Town's sits in the middle of town.** Keep the rule and let Pluto break it (the plant came first for the heat, and the poor built their homes against it, the way slums grew right up to the Bhopal chemical plant before its 1984 disaster), or drop the rule from Project_0?
94. **The reactor's name** (the townsfolk's name for it, the thing on postcards): yours, or shall I offer a few?
95. **Answered 2026-10-01:** the chain holds; the gate fits Project_0; the stall buys time (STORY v5 Agreed 19). (Was: the chain from round 5 (the gate at the edge, the aliens' quiet sabotage, the keys bought for access, an indiscriminate worm, the priest as operator, Vee using the plant): does it hold, and which link breaks? (STORY v5 round 5.)

96. **Storyboard draft 2** (the storyboard): its "Still open" list (the middle's structure and the roof boss, where they hide, how the gate and the Heart appear, the 14-15 beat, the priest's answers, the gesture at the strike). Section by section.

97. **Answered 2026-10-01: yes** (LORE 41). (Was: **Does Vee die in the blast?** If yes: how humanity finds out (the remnants, a recording found in the wreckage), and LORE 14 and 17 change.
98. **Answered 2026-10-01:** anxiety; the middle drafted in the storyboard. (Was: **The middle, from scratch:** what should the player feel through it? (Slow dread while the town looks normal; two engineers investigating and paying for each discovery; a siege; something else.)
99. **Answered 2026-10-01: A, she cuts it open.** (Was: **How Vee gets the reactor's power:** she cuts its containment open (she's a salvage cutter), she takes the aliens' controls in the chapel (they'd been inside the plant to stall the gate), or she never meant to (it breaks in the fight)?

100. **The middle draft** (the storyboard): what works, what doesn't; the faces; the length; the release script.

101. **Draft 1's release script** ("a hardcut restart to help those who are overtaken rather than killing or harming them"): you asked "Release script? What are u talking about?"; it's from your storyboard, the river chapter. Keep it or drop it?
102. **The gate's two purposes:** your line "you reckon we could honeymoon on Mars someday?" needs the gate to also link Pluto to the inner planets (Mars is inside the solar system). OK?

103. **Things I filled in while merging the storyboard** (change any of them freely):
    - the 14-15 robot: Vee cuts it apart with her salvage cutter (draft 1: a hand cannon);
    - Clyde's answer to your gate line: "On Mars? We could honeymoon *anywhere*. That's the whole point of it. Well. After the jar's full.";
    - Rafe walks past them on the street after the club, heading to the port;
    - Clyde turns at 00:17 exactly, right after the road;
    - in the chapel, the priest's answers are only described, not written (the dialogue comes later);
    - the strike: she cuts through the reactor's live brace (draft 1's ripping the core out of Clyde's body is gone);
    - her suit recorder survives, and her voice plays on every screen;
    - chapter names: Morning, The Clock, Inside the Heart, Our Customers, The Last Dance, The Oath.

104. **Answered 2026-10-01: Tombaugh.** (Was: **The town's name.** You: "Let's not call the place Love Town, it used to be called Love Town, Love Town feels too silly. Or am I thinking too hard?" Not too hard: it's a good instinct. The storyboard now has "LOVE TOWN" as a faded sign over the dead honeymoon strip. What do people call the town now? Some options: **Tombaugh** (the heart-shaped region on the real Pluto is Tombaugh Regio, named after Clyde Tombaugh, who found Pluto; our Clyde is named after him too); **Sputnik** (the ice plain inside the heart, Sputnik Planitia); **Heartside**; or a plain colony code the locals shortened. Yours?
105. **Answered 2026-10-01, differently:** the reveal is after the credits, on the aliens' world (LORE 46). (Was: **The chapel reveal:** with Vee asking nothing, the player learns the priest isn't human when he stops pretending: as the lights die around her charge, the overlay over his face fails for one flicker (Project_0's VR overlay), and the face underneath is no one's. OK?
106. **Answered 2026-10-01:** a setting, automatic or a press per action. Level 2 still open. (Was: **Charge level 3, Victor's way** (GDD 3.2a): should the chain play out once you let go (like the wheel), or should each blink need a well-timed press? And for level 2: any of Victor's moves you'd like to see? A clip helps.
107. **The performance and fidelity pass** (CS-139): start with measuring (a performance HUD) and pre-warming, before anything visual? And when: now, or after the story rounds?

108. **How does turning the town violent stop the gate?** (the user, 2026-10-01). Being worked out: see STORY v5 round 8.

109. **Answered 2026-10-02: a modular gun.** "a heavy pistol by default that becomes like a powerful shotgun on counter lvl 1, an ultra powerful sniper on counter lvl 2, akimbo machine guns at 3, and laser canon or sum lvl4". Built (GDD 3.7a).
110. **Answered 2026-10-02: a magazine and a timed reload.** Built.
111. **Answered 2026-10-02: any range.** Built; every round Clyde makes is a field-breaker (lore kept).
112. **Answered 2026-10-02: his forearm.** Built.
113. **The cutscene test** (Playground → Tab → Cutscene test): how did it feel? Story scenes as short in-engine cutscenes like this, or only the walk-and-talk where you keep control (QUESTIONS 81)? Sketches of the shots would make the real ones much better.

114. **"Why can I move forward when charging a jump"** (TEST_FEEDBACK): it's on purpose: winding a jump from standstill crouches you into a slow shuffle (70% of walking speed) so you can line it up, and a sprint keeps running through the wind-up for a running jump. Rather be rooted in place while it winds from standstill (the sprint version unchanged)?

## Open (2026-10-03, Clyde)

129. **His Counters:** you said "Iam not too too happy with Clyde's counters". The ones you'd played were the old timed guns; this push has the Spree and the Dome. Once you've tried them, what's missing? (For example: too short, not big enough on screen, hard to steer, the wrong idea altogether.)
130. **A hit with no Weight:** the gun drops by the Weight a hit costs, so right after a Counter (when you hold none) a hit costs it nothing until you parry again. Keep it that way, or should a hit always take at least one rung?

## Open (2026-10-04, the heroes as shadows)

137. **Answered 2026-10-07: still wished for, parked** ("I still wish we could do eyes yeah, but claude just isn't able to pull off expressive eyes..."; BOARD CS-190: what failed were faces on the 3D heads; the drawn strip is a mockup away, when asked). The question was: you chose close-ups of their eyes at big moments (a Counter, a story beat). They carry the story's face moments ("smiling", "tears running down endlessly, smiling and furious"), so they have to be drawn well. Shall I make one as a mockup for you to judge before it goes in the game?
138. **Answered 2026-10-07: yes** ("Enemies will be like our player characters"; BOARD CS-191, READY). The question was: the enemies and the townsfolk are still the old capsule figures. Should they become shadows in clothes too (simple outfits, hats, coats), so the hacked crowd's blue eyes light up a dark crowd of people?

## Open (2026-10-03, the heroes' looks: CS-006)

131. **Skin tones:** answered ("Skin tones are good"): kept.
132. **Hair:** answered for Vee ("looks good, could be longer": done); Clyde's bowl became spikes.
133. **Answered by the look (2026-10-04): her scarf again.** In the shadow look her white scarf is back as her one bright moving thing, and it turns gold with the Weight as it used to (Clyde's wraps and the screen on his rig do the same for him). Say if you'd rather it lived somewhere else. The question was: **Vee's Weight glow:** the scarf used to turn gold as your Weight built. Your outfits have no scarf, so I took it off; the gold now glows in Clyde's trailing wraps. Where should Vee's show? For example: her hair tie and ponytail tips, her cuffs, or the katana's guard.
134. **Faces:** answered ("I don't think expressions are working at all... we need something different, some stylized solution that makes them work"): replaced by 136.
135. **Answered 2026-10-03: shadow shapes.** The question was: **Which direction for the characters?** (Asked 2026-10-03, after "forget how I told you to make them look". The options are in CHARACTERS §0; the sheets `dev/shots/looks_vee.png` and `looks_clyde.png` show the same moments four ways: now, the old ink figure, the outfit shapes in shadow, and the same with the outfits' colours only in the edge light.) Shadow shapes (recommended); the colour look with its faces, hair and posture redone; anime models designed in a character creator (VRoid); or masks.
136. **Answered 2026-10-03: body language, and close-up cut-ins at big moments** (not eye marks). The question was: **How should they show emotion?** Body language (posture, head, breathing, idles; no face in play); small eye marks that narrow, widen and close (but glowing eyes mean Project_0's combat mode or the hack, LORE 26); masks whose eyes change shape; or drawn close-ups of their eyes at big moments (a Counter, a story beat). More than one can go together.

## Answered (2026-10-03, Clyde)

- **127. The Sun Gun:** "Ladder top, Gigaflare as Counter" → from 50 parries his gun is the Sun Gun (a click a quick beam, a hold the full one, smaller); Gigaflare (barrels round both arms) becomes his biggest Counter (CS-188, next pass). Until then the full Sun Gun stays at the top of his Counters.
- **The gun-arm (new):** "A rig he built" over his own forearm (no new story); built "Next pass" (CS-188).

- **125. Aiming:** "No no, the lock on mechanics are completely different for clyde. No lock on actually Just a straight up free aim shooter, no soft lock, no hard lock. Constant crosshairs. A very shooter as shooter." (and before it: "I also deeply love the aiming in idea ... We need to figure out some perfect middle ground") → free aim with the crosshair always there, no lock and no aim assist.
- **126. The ladder:** "gun's level should follow the streak, and however much weight you loose on hit, it drops u by that much" → it climbs with each parry and drops by the Weight a hit costs (half of what you hold, rounded up).
- **128. Co-op:** "in CO OP, you stick to who u chose" → V does nothing there.
- **The heroes' movement (new):** "Vee is high jump dive girly, Clyde is essentially Spiderman" → CS-186.

## Answered (2026-10-02, Clyde)

- **121. Aiming Clyde's gun:** "no button to aim in, he's aiming at all times? Oh wait there's also first person... damnit, should we make parry a different button then? I dont want two different buttons for each character, parry has to be a consistent key" → the parry stays one key for both; always aiming, first person on a key: proposed in GDD 3.7b (Q125).
- **122. His animations:** "I don't have refrence clips for u this time ... I did have GPT research my favourite titles for gunfu" → proposed as pose sheets first (GDD 3.7b §4), from the research (RESEARCH "Clyde, gun-first").
- **123. His Counters:** "as the parry count goes up the gun automatically upgrades ... and then we need counters on top of it, like a big, cinematic really sick attack" → the ladder and the Dome (GDD 3.7b §2-3; Q126-127).
- **124. Vee's sword:** agreed in the order (2026-10-02): the consolidation, Clyde's design, shaped destruction, then the katana (CS-180).

## Open (2026-10-01 night, sound)

119. **Answered 2026-10-02: all code.** "We can't involve third party sfx, unless u can avail them yourself somehow. I rely on you for all content generation." (Was: all code on the new kit, or real recordings mixed in.)
120. **Answered 2026-10-02: yes, with a toggle.** "let's revamp them with the new system ... Feel free to rebuild the sfx, and give me a toggle to switch back and forth between the two." Built: 67 actions, Settings → Audio → Classic sounds (CS-161).

## Open (2026-10-01, the tooling pass; details in docs/archive/TOOLING.md)

115. **Answered 2026-10-01: "No, no github checks".** Sessions run the check before pushing; nothing on GitHub. (Was: should a failed check stop a deploy, with GitHub running it on every push?)
116. **Asked again, plainly (2026-10-01; the first time the answer was "What?"):** when you restart the Playground, a couple of tiny internal values from your last fight stay behind. Example: which of the parry animations plays next. You'd never notice it while playing; it only makes my automatic tests a little less repeatable. **May I reset them on restart?** It changes nothing you can see or feel. (CS-149)
117. **Answered 2026-10-01: all four.** "I like all the tools suggestions, all be it i was hoping that the focus would be more things like animation toooling, sfx creation, music creation, cloth sim, particle sfx etc etc etc". The creative tools were built first (the Lab, docs/TOOLING.md §5); CS-148, CS-150, CS-151 and CS-046 stay wanted.
118. **The Lab runs on your Mac from the repo** (`python3 dev/serve.py 8767`, then http://localhost:8767/lab), not on the live site. Is that fine, or do you want it on the iPhone too (then it would ship, hidden behind a key)?

## Withdrawn (2026-10-01): the user prefers to rewrite the story together, section by section (STORY v5)

- **83 answered:** "the girl had the swords and the guy has guns, in my story board I accidentally reverted it" (also answers 78 a). **82, 84 and 85 are withdrawn:** "I don't wanna answer them, but rewrite the whole thing with you, one section at a time". Their ideas may come back up in the right section.


82. **Does v4 work for you?** It keeps your beginning and ending and rebuilds the middle as one chain: the priest learns how their cheap implants work → a trap built for Clyde → he plugs the trap into himself to find out what's happening → it takes him. Four threads run through it: he falls and she catches him (until the end, when his body catches her); the dance at the club that comes back in the duel; the chapel bell from the wedding that turns out to be the broadcast's rhythm; and the oath, the one thing they never told anyone. Yes, some of it (which parts), or no?
83. **Weapons:** Vee the blade and Clyde the gun, as LORE says? Your ending is a blade ending (she parries, takes stance, drags her weapon behind her). The 14-15 hand cannon can stay as one of her gadgets.
84. **The duel in co-op:** Clyde's player doesn't fight Vee. They fight the hack from inside, with the birth scene's controls back (upside down, black and white, reversed), and whatever they manage makes Clyde's attacks hesitate, which is why Vee finds him "so easy" to parry. It means dropping the "Clyde survives" alternate ending. In or out?
85. **The cast:** v4 brings back a few faces (the priest, a friend who becomes "the Courier", a customer with drones, an old honeymoon couple who never left, and one stranger, "the Handler"). Will you name them, or shall I propose names?

## Open (2026-09-30, the storyboard): details in STORY.md v3

If 82 is yes, v4 answers 79, and 78 (a)-(f) become 83-84 plus v4's table.


78. **Where the storyboard disagrees with settled lore.** Which one wins, for each?
    - (a) Weapons: LORE says Clyde has the gun and Vee the sword. The storyboard gives Vee the hand cannon and Clyde the blade.
    - (b) The duel in co-op: LORE says the two players really fight and the loser's hero dies. The storyboard has Vee hugging him and parrying, then one cut. Is the real player-vs-player duel still in?
    - (c) After the duel: LORE has a last fight against the priest at full power. The storyboard has Clyde's body parrying for her, then the core and the shot, with no fight against the priest himself.
    - (d) The very end: LORE has her escaping to Earth and warning everyone. The storyboard ends on half of Pluto turned to dust. Does the Earth part still come after?
    - (e) Love Town: LORE says it's the colony they live in. The storyboard calls the frozen river "formerly known as Love town". Where do they live?
    - (f) Aliens: nobody sees one in the storyboard. Is the priest the only one, and the only brutal kill?
79. **The middle.** Which of these, if any? (A) the bosses become people they know; (B) the priest helps them mid-story and points them to the last implant; (C) Clyde's small warning signs grow after the first stolen implant, seen only by Clyde's player in co-op; (D) the enemies move in time with the broadcast, and the player works that out; (E) fewer quiet scenes in a row and one ambush instead of two. My pick: A and C, maybe B.
80. **What to build first?** (a) the montage; (b) the club; (c) the foundations (two heroes at once, the partner on autopilot, chapters and dialogue) with a bare test chapter, then the montage. My pick: (c) then (a).
81. **Quiet scenes:** you keep control in every scene (walk and talk), and the tender moments are "hold a button" moments (hold to take her hand, hold to hug)? The finale stays the one scripted exception.

## Answered by the playtest feedback (TEST_FEEDBACK.md, 2026-09-29)

- **58 (a), light shafts:** "I don't see the light shafts u describe" twice. They were redrawn on 2026-09-29 to be visible; waiting for another look.
- **58 (b), ink speckle:** "Ink is cool, I barely see it, but it's cool." Kept.
- **60, the tone of kills:** "The mercy kill should be one hit, not a flurry"; the brutal kill "was fun", "make it brutalar, as brutal as you can". Both built 2026-09-29. Still open: "Mercy kills don't look very mercy, but ehn, idk how to help u improve them" (CS-049).
- **63, the unlock order:** superseded by the storyboard's order (stolen implants unlock the powers).

## Open (2026-09-28, the second look at your references)

77. **Answered (b), 2026-09-28:** "The three rings are drawn in a shape and position that has nothing to do with the strike or the enemies." The coil is now the dragon wrapped round the ones it hit, climbing to the head over the crash. (a) closed too: after playing it, "10/10 the new dragon is FANTASTIC. Love it, love it, love it." **The Flame Dance's dragon: "the wrong shape".** You liked the new sound, but not the new dragon ("lingers a bit too long ... also in the wrong shape"). The coil now lasts 1.6 s. What's wrong with the shape?
    - (a) **The flying ribbon:** it reads as a flat band, not a dragon. Give it more of a body (a thicker head, a spine, a tail that thins)?
    - (b) **The coil at the end:** three rings in a row over the fight don't read as a dragon. Instead:
      - the dragon rearing out of the crash, head high, one S-curve, fading fast;
      - or no coil at all (the original's ending, with the new sound).
    - (c) **Both.**
    - Meanwhile, "original dragon, new sound" is one press of N away in the Playground.
The measurements behind these are in RESEARCH.md, "A second look at the user's references".

73. **The Flame Dance and the Star, after the second look.** You agreed with the complaints ("I also have the exact same complaints").
    - **Answered for the Flame Dance, 2026-09-28:** "the flame dance rework sounds the most interesting for now". Built: (a), (b), (c), (d), and the black beat from (e), plus a new sound for the coil. On (h): "Yeah sure add the new sound and let me try both versions side by side". The new version has its own sounds (a bed, dips, a new ignition, flight and crash); the original keeps its own; N switches in the Playground. Still yours: (f)-(g), the Star.
    - The options:
    - (a) **The dragon becomes a flame ribbon with a head,** drawn as flat shapes like the clip: a thick band (crimson outside, a white-pink core, ragged flame edges, dark smoke inside). No legs, teeth, horns, whiskers or scales.
    - (b) **It ends coiled and stays:** three loops, still, in the world for about 3.5 s, fading while you play on. No cutscene; you keep control.
    - (c) **Wound marks:** every cut leaves a glowing red line on the enemy, held about a second until the dragon burns it.
    - (d) **A line of light across the whole screen** at the end of the strike, held about 0.7 s. Both clips have one.
    - (e) **Cards:**
      - a black frame, 1-2 frames long, right before the brightest moment;
      - a flat crimson frame with your silhouette.

      Question 74 limits these.
    - (f) **The Star's aftermath stays:** the four-pointed star on the horizon for about 5 s, turning into gun-sight rings, its flare a line across the screen, while you play on.
    - (g) **The Star's release in colour:** a whiteout, then an inverted magenta picture, then gold, instead of white and gold only.
    - (h) **Sound:**
      - a low rumble under the whole Counter;
      - the two total silences become deep dips;
      - one true silence of about a tenth of a second stays, right before the crash.

      This changes existing sounds, so only with your OK.
74. **Fast flashes against flash safety.**
    - The clips flash up to 4 different full-screen colours in one second (black, crimson, a sun, white).
    - The game allows about 3 full-screen colour frames a second at most, and none when Flashes is turned down. That's the usual safety rule for people sensitive to flashing light.
    - Options:
      - (a) Keep the limit and build the cards from changes that aren't big flashes (dark red to black rather than white to black).
      - (b) Allow the faster sequence only with Flashes at 100%, with a warning at the first start (CS-055).
      - (c) Leave it as it is.
    - My recommendation: (a) by default; (b) only if you want the exact look.
75. **The finale music: which route?** (This follows 72.)
    - I measured why "The End" sounds nothing like "Absolute Rage". Compared with the reference, ours:
      - is nearly mono;
      - has its sound bunched in a nasal middle, with no body and no bite;
      - plays the same rock beat in every bar;
      - is loud and flat from the first second;
      - changes chord every bar, where the reference sits on one note;
      - uses dead silence at its big moment, where the reference has a quick sweep.
    - Part of that is the writing and the mix. The rest is the instruments: raw oscillators can't sound like an orchestra and a band in a room.
    - Options:
      - (a) **Fix what code can fix:**
        - spread the instruments left and right, and rebalance them;
        - write it the way the reference moves: a held D, drums on the first beat, faster after the drop, a sweep instead of silence;
        - start quieter and climb.

        Quick. It will sound better, but still like a synthesizer.
      - (b) **Real instrument recordings** (freely licensed sample libraries: orchestra, choir, big drums, guitars), played by the same code. It stays synced to play and adaptive (CS-020). A few megabytes to download. The biggest step up that keeps the music in code.
      - (c) **Produced music:** a track made in a music tool (by you, a composer, or licensed), delivered as separate layers (drums, bass, strings, choir, lead) that the game mixes live. The closest to the reference and the least flexible, and it needs the rights.
    - My recommendation: (a) now for the measured gaps, then (b).
76. **Small speakers.**
    - Our biggest sounds (the dragon, the Star, the ground slam) put about 85% of their energy in deep bass that phone and laptop speakers can't play.
    - Through a speaker model they sound about half as loud or less on a phone.
    - Options:
      - (a) a "Small speakers" setting, on by default on phones, that adds audible overtones to the deepest booms so the ear still hears the weight;
      - (b) rebalance those sounds in the sound pass (CS-050);
      - (c) leave it.
    - Try it first: TO_TEST has a phone-speaker check.

## Open now (2026-09-28)

57. **Q46, asked again in plain words: should fights breathe?**
    - Right now Arcade waves come back to back.
    - The idea: after each wave, a few seconds of calm (just the rain, the score tallied on screen) before the next one starts.
    - In story rooms, a short quiet beat after every cleared room.
    - Like a song with quiet verses between loud choruses: the loud parts feel louder.
    - It costs ~1.5 s per wave. Yes or no?
58. **Q50, asked again in plain words: two small visual extras.**
    - (a) **Light shafts:** when you land a heavy parry or a Counter peaks, visible beams of light cut through the rain and fog from the impact, like sunlight through clouds but from the blow. This fits your pitch-black OLED look: the only light in the scene comes *from the fight*.
    - (b) **Ink speckle:** in the black-and-white impact frames, add a few spatters of ink, like a brush-pen drawing.
    - Which, if any?
59. **The visual direction** (Q47's answer): pitch black with small, very bright amber and flame highlights, always night, as dark as possible, made for OLED.
    - The current default colour grade drains shadows to a teal murk (from Fate HF).
    - Proposal: the visual pass makes true black the floor and amber/fire the only warm light. Parries stay steel-white. Keep the teal as an option or drop it?
    - Note from the second look (2026-09-28): the Fate reference isn't black. The cave is dark teal (median brightness 0.17), and the figures read as darker shapes against lighter fog. On pure black, a black figure disappears unless its rim or a backlight carries it. So if the grade goes pitch black, keep something lighter behind the figures.
60. **Kills, violence and tone:** bloodier, or soft and merciful (they're killing people they know)? This decides how the finisher variants look (RESEARCH.md: "Finishers that don't take the controller away").
61. **Gun combat for Clyde:** its own design session. When?
62. **The character redesign:** its own session. When? The notes to prepare it (constraints, the sketch pipeline, clothing, the body, the questions to answer) are in docs/CHARACTERS.md.
63. **Progression order:** the proposed unlock table in STORY.md v2. React to the order.

## Answered: the outside review's questions (2026-09-28, night)
- **68, the guard:** every side, "that's the vision". The code already does it.
- **69, healing:** "Arcade mode brings your HP to at least 40% after each wave ... Parry heals nothing. Story mode heals nothing." Built.
- **70, the dodge:** "dodging is fine the way it is, just needs some measures/cooldowns to avoid spam ... a one off here and there life saver. And also dodging only works when stationary to backwards, so dashing into an attack does nothing." Built: backstep only, plus the winded penalty. Measured: mashing backsteps went from 13 damage to 305.
- **71, room names:** keep "LOVETOWN" for now; proper security later.

## (Superseded) Open: from the outside review (2026-09-28)
An outside review measured the defence in the dojo (45 s against 3 swordsmen and a brute, never attacking, 3 seeds). Damage taken: standing still 333, holding guard 242, mashing parry 227, mashing sideways dashes 75, **mashing backsteps 13**, perfect reads 0. Mindless dodging beats reading, which undermines the parry, the heart of the game.
68. **The guard:** the GDD says it covers the front; the code blocks from every side. Front only (as designed), or all round (as built)?
69. **Healing:** the GDD says no healing from parries or cleared rooms; the code heals 1 HP per parry and 35 per cleared Arcade wave. Keep either, both, or neither?
70. **The dodge:** my recommendation is that a dodge that dodges nothing rusts you, like a missed parry (it costs a beat), and that dashing has no dodge window unless it's timed (the perfect dodge stays, the free i-frames go). Options:
    - (a) that;
    - (b) no reward for the perfect dodge, just movement;
    - (c) leave it.
71. **Co-op room names:** every device suggests "LOVETOWN" on a public server, so a stranger who types it could join. It's now impossible for them to kick your partner out (fixed), but they could still take an empty room. Keep the easy shared name, or use a private code you share once?
72. **The ending music:** "they sound absolutely nothing like the inspiration tracks". See the note in STORY v2 / the reply of 2026-09-28: the synth can copy structure (key, tempo, sections) but not the sound of an orchestra or a vocal track. Real composed or licensed music is the honest answer for the two finale songs. **Measured 2026-09-28** (RESEARCH, "A second look"): the structure wasn't copied faithfully either (tempo, drums, harmony, the silence). The routes are in 75.

## Open (2026-09-28, evening)
64. **Stepped poses on chosen moves only?**
    - You said no to an anime frame rate, and that stands: the game runs smooth.
    - The new GPT paper suggests something narrower: just a few moves hold their poses for two frames, while the camera, your control and everything else stay smooth. *Spider-Man: Miles Morales* does this for Miles alone ("Vibe the Verse").
    - Example: Thunderclap's crouch holds, and then the flash is instant.
    - Try it on 2-3 moves, or leave it?
65. **A sound priority system:**
    - Each sound gets a rank, so in a crowded fight your own hits and the enemy warnings always cut through, and duplicate or far-away sounds step back (Monster Hunter Wilds does this).
    - It would change the balance of sounds you're happy with. Now, later, or never?
66. **The ending music** ("Vow" and "The End", J in the Playground) still waits for your ear.
67. **Sheathing the sword** (the parry as a draw-cut from the scabbard): still open, no rush.

## Answers of 2026-09-28 (evening)
- **57:** "Arcade mode should always prioritise and maximise the fun ... do what you see is best". The break after a wave stays (~2.6 s: the tally, a revive), and any player can attack to start the next wave at once. The music valley comes with the adaptive score (CS-020).
- **58:** "let's test it": light shafts and ink speckle are built, with settings (TO_TEST).
- **60:** "Aliens will be brutalised, and the townsfolk will be quietly and softly put down, depending on if a finisher is possible ... no mercy if they get hit by the Star". Built: finishers on townsfolk are mercy kills; aliens get a brutal finisher; every other kill is unchanged. The Playground has an Alien toggle to try both.
- **63:** "I agree with your unlock system."

## Answers of 2026-09-28 (later)
- **57 (fights breathe):** the user asked "what difference does it make?". Explained: contrast makes the loud parts feel louder; it gives a beat to read the score, revive and regroup in co-op; and it's the natural place for the adaptive score to drop to its bed so the next wave's slam lands on a downbeat. Recommendation: yes, 2-3 s, skippable (attack to start the next wave at once). **Still the user's call.**
- **58 (light shafts, ink speckle):** "sounds cool". **Not built yet**; now board card CS-041.
- **59 (the grade):** it will end up pitch OLED black, but only once the final visual direction is settled. Deferred to the visual pass.
- **60 (kills):** the user's idea is soft and merciful for the hacked townsfolk, and **the alien kill as the most brutal thing ever**. Proposal in STORY.md v2 ("Kills: mercy for people, brutality for the alien").
- **61 (gun combat):** later ("we'll get to that eventually").
- **63 (unlocks):** the user asked whether unlocks just happen as you proceed, with no currency. Yes (STORY.md v2 progression), with optional mastery on top and a few found in secret rooms.

## Answered 2026-09-28 (recorded in STORY.md v2, GDD and BOARD.md)
- **39-40, finishers and tone:** finishers are "oke, not great". Violence is open (60 above).
- **41, finishers:** varied finishers for every normal enemy, special ones for significant characters like Sifu, and never taking agency away: the player's own action must be the finisher. Researched (RESEARCH.md); to design.
- **42, anime frame rate:** no. "Frame rate remains standard game. We aren't trying to make an anime here." The existing on-twos became a setting, off by default.
- **43, cinematic Counters:** music synced to a Counter's intensity, yes. "A whip back to gameplay", never: the player must never feel they lost agency.
- **44, the sound mix:** don't touch the sounds for now. The visuals get their own pass.
- **45, an adaptive score:** "VERY important". Procedural is fine. Every combat and game moment synced with the music, with the Odyssey bowstring as the dream (RESEARCH.md: "Music that waits for the player").
- **47:** answered as the visual direction (59 above).
- **48, the diegetic story HUD:** yes. The scarf may change, or only one hero wears one.
- **49, phones:** yes to the phone quality tier and the layout editor. Also wanted:
  - every setting a PC game has, on every platform (The Last of Us Part I as the benchmark);
  - the upscaler (MetalFX isn't reachable from the web; FSR 1 is);
  - a safety net: if the game crashes or drops under 10 fps, it resets to the best defaults for the hardware.
- **51-56, story:** all answered; see STORY.md v2.

## Progression (its own session)
8. What unlocks over the game: which movement, which systems, in what order?
9. The currency or system that unlocks things: collectibles, secrets, challenges, records?
10. Stats: which ones, and how do they grow without becoming a gear treadmill?
11. What secret rooms give ("bonuses or powers").

## Lore session (mostly answered in LORE.md and STORY v2: names, roles, the resource's name "Weight", Night One retired; what's left is the character redesign and the chapter list)
12. Tone: grounded revenge like Sifu, or an anime shōnen epic?
13. Setting and era (katanas, rifles and fire magic in a burning city right now).
14. Who the two heroes are to each other; which one is ranged and which is melee.
15. Their names, looks and colours.
16. The villain.
17. Why the city is trying to kill them.
18. Magic: whether it exists, and its rules.
19. The word for stored parries (replacing "debt" and "answer").
20. The Counter tier names and the ladder.
21. Enemy identities: human, supernatural or both, and new types.
22. Bosses, including whether Kagerō stays.
23. The levels: how many, and where. The club is settled.
24. Whether Night One is in the game.
25. How the story is told: short in-engine scenes, text only.
26. The ending and the credits.

## The last Counter and its songs (raised by the user, 2026-09-25; LORE.md)
27. **Answered 2026-09-25:** there are no rights to the two songs, so they are references only. Two original pieces with the same shape are in `js/music.js`: **Vow** (for "I'll never stop loving you") and **The End** (for "Absolute Rage").
28. **Answered 2026-09-25** (LORE 22–24): the finale is semi-scripted (auto-parried barrage, then a hard prompt, then a hold for the length of "Absolute Rage"). Every suit runs on a fusion micro-reactor (the user corrected "mini black hole"). The wife survives canonically, though either works. The credits show the flight to Earth.
32. **Answered 2026-09-25:** letting go while the hold is still prompting overloads the reactor, and the survivor dies.
33. **The exact timings** (when the strike lands against the song) will be worked out later (the user).

## Co-op (raised in the pass 3 review, 2026-09-26)
34. **Answered 2026-09-26:** both down ends the run (no retrying the wave). Solo, a death ends it too. A new run starts from Settings → Arcade → Start at wave.
35. **Answered 2026-09-26:** friendly fire is off by default ("far too much chaos"). It's a switch in the co-op panel, and the host's setting counts for both.

## Settled in the GDD, but held back from building (2026-09-26)
36. **Answered 2026-09-26:** the glints stay ("it's whatever").
37. **Answered 2026-09-26 and built:** enemies guard ("my wife's mashing her way through the game").
38. **Answered 2026-09-26 and built:** the ability menu ("we desperately need it, for revives and healing from a distance"). It's on Q (hold) with F to use, and E stays the Counter. Pass 2 (2026-09-26): hold Q to choose, tap Q to use. The first six abilities are in; the list is still open to more.

## Found in testing (no decision needed now)
- Enemies per room, bosses per level, the total number of abilities, the game's length.

## Sheathing and carrying the sword (raised by the user, 2026-09-25)

- **The idea:** sheathe the sword out of combat (or hang it on the back) and draw it to fight.
- **Why it's interesting:** every fight could open with a draw-cut (iai), which suits Counterstance and Demon Slayer, and walking and running sheathed frees both arms for more stylised running.
- **What it touches:**
  - Can you parry while sheathed? One answer: the parry *is* a draw, a sheathed parry is an iai deflect, and it would look spectacular.
  - When does it re-sheathe: on a timer after the last threat, or on a button?
  - Does the Wall carry you while sheathed?
- **Waiting on:** the user's call, and the Demon Slayer reference clips.

## Answered after the sweep

161. **Clyde's meteor on an empty gun** (2026-10-13, FB-697: "Why does clyde keep shooting on his dive down even when he's out of amno?"): once
     the magazine is empty, each held blast buys its shell with Weight (4 a shell, the same rule as his other held blasts, 2026-10-07). It
     was invisible; now those blasts flash gold with "-4" over him. Keep buying shells with Weight, or stop the blasts when the magazine is empty
     (the meteor still falls)? My pick: keep it, it's his kit's one rule, and now you can see it.
     **Answered 2026-10-14: "Stop when empty"** (FB-751): an empty magazine, one dry click, no more blasts and no Weight spent; the dive still
     lands (js/heavy.js stateMeteor; check `moves`).

139. **Should the 55 ms cap on a parry's freeze cover kills and the dive's landing too?** (2026-10-13, asked again plainly 2026-10-14
     after "What? What freeze cap what are we talking about?", FB-709) When a blow lands, the game holds the picture for a split second
     to sell it (hit-stop). Rule 2 caps a parry's hold at 55 ms, and since 4ea951c the Hit-stop slider can't stretch it past that. Other
     holds aren't capped: a kill holds up to about 160 ms, the dive's landing up to 300 ms. Cap those at 55 ms too, or keep the longer
     holds there? My pick: keep them; rule 2 is about the parry, and a kill or a landing is where the longer hold sells the weight. (Found
     on the way: some holds get the Hit-stop slider twice, 2.25 times at your 1.5; the impact system's one table fixes that, CS-239.)
     **Answered 2026-10-15: "Make it a trial option"** (FB-808): pause → Try options → The freeze on a hit (js/variant.js freezeCap, js/time.js).
168. **Clyde's lift and throw: keep it or take it out?** (2026-10-14) Since 2026-10-07 Clyde picks up a crate or a pot near him (a
     held melee) and a click throws it (js/heavy.js, CS-222). You answered Q151 "No it's moot for now, maybe he can pick up or do something
     with debris later" (FB-711), which reads as either "not now" or "it's fine for now". Keep it as it is, or take it out until the debris
     comes with the impact system (CS-239)? My pick: keep it; it's small, it works, and the debris idea grows from it.
     **Answered 2026-10-15: "I have no idea that was a thing, but yes, that'd be cool to later expand upon."** (FB-809): kept; CS-236.
167. **Do the added body reactions feel better?** (2026-10-15, CS-234, FB-635.8–9) In Playground, compare the same running cuts and parries with **Body and contact → Today’s**, then **Grounded**. Do attacks feel more solid and connected, or does the character look stiff and held back? Movement speed and attack timing are unchanged. **Elastic** is the stronger version to compare afterward. Report a favourite (Today’s / Grounded / Elastic), the hero/action and what looks wrong, if anything. Nothing has been selected or approved yet. The full review checklist is in `docs/TO_TEST.md`; do not make these production defaults before the verdict.
     **Answered 2026-10-17: "The both heroes trial options, I can't tell much of a difference but overall the game feels good if I have them all toggeled on, so I guess approved? Body and contact on driven, and all the other new trial options also approved over today's variant."** (FB-939): Driven, Directed, By material, Soft and floored are the defaults (js/variant.js); option A comes out when Codex's current pass on embodied.js lands (CS-234).
