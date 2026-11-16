# 04 - The agent-facing design: prior art and techniques

Researched 2026-11-16. Marking: CONFIRMED = I read the source (URL given). UNCONFIRMED = search-snippet only, memory, or a claim by the seller.
Notes saved after each question. Order of sections follows the brief.

---

## 1. Existing attempts: agent-driven and "AI-native" engines and harnesses

### 1.1 Godot MCP servers (several, all editor-plugin style)

- CONFIRMED (https://forum.godotengine.org/t/beckett-zero-sidecar-mcp-server-for-godot-4-2-the-ai-sees-and-optionally-playtests-your-game/141177/1; author sells the paid edition, numbers are self-reported):
  "Beckett": one GDScript plugin inside the editor, 92 tools full / 56 lite. Its author pushes STRUCTURED TEXT over images:
  - `ui_snapshot` (every visible control + state) took 103 ms on a 119-control game; a full PNG screenshot took 1.7-2.7 s.
  - Re-check of an unchanged screen with `since_hash` costs about 44 tokens (vs about 1,000).
  - Screenshot at 0.5 scale JPEG about 1,240 vision tokens vs about 4,900 full; a 288x162 game rendered at 576x324 costs 252 tokens.
  - `compare_screenshots` returns a changed-pixel count and bounding box, not a picture.
  - `record_input` stamps each event with its PHYSICS FRAME; replay injects at that frame. Suites assert node state, an expression, on-screen text or a screenshot. A headless runner exits non-zero on failure. Later: `save_baseline` diffs, `op=repeat` (pass^k: run k times, all must pass), `op=mutate`, `run_all since=<git ref>` (only tests touched by a diff).
  - Lessons from its author: an agent lost 37 minutes to a reversed index buffer because everything "looked healthy" and it chased lighting; fix was a `render_probe` that names the broken render stage plus debug-draw modes (wireframe, normal buffer). Old `Object.set()` path reported success for writes that never landed; writes now read back before/after and reject unknown property names ("false success" is a standing hazard). Clicks on covered/disabled buttons are refused with the name of the blocker instead of reporting success.
  - Stated limits: injected input drives the action system, not raw hardware polling; tool-list size is itself a cost (the tool list grew about 61 KB to 67 KB).
- CONFIRMED (https://dev.to/y1uda/i-built-a-godot-mcp-server-because-existing-ones-couldnt-let-ai-test-my-game-47dl): "Godot MCP Pro", 84 tools, Node server over stdio + WebSocket to an editor plugin. Free servers had about 13 file-only tools; a paid one about 30 with no input simulation. Demo: one prompt built Reversi; the agent played moves and used a screenshot after each to catch two invalid clicks. The article has NO determinism discussion and no quantitative evaluation (one demo). Author's lesson: file editing gives code generation but not verification; the loop must close with the running game.
- CONFIRMED (https://ziva.sh/blogs/godot-mcp-server-claude-code-cursor; vendor blog): `run_scene` returns one final frame + an INPUT DELIVERY REPORT (the frame and millisecond each press/release landed) + console errors with file:line. Limits: one frame per call, needs the editor open (no headless), no gamepad. In a Claude Code test the agent fixed a null-node bug in 12 turns / 37.6 s from the errors plus the frame; it also wrongly claimed a tool failure when the dock was signed out although the game had run (an agent mis-reading a status).
  Useful idea to copy: report WHEN each injected input actually landed (frame + ms), so "did the game get my input" is a number.

### 1.2 Research benchmark: GameDevBench (agents building Godot games)

- CONFIRMED (https://arxiv.org/html/2602.11103v1; ICML 2026 listing https://proceedings.mlr.press/v306/chi26a.html). Agents (Claude Code, Codex, Gemini CLI, OpenHands) on Godot tasks. Pass@1 in the preprint table:
  - claude-code Sonnet 4.5: baseline 33.3, +screenshot 33.3, +video 47.7, both 46.2. Opus 4.5: 39.4 / 41.7 / 47.0 / 50.0. Haiku 4.5: 22.0 / 21.2 / 25.8 / 24.2.
  - Reading: for most models VIDEO feedback helped far more than a single screenshot. Both together added little over the better one. Smaller models barely benefited.
  - Gameplay-logic tasks 46.9% success vs 2D graphics/animation 31.6%.
  - Failure modes named: multimodal misunderstanding (wrong spritesheet frames: walking instead of attack frames), and engine-pattern errors (nodes at the wrong tree level, missing signals).
  - The paper's text and table disagree on some numbers (the fetch tool flagged this), and a second version exists with 333 tasks. Treat exact figures as UNCONFIRMED across versions; the direction (video > screenshot) is the stable finding.
  - Implication for us: feedback to the agent as a short VIDEO-like strip of frames beats one still. Our contact-sheet idea is consistent with this.

### 1.3 "LLM-first" engines

- CONFIRMED (https://glama.ai/mcp/servers/nhmyebr50d; self-published listing, no date, small, not independently verified): "llmgine", TypeScript ECS engine, deterministic fixed 60 Hz, never waits on an LLM; MCP tools `run` (advance N ticks, return an event log), `query_world`, `act`, `save_world`/`load_world`; an "AgentPort" over local HTTP with `observe`, `act`, `step`, `save`; an `actionLog` that says why an action was rejected; `npm run agent:verify` for headless acceptance. Its own README admits audio, input and export were "tested in code but not validated by a human". It is the clearest published example of the "step N ticks, return events" shape, but it is a hobby project, not evidence of a shipped game.
- UNCONFIRMED: I found no mainstream engine marketed as LLM-first with a shipped game built by agents. The honest summary is that the field is editor-plugin MCP servers bolted onto existing engines.

### 1.4 Unreal and Unity MCP servers

- UNCONFIRMED (search snippets only: https://pypi.org/project/unrealmcp/ , https://pypi.org/project/unreal-engine-mcp/0.10.0/ , https://mcpservers.org/servers/carlxsmg/ueagent): several UE5 MCP servers exist, two architectures: a C++ editor plugin with a TCP/HTTP server (about 280 to over 1,500 "tools" claimed), or Remote Control API + in-editor Python with no plugin. Claims of tool counts are marketing; none showed a shipped game.
- UNCONFIRMED (snippets: https://glama.ai/mcp/servers/takashicompany/playcaller , https://mcpservers.org/de/servers/signal-loop/unitycodemcpserver): Unity servers offer play mode, simulated input, screenshots, console logs. Pitfalls named in READMEs: Unity must have "Run In Background" on or the game does not advance when driven by MCP; launching from the Hub stops the MCP server connecting; the Unity Code MCP server ships agent "skill" files for the play-test loop, which suggests the loop needs guidance to be reliable. No success/failure data found.
- Our own evidence (CONFIRMED, D:\code\UnrealGameJam\docs\LESSONS_FOR_COUNTERSTANCE.md sec 5, 7, 12): Unreal's own editor MCP plus `uemcp.py` was "the base of everything", but everything went through ONE heavy editor per checkout, the editor differed from the package, and the agent's sight was small stills.

### 1.5 Agents playing games (harnesses)

- UNCONFIRMED (search summary of community blogs; no controlled ablation found): Claude Plays Pokemon harness gave a screenshot plus text read from game memory (location, party). One writeup says explicit location text mattered because the model otherwise invented map transitions. Other harnesses split tools into observe (state, collision map, screenshot) and act (buttons only; "removed every tool that could write memory"). Sources to read if needed: https://qingze.bearblog.dev/i-replicated-the-vision-only-pokemon-run-anthropic-showcased-on-the-fable-5-launch-page-then-i-read-its-thinking-chains/ , https://latent.space/reading/claude-plays-pokemon/
- Take-away used below: TEXT STATE fixes agent hallucination about where it is; images are for appearance only; the actions tool should not be able to cheat.

### 1.6 Agent-written game with ECS, reported lessons

- UNCONFIRMED (search summary of a Hacker News showcase, https://hnshowcase.com/post/47600002/i-made-a-mario-galaxy-game-with-claude-code-and-three-js-in-): a Three.js game built with Claude Code; the agent drifted to OOP in an ECS project; fixed by a 164-line CLAUDE.md of "hard constraints learned from debugging" plus plan/review skills. Anecdote only.

### Section 1 verdict
- What worked: closing the loop with the RUNNING game (input injection + state read + errors); structured text snapshots (cheap, fast); video/strips over single stills; replay by frame-stamped input.
- What did not: single screenshots as the main evidence; tools that report success without a read-back; tool lists that grow large; editor-only operation (no headless; "no determinism discussion").
- What authors say they would change (Beckett): add stage-level render probes after a 37-minute misdiagnosis; read back every write; make tests runnable without the editor.


---

## 2. How the engine should expose itself: CLI vs MCP vs HTTP vs files; output shapes; images

### 2.1 Interface choice

- CONFIRMED (https://mariozechner.at/posts/2025-11-02-what-if-you-dont-need-mcp/): Zechner measured Playwright MCP at 21 tools / about 13.7k tokens (6.8% of context) and Chrome DevTools MCP at 26 tools / about 18k tokens. His replacement: four small CLI scripts plus a README of about 225 tokens that the agent reads only when needed. Reasons he gives: results can be saved to a file or piped in one Bash call instead of passing through context; you can change an output format yourself; loading is on demand.
- CONFIRMED (https://www.anthropic.com/engineering/code-execution-with-mcp, Anthropic): presenting tools as files/code the agent reads on demand cut a worked example from 150,000 to 2,000 tokens (their own example; a single case). Intermediate results should be filtered in code before the model sees them. Caveat they state: needs a sandbox.
- CONFIRMED, counter-evidence (https://www.checklyhq.com/blog/mcp-vs-cli-token-efficiency/): same browser task three times, MCP 48-50k vs CLI+skill 45-48k end-of-session tokens, "no big difference". Their explanation: current harnesses (Claude Code) load tool schemas on demand and Playwright MCP now writes snapshots to disk and returns a link. So the 4x CLI-vs-MCP gap quoted in other blogs (UNCONFIRMED, vendor/blog figures such as 114k vs 27k) is mostly about WHERE BIG PAYLOADS GO (inline vs on disk), not about CLI vs MCP as such.
- My reading (inference): the winning rule is "small answer inline, big payload to a file, return the path". Any transport can do that. A CLI wins for us on three non-token grounds: (1) the agent already knows Bash; (2) one headless instance per agent is just a process, with no protocol server to keep alive per session; (3) commands are scriptable, so a regression run is `engine replay x.rec --assert x.asserts` with no model in the loop at all. An MCP server can still be a thin wrapper later.
- UNCONFIRMED in detail (search summary of https://docs.rs/crate/bevy_brp_mcp/0.22.3): Bevy ships a built-in JSON-RPC-over-HTTP "remote protocol" (BRP) exposing entity/component query, mutate, spawn; a community MCP wraps it. It has an `rpc.discover` method that lists live methods, and the MCP author added a `discover_format` helper because the registry schema does not say exactly what spawn/insert/mutate expect. Lesson for us: a self-describing command surface must give EXAMPLE shapes, not only types.

### 2.2 Tool design rules that came from Anthropic itself

CONFIRMED (https://www.anthropic.com/engineering/writing-tools-for-agents):
- Give every read a concise/detailed switch. Their Slack example: concise used about one third of the tokens (72 vs 206).
- Return names the agent can read, not opaque ids (fewer hallucinations).
- Paginate/filter/truncate with sensible defaults; Claude Code caps a tool response at 25,000 tokens by default. When truncating, say how to ask a narrower question.
- Errors must say what went wrong AND what to change, with a correct example input.
- Fewer, workflow-shaped tools beat one tool per endpoint. Prefer `search_logs` (relevant lines with context) over `read_logs`.
- Measure tools with realistic multi-call tasks: track accuracy, calls, tokens, tool errors; have an agent read the transcripts and refine the tools.

### 2.3 Cheapest sufficient output shapes (ranked by my judgement; evidence noted)

1. A one-line verdict plus numbers: `PASS parry_exact: tip-to-target 0.31 m at frame 412, expected <= 0.35`. (Pattern: Beckett assertions; Ziva input delivery report.)
2. A diff against the last run or a baseline, listing ONLY what changed beyond a tolerance. Beckett: re-checking an unchanged screen costs about 44 tokens vs about 1,000 with a `since_hash`; `run_all since=<git ref>` runs only tests touched by a diff. CONFIRMED (Beckett link in section 1; author's own numbers).
3. A short table (per frame or per event) written to a FILE, with a summary and the worst rows inline.
4. A record of when each input landed (frame, ms) so "did the game get it" is a number. CONFIRMED idea (Ziva, section 1).
5. Images, only when the question is about appearance.

### 2.4 When images are unavoidable, and how to make them cheap

CONFIRMED facts about the model (https://platform.claude.com/docs/en/build-with-claude/vision, read 2026-11-16):
- Cost is ceil(w/28) x ceil(h/28) tokens per image. A 200x200 crop = 64 tokens; 1000x1000 = 1,296; 1092x1092 = 1,521.
- Standard-tier models downscale anything above 1,568 px on the long edge or 1,568 tokens. High-resolution models (Claude 4.7 and later, which includes the current ones) allow 2,576 px / 4,784 tokens: a 1920x1080 frame costs 2,691 tokens, a 3840x2160 frame 4,784. So a full-HD still costs about 2.7k tokens EACH on current models.
- Animations are not supported: only the first frame of a GIF is used. So video/GIF is useless as an input; frames must be sent as separate images or tiled into one sheet.
- Up to 100 (200k-context models) or 600 images per request; above 20 images in one request a stricter per-image size limit applies (neither side over 3,000 px, or keep to 20 or fewer).
- The doc warns: images under 200 px, rotated, or low quality give hallucinations; counting many small objects is approximate; coordinate output is approximate; heavy JPEG compression hurts text legibility.
- Implication (arithmetic from the formula; not measured on the real model): a CONTACT SHEET of 12 frames at 320x180 tiled into one 1280x540 image costs ceil(1280/28)*ceil(540/28) = 46*20 = 920 tokens in total, about 77 tokens per frame, against 2.7k per full frame. Whether the model can still read a pose at 320x180 is UNCONFIRMED and must be tested early.
- Beckett's numbers (CONFIRMED link above, self-reported): half-scale JPEG about 1,240 vision tokens vs about 4,900 full size; a 288x162 game rendered at 576x324 cost 252 tokens.

Evidence on usefulness:
- CONFIRMED (GameDevBench, arXiv 2602.11103v1): frames from a recorded video beat one screenshot for Sonnet 4.5 (33.3 to 47.7 percent; a screenshot alone 33.3 to 33.3). A single still was nearly worthless there; a sequence mattered.
- From our own jam (CONFIRMED, LESSONS sec 13): an agent called fingers "fixed" from a 30-pixel crop while they bent backwards. The lesson is about size AND angle: crop from a camera chosen to show the thing being judged, at a size where parts can be counted.

Techniques (design suggestions, mine):
- Fixed named cameras ("hand_R_close", "duel_side", "feet_ground") defined in a text file, so crops are comparable run to run.
- Strips of N frames at equal time steps around a named event (hit frame +-6), tiled with frame numbers burnt in. The jam's `tools/strip.py` and `sheet.py` did this by hand.
- Image diff returned as a number plus a heat-map crop of the changed region only (Beckett's `compare_screenshots` returns a changed-pixel count and a bounding box; CONFIRMED).
- A cheap vision model describes a frame or sheet against a fixed checklist ("count the arms; is the blade tip visible; are fingers bent backward") and returns text. UNCONFIRMED as to accuracy for pose faults. The jam's three-armed video passed numeric checks and failed visually, so a checklist model is a plausible second opinion, not proof. Calibrate it on known-bad frames first.

---

## 3. Automated game testing prior art that maps to this

### 3.1 Deterministic replay as the test suite

**Riot, League of Legends (strongest source; all CONFIRMED by reading the three Riot posts):**
- https://www.riotgames.com/en/news/determinism-league-legends-introduction : the first goal was "fast, repeatable tests driven by recordable inputs" (tool called Delta Checker). Chronobreak (rewind a live esports game) came later from the same work. Each game server records a Server Network Recording (SNR): inputs, match settings, configuration. Playback is not throttled, so it runs fast (a recovery to minute 40 often takes under 3 minutes).
- https://www.riotgames.com/en/news/determinism-league-legends-implementation : "divergences are the product of unexpected inputs", so find every uncontrolled input and either remove it or record it. They: merged six clock APIs into one; recorded per-frame clock timings (they kept a VARIABLE frame delta and recorded it; said a fixed timestep might be better for testability later); isolated every gameplay random number generator behind one XOR-shift PRNG seeded from a recorded game id; kept the server loop on one thread; preloaded data to avoid I/O races. Pitfalls named: uninitialised members; `std::map` keyed by pointer (iteration order depends on allocation addresses); allocator differences across OS versions; divergence rate rose when recording on one OS and replaying on another.
- https://www.riotgames.com/en/news/determinism-league-legends-fixing-divergences : the same compare runs AUTOMATICALLY on 2-3 thousand real games a day. They rejected checksumming memory ("tells you that it diverged, not where"); chose hierarchical JSON key-value STATE LOGS written at the end of each frame, writing only values that CHANGED; two detail levels (basic / detailed); a script reports only the FIRST divergence (everything after cascades). Their worst bug: an uninitialised 3-float vector y used in a network LOD decision, reproducing in about 1 of 5,000 games. Tooling that found it: fill all freed/allocated memory with garbage and init floats to FLT_MAX (reproduced 100% of the time); binary search over constructor instances (about 580,000 instances, about 20 iterations, about 6 s per playback-and-compare).
- Applies directly to us: (a) record every uncontrolled input at a frame boundary; (b) one clock, one PRNG; (c) state log as text with change-only writes and first-divergence diff; (d) fault-injection modes for uninitialised memory; (e) replays are tied to the exact build that made them (see 7). Their gap, honestly: they ran this on a server (no rendering/audio/animation), so it proves logic determinism, not "looks right".

**Factorio (CONFIRMED, https://factorio.com/blog/post/fff-60, a 2014 post):** integration tests create a small map, place objects, run updates, check conditions; after each test a CRC of game state is compared with a presaved value, and the saved values are regenerated when game logic deliberately changes. Unit tests load no graphics so are very fast. They planned black-box tests (control script launching several instances of the binary) after finding that running three instances by hand made the PC too laggy to debug. The page does NOT describe replay files; a later post (FFF-62, search snippet only) mentions checking "replays are broken again" (UNCONFIRMED).
- Take-away: golden = a hash of state per test; update the golden only on purpose.

**Sea of Thieves, Rare (CONFIRMED, https://gamedeveloper.com/design/how-rare-automates-testing-for-ai-and-more-in-sea-of-thieves-part-4-of-4-):** unit (C++), integration (test maps on built executables, run outside the editor, via TeamCity), multiplayer integration with simulated clients, performance/latency/platform tests. Small tests about every 20 minutes, large ones overnight; a red build BLOCKS further commits until rolled back or fixed. They state human testing stays necessary for polish. GDC abstract (https://gdcvault.com/play/1026366/Automated-Testing-of-Gameplay-Features, read, members-only body): built in "from the start". The figure "10,000 tests" is from a search snippet of slides (UNCONFIRMED). A secondary summary claims screenshot comparison against "last known good" images (UNCONFIRMED; the Rare article above does not mention it).

**Croteam / Serious Sam bot testing:** UNCONFIRMED. I found no source showing demo-playback regression testing at Croteam. Do not cite it.

**Beckett (Godot) and llmgine, section 1:** frame-stamped input replay; pass^k (run k times, all must pass); mutate; `since=<git ref>` selection. Same pattern at hobby scale.

**A warning from the academic side (UNCONFIRMED, search snippet: record-and-playback regression paper at https://core.ac.uk/download/275908787.pdf):** recordings are costly to maintain and prone to playback errors when the game changes. Our design answer is the Riot one: pin a recording to the build hash that made it, and when the build changes, re-run and EXPECT divergence, then classify it (see 7).

### 3.2 Image comparison

- CONFIRMED (https://github.com/NVlabs/flip): NVIDIA FLIP, BSD 3-Clause, C++/CUDA, Python (`pip install flip-evaluator`), CLI `flip -r ref.png -t test.png`, takes PNG or EXR (HDR-FLIP exists). It "approximates the difference perceived by humans when alternating between two images". The page says nothing about game testing; that use is my inference.
- CONFIRMED-in-part (Unity Graphics Test Framework docs via search, e.g. https://docs.unity3d.com/Packages/com.unity.testframework.graphics@9.0/manual/test-investigation/graphics-test-settings-component.html ; one mirror of source, versions disagree on how the average is computed): two thresholds, a per-pixel perceptual (DeltaE) limit AND an image-wide average limit; failing images are saved. This is the pattern: per-pixel limit + average limit + keep the failed image.
- UNCONFIRMED (my knowledge, not read here): SSIM scores local structure and is cheap, but does not predict visibility of small bright artefacts the way FLIP is designed to; either is fine for "did this crop change". For us the reference is a FIXED camera on a FIXED frame of a deterministic replay, so even a plain per-pixel threshold is meaningful. The risk is GPU/driver differences, so render references on the same GPU/driver and treat a driver update as a baseline reset.

### 3.3 Animation quality metrics (numbers an agent can read)

CONFIRMED (https://research.nvidia.com/labs/sil/projects/kimodo/docs/benchmark/metrics.html, NVIDIA Kimodo benchmark docs):
- `foot_skate_ratio`: fraction of ground-contact frames where toe speed exceeds 0.2 m/s; a frame is contact when the toe is below 0.05 m on the current AND next frame. Lower is better.
- `foot_skate_from_height`: mean toe speed on frames with toe height below 0.05 m (m/s).
- `foot_skate_max_vel`: the worst single value, because means hide spikes.
- `foot_contact_consistency`: predicted vs heuristic contact (heuristic: 0.15 m/s, 0.10 m). The doc itself warns contact-based skate metrics are unreliable when contact consistency is low.
- Constraint metrics: mean distance of an end effector to its target, plus a 95th percentile "tail" figure and an accuracy count within 0.10 m. (The p95 tail idea is useful for any of our tip-distance checks.)
- The doc defines NO jitter, penetration or joint-limit metric.

UNCONFIRMED (search snippets of surveys, https://arxiv.org/pdf/2507.05419 and a retargeting paper https://arxiv.org/pdf/2502.21207; I could not read the metric sections): jerk metrics = peak jerk, area under jerk, percentage of high-jerk frames, log dimensionless jerk; penetration = fraction of body volume below the floor and self-collision volume normalised by body volume; "grounded" = foot within 1% of character height. Survey notes there is no standard metric for physical plausibility, and one paper found a learned motion-quality score (Frechet distance) could not measure skating intensity well. Pose-to-pose distance = mean per-joint position error (standard in the field; UNCONFIRMED here).

Our own record (CONFIRMED, LESSONS sec 5, 13): `motion_probe.py` turned "looks laggy" into "31.9% identical frames" (statues, pops, freezes); `joint_limits.py` measured joints against human limits; BUT a solved motion from a broken video "looks fine in numbers (the three arms)" and a measurement calibrated on one body read another body's hands backwards. So: every metric needs a KNOWN-BAD clip in the test set to prove it can fail, and metrics are for catching regressions and gross faults, not for declaring "good".

Suggested set for a parry-combat game (mine; thresholds to be tuned on real clips): foot skate ratio and max speed; per-joint max angular velocity and p99 jerk; joint-limit violation (degrees beyond limit, frames count, worst joint); self/world penetration depth at blade, hand and foot; pose-to-pose distance between two frames or two builds of the same clip; identical-frame percentage; blade-tip distance to opponent per frame with the minimum and its frame number (that is "the land time" the jam found mattered); root speed vs clip speed ratio.

### 3.4 Audio measurement

- CONFIRMED (our jam, LESSONS sec 5, 10): `audio_check.py` reported LUFS, true peak, transient time, silence, clipping with plain warnings (SILENT, CLIPPED, LATE START); a loopback recording of the running game gave the real mix; a faster-whisper transcription compared generated voice with its script and caught repeated words. The big audio bug (every effect at -30 dB because two settings shared one id) was found only by measuring the real mix, and "test runs that skipped the title never saw it".
- UNCONFIRMED (search snippets only; https://ffmpeg.org/pipermail/ffmpeg-user/2014-June/021803.html , ffmpeg source `f_ebur128.c`): ffmpeg's `ebur128` filter gives integrated loudness (LUFS), loudness range (LU) and, with `peak=true`, true peak (oversampled); newer builds export these as read-only values. Free and already on the PC.
- Transient alignment to hit frames: no published method found. Design suggestion: the engine writes an event log with a SAMPLE-accurate time for every sound trigger and every gameplay hit frame; the offline audio renderer (same replay) writes a wav; a check finds the loudest onset within +-80 ms of each hit and reports the offset in ms. The jam found the guard click heard 40 ms after the press not 140, and "cuts on the same clock as sound" (LESSONS sec 8, 16), so this is the measurement that matches a real fault.
- Our rule from the jam stays: audio is "measured, not heard" until the human listens.

---

## 4. Measuring "feel" without a human

### 4.1 Input latency and frame pacing (what an engine can measure itself)

- CONFIRMED (https://developer.nvidia.com/blog/understanding-and-measuring-pc-latency, NVIDIA): PC latency is split into three parts the game can timestamp itself: I2FS (input to the start of the next simulation frame, which is basically how long the click waits to be sampled), FS2P (simulation start to the `Present()` call: sim + render submission + driver), and P2D (`Present()` to the frame actually flipping to the screen; same as PresentMon's `msUntilDisplayed`). Software markers are posted by the game and read by FrameView/PresentMon. Display scan-out and the mouse itself are NOT covered; the post says nothing about hardware sensors.
- UNCONFIRMED in detail (search snippets, https://techpowerup.com/review/nvidia-reflex-review-test-ldat-v2 , https://tftcentral.co.uk/articles/nvidia_reflex): true click-to-photon needs hardware (NVIDIA LDAT, or the Reflex Latency Analyzer built into some monitors) with a light sensor; a Blur Busters thread argues one click-to-photon number per click is weak and that consistency matters as much as the average.
- UNCONFIRMED (snippets, PresentMon docs not read): PresentMon distinguishes `MsBetweenPresents` (when the app submitted) from `MsBetweenDisplayChange` (when the picture changed on screen); a smooth first graph can hide uneven display cadence. 1% / 0.1% lows are percentile frame times.
- What this means for us (my reading): the engine can log I2FS and FS2P itself on every frame for free, and the sim should tag each input with the sim frame that consumed it (the same idea as Ziva's "input delivery report", section 1). Display latency cannot be measured in a headless run at all, so "feels responsive" stays a HUMAN judgement, and the engine's job is to show the human numbers (input-to-action in ms per input type, 99th percentile frame time) next to their impression. The jam also found human play over a stream (Moonlight) cannot judge a 0.2 s parry window (CONFIRMED, LESSONS sec 3, 8): the human must play on the machine in front of them.

### 4.2 Hit-stop and animation timing

- UNCONFIRMED, only community sources (search: https://sonichurricane.com/?p=1043 , https://www.ssbwiki.com/Hitlag , https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/): no study of hit-stop duration was found. Practical figures are blog-level: light hits about 2-4 frames, medium 5-8, a perfect parry about 12, and over about 20 frames reads as a bug. The jam's own values (parry 0.07 s, final blow 0.20 s) and its research note ("no developer has published a parry window") agree that this is design judgement, not science (CONFIRMED, LESSONS sec 8).
- So the useful thing to measure is not "is this hit-stop right" but whether the TIMING CHAIN is consistent. The jam found the land time is "where the blade tip is nearest the opponent, not the hand's fastest moment", and "taking damage before the knife even hits" (CONFIRMED, LESSONS sec 8). Numbers to emit per hit: frame of minimum tip-to-target distance; frame damage is applied; frame the hit-stop starts and ends; frame the hit sound and the hit effect start; each as an offset from the tip-nearest frame, in ms. Flag any offset beyond a tolerance (for instance damage applied more than 1 frame before the tip is within reach). This turns "feels off" into a list of offsets. Whether the tolerance is right is for the human to say once, then it is a test.

### 4.3 Human reaction and timing error, to perturb recorded inputs realistically

- CONFIRMED (https://pmc.ncbi.nlm.nih.gov/articles/PMC4374455/, Woods et al. 2015, large visual simple-reaction-time study, N=1,469 and N=189): mean simple visual RT about 231 to 238 ms (about 213 to 220 ms after correcting for hardware delay); SD between people about 27 ms; SD from trial to trial within a person about 40 to 53 ms; slows about 0.5 ms per year of age; detection part about 131 to 138 ms, the rest is movement.
- CONFIRMED but different (https://www.scirp.org/html/4-2400003_2689.htm, Shelton and Kumar 2010, only 14 people): visual about 331 ms, auditory about 284 ms. The gap with Woods (about 100 ms) shows how much the apparatus (key, screen, software) moves the figure. The jam's research note said "visual about 0.3 s, sound about 0.15 s" (CONFIRMED that it says so, LESSONS sec 8; UNCONFIRMED as to its source). Conclusion: do NOT take a literature number for the parry model. Measure it on the human's own recordings and machine.
- UNCONFIRMED (search snippet, general): reaction times are right-skewed; the usual model is the ex-Gaussian (a normal plus an exponential tail), so a few very late presses are normal and a plain Gaussian under-produces them. Fitting wants at least about 100 trials.
- UNCONFIRMED (snippets: https://arxiv.org/pdf/2505.20011 , https://www.cs.mun.ca/~dchurchill/publications/pdf/fdg22pathfinding.pdf): game-AI literature on human-like agents adds delay, fluctuation, tiredness and perception noise; one paper says an AI with unrealistically fast reactions is judged unfair rather than hard; another perturbs input timing to test robustness. Beckett lists an `op=mutate` for suites (CONFIRMED name only; behaviour not described).
- Our own jam result (CONFIRMED, LESSONS sec 5, 8): the simulated hand "is a sanity check with an assumed hand, not a measurement of people"; its 0.30 s tap could not make the mistake that broke the human's tapped parry (guard dropped 0.12 s after release). Lesson: perturb HOLD DURATION and release, not only press time.
- Design that follows (mine): because the replay is deterministic, do not sample human error; SWEEP it. Take a recorded parry sequence and shift one input by -150 to +150 ms in 10 ms steps, run each variant headless, and print a table: offset -> parry result (miss / early / exact / late / hit taken). That is the true forgiveness curve of the window in ms, readable as ten lines of text. Then overlay a human timing distribution on it (centre and spread MEASURED from the human's own recordings: press time minus tell-onset) to give an expected success rate, with a second row using a slower, wider player. Also sweep hold length (tap 40 ms vs held) and release time, and add a "mash" and an "early press into buffer" variant. This answers "how hard is this" without a bot that guesses.
- Limits: it does not tell you whether the tell is READABLE (the jam: a 220 ms tell was too tight for 200-250 ms reaction; 260 ms with a 70 ms grace worked). That comes from the numbers above plus the human's play, not from a bot.

---

## 5. Headless and multi-instance GPU rendering on Windows; not disturbing a foreground game

### 5.1 Headless D3D12 rendering

- CONFIRMED (https://github.com/NVIDIA-RTX/Donut-Samples): the Donut samples include a "Headless Device" sample marked as working on DX11, DX12 and Vulkan ("tests operation of a graphics device without a window"). The listed flags are `-dx11 / -dx12 / -vk` and, on the Feature Demo, `-debug`, `-width`, `-height`; there is NO documented `-headless` switch on the demo itself, so headless rendering of a full scene would be our own work around Donut's DeviceManager.
- UNCONFIRMED by source in this pass (search summaries, https://www.github.com/NVIDIAGameWorks/nvrhi/blob/main/doc/Tutorial.md): NVRHI does not create devices or windows; that is done by Donut's DeviceManager, and NVRHI's `d3d12::createDevice` can wrap a D3D12 device and queue you create yourself. Render-to-texture then copy to a readback buffer is the standard D3D12 route and needs no swap chain (general D3D12 knowledge, not read here); NVRHI's readback calls were not found in my search and must be checked in the headers before relying on it.
- UNCONFIRMED (my knowledge): D3D12 has a software adapter, WARP, which renders on the CPU with no GPU use. A headless capture instance could use WARP for low-resolution contact-sheet frames, trading CPU time for zero GPU contention; image output will differ from the real GPU, so it suits "is the pose right" not "does the look match the golden".
- The strongest answer is structural: a headless SIMULATION instance needs no GPU at all. Only an on-request capture needs one. Design the sim so `engine run --no-render` works and is the default for tests; render only the frames asked for.

### 5.2 Several instances on one GPU, and keeping them from hurting the human's game

- CONFIRMED (https://learn.microsoft.com/en-us/windows-hardware/drivers/ddi/d3dkmthk/ne-d3dkmthk-_d3dkmt_schedulingpriorityclass and the D3DKMTSetProcessSchedulingPriorityClass page): a process-wide GPU scheduling class exists: IDLE, BELOW_NORMAL, NORMAL, ABOVE_NORMAL, HIGH, REALTIME (D3DKMT, gdi32). The page says nothing about privilege or measured effect.
- CONFIRMED (https://learn.microsoft.com/en-us/windows/win32/api/dxgi/nf-dxgi-idxgidevice-setgputhreadpriority): per-context priority -7 (idle) to +7 relative. Microsoft's remark: idle priority has no forward-progress guarantee, and misuse "can impede rendering speed". Realtime priorities (16-30) preempt others.
- CONFIRMED (https://learn.microsoft.com/en-us/windows/win32/api/d3d12/ne-d3d12-d3d12_command_queue_priority): D3D12 command queue priorities are only NORMAL (0), HIGH (100) and GLOBAL_REALTIME (10000, needs privilege). THERE IS NO "LOW" in D3D12, so a D3D12 queue cannot be made lower than normal; low priority must come from the process-level D3DKMT class or from not submitting.
- UNCONFIRMED (only anecdotes, e.g. https://web.poecdn.com/forum/view-thread/3878321 , https://forums.developer.nvidia.com/t/how-to-give-gpu-priority-to-my-process/43205): I found NO measurement of how much idle-priority GPU work disturbs a foreground game's frame times. An anecdote says an unfocused game rendering uncapped starved the desktop until its background FPS was capped. Treat priority as a mitigation, never as a guarantee.
- CONFIRMED (https://learn.microsoft.com/en-us/windows/win32/api/winnt/ns-winnt-jobobject_cpu_rate_control_information): a Windows Job Object can hard-cap the CPU of a whole group of processes (Windows 8+; rate is percent times 100; 0 is invalid; threads stop until the next interval once the budget is spent), and `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE` (UNCONFIRMED: from a search snippet quoting the Microsoft Job Objects page, not opened) kills every child when the controlling process exits. Together: one "agent lab" job with a CPU cap, so a runaway headless instance or ffmpeg cannot eat the PC, and nothing outlives the session.
- UNCONFIRMED (search summary of https://learn.microsoft.com/windows/win32/api/processthreadsapi/nf-processthreadsapi-setpriorityclass): `PROCESS_MODE_BACKGROUND_BEGIN` lowers CPU, memory and I/O priority; EcoQoS (`SetProcessInformation`, execution-speed throttling) is the power-saving equivalent.
- My recommended policy: (1) PAUSE, do not just deprioritise. When the human's game is running, headless instances stop at the next tick boundary and sleep (cooperative, because we write the engine). (2) Cheap defence in depth: BELOW_NORMAL CPU class, GPU class IDLE, a CPU hard cap on the job, a frame cap on any instance that renders. (3) Memory: the jam measured three editors holding 16 GB GPU memory and RAM at 56 of 64 GB (CONFIRMED, LESSONS sec 2), so a headless instance with no render must hold none, and a render instance should state its VRAM in its status line.

### 5.3 Detecting that a foreground game is running

- OUR game: trivial and exact. The play instance writes a lock/heartbeat file (pid, build hash, start time, refreshed each second) in a known folder; every other instance checks it and pauses. (Design, mine. The jam's board did "someone is playing, pause" by hand and it failed on stale locks (CONFIRMED, LESSONS sec 4), so use a heartbeat with an expiry, not a lock that must be cleared.)
- ANOTHER game (the user plays other titles, as today):
  - CONFIRMED (https://learn.microsoft.com/en-us/windows/win32/api/shellapi/ne-shellapi-query_user_notification_state): `SHQueryUserNotificationState` returns QUNS_BUSY (2, "a full-screen application is running"), QUNS_RUNNING_D3D_FULL_SCREEN (3, exclusive-mode Direct3D), QUNS_PRESENTATION_MODE (4), QUNS_APP (7). No notification is sent; you must poll. Whether a BORDERLESS fullscreen game returns 2 is UNCONFIRMED (only a forum snippet).
  - UNCONFIRMED in detail (search results: https://learn.microsoft.com/en-us/answers/questions/5641645/how-to-get-the-special-process-gpu-usage-with-the): per-process GPU load is exposed through the `GPU Engine` performance counters (instance names embed the process id and engine type, for example `pid_1124_..._engtype_3D`), readable without admin through PDH or `Get-Counter`; instances must be enumerated, not guessed. This detects "some process is using the 3D engine heavily" whatever the game is.
  - Cheap extra signals (general knowledge, not read here): `GetForegroundWindow` plus a check that its rectangle covers the whole monitor; a user-maintained list of game executable names.
  - Rule: pause when ANY of (our heartbeat file fresh, QUNS 2/3, foreground window covers a monitor, any non-ours process above, say, 25% on the 3D engine for 3 s). Resume only after 10 s clear. Pausing must be the default when the signals disagree. The user can also say "I'm playing" and the engine writes a manual hold file.

---

## 1 (addenda). Independent evidence added after sections 2-5

- CONFIRMED (https://www.anthropic.com/engineering/building-c-compiler, Anthropic, Carlini): 16 parallel Claude agents, nearly 2,000 sessions over two weeks, about $20,000 of API cost, produced a 100,000-line compiler. The lessons are about the HARNESS, and they match our failures one for one:
  - "The verifier must be nearly perfect" or the agent solves the wrong problem; CI with strict enforcement so new commits cannot break old work.
  - Context pollution: print only a few lines, write details to log files the agent can search; make logs grep-friendly (put ERROR and the reason on one line); precompute aggregate statistics.
  - Time blindness: the agent cannot judge elapsed time and may burn hours on a test run, so print progress rarely and give a `--fast` mode that runs a random 1% or 10% sample, deterministic per agent, random across agents.
  - Use a known-good ORACLE to isolate failures (compile most files with GCC, only some with Claude's compiler) so parallel agents fix different bugs.
  - Parallelism by simple file locks: claim a task by writing a file; git sync forces a second claimant to choose another; merge conflicts frequent but handled.
  - Fresh agents have no memory, so keep progress files and a running list of failed approaches.
  - Warns that passing tests does not mean done.
- CONFIRMED (https://hiroyukitsunoda.itch.io/cut-the-count/devlog/1778075/postmortem-making-cut-the-count-in-four-days-with-claude-code): a four-day Unreal C++ game with Claude Code. The agent could judge layout from screenshots but not lighting taste; it could not hear, and used waveform loudness every 0.1 s instead; the developer decided by listening. One whole test was invalid because the agent ran a BUILD MADE BEFORE THE FIX ("check that the build being tested contains the fix"). The agent's own screenshot tool stalled the game (PNG compression on the game thread, about 125 ms), a measurement artefact mistaken for a game fault. Shipping builds write no logs, so stalls were diagnosed indirectly. A single-frame check hid that a comment feed had become an even wall of text; counting every quarter second revealed it. Cold-start test on a fresh copy cut title wait from 22.0 s to 2.1 s. Work log grew to 2,732 lines and a lessons file to 234 lines. Simulated clicks did not reach UI buttons, so handlers were called directly.
- CONFIRMED (https://ccynzfgm.itch.io/the-hunting-experiment/devlog/1781840/directing-ai-to-build-my-first-game-the-hunting-experiment-postmortem): the loop was human plays, says what felt wrong in plain words ("the gun shakes too much"), agent fixes and verifies with screenshots and scripted input recordings of the player, human replays and decides keep or roll back. Recompiling some assets from scripts silently removed placed actors; a map captured only in the editor was empty in the packaged build ("editor is not the package" again); usage limits cost hours.
- Reading: three independent teams (this jam, CUT THE COUNT, Hunting Experiment) report the same four problems: stale build, audio unheard, editor differing from package, usage running out. None of them had deterministic replay; all used scripted input + screenshots. That is the gap (b) and (c) fill.
- UNCONFIRMED (search listings only, https://glama.ai/mcp/servers/@ahujasid/blender-mcp and others): Blender MCP servers are a socket addon plus a server; setup fragile on first run; reviewers say aesthetic judgement stays human; one project argues for a fixed tool API instead of raw Python exec because the addon runs on Blender's main thread. We already use Blender through its own MCP in this very session (raw `execute_blender_code` exists as "last resort" per its server instructions), so our Blender side is not a research gap. The engine's scene import should read a `.glb`/`.blend` export from disk, not depend on a live Blender session.

---

## 6. Keeping the codebase legible to LLMs

What the evidence supports, strongest first:

1. **Interface design moves results more than most things.** CONFIRMED (https://arxiv.org/html/2405.15793v3, SWE-agent, NeurIPS 2024, GPT-4 Turbo era; old model, direction probably holds): same model, same tasks, SWE-bench Lite % resolved: full interface 18.0; edit WITHOUT a linter guard 15.0; no edit command at all 10.3; summarised search 18.0 vs iterative search 12.0 vs no search 15.7; file viewer showing 100 lines 18.0 vs 30 lines 14.3 vs the whole file 12.7; last 5 observations 18.0 vs full history 15.0. Principles from the paper: simple few-option commands, compact actions, informative but concise feedback, automatic guardrails (a linter that rejects a bad edit). It also adds a message when a command prints nothing.
2. **Long inputs make models worse, even on easy tasks.** CONFIRMED (https://trychroma.com/research/context-rot, 18 models incl. Claude Opus 4/Sonnet 4): accuracy falls as input length grows with the task held fixed; one irrelevant but similar passage hurts; focused prompts of about 300 tokens beat the full 113k-token history on LongMemEval. Practical rule from the authors: include only what the task needs. (Older models; test ours.)
3. **A context file helps only for what the model cannot infer, and only if short.**
   - CONFIRMED (https://arxiv.org/abs/2602.11988, ICLR 2026, Claude Code and Codex tested): repository context files generally did NOT improve task success and raised cost by over 20% on average; repository overviews were not helpful; they are useful for non-standard practices.
   - CONFIRMED (https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals, Vercel's own eval of APIs NOT in the models' training data): no docs 53%; a skill available 53% (never invoked in 56% of cases); skill with explicit instructions 79%; an always-loaded compressed docs INDEX of 8 KB (cut from 40 KB with no loss) 100%. Key line was telling the agent to prefer retrieval over its memory.
   - CONFIRMED (https://code.claude.com/docs/en/best-practices): CLAUDE.md should hold only what Claude cannot work out from the code, staying under about 200 lines; rules that can have no exception belong in hooks, not prose; "Claude said it was done and it wasn't" is usually missing a check it can run.
   - Our engine is the "API not in training data" case, so a generated compact reference IS justified, while architecture prose is not. Our jam's CLAUDE.md went 339 to 45 lines and 46 documents were archived (CONFIRMED, LESSONS sec 0).
4. **One generated reference file.** Design (mine, built on 2 and 3): `engine docs` writes `ENGINE_API.md` plus `engine.d.ts` from the code itself (so it cannot drift): every command with one example call and one example output; every TypeScript API with signature, units, and one line of meaning; every tunable with default, range, unit, and who reads it. Keep the always-loaded index near 8 KB and put detail in per-module files the index points to.
5. **Typed interfaces.** The `.d.ts` is both the reference and a guardrail: a strict TypeScript check after every edit is the linter guard SWE-agent found worth 3 points (15.0 vs 18.0), and Claude Code can enforce it with a `Stop` hook that exits 2 so the turn cannot end until `tsc` passes (CONFIRMED in the best-practices page; blocks at most 8 times in a row before the harness overrides). Type-constrained decoding research (UNCONFIRMED here, search snippet, https://arxiv.org/abs/2504.09246v1) halved compile errors but is about local-model decoding, not agents; no study comparing agent success in typed vs untyped languages was found.
6. **Errors written for agents.** CONFIRMED (Anthropic tool-writing post, section 2.2) say what is wrong and what to change, with a correct example. CONFIRMED (Beckett, section 1): refuse an impossible action and name the blocker; read back every write and reject unknown names ("false success" was their bug). Examples for ours: `ERROR unknown tunable 'parry.windw'. Did you mean 'parry.window_ms'? Range 40-400. Try: engine set parry.window_ms 220`.
7. **Logs as structured data, small on screen.** CONFIRMED (Carlini; Riot): one summary line plus a path to a JSON Lines event file; ERROR and reason on one line; change-only state logs; first divergence only. Always print the build hash, replay file, and seed at the top of every run.
8. **Self-describing commands.** CONFIRMED (Zechner README approach; Bevy `rpc.discover` per search snippet; Anthropic tool post): `engine help` (names plus one line each, under 40 lines), `engine help <verb>` (usage, one example, output shape), `engine status` (build hash, dirty flag, mode, tick, what is paused and why, the last claim states). Add `--json` for machines and a default short text for agents; add a `--fast` sampling mode (Carlini).
9. **File size.** The direct evidence is weak. UNCONFIRMED: one 2026 study (search snippet only, https://arxiv.org/pdf/2604.23340) reports success rising then falling as file/function size grows. CONFIRMED indirectly: Claude Code's Read returns up to 2,000 lines by default (this session's tool description) and caps tool output at 25,000 tokens (Anthropic tool post); SWE-agent's 100-line window beat whole-file view 18.0 vs 12.7. My design rule, flagged as a guess: aim for files of 200-400 lines, hard stop at 800 (a file the agent can read whole, in one call, with room left); one subsystem per file; names that grep well; no generated code in source folders the agent reads.
10. **Do not rely on prose.** CONFIRMED (best-practices page): a guideline can be ignored by the model; a hook cannot. Put the "never run heavy while he plays" rule and "typecheck before done" in hooks (section 5.3, 8).

---

## 7. What to record automatically so process documents are not needed

Evidence for the need (CONFIRMED): the jam's documents grew until deleted (CLAUDE.md 339 to 45 lines; 46 documents archived); CUT THE COUNT's work log reached 2,732 lines; two independent games lost tests to a stale build (CUT THE COUNT, jam); "console switches set while testing outrank code and persist across play sessions" and "candidates sat off behind switches", "approved look existed only in test films" (jam, LESSONS sec 12-13); "Shipping builds write no logs" (CUT THE COUNT). Prior art for each field is thin; the list below is my design, justified by those failures.

**A. Build manifest** (`manifest.json`, written at start of EVERY run, and embedded in every capture, log and replay):
- git commit, dirty flag plus a hash of the uncommitted diff, build time, compiler, flags; the engine's own version; content/asset bundle hash.
- Every tunable and switch with its VALUE and its SOURCE (default / text file / command line / live override), and a list of everything that differs from default. Live overrides are NOT persisted unless written to the text file (the jam's persistence bug).
- Mode flags: headless, render on/off, cold start (no shader/PSO cache), fixed timestep, seed.
- Hardware: GPU, driver version, CPU, monitor refresh (images and timings depend on them).
- Why: the stale-build failure; "which switches were on when he played"; reproducing a replay.

**B. Human play ledger** (`ledger/play.jsonl`, one line per session, written by the play instance without anyone asking):
- start/end time, build hash, manifest hash, machine, input device, whether windowed/fullscreen, duration, replay file name, marks (his "M" key, the jam's, with the sim frame and a one-line state), and optional one line of notes typed or spoken at the end.
- Frames dropped / worst frame time / frames over 20 ms (the human's own machine, the only valid frame-time evidence).
- Never edited by agents; agents may read it. This is "what has been played, when" without a status document.

**C. Replays tied to build hashes:**
- Each recording holds: manifest hash, seed, every uncontrolled input per tick (keyboard/mouse/pad AND the variable inputs Riot recorded: clock if variable, window focus, any async completion), plus periodic state hashes (Riot, Factorio CRC) so divergence is detected at the first bad tick, not at the end.
- Store inputs two ways: absolute (tick, button) and EVENT-RELATIVE (button pressed 143 ms after enemy tell 'overhead_1' started). Event-relative lets a recording survive tuning changes that shift enemy timing, where absolute replays would "fail" falsely. This is my design response to the academic warning that record-and-playback suites are costly to maintain (UNCONFIRMED snippet, https://core.ac.uk/download/275908787.pdf) and to Riot's rule that a replay is only exact on the build that made it (UNCONFIRMED as to Riot's wording; logical consequence of their determinism rules).
- When a new build diverges: report the first divergence tick, the field, old vs new value, and the git diff range, then classify as "intended" (re-baseline, with a recorded reason) or "regression".

**D. Evidence and claim ledger** (`claims.jsonl`), the replacement for status pages:
- A claim is an id, a one-line text, the files/systems it depends on, and its state: `built` (compiled, automated checks green on build X), `framed` (a capture set or numeric report exists for build X, with file paths and an image hash; the agent's description is stored but is not proof), `heard` (audio: human listened) , `played` (a human ledger entry on build Y marks it, or a mark with a note).
- Each state carries the manifest hash it was earned on. A later build keeps `built`/`framed` only if re-run checks pass; keeps `played` only if the replay of that human session on the new build matches the old state hashes for the claim's region AND the claim is not about look/sound (state hashes do not cover pixels or audio), otherwise it drops to `built` and appears in a "needs the human" list sorted by risk. (Design idea; it is the payoff of determinism: a human's play session stays valid across builds when the replay proves nothing it depends on changed. Whether that is safe enough is for the director to decide; the safe default is demote.)
- `engine claims` prints the list: claim, state, build, age, one line why demoted. That is "the one page of state", generated, never hand-edited.

**E. Run log** (`runs/<id>/`): command, manifest hash, wall time, first-divergence report, summaries, captures, replay used. Pruned automatically by age (keep failures longer than passes).

**F. Token and time**: each command prints its own wall time and output size; `engine status` shows how many captures were taken this session; a per-session budget in the manifest (images allowed) to keep an agent from spending the usage window on pictures. (Mine; the jam lost nine research passes to usage limits (CONFIRMED, LESSONS sec 13) and Carlini's team spent about 2 billion input tokens (CONFIRMED).)

---

## 8. Critique of the planned answers (a)-(f) against the evidence

(a) Text state with images on request: SUPPORTED (Beckett, Pokemon harness reports, Carlini, Anthropic tool post). One caution: GameDevBench found graphics/animation tasks the lowest success (31.6% vs 46.9% gameplay) and the lift came from visual feedback; the jam's three-armed video passed numbers and failed looks. So "on request" must be cheap and routine for visual claims, not a rarity. Rule: numbers decide logic and timing; a contact sheet is REQUIRED before any pose/look claim is marked `framed`.

(b) Record every human session as inputs; replay headless from any camera/speed; recordings become the test suite: STRONGEST idea in the list (Riot, Beckett, Factorio). Two cautions. (1) As a REGRESSION suite across a game under constant tuning, absolute-timed input recordings will fail for innocent reasons (a parry pressed at the old tell time); needs event-relative timing and an explicit re-baseline step (section 7C). As a REPRODUCTION tool (re-watch what he did from another camera, find the exact frame) it works without that. (2) Determinism must be built from day one (one clock, one PRNG, ordered containers, no uninitialised floats, single-threaded sim, no wall-clock in logic); Riot needed years to retrofit, and saw divergence rise across OS/machines. Promise exactness only for same binary, same machine class. The embedded TypeScript runtime is part of this: no `Date.now`/`Math.random` in game logic, no GC-observable behaviour (UNCONFIRMED, general knowledge; verify on the chosen runtime).

(c) One binary, dev = shipping + flag: STRONGLY SUPPORTED by the jam's "editor is not the package", CUT THE COUNT, Hunting Experiment. Add a `--cold` mode (no shader/PSO caches), because first-launch stalls were real (jam: 8 fps for 40 s; CUT THE COUNT: 22 s to 2.1 s title wait). The agent surface should be a flag-enabled local pipe, not compiled out.

(d) Small headless instances per agent, pause when the human plays: SUPPORTED, but too narrow. The biggest PC loads the agents cause are COMPILES, Blender, ffmpeg and bakes, not engine instances (the jam: three editors held 16 GB GPU memory, RAM 56 of 64 GB). The gate must cover any heavy command: a heartbeat file from the play instance, a Claude Code PreToolUse hook that blocks heavy commands while it is fresh (hooks are deterministic; CONFIRMED in best-practices), and a Job Object with a CPU cap for anything agents start (CONFIRMED API). Also no evidence exists that idle-priority GPU work is harmless (UNCONFIRMED), so pause rather than deprioritise.

(e) Everything live-tunable and saved as text: SUPPORTED (the jam's 200+ cvars were "the cheap win"). Add source-of-value tracking and a startup list of non-default values, or the jam's "switches outrank code and persist" and "candidate behind a switch nobody saw" will recur.

(f) Evidence-backed claim states (built / framed / played): SUPPORTED by the jam ("built, framed; not played", "measured, not heard") and by two stale-build stories. Add `heard`, bind every state to a build/manifest hash, make demotion automatic (7D), and note that `played` over a video stream does not count for timing (jam: Moonlight).

Missing from (a)-(f) and worth adding: a time-blindness guard and `--fast` sampling (Carlini); a calibration set of KNOWN-BAD clips and images for every metric (jam: numbers can look fine on a broken clip); an hook-enforced `verify` before an agent may say done.

---

## 9. The ten engine features that would most reduce the listed failures, ranked

Cost guesses are for one director plus agents, in working days of agent time, and are UNCONFIRMED guesses. The jam found its estimates "ran two to three times over" (CONFIRMED, LESSONS sec 4), so read each as "multiply by 2 to 3 for a safe plan". "PoC" = must exist in the very first proof of concept.

Failure key: S = agent cannot see/hear/feel; C = "it works" from small stills; B = tuned by a bot; E = editor differs from package; P = one heavy editor blocks parallel agents; L = agents loading the PC while he plays; U = usage limits; D = process documents grow; H = the human's playtime is scarce.

| # | Feature | Fixes | Cost | PoC? |
|---|---|---|---|---|
| 1 | Deterministic sim core + input recorder + headless replay with per-tick state hash, change-only JSON state log, first-divergence report, and a run-twice self-check (Riot, Factorio, Beckett). One clock, one PRNG, single-threaded logic, ordered containers, no wall-clock in logic. | S C B H P | 2-3 weeks (days if designed in from the first line; months if retrofitted) | YES. Cannot be retrofitted. |
| 2 | One binary, dev = shipping + flag; a local agent pipe/CLI (`engine <verb>`), `--no-render` default for tests, `--cold` (no caches) mode. | E P | 1 week | YES |
| 3 | Self-describing agent surface: `engine help / status / describe`, concise-or-detailed switch, big output to a file and the path returned, errors that name the fix, a generated `ENGINE_API.md` + `engine.d.ts`, `--fast` sampling, wall time on every command (Anthropic tool post, Carlini, Vercel eval). | S U C D | 1 week for the first verbs, then ongoing | YES (minimal set) |
| 4 | Capture kit: named fixed cameras in a text file, contact sheet/strip around an event with burnt-in frame numbers, hand/blade close-ups, image diff returned as a number plus a crop, run at a headless camera at any speed. | S C | 1-1.5 weeks (needs the headless render path) | YES (one sheet of one pose) |
| 5 | Build manifest + claim ledger: manifest.json on every run (commit, dirty hash, every switch with its source, hardware), claims with `built / framed / heard / played` bound to a manifest hash, automatic demotion, `engine claims` as the only status page. | C D H | 4-6 days | YES manifest; claims can follow in the second month |
| 6 | Play recorder: every human session auto-recorded with manifest, replay file, frame-time record and his mark key (M) with a state line; ledger of plays, never agent-edited. | H S D | 2-3 days after #1 | YES (his first play is the most valuable data) |
| 7 | Lab gate: play-instance heartbeat file, cooperative pause in every instance, a Claude Code PreToolUse hook that blocks heavy commands (compile, bake, render, ffmpeg, Blender) while the heartbeat is fresh, Job Object with CPU cap and kill-on-close for agent-started work, process/GPU idle classes as a second layer. | L P U | 3-5 days | YES (heartbeat + hook + pause) |
| 8 | Feel probes on the replay: per-hit timing chain (tip-nearest frame, damage frame, hit-stop span, sound and effect starts, as ms offsets), input-to-action latency by input, and a PARRY OFFSET SWEEP (shift one input by -150..+150 ms, table the outcomes). | S B C | 1-2 weeks | NO for the full kit; YES for the event log it reads from. Sweep prototype as soon as #1 works (cheap). |
| 9 | Animation and audio metric kit WITH known-bad calibration clips: foot-skate ratio and max speed, p99 jerk, joint-limit excess, penetration depth, identical-frame percent, blade-tip distance; loudness, true peak, onset-vs-hit offset in ms. Each metric ships with a clip that must fail it. | S C | 1-2 weeks including the calibration set | PARTLY: blade-tip distance and one pose metric. Rest later. |
| 10 | Golden outputs and re-baselining: per-scenario state hash and golden image, `verify --changed` (only what a diff touches), a Stop hook so an agent cannot say done until verify is green, first-divergence classification (intended vs regression), event-relative recordings so tuning does not break them. | C B D | 1-2 weeks | NO (needs stable content), BUT the replay format must store event-relative timing from the start. |

Total if all are built: roughly 12-18 working weeks of agent time at the stated guesses before the 2-3x allowance; the PoC slice (rows 1, 2, 3-minimal, 4-minimal, 5-manifest, 6, 7-minimal) is about 6-8 weeks. UNCONFIRMED; treat as order of magnitude.

### Why this order
- #1 first because nearly every other feature reads from it, and it is the one thing that cannot be added later (Riot spent years retrofitting; Factorio built it in).
- #2 and #3 are cheap and remove the editor-versus-package failure and most token waste.
- #4 and #8 are what turn "looks right / feels right" claims into numbers or sheets; #9 makes the numbers trustworthy.
- #5-#7 are the process-document replacement and the human-protection layer; they are cheap and they are what he will notice first.

### Prior art most worth copying (ranked)
1. Riot's determinism series (three posts): the rule "find every uncontrolled input, remove it or record it", the change-only JSON state log and first-divergence diff, the fault-injection tricks (https://www.riotgames.com/en/news/determinism-league-legends-implementation , .../fixing-divergences).
2. Beckett (Godot MCP): structured `ui_snapshot`, `since_hash` re-check at about 44 tokens, frame-stamped input record/replay, pass^k, `run_all since=<git ref>`, writes read back, `render_probe` after a 37-minute misdiagnosis (https://forum.godotengine.org/t/beckett-zero-sidecar-mcp-server-for-godot-4-2-the-ai-sees-and-optionally-playtests-your-game/141177/1; author sells it, numbers self-reported).
3. Carlini's harness lessons: few lines on screen, details to logs, `--fast` sample, an oracle, simple file locks (https://www.anthropic.com/engineering/building-c-compiler).
4. Anthropic's tool-writing guide and the Claude Code hook/Stop-hook mechanism for forcing a check before "done" (https://www.anthropic.com/engineering/writing-tools-for-agents , https://code.claude.com/docs/en/best-practices).
5. SWE-agent's agent-computer-interface ablations (guard rails and compact views beat raw access) (https://arxiv.org/html/2405.15793v3).
6. Vercel's eval: a small always-loaded index of a new API beats on-demand skills (https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals).
7. The NVIDIA Kimodo metric definitions for foot skate (https://research.nvidia.com/labs/sil/projects/kimodo/docs/benchmark/metrics.html) and FLIP for image difference (https://github.com/NVlabs/flip).

### Things to test in the first two weeks (cheap, settle open claims)
1. Can the model still judge a pose from a 12-frame contact sheet at 320x180 (about 920 tokens)? Test on three known-bad clips (the jam's three-armed video, a backward-bent finger, a foot skate). If not, find the smallest size that works.
2. Does an idle-priority headless instance move a foreground game's 99th percentile frame time? Measure with the human's game and our own play instance (no published data found).
3. Is the embedded TypeScript runtime deterministic across two runs and a rebuild (random, time, iteration order, float functions)?
4. How many absolute-timed recordings survive a 20 ms tuning change? (Sizes the need for event-relative timing.)
5. Does his play-instance frame-time record agree with PresentMon on the same session? (Calibrates the in-engine latency/pacing numbers.)

### Sources I could not read in full (so only UNCONFIRMED claims rest on them)
Sea of Thieves GDC slides (members-only); Croteam (nothing found); Chroma and SWE-agent were read; GameDevBench read only through the preprint v1 (figures differ across versions); the motion-generation survey's metric section (PDF unreadable by the fetch tool); PresentMon docs; NVRHI headers; Repp's tapping review. The Microsoft API pages for GPU priority, D3D12 queue priority, QUNS states and Job Object CPU rate were read directly.
