// ─── Counterstance · routes: an address straight into a mode ─────────────────────────────────────────────────────────────────
// The user, 2026-10-13: "maybe we should make use of routing? Like counterstance/playground counterstance/story etc? Skip around
// faster??". In the hash, not the path: the Mac and iPhone shells (CS-204) load the game from a file, where /playground doesn't exist.
//   #playground/3   a station (1-10)          #arcade/20      a run from that wave        #town/yard   a district (none: the list)
//   #story          a new campaign, from the prologue           #continue       the last checkpoint      #settings
//   #cycle/3        the cycle's flight from its third leg (localhost)
// Any of them takes /vee or /clyde (#arcade/20/clyde). A route goes past the intro and the title, silent, and doesn't mark the intro
// seen (a first visit still gets it later). The address follows you (once a second): a reload puts you back, it can always be copied.
// An invite link (?room=) comes first; #viewer and #dev stay theirs. The agents' profile (util.js AGENT) goes straight to the menu.
'use strict';

const Route = {
  MODES: ['playground', 'arcade', 'town', 'story', 'continue', 'settings', 'cycle'],
  wrote: null,
  parse(h) {
    const p = String(h || '').replace(/^#\/?/, '').toLowerCase().split('/').filter(Boolean); if (!p.length || !this.MODES.includes(p[0])) return null;
    const r = { mode: p[0], hero: null, n: null, id: null };
    for (const x of p.slice(1)) { if (x === 'vee' || x === 'clyde') r.hero = x; else if (/^\d+$/.test(x)) r.n = +x; else r.id = x; }
    return r;
  },
  hash() { return typeof location !== 'undefined' && !!this.parse(location.hash); }, // (whatsnew.js: no panel over a route)
  go(r) {
    if (!r || Net.invited || Net.guest_) return false; // (a guest goes where the host goes)
    if (r.hero && HEROES[r.hero]) Player.setHero(r.hero, true);
    const run = () => {
      if (r.mode === 'playground') { const k = clamp((r.n || 1) - 1, 0, PLAYGROUND.stations.length - 1); Loading.run(() => Game.startPlayground(k)); }
      else if (r.mode === 'arcade') { const w = clamp(r.n || Settings.get('arcadeStart'), 1, 999); Loading.run(() => Game.start(w)); }
      else if (r.mode === 'town') { const d = r.id && TOMBAUGH.find((x) => x.id === r.id); if (d) Loading.run(() => Campaign.start(null, d.id)); else Campaign.openLocations(); }
      else if (r.mode === 'story') Loading.run(() => Campaign.start());
      else if (r.mode === 'continue') Loading.run(() => Campaign.start(store.get(Campaign.SAVE, null))); // (no save: a new campaign)
      else if (r.mode === 'settings') Menu.options('settings');
      else if (r.mode === 'cycle') Loading.run(() => Cycle.route('flight', { leg: clamp((r.n || 1) - 1, 0, 2) })); // the cycle's flight (cycle.js): #cycle from home, #cycle/3 the quarantine line
    };
    if ($('title').classList.contains('splash')) { Menu.unsplash('route'); setTimeout(run, 260); } else run(); // (the title's cut to its menu takes 200 ms)
    return true;
  },
  // where you are, as an address ('': the title; null: leave the address as it is)
  now() {
    if (typeof Prologue !== 'undefined' && Prologue.live) return '#story';
    if (Game.state === 'title') return Menu.cur === 'options' ? '#settings' : '';
    if (Game.mode === 'playground') return `#playground/${Game.pgStation + 1}`;
    if (Game.mode === 'arcade') return `#arcade/${Game.wave}`;
    if (Game.mode === 'campaign') return Campaign.explore ? `#town/${Campaign.place}` : '#continue';
    return null;
  },
  follow() {
    const h = location.hash; if (h && !this.parse(h)) return; // (#viewer, #dev: not ours)
    const want = this.now(); if (want == null || want === h) return;
    this.wrote = want; history.replaceState(null, '', location.pathname + location.search + want);
  },
  boot() { // Menu.setReady
    if (typeof location === 'undefined') return;
    if (!this.go(this.parse(location.hash)) && AGENT && !agentWants('intro') && !Net.invited) Menu.unsplash('agent');
    addEventListener('hashchange', () => { if (location.hash !== this.wrote) this.go(this.parse(location.hash)); }); // typed into the address while playing
    setInterval(() => this.follow(), 1000);
  },
};
