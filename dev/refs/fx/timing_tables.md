# FX timing tables

Frame budgets by move weight, then life spans and offsets per element type. All frames are at **60 fps** unless marked.
Conversions: 1 f = 16.7 ms · 6 f = 100 ms · 12 f = 200 ms. One animation drawing at 24 fps lasts 2.5 frames at 60 (twos = 5 f, threes = 7.5 f, fours = 10 f).

Marks: **SOURCED** (a named source gives the number) · **CONSENSUS** (3+ sources) · **INFERENCE** (ours: a starting value to test, built from the sourced rows and from what our two approved moves do). Source links are in [sources.md](sources.md); the key is given per row.

Honest summary first: **fighting games publish exact freeze and startup numbers; nobody we reached publishes life spans for dust, scorch, shockwaves or afterimages.** Those rows are INFERENCE, anchored to our approved charged jump and ultra sprint launch.

---

## 1. Move frame budgets from real games (SOURCED)

### 1a. Startup / active / recovery (Guilty Gear Strive, Sol Badguy; Dustloop, read)

Startup counts the first active frame (Dustloop glossary). That first active frame is our `contact` anchor.

| Weight | Move | Startup | Active | Recovery | Hit freeze |
|---|---|---|---|---|---|
| Light | 5P | 5 | 5 | 9 | not listed |
| Light | 2K | 6 | 3 | 11 | not listed |
| Medium | f.S | 10 | 2 | 13 | not listed |
| Medium | c.S | 7 | 6 | 10 | 16 on ground hit |
| Heavy | 5H | 11 | 4 | 20 | 20 |
| Heavy | 2H | 11 | 5 | 31 | 16 on ground hit |
| Heavy, slow | 6H | 9 | 3 | 43 | not listed |
| Charged | 5D / 5[D] | 20 / 28 | 3 | 26 | 16-20 / 45 on "raw hit" |

Pattern: light moves recover in about 2x their startup, heavy ones in 2-4x. The longer the commitment, the more room for a wind-up and a residue.

### 1b. Hit freeze (hitstop) by weight

| Source | Light | Medium | Heavy | Notes |
|---|---|---|---|---|
| Guilty Gear Xrd (Lin et al. 2022, citing the game) | 7 | - | ~10 | "freeze small taps ... to create rhythm and freeze more frames for a pumped attack" |
| Guilty Gear AC+R, attack level 1-5 (Dustloop) | 11 | 12-13 | 14-15 | counter hit adds +0/+2/+4/+8/+12 to the **victim only** |
| Guilty Gear Strive (Dustloop) | - | 16 | 20 | block and hit can freeze different amounts |
| Smash, a 15%-damage hit (SmashWiki) | Melee 8 · Brawl/Sm4 10 · Ultimate 15 | | | caps: 20 (Melee), 30 (Brawl onward) |
| Monster Hunter heavy hit (snippet only, unverified) | | | 9 @30fps (~18) / 13 / 15 | World's was called "way too hard" overseas; Wilds' beta cut it and players asked for it back |
| Informal game-jam blog (snippet, unverified, do not adopt) | 2-4 | 5-8 | 8-12 | boss slams 12-20; "past about 20 frames starts to feel like a bug" |

**Super / special freeze:** Strive Roman Cancel freezes 28-44 f, about 2-4x a normal hit freeze (Dustloop). DBFZ freezes the opponent "a whole second" during an ultimate charge (Lin et al.).

### 1c. Parry and deflect windows (input windows, not effect lengths)

| Game | Window | Source |
|---|---|---|
| Sekiro deflect | 12 f (0.2 s); shrinks to 4 or 0 f when spammed | Fextralife, read |
| SF3 Third Strike parry | 10 grounded · 5 anti-air · 7 air-to-air · 2 after a super freeze | Retro XP, read |
| Parry flash length | **no source found** in any game | - |

### 1d. Our current moves (from the cue logs, for comparison)

| Move | Anticipation | Freeze | Burst start | Peak held | Trail / residue seen |
|---|---|---|---|---|---|
| Dash | 1 f (seams on press) | none | contact +0 | star bright +0..+1 | seam streak to ~+14 |
| Air dash | 1 f | none | contact +0 | ring +0..+4 | afterimages +6..+14 |
| Charged jump (approved) | 80+ f of charge in 5 stage beats | 0.044 s ≈ 2.6 f | release +1 (real clock) | web at full +1..+5 | cools +8..+20, chips |
| Ultra launch (approved) | ~100 f charge with burns | 0.07 s ≈ 4.2 f | release +1 | web full +1..+4 | breaks up +5..+12, afterimages and ribbons +12..+40 |
| Tap jump | none logged | none | launch +0 | ~4 f | gone +8 |
| Heavy landing | none | none | contact +0 | web full +0..+4 | second beat +6, cools to +50 |
| Sprint stop | release +1..+5 | none | skid +6 | heel spark held +6..+18 | dust held +9..+27, erodes to +39 |

---

## 2. Recommended budgets by move weight (INFERENCE, start here and tune by eye)

Built from 1a-1c, the classical hold and smear numbers (section 3), and what the two approved moves do. Steps for our effects are in drawn frames at 60 ("step 2-3 f" for fast and medium dust, "4-5 f" for heavy clouds); "twos" in this file always means film drawings (5 f at 60). "Burst" is the frame the primary appears whole; offsets after it.

| Phase | Light (tap jump, stride, light land, light slash) | Medium (dash, air dash, double jump, plain slash, brake) | Heavy (heavy land, heavy slash, charged release short) | Ultimate (full charged jump, ultra launch, specials, parry success) |
|---|---|---|---|---|
| Wind-up visible | 0-3 f (one value step on press) | 1-6 f | 8-20 f | 40+ f in **stepped beats** (one beat per 6-10 f) |
| Impact / ink frame | none | none | optional: one 1 f ink frame, or on a heavy climax the 2 + 2 f pair | on climaxes (ultimate, parry success): the 2 + 2 f white-field / black-field pair, + 2 f dark settle on ultimates only (principles M7, M8); all under the flash budget, 3 a second (`FX.flashOK`, js/fx.js:181) |
| Hit freeze (hits only) | 2-5 f | 5-8 f | 8-12 f | 12-20 f; specials up to ~40 f as a "super freeze" |
| Primary at peak (held) | 1-2 f | 2-3 f | 3-5 f | 4-5 f (pure white capped at 5 f) |
| Primary breaking up / cooling | by +6..+10 | by +10..+16 | by +16..+25 | by +20..+40 |
| Secondaries start | +1 | +1..+2 | +2..+3 | +2..+5, one layer per frame |
| Layers on screen at once | 1-2 | at most 3 | 4-5 | 4-5 |
| Trail carries the motion | 4-8 f | 8-14 f | 10-20 f | 20-60 f (hands off from the burst) |
| Residue on the world | 0.3-0.5 s | 0.5-1 s | 2-4 s | 3-6 s |
| Camera | punch/kick tiny or none | kick 1-3 f | kick + small shake 6-12 f | kick + zoom + shake 10-20 f |

Ratio check from the sources: the peak sits inside the first quarter of each element's life (Riot, via VFX Apprentice), and freezes scale up gently (GG levels 1-5 span only 11-15 f; the big jumps are separate rules: counter hit, super).

---

## 3. Classical timing units (24 fps drawings, converted)

| Unit | 24 fps | 60 fps | Use | Source |
|---|---|---|---|---|
| Ones | 1 drawing/frame | 2.5 f per drawing (alternate 2 and 3) | very fast action, sharp accents, foreground explosions | Williams (via Animation Obsessive); Hashimoto (Full Frontal) |
| Twos | 12 drawings/s | 5 f per drawing | default for effects and debris | CONSENSUS (Williams, Thomas & Johnston, Imageworks "played on 2s") |
| Threes | 8 drawings/s | 7.5 f | heavy, slow, mainstream TV anime | ja.wikipedia; Kanada articles |
| Fours / sixes | 6 / 4 drawings/s | 10 / 15 f | weight, Kanada's held beats | Kozuma (Full Frontal) |
| Accent hold | 2-6 frames | 5-15 f | a held peak or punch pose | Kanada 6-frame hold; Graf 2-3 frame hidden frames |
| Smear | 1 frame (2 max) | 2-5 f | fast connection along the path | Wikipedia; canmom |
| Impact frame | 1 frame ("split second"); measured 1-2 frames, film climaxes longer (U02: 20) | 2.5-5 f | the contact, monochrome/inverted | Kanada (Animetudes); Neon, U01-U07 |
| Muzzle fire | "on 1s and takes up two frames" | ~5 f | a flash | Kanada (Animetudes) |
| Hard hit | 0 in-betweens | the pose arrives in one step | violence = pose gap | Thomas & Johnston (via Full Frontal) |

**Demon Slayer breakdown** (one shot analysis, Siraudin): characters on twos (12 fps; 5 f at 60), camera shake on 24 fps, strikes as a single-frame pose change between long preparation and long recovery.

---

## 4. Element life spans and offsets (INFERENCE unless marked)

Offsets are from the frame the move's primary appears ("burst +0"). "Peak" = when the element is at its largest/brightest. "Exit" = how it leaves.

| Element | Starts | Peak | Life | Exit | Curve | Notes / sources |
|---|---|---|---|---|---|---|
| White flash / key light | +0 | +0 | 1-3 f | snap down then ease | step, then ease-out | Leroy (Riot): hit frame "0.1s" = 6 f is the upper end. Brightest white reserved for this |
| Impact (ink) frame | -1 or +0 | - | 1 f on a heavy move; a 2 + 2 f white / black pair (+ 2 f dark settle on ultimates) on heavy, ultimate and parry climaxes | cut | step | Kanada; Neon U01-U07; principles B8, M7, M8; never a strobe; flash budget 3 a second (`FX.flashOK`, js/fx.js:181) |
| Primary floor light (cracks, star) | +0, drawn whole | +0..+1 | hold 1-5 f by weight (white capped at 5 f), cool 10-40 f | **cools in value** white → cool grey, then breaks into short pieces | value: ease-out; size: none | Riot: dissipation lower in value; our approved moves |
| Pressure ripple / shockwave | +1..+2 | its edge, at once | 8-12 f (heavy), 6-8 f (medium) | thins and dims outward, never a constant-weight ring | radius ease-out (fast then slow); width ease-in to 0 | Herrera: fast-then-slow expansion; Kozuma: "light getting dimmed out in all directions" |
| Sparks | +0..+1 | +0..+1 | 4-12 f each, staggered | shrink along velocity, value drops | speed ease-out (drag) + gravity | Kodeco / Unity: stretched billboards; impulse, no wind-up |
| Chips / debris | +2..+5 | launch frame | 15-40 f | fall (accelerate), bounce, settle, then cool | ease-in fall | Takashi Nakamura: debris on irregular 1s-4s holds |
| Hard toon dust | +1..+3 | +3..+8 (grows first) | 15-40 f by weight | **subdivides** into smaller shapes, rises/drifts, then thins | size ease-out, drift ease-out | Gilland (secondhand): "breaks down into smaller shapes rather than fades"; Pixar: power-law delays between puffs |
| Seam light on the body | press +0 | contact | hold to deep, drain 5-10 f | drains along the body (boots→hips or back) | ease-out | our approved moves |
| Eye / seam trail | +0..+1 | +1 | 6-12 f | tapers from the tail | ease-out | Riot: front of a moving shape brightest |
| Afterimages | +0, 2-4 f apart | first copy | 6-16 f each | copies fade in age order; spacing grows with speed | ease-out alpha | **no sourced spacing found**; forum example: one ghost per 10 f, alpha 0.8, -0.05/step (2D, snippet) |
| Speed ribbons / lines | while speed > threshold | - | while moving | collapse into the brake, never pop | gate on speed | Riot: motion blur reads as speed |
| Ground mark / scorch / dent | +0 (hidden under the flash) | - | 0.5 s (light) to 4 s (ultimate) | fade value then alpha, never pop | ease-in to 0 | Bungie: "never have pop on or off"; Unreal decal: start delay + duration |
| Camera kick | +0 | +0 | 3-8 f | ease-out return | ease-out | Dead Mage blog: shake fades in and out, scales with weight |
| Camera shake | +0 | +0..+2 | 6-20 f | decays | noise × decay (trauma model: unverified) | Lin et al.: one of the three strongest impact features |

### Layer offsets (the order that works)

| Order | Layer | Offset from burst | Source |
|---|---|---|---|
| 1 | flash / key light, primary drawn whole, sound | 0 | VFX Apprentice: "exactly at the same time" as damage; ITU: within half a frame |
| 2 | pressure front / shockwave | +1..+2 | our approved moves; INFERENCE |
| 3 | secondaries (dust, sparks, thrown matter), biggest first | +2..+5, one per frame | our approved moves cascade at +1, +2, +3, +4, +5 |
| 4 | trail takes over | from the end of the peak hold | ultra launch: web → afterimages → ribbons |
| 5 | exits | **staggered**: primary glow leaves first, small bright bits last | Leroy (Riot): "main glow first, then flare, then sparks, bokeh last" |

### Picture-sound windows (SOURCED)

| Window | Sound leads picture | Sound lags picture | Source |
|---|---|---|---|
| Detectable (TV) | 45 ms (2.7 f) | 125 ms (7.5 f) | ITU-R BT.1359-1 |
| Acceptable (TV) | 90 ms | 185 ms | ITU-R BT.1359-1 |
| Action sound (hammer) | 75 ms (4.5 f) | ~175-188 ms (~11 f) | Dixon & Spitz 1980 via Eg & Behne, Levitin |
| Target | within half a frame (±8 ms at 60 fps) | | ITU-R BT.1359-1 |

Rule of thumb for cue sheets: **picture never later than sound by more than 1 f at contact; sound never earlier than picture.**

## 5. MEASURED: what the references and our moves actually do (Neon, frame by frame)

From [measured/compare.md](measured/compare.md) and [measured/charts.md](measured/charts.md), all in frames at 60 fps (24 fps sources converted: one drawing = 2.5 f). Clip ids: D = the director's five references, R = other games, C = our own moves. Where a 24 fps number is given in drawings, the 60 fps value follows in brackets. Sections 1-4 above stay as the starting budgets; where this table disagrees with them, the line says so.

### 5a. Pure-white peak length (the brightest frames, not the whole life)

| Clip | Move | White peak | Note |
|---|---|---|---|
| D04 | Demon Slayer clash | 2 drawings (5 f) | then hands off to ink, then sparks |
| D05 | Demon Slayer breathing | 5 drawings (≈12 f) | a white **bar**, turns straight into flame |
| D06 | Demon Slayer ground blast | 1 drawing (2.5 f) white disc on black | then 6 drawings (15 f) black on white |
| D03 | Arcane clash (set aside) | 2 drawings (5 f) impact frame | then 9 drawings (22 f) dark pause |
| D08 | FF7R heavy cleave | thin line 32 f | a **line**, not an area; glare is soft |
| D12 | Control slam | 4 f crack flash | refraction carries the next 18 f |
| D13 | Doom dash | 0 f (no flash) | 16 f perimeter streaks |
| D14 | Doom detonation | 4 f peak (13 f total) | |
| R16 / R18 / R19 | NieR slash / Hi-Fi parry / Sifu parry | 3-4 f / 5 f / 4 f | |
| C01 | our dash | 5 f flash, then **17 f** flat lines | lines hold, then fade |
| C07 | our sprint stop | **18 f** white mass (+5..+22) | see the caveat in audit.md |
| C08 | our sprint 180 | **17 f** twin white blobs (+6..+22) | see the caveat in audit.md |

**Reading:** large white areas last 1-5 f; thin lines may stay white for 12-32 f. Section 4's "flash 1-3 f" holds for the area; add "a thin line may stay white longer".

### 5b. Layer offsets from contact

| Clip | Offsets (f) | Late world beat |
|---|---|---|
| D12 Control slam | 0, +1 (dome), +2 (sparks), +4 (props) | **+18** (dust) |
| D14 Doom detonation | 0, 0, **+5** (plume), +8 (embers, smoke) | - |
| D09 FF7 Rebirth slam | -12 (hang), -2 (plunge), 0, **+2**, +20 (vapour) | +20 |
| D08 FF7R cleave | 0, +4 (glare), +27 (sparks on freeze release) | +27 |
| D06 Demon Slayer blast | 0, +1, +2, +7, +15 (drawings → ×2.5 at 60) | - |
| D11 Control evade | 0, **+8** (glass) | - |
| R09 NieR slam | -5, 0, +6 (dust), +7, +10 | - |
| R03 / R04 air dashes | 0, 0, +3, +3 / -2, 0, +3 | - |
| **C01 our dash** | **0, 0, 0, 0** | none |
| **C02 our air dash** | 0, 0, +1, +1 | none |
| **C05 our double jump** | 0, 0, +1, +2 | none |
| **C04 our ultra launch (approved)** | +1, +4, +5 | dark wake +4..+14 |

**Reading:** offsets of 1-6 f between roles, often a late world beat at +18..+27 on heavy moves. Section 4's "+1..+5" stands; extend it to +6 and add the late beat for charged and heavy moves only.

### 5c. Hit freeze (hitstop)

| Clip | Freeze |
|---|---|
| R18 Hi-Fi Rush parry | 4 f |
| R16 NieR slash | 5 f |
| R03 Strive air burst | 6 f |
| R09 NieR slam | 6 f |
| R19 Sifu parry | 6-8 f |
| D15 Doom glory kill | 14 f grind hold |
| R17 Strive heavy slash | 15 f |
| **D08 FF7R heavy cleave** | **26 f (434 ms)**, above section 1b's heavy band |
| D04 / D05 Demon Slayer | 2 drawings (5 f) stepped hold |
| C03 our charged jump | Neon read 0 f; our log has a 2.6 f freeze on the real clock (unresolved; see audit.md) |
| C06 our heavy landing | 0 f |

### 5d. Effect life by move type

| Move type | Reference (clip) | Bright core | Residue | Ours (clip) |
|---|---|---|---|---|
| Ground dash / dodge | D07 FF7R 10 f dust only; D13 Doom 16 f, rest by +15; D11 Control glass >56 f | 0-5 f | 0-56 f | C01: 5 f flash, 17 f lines, **0 f** residue |
| Air dash / double jump | R03 6 f freeze; R04 2 f peak then 9 f stepped erosion | 0-2 f | short | C02, C05: linear expansion and alpha fade |
| Charge and release | D08 24 f bare wind-up; R06 6 f two-stage black-and-white impact frame | 2-6 f | 17-50 f | **C03 (approved)**: 88 f charge, 5 f dome, cracks 27 f |
| Heavy landing / slam | D12 4 f cracks, 18 f dome, >105 f dust; D09 22 f pillar, 64 f vapour | 1-6 f | 36-105 f | C06: 0 f lead, crack >41 f |
| Sprint launch | D10 Control 6 f wall hit, 18-48 f dust | 0-2 f | 18-48 f | **C04 (approved)**: 6 f blur and FOV kick, dark wake +4..+14 |
| Skid stop / 180 | R14, R15: **0 f** bloom on feet, dust only | 0 f | short | C07 18 f, C08 17 f white blobs |
| Sword slash / parry | D04 5 f; R16 3-4 f; R18 5 f | 2-5 f | sparks | (not built yet) |

### 5e. Dark pause and camera recovery

| Clip | Measure |
|---|---|
| D03 Arcane (set aside) | dark still pause 9 drawings (22 f) before the second shock |
| R06 GeoDraws | 6 f dark dip before the release |
| R07 ZZZ Miyabi | 9 f dark dome before the slash |
| D13 Doom dash | camera back at rest by +15 |
| D14 Doom detonation | shake settles by +14 |

### 5f. STUDENT marks (not frame counts)

From the VFX Apprentice student studies the director chose (`user_refs/`). Their units mix decimal seconds and seconds.frames, so they are marks, not frame counts. Neon's frame counts of the same clips are in § 5g; corrections to the students are listed there.

| Sheet | Element | Marks as written |
|---|---|---|
| sheet_week1 (Caitlyn) | charge particles | "Particle Life Time 0.37 ~ 0.03", emitter-age curve; 9 particles |
| sheet_week1 | charge rings | 0.33, 0.5, 0.53, 0.57, 0.6, held to 0.73 |
| sheet_week1 | impact circles | 1.03 "disappear", 1.07, 1.1; "particle burst 4, particle lifetime ~0.14?" |
| sheet_week1 | shield | "Shield life 1.73 to 1.93", "1.87~2.2 fade" |
| sheet_study_b (Jayce) | impact frames | "1.2 impact, 1.23 yellow, 1.25 blue, 1.3 yellow, 1.31 blue, 1.6 yellow, 1.66 blue, 2.00 dark, 2.01 back to normal" |
| sheet_study_b | dissipation | "2.06 change, 2.3 slow down, 3.33 gone" |
| sheet_study_a (Tengen) | cross glint | ".03 .1 .16 .26 .33 gone" |
| sheet_study_a | slash rings | ".4 .43 .46 .465 .6 … gone at .93", rise-hold-fall |
| sheet_study_a | ground hit | "1.06 .26 .36 .56 .6 .87 change" |

### 5g. MEASURED: the director's chosen clips (Neon, native frames; 60 fps = ×2.5)

From [measured/charts_user_refs.md](measured/charts_user_refs.md). U01 was counted on a 30 fps capture that plays the 24 fps film almost frame for frame; U02, U03, U05-U07 on native 24 / 23.976 fps sources.

| Clip | Element | Native frames | At 60 | Note |
|---|---|---|---|---|
| U01 Caitlyn | charge orbs | 19 f; each orb's life 11 f → 1 f | 38 f | slow-then-fast |
| U01 | pull-back before the shot | 1 f (#31) | 2 f | dim contraction |
| U01 | impact frames at the muzzle | 1 + 1 f (#32, #33) | 2 + 2 f | black void + white X, then starburst |
| U01 | impact circles | 5 f; ~75% of radius on the first frame | 10 f | fast-then-slow |
| U01 | quiet breather between hits | 24 f | 48 f | no light at all |
| U01 | second hit polarity pair | 1 + 1 f (#94, #95) | 2 + 2 f | white void → black/white |
| U02 Jayce | pre-impact flare | 3 f | 7.5 f | lightning back, thicker |
| U02 | impact-frame run | 20 f, phrased 1-1-1-1-6-1-8-1 | 50 f | film climax only |
| U02 | dark reset | 1 f (#64) | 2.5 f | then normal light next frame |
| U02 | change → slow down → gone | 3 f fast, then 25 f on twos (5 f at 60) | 7.5 + 62.5 f | |
| U03 Tengen | glint and ring | on twos (5 f at 60), then a 1 f leap of 2.5x and a 1 f empty frame | | the capture hid the twos |
| U03 | eye-flare | 8 f | 20 f | |
| U03 | all effects clear | 7 f | 17.5 f | dark hang before the next beat |
| U03 | blade smear | 2 f | 5 f | |
| U03 | rock spikes | 6 f on twos (5 f at 60) | 15 f | then debris |
| U04 Jinx | white blowout | 4 f | 10 f | |
| U04 | black reset | 1 f (#64) | 2.5 f | |
| U04 | ink-on-white shatter | 2 f | 5 f | |
| U05 Jayce cannon | ring, then white-field frame | 2 f (leaps ~2x) + 1 f | 5 + 2.5 f | repeated identically on the second shot |
| U05 | cut-out sphere | 16 f | 40 f | shrinks |
| U07 Viktor | black rim frame + void line frame | 1 + 1 f (#93, #94) | 2.5 + 2.5 f | monochrome already |

**Corrections to the students (MEASURED over STUDENT):** U01 is clean decimal seconds and matches, but missed two impact frames (#39 at 1.30 s, #55 at 1.83 s); U02 mixes decimal seconds and seconds.frames ("2.00 dark, 2.01 back to normal" = one frame apart, 0.042 s); U03's 29.97 fps capture hid the twos, ".465" is a typo for ~0.50 s, and the green marks drop a leading 1 (".87 change" = 1.87 s).

### 5h. MEASURED: our four moves re-charted per element (Neon, 60 fps)

| Clip | Element | Start | Peak | Hold | Change | Gone | Size curve | Exit |
|---|---|---|---|---|---|---|---|---|
| C03 charged jump (approved) | floor charge streaks | f-76 | +1..+2 | 2 f | **+4** fracture into crack web | +9 | slow-then-fast, then a cliff | fractures |
| C03 | refraction dome | 0 | +1..+2 | 2 f | +3 | +4 | fast-then-slow, ~65% radius by +1 | snaps out |
| C03 | floor cracks | +2 | +2..+5 | 4 f | +6 cools to etched lines | +28 | fast-then-slow | cools on the concrete |
| C04 ultra launch (approved) | zoom blur + FOV | 0 | 0..+2 | 3 f | +3 | +5 | fast-then-slow | focus locks |
| C04 | floor shockwave | 0 | +1..+2 | 2 f | **+3** halves, sweeps back | +12 | 10x in 1 f, swept tail | thins into needles |
| C04 | dark wake | **+4** | +6..+10 | 5 f | +11 detaches | +14 | fast-then-slow | pulls thin |
| C05 double jump (weak) | floor ring | 0 / visible +1 | +2 | 1 f | none | +5 | **even, ~24 px a frame** (127, 151, 180, 198 px) | bare linear fade |
| C05 | cyan ribbons over torso | 0 | +2..+5 | 4 f | none | +11 | even | linear fade, over her silhouette |
| C07 sprint stop (weak; brightness predates 9d603f5a) | skid mound | +5 | +8 and again +18 | **16 f plateau** | +22 (9 f after speed 0 at +12) | +22 | flat | glow switches off |
| C07 | forward friction needles | +5 | **+21** (widest, 9 f after the halt) | - | none | +24 | slow-then-fast, backwards | linear fade |

**Reading:** both approved moves peak for 2 f and change shape at +3..+4 (beat 4 of principles M8); both weak moves hold flat or grow evenly and fade.
