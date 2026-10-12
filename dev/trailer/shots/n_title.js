// The title (CS-202, approved): Earth, the pull back over the solar system to scale in 7755, the flight to Pluto. The whole page is
// taken each frame (its canvas and its HTML readouts).
window.SHOT = { pre: 0.2, dur: 46, hud: 'screen',
  setup() { console.log('title on', Title.on, document.getElementById('title3') && !document.getElementById('title3').hidden); Title.boot(); },
  log(k) { return k % 120 === 0 ? `${k} ${document.getElementById('title3') ? document.getElementById('title3').hidden : 'none'}` : null; } };
