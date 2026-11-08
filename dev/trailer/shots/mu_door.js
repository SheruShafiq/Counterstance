// The music lane's door (2026-11-08, the card's first item): the step at the club's doors measured. The Long Streets' last stretch into
// the club's vestibule and on through its doors onto the floor, walked as dev/scenarios/seam-walk.js walks it (the club built ahead, the
// camera turned toward the next point on the connector's way, W held); its cue log each half second: the place, ClubMusic's part, the
// street's k
let way = null, k = 0, place = null;
window.SHOT = { pre: 1.0, dur: 20, hud: 'full', notes: false,
  setup() {
    try { Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => false }); } catch (e) { /* as it is */ }
    Player.setHero('vee', true); Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 87000, explore: false, serial: 0 }); __run(0.3); Game.banner = null;
    for (const e of Enemies.list) e.alive = false;
    const P = Player; P.x = 0; P.z = -232; P.y = 0; P.yaw = Math.PI; Cam.yaw = 0; __run(1);
    let pre = 0; while (!(Streamer.ready && Streamer.ready.def.id === 'club') && pre++ < 600) __run(1 / 60);
    way = [[0, -249], ...TownArt.seamA.path.slice(1)]; place = Campaign.place;
  },
  each(k_, t) { const P = Player;
    if (Campaign.place !== place) { place = Campaign.place; way = [...TownArt.seamB.path, [0, 36]]; }
    while (k < way.length - 1 && Math.hypot(way[k][0] - P.x, way[k][1] - P.z) < 0.35) k++;
    const [tx, tz] = way[k], camF = Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), want = Math.atan2(tx - P.x, tz - P.z); Cam.yaw += Math.atan2(Math.sin(want - camF), Math.cos(want - camF)) * 0.5;
    press('KeyW'); },
  log(f) { const c = typeof ClubMusic !== 'undefined' && ClubMusic.clock ? ClubMusic.clock() : {}, st = typeof StoryMusic !== 'undefined' && StoryMusic.street ? StoryMusic.street : {};
    return f % 30 === 0 ? `${((f - 60) / 60).toFixed(1)}s place=${Campaign.place} z=${Player.z.toFixed(1)} music=${c.playing} part=${c.part} street=${st.on ? st.k.toFixed(2) : '-'}` : null; },
};
