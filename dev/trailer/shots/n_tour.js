// Look-dev: Tombaugh's places (js/campaign.js TOMBAUGH), one still each from the hero's start, and one high.
const ids = ['chapel', 'approach', 'club', 'home', 'yard', 'ring', 'works', 'strip', 'port', 'line']; let cur = -1;
window.SHOT = { pre: 0.2, dur: ids.length * 1.0, hud: 'none', stills: ids.flatMap((_, i) => [i * 60 + 25, i * 60 + 55]),
  setup() { Player.setHero('vee', true); },
  each(k, t) { const i = Math.floor(Math.max(0, t) / 1.0); if (i !== cur && i < ids.length) { cur = i; Campaign.explore = true; Campaign.start({ v: 1, place: ids[i], stage: 0, clock: 87300, explore: true, serial: 1 }); __run(0.1); }
    const P = Player, u = (Math.max(0, t) % 1.0); if (u > 0.5) Cam.cine = { pos: new THREE.Vector3(P.x + 14, P.y + 16, P.z + 22), look: new THREE.Vector3(P.x, P.y, P.z - 20), k: 60, fovAdd: 4 }; else Cam.cine = null; },
};
