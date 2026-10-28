# Prompts for image generation

For GPT's image generator (2026-10-01, the user: "we can totally have GPT visualise a bunch of things for us ... if you can write down prompts to pass it on"). Environments and places in 1-12: the heroes' look is the user's own redesign (CS-006), so characters appear there only as small, generic silhouettes. The cast's reference sheets (13-25, CS-191) are the exception: the story's people and the enemy kinds, in the format of the heroes' sheets the user made, so the cast can be built from sheets the way the heroes were (docs/guide/models-from-sheets.md).

**Paste this style block in front of every prompt:**

> Style: pitch-black night on Pluto, the sky always dark with the Sun as a single bright star. True black shadows made for an OLED screen. The only light comes from tiny, very bright amber, orange and flame-coloured highlights, plus cold neon shop signs. High contrast, cinematic, grounded sci-fi. Poor, repaired, salvaged surfaces: an old honeymoon colony gone shabby. No text unless asked. Wide aspect ratio.

**One tip:** image generators are bad at labels. For the map, ask for the picture without text, then ask for a separate legend, or number the places and write the legend yourself.

## 1. The town, top-down map

> A top-down map of a small domed colony town on a vast, flat, heart-shaped plain of pale nitrogen ice on Pluto. The town is built in rough concentric rings around one enormous glowing reactor at its exact centre: a black-hole power plant, a squat dark cylinder with a burning amber core visible through vents, the brightest thing for kilometres. Directly beside the reactor, a small old chapel with a tall bell tower covered in antennas, on a square. Around them, the inner ring: dense apartment blocks, a market street, a nightclub with a neon entrance. The middle ring: workshops and garages, a scrapyard at the edge. The outer ring: a spaceport with landing pads, a fenced industrial depot. On one side, outside the town, a dead resort strip: abandoned hotel towers, frozen heart-shaped pools. Far off at the edge of the plain, a colossal unfinished ring-shaped structure under scaffolding (the gate). Long, straight streets radiating from the centre. Night, amber lights only. Number each place with a small circled number, no other text.

Legend to use: 1 the Heart (reactor) · 2 the chapel and square · 3 the club (lower ring) · 4 the market street · 5 Clyde and Vee's home · 6 the garage on Fourth · 7 the Playground (scrapyard) · 8 the square of the street fight · 9 the reactor's outer works (tunnels) · 10 the old honeymoon strip · 11 the spaceport · 12 the implant maker's depot · 13 the gate under construction · 14 the road to the hub.

## 2. The Heart and the chapel square

> Low angle, from the cobbled square of a small poor colony town: an old stone chapel with a bell tower bristling with mismatched antennas, and behind it, filling the sky, the town's reactor: a black-hole power plant like a giant dark drum ringed with heavy braces every few metres, an intense amber light leaking through its seams and vents onto the wet stone. Lit chapel windows. A few people walking in coats. Celebrated, almost religious: strings of small lights hung from the reactor's fence like a festival.

## 3. The walk to the club

> A long, empty neon street at night in a poor colony town on Pluto. Shop signs are the only light: cold blue, pink and white neon, flickering. Far down the street, the bass-heavy glow of a nightclub entrance. Over the rooftops, the amber glow of the town's reactor. Puddles reflecting neon. Two tiny figures walking side by side in the distance.

## 4. The club

> Inside a packed underground nightclub, mid-dance: a crowd moving freely, haze, strobes in white and deep red, a bar along one wall lit amber. In the crowd, a few people's eyes glow a faint, wrong blue. Moody, beautiful, on the edge of becoming a horror scene.

## 5. The garage

> A tiny repair shop in a poor colony town: shelves packed with repaired electronics, neural implants in trays, salvaged parts, a workbench with a diagnostic cable, a glass jar labelled "OFF THIS ROCK" half full of coins and paper. Warm amber work lights, black shadows. Through the window, the reactor's glow.

## 6. The Playground (their sandbox)

> A scrapyard on the edge of town turned into a testing ground: half-built rigs, burn marks on the ground, target dummies made from scrap, a hand-painted sign reading "IF IT EXPLODES IT'S NOT FOR SALE". Floodlights, sparks, black sky with one bright star.

## 7. The reactor's outer works

> Service tunnels inside the outer shielding of a black-hole reactor: curved metal walls, heavy braces every two metres, warm amber light bleeding through seams, old scorch marks where salvage crews once cut. Humming, warm, claustrophobic, beautiful.

## 8. The old honeymoon strip

> A dead honeymoon resort strip on a frozen plain: abandoned hotel towers with dark windows, frozen heart-shaped pools, a huge faded sign reading "LOVE TOWN" with half its letters dead. Snow-like frost, black sky, the reactor's amber glow on the horizon behind.

## 9. The grounded spaceport

> A departure lounge in a small spaceport under quarantine: rows of empty seats, departure boards all reading "SUSPENDED", one man sitting alone with a bag at his feet and two printed tickets in his hands. Cold fluorescent light, the dark landing pads outside.

## 10. The gate

> From far across a flat ice plain at night: a colossal ring-shaped structure under construction, half-built, wrapped in scaffolding and cranes, tiny work lights along it, a thick cable running back toward a distant town lit amber. Awe and scale.

## 11. The title shot

> The whole solar system from very far away: the Sun bright at the centre, Earth shining with visible structures and a thin bright line connecting it to the Sun, then Mars and Jupiter, and at the far edge, tiny and barely in frame, Neptune and Pluto. Deep black space.

## 12. After

> The same distant view of Pluto: half of the dwarf planet is gone, a ragged, glowing crater where its northern half used to be, a cloud of dust and debris spreading slowly into black space.

# Reference sheets for the cast (CS-191, 2026-10-28)

The heroes were built from three sheets the user made in GPT for each of them (2026-10-18): a **body sheet** (front, profile and back,
full length on a round black pedestal, a dark studio backdrop: dev/refs/bodies/2026-10-18_user_*_body_front-side-back.jpg), a **head
sheet** (four busts on pedestals: front, three-quarter, profile, back: dev/refs/heads/2026-10-18_user_*_face_sheet.jpg) and **detail
sheets** (labelled panels on white paper: the head in six views and from above and below, then the neck, the chest, the shoulder cap,
the arms, the waist, the material and the contour line: dev/refs/bodies/2026-10-18_user_*_head_and_upper_body_detail.webp and
*_lower_body_detail.webp). The prompts below ask for the same three sheets per person, so the cast can be built the way the heroes'
approved bodies and heads were.

**How to use them:** attach the hero's matching sheet to the chat as the format to copy (Clyde's for the men, Vee's for Noor), paste
the cast style block, then the prompt. One sheet per message. If a sheet comes back with a realistic human face, a starfield skin or
horns, say so and ask again: those three are the usual misses.

**Paste this cast style block in front of every prompt from 13 on:**

> Style: a character reference sheet in exactly the layout and lighting of the attached sheet. The figure is a stylised human of the
> same world as the attached hero, built on the same smooth sculpted body: a near-black matte surface, shaded in deep charcoal, with a
> crisp, thin warm-white contour line all the way round the silhouette and along the main folds, like a rim light drawn as a line. NOT
> the hero's starfield skin: no stars, no sparkles, the surface plain dark. No horns. The clothes are the same smooth near-black
> surface, read only by their shapes, their hems and the contour line: they are shadows in the shapes of their clothes. Colour only as
> one or two tiny lit accents, named in the prompt. The head is of the same family as the hero's: a smooth sculpted head, a nose ridge
> and brow in the surface, no drawn mouth, no nostrils, no realistic skin, no hair strands (hair or a cap only as a smooth shape); the
> eyes two narrow almond shapes, dim pale grey, not glowing. Neutral standing pose, arms slightly away from the body, feet apart, so
> every limb's outline is clear. No text except the panel labels the layout uses. Grounded sci-fi: a poor colony town on Pluto in the
> far future, workwear and cheap gear, not samurai, not fantasy.

The people are from Storyboard.md ("People") and js/cast.js (CS-191's builders, HQ's gates FB-1082 to FB-1085). The kinds are
HQ's casting of the game's five common enemy kinds (js/enemies.js) as Tombaugh's colonists (FB-1082: "dock crews, reactor security,
clubgoers, crane crews, police"): each kind keeps how it fights, its weapon becomes a tool its job would carry. The pairing is HQ's
proposal for the cast's lane to confirm or change before it builds a kind.

## 13. Hal, body sheet

> Hal, a security officer at the town's black-hole reactor, a regular at a small repair shop. A big, heavy man in his forties: broader
> than the attached hero through the chest, the neck, the upper arms and the thighs, a thick trunk, but the same tapers (the knee
> narrower than the thigh, the wrist and ankle close to the hero's): a strong worker, not a bodybuilder and not fat. His security
> jacket: from a soft rolled collar to mid-thigh, open at the front below the chest, the skirt hanging loose; one small amber band
> round the left upper sleeve, the station's mark, the only colour on him. Loose cargo trousers to heavy boots. On his right wrist, a
> chunky mechanical servo brace with one tiny amber light. Front, profile and back, full length, on a round black pedestal.

## 14. Hal, head sheet

> Hal's head, four busts on pedestals: front, three-quarter, profile, back. A broad square jaw, a thick neck straight into heavy
> trapezius, a low heavy brow, close-cropped hair as one smooth shape tight to the skull. A tired, kind face, read only in the shape.
> The jacket's rolled collar at the base of the neck.

## 15. Hal, detail sheet

> A detail sheet for Hal, labelled panels on white paper, the layout of the attached sheet: the head in six views; the rolled collar
> front and side; the jacket's open front and how its skirt hangs from the hips (front, side, back); the amber sleeve band; the wrist
> servo brace from four sides, its one light; the hands, open and closed in a fist; the cargo trousers' pockets and how they break over
> the boots; the boots; the contour line on the jacket's edge.

## 16. The priest, body sheet

> The priest of the town's old chapel, who married the young couple. A slight, upright man of uncertain age, narrower than the
> attached hero through the shoulders and arms. Plain church robes: one closed robe from a simple collar to the ankle, wide sleeves,
> the robe flaring a little at the hem; soft shoes just showing. His hands clasped loosely in front of him. Nothing ornamental: no
> jewellery, no symbols, no lit accent at all; the plainest figure in town. Front, profile and back, full length, on a round black
> pedestal.

## 17. The priest, head sheet

> The priest's head, four busts on pedestals: front, three-quarter, profile, back. Bald, the skull smooth and a little long; a longer,
> narrower jaw than the hero's; a calm, attentive face, read only in the shape. The robe's simple collar at the base of the neck.

## 18. The priest, detail sheet

> A detail sheet for the priest, labelled panels on white paper, the layout of the attached sheet: the head in six views; the collar
> front and side; the robe's sleeves, hanging and with the arms raised; the clasped hands; the robe's hem in front, side and back, and
> how it moves in a step; the shoes; the contour line along the robe's long folds.

## 19. Old Tobias, body sheet

> Old Tobias, a retired dock worker with a cheap neural implant. Shorter than the attached hero and thick through the middle, a little
> stooped, the shoulders rounded forward, the head carried low: a big frame gone soft with age. A zipped work jacket to the hips, plain
> work trousers, worn boots, a flat cap. Behind his right ear, a small cheap implant with one tiny dim amber light, the only colour on
> him. Hands loose at his sides. Front, profile and back, full length, on a round black pedestal.

## 20. Old Tobias, head sheet

> Old Tobias's head, four busts on pedestals: front, three-quarter, profile, back, the flat cap on. A broad, heavy, lined face read
> only in its planes (heavy brows, a big nose ridge, jowls), the neck short and forward. The cheap implant behind the right ear,
> small, with its tiny light, clear in the profile and back views.

## 21. Noor, body sheet

> Noor, a courier who rides the town with two small delivery drones. A young woman on the attached heroine's body (slight, quick, the
> same build). A cropped jacket to the waist, sleeves to the wrist; close-fitting dark leggings; light running shoes. A courier's bag
> at her left hip on a strap across her chest, a compact helmet clipped to the bag, its visor's edge one thin line of pale cyan light,
> the only colour on her. Front, profile and back, full length, on a round black pedestal. Beside her on the pedestal's edge, at the
> height of her shoulder, her two delivery drones hovering: small, round-bodied, four rotors each, one cyan light each.

## 22. Noor, head sheet and drones

> Noor's head, four busts on pedestals: front, three-quarter, profile, back. A young, narrow face of the attached heroine's family,
> read only in the shape; her hair pulled back tight into one short tail, as one smooth shape. Then a second row: one of her delivery
> drones in front, side, top and underneath views, with the cargo clip under its body.

## 23. Rafe, body sheet

> Rafe, a technician at the implant maker's local depot, a friend of the couple, a father. An ordinary man of the attached hero's
> build, slighter in the shoulders, a tired slouch. The depot's work jacket, zipped to the collar, to the hips, a small rectangular
> badge on the left chest lit pale teal, the only colour on him; plain trousers; work shoes. A canvas bag over his right shoulder, its
> strap across his chest, the bag at his left hip. Front, profile and back, full length, on a round black pedestal.

## 24. Rafe, head sheet

> Rafe's head, four busts on pedestals: front, three-quarter, profile, back. A plain, gentle, forgettable face read only in the shape,
> short hair as one smooth shape, the jacket's zipped collar at the base of the neck. Tired, holding something in.

**Detail sheets for Old Tobias, Noor and Rafe:** as 15, Hal's, with each one's own panels: Tobias's cap, implant, stooped
shoulders and zipped jacket; Noor's cropped jacket, bag, helmet and visor, strap, shoes; Rafe's collar, badge, bag and strap, and how
the bag pulls the jacket on one shoulder.

## 25. The kinds: one sheet each

For each kind: the body sheet (front, profile and back, full length on a pedestal), then a head sheet if the body sheet's head reads
too small. The taken's eyes are the one change from the cast style block: **the eyes glow a cold, wrong ice blue**. Paste the cast
style block, then "Every figure here is one of the taken: their eyes glow a cold ice blue." and the kind's line.

> **Dock crew** (in the game the common swordsman: steady, guarded, one long blade). A dock worker of the attached hero's build: a
> padded work vest over a long-sleeved top, a high collar, work gloves, heavy trousers tucked into boots; a long cargo-cutting bar held
> like a sword, the length of an arm and a half. One small orange hazard stripe on the vest's back, the only colour besides the eyes.

> **Police** (in the game the gunner: keeps distance, shoots). A colony police officer of the attached hero's build: a fitted armoured
> jacket with shoulder plates, a peaked cap, a utility belt, boots; a compact rifle held across the body. One small pale-white light on
> the cap's badge.

> **Reactor security** (in the game the brute: heavy, slow, every blow a heavy one; Hal is one of them). Hal's build and his security
> jacket (attach Hal's sheet if you have it), heavier still, a padded vest under the open jacket, gloved fists, no weapon. The amber
> sleeve band.

> **Clubgoers** (in the game the dancer: very fast, two short blades, a mask). A young clubgoer of the attached heroine's build:
> going-out clothes (a short fitted jacket, wide trousers or a short skirt over leggings, light shoes), a smooth half-mask over the eyes
> from the club, two short blades. One thin pink neon line on the jacket's edge.

> **Crane crew** (in the game the caster: hangs in the air and attacks from above). A crane rigger of the attached hero's build, slight:
> a close-fitting work suit, a climbing harness with a compact thruster pack at the back (two small vents glowing orange), a ring-shaped
> sensor collar round the neck, a rigging hook on a line. Show the figure standing and, in a fourth panel, hanging in the harness in the
> air.

Last, once the sheets are in: **a lineup**, to check the scale. "The attached sheets' people standing side by side on one long black
pedestal, front view, the same lighting: [the two heroes from their sheets], Hal, the priest, Old Tobias, Noor, Rafe, and one of each
kind. Their heights and builds as each sheet shows them."
