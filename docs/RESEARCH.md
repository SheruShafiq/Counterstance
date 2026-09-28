# Reference research

Notes on the games and scenes the user refers to, so designs are built on how they actually work. Sources are at the end of each section. Checked 2026-09-25.

## The GPT "Action Direction" bible (the user's, 2026-09-28)

A second ChatGPT study the user shared: "Counterstance — Action Direction, Animation, VFX, Sound and Combat-Feel Research Bible". It was written against commit 4224fcb. Kept in full at `docs/refs/GPT_ACTION_DIRECTION_RESEARCH.md`; the first paper is at `docs/refs/GPT_RESEARCH_ANIMATION_SFX.md`.

**Its thesis:** "Preserve causality and agency. Break realism whenever doing so makes speed, force, emotion or intention more legible." The gap it names is **orchestration, not effects**. Every move calls freeze, trauma, flash, particles and sound on its own, so the effects inflate ("if every action gets all the tricks, no action is special").

**New and worth doing** (board cards CS-043 to CS-048):
- **An Action Director.** Moves describe intent (`ActionDirector.hit({ kind, tier, target, point, direction, importance, kill })`). One layer decides the hit-stop, holds, camera, impact-frame eligibility, lighting, sound layers, ducking, haptics, delayed debris and the music cue, all from **one force vector** and on shared beats (prepare, launch, transit, contact, hold, release, reaction, settle, aftermath). It's the same idea as CS-028 (the impact hierarchy), made structural. It proposes presentation tiers **P0-P6**, where "P6 is not P5 with more particles": each tier adds a new grammar.
- **Separate the simulation body from the render body.** Hitboxes, positions and the network stay exact, while the rendered rig can cheat: limb and weapon stretch, torso stretch, smears, pose holds, render-only root offsets. It's the prerequisite for real smears. *Guilty Gear Xrd* (Junya Motomura, GDC 2015) is the primary source: interpolation off, a mesh deformed per key, limbs scaled toward the camera. It's the proof that this works in real-time 3D.
- **Smears as symbolic in-betweens:** stretch, multiples, silhouette, pose-to-pose disappearance, secondary. It suggests prototyping on exactly three moves (the dash-slash, a Thunderclap leg, the grapple spin) before rolling it out.
- **A frame-step presentation debugger:** pause, step a render frame, and show the sim root vs the render root, hitboxes, the force vector, the action phase, hit-stop timers and the music beat. "More important than another effect."
- **A/B layer testing:** for each important action, test animation only, then add reaction, hit-stop, camera, VFX, audio and music. A layer that changes nothing shouldn't exist.
- **Presentation-only holds for co-op:** hold the local render pose instead of freezing the shared simulation.
- **Directional VFX** (spark fans along the meeting angle, dust along the ground on a downward smash), **persistent marks** (scars, seams, lingering arcs), and **light as an effect** (Guilty Gear Strive forces lighting per part: "what needs to be visible in this frame?").

**Conflicts with the user's answers (not built without asking):**
- **Per-move stepped poses** ("motion exposure": the wind-up on twos, the contact on ones), after *Spider-Man: Miles Morales*' "Vibe the Verse" option. The user said no to an anime frame rate (Q42). This version is narrower: only chosen moves, never the game. Now QUESTIONS 64.
- **A sound priority / HDR mix** (Hideki Hosoi, Monster Hunter Wilds: categories, priorities, voice limits, spectral ducking). It would rebalance sounds the user is happy with (Q44: don't touch them). Now QUESTIONS 65.

**Already true of Counterstance** (the doc says so itself): the parry's reserved signature, silence paired with something to watch, the Star's travelling front, Thunderclap's held corners, the Imai pass's settles, player-driven Counters.

**Unverified claims:** "roughly 100 m between adjacent drawings" (Kunihiro) is cited to Gizmodo and a bangumi blog; I verified the pipeline (Sotozaki, Deadline) but not that number.

Sources (from the doc, spot-checked): [Guilty Gear Xrd GDC 2015 (Motomura)](https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf) · [Guilty Gear Strive, Unreal interview](https://www.unrealengine.com/developer-interviews/how-guilty-gear--strive--hits-an-ultra-combo-with-groundbreaking-visuals-and-gameplay) · [Nixxes, Vibe the Verse](https://support.nixxes.com/hc/en-us/articles/48534761314963-Why-is-my-character-movement-choppy) · [Hi-Fi Rush music-synced animation](https://www.gameanim.com/2023/09/08/hi-fi-rush-music-synced-animation/) · [Impact-feel research](https://arxiv.org/abs/2208.06155) · [Riot VFX style guide](https://nexus.leagueoflegends.com/en-us/2017/10/dev-leagues-vfx-style-guide/) · [Hideki Hosoi, ESA](https://www.theesa.com/behind-the-scenes/designing-the-wilds-how-hideki-hosoi-created-the-soundscape-for-monster-hunter/) · [Monster Hunter Wilds hit-stop](https://mp1st.com/news/monster-hunter-wilds-interview-designing-the-game-to-welcome-newcomers) · [Squirrel Eiserloh, camera juice](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing)

## Music that waits for the player: the Odyssey's bow (2026-09-28)

**Asked:** "whenever Odysseus strung his bow ... a soft background music would start playing, with no strings playing in it, a constant build up ... and then the heavy string would finally play perfectly synced with the bow ... I want more so than ever, music that perfectly syncs with the gameplay."

**What the film did** (Christopher Nolan's *The Odyssey*, 2026; score by Ludwig Göransson, his third film with Nolan):
- **No orchestra, by instruction.** Nolan asked Göransson not to use one. The score is built from 35 bronze gongs (a Bronze Age metal), synths layered with them, found percussion (railings, scrap metal, air-conditioning units), a lyre and an aulos.
- **The bow is a musical instrument.** Nolan suggested the lyre's sound to represent the pluck of Odysseus's bow; the lyre is played on the soundtrack by musicologist Rosa Fragorapti. One review puts it as treating the bowstring's snap "not merely as a sound effect, but as a central musical leitmotif". Audiences picked the cue out on their own: social media praised the sound that "triggers every time Odysseus plucked the bow".
- **The build is a Shepard tone.** Nolan: "a rhythmic pattern appears to accelerate continuously, creating an escalating sense of anxiety and tension". He developed the technique with Hans Zimmer on *Dunkirk*. The Shepard illusion stacks the same material in several octaves, fading the top out as a new bottom fades in, so it rises forever and never arrives.

**Why it works** (my analysis, not a quote):
1. **The absence.** The bed withholds a whole family of sound (anything plucked or string-like), so the ear keeps the slot open without knowing it.
2. **A build with no scheduled end.** A normal crescendo tells you when it will peak (the bar count). A Shepard build doesn't, so the anxiety has nowhere to go.
3. **The missing sound arrives exactly on the action.** The withheld timbre lands on the frame the bowstring moves. When a sound and an image land together, the brain fuses them into one event (film sound theory calls this *synchresis*, Michel Chion's term). The release is the string itself.
4. **Rarity.** It only happens when the bow comes out, so the first note of the build already means "something is about to happen".

**The game problem, and the answer.** A film can sync because the editor knows the frame. A game doesn't know when the player will let go. Music normally solves that by *quantising*: the game waits for the next beat or bar. That delays the player's action or its payoff, and **the user rejects that** (Q43: the player must never feel they lost agency). The Shepard build solves it, because it has no bar lines to wait for:
- the build runs, endlessly, while the player charges;
- the resolution fires on the exact frame of the player's release (no quantising);
- the music's grid then **restarts from that frame**, so everything after is in time with the player's hit, not the other way round.

**Game precedents:**
- *Metal Gear Rising: Revengeance* (PlatinumGames; composer Jamie Christopherson). PlatinumGames mixed his stems in Wwise and made sure "the lyrics would kick in at the height of the boss battles". The vocal of "Rules of Nature" is scripted to begin at the moment Raiden parries Metal Gear Ray. In the Jetstream Sam fight the vocal thins as the fight intensifies, to represent his thoughts "being overtaken by concentration". It's the closest game version of the bow: the song's biggest entry lands on the player's own action.
- **Vertical layering** (*Dead Space 2*): four stereo layers, one per level of fear, mixed live from game variables such as the distance to enemies.
- **Horizontal resequencing** (*Final Fantasy XV* bosses; Winifred Phillips, GDC 2021): sections are re-ordered on the fly, intensity rising as a boss nears its end.
- **Stingers:** short phrases played over the music for instant reactions, without breaking its flow.
- **Quantised input** (*Tetris Effect*): the player's inputs trigger samples on the beat. It's the opposite of what we want for Counters, but fine for small decoration.
- *Doom* (2016, Mick Gordon): the score is modular layers and loops combined on the fly; calm while exploring, a new phase as soon as you engage.
- From the GPT paper (kept): **don't beat-sync routine combat**, or it becomes a music video. Keep sync for phase changes, finishers, parry climaxes, boss entrances and Counters. **Silence is a weapon**: the music drops out before the biggest blow and returns after it.

**For Counterstance ("the bowstring"), proposed:**
- **The combat score** is procedural (js/music.js already has a synth orchestra and sequencer): a gong and drone bed, a taiko pulse, a low ostinato, and one **withheld voice**. The withheld voice is a struck or plucked low string (a koto or shamisen-like pluck, doubled by a bass string and a gong). Layers enter and leave with the fight's heat, on the score's own grid.
- **The Counter gather is the drawn bow.**
  - The withheld voice never plays in the bed.
  - While you hold E, a Shepard pulse and riser climb, accelerating with each tier. Each tier adds a layer, never a resolution.
  - The instant you let go, the string lands (pluck, bass string, gong, sub) on that exact frame, and the score restarts its bar from it.
- **The same idea smaller:** the finisher's held draw, the wheel's charge, the charged draw-cut (iai) at level 3, and a boss's last phase.
- **Never:** quantising a player action, cutting the player's control to play a cue, or syncing ordinary hits.

Sources: [Wikipedia, The Odyssey (soundtrack)](https://en.wikipedia.org/wiki/The_Odyssey_(soundtrack)) · [Classic FM](https://www.classicfm.com/discover-music/periods-genres/film-tv/ludwig-goransson-score-odyssey/) · [Variety](https://variety.com/2026/artisans/news/the-odyssey-ludwig-goransson-film-score-1236813153/) · [Charlie Parkin, "Texture Over Tradition"](https://www.charlieparkin.co.uk/post/g%C3%B6ransson-s-odyssey-texture-over-tradition) · [NME, Metal Gear Rising's composer](https://www.nme.com/features/gaming-features/metal-gear-rising-composer-talks-meme-resurgence-and-lyrical-boss-fights-3248193) · [Wikipedia, Music of MGR](https://en.wikipedia.org/wiki/Music_of_Metal_Gear_Rising:_Revengeance) · [Game Developer, horizontal resequencing (Phillips, GDC 2021)](https://www.gamedeveloper.com/audio/horizontal-resequencing-and-dynamic-transitions-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-) · [Wikipedia, Adaptive music](https://en.wikipedia.org/wiki/Adaptive_music) · [iZotope, the Shepard tone](https://www.izotope.com/en/learn/shepard-tone) · [Ensigame, Doom's adaptive score](https://ensigame.com/articles/gaming/secrets-of-dooms-music-mick-gordons-adaptive-soundtrack-and-its-impact-on-gameplay-2)

## Finishers that don't take the controller away (2026-09-28)

**Asked (Q41):** "varying finishers for all normal characters, and like Sifu, special finishers for significant characters, and somehow not take player agency away ... it must feel like the player's actions were the finisher, like a basic hit that automatically does a special something, or a counter that has a special variant when done to a certain boss if it kills him."

- **Sifu (Sloclap):** about 56 takedowns. They are short canned finishers that change with context: they use nearby items, furniture and architecture, so they rarely repeat. The motion capture was reworked by hand, about 80%, to match the hand-animated game.
- ***Doom Eternal*'s glory kills:** each demon has several, chosen by the **angle you approach from** and **where you aim** (a Hell Razer's right leg gives a leg sweep). "Death From Above" needs you to be in the air, above them.
- ***Doom: The Dark Ages* dropped fixed glory kills for exactly the user's reason.**
  - Long canned kills let the other stunned enemies recover mid-animation.
  - So id made "asynchronous" executions: quick melee finishers chosen by the enemy's type and size, the weapon, and the player's position. Several staggered enemies can be finished in quick succession.
  - Director Hugo Martin on the goal: "Leonidas at the Hot Gates — you really feel like him because you're flowing through enemies and are unstoppable."
- ***Metal Gear Rising*'s Zandatsu** (general knowledge, no source fetched): in Blade Mode the player aims the cut themselves. The kill is literally the player's input.

**For Counterstance, proposed:**
1. **The killing blow is the finisher.** Whatever move kills gets a kill version of itself, chosen by context: the move, the angle, your height, the enemy type, a wall or ledge nearby. A cut that kills from above is an overhead that splits; a sprint lunge that kills runs through them; the wheel's last hit on a killing grind throws the halves apart.
2. **Asynchronous and short** (Dark Ages): under ~0.4 s, never a camera cut, never a lockout. The world keeps running, and you can cancel into the next enemy.
3. **Significant characters get their own verb-specific ending.** A named enemy or boss has a special death for each thing that can kill it: parried to death (its signature counter-kill), a Counter, the wheel, a finisher. The player chose the verb, so the player "did" the finisher.
4. **Tone** (Q39): "maybe the characters kill everyone very softly cuz they are essentially their known people". The kill versions can be merciful: a clean cut and a catch, the body lowered rather than thrown. This depends on the story's tone pass.

Sources: [Game Rant, Sifu interview](https://gamerant.com/sifu-interview-sloclap-cultural-sensitivity-inspiration-brawler/) · [Point'n Think, Kevin Roger (Sifu's animation director)](https://www.pointnthink.fr/en/interview-kevin-roger-sifu/) · [DoomWiki, glory kill](https://doomwiki.org/wiki/Glory_kill) · [Fextralife, The Dark Ages has fewer glory kills](https://fextralife.com/doom-the-dark-ages-has-fewer-glory-kills/) · [Game Rant, The Dark Ages' parries and glory strikes](https://gamerant.com/doom-dark-ages-glory-kill-strike-parry-shield-combat-gameplay-good/) · [VideoGamer, glory strikes and executions](https://www.videogamer.com/guides/doom-the-dark-ages-glory-strikes-executions-explained-glory-kills/)

## Air combat (2026-09-28)

**Asked:** "normal air combat is still not researched and thought out, I really don't like the tumbling down basic left and right crisscross slashes." Earlier: "the character slowly hovering downwards doesn't feel very great", "player just keeps floating", and (2026-09-26) "I don't like how abruptly the air combos end by themselves into a slam". The wheel is "our answer to all air combat".

- ***Devil May Cry 5* (Dante):**
  - **Aerial Rave** is a fixed **four-hit** air combo that ends in a knockback; jump-cancelling extends it.
  - **Helm Breaker** is the slam from the air: in DMC5 it hits several times on the way down (the first hit only stuns), and it lands instantly with near-instant recovery.
  - **Enemy Step:** jump next to an enemy in the air and you kick off them. It cancels your current action and your falling speed, which is how a player stays up for a long time. Moves that keep the enemy close (Aerial Rave) widen the window to step.
- ***Bayonetta*** (the Aztez combat analysis): the air game "feels just as good as the ground game". What makes it remarkable is a way to cancel an air attack into jumping off an enemy's head: "a way to stay in the air forever once you've nailed the execution". It's accessible, with a hidden depth for skilled players.
- ***Kingdom Hearts II*:**
  - **Aerial Sweep** is a spinning jump at enemies directly above you from the ground (up to three hits).
  - **Aerial Spiral** is an air-dash to flying targets with spinning swipes. It's the same idea as our wheel.
  - **Aerial Finish** is a distinct air combo finisher.
- ***Attack on Titan 2* (Koei Tecmo), the ODM game:** lock on, pick the limb or the nape, anchor, boost, and press strike before you collide. **Damage depends on speed and distance.** An attack is a pass, not a hover.
- ***NieR: Automata* (Takahisa Taura, PlatinumGames):** "If pressing a button doesn't cause an immediate action, then the player will become frustrated." Basic attacks register within about ten frames (0.16 s). A "track enemy" flag turns the body toward the enemy in the early frames, but for a limited time so it doesn't look robotic.
- ***Marvel's Spider-Man* (Insomniac):** launch them, keep them up as long as you can (like DMC), then hold to send them plummeting. The slam knocks nearby enemies down too.

**What that says about ours:**
- The old string was two mirrored cuts alternating forever (air, air2), each giving a 3.6 m/s hop. That produces the "tumbling" left-right bob. Every reference instead has **distinct cuts with an ending** (Aerial Rave's 4 with a knockback, KH's finisher).
- In every reference, **staying up is earned by connecting or by stepping off enemies**, never by pressing attack at nothing. Whiffing falls.
- **Gap-closing is its own move** (Aerial Spiral; Helm Breaker going down; AoT's pass). That's the wheel.
- The ending shouldn't be a forced slam (the user's earlier note), but a knockback that the player can choose to chase.

**Built from this (air combat pass 3), in GDD 3.4:**
1. **A four-cut air string, each with its own shape:** a rising cut, a flat full-body turn, an overhead split, and a send-off thrust (they fly ~7 m, you flip back). Then it starts over. The body stays upright with the legs tucked: no tumbling.
2. **You hang by connecting:** a cut that lands holds you nearly still (gravity ×0.12, fading with the air budget); a miss falls at full gravity. No more hop per cut.
3. **The send-off earns another wheel,** so the natural rhythm is: wheel in → four cuts → send-off → wheel after them → kick → drop.
4. **Enemy Step:** jump beside an enemy in the air (within ~3 m) to kick off them: +9.5 m/s up, your double jump back, three cuts of the air budget back, the wheel back, and they're stunned for a beat. It's the skill route to staying up.
5. **The wheel** is the gap-closer: up at flyers from the ground, and at anything from the air (see GDD).

Sources: [DMC Wiki, Aerial Rave](https://devilmaycry.fandom.com/wiki/Aerial_Rave) · [Game Rant, DMC5 Dante combos](https://gamerant.com/devil-may-cry-5-best-dante-combos/) · [DMC Wiki, Jump Cancel / Enemy Step](https://devilmaycry.fandom.com/wiki/Jump_Cancel) · [Aztez, Combat Analysis: Bayonetta](https://aztez.com/blog/2012/02/08/combat-analysis-bayonetta/) · [KH Wiki, Aerial Sweep](https://www.khwiki.com/Aerial_Sweep) · [KH Wiki, Aerial Finish](https://www.khwiki.com/Aerial_Finish) · [KH Wiki, Air Spiral](https://www.khwiki.com/Air_Spiral) · [player.one, AoT combat guide](https://www.player.one/attack-titan-combat-guide-how-subjugate-titans-ease-553150) · [Koei Tecmo, AoT 2 system](https://www.koeitecmoamerica.com/attackontitan2/system.html) · [Game Developer, how Platinum tuned NieR: Automata](https://www.gamedeveloper.com/design/how-platinum-designed-and-tuned-i-nier-automata-i-to-feel-good) · [SUPERJUMP, Thinking like Spider-Man](https://medium.com/super-jump/thinking-like-spider-man-ac13fe7c2cc7)

## Openings, and building a world without exposition (2026-09-28)

**Asked:** "I need you to do research on what players enjoy more. I personally am the playable kinda guy." And: the montage "builds our characters, not the world, and I don't know how to build the world here ... NPC dialogue? Stray pieces of text? Dedicated cutscenes? ... it never feels like exposition."

**Playable vs cutscene, honestly:**
- I found **no public data** comparing retention for games that open playable versus with a cutscene.
- What exists points one way:
  - Tutorial completion is a leading indicator of retention. One analytics example: 25% day-30 retention for players who finished the tutorial, against 8% for those who skipped it.
  - First-session guidance says to get to core play in about 60 seconds and a "this is fun" moment in about 90.
  - A mobile study found that watching more story didn't by itself predict retention.
- The user's instinct (playable) matches all of it.

**Precedents for the user's opening (a life together as playable vignettes):**
- ***Florence*** (Ken Wong, Mountains; 2018 Apple Design Award) is almost exactly it.
  - A relationship from meeting to its end, told as short playable vignettes, each with its own tiny mechanic: scrubbing to brush teeth, dragging a rice cooker into a box to make room when he moves in, conversation as jigsaw pieces that get easier as they grow closer.
  - Wong's goal: "explore emotions not achieve goals".
- The montage-of-a-life form is also Pixar's *Up* ("Married Life"), which the user's arc resembles; the playable version is Florence.

**Building a world without exposition:**
- **"What Happened Here?"** (Harvey Smith and Matthias Worch, GDC 2010) is the standard talk.
  - The player **pulls** information and interprets it ("what happened here?"), instead of being told.
  - The tools: props, scripted events, texturing, lighting, composition, and **game systems reacting** to the world.
  - Smith: "It has to be possible to miss some things to make finding them meaningful."
- ***Hollow Knight*** (the user's dialogue model) layers it: short NPC dialogue that changes each time you meet them, item descriptions, lore tablets in the world. Nothing is required reading.
- ***Titanfall 2*:** one new mechanic per level, used at its peak, then retired. It's the pacing model for a short game.

**For Counterstance, proposed (in STORY.md):**
- the world comes through **their work**: what people bring to their repair shop, what's on the shelves, what they can't afford;
- through **the same NPCs aging across the montage** (Hollow Knight-style short lines that change each visit);
- through **the shop radio** (broadcasts that change year by year), posters, prices and the ticket fund;
- through **places**: each vignette in a different corner of Love Town, visibly declining over the years.
- Never a narrator, never a codex you must read.

Sources: [Game Developer, how vignettes inspired Florence](https://www.gamedeveloper.com/design/how-simple-mechanics-and-vignettes-inspired-i-florence-i-) · [Wikipedia, Florence](https://en.wikipedia.org/wiki/Florence_(video_game)) · [GamesBeat on Florence](https://gamesbeat.com/florence-uses-clever-interactions-to-create-a-relatable-mobile-game-about-romance/) · [GDC Vault, What Happened Here?](https://gdcvault.com/play/1012647/What-Happened-Here-Environmental) · [Nieman Storyboard, Harvey Smith](https://niemanstoryboard.org/2011/01/14/harvey-smith-on-environmental-storytelling-and-embedding-narrative/) · [Wikipedia, Hollow Knight](https://en.wikipedia.org/wiki/Hollow_Knight) · [Medium, Effect and Cause](https://medium.com/@CaseyEvans_/effect-cause-titanfall-2-masterclass-in-videogame-level-design-9ba31a0bf8a8) · [Game Developer, analysis of Effect and Cause](https://www.gamedeveloper.com/design/a-close-analysis-of-i-titanfall-2-s-i-level-effect-and-cause) · [Countly, retention metrics](https://countly.com/blog/player-retention-analytics-the-metrics-that-predict-long-term-game-success) · [ScienceDirect, storytelling in mobile games](https://www.sciencedirect.com/science/article/pii/S1875952125000746)

## The GPT research paper (the user's, 2026-09-28)

A ChatGPT study the user shared on animation, VFX and SFX feel ("Downloads/GPT Research.txt"). What I kept, what we already have, and what I dropped:

- **Kept, new:**
  - **Masayuki Kunihiro and Yuichi Terao** as references alongside Imai. Verified: for *Infinity Castle*, director Haruo Sotozaki says key frames went to the 3D team, who matched the 3D environments to the 2D animation before it came back for polish. Kunihiro animated Giyu's fight after his Mark appears.
    - The paper's "roughly 100 metres between drawings" and "80% of the fight" claims were **not** verified.
    - The lesson holds: the world conforms to the action, not the other way round.
  - **Terao's compositing view:** the biggest effects should change the world's **lighting**, not sit on top as sprites. Our lights-out parry already does this; the Counters should too.
  - **An explicit impact hierarchy:** light, medium, heavy, critical, narrative. Each tier gets set values for hit-stop, camera, deformation, audio priority and music ducking. We have most of it spread across the code; it should become one table.
  - **Delayed consequence:** a hit, then the target moves, then debris, then dust, then a distant object falls. Stylised animation loves cascades; real physics likes everything at once.
  - **Camera settle:** impulse → overshoot → damp → rest, never continuous noise. Sometimes no shake at all for something catastrophic.
  - ***Monster Hunter Wilds*:** Capcom cut hit-stop from *World*, players said it felt light, and Capcom put it back with extra impact SFX. Evidence that animation alone doesn't make weight.
  - **Music:** duck it on major strikes, and don't beat-sync routine hits (used above).
- **Already built:**
  - anticipation vs action contrast;
  - holds;
  - smears;
  - impact frames used as punctuation;
  - one-to-two-frame squash (the Imai pass);
  - layered hit audio;
  - silence before the biggest blows.
- **Dropped:** "stepped timing inside a 60/120 fps renderer" (animating on twos). The user answered Q42: "frame rate remains standard game. We aren't trying to make an anime here." It's now an optional setting, off.

Sources: [Deadline, Sotozaki interview](https://deadline.com/2025/12/demon-slayer-infinity-castle-director-interview-1236648170/) · [Gizmodo, how ufotable broke anime physics](https://gizmodo.com/demon-slayer-infinity-castle-anime-ufotable-trilogy-akaza-tanjiro-2000703501) · [Variety, Sotozaki](https://variety.com/2026/artisans/news/demon-slayer-infinity-castle-director-haruo-sotozaki-1236625206/)

## Upscaling on phones: MetalFX and the web (2026-09-28)

**Asked (Q49):** "if somehow we can leverage iPhone's metal upscaler that'd be awesome".
- **MetalFX isn't reachable from a web page.** Safari 26 (iOS 26, macOS Tahoe) ships WebGPU on by default, mapping closely onto Metal, but nothing I found exposes MetalFX upscaling to WebGPU or WebGL.
- **What works in a browser: AMD FSR 1** (EASU, an edge-adaptive Lanczos upscale, then RCAS sharpening). It's MIT-licensed, spatial-only and cheap (12 + 5 samples). It has WebGL ports (Shadertoy, Godot), and three.js ships an FSR1 node for its WebGPU renderer (TSL). pmndrs/upscaler ports FSR 2/3's temporal path to WebGPU.
- **Plan:**
  - render the 3D scene at a lower internal resolution on phones;
  - upscale with EASU and sharpen with RCAS in the post chain;
  - offer it as the "Upscaler" setting (off, FSR 1 plus a sharpness slider).
- A native iOS wrapper could use MetalFX later, if the game ships natively.

Sources: [DEV, WWDC 2025 WebGPU on Apple platforms](https://dev.to/arshtechpro/wwdc-2025-webgpu-on-apple-platforms-16pa) · [gpuweb implementation status](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status) · [Apple, MetalFX](https://developer.apple.com/documentation/metalfx) · [pmndrs/upscaler](https://github.com/pmndrs/upscaler) · [AMD FSR 1 demystified](https://jntesteves.github.io/shadesofnoice/graphics/shaders/upscaling/2021/09/11/amd-fsr-demystified.html)

## Arifumi Imai's action in Attack on Titan: an in-depth study (2026-09-27)

The user, 2026-09-27: hold "animated cuts done by Arifumi Imai in Attack on Titan" up as "our standard to visual, audio feel": "there's something so awe inducing, the sounds, the timing, the way the whole scene and background flows." Then: "I'm not satisfied with your research ... Please do an in depth research." This replaces the first, thin note.

### Who he is
- **Arifumi Imai (今井有文)** graduated from Musashino Art University.
  - He came up at **Production I.G** and is now freelance, with strong ties to **WIT STUDIO**.
  - He worked on Guilty Crown and Sengoku Basara before Attack on Titan. [Sakugabooru wiki](https://www.sakugabooru.com/wiki/show?title=arifumi_imai) · [XD interview](https://exp-d.com/interview/18653/)
- **Action animation director** of Attack on Titan seasons 1-3.
  - He co-conceived *how the ODM gear moves in animation* with director Tetsurō Araki, CG director Shūhei Yabuta and animator Yasuyuki Ebara.
  - He storyboarded and key-animated many of the set pieces himself. [AniList](https://anilist.co/staff/126915/Arifumi-Imai) · [Sakugabooru wiki](https://www.sakugabooru.com/wiki/show?title=arifumi_imai)
- **The first ODM ever animated is his:** the 2012 promotional video, Eren chasing the Titan that ate Thomas. [note: the line-art book launch talk](https://note.com/ynkl/n/n2ec12da1a797)
- **His signature sequences:**
  - **Levi vs Kenny's squad** (S3 ep. 2, "Pain"): he storyboarded the entire chase and then spent **about a month key-animating it alone**. [Sakuga Blog](https://blog.sakugabooru.com/2018/07/30/attack-on-titan-season-3-02-episode-39-production-highlights/)
  - **Levi vs the Beast Titan** (S3 ep. 54). [AnimeSenpai](https://www.animesenpai.net/renowned-attack-on-titan-animator-joins-jujutsu-kaisen-season-2-team/)
  - Eren vs the Colossal Titan (S3), in his line-art book. [Tokyo Otaku Mode](https://otakumode.com/shop/5d673ae3c9f2d0191bcb25c9/Attack-on-Titan-Omni-Directional-Mobility-Animation-Artbook-Arifumi-Imai-1)
  - Season 2's titan-slaying and transformation cuts as action animation director. [Sakuga Blog, S2 notes 3-4](https://blog.sakugabooru.com/2017/04/26/attack-on-titan-season-2-production-notes-3-4/)
- **Beyond Attack on Titan:**
  - One Punch Man's Saitama vs Boros (the opening and episodes 5, 8 and 12), where he emphasised "trails of energy and sonic booms";
  - Boruto: Naruto the Movie (Naruto and Sasuke vs Momoshiki);
  - Vinland Saga (Thorfinn vs Thorkell);
  - key animation on Jujutsu Kaisen season 2;
  - assistant director, episode direction and key animation on Ranking of Kings. [ANN](https://www.animenewsnetwork.com/encyclopedia/people.php?id=70938) · [AnimeSenpai](https://www.animesenpai.net/renowned-attack-on-titan-animator-joins-jujutsu-kaisen-season-2-team/) · [XD interview](https://exp-d.com/interview/18653/)
- **His standing:**
  - The Sakuga Blog: he "more or less defined the show's action", "essentially defined the visual vocabulary of this show's battles", and "without him, Attack on Titan definitely wouldn't be what it is".
  - Other animators "began looking up to him as the right way to handle the show's most frenetic sequences".
  - The producers had him **storyboard sequences ahead of the normal production flow** so the promotional footage for new seasons would be his. [Sakuga Blog: At Its WIT's End](https://blog.sakugabooru.com/2019/05/19/attack-on-titan-at-its-wits-end/)
  - WIT published two 400-page books of his ODM line art, "Omni-Directional Mobility", and a digital edition with his X-sheets. [E-SAKUGA](https://www.esakuga.net/en/press-release-en/anime-attackontitan-arifumiimai-e-sakuga-released/)

### How the ODM action is made
- **Hand-drawn bodies, a 3D world and a moving camera.**
  - The production named "how to visualize the spatial movement during ODM use" as **"the most important point"**.
  - The backgrounds and camera paths are 3DCG (MADBOX with Production I.G), and the characters are drawn by hand into them. [Japanese Wikipedia, production](https://ja.wikipedia.org/wiki/%E9%80%B2%E6%92%83%E3%81%AE%E5%B7%A8%E4%BA%BA_(%E3%82%A2%E3%83%8B%E3%83%A1))
  - Imai does the **composition and camera work himself**, drawing digitally in Adobe Animate (Flash).
  - The city therefore turns, recedes and rushes past in true perspective *around* a drawn body, which is the "whole scene and background flows" feeling. [ANN/AniList summaries](https://anilist.co/staff/126915/Arifumi-Imai)
- **The coexistence is brute-forced with speed.**
  - Of Levi vs Kenny: it "bruteforces the coexistence between 3D backgrounds and 2D animation by going fast enough that you won't pay much mind to questionable details but also **not so nimble that it's impossible to follow**".
  - It has "immersive dynamism with Levi **constantly sliding towards and away from the viewer**". [Sakuga Blog](https://blog.sakugabooru.com/2018/07/30/attack-on-titan-season-3-02-episode-39-production-highlights/)
- **Movement from the real world:**
  - The ODM movement is modelled on **parkour**. He spent whole days analysing parkour videos, and **went bungee jumping** to feel a human flying.
  - He studied **GoPro footage** for the first-person sense of velocity. [XD interview](https://exp-d.com/interview/18653/) · [Japanese Wikipedia](https://ja.wikipedia.org/wiki/%E9%80%B2%E6%92%83%E3%81%AE%E5%B7%A8%E4%BA%BA_(%E3%82%A2%E3%83%8B%E3%83%A1))
- **His visual tells** (Sakuga Blog, S2):
  - "the arcs left by the blades";
  - "striking impact frames";
  - "unmistakable bolts" on transformations;
  - effects prioritised "over everything else";
  - and "the attention put at the end of it, giving **just as much care as the landing and movement dying down**". [Sakuga Blog](https://blog.sakugabooru.com/2017/04/26/attack-on-titan-season-2-production-notes-3-4/)

### In his own words (XD interview, translated)
- **Speed says who someone is.** Levi moves faster than the frame can hold and **leaves the frame**, while ordinary soldiers stay centred. The power hierarchy is felt without a word of exposition.
- **Screen shake (画ブレ) is placed with precision.** Impacts and a giant's footfalls get it; used everywhere, it looks exaggerated.
- **Squash and stretch for one or two frames out of 24:** a crushed face at the impact, a stretch before the compression. "Unrealistic but visually impactful."
- **Motion blur over real drawings.** The eye blurs fast things, so he blurs them too, but the full drawing is still made underneath.
- **"Characters are alive."** Each body type moves in its own way, and emotion must come through even in action. The **whole body acts**: "hands are as expressive as faces: angry hands tense, sad hands droop."
- **Stillness is expression.** His formative influence is Takahata's *3000 Leagues in Search of Mother* (layouts by Miyazaki): a boy silently taking in his mother's departure, the camera slowly pushing in over ambient sound. "Emotion doesn't require constant motion."
- **3D gives "spatial conviction and depth".** The young generation's 3D foundations plus 2D final drawings widen what can be expressed.

[XD interview](https://exp-d.com/interview/18653/)

### Why it lands (the synthesis)
1. **The camera is a participant in real space.** It travels with the body through a solid, turning city. You always know where you are, how high, how fast, so the danger and the freedom are both real.
2. **Fast, but never illegible.** Every cut is tuned so the eye can follow the body even while the world smears. Awe needs comprehension.
3. **Real physics, stylised peaks.** Parkour and bungee-true momentum, then a 1-2 frame exaggeration at the hit: believable bodies make the impossible moments land.
4. **Motion is given its ending.** Landings, skids and the movement dying down get as much care as the strike, so there's weight and follow-through, not just speed.
5. **Speed is characterisation.** Who can outrun the camera, and who can't, tells you who matters.
6. **Precision over noise.** Shake, impact frames and blade arcs are placed on the beats that matter, which is why they hit.
7. **Contrast: stillness against motion.** The quiet push-in makes the storm read, and vice versa.
8. **One author per sequence.** He storyboarded and animated whole sequences himself, so the rhythm (burst, hang, fall, strike, settle) is one continuous musical line.
9. **The sound and score carry the flow** (a WIT/Sawano hallmark rather than an Imai credit): the gas hiss per burst, the wire's zip and bite, the blade's shing, the wind rising with speed, the score swelling under the flight.

### What it asks of Counterstance (the standard, made concrete)
- **Space you can read at speed:**
  - the camera moves *with* the body (position, roll, FOV and lag; never an auto-turn);
  - the city rushes visibly past (streaks, parallax, cloud decks);
  - the hero stays readable (rim light, the smear) however fast.
  - *Built:* big air, the speed dolly, streaks.
  - *Next:* a swing camera that lags along the grapple's tangent so the city turns around you; readable silhouettes at the top speeds.
- **Rhythm, not constant intensity:**
  - burst (gas and a whip smear), hang (the weightless beat), fall, strike (1-2 frames of extreme squash, an impact frame), settle (the landing given its own care).
  - *Built:* gas bursts, the hang after a swing, the spin cut, contact-frame hit-stop.
  - *Next:* a settle on every arrival (grapple landings skid, the cloth and hair settling after), and a 1-2 frame extreme squash on big hits.
- **Precision shake:**
  - shake only on impacts and heavy footfalls.
  - *To revisit:* the constant rumble during big air contradicts this; replace it with pulses on the beats (the vapour boom, cloud decks).
- **Speed as hierarchy:**
  - elite enemies and bosses visibly outrun ordinary ones, sometimes leaving the frame for a beat before striking;
  - the hero at full rush can leave the frame in cinematics and finishers.
- **Blade arcs that linger:** the smear holds its arc for a beat after a strike (the presentation pass's CI-15, not yet built).
- **Stillness:** every big moment gets a quiet push-in before it (the finisher's draw and the boss still already do; the story's scenes should).
- **Sound per beat:** hiss per burst, zip and bite per wire, shing per blade, wind with speed, and the score lifting under flight (on the menu: the adaptive score).

## The presentation pass (2026-09-27)

Five research sweeps behind the presentation pass (CHANGELOG 2026-09-27). The techniques that were built, with where they come from:

- **Hit-stop:**
  - **Hold the key pose.** Freeze the most extended silhouette, not the wind-up (Sakurai's hit-stop columns). [sourcegaming.info](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/)
  - **The victim holds longer than the attacker:** 2-4 extra frames of per-body freeze while the blade carries on (Guilty Gear, Capcom). [dustloop: GGST mechanics](https://www.dustloop.com/w/GGST/Mechanics) · [Sicienski on hit-stop](https://shane-sicienski.com/blog/blog-post-title-one-55pmn)
  - **The victim vibrates during the freeze:** horizontal on the ground, vertical in the air, decaying (Smash). [nintendowire: This Week in Sakurai](https://nintendowire.com/news/2022/12/12/this-week-in-sakurai-12-5-12-11-fine-tuning-hit-stop-and-cheating-the-system/)
  - **A punish reads as its own event:** colour and sound (SF6 Punish Counter, GGST Counter). [dustloop](https://www.dustloop.com/w/GGST/Mechanics)
- **Camera:**
  - **Rotation-first trauma shake,** clamped, with noise, not sine (Squirrel Eiserloh, GDC 2016 "Juicing Your Cameras With Math"). [archive.org transcript](https://archive.org/stream/GDC2016Eiserloh/GDC2016-Eiserloh_djvu.txt)
  - **A wall-run roll that anticipates and unwinds** (Titanfall 2). [Footnotes for the Future](https://www.footnotesforthefuture.com/words/wall-running-1/)
  - **FOV and dolly on speed events** (Spider-Man). [jbsiraudin: Spider-Man dolly](https://jbsiraudin.github.io/blog/spiderman-dolly)
  - **A canonical FOV for cinematic beats** (DOOM Eternal).
  - **Off-screen threat indicators** (God of War 2018, GDC). [Sheth, "Evolving Combat"](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- **Anime (ufotable, Arc System Works):**
  - **Held poses at 12-15 fps with strikes on ones** (Guilty Gear Xrd, FighterZ; Demon Slayer's visual grammar). [jbsiraudin: Demon Slayer visual grammar](https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar/)
  - **A long wind-up, a one-frame strike, a long hold, then a delayed kill** (Demon Slayer, Ghost of Tsushima standoffs). [NME on Ghost of Tsushima](https://www.nme.com/news/gaming-news/stances-parrying-and-combat-mechanics-in-ghost-of-tsushima-revealed-2694405)
  - **Sequenced contrast frames:** silhouette, then inverted, then a colour flash.
  - **A calligraphic kill stamp instead of floating words** (Sekiro's 忍殺).
  - **A grey-out with only the energy keeping its colour** (ZZZ Perfect Assist), which is the basis of the murk grade. [ZZZ wiki](https://zenless-zone-zero.fandom.com/wiki/Tutorial/Perfect_Assists_and_Assist_Follow-Ups)
- **Sound:**
  - **The four-layer hit grammar:** transient, body, tail, sweetener. [sfxengine](https://sfxengine.com/blog/impact-sound-effect)
  - **A synthesized tear for blades** (Ghost of Tsushima's sound team). [Bradley Meyer](https://bradleymeyer.com/wp-core/2022/09/10/test-3/)
  - **Sekiro's hierarchy:** the bright ring is only for deflects. [Medium: Sifu, Sekiro and the anatomy of a perfect parry](https://medium.com/@gatherer286/song-of-sword-and-fist-sifu-sekiro-and-the-anatomy-of-a-perfect-parry-2f9c4c26867a)
  - **Pitch as information:** ±cents and a combo ladder. [Game Developer](https://www.gamedeveloper.com/audio/the-power-of-pitch-shifting)
  - **Last-kill braams** (DOOM). [GDC Vault: DOOM behind the music](https://www.gdcvault.com/play/1024068/-DOOM-Behind-the)
  - **Missing-fundamental bass for small speakers.** [Wikipedia](https://en.wikipedia.org/wiki/Missing_fundamental)
  - **HDR loudness priority** (Frostbite, Wwise) is on the menu, not built. [Designing Sound](https://designingsound.org/2013/06/21/finding-your-way-with-high-dynamic-range-audio-in-wwise/)
- **Mobile:**
  - **Threat colour on the answering button:** parryable vs unparryable (ZZZ, Wuthering Waves). [Game8](https://game8.co/games/Zenless-Zone-Zero/archives/435747)
  - **Anti-ghost-touch gaps and big hit halos** (Wuthering Waves mobile patch). [Sportskeeda](https://www.sportskeeda.com/esports/wuthering-waves-addresses-ghost-touch-issues-mobile-controller-issues-custom-keybinding-features)
  - **Haptic vocabularies.** [web-haptics-polyfill](https://github.com/doublej/web-haptics-polyfill)
  - **Ready pops on filled meters** (Genshin) is on the menu.
- **Not built (listed in QUESTIONS as choices):**
  - one kill-beat director;
  - a full shot vocabulary for Counters;
  - an HDR mix bus and voice budget;
  - an adaptive score;
  - encounter valleys;
  - a phone quality tier and layout editor;
  - a diegetic story HUD;
  - light shafts and ink speckle;
  - God of War's Strike Assist;
  - ToTK's height marker.

## Pathfinder's grapple (Apex Legends)

- **Aim and range:** fires a hook at a surface. A crosshair dot turns blue when the target is in range. The maximum range is about 21 m.
- **Straight pull vs swing:** aim straight at a surface and you're pulled toward it. Aim to one side and you **swing** in that direction instead.
- **Letting go:** the rope snaps once the angle between the hook and the body passes 90°, and you keep your momentum. That's deliberate: it's what makes swinging work.
- **Jump timing:** jumping a split second after the hook attaches gives extra momentum. That's the "arc" the user described, versus a flat pull.
- **The slingshot:** hook the ground just ahead while jumping and tilting the camera up, and you're launched forward faster than a sprint, over low obstacles.
- **Cooldown:** its length grows with how far the grapple carried you, mostly horizontally. It stops growing when you slow back to sprint speed, or after 5 s.
- **What this means for us:** GDD 1.9. The open question is whether we copy the distance-based cooldown or keep our surface-reset charge.
- **A press always throws the hook** (2026-09-26, the user: "I wish the grapple shot like path finder, and if it failed then it simply returned"). Pathfinder's hook visibly flies and is reeled back in, and you're never left wondering whether the button worked. The sources don't say what a missed shot costs him, and his cooldown is now a flat 30 s in current patches. We keep our surface-reset charges (now two per trip through the air), and a miss costs nothing.

Sources: [Dexerto: the Pathfinder rework](https://www.dexerto.com/apex-legends/pathfinder-rework-apex-legends-grapple-hitbox-changes-explained-1445414/) · [Apex Legends Wiki (wiki.gg): Pathfinder](https://apexlegends.wiki.gg/wiki/Pathfinder/Mobile) · [TheGamer grapple guide](https://www.thegamer.com/apex-legends-pathfinder-grapple-guide/) · [Apex Legends Wiki: Pathfinder](https://apexlegends.fandom.com/wiki/Pathfinder#Grappling_Hook) · [Apex Movement Wiki: fundamental grapple tech](https://apexmovement.tech/wiki/tech/Legend%20Tech%3EPathfinder%3EFundamental%20Grapple%20Tech%3EBasic%20Grapple%20Tech%20page) · [esports.gg Pathfinder guide](https://esports.gg/news/apex-legends/pathfinder-guide/) · [Dexerto grapple tips](https://www.dexerto.com/apex-legends/best-tips-for-using-pathfinders-grapple-in-apex-legends-1417430/)

## Simplified control schemes: Street Fighter 6's Modern, Call of Duty: Mobile's Simple

- **SF6 Modern:**
  - Three attack buttons plus Assist, Drive Impact and Parry.
  - Specials on one button (plus a direction) instead of motion inputs.
  - Holding Assist and tapping an attack repeatedly plays a preset **Assist Combo** (an auto combo).
  - The price: a one-button special does 20% less damage, and you can't choose its strength.
  - Classic (full manual) stays available.
- **CoD Mobile:** Simple mode fires on its own when the crosshair is on an enemy; Advanced gives full manual control. Players trade precision for ease.
- **What this means for us** (GDD 7, touch):
  - A **Modern** scheme (seven buttons, an auto combo on held Attack, a context button, a tap-to-gather Counter, and the assists on).
  - A **Classic** scheme (every button, no help).
  - Each assist stays its own switch. Unlike SF6 we don't reduce damage, since this is about playing on glass, not a competitive handicap.

Sources: [TheGamer: SF6 control types](https://www.thegamer.com/street-fighter-6-complete-control-guide-classic-modern-dynamic/) · [EventHubs: SF6 Classic, Modern and Dynamic](https://www.eventhubs.com/news/2023/may/04/sf6-modern-dynamic-controls-guide/) · [SuperCombo: SF6 controls](https://wiki.supercombo.gg/w/Street_Fighter_6/Controls) · [Capcom: assist combos](https://www.streetfighter.com/6/column/detail/wtb004) · [Activision: CoD Mobile controls](https://blog.activision.com/call-of-duty/2019-10/Getting-a-Grip-on-the-Call-of-Duty-Mobile-Controls) · [EGO: CoD Mobile fire modes](https://www.egamersonline.com/call-of-duty-mobile-fire-mode-settings/)

## Cloud's moveset (Final Fantasy VII Rebirth)

- **Basic string:** five hits. The fourth, an upward slash, pops small enemies into the air.
- **Two modes, one button:**
  - **Operator mode:** mobile, aerial and ranged, with slightly less melee damage. Holding attack is a spinning slash that pulls in and damages enemies around him.
  - **Punisher mode:** stronger single-target attacks, and he automatically counters melee attacks while guarding. He moves slower and can't block ranged attacks. Holding attack is a heavy strike that sends him into Berserk.
- **Attacking after a dodge-roll** is a different combo: a ranged magic combo of energy blades at distant targets. *Holding* attack during it sends Cloud flying at the target for a mid-air thrust.
- **Lunging:** attacks close distance to the locked or soft-locked target.
- **What this means for us:** GDD 3.1–3.3. Context changes what attack does (after a dash, held from the start, held mid-combo). A Cloud-style mode switch is one candidate answer to "a heavy-attack button?".

Sources: [Final Fantasy Wiki: Cloud (Rebirth)](https://finalfantasy.fandom.com/wiki/Cloud_Strife_(VII_Rebirth_party_member)) · [Operator Mode](https://finalfantasy.fandom.com/wiki/Operator_Mode_(VII_Rebirth)) · [Punisher Mode](https://finalfantasy.fandom.com/wiki/Punisher_Mode_(VII_Rebirth)) · [Gamer Guides: Cloud combat](https://www.gamerguides.com/final-fantasy-vii-rebirth/guide/characters/cloud-strife/cloud-combat-guide) · [TheGamer: how to use Cloud](https://www.thegamer.com/final-fantasy-7-vii-rebirth-cloud-combat-battle-moveset-abilities-guide/)

## Impact without slowing time (for co-op)

- A study of action games found that **impact feel rests on three things together: hit-stop, sound coherence and camera control.** Leaving any one of them out weakens the whole.
- Developers note that freezing the world on every hit feels bad with many enemies. They save it for heavy hits, and some use a frame-skip instead of a full stop.
- **Monster Hunter** applies hit-stop to the hunter's own attack only, and monsters keep moving. Players complain when a monster keeps attacking through a long freeze.
- **What this means for us:** GDD 18.2.
  - Freeze **both** bodies in the exchange (you and the enemy you hit or parried) rather than only the attacker. That avoids Monster Hunter's "it hit me during my freeze" complaint.
  - Leave the rest of the world and your partner running.
  - Carry the rest with camera (punch-in, directional shake) and sound (a duck and a bass hit), the other two parts of the triad.

Sources: [Lin et al., "Features of impact feel" (2022)](https://faculty.washington.edu/zkwen/articles/lin22features.pdf) · [arXiv 2208.06155](https://arxiv.org/abs/2208.06155v1) · [itch.io developer discussion](https://itch.io/post/5731835) · [Steam: "Hitstop is annoying at times" (Monster Hunter Wilds)](https://steamcommunity.com/app/2246340/discussions/0/596268332586453585/)

## Doom Eternal's mission select (for chapter select)

- **Replay:** mission select replays any level at any time. Nothing is missable: collectibles can be found after the story.
- **Per mission:** it shows how many of each collectible you've found there. Each level holds 13–25.
- **Challenges:** from the third mission on, each level has three challenges, each unlocking a reward. Secret encounters and gates add to a per-mission counter that also pays out upgrades.
- **What this means for us:** GDD 11. Per-level records (longest streak, biggest Counter, highest landing), secrets found, and per-level challenges can feed the progression system (chapter 12).

Sources: [Attack of the Fanboy: mission select](https://attackofthefanboy.com/guides/doom-eternal-mission-select-how-to-replay-missions/) · [TechRaptor collectibles guide](https://techraptor.net/gaming/guides/doom-eternal-collectibles-guide) · [PowerPyx collectibles guide](https://www.powerpyx.com/doom-eternal-all-collectible-locations-guide/)

## Iansan's Thunderbolt Rush (Genshin Impact)

- Holding the sprint button switches her into **Thunderbolt Rush**: much higher movement speed and jumping power for a while.
- In the rush she makes **flying leaps off the terrain**, with their own animations, and can spend extra resource (Nightsoul points) to cross water or lava.
- **What this means for us:** GDD 1.3, the charged sprint. Tap Shift to sprint, hold it while sprinting to charge, let go to burst; stored parries (Weight) play the part Nightsoul points do, raising the sprint until the momentum breaks. The user offered a video of the charged sprint: frames can be pulled with ffmpeg for a closer look.

**Studied from the user's clips (2026-09-25, three screen recordings, pulled into frame sheets with ffmpeg).** What sells "breaking through a barrier of speed":
1. **The charge** (about a second): she keeps running while violet crackle climbs her body. There's no stopping to charge.
2. **The break:** a one-frame bright flash (she stays visible at its centre), a burst of energy around the body, and in one clip the ground erupting into shards. Heavy radial blur and lightning streaking off her.
3. **The cut:** the camera snaps far back, low to the ground and wide. She becomes small in frame with lightning trailing her, and the ground streams toward one vanishing point. This is what implies the extra speed.
4. **The run:** bounding strides, each one a leap with knees high, both feet off the ground between push-offs, hair streaming, and a puff and ring at every push-off.
- **What we built from it:** GDD 1.3 "How the charged sprint feels".

Sources: [Genshin Impact Wiki: Iansan](https://genshin-impact.fandom.com/wiki/Iansan) · [esports.gg: Iansan kit](https://esports.gg/news/genshin-impact/genshin-impact-iansan-kit-skills-and-more/) · [Prydwen: Iansan](https://www.prydwen.gg/genshin-impact/characters/iansan)

## Apex Legends' slide (for GDD 1.8)

The user asked for the slide to work exactly like Apex's. From the community movement wiki (hu/s = Source units; we convert at sprint 300 hu/s = 10.5 m/s, so 1 hu/s is about 0.035 m/s):
- **The slide has no timer.** It lasts until ground friction takes the speed away. On flat ground you always stop; a downward slope can cancel the friction out.
- **Entering:** a ground slide needs more than 200 hu/s of horizontal speed. From the air, the landing slides if you're crouched with 90 hu/s horizontal and 200 hu/s downward.
- **Slide boost:** +150 hu/s on the first frame, but only up to 400 hu/s, with a **2 s cooldown from the last time you entered a slide**.
- **Steering:** short inputs are almost ignored; held inputs steer very slightly and slow you; opposite inputs slow you drastically.
- Sliding drops you to the crouched collision height at once.
- **What this means for us:** GDD 1.8. The boost, the cap, the cooldown, the no-timer rule and the steering are taken as they are; friction is Source-style (proportional to speed). Crouch is a toggle, so a tap is enough and the slide stays armed through the air.

Sources: [Apex Movement Wiki: Fundamental Slide Tech](https://apexmovement.tech/wiki/tech/General_Tech%3EFundamentals%3ESlide%3EFundamental_Slide_Tech_Article) · [Apex Legends Wiki: Movement](https://apexlegends.fandom.com/wiki/Movement)

## Demon Slayer as the animation reference (for GDD 1.1 onwards)

The user set the direction on 2026-09-25: posing and animation should be extremely stylised samurai and katana work, cool rather than realistic, with Demon Slayer as the primary reference. The user offered to supply clips; the first gait pass (a lowered-blade walk, a one-handed run with the blade trailing, a two-handed *waki-gamae* charge) is a starting point to be checked against them.

## Fire Force's sound (the user's compilation, studied as spectrograms)

The user sent "Best Fire Force Sound Effects Compilation (Part 1)" as audio (176 s). I can't listen, so I read it with ffmpeg as spectrograms and waveforms. What the pictures show:
- **A sub bed that never lets up:** 20–400 Hz stays saturated through almost everything. Every hit sits on a rumble.
- **The drop-boom:** a big hit is a tone plunging from about 3 kHz to about 40 Hz in half a second (a falling "pew" turning into a boom), on a full-band burst. Then a rumble tail of six seconds or more, with the highs dying first.
- **The cut:** right before a slam there's 0.1–0.3 s of near silence, sometimes after a fade where the highs vanish first. Then everything, every band at once.
- **Shinra's jet:** a stack of harmonics (about 300, 450, 600, 900, 1100 and 1700 Hz) that slowly *rises* in pitch, over sub rumble and granular fire crackle.
- **Round 2** (the user: the dash and jet sounded wrong, and asked where the "loud deathly" opening sound and the explosions and speed sounds were):
  - **The deathly sound** (the opening clip, 5.4–18 s): a pulsing roar builds, then a very fast pitch dive (above 3 kHz to 60 Hz in 0.15 s). Then **a deep harmonic drone**: a buzz at about 60 Hz with its full ladder (60, 120, 180, 240, 300 Hz and up), steady and sinking slightly, under noise, for 2.6 s. Then a broadband burst, **0.2 s of total silence**, the loudest hit (a pitch dive from above 3 kHz to 40 Hz in 0.35 s), and a six-second tail of low rumble and thinning crackle.
  - **Explosions** (22.9 s): an instant full-band hit, then **a sub boom at 20–80 Hz that holds for about two seconds** with a fast flutter, while the highs close off above it.
  - **Speed** (19.3–21 s): evenly spaced tonal lines across the spectrum, the fingerprint of **a comb filter** (noise through a short feedback delay, a flanged jet). It isn't stacked saws. My first "jet" used saws at 150 Hz pitched *up*, which is why it read as harsh.
  - **The rule:** the silence cut comes *before* the hit, never after it.
- **What this means for us** (`js/audio.js`, the heavy toolkit; round 2 added `flange`, `explode` and `diveDrone`, and rebuilt `jet` on `flange`):
  - `chirp`: the drop-boom tone.
  - `tail`: the long rumble.
  - `crackle`: a scatter of fire cracks.
  - `jet`: rising distorted saw harmonics.
  - `swell`: a reverse riser cut dead at impact.
  - `slam`: all of them at once.
  - `hush`: the cut before the biggest hits (the rush break, charged jumps from tier 1, the dive).

## Hinokami Kagura (Demon Slayer season 3; the user's clip, dialogue removed)

The user shared this **as a study of their approach to animation, effects and sound, not as a build request** (their clarification, 2026-09-25). When a Counter like it is built, their picks are Demon Slayer's palette (crimson and magenta turning to sun gold) and **the ribbon becoming a dragon** (the strokes' trail shaped into serpentine curves with a stylised head). I read 28 s of video as frame sheets, and the sound as a spectrogram and waveform. The beats:
1. **Ignition (0–2 s):** a tiny figure in fog, and only the blade glows. Then it catches, in jagged crimson-magenta flame with a white core, licking up the blade in close-up.
2. **The world becomes fire (2–7 s):** the background is replaced by pillars of yellow-orange flame; he raises the blazing sword overhead. Whiteout.
3. **The breath (7.5–8.5 s):** a hard cut to near-dark, the hero tiny in the frame with only the blade lit. Then a giant sun-disc flash.
4. **The dance (9–16 s):** one razor-thin line of light across the whole frame (the cut). Then flowing flame ribbons tracing every stroke as he spins through cut after cut, debris bursting, the demon torn apart. The sound is a sustained, sub-heavy roar.
5. **The dragon (19.5 s onward):** a black band of total silence, then the impact. Then the strokes' trails hang in the air as a huge serpentine dragon of fire (S-curves, crimson into gold), over a long crackling tail.
- **Palette:** two fires, demon-slaying crimson and magenta, and sun yellow and orange.
- **Structure:** dark, then light, then dark, then flash, then continuous motion, then silence, then the frozen shape.
- **The approach it teaches** (what to apply everywhere):
  - Contrast before payoff: darkness and silence before light and sound.
  - The world is replaced by the effect: fire backdrops, ink frames.
  - Motion leaves shapes that persist: ribbons, trails.
  - Every beat has its own sound layer.
  - The biggest moment is framed as a still image to linger on.

## Fate/stay night: Heaven's Feel II, Saber Alter vs Rider (ufotable)

The user: "one of my favourite fight scenes and sfx work. Ideally this is what the game looks and feels like." I studied 154 s as frame sheets (1 fps, plus 4 fps on the peaks), a cut count, spectrograms and a waveform. (A steady tonal band at about 570 Hz runs under the whole clip. It's probably score or an extraction artifact, so I left it out.)

**Pace.** 359 cuts in 154 s: the mean shot is 0.42 s, and 275 shots are under half a second. A game can't cut like that; its equivalents are camera snaps, impact frames, colour flashes and hit-stops.

**The look:**
- **A dark baseline:** murky teal-green night, fog and rain, desaturated. The energy is the only real light, rim-lighting bodies red, magenta and electric blue.
- **Colour takes the frame:**
  - a single solid red frame;
  - a white frame with ink shards (an impact frame in colour);
  - whiteouts on the biggest clash;
  - the whole world flooding red or violet for a beat.
- **Energy as line:** jagged lightning (magenta, violet, blue), and crimson veins crawling across the ground *and across Saber Alter's armour and face*.
- **Motion as shape:** Rider's enormous hair and her chains whip across the frame as ribbons, and bodies smear into streaks. Debris hangs suspended; the ground erupts in chunks; shock domes.
- **Camera:**
  - extreme angles: upside-down, dutch tilts;
  - rotated about 90° while Rider runs up a cliff face;
  - whip pans that smear the frame;
  - extreme eye close-ups with ink speckle;
  - wide shots where the fighters are tiny against the dark.

**The sound** (the peaks at 22 s and 112 s, and the build around 33 s):
- **A storm bed under everything:** dense granular rain and wind noise across the whole spectrum.
- **The vacuum** (Fate's version of the cut): before the big hits, the lows *and* highs drop away for about 0.5–1 s, leaving a thin mid band hanging. Then the slam. It isn't full silence like Fire Force; the air is sucked out instead.
- **A ringing shimmer:** during tension, sustained metallic lines from 400 Hz to 4 kHz (a blade or energy singing) hold for seconds.
- **The heartbeat:** a low throb at about 120 and 280 Hz, pulsing about every 0.33 s under the build.
- **Power-up sweeps:** thin whistles rising through 3–4 kHz.
- **Dense transients:** clashes, and chain rattles as bright ticks at 6–10 kHz, packed tight.

**What it means for us** (candidates):
1. **Colour impact frames:** a solid red, white or violet frame with ink shards, alongside our paper-and-ink frame.
2. **The vacuum:** band-limit the master before the biggest hits, as a second kind of cut next to `hush`.
3. **A heartbeat and a shimmer** under every held charge: the rush coil, the charged jump, and later the Counter.
4. **Power-up sweeps** on tier-ups.
5. **Energy veins** crawling over the hero's body as charge and Weight build.
6. **Camera:**
   - a much stronger wall-run roll, toward Fate's 90°;
   - dutch angles on big moments;
   - a whip smear (a roll kick plus a directional blur) on dashes;
   - wide shots that make the hero tiny on the biggest moments.
7. **Longer motion ribbons** (scarf, hair, sword trail) at speed.
8. **A storm bed:** rain and wind that rise with the action.

## "Demon Slayer-Inspired Movement, Posing & FX Bible" (a ChatGPT study the user shared, 64 pages)

It's a generated reference, grounded mainly in JB Siraudin's breakdown "The visual design of Demon Slayer's combats" and in ufotable production interviews. It's useful: it's written as instructions a game can follow. The parts that matter to us, in brief:
- **Contrast is the core rule:** prepare long, strike short, recover long. The strongest moments are rare and short against visual quiet. (Our clips agree: Hinokami's dark before the light, Fate's teal murk before the colour.)
- **Superhuman speed is a different grammar, not a faster run.** Don't raise the cadence past a point. Lengthen displacement, cut the number of readable contacts, and move from a treadmill to discrete bursts: launch, stretched transit, one or two recontacts, arrival.
- **Charged dashes in four phases:**
  1. Compression: the body goes almost still.
  2. Launch: the sharpest spacing; debris *opposite* the vector; the camera lags a few frames as if outrun.
  3. Travel: deliberately under-described.
  4. Arrival: a crisp pose, braking, a dust crescent, cloth overshoot.
- **The environment is the speedometer:** directional dust cones rather than radial bursts, scrape decals that outlast the particles, ground streaks.
- **Camera:** encode force direction. Short *directional* impulses, very little rotation, quick decay; avoid random noise shake. Keep the action core near the centre. Use lag as a designed beat, then recover framing at once.
- **Secondary motion:** lead, lag, snap, settle, with each material damped differently. (Ours already staggers scarf, hair and tails.)
- **Feet and root must agree;** sliding feet cheapen everything. (Our gait model already locks cadence to the stance.)
- **Impact is layered:** body, contact, camera, world, aftermath, all on one force vector. The brightest frame lands on the exact contact frame.
- **Trails:** fast rise, fast decay; keep the torso and face clear.
- **Deflects** (for combat later): the defender barely moves, the attacker pays the recoil, and all feedback converges on one contact point.
- **Useful process:** a 60 fps timing table (a perfect deflect is 0–4 frames of prep, 1–2 frames of correction and 1 frame of contact; a charged dash is 12–24 frames of compression and 1–3 frames of launch), a 17-point diagnostic checklist, a per-animation work packet, and an intensity-tier ladder (0 locomotion to 5 finisher).

**Where it disagrees with the user, and the user wins:**
- It says to keep impact frames rare and one frame long, and to keep baseline locomotion quiet with a stable camera. The user asked for *more* ink frames, *longer*, and a fun camera on everything.
- We keep the user's taste, but take the document's *hierarchy*: the biggest moments must still be the most extreme, so the ladder keeps its top rungs clear.

## Excalibur: the top Counter's reference (Fate/stay night UBW; the user's clip, "Total Sound Re-Design")

The user: "this is what I had in my mind when I wrote down god counter". That's the top rung of the Counter ladder, formerly "God Slayer"; LORE.md retired the name, and the new one is open. I studied 52 s (a 60 fps source) as frame sheets, cut times, spectrograms and a waveform.

**Structure (the pacing is the lesson):**
- **Slow, then fast, then strobing, then stillness.** Only five cuts in the first 20 s, the cuts speeding up at 23–26 s, a strobe at 38–39 s (a flash every 2–3 frames), then long, still, silent shots to the end.
1. **The command (0–4 s):** a single order; a red flash floods the frame.
2. **The ignition (4–9 s):** close-ups of the grip and face; the blade kindles gold, lighting her from below.
3. **The pillar (9–13 s):** a column of gold light erupts from the ground where she stands, bigger than her by orders of magnitude.
4. **The gathering (13–18 s):** calm and dark. The blade is a colossal shaft of light pointing at the sky, and motes of gold rise *from the ground toward it*, like fireflies. This is the charge, and it's beautiful rather than violent.
5. **The target (18–21 s):** the enemy, huge, on magenta.
6. **The name (21–23 s):** she raises the sword overhead and shouts the name.
7. **The release (23–35 s):** the swing and a gold whiteout. The beam tears through the enemy in inverted, overexposed colour (negative magenta and white frames), fire, and the core destroyed.
8. **The star (35–43 s):** a thin horizontal line of light with a ring, red ribbons spiralling, then an **extreme wide shot of the whole city at night: a four-pointed star cross on the horizon with concentric rings expanding**.
9. **The quiet (43–52 s):** the rings dissipate, the star fades, night, black.

**The sound** (read off the spectrogram):
- **Before the charge:** the lows are sucked out (the vacuum) and small tonal chirps hang.
- **The charge:** the full band returns with **a sustained shimmering chord** (about 900, 1300, 1600, 2000 and 2800 Hz), the sword singing, for almost four seconds over rumble.
- **The pillar:** a pitch dive (from about 900 Hz to 200 Hz) drops into a throbbing roar (pulses about every 0.2 s).
- **The beam:** a huge **flanged roar**, a crossing diagonal lattice from 500 Hz to 6 kHz. It's a comb filter sweeping up and down at once (our `flange`, massively scaled), with a low throb.
- **Before the star:** the highs drain away and a thin, high sine whistle hangs alone. A hard cut to near-silence, then the star lands on **a sustained chord, not a boom**, shimmering.
- **The end:** everything fades, highs first, into silence.
- **Levels:** heavily compressed and sustained, with no single giant peak. The power is in *duration and density*; the dips before each escalation are the punctuation.

**What it means for the top Counter** (a concept only; nothing is built):
1. **Charge = gathering.** The world goes dark and still. Motes of light rise from the ground (and from every parry you've stored) toward the blade, and the blade grows into a pillar that dwarfs the hero. The sound is the singing chord over rumble, with the vacuum first.
2. **The name:** a held pose, the blade raised, the camera close on the face.
3. **The release:** a whiteout, inverted-colour frames, the beam (a flanged roar), and the strobe.
4. **The star:** the camera cuts to an extreme wide shot of the whole area. A four-pointed star cross with expanding rings marks where the beam landed, carried by the shimmering chord.
5. **The quiet:** the rings fade, silence, and the world back to night. The damage numbers land in that silence.

## Tanjiro's fall (Demon Slayer)

The user's reference for the dive: a long fall onto a demon, where the wind grows louder and louder until his surroundings and feet ignite from the speed. It's the model for GDD 1.5–1.6: sound that rises with speed, fire that appears past a threshold, and an impact that pays it all off.

## The two songs for the ending (the user's files, 2026-09-25)

Studied as spectrograms and loudness envelopes (0.1–2 s windows); tempo is estimated from onset autocorrelation. The files stay in the user's uploads, and nothing is in the repo or the build until the rights question is answered (QUESTIONS 27).

**"Absolute Rage"** (2:57.7), for the last Counter:
- **0:00.5:** it starts at full level. There's no intro: from the first beat it sits around −12 dB RMS. That's why it feels like "THE END": there's no ramp, the world is already over.
- **0:00–0:33:** the opening figure, four phrases of about 8 s, each topped with a bright figure around 2–3.5 kHz. This is where the cue, the shaking hands and the first charge sit.
- **0:33–1:28:** development at a steady level, about 136 BPM (a beat every 0.44 s, a bar every 1.76 s). Thunder cracks can land on the beat.
- **1:28–1:31:** a thinning (down to about −24 dB). A natural place for the black hole: a beat where something is taken out and put in.
- **1:31–2:00:** the last build.
- **2:00.4–2:01.2:** **the song's own pre-hit silence**: about 0.8 s, down to −29 dB. It's the Fire Force cut before the slam, already written into the music. **The instant move belongs here.**
- **2:01.3:** the loudest section starts (about −9 dB RMS, denser in every band), exactly where the strike should land.
- **2:01–2:50:** about 50 s at full force, enough for the top of the planet turning to dust. Then a short fall to silence at 2:54.

**"I'll never stop loving you"** (4:48.6), for the walk and the memories:
- **0:00–1:05:** piano alone, quiet (about −25 dB), about 74 BPM. At 0:28 a high repeating figure joins (around 2 kHz).
- **1:05:** strings and body enter (about −17 dB).
- **2:04.8–2:07.4:** a rise into the big section (about −12 dB).
- **3:04–3:18:** a softer passage, a breath.
- **3:20–4:25:** heavy accents about every 6–8 s (3:20, 3:28, 3:36, 3:42, 3:48, …). Memory cuts can land on them.
- **4:26–4:40:** the peak, the loudest of the song (about −7 dB).
- **4:42:** **it ends like a door closing**, falling 40 dB in about a second. That's the cut to the monster's reveal and the vow.
- **The handoff:** this song slams shut at 4:42, and "Absolute Rage" opens at full level with no intro. Played back to back, the silence between them is the reveal.
- **Key and harmony** (chroma analysis): "Absolute Rage" is in D minor at about 136 BPM, mostly i, v and VI with a borrowed major V. Its climax lifts through chromatic mediants. "I'll never stop loving you" is in A minor at about 74 BPM, circling i, VI and v.
- **No rights (2026-09-25),** so these are references only. The originals written to the same shape are in `js/music.js`:
  - **Vow:** a new melody and arrangement, in A minor at 74 BPM, with the section turns at 1:05, 2:06, 3:05, 3:21, 4:26 and 4:42.
  - **The End:** new melodies, in D minor at 136 BPM, full from the first beat. A thinning at 1:26, the build, the silence at 1:59.1, the hit at 2:00.0, and the lift a semitone up at 2:14.
- **As settled** (LORE 24): the sorrow song covers the walk, the reveal and the auto-parried barrage. Its end at 4:42 is the hard prompt to Counter, and the hold runs for the length of "Absolute Rage".
  - That gives the barrage's parries 3:20–4:25 of heavy accents to land on, and the 4:26 peak.
  - In "Absolute Rage", the cutscene beats map onto the song: the cue and the shaking in 0:00–0:33, the charge and thunder on the beat to 1:28, the black hole at the 1:28 thinning, the build to 2:00, the move in the 2:00.4 silence, and the strike on the 2:01.3 hit.

## Zenitsu's Thunderclap and Flash (Demon Slayer S1 ep 12 and ep 17; the user's clips and stills, 2026-09-25)

Studied as frame sheets (1 fps overviews, and 3–6 fps around the strikes) and loudness envelopes.

- **The pose (the user's stills):** folded almost flat over a deep front knee, the rear leg long behind, head down. The right hand is on the hilt at the left hip, the left thumb on the guard, the blade still in its scabbard laid back along the hip. Asleep, eyes closed. A breath of steam before the move.
- **Ep 12 (one strike), the rhythm:**
  - About 2 s on a tight close-up of the hand and guard, a glow flaring where the blade leaves the scabbard: the anticipation has something to look at.
  - A wide shot, then one white frame.
  - Dust bursting, lightning crawling along the floor under it.
  - The enemy, still: it hasn't registered. A shocked face, a cyan flash across the neck, another white frame.
  - Wide: a dead-straight horizontal line of light from where he was to past the enemy. The head falls, dust rolls out along the line, lightning crawls it for about 1.3 s.
  - Close on him, low, the blade going home: a gold four-point star at the guard (the click).
- **Ep 12, the sound:** near silence during the close-up (−25 to −32 dB). The strike jumps about 20 dB (−9 dB), a 0.3 s dip (the lull), then a second, longer roar as the cut lands (−7 dB for 2 s).
- **Ep 17 (six-fold):**
  - White ink frames of the face.
  - Lightning erupting out of the ground around him as he charges.
  - Each strike a straight line of light, with a four-point star at every corner of the zigzag.
  - A cut through the air, and a silhouette against the full moon.
- **What we took** (GDD 6.2):
  - The Release's gather stance, and Thunderclap's.
  - The glint and near-silence before; the white beat.
  - Straight lines with stars at the corners; lightning on the floor and rolling dust.
  - The lull, then the roar; the click and gold star.
  - For the god variant (the user's idea of Zenitsu going up and down with lightning), the moon silhouette.
