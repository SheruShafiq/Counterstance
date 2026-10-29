// The night look's cost per place on a phone (CS-029's Done-when: "the phone's frame measured per place"; HQ 2026-10-29: "each place's
// p50 and p95 against the old look"). Staged by the unattended run, standing at the place's start on the play camera for its 35 s:
//   /?agent&perf=auto&scene=look&look=night&device=iphone15pro-sim-places#town/chapel   (look=old: the night look, wet ground and edge lines off)
// Both looks are set here, so a run never inherits the last one's settings (the simulator keeps them). The report gains a place: line.
const look = new URLSearchParams(location.search).get('look') === 'old' ? 'old' : 'night', on = look === 'night' ? 1 : 0;
Settings.set('townNight', on); Settings.set('townWet', on); Settings.set('townEdges', on); Settings.set('heart', on);
{ const r0 = Perf.report; Perf.report = function () { return r0.call(this) + `place: ${typeof Campaign !== 'undefined' ? Campaign.place : '?'} · look ${look} · Town visibility ${Settings.get('townLight')}\n`; }; }
