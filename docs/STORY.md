# Counterstance: story mode

## v5: rewriting it together, one section at a time (started 2026-10-01)

**Implementation started, 2026-10-02 (CS-177).** The user: "I want you to look at the storyboard and start building the main campaign, locations, areas etc." Ten locations are now playable blockouts, with an opening traversal/combat skeleton from chapel square to the club and home. New campaign and Explore Tombaugh are separate; the location tour does not advance the story or overwrite its save. Five walking lines are copied from the storyboard. This is not a new story draft: the montage, dance, supporting cast scenes, oath, later encounters and finale remain to build. The temporary bar interaction skips to 00:17; it does not settle the finished clock/dance pacing. GDD §11 and CHANGELOG have the exact scope and checks.


**How this works now.** The user, 2026-10-01: "I asked you to help me understand what's going wrong and rewrite with me, rather than just do the whole thing yourself ... rewrite the whole thing with you, one section at a time, back and forth, throw ideas and thoughts against each other until we have something concrete, it also especially needs to fit into Project_0's rules and boundaries."

- One section per round: what's working, what isn't, ideas thrown against each other, the user's call.
- **Only what the user agrees goes in "Agreed" below.** Ideas on the table stay labelled as ideas.
- Every section is checked against Project_0, now in this repo in full (PROJECT0.md: §7 the rules, §8 where Counterstance sits and the echoes between the two stories). Project_0 can change too, when the user agrees (PROJECT0.md §10).
- **`Storyboard.md` is the one living storyboard** (2026-10-01: "there's one that we keep updating and editing until we are satisfied"), written as plain prose and script with no status tags; the user's draft 1 is in git history. Decisions are recorded here and in LORE; open questions in QUESTIONS. v4 (below) is set aside.

### What the user loves in stories (2026-10-01; the bar, not templates)

"I love stories, they have been the most impactful things on my life ... they have all shaped me as a person." Attack on Titan ("forever the most important piece of media for me at every level"), Vinland Saga (realism, historical accuracy, dialogue, themes, delivery), Final Fantasy VII, NieR Replicant and Automata (the mind-bending narrative, how it pieces together, moral and philosophical themes), Cyberpunk 2077 and Blade Runner (aesthetics), Christopher Nolan (Interstellar, Oppenheimer, The Odyssey), Orb (dialogue), The Good Place (its afterlife), Expedition 33 (story, execution, presentation), John Wick (gun combat), DBS: Broly (animation, score, a simple but deeply impactful story).

**These set the standard; they are not templates.** The user, 2026-10-01: "stop tryna copy Isayama into everything, the point was to let you know the standard of writing that I love, not to recreate AoT in every little moment."

**Environment rebuild, 2026-10-03 (CS-185).** The user rejected the dark, non-destructible locations and asked for beautiful, reactive environments designed around the movement and the canon. `ENVIRONMENTS.md` records how the ten rebuilt spaces use the storyboard. Warm chapel, working garage, industrial shielding, abandoned honeymoon pools and grounded departure hall retain their story roles. The destructible outer works are retired shielding; ordinary play does not enact the live-ring finale. No new plot decisions or changes to Project_0.

### Open in the story (not decided; 2026-10-16)

The user, on the docs sweep's six questions: "All those questions are open for me to I havent figured them out yet". Where the docs
state one side of these (the storyboard, LORE, the timeline, PROJECT0), it is a draft, not a decision: build neither as settled, and
bring them to the next story session.

1. **Where the game and its tutorial start:** on the walk to the club, or inside the club fight (Storyboard.md says both; the montage is watched, FB-681). "No idea, havent figured it out yet."
2. **How long the story runs:** one night (LORE) or about three days, wedding to day 4 (the storyboard). "No idea either."
3. **The co-op duel:** a real fight between the players where the loser's hero dies (LORE 12), or only the embrace (Agreed 5). "Maybe? Idk?"
4. **The finale's held prompt** (LORE 24.4: let go early and the reactor overloads): still in, or the storyboard's one clean cut. "Maybe?"
5. **Vee's suit recorder surviving:** "still a proposal" (the storyboard's last scene states it).
6. **Project_0's three canon lines** (PROJECT0 §8's survivor reaching Earth, §7's "true sentences", §7's chapel core): "Hold it till it's setteled". PROJECT0 stays as it is.

### Agreed

1. **Vee has the swords, Clyde the guns** (LORE 17 stands). The user: "I thought it'd be cool yeah if the girl had the swords and the guy has guns, in my story board I accidentally reverted it."
2. **The falls are on purpose** (2026-10-01, "Yeah absolutely"): he falls (first steps: head-first, no catch), she catches him (18-19), a thread through the whole game.
3. **The montage stays on the two of them** ("Focus on the two of them in the montage"). The town stays out of it.
4. **Picking Vee:** "the montage until they see each other is the exact same, maybe with adjusted surroundings and parent models."
5. **The duel ends in an embrace** (section 7, agreed early): "Vee hugs him, which melts Clyde, for ever a second, and that's when she deals him the killing blow." Project_0's prologue echoes it later, when the hacked son kills his mother in a hug: "OH SO PERFECT!"
6. **Vee's shot starts Project_0's war** (section 8, agreed early): the aliens go to war because of it. "YEAAAH THAT'S GOOD! That's SO GOOD!"
9. **A human sold the keys.** "I like some concepts, a human selling access keys to the aliens is great and very realistic, also I want to use code analogies so that it all makes sense, public keys, private keys, remote connections, all the lingo and concept must make sense."
10. **The core conflict is individualism against the collective** ("The core base of conflict is individualism vs collective").
11. **The standard is brutal realism** (Yoko Taro, Hajime Isayama): "The whole love outweighs a planet is not me, don't like it. The reason I like Yoko Taro and Hajime Isayama's writing so much is because it's brutally real, no fantasy or arbitrary concept can just override the cruelty of reality." So nothing like "love outweighs a planet".
12. **Clyde and Vee are not targeted:** "Not a fan of them targeting our couple either, they are just any other folk on the town, they shouldn't get special attention." (This retires the draft's "little do they know that last one was intended".)
13. **Fantasy on the surface, a real mechanism underneath.** "We frame it as love moving the corpse but the reality is in fact dead man's switch. We can frame things in fantasy while still having justifications for it."
14. **Real engineering talk between characters**, never explained to the player: "while we don't need to explain SSH to user in game, the lingo between characters must make sense with real concepts like private signing keys, scheduling cron jobs, radio waves, frequency differences and other engineering and hardware terms, with some liberties taken for future like having mini reactors to power humans or black holes".
15. **The hive isn't relatable** ("Yeah a hive isn't exactly the most relatable"). In Project_0 the aliens are "a means to an end", so being arbitrary there is fine, "but in Counterstance obviously you won't know that so they do need to be a very real threat and still make sense with Project_0". Project_0's contradictions are to be fixed too.
16. **No aliens on Pluto doesn't fit the user's ending.** Someone has to be there to see it.
17. **Power:** a nuclear battery in every implant, a fusion reactor in every suit, and the plant powers places, never people (PROJECT0 §2).
18. **Love Town's reactor stands in the centre of town:** "Yeah oke, I am happy with the split, it makes sense. Put the reactor in the center of LoveTown, like Nibelheim's reactor tragedy, it's their big shining heart of the whole planet. Something that's celebrated and looked up upon. It powers everything." (The black-hole plant; its name is open, QUESTIONS 94.)
19. **The chain** (2026-10-01, "I like the latest chain you put up, the gate is a cool concept"): Pluto hosts humanity's first gate out of the solar system, the aliens' red line; they **buy the stolen signing key** for inside access and **stall the gate to buy time** ("Ah, now that I like! The pluto sabotage is buying time"); the worm spreads indiscriminately; **the priest is the operator** ("I do love that the priest is in the perfect position, confessions and what not"), who **answers Vee honestly**; the chapel is where **the aliens' existence is revealed** ("my issue was some random guy from their town being the target rather than the big reveal of it being an alien all along"). Rejected: making the gate look "cursed" ("B is shit, what the hell, really? Curse?").
20. **The ending's energy is the reactor** at the heart of Love Town, framed as Vee's strike. (Its first version had her survival and testimony start the war early; superseded by 25 on 2026-10-01: she dies, the remnants tell the truth.)
21. **How much the priest tells her** is a dialogue question for later.
22. **The middle's feeling is anxiety:** "Why's this happening, when am I gonna get hit next, what went so wrong. An anxiety of who's doing all this, why? how much of a trouble are we in? Where did it all suddenly go so wrong."
23. **Vee cuts the reactor open** (A): "of all the people she'd know best how to get her hands on it."
24. **The middle is drafted by me at the user's request** ("feel free to draft the whole thing, I genuinely don't know what to do"): the storyboard.
25. **Vee dies in the blast**; the truth comes out of the remnants (LORE 41).
26. **The gate is one line on the walk to the club:** "How long do you think until that gate is built, you reckon we could honeymoon on Mars someday?"
27. **A real clock runs in the game:** "an actual clock running in game, that the game follows as point of reference for shit happening. Gives the player a very tangible thing to pace themselves on."
28. **The seller sold the key for tickets off Pluto** ("I like that the guy sold the keys to get tickets off pluto too"), asked "why does this man have keys to begin with?": answered in the play-by-play (Pluto's light delay forces a regional signing key at the local depot; he looks after it).
29. **The middle as a play-by-play with dialogue** (asked: "I need a play by play, you know how I wrote a full chain of events? Including dialogue?"): written in the storyboard.
30. **The aliens can lie** to anyone outside the collective, and do anything at all if it serves the whole (the user: "they should be able to commit any and all sins with zero consequences as long as it means good for the greater hive"). Changed in Project_0 too. This replaces 7's "the aliens' weapon is the truth".
31. **The priest is preachy** and doesn't care about technical details: "the man of god really couldn't care less, he should be extremely preachy."
32. **At the chapel Vee asks nothing:** "she shows up silent, and without warning begins charging, without confirming a thing, she just has a target to hit".
33. **Never the word "hacking"** ("It's so overused"): hijacking, taken, compromised, remote session.
34. **Rafe sold the key for his daughter and himself**, not his mother.
35. **Clyde knows the tunnels:** "they have been together and around since birth".
36. **Don't lean on draft 1 for every point** ("maybe the rough doesn't break through"): the icy plains are replaced by the old honeymoon strip.
37. **Liked:** "Rude", "Works both ways", "If your eyes change colour, I'm hitting you with the pipe", the co-op detail on Clyde, the ripple ("exactly how I wanted them to figure the source out").
38. **The town is Tombaugh** (LORE 45).
39. **The alien reveal is after the credits** (the user's: "we kill him. And then cut back to the title screen, next time u press continue to play, instead of jumping back to a blown up pluto camera warps much much much far away, all the way to the aliens planet, where there's a guy looking exactly like the priest ... and then it cuts off on an eerie line like 'Hypothesis confirmed; annihilation necessary'"). Replaces round 7's overlay flicker in the chapel.
40. ~~**Victor's level 3 chain: a setting**, automatic or a press per action.~~ (Superseded: level 3 is the chase since 2026-10-05, GDD 3.2a; no such setting.)
41. **An ancient Stuxnet in the background** ("if we can somehow reference an ancient incident related to Stuxnet somewhere in the background"): a framed "W32.STUXNET, 2010" print over Clyde's bench, and his line in the module scene ("Somebody did this once. Almost six thousand years ago...").
42. **Framed as a spreading infection** ("I also agree we should frame it as a spreading infection"): the quarantine alert says "A NEURAL INFECTION IS SPREADING".
43. **Hal mentions the locals' "inability to do one job"**: the gate's cranes and coils, the report's "Persistent inability of local crews to do one job", and "I don't remember Tuesday, though."
8. **When:** about 7755, "a decade or so before the opening scene of Project_0"; Counterstance "is when it all started".
7. *(Superseded by 30, which lets the aliens lie.)* **The aliens' weapon is the truth** (from Project_0's aliens, who can't lie): "take a page from Chernobyl and Orb on this, the whole, truth is always there, it never cares for anyone's faith, feelings or emotions" (RESEARCH, "Truth that doesn't care").

### The sections, in order

| # | Section | Status |
|---|---|---|
| 1 | The title screen and the montage (birth to the wedding) | Written in `Storyboard.md` (the one living storyboard; the montage is built as a watched cutscene, BOARD CS-030) |
| 2 | The club | Written in `Storyboard.md` |
| 3 | The day after (the Playground, the garage, the walk home, the ambush) | Written in `Storyboard.md` |
| 4 | The night (home, the roof, the flight) | Written in `Storyboard.md` |
| 5 | The hideout (the reveal, the release script, the ruins Playground) | Written in `Storyboard.md` |
| 6 | The road (their customers) | Written in `Storyboard.md` |
| 7 | The duel | Written in `Storyboard.md` |
| 8 | The chapel, and after | Written in `Storyboard.md` |

### For the next story session: the outside reviews' notes (2026-10-12, FB-624; CS-123)

Not in `Storyboard.md` yet. They lived only in the archive (QUESTIONS 159, closed in the 2026-10-13 sweep), so they are kept here for the next story session. From GPT Astra's review, one of the three outside reviews. Each is still open against the storyboard as it stands. The view at the time (2026-10-12): all six are right; (e) and (d) change the most work downstream.

- **(a)** "We were saving for two seats" must not equate the couple's hope with Rafe's betrayal: let it complicate their judgment, not erase his responsibility.
- **(b)** The priest announces his role too early (the sermon, the protected chapel, the pointed warnings all point one way): give him credible everyday use, shelter, organising, remembering people, so his later role lands harder.
- **(c)** The ending's spectacle must not read as vindication: her grief explains the act, the game never says it was right; the townspeople were established as people.
- **(d)** Clyde's player's final minutes need authoring from their side before the scene is staged. The idea is in "The duel in co-op", in the v4 section below, which is set aside.
- **(e)** The clock's contract: does the world wait, does a retry restore it, what happens if you arrive after 17 past; settle it in one small scene before every chapter leans on it.
- **(f)** The couple needs a little ordinary friction (an unfinished disagreement, a habit) for the affection to convince.

### Round 8: how the violence stops the gate (2026-10-01, in discussion)

- **The user:** "how's making everyone go cookoo stopping the gate from being built?"
- **Offered:** the violence isn't the weapon; it's the cover. (1) **Hands inside:** the worm's real targets are the reactor and gate crews; taken on shift, they sabotage the build in ways that look like human error (a coil cut "by accident", a crane drop, a bad calibration), like Stuxnet's centrifuges failing as if by chance. (2) **The cover story:** if only engineers went strange, someone would look at the gate. If the whole town does, it's "an outbreak", and Earth quarantines Pluto: no ships, no parts, no crews, the project suspended, the quarantine renewed for years on a colony nobody cares about. (3) **The deaths** make the quarantine certain; to a collective that will do anything for the whole, they cost nothing. Seeds: Hal's double shifts ("Nobody tells us why"), a news line about the gate's third equipment failure this month.

### Round 7: the user's 17 notes on the storyboard (2026-10-01)

Applied to `Storyboard.md`: no assumption that their gear did it until the module proves it ("Every implant we ever sold"); a believable news caption; the priest preachy (Matthew 12:43-45, the empty house); the street-fight man horrified at himself instead of blaming them; the regional key explained in the module scene, as a question ladder; Clyde and Vee sharing the tunnels from childhood ("Never through."); the old honeymoon strip as the second Playground; Rafe's daughter; the chapel: why he stayed (the tower is the transmitter, and the mesh makes it seem to come from everywhere), Vee silent, the priest pretending until she charges, then the overlay over his face failing for one flicker. Open: the town's name (QUESTIONS 104) and that reveal (105).

### Round 6: Vee's death, the middle from scratch, the reactor (2026-10-01, in discussion)

- **The user:** "maybe Vee doesn't reach earth, maybe she dies in the explosion... and then studying the remnants is maybe how humanity finds out? What do u think?" (This would change LORE 14 and 17: canon has her survive and reach Earth.)
- **The user on the middle:** "I more or less wanna do the whole thing from scratch again, I hate all of it, the gate can be a conversation between people or even our protagonists." Draft 2's middle is scrapped; it gets rebuilt from what the ending needs, starting from the feeling it should have.
- **The user on the reactor:** "Idk how Vee gets a hold of the reactor's entire power supply."
- **Offered:** her death fixes a plausibility gap (no one at ground zero of a planet-breaking blast survives) and the truth still gets out through evidence nobody can hide, the way Sweden's Forsmark plant detected Chernobyl's fallout two days later and forced the Soviet admission; a recording of her found in the wreckage could keep LORE 14's "on every screen". For the reactor: she cuts it open (her trade), she takes the aliens' own controls in the chapel, or she never meant to (it breaks during the fight). QUESTIONS 97-99.

### Draft 2 of the storyboard (2026-10-01)

The user: "let's try to rewrite the storyboard again with our newly developed plotlines, as well as a general timeline of all the events from Counterstance to Project_0." Written as **`Storyboard_v2.md`** (repo root; draft 1 untouched), tagging every beat AGREED, PROPOSED or OPEN, and **`docs/TIMELINE.md`**. Next: go through draft 2 section by section.

### Round 5: why buy the keys, and what the alien did (2026-10-01, in discussion)

- **The user's objection to "the witness":** "As for this someone who bought these keys, why? And the alien's sin is not stepping in? So Vee takes her revenge by wiping out half the planet over one human? At that point might as well not have alien on the planet."
- **The chain offered (modelled on Stuxnet, covert sabotage to avoid open war):** Pluto, the edge of warp, hosts humanity's first attempt to leave the solar system (a gate powered by the plant) → that is the aliens' red line (Project_0) → open force would start the war they want to avoid, so they sabotage quietly → they buy the implant maker's private signing key from a human, for inside access to the plant's people → the worm spreads indiscriminately through cheap implants (the club, the customers: collateral; nobody targets the couple; Clyde is taken through a military module) → the priest is the operator, who never lies because nobody asks → Vee traces the beacon to the chapel, and he tells her the plain truth (Clyde was a number) → she opens the plant: a crime born of grief that proves their fear, and the war begins. Open: whether the gate fits, one alien body or many (QUESTIONS 95).
- **Answered meanwhile:** the power split, and the reactor in the centre of Love Town (Agreed 17-18).

### Round 4: the ending's energy, and an alien who is there (2026-10-01, in discussion)

- **The user on the half-planet:** "The idea of turning Pluto to dust is from taking a deeply stable more or less infinite energy source from both their bodies and exposing all its combined energy in attack, it does feel a little stupid, as in why is just anyone able to do that, and how hasn't this already wiped humanity many times over". "Half Pluto ending isn't sacred to me, but it's a sick concept that I'd like to pull off if possible."
- **The numbers (computed 2026-10-01):** pulling Pluto apart takes about 5.7 × 10²⁷ J (its gravitational binding energy). A fusion micro-reactor's fuel holds about 3 × 10¹⁴ J per kilogram: suits fall short by about ten trillion times. **A Project_0 power-plant black hole** (a mountain's mass, 10¹¹ kg) holds about **9 × 10²⁷ J**, roughly 1.6 times what it takes, and normally leaks it as about 36 GW of Hawking radiation over about 2.7 billion years. The liberty: releasing it at once (Project_0: black holes are "still not completely understood").
- **Already in Project_0:** `Ramblings.md`: "The black hole power plant disaster is a killer world event ... could use it as the trigger ... And that gives god the push to start the war arc." Counterstance's ending could *be* that disaster.
- **Idea (not decided):** framed as Vee's final strike; underneath, Pluto's black-hole plant (plants are built far from people, and Pluto is as far as it gets). Why not just anyone: you need a plant and the access to open it; she has the keys the whole night was built on. Why it never happened before: it hasn't; this is the first, and it's why the solar system fears the plants afterwards.
- **Idea for the aliens (not decided): the witness.** The aliens don't strike first. One of them is on Pluto to observe humanity at the edge, under a rule of non-interference. Humans do everything: someone sells the keys, someone buys them and takes the town. He watches, records and never intervenes. At the end he can only say true things ("I did not do this. Your own people did."), and what the collective learns from Pluto (people selling their own for profit, and one person able to end half a planet) is what decides the war. Alternative: **the buyer** (the aliens bought the keys from a human only to read people; the takeover is a human's doing with the same keys).
- **Project_0's contradictions, possible fixes (not decided):** no feeling but fear → no individual feeling, but the collective still prefers to survive; can't lie but blends in → he never claims anything, people assume; exterminate, not just isolate → humans can't leave the solar system yet, and Pluto shows what they'll do when they can.

### Round 3: challenge everything (2026-10-01, in discussion)

- **Asked:** "Is the idea of a hive even good? I want you to challenge everything I have written, maybe aliens aren't a good idea to begin with." And: "Fair critique, a single agent can't deviate from the hive."
- **The challenge, as put to the user:** see the CHANGELOG entry of this date and the conversation. In short:
  - the hive as written can't be understood from inside, so it can't be "brutally real" in Isayama's sense (his enemies are people with reasons; the monsters turn out to be human);
  - Project_0's aliens hold contradictions (no feelings, yet a fear of humanity; can't lie, yet blend in as a priest; made by God's timeline edit, which is the one deliberately arbitrary thing in the canon);
  - **everything cruel in the Counterstance draft is already human** (cheap implants, a key sold for money, AIs that hide the news, a poor colony nobody checks), so the aliens add nothing on Pluto that people aren't doing;
  - by the same standard: a suit reactor can't plausibly turn half of Pluto to dust; "the last one was intended" targets the couple; the release script needs a hard reason it can't save Clyde; the oath must be plain code still running, not love.
- **Directions offered (nothing chosen):** A. no aliens on Pluto (a fully human crime; the aliens stay Project_0's later war); B. the collective is human (Isayama's move: the "aliens" began as people, maybe on Pluto; a large change to Project_0); C. keep the alien hive but give it a history and reasons (they were individuals once and nearly died of it).
- **The hack in real security terms** (offered as the code backbone, any direction): signed over-the-air updates; a sold private signing key; cheap implants that can't check revocation; a backdoor that opens a remote session on the motor channel combat mode already uses; blue eyes as the remote-session indicator; the memory gap as the user's session suspended; the "rhythm of command" as the botnet's beacon, which can be traced (how Vee finds the source); the release script as a reflash from recovery mode, which can't save a body whose bootloader is compromised (Clyde's military module).

### Round 2: why the alien was on Pluto (ideas on the table, 2026-10-01)

- **The user's objection to round 1:** "With all of them I still don't like that the aliens attack first. The aliens are humans as perfection, they have given up all individualism, and operate as a collective, like ants. But with human level of intelligence, we need a very solid reason for them to initiate or do something else." The user's own sketch: an agent who believes humanity is dangerous pushes things to prove it ("Not too happy with this either").
- **A problem with the sketch:** a hive with one consciousness has no single agent with beliefs of his own. Whatever he does, all of them decided.
- **Ideas thrown in, nothing chosen:**
  - **A. "One body."** The aliens don't think they're attacking. Humanity's danger, to them, is the individual; the cure is to join humans into a collective. The "update" is them *joining* people, and the joined act as one body and defend it, like ants. **Humans opened the door:** someone sold them the implants' keys (Project_0: humans sell access, for profit). The priest fits: a church preaches "one body", and a wedding is the one human ritual where two people choose to become one, which is why a hive would watch marriages, and why Clyde and Vee, the closest bond in town, interest him. Taking Clyde is joining one half of the strongest pair; he expects Vee to follow. Instead she proves that one human's love outweighs a planet: the purest individualism, the exact danger. War.
  - **B. "The watcher."** Humans strike first without knowing it: something at the edge of the system that a hive would read as a threat (a black-hole plant, or the first try at warping out of the solar system, both Project_0 ideas). One observer is sent to watch and report; the hack is how a hive watches, through people's own implants; the violence is what cheap implants do under it.
  - **C. The user's sketch, as a whole hive:** the hive is split on what to do about humanity, so it tests one far colony. (This is round 1's "test" without the first strike being cruel.)

### Round 1: the montage (ideas on the table, nothing decided)

- **What's going wrong overall, as discussed:** the beginning and the end are about the two of them; the middle is about a mystery, and they stop making choices that cost them anything. The strongest moments in the draft are choices (she proposes; she ends him; his body chooses her).
- **Project_0 checks for this section:** the implant goes in three months into pregnancy, so a newborn's first sight is the implant starting up (a reason for the upside-down, black-and-white view); children hold all human knowledge by about 10, so at 14-15 they already *know* how to build the robot, and the fun is doing it by hand.
- **Ideas thrown in:** a pattern that may already be in the draft (he falls, she catches him: first steps, 18-19); the montage as things they build for each other; the 14-15 beat with Vee cutting the robot apart instead of shooting it (she's the blade); the priest at the wedding unable to lie (Project_0's aliens can't), so every word of the ceremony is true.
- **Asked:** whose birth you see when you pick Vee; whether the falls are deliberate; whether the town should show up in the montage or stay out of it. **Answered 2026-10-01** (Agreed 2-4).
- **Raised by the user, open:** "why were they sabotaging them and messing with them to begin with? What's the point of that alien's existence on Pluto, why was he sent there?" Ideas thrown in (2026-10-01, nothing chosen): **the lab** (Pluto is where the hive learns to take humans: far, poor, cheap implants that trust any broadcast, nobody watching; Project_0's "private keys" start here); **the test** (the hive must decide when humanity becomes too dangerous; it pushes a forgotten colony to see what one human does when everything is taken; Vee answers); **the door** (Pluto is the edge where warp stops, the first landfall for anything coming from outside, and he's preparing it). And why *them*: they could expose it, or they were the strongest bond in town, chosen at the wedding he performed.

---

## v4 proposal (2026-10-01): SET ASIDE

**Set aside the same day.** The user wanted to work it out together, not receive a finished story. Kept only as a pile of ideas to draw from in v5; nothing in it is a proposal any more.

### (The original v4 text)

**Status (when written): PROPOSED.** Nothing here is decided. `Storyboard.md` is untouched and stays the user's source. This is the "extensive help" the user asked for, written to be argued with.

- **Asked:** "I have written broad-strokes of the main story (Storyboard.md) ... Iam not very happy with the story writing, and need your extensive help in putting together something worth while."
- **What it does:** it keeps every beat the user loves (the montage, the club, the duel, the chapel) and rebuilds the middle (v3's "meh") as one chain of causes.
- **Where it differs from v3:** v3 listed problems and options (QUESTIONS 78-79). v4 picks, and writes the whole story through, so there's something concrete to react to.

### The short version

1. **The draft is better than it feels.** Most of what's missing is the link between beats, not ideas. The middle reads "and then, and then"; the beginning and end read "so" and "but". (This is the South Park writers' rule: beats joined by "therefore" or "but" make a story; beats joined by "and then" make a list.)
2. **Four threads are already in the draft, half-hidden.** Made deliberate, they tie the montage to the chapel (below).
3. **The middle becomes one chain:** the priest learns from them → a trap built for Clyde → he takes the bait to learn the truth → the bait takes him.
4. **Nearly every v3 conflict with LORE resolves on its own** once the threads are in. One new question: the co-op duel.

### What it's about

- **In one sentence:** two people who spent their lives building cheap things to protect other people, and the one thing they built only for each other.
- **The question the story asks:** will they keep each other? **Its answer:** she keeps him only as the oath, his body defending her after he's gone.
- **The theme, as the plot proves it:** everything they made for others is turned against them (the cheap parts, the drones, what they taught the priest). The one thing they never shared, the oath, is the one thing the enemy didn't plan for.

### Who they are

A character the player loves has something they want and something that will cost them. The draft already gives both of them one of each.

| | **Clyde** | **Vee** |
|---|---|---|
| **In the montage** | Works from a console (6-8, 14-15). Careful, explains things. Falls. | Pries the machine open, blasts the robot, proposes. Acts first. Catches him. |
| **Wants** | To be useful; to fix it so nobody gets hurt | To feel things freely (the club: dancing with the motor functions off "has always fascinated her") |
| **Costs them** | Says he's fine when he isn't ("he'll keep going and that he's just fine") | Her hands are too full to notice ("because of how full her hands have been hasn't quite noticed yet") |
| **The arc** | From the one who's caught to the one who catches | From the one who catches to the one who has to let go |

### Four threads, already in the draft

Each is set up early, turns in the middle, and pays off in the last two scenes. None needs explaining on screen; players who notice them get more.

**1. He falls, she catches him. At the end, he catches her.**
- **First steps:** he falls just short of her. She can't catch him yet; she only looks at him, confused. (In the draft.)
- **18-19:** he tumbles, she catches his hand, and neither lets go. (In the draft.)
- **New, the roof fight:** the floor gives; he drops; she catches his hand (a hold, mid-fight). The last time she catches him.
- **The duel:** he goes quiet and falls into the hack. This time she can't catch him.
- **The chapel:** his body catches every blow meant for her. (In the draft.)

**2. The dance.** The club's whole draw is turning off your motor functions to dance freely, "considered risky, unsafe, and heretical".
- **It explains the massacre** (already latent in the draft): with motor control off, a body has no guard, so the club is where the taking starts. Vee feels sick because the update is knocking. **Putting their suits back on at the bar is why they weren't taken.** The player can work that out; nobody says it.
- **The club:** they never finish the dance. The song's chorus carries on under the horror (in the draft).
- **The duel:** the same chorus comes back. Clyde's motor functions are taken; Vee parries him like a dance she knows by heart and opens her arms like a dance hold (in the draft: "she opens her arms like he's coming for a hug").
- **The chapel:** his body moves "with complete disregard of what is and isn't motorly possible": the motor limits off, one last dance, for her.

**3. The bell.** How Vee knows where to go. The draft says she felt "a very obvious rhythm of command". Give the rhythm a source the player has already heard.
- **The wedding:** the chapel's bell rings a short, distinct pattern as they walk out. The player hears it once, happily.
- **The night Clyde plugs in:** under the static, a rhythm.
- **The road:** the horde moves on it, together (this is CS-020's beat: the broadcast sets the beat, the enemies keep it, the player never has to).
- **The finale:** Vee: "I've heard that before." The player may get there a second before she does. That's the walk to the chapel.

**4. What they built.** Their business is "availing expensive hardware to poor people using scrap". The story turns each thing they made into a weapon, except one.
- **Cheap implants** → their customers are taken first. The reason, as Clyde explains it to the priest in the garage: big brands check who sent an update; their cheap ones can't afford the check, so they trust the broadcast.
- **The drones they sold** → the roof boss flies them. Vee recognises her own welds.
- **What they taught the priest** → how to take their town.
- **The oath** → the one thing they never explain to anyone. In the garage, Clyde starts to, and Vee stops him: "That one's ours." It's the one thing the priest didn't know, and it's what beats him.

### The story, chapter by chapter

About 4 hours, inside v2's "4-5 hours at most". Durations are guesses. **New** marks what v4 adds to the draft; everything else is the user's.

| # | Chapter | About | What happens | Teaches |
|---|---|---|---|---|
| 0 | **Title** | 2 min | The solar system, Pluto barely in frame; the warp down (in the draft). **New:** after the credits, the title shows Pluto broken in half, for good. | |
| 1 | **A life** (the montage) | 20 min | Birth, first steps, 6-8, 14-15, 18-19, the proposal, the wedding, as drafted. **New:** each beat carries a thread (the falls, the bell at the wedding, the priest's first appearance). | Movement, one step at a time |
| 2 | **The last dance** (the club) | 40 min | As drafted: the walk, the dance floor, the fist parries, the screams, blue eyes, the suits back on, the body on the table, lights out, apart, the reunion, the police wave, the wall. **New:** the friends on the street become the Courier (see the cast), so the scene sets someone up. | The parry, each hero's basics, heal and revive, a first Counter |
| 3 | **That one's ours** (day) | 40 min | The morning Playground: **they test the oath on each other** (one throws scrap at the other's back; the oath parries it). That's the Wall, taught as their invention. All mechanics. The garage: three customers, then the priest's questions (a sample is below). The long walk home. The street fight: the blue-eyed man **is the Courier**, who bought an eye from them at noon and now remembers nothing. Clyde copies her diagnostics. **The ambush:** the Handler (hooded, military implants, 4 phases, the hardest fight yet). Clyde's console is smashed. They take the Handler's module. | The oath (the Wall), the full move set |
| 4 | **Plugged in** (night) | 40 min | Home, no console. **New, the hinge of the story:** Clyde slots the Handler's module into himself, the only console left. Vee: it isn't made for him. Clyde: it's all they've got. He hears static, and a rhythm under it. Mid-sentence ("whoever it is knows we know—") the roof comes down: **their own drones**, flown by a customer. **Clyde plugging in is what found them.** As drafted, Vee starts near death and Clyde with 20 Weight from the module, and she warns him it's unsafe. The floor gives; she catches his hand. They flee on the cycle. | Counter tiers above 1, the chase |
| 5 | **Old Love Town** (the hideout) | 30 min | The dead honeymoon resorts on the frozen heart, where Vee used to strip parts (maybe where she proposed). **The reveal, played rather than told:** Clyde listens through the module and the player tunes the static until the rhythm resolves. Someone is pushing updates over radio; blue eyes mean "updating"; that's why the taken remember nothing. **New:** they report it to the city AI and get an automated "No anomaly detected" (LORE 13: a system that fails them). The release script goes into both weapons: **from here, a mercy finisher wakes the taken instead of killing them.** The icy Playground (the grapple, every Counter tier). **New:** Clyde's tells begin, small enough to miss (QUESTIONS 79 C: a blue flicker only his player sees, a parry a frame late). | The grapple, all tiers, the release |
| 6 | **Our customers** (the road) | 40 min | As drafted: the road to the hub, and the horde is everyone they sold to. **New:** faces from earlier: the Courier again; the old couple, blue-eyed and still holding hands (wake them, and they wake holding hands); the drone man. Waking takes a finisher, and there are too many to wake them all. The horde moves on the bell. Clyde's tells now in the mechanics, as drafted: sluggish, Weight builds slowly, Counters weaker. "I'm fine." | Fighting while you can't save everyone |
| 7 | **The last dance, again** (the duel) | 10 min | As drafted: Vee's line about the rhythm; Clyde laughs, slows, goes quiet; the wheel; she hugs him; she parries everything, arms open; she arms up; one cut. **New:** the club's chorus. In co-op, see below. | |
| 8 | **The oath** (the chapel) | 15 min | As drafted: the walk, the chapel, the priest asks if she's okay; silence; the stance; the endless charge; the town summoned through the walls; **Clyde's body keeps the oath**; his core into hers; the shot; the top half of Pluto, dust. **New:** the priest's one line before he summons them: "You were always so patient with me." She doesn't answer. | The last Counter (scripted, CS-039) |
| | **Credits** | | LORE 14: snap cuts of her finding a ship, reaching Earth in tatters, warning everyone; the broadcast on every screen. Then the title, with Pluto broken. | |

### The duel in co-op (the one new question)

LORE 12 says the two players really fight and the loser's hero dies; the draft has Vee hugging, parrying and ending it with one cut. **A way to keep both:**

- **Vee's player** plays the duel as drafted.
- **Clyde's player** isn't fighting Vee. They're fighting the hack, from inside. Their screen goes back to **the birth scene's controls**: upside down, black and white, shaking, everything reversed. The first thing he ever felt is the last.
- What they manage against it shows on the outside: the hacked attacks hesitate and telegraph. That's *why* "it's so easy, she knows him inside out". He's helping her.
- The funniest moment of the game, rhymed with the saddest, and only a co-op player ever feels both. In solo, Clyde is the AI and the scene plays as drafted.
- **Consequence:** the "he survives" alternate ending (LORE 17, 23) goes. The chapel only works one way. That's QUESTIONS 84.

### The six conflicts from v3, settled the way the threads suggest (QUESTIONS 78)

| | v3's conflict | v4's suggestion | Why |
|---|---|---|---|
| (a) | Who fights how | **LORE wins: Vee the blade, Clyde the gun.** Keep the hand cannon at 14-15 as an oversized gadget of hers (a gag, not her weapon) | The user's ending is a blade ending: she parries, takes stance, drags her weapon behind her |
| (b) | The co-op duel | Clyde's player fights the hack from inside (above) | Keeps the draft's duel and both players in it |
| (c) | After the duel | **They're the same scene.** LORE's "the barrage, every blow auto-parried" *is* Clyde's body keeping the oath. The hold is the revenge; no separate fight with the priest | The draft gives LORE's auto-parry its reason |
| (d) | The very end | Keep both: the shot, then the credits' cuts to Earth | LORE 14 survives as the credits |
| (e) | Love Town | They live in **Love Town**, the colony. They hide in **Old Love Town**, the dead resort strip on the frozen heart | The draft's "formerly known as Love Town" becomes a place in the town |
| (f) | No aliens on screen | The priest is the alien. **The Handler is a seed:** no maker's mark on his implants, a bald head under the hood like the priest's. Nobody comments | LORE 19: nobody knows it's aliens; the player can suspect |
| (g) | **New:** the draft calls Clyde's core "a small black hole" | LORE 22 corrected it to a fusion micro-reactor. Keep the draft's move (she takes **his** reactor into hers: she carries his Weight, literally) and call it his reactor | LORE 22 and Project_0: black holes power the plants, not suits |

### The cast: small, and everyone comes back

The beginning and the end work because every face is someone they love. The middle should too. Names are the user's to give.

| Who | First seen | Then | Last seen |
|---|---|---|---|
| **The priest** | The wedding (and his bell) | The garage: his questions | The chapel |
| **The Courier**, a friend | On the street after the club (they act normal) | The garage, buying a cheap eye; that evening, the street fight, remembering nothing | The horde |
| **The drone man**, a customer | The garage, collecting his drones | The roof, flying them | The horde (woken, if the player manages) |
| **The old couple**: honeymooners who came for a week fifty years ago and never left | The montage (6-8 or 14-15, they buy something) and the garage | | The horde, blue-eyed and holding hands. What Clyde and Vee could have been |
| **The Handler**, the only stranger | The ambush | | Taken apart; his module goes into Clyde |
| **Their parents** | The birth, first steps | | (Left alone, on purpose) |

### A sample: the garage (to show the voice, not to keep)

Short lines, the way Hollow Knight does it: no faces, no voices, text in the world. The player can walk around while it plays. Holding the button on Clyde keeps him talking: each hold, a longer explanation, and a better question back.

> **PRIEST:** You sold Mrs. Oduya a new eye. She says she sees colours she'd forgotten.
> **VEE:** Salvaged lens. Clyde wrote the firmware.
> **CLYDE:** Borrowed. Mostly.
> **PRIEST:** Is it safe? Something that cheap, that close to the mind?
> **CLYDE:** Okay, so. Every implant listens for updates—
> **VEE:** Here we go.
> *(hold)*
> **CLYDE:** —and the expensive ones check who's talking before they listen. Ours can't afford the check. They just trust the broadcast.
> **PRIEST:** And if the broadcast said something it shouldn't?
> **CLYDE:** Then we'd have a very bad week. *(laughs)* Nobody's that bored.
> *(hold)*
> **PRIEST:** And anything new? You both look like you haven't slept.
> **CLYDE:** Actually, last night we—
> **VEE:** That one's ours.
> **PRIEST:** Of course. *(a beat)* Thank you, both. You're always so patient with me.

(Mrs. Oduya is a placeholder. The priest's last line comes back, word for word, in the chapel.)

### For the script: four rules of thumb

1. **"Therefore" or "but", never "and then".** Read each beat aloud with the one before it. If the joint is "and then", find a cause, or cut the beat.
2. **Every scene changes something.** By the end of it, someone knows, has or has lost something they didn't before. The friends on the street, the street fight and the garage all did nothing in the draft; in v4 each one sets up a face or a fact that comes back.
3. **Make the player love them before anything happens.** The middle is all plot right now. Leave room for them to be them: Clyde explaining too much, Vee's terrible driving on the cycle, a stupid argument on the long walk.
4. **Say less.** No faces and no voices make a strong limit: the tender beats work as holds (QUESTIONS 81), not speeches. Nobody needs to say "I love you" until the duel, if then. Clyde's laugh being cut off is already stronger than any last line.

### What changes if this is taken

- **QUESTIONS 79** (the middle) is answered by v4: v3's A (every face is someone), B (the priest in the middle), C (Clyde's tells) and D (the rhythm) are all in; E (tighten) partly. The new questions are 82-85.
- **The build order is unchanged** (QUESTIONS 80): two heroes at once and the story frame first, then the montage.
- **Systems it adds:** a mercy finisher that wakes instead of kills after chapter 5 (a variant of `putDown`); the bell as a music motif (CS-020); the co-op duel's inverted controls (the birth scene's, reused); Clyde's tells (CS-033's partner and the HUD); the title's broken Pluto after the credits.

---

## v3: the user's storyboard (2026-09-29) · SUPERSEDED by v5 and today's `Storyboard.md`; history

**Status:** the user's own draft; `Storyboard.md` is the source, this section is a map of it and a first read. Nothing here is decided until the user says so.

- **The user:** "I am not too too happy with the story, except the ending and the beginning, the middle part is meh." And: "I am well aware of the million flaws in the story. I'll get to them."
- Where v3 and v2 disagree, v3 wins, except where the conflicts below are still open.

### The shape, as written

| Part | Beats | Teaches (as written) |
|---|---|---|
| **Title** | The solar system from far out; "press any key"; a warp down to Pluto. New Game → with the AI partner, or with a person (make or join a room) → play Clyde or Vee | |
| **The montage** | Birth (the view upside down, black and white, shaking, controls reversed); first steps (wobbling; Vee drawing on the wall; he falls just short of her); 6-8 (a vending machine, a calculator, a screwdriver); 14-15 (their robot turns on them; Vee's hand cannon); 18-19 (the walk home, hands touching, she catches him); the proposal (she kneels; he spins her round); the wedding (the priest) | Movement, one step at a time |
| **Ch 1: the club** | The long neon walk; the dance floor (cups and cans thrown at Clyde, parried with a fist); screams, the blue eyes, a hit you can parry; the suits back on at the bar; a body split on the table, the music turns to horror, lights out; separated | Sprint, jumps, wall-run; the parry |
| | Two fights apart (Vee with the gun, Clyde with the blade); they find each other mid-fight | Each hero's basics; heal and revive at the reunion |
| | The police arrive and turn blue: a harder wave | Counters |
| | One big charged move through the wall; friends on the street (they act normal); home; the promise; **the oath** (a system in each other's body that defends the other even unconscious, absent or dead) | |
| **The middle** | Morning at their Playground (testing the oath); the garage; the priest asks about the implants; the walk home; a street fight (a blue-eyed man who remembers nothing); **the ambush**: 20-50 and a hooded fighter with military implants, 4 phases; they take his implants; Clyde's console is destroyed | All mechanics (dive, spin cut...) |
| | Home; **the roof boss** (drones like the summoners); Vee starts near death, Clyde with 20 Weight from a military implant he slotted in; they flee on the cycle to the frozen river; **the reveal:** someone is abusing the update sequence over radio to overwrite people; blue eyes mean "updating"; the victims remember nothing | Counter tiers above 1 |
| | The release script (a hard restart, to save the taken instead of killing them); the icy Playground; **"the last one was intended"** | The grapple, all Counter tiers |
| **The end** | The road to the hub: hordes of their own customers (the cheap parts made them the most vulnerable); Clyde fading and hiding it; he laughs and goes quiet; blue eyes; **the duel** (she hugs him, parries everything, one cut); the chapel; the priest summons the town; **Clyde's body keeps the oath** and parries for her; she takes his core (a small black hole) into her own; the shot that turns the top half of Pluto to dust | |

### What's strongest (keep, whatever changes)

1. **The oath is the Wall.** Clyde's system that defends the other "even if they are mentally or physically compromised or not present or unconscious" is the Wall (the auto-parry, AGENTS rule 1) given a reason. The ending pays it off with his body parrying for her. The mechanic the player has leaned on all game becomes the ending.
2. **Stolen implants are the unlocks.** Every new power comes from parts taken from the people who attacked them. That answers "why do they keep growing" (CS-032), and "the last one was intended" turns the unlocks the player enjoys into what takes Clyde.
3. **The ending already matches the settled lore:** the hidden damage ("he'll keep going and that he's just fine"), the eyes, the duel, the priest who married them, the survivor carrying the partner's Weight (the core).
4. **Mercy made literal.** The release script ("a hardcut restart to help those who are overtaken rather than killing") can turn the mercy finisher (GDD 3.5) into the plot: after it, a finisher on townsfolk wakes them.
5. **Their customers are the horde.** The cheap parts they sold to help people are why their own people fall first. It's the story's cruellest irony and it's already in the draft.

### Where it disagrees with settled lore (LORE.md): QUESTIONS 78

- **(a) Who fights how.** LORE 17: "He is ranged; she is melee." The storyboard gives Vee the hand cannon and Clyde the blade (the duel's wheel is Clyde's).
- **(b) The co-op duel.** LORE 12: in co-op the two players really fight, and the loser's hero dies (with an alternate ending if he wins). The storyboard's duel is Vee hugging and parrying, then one cut.
- **(c) After the duel.** LORE 20: a last fight against the priest, everything at maximum, a revenge song. The storyboard: the body keeps the oath, then the core and the shot. No fight with the priest himself.
- **(d) The ending.** LORE 14: the survivor steals a craft, reaches Earth, and warns everyone (credits over the broadcasts). The storyboard ends on half of Pluto turned to dust.
- **(e) Love Town.** LORE 21: the colony is Love Town on the heart-shaped glacier. The storyboard: "a distant frozen river, formerly known as Love town". Where do they live, then?
- **(f) No aliens on screen.** LORE 19 says nobody knows it's aliens, so that fits; but the brutal kills (aliens only) then have nobody to land on except, maybe, the priest.

### Why the middle feels meh (a read, to argue with)

1. **The same loop, three times:** ambush → boss → take their parts → run. Two bosses back to back.
2. **The bosses are strangers.** The beginning and the end work because every face is someone they love: each other, the priest, their customers. "A hooded figure" and "another boss" are nobody to them.
3. **A loss that undoes itself:** the console is destroyed, then at home they analyse anyway.
4. **Setups with no payoff:** the friends on the walk home; the priest's questions about the implants (one scene); the street fighter who remembers nothing.
5. **The big reveal happens off screen** (an analysis at the river): told, not played.
6. **The pacing lurches:** five quiet scenes in a row (home, the morning Playground, the garage, the priest, the walk), then two bosses back to back.

### Ways to fix the middle: QUESTIONS 79 (pick, mix, or none)

- **A. Every face is someone.** The bosses become people from the first hour: a regular customer (the military implants in him are ones *they* fitted: "that's our weld"), the club's bouncer, the friends from the walk home. The customers' horde then finishes something that began earlier.
- **B. The priest in the middle.** With the console gone, the only other diagnostics terminal is the chapel's. The priest helps them, and he's the one who points them to the last implant. He's in every act, so the chapel lands harder.
- **C. Clyde's tells, growing.** From the first military implant (the roof fight), small signs you can miss: a blue flicker on his HUD, a parry a frame late, shorter lines. In co-op only Clyde's player sees them, and can hide them, which is LORE's "hides it so as not to worry the other" made playable.
- **D. Play the discovery.** The taken move in time with the broadcast (Vee's line in the finale: "a very obvious rhythm of command"). Set it up mid-game as something the player notices and uses, so the reveal is theirs. It's also a home for the adaptive score (CS-020): the broadcast is the beat, the enemies keep it, the player never has to.
- **E. Tighten.** One quiet stretch (home and the oath, then the morning Playground, with the priest's visit there) and one ambush; keep the roof boss, because it's the first implant.

**My recommendation:** A and C are the biggest gain for the least work; B turns the priest from a reveal into a character.

### What the campaign needs built, and where to start: QUESTIONS 80-81

In order of what depends on what:

1. **Two heroes at once:** heroes as instances (CS-051), the partner on autopilot in solo (CS-033).
2. **Vee's gun** (or Clyde's, per 78 a): CS-005.
3. **The story frame:** chapters, spawn points, triggers, walk-and-talk lines (CS-031), save and load (the title's "Load Game").
4. **The title:** the solar-system shot and the warp; New Game → partner (AI or a person) → Clyde or Vee.
5. **The montage** vignettes.
6. **The club:** the dance floor, the fist parry, the music turning, lights out, the split fights, the reunion, the police wave, the wall.
7. **Long streets** for movement; their Playground (the current one becomes theirs); the icy one.
8. **Bosses:** the hooded fighter (4 phases), the roof boss with drones, the cycle chase.
9. **The finale** (CS-039): don't build until asked.

Where to start (80):
- (a) **The montage first:** self-contained, mostly movement, two characters but no combat AI; the birth gag is cheap and sets the tone.
- (b) **The club first:** the heart of chapter 1 and the first real fights; needs 1-3.
- (c) **Foundations first** (1 and 3, with a bare test chapter), then (a), then (b).

**My recommendation:** (c) then (a). Nothing in the storyboard works solo without the partner, and the montage is the smallest real chapter to prove the story frame on.

How scenes are told (81): the storyboard has many quiet scenes (the hug at home, the garage talk, the proposal). AGENTS rule 6 says everything is player driven, with the finale the only scripted exception. The proposal: every scene is walk-and-talk in the engine with the player in control, and the tender beats are **hold** interactions (hold to take her hand, hold to hug, hold to lift her in the proposal), the way v2 already planned "plus hold interactions".

---

## v2: the user's answers (2026-09-28) · SUPERSEDED; history

**Status:**
- The current story mode is a **proof of concept to be scrapped**: Night One, the Burning Ward, Kagerō, and every current level and enemy.
- The story is rebuilt from scratch with a **much less edgy tone** (v1 said "Yoko Taro dark": that's gone).
- The heroes' **looks get redesigned** in a pass of their own.

v1 (below) stays for reference. Where they disagree, v2 wins.

### Decided (the user, 2026-09-28)

1. **The opening must be playable.** It's a life, as a playable montage:
   - they meet as kids;
   - they grow up next to each other, but not quite together;
   - they get closer, close enough to open a shop together;
   - both carry it inside, neither has the guts to say it, and each feels like the only one who has feelings;
   - it breaks when **she gets down on one knee and asks him**. He picks her up at once, kisses her, and pulls out a ring of his own;
   - they marry;
   - cut to them walking into the club.
2. **Solo:**
   - Vee and Clyde are always together. Playing alone, the other is on **autopilot**, with **no switching**. *(Superseded 2026-10-02: V swaps, GDD pillar 9.)*
   - The FF7 Rebirth synergy system is being dropped: it relies on time, which doesn't fit co-op. The user is open to a co-op-friendly alternative (ideas below).
   - **Gun combat** (Clyde) still needs designing.
3. **Progression:**
   - The player starts with **walk, sprint, basic attacks with a level-1 charge, and a tier-1 Counter**. Maybe an even smaller Counter comes first.
   - Everything else (the dive, the charged jump, the wheel...) is unlocked, and **every unlock has to blow the player's mind**.
   - The game is short: **4-5 hours at most**.
4. **Dialogue:** very linear, **no trees**, but definitely dialogue. **The Hollow Knight approach.**
5. **Chapter 1 is the club.** The user's scene:
   - you more or less spawn in it and dance along with everyone;
   - slowly the music starts getting weird, and you hear a scream or two in the distance;
   - one of them jokes: "damn, we clearly aren't the happiest ones here", assuming someone is just partying hard;
   - the screams increase and the dance floor's rumble keeps dropping;
   - then all black, all lights out, and a crowd of glowing eyes in the dark (the colour that means the aliens have taken over), like wolves' eyes in a cartoon;
   - straight into combat.
   - The fight is **20-50 enemies**, but very chill, slow and non-aggressive: it teaches the combat's flow.
   - Mid-fight, one ability is **upgraded or unlocked** to show how much crazier combat can get.
6. **Night One is retired**, with everything else in the current story mode.
7. **Kills (Q39-40):** finishers are "oke, not great". More blood and violence, "or maybe not, maybe the characters kill everyone very softly cuz they are essentially their known people". Open, and tied to the tone.

### Recommendation: building the world inside the montage

The montage builds *them*. The world comes in through what they do and where they are, never a narrator. This follows the research (RESEARCH.md: "Openings, and building a world without exposition": *Florence*, "What Happened Here?", *Hollow Knight*).

| Beat | Where | How the world gets in (the player pulls it, nothing is told) |
|---|---|---|
| **Kids** | The colony's playground, new and bright, honeymoon posters everywhere | Tourists everywhere, adverts for "Love Town, the honeymoon on the heart of Pluto". Their parents work *for* the resorts. One line from a kid about the ship that brings the couples. |
| **Growing up** | School roofs, the glacier's edge | The first closed resort. Fewer ships on the arrivals board. A broadcast on a radio about "the market cooling". |
| **Closer** | Salvage runs in a dead hotel | They strip what the rich left behind. The world's decline *is* the playground: this vignette is the movement tutorial. |
| **The shop** | Their repair shop, over several scenes | The shelves say what the economy is: things repaired because nobody can buy new. The same **three customers return, older each time**, with short Hollow Knight-style lines that change per visit (the priest who later marries them is one). The shop radio's broadcasts change year by year. The ticket-fund tin fills slowly. |
| **The proposal** | The shop roof, the whole town below | The town is quieter than in the kids' scene. The player can see it without being told. |
| **The wedding** | The old chapel | A handful of guests, the priest, the town's last good night. |
| **The club** | The club | Everyone who's left, dancing. The last normal minutes. |

The rules:
- nothing is required reading;
- every piece can be missed ("it has to be possible to miss some things to make finding them meaningful", Harvey Smith);
- each vignette teaches **one** mechanic (the Titanfall 2 and *Florence* rule), and teaches it as part of their life.

### Recommendation: progression in a 4-5 hour game

**The problem:** a short game with a lot of verbs, where each unlock must feel huge.

**Recommendation: one new verb every ~20 minutes, each with a set piece built around it.**

1. **Unlocks come from the story, at a set pace.**
   - About 12-14 unlocks across ~4.5 hours: one every 20-25 minutes, a little denser early.
   - Each arrives in a **showcase room** built so the new verb is *the answer*. Titanfall 2's rule is one mechanic per level, used at its peak. Ours: introduce it at its peak, then keep it.
2. **The first use is staged, and never a cutscene.** The unlock happens *during* play: the music does the bowstring (RESEARCH.md: Metal Gear Rising's vocal starting on Raiden's parry) and the room gives you the perfect target. It feels mind-blowing because the game set the stage and you pulled the trigger.
3. **Depth after the unlock is optional** (v1's technique scrolls, earned by doing): a second level for the dedicated player. The first level is always enough.
4. **No currency, no skill tree** (v1's reasoning holds): nothing to grind, so a short game never has to pad. **Yes: the unlocks just happen as you go** (the user asked, 2026-09-28). The only extras: optional mastery (a second level earned by doing), and maybe a few small verbs found in secret rooms (QUESTIONS 11), for players who explore. v1's workbench and salvage are a currency, so I'd drop them for a game this short.

**A proposed order (to react to).** The montage and the club are ~40 min; each later chapter is ~35-45 min.

| When | Unlock | Its showcase |
|---|---|---|
| Montage | Walk, sprint, the basic string, the parry, the level-1 charge, a tier-1 Counter | Each taught as a piece of their life (see above) |
| The club, mid-fight | **The Flame Dance** (tier 2) | The second blackout; the music drops its bowstring as you let go; a slow crowd to carve through |
| Ch 2, early | Slide and dash | A collapsing rooftop chase |
| Ch 2, late | **The grapple** | A gap too far to jump, then a flyer you can only reach by rope |
| Ch 3, early | Charge level 2 (the launcher) and the follow-up | A heavy enemy that only goes down in the air |
| Ch 3, late | **The wheel** | A courtyard seen from a tower: everyone below, one button |
| Ch 4, early | The charged jump and big air | A spire climb |
| Ch 4, late | **The dive** and the dive wave | The fall back down, into a crowd |
| Ch 5 | Thunderclap and Flash (the map) | A fight across a wide plaza |
| Ch 5, late | Charge level 3 (the beam) and the blink | A long hall |
| Ch 6 | The Star | The duel's arena (dark, the Star's light) |
| Ch 7 | The last Counter (the finale's) | The finale |

**Since 2026-11-01 all movement is yours from the start** (the user: "Why do I not have access to all movement abilities in the longstreet... the whole point of long streets is to have a good long exploration of movement abilities"; on HQ's proposal, "Yes, all movement"): the slide, the grapple, the charged jump, big air, the dive and its wave. Their rows above stay as staged moments that play once (the rooftop that gives way, the bridge, the works' crew way, the fall into a crowd), never locks; the dash was the start's already. Combat still unlocks through the story: the charges, the follow-up and launch, the wheel, the Counter tiers, the Q wheel.

### Ideas: co-op synergy without time (the FF7 replacement)

It works the same whether the partner is a player or the autopilot:
- **In Step (already built):** parry together and it pays more. It could grow into the main synergy.
- **Handoffs:** your send-off, kick or launcher throws an enemy toward your partner, and their next hit on it is a guaranteed heavy.
- **Merged Counters (built):** both release within a window and it's one bigger Counter.
- **Covering fire:** Clyde's rounds break the guard of whoever Vee is fighting, so the melee player gets through (this ties into gun combat).

### Decided and built: kills, mercy for people, brutality for the alien (2026-09-28)

**The user:** "Aliens will be brutalised, and the towns folk will be quietly and softly put down, depending on if a finisher is possible, cuz yk, no mercy if they get hit by the star, but das oke, it's an easy suspension of disbelief." So: **finishers** on townsfolk are mercy kills; any other kill stays as it is. Built as a prototype: the Playground's Alien toggle; aliens have a green rim until the redesign.

(The proposal as it was written:)

**The user:** "soft and merciful ... with the alien kill being the brutalist thing ever, but I have no idea what that would work like."

**The idea:** the same verbs, two presentations chosen by *what* you kill, so the whole game builds a contrast that the finale breaks.
- **Hacked townsfolk (almost every fight): mercy.**
  - No blood and no dismemberment.
  - The killing cut severs the hack: the glow in their eyes and along the "thread" of the signal is what visibly breaks. A last human beat: the body goes slack and the hero catches them or lowers them.
  - A soft, sad sound, not a crunch. Small white numbers, or none.
  - The finisher variants (RESEARCH "Finishers") are all gentle: a cut and a catch, a cut and a hand on the shoulder.
  - It makes every kill a little sad, which suits "they're killing people they know".
- **The aliens (rare, saved for late): brutality.**
  - Everything held back all game is let out: dismemberment, the alien's own black-and-fluorescent insides, long ink frames, the world split, crimson floods, environmental destruction, the longest holds.
  - The first alien kill is a payoff the player has waited hours for. By then they've been gentle all game, so the violence *means* something.
  - The finale's kill (the priest, the last Counter) is the most brutal moment in the game.
- **Mechanically it's one flag:** each enemy has a `faction` (`hacked` / `alien`), and the kill presentation, sounds, numbers and finisher set read it. The combat itself is the same.

### Still open (story)
- The tone of kills (soft and merciful, or bloodier).
- Gun combat for Clyde: its own session.
- The character redesign: its own session (notes: docs/CHARACTERS.md).
- The chapter list after the club: v1's list (below) is now a draft to redo with the less edgy tone.

---

## v1: design proposal (2026-09-27, partly superseded)

The user, 2026-09-27: "begin working on our actual story mode, how we are gonna do that, do we start with a long cutscene building the world up, do we start with a little playable montage of our main characters growing together, how do we handle dialogue, skill trees, unlocking mechanics etc."

This builds on what LORE.md has **SETTLED**:
- Love Town, a dead honeymoon colony on Pluto's heart glacier;
- Clyde (ranged, the tech man) and Vee (melee, the salvage cutter), newlyweds saving for two tickets off Pluto;
- the "virus" (hacked villagers);
- the one night at the club;
- one of them hurt and hiding it, the confession, the glowing eyes, the duel;
- the walk, the priest who married them revealed as the alien, the last Counter, the credits flight to Earth.

Rules that hold throughout:
- no faces, no voice: rim-lit silhouettes, short in-engine scenes and text (LORE "What the story has to support" 8);
- tone: Yoko Taro dark;
- nothing from Project_0's story beyond the faintest hint.

Nothing here is decided until the user marks it; the **Recommendation** lines are mine.

---

## 1. How it opens

**Recommendation: a 40-second cold open, then a playable montage. No long world-building cutscene.**

Long opening cutscenes fight everything the game is good at, and Sifu (our structural reference) opens in under a minute. The world is better learned the way Vee and Clyde live it.

1. **The cold open (~40 s, in-engine, letterboxed):**
   - Black. A single high note (VOW's first phrase).
   - One figure walking across grey dust under a sky with no sun, only a bright star, the ground ending in a cliff where half the world is missing. The camera never sees their face.
   - A text card, white on black: *"Love Town was built for honeymoons."* Then: *"Two tickets off Pluto cost 11,400."*
   - Cut to title. The player has just seen the ending without understanding it, which is the Yoko Taro hook and makes the finale land twice.
2. **Chapter 0, "Two Tickets" (a playable montage, ~15-20 minutes, which is the tutorial).**
   - Six short vignettes, each 2-4 minutes, stepping forward in time.
   - Each one teaches one thing *as a piece of their life*, then ends on a small held moment between them.
   - A title card between vignettes shows the ticket fund growing.
   - This answers "montage of our main characters growing together" and makes the tutorial the romance.

## 2. Chapter 0 vignettes (the tutorial as a life)

| # | Vignette | What happens | What it teaches | The held moment |
|---|---|---|---|---|
| 1 | **The Cutter** | Vee strips a dead resort's lobby: its chandelier, its signage, a maintenance drone that wakes up angry. | Movement, the attack string, the charged draw. | Clyde's voice-card over the radio: *"Bring the chandelier. The good crystals."* |
| 2 | **The Field** | Clyde bench-tests a salvaged kinetic field on Vee with scrap-drone pellets: "trust it". | **The parry**, as a field catch that *stores* the blow's energy (Weight is born in the fiction). | She parries the last one straight back into his coffee. |
| 3 | **Rooftops** | A delivery across Love Town's neon roofs before a curfew bell. | Sprint, slide, wall-run, climb, the dive. | A pause on a roof edge; the whole glacier town below; one line each. |
| 4 | **The Winch** | Clyde rebuilds a cargo winch into a grapple for her birthday. First flight. | **The grapple** (and a first ODM-style spin cut). | She lands on the roof he is on; the hold-to-hug prompt. |
| 5 | **The Debt Collector** | A loan shark's thugs come for the ticket fund. Real people, real blades. | Guards, deflects, finishers, Weight spent on a first Counter. | They count the fund in their tin together. Short by a lot. |
| 6 | **The Night Off** | They have *just* enough. One night at the club before the ship (settled item 9). | The club level itself begins Chapter 1: the "virus" breaks out mid-song. | None: the montage's rhythm is broken on purpose. |

## 3. The chapters (a proposal to react to)

1. **Chapter 1, The Club.** The outbreak starts during their night off. The music keeps playing while the dance floor turns. It ends with the first hacked person they knew.
2. **Chapter 2, Quarantine.** The colony locks down; the authorities call it a virus and cover it up (settled item 13). Rooftops, snipers, collapses.
   - The priest who married them appears as a helper: he shelters people in the old wedding chapel.
3. **Chapter 3, The Resorts.** They go back out to the dead honeymoon hotels on the heart glacier for parts to fix a ship. Salvage becomes survival.
   - The environments are the ruins of other people's honeymoons.
4. **Chapter 4, The Spaceport.** The ship is almost ready. The biggest set-piece of the game: arriving titan-scale hacked machinery, ODM-style verticality between the port's towers (the Imai standard).
5. **Chapter 5, The Wound.** One of them is hurt and hides it (settled). The chapter is quieter, slower, full of small held moments that read differently on a replay.
6. **Chapter 6, The Duel.** The confession, the eyes, the fight.
   - In co-op the two players fight for real; the loser's hero dies.
   - Solo, you fight the partner you've played beside all game.
7. **Chapter 7, The Answer.** The walk (VOW), the priest revealed, the barrage, the held Counter (Absolute Rage), the credits flight (all settled).
   - *Music note (2026-09-28):* why our "The End" sounds nothing like "Absolute Rage" is measured in RESEARCH.md ("A second look"). The routes are in QUESTIONS 75.

The existing **Night One** (the Burning Ward, Kagerō) was built before the lore. It can be re-skinned as Chapter 2's first night: Kagerō becomes a hacked enforcer the authorities sent in.

## 4. Dialogue

**Recommendation: text only, spoken in the world, never a dialogue box.**

- **Breath lines:** one short line at a time, floating beside the speaker's silhouette.
  - It is set in the serif, typed at speaking pace (about 14 characters a second) and tinted in the speaker's colour: Vee's bone white, Clyde's crimson scarf.
  - At most two lines on screen, and they fade on their own. Nothing pauses the game.
- **Walk-and-talk:** most conversation happens while moving between fights (God of War 2018's approach). Fights never stop for talk.
- **Scenes:** the few that need composition are letterboxed in-engine shots (the presentation pass's cinematic camera, cuts and dutch angles), with breath lines and one hold prompt.
- **No dialogue trees.** Instead, **held interactions**: *hold to take her hand*, *hold to share the last ration*, *hold to stay a little longer on the roof*.
  - They are always optional, never scored, and the game remembers them.
  - The last hold of the game is the finale's Counter (settled item 24), so the verb the player uses for love is the verb they use for the end.
- **Co-op:** each player's lines come from their own hero. Who says the confession is whoever's hero is hacked.
- **Radio cards:** when they're apart, Clyde talks to her over the field rig. A short line at the bottom edge with a static burst sound.

## 5. Progression: no skill tree, three honest things

A skill tree would put a number between the player and the parry, and the design already rejects stats, gear and stamina (GDD). **Recommendation:**

1. **The story unlocks movement and systems, diegetically:**
   - the parry field (vignette 2);
   - the grapple (vignette 4);
   - the dive wave (the first fall from a spire, Chapter 2);
   - the charged sprint (Clyde retunes her boots, Chapter 2);
   - co-op-only Counters (Chapter 3, when they learn to merge their fields).
   - Nothing is ever taken away.
2. **Technique scrolls, earned by doing** (Vee learns by using):
   - Examples: 50 air cuts unlock the spin cut's third turn; 10 perfect guard-breaks unlock a slide-cut variant; a streak tier reached unlocks that tier's Counter name for good.
   - Shown in a pause-menu page of brush-drawn scrolls. Mastery, not currency.
3. **Clyde's workbench, between chapters:**
   - **Salvage** found in the resorts and secret rooms buys **field mods** for three slots. They are sidegrades, never stat inflation. Examples:
     - a wider parry window but less Weight per parry;
     - Weight that decays but hits harder;
     - a grapple with three charges but a longer reel;
     - an overflow that heals your partner.
   - Swapping is free.
   - Where the mods sit in the fiction: this is the tech man keeping his wife alive.
4. **The ticket fund** is the story's own number. Every chapter's salvage adds to it on screen. It reaches 11,400 the night before the club. It's never spendable, and it's the most important number in the game.

## 6. Structure and replay

- **Chapters are linear, with checkpoints** at every room and a chapter select after completion. Death costs seconds, not progress (the settled design).
- **Collectibles are lore, never power:**
  - honeymoon postcards from Love Town's good years;
  - wedding-chapel records (the priest's name on every one);
  - broadcast fragments that hint that something much larger is out there, and no more.
- **The Arcade stays separate:** it is the score game. The story is the one-time journey, with a New Game+ that keeps scrolls and mods.

## 7. Solo vs co-op

- **Co-op:** each player is one of the pair all game; the duel is real.
- **Solo (the open question):**
  - **A. Tag play:** you control Vee; Clyde is a partner AI who fires field-breaker rounds, revives you and joins merged Counters. Tap a button to swap to him in scripted places. **(Recommended.)**
  - **B.** You play one of them, and the other appears only in scenes.
  - **C.** A true switch at any time, like Sifu's two-character idea.

## 8. What I'd build first (once these are chosen)

1. The breath-line dialogue system and the hold-interaction prompt (reusable everywhere).
2. The cold open.
3. Vignette 2, **The Field** (the parry's origin): the smallest piece that proves the tone.
4. Then the rest of Chapter 0.

## Questions for the user

1. The opening: cold open + playable montage (recommended), or a longer world-building cutscene?
2. Solo: A (Vee plus an AI Clyde you can swap to), B, or C?
3. Progression: story unlocks + technique scrolls + the workbench (recommended), or a skill tree after all?
4. Dialogue: world-spoken breath lines and hold interactions, no dialogue trees. Yes?
5. The chapter list: what's missing or wrong? Where should the club sit?
6. Should Night One become Chapter 2's first night (Kagerō re-skinned), or be retired?
