// which of the baby's changes tears Clyde's suit: each variation's skin bounding box and the count of its vertices far out of the body
const out = [];
for (const bk of [1, 0.9, 0.8]) { KID_AGES.baby.bk = bk; const k = new Kid('clyde', 'baby'); for (let i = 0; i < 5; i++) k.update(1 / 30); const m = k.fig.skin.mesh, p = m.geometry.attributes.position; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; out.push({ bk, w: +(b.max.x - b.min.x).toFixed(3), d: +(b.max.z - b.min.z).toFixed(3), h: +(b.max.y - b.min.y).toFixed(3) }); k.dispose(); }
KID_AGES.baby.bk = 1; return out;
