# Headless audio hosts and renderers for a script-driven music pipeline (Apple Silicon, late 2026)

Scope: hosting instruments and effects headless, rendering MIDI through them with automation, and mixing (buses, sends, sidechain), for Counterstance's pipeline: Node scores to MIDI, then FluidSynth (SF2), sfizz_render 1.2.3 (SFZ), pedalboard (Surge XT, Spitfire BBC SO Discover with injected NKS state plus a ~4 s wait), then a Python mixer.
Research date: 2026-10-16. Release pages show day and month without the year, so the years below are inferred from Python-version support and are marked as inferred.

## DawDreamer: capabilities, maintenance, sample-streaming plugins, speed vs pedalboard

### Takeaway
DawDreamer covers most of what the pipeline lacks: a processor graph, audio-rate or PPQN automation, beat-timed MIDI, `.fxp`/`.vstpreset`/full-state load and save, multi-bus and sidechain inputs, AU on macOS, and Faust built in. It is maintained (v0.9.0 moved to JUCE 8 and nanobind and releases the GIL). The risk is commercial samplers. Kontakt 7.6 crashes it on macOS (issue still open), and its compatibility table is mostly 2021–2023 entries. It has no documented fix for streaming samplers.

### Cited Findings
- Platforms: macOS 11.0+ on Apple Silicon (arm64) or Intel, Windows x86_64, Linux x86_64/aarch64; 64-bit Python 3.11–3.14 — [DawDreamer README](https://github.com/DBraun/DawDreamer)
- Features: graphs of multi-channel processors (`engine.load_graph([(proc, [input_names]), ...])`); parameter automation at audio rate or PPQN; MIDI playback in absolute or PPQN time; MIDI export; Faust effects and polyphonic instruments plus the Box/Signal APIs; VST instruments/effects with "UI editing and state loading/saving" — [DawDreamer README](https://github.com/DBraun/DawDreamer)
- Known pitfall: DawDreamer must be imported before JAX, PyTorch/TorchScript or Numba (other LLVM users), or it can segfault — [DawDreamer README](https://github.com/DBraun/DawDreamer)
- v0.9.0 (12 Aug; probably 2025, inferred from its Python 3.14 wheels): GIL released during render so engines can render concurrently on threads; pickling; pybind11 replaced by nanobind; Faust 2.85.9; Python 3.11 minimum; macOS Intel and Linux aarch64 wheels. v0.8.3 added `get_parameter_range`. v0.8.0 moved to JUCE 7.0.8 — [DawDreamer releases](https://github.com/DBraun/DawDreamer/releases)
- Repo snapshot: 255 commits, 47 open issues, about 1.3k stars — [DawDreamer README](https://github.com/DBraun/DawDreamer)
- PluginProcessor API, from the user guide:
  - `open_editor()` blocks until the window closes. `save_state(path)` / `load_state(path)` save and restore the full plugin state (parameters plus internal buffers) in a DawDreamer-specific format, with no editor needed. `load_preset(path)` loads VST2 `.fxp`, and `load_vst3_preset(path)` loads `.vstpreset`. `get_patch()` / `set_patch()` snapshot parameters as `(index, value)` lists.
  - `set_automation(index, values, ppqn=...)` takes one value per sample, or PPQN-rate values whose array length is beats × ppqn.
  - `load_midi(path, clear_previous=True, beats=False, all_events=True)` uses seconds when `beats=False` and follows tempo changes when `beats=True`. `all_events` includes CCs and other non-note events.
  - Buses: `can_set_bus`, `set_bus(inputs, outputs)`, `enable_all_buses()`, `disable_nonmain_buses()`. Sidechain comes from graph input order: the first input is the main signal, the second is the sidechain.
  - macOS formats: `.vst`, `.vst3`, `.component` (AU).
  - Source: [DawDreamer PluginProcessor guide](http://dirt.design/DawDreamer/user_guide/plugin_processor.html)
- RenderEngine supports static and dynamic BPM automation, and renders by duration or by beats — [DawDreamer docs index](http://dirt.design/DawDreamer/)
- Compatibility page (community-maintained, mostly 2021–2023, from before the JUCE 8 update; the page says to re-test):
  - Working: Kontakt (Windows .dll, `.nkm` presets), LABS Spitfire (macOS and Windows), Dexed `.vst3` (macOS), TAL-Noisemaker. Broken: Addictive Drums 2, Halion, Helm (macOS).
  - On macOS, AU "generally works well", while some VST3s output NaN; it suggests trying `.vst` or `.component`.
  - Some plugins need GUI interaction to initialise. Use `load_state()` when programmatic preset loading fails.
  - No arm64 notes.
  - Source: [DawDreamer compatibility](http://dirt.design/DawDreamer/compatibility.html)
- Issue #180, "Kontakt 7.6 not opening in DawDreamer" (macOS VST3), segfaults:
  - The reporter says Kontakt 7.6 was meant to fix dropouts and artifacts in offline rendering of script-based `.nki` libraries, which had made them unusable in DawDreamer.
  - The maintainer (14 Oct 2023) apologised and pointed to pedalboard.
  - A later comment says pedalboard has the same problem, and that Reaper (driven via reapy) renders correctly while logging the same NI errors. The issue is still open.
  - Source: [DawDreamer #180](https://github.com/DBraun/DawDreamer/issues/180)

### Inferences
- DawDreamer replaces three hacks at once:
  - Injecting NKS state: use `save_state` once (or `open_editor` once by hand, then `save_state`) and `load_state` at render time.
  - No automation: use `set_automation` with ppqn on any parameter, including mixer/effect plugins in the graph.
  - No buses or sidechain: use graph inputs plus `set_bus`, where the second input is the sidechain.
- Faust processors inside the same graph would give code-only reverbs, compressors and sidechain duckers, which fits the project's "everything is code" rule (rule 9) without a third-party effect.
- Speed vs pedalboard: neither project publishes a head-to-head benchmark. Both are JUCE hosts, so the plugin's DSP should dominate the cost. DawDreamer's thread-parallel renders (v0.9.0) are the practical speed lever for rendering stems in parallel.
- For Spitfire/Kontakt-class streaming samplers, the reports suggest the host-to-plugin offline signal matters. DawDreamer's docs never say whether it puts plugins into offline/non-realtime processing mode, so the 4 s warm-up workaround probably still applies: render and discard a silent pre-roll.

### Gaps
- No primary source on whether DawDreamer calls JUCE's `setNonRealtime(true)` (VST3 `kOffline`, VST2 `kVstProcessLevelOffline`) before rendering. Checking `PluginProcessor.cpp` in the repo would settle it.
- No published DawDreamer vs pedalboard benchmark.
- The release years are inferred, not shown on the release page.

## pedalboard: limits for instruments

### Takeaway
pedalboard is a good effects library and an adequate one-shot instrument renderer: MIDI list in, `duration` seconds of audio out. It has no graph containing instruments, no automation API, no sidechain routing, and nothing that signals "offline" to streaming samplers, which is why the pipeline needs waits and hand-rolled mixing. It is actively maintained (v0.9.26, 7 Oct, probably 2026).

### Cited Findings
- Instruments render from a list of MIDI messages (Mido objects, or `(bytes, seconds)` tuples) plus `duration` and `sample_rate`. Messages after `duration` are ignored. Instrument plugins cannot go inside a `Pedalboard`, which accepts effects only. `is_instrument` was added in v0.7.4 — [pedalboard API reference](https://spotify.github.io/pedalboard/reference/pedalboard.html)
- `load_plugin(path, parameter_values={}, plugin_name=None, initialization_timeout=10.0)`: `initialization_timeout` gives slow-loading plugins more time. The reference does not describe parameter automation — [pedalboard API reference](https://spotify.github.io/pedalboard/reference/pedalboard.html)
- VST3: `raw_state` (bytes; invalid data may crash Python), `preset_data` (`.vstpreset` bytes), `load_preset(path)`, and `show_editor()` (main thread, blocking). Some VST3s misbehave on background threads. `reported_latency_samples` is compensated automatically — [pedalboard API reference](https://spotify.github.io/pedalboard/reference/pedalboard.html)
- VST3 and AU, instruments and effects, are supported on macOS. The project claims strong thread-safety and releases the GIL — [pedalboard README](https://raw.githubusercontent.com/spotify/pedalboard/master/README.md)
- Latest releases: v0.9.26 (7 Oct; Linux AVX baseline fix), v0.9.25 (9 Sep; Python 3.15, BrickwallLimiter, TypeError on malformed MIDI) — [pedalboard releases](https://github.com/spotify/pedalboard/releases)
- Parameter issues:
  - #513: `load_plugin` sweeps every parameter at load, which hung some instruments.
  - #393: Serum parameter writes don't take effect.
  - #266: some plugins don't store parameters in their preset data.
  - #257: some program presets are only reachable via the editor.
  - Sources: [#513](https://github.com/spotify/pedalboard/issues/513), [#393](https://github.com/spotify/pedalboard/issues/393), [#266](https://github.com/spotify/pedalboard/issues/266), [#257](https://github.com/spotify/pedalboard/issues/257)

### Inferences
- Automation in pedalboard has to be done by processing in chunks and setting parameters between them. That steps the values and resets nothing, which is fine for slow sweeps and bad for fast filter moves. This is inferred from the absence of an automation API.
- Keep pedalboard as the effects and loudness layer if it already works. Move instrument hosting and the mix graph to DawDreamer or REAPER.

### Gaps
- No source on whether pedalboard signals non-realtime mode to plugins.
- No official FAQ text on automation was found in the README fetched.

## Carla (headless, carla-single, OSC) on macOS arm64

### Takeaway
Carla is maintained (v2.5.10, 31 Jul, year not shown) and has headless and OSC features. I found no evidence that it is a better fit than DawDreamer for offline rendering on Apple Silicon. It is a real-time, JACK-oriented host, so it adds the streaming-wait problem rather than solving it.

### Cited Findings
- v2.5.10 is the latest release, adding "Compatibility with pyliblo3 for Carla-Control" (OSC). v2.5.9 fixed OSC unregister handling. v2.5.7 added `CARLA_CLIENT_NAME` for headless use. 709 open issues — [Carla releases](https://github.com/falkTX/Carla/releases)

### Inferences
- Carla's strength is live routing, with no automation timeline. An offline MIDI-to-WAV render with automation would need driving over OSC in real time, which is slower and fragile. Low priority for this pipeline.

### Gaps
- macOS arm64 or universal build status, `carla-single` behaviour, and any offline render mode were not confirmed. The release notes do not mention them.

## REAPER as a headless renderer

### Takeaway
REAPER is the strongest option for "a real mix": tracks, buses, sends, sidechain, envelopes, plugin state in the project, and per-project render settings, all in a plain-text `.rpp` that code can generate. `reaper -renderproject file.rpp` renders and exits. REAPER is the one host reported to render Kontakt correctly where DawDreamer and pedalboard failed. Cost: $60 discounted licence. It is not truly GUI-less (the app launches), but nothing needs clicking.

### Cited Findings
- CLI options:
  - `-renderproject filename.rpp` ("render project and exit")
  - `-nosplash`, `-ignoreerrors` ("do not show errors on load")
  - `-newinst`/`-nonewinst`, `-close[all][:save|:nosave][:exit]`
  - `-noactivate` (macOS since 7.29)
  - `-cfgfile` (alternate resource directory)
  - `-peaktest` (dry-run render reporting peak level, since 7.62)
  - `-batchconvert filelist.txt` (with an FX chain, normalisation and more)
  - `project.rpp script.lua` together since 6.80
  - Source: [ReaTeam REAPER-CLI doc](https://github.com/ReaTeam/Doc/blob/master/REAPER-CLI.md)
- The ReaScript action 41824 ("Render project with last settings") works from scripts, but a 2016 thread says the script cannot change the filename or settings that way. Render settings now live in the project — [Cockos forum t=176225](https://forums.cockos.com/showthread.php?t=176225); [batch render thread](https://forums.cockos.com/showthread.php?t=219997); [single .rpp CLI thread](https://forum.cockos.com/showthread.php?t=255915)
- Licence: $60 discounted (personal use, or revenue ≤ $20k/yr), $225 commercial; 60-day full evaluation; free upgrades through 8.99 — [REAPER purchase page](https://www.reaper.fm/purchase.php)
- Python `.rpp` tooling:
  - `rpp`: parser and emitter with an ElementTree-like API — [rpp on PyPI](https://pypi.org/project/rpp/)
  - `reathon`: builds projects from Python objects — [reathon on PyPI](https://pypi.org/project/reathon)
  - `rppxml`: C++-backed; also handles RTrackTemplate and RfxChain files — [rppxml on PyPI](https://pypi.org/project/rppxml/)
- A third-party MCP server drives REAPER renders by setting render settings and calling action 41824 — [reaper-mcp render_project](https://glama.ai/mcp/servers/bonfire-systems/reaper-mcp/tools/render_project)
- A user reports that Reaper via reapy renders Kontakt 7.6 correctly where DawDreamer and pedalboard crash — [DawDreamer #180](https://github.com/DBraun/DawDreamer/issues/180)
- A forum report says Reaper by default tells plugins it is working online even when rendering offline, which matters for Kontakt streaming. This comes from a secondary search summary, not opened — [KVR thread](https://www.kvraudio.com/forum/viewtopic.php?f=7&t=415113&start=60)

### Inferences
- How the pipeline would use it: Node emits `.rpp` text directly. The format is line-based chunks: `<TRACK`, `<FXCHAIN`, `<VST ... base64 state>`, `AUXRECV` for sends, track channel count plus send-to-channels-3/4 for sidechain, and `<PARMENV`/`<VOLENV2` envelopes with points.
  - Plugin state is captured once by saving an `.RfxChain` or track template from a hand-set instance, then pasted in verbatim. That replaces NKS injection.
  - The render format, bounds and path also go in the `.rpp` (`RENDER_FILE`, `RENDER_FMT`, `RENDER_STEMS` for stems).
  - Inferred from general REAPER knowledge plus the CLI doc; the chunk names were not verified against a primary source in this pass.
- I found no public example of LLM or procedural composition rendered through generated `.rpp` files. The MCP server above drives a live REAPER, not generated projects.

### Gaps
- Primary documentation of `.rpp` chunk syntax for sends, sidechain and envelopes was not fetched. Cockos does not publish a formal spec; community docs and the rpp libraries are the reference.
- Not confirmed: whether the "Full-speed offline" render mode and the per-plugin offline flag deliver correct output for Spitfire BBC SO on macOS arm64. This needs a test.
- `-renderproject` on a machine with no display session was not checked. A logged-in user session is likely required on macOS.

## Other options: Bitwig/Ableton, Ardour/Lua, a custom JUCE host, Csound/SuperCollider NRT, Faust, Pure Data, sfizz alternatives

### Takeaway
For code-synthesised parts, SuperCollider NRT (`scsynth -N` on an OSC score file) is a mature, exact, faster-than-real-time renderer. Faust is already embedded in DawDreamer. sfizz upstream seems frozen at 1.2.3. The other options were not researched to citation quality in this pass.

### Cited Findings
- SuperCollider NRT:
  - `scsynth -N` (or `Score.recordNRT`) renders a fully pre-arranged score file to disk. It cannot react to server data mid-render.
  - The score must end with a dummy event late enough for tails to finish.
  - Large SynthDefs should be written to disk, because one OSC message is capped at 65516 bytes.
  - Default output is 44.1 kHz AIFF int16, configurable.
  - Sources: [SC NRT guide](https://docs.supercollider.online/Guides/Non-Realtime-Synthesis.html); [Score class](https://docs.supercollider.online/Classes/Score.html)
- sc3nb offers `Score.record_nrt` from Python — [sc3nb score examples](https://sc3nb.readthedocs.io/en/latest/autogen/notebooks/supercollider-objects/score-examples.html)
- sfizz: distros still package 1.2.3 (Alpine edge 1.2.3-r2 built July 2026; Arch 1.2.3 build March 2026). No 2025–2026 upstream release was found — [Alpine sfizz-dev](https://pkgs.alpinelinux.org/package/edge/testing/x86/sfizz-dev); [Arch sfizz-standalone](https://www.archlinux.de/packages/x86_64/sfizz-standalone); [newreleases sfizz](https://newreleases.io/project/github/sfztools/sfizz/release/1.2.0)
- DawDreamer embeds Faust 2.85.9, and Faust can transpile to C++, Rust, Wasm and JAX — [DawDreamer README](https://github.com/DBraun/DawDreamer); [releases](https://github.com/DBraun/DawDreamer/releases)

### Inferences
- sfizz 1.2.3 is stable, and the pipeline already builds it. The sfizz VST3/AU (sfizz-ui) could be hosted in DawDreamer or REAPER to get SFZ inside the same graph with automation, rather than through a separate `sfizz_render` pass.
- A custom JUCE host is what DawDreamer and pedalboard already are. Writing one is only worth it if neither host sets the offline flag and that turns out to be the cause of the Spitfire wait.

### Gaps
- Not researched with sources in this pass:
  - Bitwig's controller API and Ableton's Live Object Model / Max for Live. My understanding (unverified) is that both need the GUI app running, with no CLI render.
  - Ardour headless (`ardour-lua`/`luasession`), its Lua session scripting and its `ardour8-export` tool.
  - Csound's `-o file.wav` offline rendering.
  - Pure Data's `-batch` mode.
  - Sforzando being GUI-only.
- The sfizz upstream commit activity on GitHub was not checked directly.

## Rendering real-time-streaming samplers (Spitfire, Kontakt) offline correctly

### Takeaway
Dropped or late notes in offline renders come from the host not telling the sampler it is offline, so the sampler does not wait for disk. The fixes, in order of reliability:
1. A host that signals offline mode (REAPER, with the right settings).
2. The sampler's own offline-bounce or preload-everything setting.
3. A silent warm-up render before the real notes (the current 4 s wait, made explicit).
4. A current plugin version: Spitfire's BBC SO v1.10.0 fixed offline and real-time bouncing, and Kontakt 7 fixed long-note offline dropouts.

### Cited Findings
- On Kontakt 6/7, long notes dropped out only during offline rendering (orchestral libraries); a user reports NI fixed it in a later Kontakt 7 update — [NI community](https://community.native-instruments.com/discussion/15633/dropouts-on-long-notes-only-when-offline-rendering-in-kontakt-7-kontakt-6)
- Older threads: if the host doesn't set offline mode, Kontakt doesn't wait for samples. Workarounds include Kontakt's manual "offline bounce" engine option, maximum prebuffer, overriding the memory/preload buffer, disabling DFD, or rendering at 1×. Old forum posts, not official NI docs — [KVR Tracktion thread](https://www.kvraudio.com/forum/viewtopic.php?t=91199); [VI-Control Kontakt VST3 cut-off notes](https://vi-control.net/community/threads/kontakt-vst3-cutting-off-long-notes-randomly-when-bouncing-to-audio.131313/); [Cakewalk thread](http://forum.cakewalk.com/Rendering-a-Kontakt-Track-m1382031.aspx)
- Spitfire's DFD buffer and max-voice settings are the levers for glitching and cut-offs — [Spitfire support](https://support.spitfireaudio.com/en/articles/11815489-why-are-my-samples-being-cut-off-or-glitching)
- BBC SO plugin v1.10.0 (changelog dated 26 Nov 2025 per search snippet) fixes "offline and real-time bouncing" not behaving as expected; it is installed by choosing Repair in the Spitfire App. The changelog page itself returned 404 when fetched — [search result: Spitfire changelog](https://support.spitfireaudio.com/en/articles/12951517-bbc-symphony-orchestra-plugin-v1-10-0-changelog); [VI-Control discussion](https://vi-control.net/community/threads/spitfire-audios-bbcso-updates-discussion-potential-hard-hat-area.165939/page-11)
- Spitfire preload is set in the plugin UI before loading. With too little RAM for full preload, playback can drop out. The plugin may still be loading samples when a project opens — [VI-Control BBCSO thread](https://vi-control.net/community/threads/spitfire-audio-%E2%80%9Cthis-is-london-calling%E2%80%9D-bbc-symphony-orchestra.84345/page-506); [Sibelius-services devlog](https://sibelius-services.itch.io/bbc-symphony-orchestra-pro/devlog/528130/spitfiiiirrreee-me-waves-fist)
- A Logic thread notes Spitfire BBC plugins can go silent if a CC (for example, the mod wheel used for dynamics) sits at 0, so always send initial CC1/CC11 values — [search summary of a VI-Control Logic thread](https://vi-control.net/community/threads/logic-pro-no-sound-on-certain-tracks.135249/)

### Inferences
- Concrete pipeline rules, whichever host is used:
  - Check the BBC SO Discover plugin is at least v1.10.0.
  - Write CC1/CC11 at t=0 in every MIDI part.
  - Render a pre-roll (load the state, render 2–4 s of silence with a note-off sweep, then render the real part, or offset the MIDI and trim). This is deterministic, unlike a wall-clock sleep.
  - Verify output: fail the render if any note window is silent. A cheap RMS check per note onset turns "sometimes missing notes" into an error.
- In REAPER, enable the per-FX or project setting that reports offline render to plugins (exact menu name not verified), and compare a full-speed render against a 1× render once to confirm they match.

### Gaps
- The official Kontakt or Spitfire documentation of an "offline bounce" or "Non-realtime" mode was not found. Evidence is forum-level, except Spitfire's changelog.
- The REAPER preference name for reporting offline to plugins was not confirmed from Cockos docs.

## Sidechain, buses, sends and automation in each option (summary)

### Takeaway
- REAPER does all four natively in a generated project.
- DawDreamer does all four in Python: the graph gives buses and sends via add/gain nodes, sidechain via the second input, and automation via `set_automation` and dynamic BPM.
- pedalboard does none natively.
- SuperCollider NRT does all four in code, but only for its own synths (no plugins in the NRT render).

### Cited Findings
- DawDreamer: graph inputs (the second input is the sidechain), `set_bus`, `set_automation(ppqn)`, dynamic BPM — [DawDreamer PluginProcessor guide](http://dirt.design/DawDreamer/user_guide/plugin_processor.html); [docs index](http://dirt.design/DawDreamer/)
- pedalboard: instruments cannot sit in a Pedalboard chain, and the reference has no automation API — [pedalboard API reference](https://spotify.github.io/pedalboard/reference/pedalboard.html)
- REAPER: projects render whole from the CLI, with FX chains and project/script combinations supported — [REAPER-CLI](https://github.com/ReaTeam/Doc/blob/master/REAPER-CLI.md)

### Inferences
- **Recommendation A (lowest disruption):** replace pedalboard instrument hosting and the Python mixer with one DawDreamer graph per cue: instruments, then a Faust or plugin channel strip per stem, then sends to a shared reverb node, a sidechain compressor fed by the kick or percussion bus, then the master. Automation goes through `set_automation` with ppqn. Plugin state is captured once with `save_state` and loaded with `load_state`. Stems come from `record=True` per node. Keep the loudness pass. Pilot it on Surge XT first, then BBC SO Discover with a pre-roll.
- **Recommendation B (most robust for Spitfire/Kontakt):** add a REAPER path ($60) where Node writes `.rpp` with track templates and FX-chain state captured once. Envelopes, sends, sidechain and render settings live in the file, and `reaper -nosplash -ignoreerrors -renderproject cue.rpp` renders it. Use it for orchestral cues if DawDreamer still drops notes from streaming samplers. It is the only host with a user report of rendering Kontakt correctly where the Python hosts failed.
- Keep SFZ either in sfizz_render (simple, works) or hosted as the sfizz plugin inside A or B for automation and in-graph mixing. Keep SuperCollider NRT in mind for fully synthesised layers that need exact, sample-accurate code rendering.

### Gaps
- No measured render-speed comparison between REAPER, DawDreamer and pedalboard on this machine. A 60 s cue benchmark would answer it.
