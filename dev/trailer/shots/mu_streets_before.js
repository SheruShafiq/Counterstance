// The "before" of mu_streets.js (the music lane, 2026-11-07): the same take with the town bed and the street's bass patched back out, so the
// Long Streets play the rooftops' storm and nothing of the club, as on main before the music lane's two landings of 2026-11-07
window.MU = { before() {
  const A = Sound.Ambience, w0 = A.want; A.want = function () { const id = w0.call(this); return id === 'town' ? 'storm' : id; };
  if (typeof ClubMusic !== 'undefined') ClubMusic.street = () => {};
} };
// (a shot is a classic script tag: the take itself read and run in place)
{ const x = new XMLHttpRequest(); x.open('GET', '/dev/trailer/shots/mu_streets.js', false); x.send(); (0, eval)(x.responseText); }
