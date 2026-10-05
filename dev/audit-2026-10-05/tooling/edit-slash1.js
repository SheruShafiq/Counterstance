// a trial edit: at the strike key, the blade 44° further forward (bY -84 → -40) and the body leaning in 10° more
const k = A.slash1.keys.find((k) => Math.abs(k.t - 0.14) < 1e-6); k.p.bY = d2r(-40); k.p.lean = d2r(26);
