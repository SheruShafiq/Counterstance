# The solo partner's memory, iPhone 15 Pro simulator (iOS 27), 2026-10-26

HQ's rule: "a second copy of the game must stay under half of what Safari gives a tab, or the stand-in gets slimmed (no world built in the
hidden frame) before it leaves localhost."

How: a fresh boot of the simulator for each run, one Safari tab, `?agent&perf=auto&device=iphone15pro-sim#arcade/5/vee` with and without
`&partner=1`; when the perf report landed (about 35 s in, the partner linked: its report line present), the WebContent processes' physical
footprint read on the Mac with `footprint <pid>` (the figure iOS's memory limits act on). Alternated, two runs each.

| run | the game's WebContent process | partner |
|---|---|---|
| with the partner | 651 MB | its own game 0.54 ms a frame |
| alone | 532 MB | |
| with the partner | 684 MB | its own game 0.82 ms a frame |
| alone | 516 MB | |

The partner (a second copy of the game in a hidden frame, drawing nothing) adds 119 to 168 MB; the tab with it is 651 to 684 MB.

What Safari gives a tab: no Apple figure. A WebKit engineer: WebContent on iPhone has a soft limit of about 1.5 GB, killed past it under
memory pressure, lower on models with less RAM; one report of about 3 GB on the 15 Pro (Apple Developer Forums 741624, WebKit Bugzilla
231607, 219845). Against 1.5 GB: half is 750 MB; the partner's copy is 119 to 168 MB, and the whole tab with it 651 to 684 MB, under half
either way. The simulator runs on the Mac's memory system: a real iPhone's footprint is to be read too (Safari's Web Inspector, Timelines →
Memory) before it leaves localhost.
