Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.3);
const out = []; for (const [s, tr] of [[81, 'club'], [2, undefined], [11, undefined]]) { const W = castTownsfolk(s, { trade: tr }); const q = Cast.person('townsfolk', Player.x + 4, Player.z + 4, Math.PI, { seed: s, trade: tr }); q.draw();
  out.push({ s, tr, top: W.top, legs: W.legs, hat: W.hat, hair: W.hair, carry: W.carry, bag: W.bag, scarf: W.scarf, collar: W.collar, beard: W.beard, implant: W.implant, fem: W.fem, age: W.age, build: W.build, scale: +W.scale.toFixed(2), umb: W.umbrella, verts: q.fig.verts }); q.fig.dispose(); }
return out;
