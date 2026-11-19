# Combat, rethought from the ground up: the research and one proposal (2026-11-19)

**Not agreed. Nothing here is built.** Your words are in quotes with their dates. Everything else is Claude's, to be cut.

**For the design itself, read `CounterstanceGame/COMBAT.md`:** the living page, begun later the same day after your replies to
the second pass. This file keeps the research and the two proposals as they were put to you.

## What was asked

You, 2026-11-19, after playing the six-cut string in `proofs/a6-play`: "the attack string u brought is 1:1 from the previous
itteration, I think we can do better, our basic attack string, actually while we are at it, I wanna rethink our battle system from
ground up, how does combat work in this game, let's figure that out first. I never felt like our combat was that thought out in the
previous attempt. Yes I want movement, yes I want parrying, yes I want counters and an exceedingly in depth action system but how
does all of that compliment each other, how do you make a fun and balanced yet challenging game out of it?"

## What was read

- By Claude, word for word: the rules page (`dev/refs/lanes/2026-11-10-rules-page-draft.md`), `VISION.md`, `REOPENED.md`, the old
  design document's pillars and its chapters on the basic combo, defence, Weight, the Counter, abilities, enemies and bosses
  (`docs/GDD.md`), the Combat Gods vocabulary (`docs/COMBAT_GODS_VOCABULARY.md`), and the jam's combat lessons
  (`UnrealGameJam/docs/LESSONS_FOR_COUNTERSTANCE.md`, sections 3, 8 and 16).
- By two readers, whose reports are appendices A and B: all 2,107 lines of `docs/FEEDBACK.md` for your words on combat, and the old
  build's combat code as a system. A line a reader left out is a line Claude has not seen. Appendix B's "observations" are a
  reader's reading of the code; nothing was played to check them.

## Your lines the proposal is built on

| When | Your words | Where |
|---|---|---|
| 2026-09-24 | The parry answers everything; one read carries a barrage; enemies fast, never deceptive; movement worth practising | the spine of all five builds (rules page §2) |
| 2026-09-28 | "the whole logic is converting incoming force into weapon" | Weight (old `combat.js`) |
| 2026-10-05 | "counter doesnt spend all parries, only however many it costs. Counter charging further doesnt cost parries, that's just you taking the risk to get hit traded in for more damage/impact/range" | FB-166 |
| 2026-10-07 | "I love the idea of momentum being damage"; "make speed a viable play path, the faster you come into enemies the more it delivers" | FB-283, FB-296 |
| 2026-10-07 | "none of our attacks combo into eachother..." | FB-434 |
| 2026-10-09 | "beautiful transitions between each move and animation cancelling, I wanna create that" (of 2B) | FB-474 |
| 2026-10-10, 10-31 | "We may have too many moves"; "my cousin tried the game and it was a nightmare tryna remember all The systems we have in combat" | FB-554, FB-1182 |
| 2026-10-13 | "You keep building small individual components rather than systems that are easy to use." | FB-720 |
| 2026-10-15 | "When I stagger someone I should have the joy of hitting them with a full combo chain and not have to watch a shitty little finisher." | FB-852 |
| 2026-10-17 | "on a heavy blow the defender drops a stance level and holds it" (relayed through HQ) | FB-964 |
| 2026-10-19 | "I like serious combat moments. Not casual little fight here and there." | FB-1001 |
| 2026-11-04 | "we could initiate alot of her attacks around an unsheething attack." | FB-1222 |
| 2026-11-06 | "both in terms of traversal, and combat, and does best when combining both." | FB-1236 |
| 2026-11-10 | "Everything should feel earned, healing earned, bigass attack earned, constant tradeoffs" | the brainstorm |
| 2026-11-10 | Defence is free, offence is licensed; Vee and Clyde catch their power; Weight is defence turned into offence | rules page §3, settled |
| 2026-11-10 | Carnage for every kill; bodies mend; the head is the only real kill, the player's own cut, "you have to meet certain conditions" (the conditions still open) | rules page §5, settled |
| 2026-11-10 | "the game should play like Combat gods feels to watch" | the brainstorm |
| 2026-11-13 | "the combat has no identity ... None of our combat framework makes any sense." (of the jam game) | jam lessons §8 |
| 2026-11-17, 11-18 | cut, cut, kill "felt INCREDIBLE"; the sword flying from his hands: loved, as the kind of detail to build more of | `proofs/a6-play/README.md` |

**Two of your own lines pull against each other** (your call): 2026-10-05, "Parries stack infinitely until spent" (FB-160), and
2026-11-10, "constant tradeoffs". A store with no ceiling and no risk never forces a choice.

## Why the old combat felt unthought (read from its code)

The four things you want were all there, side by side, and none of them needed the others.

1. **One button answered every blow, and seven other things answered the same blow** (the guard, the backstep, sliding under,
   interrupting, cutting projectiles, the 0.3 s carry, the Wall). Holding the parry button looks like the strongest play: a parry
   with a guard behind it.
2. **Weight had one source and more than a dozen things to buy**, no ceiling and no risk once banked. A six-Weight Counter did 112
   damage for 12.6 m around her; every ordinary enemy but the brute had 80 health or less.
3. **Cuts earned nothing and decided little.** The string was what you did between parries. Movement in a fight fed a few special
   cuts and nothing else.

## The proposal

**Parry earns. Movement gets her in. Cuts take him apart. The Counter spends.** Four verbs, one job each, and each needs the
other three.

1. **His body is the health bar.** No number over his head. He goes through steps anyone can see: on guard, open (reeling),
   stripped (his weapon or an arm gone), down, and the head. Left alone he mends back up a step at a time. The head can be taken
   once he can no longer guard it: stripped or down. That is the answer offered for the rules page's open item, "the conditions for
   taking a head". An opened man is hers for as long as the opening lasts, so the full string lands on him (FB-852) and she chooses
   when to end it. Ordinary townsfolk drop a step a cut; stronger bodies need more per step and mend faster.
2. **Three ways to open him, one for each of the other verbs.**
   - Parry his blow: he reels. It needs him to attack, and it holds her where she stands.
   - Get past his guard by moving: round his side, under it out of a slide, over it out of the air, through him out of a dash. The
     faster she arrives, the more it takes off him (FB-296). It needs room.
   - Break his guard with Weight: the Counter at its smallest.
   A plain standing cut into a guard clashes and takes nothing; the third in a row throws her off (the old rule, kept).
3. **Where she is when she presses decides what comes out.**

   | | Standing | Moving (dash, slide, sprint) | In the air |
   |---|---|---|---|
   | **Cut** | the string, begun with a draw | the cut that carries her speed past his guard | the cut that comes down over it |
   | **Parry** | catches the blow; he reels | catches it and passes him: she ends behind him | catches it and stays up |
   | **Counter** | all round her | a line through them | down onto them |

   Nine things from three buttons. The string is steered with her feet, not with remembered inputs: step, dash or jump in the
   middle of it and the next cut is that place's cut.
4. **Weight: one source, two things to buy, a ceiling.** It comes only from parries, sized by the blow. It buys the Counter (from
   one guard-breaking blow up to clearing the room; holding longer makes it bigger at her own risk, FB-166) or mending herself.
   In the story's fights her body holds only so much, shown on her and not as a number; the ceiling lifts once, for the last
   Counter, when the Heart feeds it. An arcade can keep no ceiling.
5. **Each kind of enemy asks one question; a room mixes them.** Fast, never deceptive. The taken feel nothing, so a cut that takes
   nothing off them does not stop their swing: the story's own reason mashing fails. One kind swings (parry him), one guards (move),
   one throws power from range (close in; catching it pays most), one is too heavy to catch without giving ground, one fights as
   she does. Harder means faster, more of them and more mixed; never a trick. One difficulty.
6. **The floor.** Holding the button guards: safer, earns nothing, gives ground, and is no longer the fallback of a missed parry.
   A newcomer survives behind it and wins slowly; the films' speed is what skill buys.

**The string, under this.** Not six cuts in a fixed order. It begins with a draw (FB-1222) whose form is the place she is in. On
a guard it clashes. On an open man it runs as long as the opening and each cut takes him a step down. She ends it: the head if he
cannot guard it, or a throw into the others, or a launch that carries it into the air. The four cuts made on 2026-11-19 are kept
as parts and given jobs: the thrust is the moving cut along a line, the wheel the cut when surrounded, the fall the cut from the
air, the flurry what a wide opening allows.

## What it breaks

- "Parries stack infinitely until spent" (FB-160, 2026-10-05): a ceiling in the story's fights.
- Enemy health as a number, and the old pillar "numbers are impact".
- The four Counters picked by how much Weight is held (Release, Flame Dance, Thunderclap, the Star). They were also other works'
  moves (Demon Slayer's, Fate's). What you loved in them stays as taste: "Counter kills are beautiful and perfect" (FB-001), "I
  like just nuking the whole battle field" (FB-016).
- The ability wheel; the streak's eight tiers of perks (its reward becomes the special death "at the end of a great chain",
  settled 2026-11-10); Weight spent on sprint, jump and dive.
- The backstep dodge with slow motion as a system of its own. Your words on it, 2026-09-28: "a one off here and there life
  saver".
- Eight answers to one blow become two: the parry and the held guard.

## What worries me

1. It rests on bodies that read at a glance: reeling, a weapon gone, an arm gone, down, mending. Animation is the weakest craft
   here and only the sword leaving his hand exists.
2. The ceiling undoes a decision of yours.
3. Mending in a crowd could turn into chasing the same men.
4. The parry made on the move could become the new answer to everything. Its price has to be found in play.

## Not designed here

Clyde (his rounds are field-breakers in your canon, so his job is likely to open what she cannot); the switch; bosses; the numbers.

---

## Second pass, the same day: both of them, the world's force, movement, mobs and bosses

**Not agreed. Nothing built.**

You, 2026-11-19, on the proposal above: "Yeah you have to considered Clyde at all in this combat design, Vee is a sleek swordswoman
with a beautiful long Katana, which she dances with, exceedingly agile but also equally as easy to damage and break, I want a mix
between 2B and Sephiroth. Clyde on the other hand is chunky, beefy, meaty, he's heavy, he's a tank, he's doom guy from doom eternal,
he hits hard and blocks hard. You have two very definingly different characters that need to work together, and I want a parry
system beyond what Sekiro or Sifu had, I wanna parry incoming debris, I wanna parry a lightning strike somehow, if the enemy throws
a bowlder at me I wanna parry it away, if the earth below me cracks I wanna parry out of it, I want a movement system that feels so
free and unending. With all those wishes (all negotiable), I want you to brainstorm a combat system for me, basic mobs and boss
fights included, how would that work? I am open to all suggestions, maybe Clyde has a giant sword, like Cloud or Guts, maybe Vee
has twin katanas, or a handgun, I allow you full creativity and freedom to help me shape a combat system that I'd love."

### More of your lines, found for this pass

| When | Your words | Where |
|---|---|---|
| 2026-09-25 | "Anything that can hurt or hinder you can be parried, and at no point in the game are you unable to parry" | old design document, pillar 1. The old build already parried lightning, debris, beams, ground waves and falls, with one answer for both heroes |
| 2026-10-01 | "Vee the blade, Clyde the guns" | STORY, Agreed 1 |
| 2026-10-07 | "parrying away light hits with hands, stronger with his arms and even stronger with legs and knees"; "No Clyde's parries should feel like the same mechanic but with the style, personality and weight of his own" | FB-277, FB-380 |
| 2026-10-07 | "Make him all shotgun focused, the original idea I had, he boosts himself with shotgun"; "THE GUNS TRANSLATE SO WELL TO MOVEMENT IT"S INCREDIBLE." | FB-306, FB-353 |
| 2026-10-09 | "I want her to have a Sephiroth like sword, this is not a must have, but if we can, it'd be great. The Masamune, extremely loong and stylish sword." | FB-476 |
| 2026-10-16, 10-17 | Your wife: "I want to be able to parry for each other and have combined attacks etc."; "It takes longer than it needs to, to adjust switch." | FB-895, FB-949 |
| 2026-11-10 | No teleporting people. Throwing power needs a licence: security, police, the gate's engineers | rules page §3 |
| The storyboard | Beat 10: "You dance: the fight's keys as moves". 13: "What you cut down will mend". 15: the police "are the first who can throw power". 17: "the one you leave holds the other side of every fight". 19: "The pipe at her back; her arm comes up by itself. She throws it back." 23: Hal "driven past what a body can take, throwing power no townsman can ... he is spent". 26: "She is struck down and her body parries for him anyway." 35: "in your hands he is slower each time you switch to him". 37: "Parrying the person you have been playing". 38: the head "inside the arms", or "go on parrying until he is spent, as Hal was". 41: "Holding; he does the rest" | `Storyboard.md` |

### The idea

**A dance for two. She turns the world's force aside and keeps its speed. He stops it dead and keeps the thing itself. Each
parries for the other.** The storyboard already asks for most of it: the fight's keys are taught as a dance, the oath is built on
the first night, and the last fight is the player parrying the person they have been playing.

### The two of them

| | Vee | Clyde |
|---|---|---|
| What they are | the edge: speed and reach, no weight | the wall: mass and force, no speed |
| Weapon | one long katana and its sheath | a gun the size of a door, which he built |
| Standing | a calm body and a long blade: single cuts, the thrust (Sephiroth) | planted: the gun stood on the ground is a wall; its blast breaks a guard |
| Moving | the dance: cuts that carry her speed past a guard (2B) | recoil: every shell is a leap or a dash; the hook pulls him in |
| In the air | the falling cut | the meteor: his landing is a blow |
| Their parry | turns it aside and keeps its speed | stops it dead and keeps the thing |
| Can take | a few hits | a great many |
| Cannot | stand in front of weight | answer speed or numbers |

**Weapons.**
- **Vee: one long katana** (FB-476). Not twins: two blades halve the reach that makes her Sephiroth and double the hands, the
  hardest thing here to animate. Not a handgun: her ranged answer is whatever she turns back, and Clyde.
- **Clyde: keep the gun and make the gun the giant sword.** Scrap-built, as tall as he is, a slab of plate for a body. He stands
  it up to block, swings it as a slab of iron, and fires it to move. One object gives the silhouette asked for, "blocks hard" and
  "hits hard", without a second sword hero and without leaving "Vee the blade, Clyde the guns". Nearest references: Doom: The Dark
  Ages (a Slayer who blocks and parries with a shield), Monster Hunter's gunlance. Standards, not templates.

### The parry, past blades

One button and everything, as it has been since the first build. What is new: each of them answers in their own way, and **what
you parry becomes yours**.

| What comes | Vee turns it | Clyde stops it |
|---|---|---|
| A blade or a fist | he reels and she is already past him | he catches the weapon and tears it away |
| Bullets, a volley | sent back the way they came | caught: they are his shells now |
| A boulder, wreckage, a thrown body | she splits it, or springs off it and goes higher | he catches it and has a cannonball |
| Lightning, thrown fire | it rides her blade into her next cut | it grounds through him into the gun's next blast |
| A charge | she vaults it and lands behind | he stops it dead and holds the man |
| The ground breaking | she springs off the falling slab | he stamps and the crack stops at him: an island |
| A fall | she lands in a slide with all her speed | he lands as a blast |

Both can parry everything. The wrong body pays in its own way: a weight she turns still throws her (a good player uses it as a
launch); a swarm he stops still lands its other blows on his guard.

### Movement that does not end

- **Vee: contact gives her everything back.** A parry, a cut that lands, a wall, her line, a head underfoot: each returns her
  jump and her dash. While she keeps touching the fight she never has to land.
- **Clyde: shells are his movement.** Each one is a leap, a dash or a kill, and he gets them back by catching and by killing.
  Shoot to move, or shoot to hurt.

### Together

1. **The switch is a crossing.** No teleport: they trade places in a blur, you now hold the other where you stood, and whatever
   stood on the line between them is hit by both. Instant (FB-949).
2. **The oath.** The one you are not playing parries for you where you cannot: at your back (beat 19), while you hold a Counter
   (beat 41), and when you are struck down (beat 26). It spends the Weight they share, so leaning on it costs the Counters.
3. **Hand-offs.** What one sets up the other finishes, fired by switching at the right moment: he holds a man and she takes the
   head; she launches one and he shoots it out of the air; he throws her; she turns lightning into his gun. The biggest Counters
   are these, made by both (FB-895).
4. **Two bodies, one life.** If the one in your hands breaks, the other crosses in and you are them while the first mends
   behind. Both broken is the retry. This touches the 2026-11-10 line that the other "never goes down outside a story beat".

Weight stays one pool that both fill by parrying. It now buys three things: the Counter, mending, and the oath's cover.

### Mobs: four families, by the force they bring

- **The taken** (townsfolk): many, fast, no guard, feel nothing, mend. Her dance; he holds a doorway.
- **The driven** (bodies driven too hard, Hal's kind): mass. They charge and throw the torn-up street. He stops; she takes.
- **The licensed** (police, security, the gate's engineers): fields up and thrown power: lightning, fire, lifted rock, split
  ground. The best catches in the game. His rounds break their fields.
- **Drones**: the sky and its volleys. She turns them back; he catches them for shells.

Cut down, they mend and rise again in the same fight. The head is forever.

### Bosses: a person, not a bar

- Three movements. Each ends with the boss dropping a step anyone can see: standing, one knee, both knees.
- Each movement's great blow needs both of them: one turns or stops it, the other takes what it opens.
- The room joins in and comes apart as the fight goes on.
- Two endings, already in the storyboard: take the head, or keep parrying until the body is spent.
- **Hal, worked.** One: his fists. She can only be thrown by them; he can stop them. Switch on the blow, Clyde stops the fist,
  switch back, Vee cuts the held arm, and it mends. Two: driven harder, he throws the street: slabs to split or catch, the ground
  cracking under you. Three: failing, faster and wilder, smoke from his joints; every blow you parry costs him, until he is spent.
- **The last one is Clyde.** Everything he stopped for you he now stops against you, with strings you have played a hundred
  times.

### What worries me in this pass

1. Seven forces answered by two bodies is fourteen parries to animate: the largest animation bill in the game, in the weakest
   craft. Prove three forces first: a blade, a boulder, lightning.
2. The oath must never play the game for the player. Its price has to bite.
3. Movement has failed three times in the sandbox on how it looks, not on its rules. These two laws are cheap; the motion is not.
4. A fragile Vee on one difficulty will break newcomers. Clyde is meant to be the body they survive in, and the ending takes him
   away.

### One idea for the story, yours to strike

The news wall counts the dead (31, then 34). If it also counted the heads the player took, the last screen's
`TOMBAUGH · POPULATION` would be partly their number.

---

## Appendix A: your words on combat, from `docs/FEEDBACK.md` (a reader's report, 2026-11-19)

The reader read all 2,107 lines (2026-10-01 to 2026-11-19). Quotes are as the reader copied them. FB numbers repeat in places in
the ledger; the section is named where that matters.

**Parry.** FB-022 (10-01) "Also why can't I parry fall damage??" · FB-061 (10-02) "parry has to be a consistent key" · FB-380
(10-07) "No Clyde's parries should feel like the same mechanic but with the style, personality and weight of his own" · FB-277
(10-07) "parrying away light hits with hands, stronger with his arms and even stronger with legs and knees" · FB-456 (10-07) "I
think we make the parry too dark, or darkness is prolonged for too long" · FB-469 (10-08) "how about, no darkness on Clyde
parrying, but yeah darkness on Vee??" · FB-485 (10-09) "it's even cooler if she pulls her sword out of the sheethe and parries
with it" · FB-514 (10-09) "I want her parries to be stylish, and dynamic based off of hits coming her way, her arm movement, the
direction of her sword." · FB-516 (10-09) "he matches all of Daki's attacks perfectly timing the direction and orientation of the
sword with the incoming attack." · FB-594 (10-12) "Lights out rule is a cool factor, not a bible to stick by" · FB-895 (10-16)
"I want to be able to parry for each other and have combined attacks etc." · FB-1223 (11-04) "we could use a slow mo teach,
litteraly stop time to help player understand how parrying works... instead they just take damage twice without being able ot put
2 and 2 together". You never give a length for the window. No contradictions.

**Counters, Weight, heal.** FB-001 (10-01) "Counter kills are beautiful and perfect" · FB-016 (10-01) "Star is great too, I like
just nuking the whole battle field." · FB-W01 "All counters need an air variant" · FB-063 (10-02) "we need counters on top of it,
like a big, cinematic really sick attack." · FB-066 (10-03) "however much weight you loose on hit, it drops u by that much" ·
FB-160 (10-05) "Parries will no longer be lost on hit. And we are removing charge caps on things like sprint and jump. Parries
stack infinitely until spent. On hit you take damage, that's it." · FB-162 (10-05) "you spend 50 out of your 70 parries, and get
interrupted, you loose 50 parries, not 70" · FB-166 (10-05, above) · FB-167, FB-171 (10-05) "Streaks should defietely reward
you." / "you dont loose the weight you have built up, but you still have a streak to defend!" · FB-302, FB-303 (10-07, of the
Flash) "it feels too strong to be just given away for free now" / "make the weight cost for each flash, no cooldowns" · FB-328
(10-07) "if shells run out, use weight/parries to further charge, same for jump, same for slide, same for dash" · FB-463 (10-08)
"overhealing should represented in some way, and all weight should be visualized" · FB-959 (10-17) "Character should be
stationary until resolution no?" (while charging) · FB-1236 (11-06) "her counters can initialise in air". Contradiction: FB-066
(Weight lost on a hit) against FB-160 and FB-171 (never).

**Strings, launchers, air, charged moves.** FB-020 (10-01) "I think level 3 shouldnt be blocked, it should break enemies gaurd." ·
FB-023 (10-01) "It's not as free flowing as the rest of the game." · FB-145 (10-05) "it's a bit too good. Let's make the player
work for it with just timed input, so they get half a second prompt on screen, like Tifa's Trinity strike from FF7 Rebirth" ·
FB-147 (10-05) "It's perfect, no notes." (level 3's chase) · FB-150 (10-05) "I am not a fan of it just being a vertical
launcher." · FB-155 (10-05) "Lvl 2, needs to be utility, 3 is plenty cool, one is a joke ish" · FB-301 (10-07) "Air spin is
already so good, the auto wheel into whatever enemy, feels INCREDIBLE, DON"T TOCUH IT." · FB-434 (10-07, above) · FB-513 (10-09)
"I hated how basic and one way our basic string was to begin with, very unfun and painfully static." · FB-534 (10-09) "her little
left to right swings that she does really fast with a short blade looks a bit silly..." · FB-535 (10-09) "Her air combo is
ridiculously fun, all be it seems a little too OP" · FB-559 (10-10) "a little chaotic and hard to understand imediately, some
clarity would be nice" · FB-622 (10-12) "it's final slash rarely ever hits... I have never landed it." · FB-707 (10-13) "The
thrust attack from Sephiroth? I like it more than anything else we made, just need to make it chargable." · FB-1222 (11-04,
above) · FB-1236 (11-06) "Vee has so many variations of her basic attack combo that can be mixed and matched into so many
spectacular moments".

**Movement in a fight.** FB-064 (10-03) "Vee is high jump dive girly, Clyde is essentially Spiderman" · FB-139 (10-05) "if they
slide then they retain momentum otherwise hardstop" · FB-283, FB-296 (10-07, above) · FB-497 (10-09) "I love the idea of
back-dash transitioning into a sprint charge, it's AWESOME!" · FB-501 (10-09) "how you can cancel into it at any point" (the
slide) · FB-611 (10-12) "there should be a need to wall run, high jump, double jump, dash, charged sprint etc etc" · FB-1236
(11-06, above).

**Guard, block, dodge.** FB-300 (10-07) "it's blocked half the time" · FB-615 (10-12) "I am missing the very obvious audio cues
of being blocked by the enemies." · FB-964 (10-17, above). You have said nothing on a player's block, guard or dodge beyond the
2026-09-28 line in the old code.

**Enemies.** FB-138 (10-05) "they feel too much like a block that can't be juggled around" · FB-299 (10-07) "ENEMIES SHOULD HAVE
BEEN THIS REACTIVE TO EVERYTHING" · FB-429 (10-07) "Enemies will be like our player characters" · FB-431 (10-07) "dynamic
difficulty, crazy fun terrain and constantly moving scenarios" (the arcade) · FB-533 (10-09) "Sometimes she even just starts
laying down on the ground when too many dancers attack her." · FB-1001 (10-19, above). **You have said nothing on how enemies
should think, how hard they press, fairness, or how a boss should be built.**

**Clyde and the switch.** FB-057 (10-02) "both players need to be on field at at all times, and then on V you just swap the
character like FF7 remake series." · FB-065 (10-03) "Just a straight up free aim shooter, no soft lock, no hard lock. Constant
crosshairs." · FB-269 (10-07) "He needs to be fast, he needs to be heavy, and he needs to be extremely fun to move around with" ·
FB-287 (10-07) "hand to hand combat never feels great in action RPGs" · FB-300 (10-07) "I ADDORE that the shotgun at point blank
sends enemies flying too!" · FB-306 (10-07) "Make him all shotgun focused, the original idea I had, he boosts himself with
shotgun" · FB-330 (10-07) "Make the reload a punishment, all spam will be punished by painfully long reload" · FB-353 (10-07)
"THE GUNS TRANSLATE SO WELL TO MOVEMENT IT"S INCREDIBLE." · FB-894 (10-16) "I realized Clyde and Vee's abilities suck" · FB-949
(10-17, your wife) "It takes longer than it needs to, to adjust switch."

**Finishers and carnage.** FB-326 (10-07) "I don't think we should bother with finishers, the kinda animation excellency we need
to make finishers worth putting in, we don't have it...." · FB-342 (10-07) "typical finishers like Doom or Sekiro, we don't have
the animation budget to pull it off, you are awesome at fx work, so let's do that." · FB-346 (10-07) "it happening on every
single kill is noise" and "like an ending to a sick combo" · FB-515 (10-09) "remove all finisher animations" · FB-852 (10-15,
above) with "The absolute carnage that happens during brutal kill should be default for all kills from now on."

**Depth and simplicity.** FB-539 (10-09) "I also need some kinda chart cuz am kinda loosing track of everything she can and can't
do." · FB-554 (10-10, above) · FB-556 (10-10) "We need to consolidate some moves into one" · FB-1182 (10-31, above) · FB-1185
(10-31) "A teaching by doing system and a command list like always available menu is very important." · against them, FB-1236
(11-06) "our gameplay system is very extensive".

**References you named for combat.** Sifu (FB-290, FB-291: the flow, the room that reacts, "the only game that has succesfully
translated badass slick action ... into a game") · Doom Eternal for Clyde (FB-293), then "we just need to find our own reasons to
make it cool" (FB-351) · NieR's 2B (FB-474) · Demon Slayer's parries that meet each blow (FB-514, FB-516) · FF7 Rebirth: Tifa's
timed strike (FB-145), hit-stop that sells power (FB-787) · Ninja Gaiden 4, "a fun inspiration for Vee's conbat" (FB-1227,
11-04; what caught you was never recorded) · Combat Gods (FB-1001) · a DMC style grade asked for (FB-011) and turned down
(FB-434).

**On the whole.** FB-051 (10-02) "Why are the features you are building feeling less and less thought out?" · FB-294 (10-07)
"most of my choices and ideas directly conflict with what makes the other as good as it is." · FB-720 (10-13, above).

## Appendix B: the old build's combat as a system (a reader's report of the code, 2026-11-19)

**Vee.** Ground string: 12, 12, a flurry of 5 × 5, thrust 15, wheel 14, fall 30. Branches from cut two: stick back and attack (a
rising cut, 14, launches); stick forward and attack (thrust, then the impale); wait 0.2 s past the cancel point (an overhead cut,
28, through guards); hold 0.2 s (rising cut; on the last cut a boomerang). Out of a dash or sprint: the impale (4 × 6, through
guards, chargeable at 2 Weight a level); into two or more at speed, a spin cut. Charged draw-cut, three levels (a dash cut; a
spray that tags four; a teleporting chase that breaks guards). Air: a four-cut loop, an enemy step, an air lunge, the wheel (5
Weight a level), a drag slam. Slide cut: 16, launches, through guards; a slide ducks high cuts. Finisher on a posture-broken
enemy: townsfolk die to one cut, others take three beats, bosses lose 6, 6 and 12% of their health. Parry on a tap, guard on a
hold. Dodge: only the standing backstep (0.16 s window; a read gives slow motion and 0.9 s to riposte for 34; dodging nothing
leaves her winded 1.2 s); the moving dash has no dodge in it. Abilities: heal (1 Weight for 8 health), revive 12, shield 3, lance
3+, launch 2+, surge 10.

**Clyde.** The shotgun ladder (a rung a parry; pump, double barrel from rung 10, drum from 30, howitzer from 50); three or more
shells break guards; an empty magazine reloads in 3.6 s or a held blast spends 4 Weight a shell; kills refund shells. No dash,
dodge or double jump; the blast moves him. Meathook, boot (through guards), meteor, power slide. The same parry on his limbs. No
finishers.

**Meters.** Health 100, no regeneration. **Weight**: gained only by parrying, (damage ÷ 12) to the power 1.25, so a 12-damage
blow is 1.0, a bullet 0.5, the brute's slam 2.6; no cap; untouched by a hit since 2026-10-05; lost only with an interrupted
charge. It pays for the four Counters, six abilities, wheel levels, spray tags, impale levels, rush speed, jump tiers, the dive's
wave and Clyde's shells, and the amount held picks the Counter. **Streak**: +1 a parry; tiers at 5, 12, 21, 32, 45, 60, 77, 96,
each +10% Weight and +5% damage with a perk; any hit ends it; a block does not. **Enemy posture**: 2 to 4 for basic kinds, 7 the
duelist, 10 the herald; a parry +1 (heavy +2), a blocked cut +0.45, a riposte +2; decays 0.18 a second; full, he is open 1.9 s
at double damage and can be finished. "Chain" meant three things: the 0.3 s after a parry in which blows are parried for you, a
hit counter that drove only text and sound, and the level-one charge through tagged enemies.

**Parry.** Window 150 ms, late grace 70 ms. A miss rusts it 380 ms. A catch clears the rust, holds the window 100 ms more, and
carries blows for 0.3 s; the attacker gains posture and staggers 0.55 or 0.85 s at the end of his string. Hit-stop 45 to 100 ms;
no slow motion; one tier. **The Wall**: reading the front of a barrage of three or more parries every blow from anyone until 0.42
s pass without one (12 s at most), and each melee attacker in it is posture-broken. Parrying a heavy on the ground pushes her
back and holds her 0.6 s. Everything found could be parried; parry-only blows pierce the guard (14% of a swordsman's blows, 30%
of a brute's or the duelist's). Guard: chip damage of 15, 25 or 40%, no Weight, the streak kept.

**Counters.** Hold with 6 Weight or more: Release at 6, Flame Dance at 12, Thunderclap at 16, the Star at 22. Charging makes it
bigger, not dearer. While charging the enemy gets two more attack slots and the Wall does not protect her; a hit loses the price.
Release: (40 + 12 × price) damage within (9 + 0.6 × price) metres, each times the level: at 6 Weight, 112 damage for 12.6 m.

**Enemies.** Ronin 60 health (slash 0.72 s for 12, a three-hit string, a thrust); brute 220 (slam 1.05 s for 26 with a ground
wave, sweeps; cannot be interrupted); dancer 80 (blinks beside or behind, 12 to 16 cuts of 5 at 0.088 s apart); gunner 40 (a
shot, every third attack a volley of 12 to 16); caster 55 (homing fireballs, a beam). A glint 0.42 s before a hit, 0.55 s for a
heavy, coloured by kind. Guard: only idle and on the ground, within 75 degrees of their front; three blocked cuts in 1.3 s throw
her off and they counter at once. Attack slots: two melee and two ranged at a time; the rest circle at 4 to 6 m. Between attacks
1.1 to 2.2 s. Bosses: Kagerō (560 health, a hundred-cut flurry), the One Cut (3,200, every blow lethal, a random quick cut worth
100 Weight), phase bosses (Hal: four phases, a charge, a grab).

**The reader's observations (a reading, not played).** Holding parry dominates: a press then a hold is a parry with the guard as
its fallback, and a block keeps the streak. At least eight things answer one incoming blow. Weight pays for about fifteen things.
Attacks feed nothing. The six-Weight Release clears ordinary enemies under armour, and banked Weight is never at risk. The Wall
makes a barrage a farm (a dancer's flurry is 12 to 20 streak, a volley 6 to 8 Weight). Two rules contradict themselves: "a guard
alone never opens them", yet guard-breaking hits open a guarding enemy at once; "a parry never costs the attacker health", yet
returned projectiles do 12, 22 or 40 and thrown lightning 70.

Not read by that reader: `drones.js`, `synergy.js`, `net.js`, `unlocks.js`, `diegetic.js`, `beats.js`, `impact.js`, `bodies.js`.
