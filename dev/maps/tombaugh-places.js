// Tombaugh's places, the one source for the town plan (tombaugh-2.html) and the shore's blockout (shore.html) (CS-030, CS-123,
// 2026-10-12). Metres; the Heart's block at the origin, x east (the plain, from the shore's edge at x ≈ 0), y north. A place's r is
// its dome. Proposals until the user settles them; the walking times are worked from these at 1.4 m/s (5 km/h, the domes' gravity).
window.TOMBAUGH_MAP = {
  shore: [[60, -4200], [10, -2600], [-60, -1500], [40, -700], [180, -200], [200, 250], [40, 700], [-40, 1600], [-20, 2600], [-80, 3600], [-30, 4600]],
  places: [
    { id: 'heart', name: 'The Heart', x: -100, y: 0, r: 330, what: 'the reactor on the biggest block at the shore; its radiators face the plain; the bay steams below it' },
    { id: 'works', name: 'The Outer Works', x: -100, y: 0, r: 620, ring: true, what: 'the plant\'s old shielding round the Heart: braces every two metres, where they salvaged as children' },
    { id: 'chapel', name: 'Chapel Square', x: -620, y: -180, r: 230, what: 'the old chapel at the Heart\'s feet: the Heart above the square, the wedding' },
    { id: 'ring', name: 'The Lower Ring', x: -100, y: 0, r: 1000, arc: [110, 250], loop: true, what: 'the ring street round the Heart: the market, the stalls, Hal\'s beat; closed into a loop over the steaming bay on a bridge (2026-10-12: "Yes"), a track for the rush' },
    { id: 'streets', name: 'The Long Streets', path: [[-700, -50], [-950, 250], [-1150, 480]], what: 'the neon streets from Chapel Square up to the Lanterns' },
    { id: 'club', name: 'The Club', x: -1240, y: 560, r: 210, what: 'in the Lanterns, the night quarter: motor-off dancing' },
    { id: 'home', name: 'Pod Row: home & the garage', x: -1900, y: 1850, r: 300, what: 'the cheap housing dome where they were born across one street; their garage is on it, between the two family homes' },
    { id: 'yard', name: 'The Scrapyard', x: -900, y: 3200, r: 380, what: 'where the strip dies: the stripped resorts, the crane, their sandbox (the Playground)' },
    { id: 'strip', name: 'The Old Honeymoon Strip', path: [[-40, 650], [-60, 1600], [-40, 2600], [-90, 3500]], live: 0.45, what: 'the glass promenade along the cliff\'s edge, every window on the white heart; alive at its south end, dead to the north (LOVE TOWN on its last sign)' },
    { id: 'hub', name: 'The Hub', x: -60, y: -950, r: 200, what: 'the gate line\'s terminal at the shore, south of the Heart: the crews leave for the gate from here' },
    { id: 'depot', name: 'The implant depot', x: -2900, y: -420, r: 160, what: 'the implant maker\'s Pluto depot on the port road: Rafe\'s work, where the key was sold' },
    { id: 'port', name: 'Tombaugh Spaceport', x: -5000, y: -500, r: 420, what: 'on the flat upland, bedrock and room to land; the old road in' },
    { id: 'line', name: 'The Quarantine Line', path: [[-1500, -1500], [-1100, -400], [-400, -500], [-250, -1300]], what: 'drawn later, round the south: the road to the Hub runs through it' },
  ],
  lowG: 'outside the domes, Pluto\'s own 0.063 g (2026-10-12: "Yes"): a movement mode for a few story beats on the ice',
  gate: { x: 40000, y: 0, r: 8000, raft: [30000, 22000], what: 'the gate, 40 km out on a raft of water-ice blocks, 16 km across, half built: humanity\'s door out' },
};
