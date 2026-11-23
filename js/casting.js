'use strict';
// ── casting: who a place's people are, as a room (the user, 2026-11-23, of the club's dancers: "improve their models") ──
// A townsperson is a seed (castTownsfolk: a body, an age, a build, and what they wear by their trade's dice). Dice alone cast a room badly:
// the club's twelve came out nine men, three of them old, five in the same visor and five with a backpack on the dance floor. A room is
// cast instead: the place says who comes there (ages, how many women, what they wear and never wear), the seeds give the bodies, and each
// person is picked to stand apart from those already picked, by what reads at 2-8 m on a dark figure against a pale floor: the head's
// outline first (a ponytail, a bun, an afro, a crest, a cap, a hood), then the top's and the legs' (a crop top, a long coat, a skirt or a
// dress, wide trousers), then height and build. Any place can cast its people so: Casting.room(place, n) -> castOpts for each (seed, trade,
// wear), the same people every time; the first k of a room of n are themselves a cast room (a phone's eight are the twelve's first eight).
const CASTING_ROOMS = {
  // the club (MOTOR / OFF, the old crawler depot): young Tombaugh out on a Saturday, men and women evenly, dressed to dance in the heat
  // under the dome: no packs, cases or scarves on the floor, a hat or a hood now and then, never on everyone
  club: {
    trade: 'club', fem: 0.5, seed0: 80,
    ages: { young: 3, adult: 2.2, middle: 0.35 }, // (no one old on the floor: the heat and the hour)
    top: { F: [['crop', 2.4], ['tee', 1.2], ['jacket', 1.6], ['longcoat', 1.1], ['hoodie', 0.8], ['coat', 0.5]], M: [['tee', 2.2], ['jacket', 2], ['longcoat', 1.1], ['hoodie', 1.2], ['coat', 0.6], ['vest', 0.5]] },
    legs: { F: [['skirt', 1.5], ['dress', 1.4], ['wide', 0.6], ['trousers', 1.8]], M: [['trousers', 2.6], ['wide', 0.7], ['cargo', 0.6]] }, // (wide: a flare to the floor, an accent, not the room)
    hair: { F: [['long', 2], ['tail', 2], ['bun', 1.6], ['topknot', 1.2], ['bob', 1.4], ['afro', 1.2], ['volume', 0.8], ['undercut', 0.8], ['crop', 0.5]],
      M: [['crop', 1.4], ['buzz', 1.2], ['quiff', 1.4], ['swept', 1], ['afro', 1], ['mohawk', 0.8], ['undercut', 1], ['long', 0.6], ['bun', 0.6], [null, 0.4]] },
    hat: [[null, 9], ['cap', 0.8], ['phones', 0.6], ['visor', 0.5], ['band', 0.4], ['hood', 0.6]], // (one each at most: a hat is the room's accent, not its uniform)
    bag: [[null, 9], ['hip', 0.6]],
    most: { cap: 1, phones: 1, visor: 1, band: 1, hood: 1, hip: 1, mohawk: 1, vest: 1, cargo: 1, afro: 2, wide: 2 }, // (what more of reads as a uniform)
  },
};
const CASTING_HEAD = { afro: 'big', volume: 'big', mohawk: 'crest', long: 'long', tail: 'tail', bun: 'bun', topknot: 'knot', bob: 'bob', buzz: 'bare', null: 'bare', crop: 'short', quiff: 'short', swept: 'short', undercut: 'short' };
const Casting = {
  cache: new Map(),
  // the room's people: [{ seed, trade, wear }] for n of them (cached; a room is the same people every time)
  room(place, n) { const k = place + '|' + n; if (!this.cache.has(k)) this.cache.set(k, this.cast(CASTING_ROOMS[place], n)); return this.cache.get(k); },
  // a candidate's look from the room's wardrobe (its own dice): the fields castTownsfolk's o.wear lays over the seed's
  dress(R, W, r) {
    const P = (list) => castPickW(r, list), s = W.fem ? 'F' : 'M', top = P(R.top[s]);
    let legs = P(R.legs[s]), hair = P(R.hair[s]), hat = P(R.hat); const bag = P(R.bag);
    const hood = hat === 'hood'; if (hood) hat = null;
    const wear = { top: hood ? 'hoodie' : top, hoodUp: hood, hat, bag, carry: null, umbrella: false, smoke: false, scarf: false, gloves: false, brim: false, pom: false };
    if (hat && !['long', 'tail', 'bun', 'crop', 'buzz', 'quiff', null].includes(hair)) hair = W.fem ? 'tail' : 'crop'; // (what fits under a hat)
    wear.hair = hair === 'tail' || hair === 'bun' || hair === 'topknot' ? 'tied' : hair; wear.tail = hair === 'tail'; wear.topknot = hair === 'topknot' && !hat;
    if (legs === 'dress') { legs = 'skirt'; wear.top = wear.top === 'longcoat' || wear.top === 'coat' ? 'tee' : wear.top; wear.cLeg = W.cTop; wear.skirtLen = 0.75 + r() * 0.45; } // (a dress: the skirt in the top's cloth)
    else if (legs === 'skirt') wear.skirtLen = 0.5 + r() * 0.5;
    if (wear.top === 'longcoat' && legs === 'skirt') legs = 'trousers'; // (a long coat hides a skirt's outline: castTownsfolk draws one or the other)
    wear.legs = legs; if (wear.top === 'jacket' || wear.top === 'longcoat') wear.open = r() < 0.7;
    return { wear, sig: { head: hood ? 'hood' : hat === 'cap' ? 'cap' : CASTING_HEAD[hair], hat: hat || '', top: wear.top === 'coat' ? 'longcoat' : wear.top, legs: legs === 'skirt' ? (wear.cLeg ? 'dress' : 'skirt') : legs, fem: W.fem, fam: W.fam, h: W.scale, keys: [hat, hood && 'hood', bag, hair, wear.top, legs] } };
  },
  // how far apart two people read in silhouette: the head first, then the clothes' outline, then the body
  apart(a, b) { return (a.head !== b.head ? 2.2 : 0) + (a.top !== b.top ? 1 : 0) + (a.legs !== b.legs ? 1 : 0) + (a.fem !== b.fem ? 0.4 : 0) + (a.fam !== b.fam ? 0.5 : 0) + Math.min(1, Math.abs(a.h - b.h) * 8) + (a.hat && a.hat === b.hat ? -2 : 0); },
  cast(R, n) {
    const pool = [], ages = R.ages;
    for (let i = 0; i < n * 8; i++) { // (the seeds: the place's own numbers, so a room never shares its people with another)
      const seed = Cast.local(R.seed0 + i, R.trade), W = castTownsfolk(seed, { trade: R.trade }); if (!ages[W.age]) continue;
      const r = castRng(seed * 7 + 4409); for (let k = 0; k < 3; k++) pool.push({ seed, W, w: ages[W.age], ...this.dress(R, W, r) }); }
    const out = [], used = new Map(), women = Math.round(n * R.fem);
    while (out.length < n && pool.length) {
      const f = out.filter((p) => p.sig.fem).length, needF = women - f, left = n - out.length;
      let best = null, bs = -1e9;
      for (const c of pool) {
        if (out.some((p) => p.seed === c.seed) || c.sig.keys.some((k) => k && R.most[k] && (used.get(k) || 0) >= R.most[k])) continue;
        if ((c.sig.fem && needF <= 0) || (!c.sig.fem && left - 1 < needF)) continue; // (the room's women and men, alternating as it fills)
        let near = 1e9, sum = 0; for (const p of out) { const d = this.apart(c.sig, p.sig); near = Math.min(near, d); sum += d; }
        const s = (out.length ? near * 10 + sum / out.length : 0) + Math.log(c.w) + (out.length % 2 === 0 ? (c.sig.fem ? 0.3 : 0) : (c.sig.fem ? 0 : 0.3));
        if (s > bs) { bs = s; best = c; } }
      if (!best) break; out.push(best); for (const k of best.sig.keys) if (k) used.set(k, (used.get(k) || 0) + 1); }
    return out.map((p) => ({ seed: p.seed, trade: R.trade, wear: p.wear }));
  },
};
