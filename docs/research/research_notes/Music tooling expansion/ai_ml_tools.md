# AI/ML tools for an LLM that composes, produces and evaluates game music headless on Apple Silicon (as of 2026-10-16)

Scope note: about 25 primary pages (GitHub READMEs, Hugging Face model cards, license files, vendor pages) were fetched or searched on 2026-10-16. Where a fetch summary could not confirm a fact, it is in Gaps. Licensing rule used throughout: **anything whose output ends up in the game's audio must allow commercial use of outputs; analysis-only tools that never put a sample in the game are a lower bar** (see Inferences per section).

## 1. Better transcription than Basic Pitch (multi-instrument, piano, drums, chords/key/beat, structure)

### Takeaway
Basic Pitch stays the safe default (Apache-2.0, CoreML on Mac, but "works best on one instrument at a time"), so the real upgrade is **separate first, then transcribe each stem**. For specialised parts: ByteDance piano transcription (Apache-2.0, CPU inference, but archived Dec 2025), YourMT3+ for multi-instrument (GPL-3.0 code, CUDA-oriented demo), ADTOF for drums (CC BY-NC-SA), and allin1 (MIT) for beats/downbeats/sections. Several analysis tools carry non-commercial model licenses (madmom models, ADTOF, MERT); that only matters if their output is shipped, which transcriptions of reference tracks are not.

### Cited Findings
- **Basic Pitch**: Apache-2.0; on macOS CoreML is installed by default, and the loader tries TensorFlow, then CoreML, then TFLite, then ONNX; "works best on one instrument at a time"; the README notes M1 support for Python 3.10 only — [spotify/basic-pitch](https://github.com/spotify/basic-pitch)
- **YourMT3 / YourMT3+**: "multi-task and multi-track music transcription for everyone"; YourMT3+ published at MLSP 2024 with arXiv paper, Colab and HF Spaces demo; code GPL-3.0; no weight license stated; latest dated news 2024-11; leaderboard badges for multi-instrument transcription, Slakh2100 and ENST-Drums — [mimbres/YourMT3](https://github.com/mimbres/YourMT3)
- **ByteDance piano transcription (Kong et al.)**: Apache-2.0; transcribes onsets, offsets, frames, velocity and sustain pedal; MAESTRO test frame AP 0.9285; CPU inference supported (`device='cpu'`); pip package `piano_transcription_inference`; **repository archived 2025-12-08, read-only** — [bytedance/piano_transcription](https://github.com/bytedance/piano_transcription)
- **ADTOF (drum transcription)**: 359 hours of drum-annotated music; 5 drum classes per frame; repository content CC BY-NC-SA 4.0; tested on macOS Ventura, Python 3.10; a separate ADTOF-pytorch project needs "only pytorch" (no TensorFlow/Keras/madmom) — [MZehren/ADTOF](https://github.com/MZehren/ADTOF)
- **allin1 (All-In-One music structure analyzer)**: outputs tempo, beats, downbeats, beat positions, and functional segments labelled intro/outro/break/bridge/inst/solo/verse/chorus (Harmonix labels), plus frame activations and embeddings at 100 FPS; MIT license; needs NATTEN ("macOS will auto-install") and madmom from GitHub; device CUDA else CPU; benchmark RTX 4090: 10 songs (33 min) in 73 s; no Apple Silicon timing given — [mir-aidj/all-in-one](https://github.com/mir-aidj/all-in-one)
- **madmom**: source code BSD; **model and data files CC BY-NC-SA 4.0** ("contact Gerhard Widmer" for commercial use) — [CPJKU/madmom](https://github.com/CPJKU/madmom)
- **Essentia**: AGPL-3.0; supports Linux, macOS, Windows, iOS, Android; the README lists pip wheels only for Linux x86_64/i686 — [MTG/essentia](https://github.com/MTG/essentia)
- **YuE repo news** mentions a "SheetSage2" arXiv announcement dated 2026-10-06 (SheetSage is a lead-sheet/melody+chord transcriber); not verified beyond that README line — [multimodal-art-projection/YuE](https://github.com/multimodal-art-projection/YuE)

### Inferences
- Recommended transcription stack for references: (1) separate with a RoFormer/Demucs model (section 2); (2) piano stem → ByteDance piano transcription (it is the only one here with velocity + pedal, and it runs on CPU); (3) other pitched stems → Basic Pitch per stem (already installed); try YourMT3+ on CPU/MPS for full mixes as a comparison, accepting it is a research codebase; (4) drums → ADTOF-pytorch; (5) tempo/downbeats/sections → allin1 (gives the LLM a bar grid and "verse/chorus/break" map of a reference cue, which is the most useful thing for structure study).
- Non-commercial model licenses (madmom models, ADTOF, MERT) are acceptable for studying reference tracks because nothing they output is shipped; the conservative line is: never ship audio or MIDI produced by a non-commercial model, and record which tool produced each transcription.
- The ByteDance piano repo being archived means pin the pip version; it will not receive fixes.

### Gaps
- No primary numbers found comparing YourMT3+ vs MT3 vs Basic Pitch (the README has badges, not figures); the arXiv paper should be read for them.
- Whether YourMT3+ runs on MPS was not confirmed; its weight license is unstated.
- Omnizart, BeatNet, and Essentia's chord/key algorithms and model licenses were not fetched (budget); Omnizart is believed to be unmaintained since ~2022, unverified.
- Essentia Apple Silicon wheels unconfirmed.

## 2. Stem separation beyond Demucs (BS-RoFormer / Mel-RoFormer, SCNet; choir/strings/synths)

### Takeaway
`python-audio-separator` (MIT) is the headless way to run UVR's model zoo on a Mac: MDX via CoreML, and Demucs/RoFormer via PyTorch MPS. BS-RoFormer checkpoints lead its vocal table (about 12.9 dB SDR vocals). For multi-stem, MVSEP's "BS Roformer SW" (vocals/bass/drums/guitar/piano/other) is a clear step up on piano and guitar, but strings separation is still weak everywhere (MVSEP strings model about 5.4 dB SDR), and no dedicated choir or synth stem models were found.

### Cited Findings
- **python-audio-separator**: supports MDX (.onnx), VR (.pth), Demucs (.yaml), MDXC/RoFormer (.ckpt/.yaml) models, mostly from UVR; on Apple Silicon (macOS Sonoma+, M1 or newer) MDX uses CoreML and VR/Demucs/RoFormer use PyTorch MPS; MIT license — [nomadkaraoke/python-audio-separator](https://github.com/nomadkaraoke/python-audio-separator)
- Top vocal models in its list: `model_bs_roformer_ep_317_sdr_12.9755.ckpt` (vocals 12.9, instrumental 17.0, the CLI default), `model_bs_roformer_ep_368_sdr_12.9628.ckpt`, `vocals_mel_band_roformer.ckpt` (12.6), `melband_roformer_big_beta4.ckpt` (12.5), `mel_band_roformer_kim_ft_unwa.ckpt` (12.4); multi-stem in the list: `htdemucs_6s` (vocals/drums/bass/guitar/piano/other) and 4-stem Demucs variants; no strings or synth models listed — [python-audio-separator](https://github.com/nomadkaraoke/python-audio-separator)
- **MVSEP BS Roformer SW** (6 stems: bass, drums, guitar, piano, vocals, other), default for new MVSEP users; guitar SDR 9.05 and piano 7.83 vs earlier 7.51 and 6.20; MVSEP's separate **Strings** model rose from 3.84 to 5.41 SDR — [MVSEP news 64](https://mvsep.com/news/64?lang=en)
- MVSEP is a hosted service; a third-party Replicate wrapper offers a 6-stem BS-RoFormer mode (paid API) — [Replicate cottom/bs-roformer](https://replicate.com/cottom/bs-roformer/api)

### Inferences
- For the Devilman Crybaby / Ushio references (electronic, synth-heavy, vocals, drums), the practical pipeline is: BS-RoFormer vocals/instrumental split → htdemucs (or htdemucs_6s) on the instrumental for drums/bass/other. Synths will land in "other"; there is no reliable synth-only separator, so the LLM should treat "other" as "pads + leads + strings" and transcribe it with Basic Pitch.
- Choir: a vocal RoFormer will pull choir into the vocal stem along with lead vocals; there is no choir-vs-lead model in what was found.
- Strings stay weak (about 5 dB SDR at best), so string-line transcriptions from mixes should be treated as approximate.
- Licenses of individual UVR community checkpoints vary and were not checked; since separation output is only analysed (not shipped), this is low risk.

### Gaps
- Whether the BS Roformer SW checkpoint is downloadable/usable in python-audio-separator (`audio-separator --list_models` is the way to check) was not confirmed.
- SCNet was not researched (budget).
- The page's "PyTorch 2.13 or newer" requirement for Apple Silicon looked odd and was not double-checked.

## 3. An "ear" for the LLM: audio-language models and embeddings

### Takeaway
The strongest open, commercially licensed "ear" found is **Qwen3-Omni-30B-A3B-Captioner** (Apache-2.0; describes music, instruments, style; audio-only input, 30 s recommended). **Music Flamingo** (NVIDIA + UMD, Nov 2025) is music-specialised but **non-commercial research only**. For similarity to the user's favourite tracks, LAION-CLAP (CC0 repo, music checkpoints) and MERT (CC BY-NC 4.0) embeddings are cheap to compute, but an embedding distance measures "sounds like the same genre/timbre", not "is good"; useful as a regression check and a nearest-reference finder, not as a quality score.

### Cited Findings
- **Qwen3-Omni-30B-A3B-Captioner**: Apache-2.0 per the Qwen3-Omni technical report; describes "speech and environmental sounds to music and cinematic sound effects"; single-turn, one audio input, no text prompt, text output; recommend audio of 30 s or less — [Qwen3-Omni report arXiv 2509.17765](https://arxiv.org/abs/2509.17765); [HF model card](https://huggingface.co/Qwen/Qwen3-Omni-30B-A3B-Captioner)
- **Qwen2-Audio-7B-Instruct**: Apache-2.0; about 8B params; voice-chat and audio-analysis modes; the card does not mention music analysis specifically — [HF Qwen2-Audio-7B-Instruct](https://huggingface.co/Qwen/Qwen2-Audio-7B-Instruct)
- **Music Flamingo**: large audio-language model for music understanding, introduced Nov 2025 with University of Maryland; tracks up to about 10 min (longer is truncated); **non-commercial research use only**; a newer checkpoint has been released; UMG announced a partnership with NVIDIA in Jan 2026 — [HF nvidia/music-flamingo-hf](https://huggingface.co/nvidia/music-flamingo-hf); [UMD CS news](https://www.cs.umd.edu/node/27784); [Music in Africa on UMG–NVIDIA](https://www.musicinafrica.net/node/380588)
- **LAION-CLAP**: repo CC0-1.0; music-only checkpoint `music_audioset_epoch_15_esc_90.14.pt` (GTZAN 71%), `music_speech_epoch_15_esc_89.25.pt` (69%), `music_speech_audioset...` (51%); input 48 kHz; `laion-clap` pip package with `get_audio_embedding_from_filelist`; releases called "temporary", last dated update 2023-04-07 — [LAION-AI/CLAP](https://github.com/LAION-AI/CLAP)
- **MERT-v1-330M**: CC BY-NC 4.0; 24 kHz; 24 transformer layers, 1024-dim, 25 layers of representations; best layer varies by task — [HF m-a-p/MERT-v1-330M](https://huggingface.co/m-a-p/MERT-v1-330M)
- allin1 also exports 100 FPS embeddings usable for similarity — [all-in-one](https://github.com/mir-aidj/all-in-one)

### Inferences
- Embedding distance as a proxy: CLAP and MERT embed genre/timbre/instrumentation; they will say a cue "moved toward" or "away from" Ushio's palette, which is a real, measurable signal when comparing two renders of the same cue. They will not detect a bad melody, a weak drop, or a mix problem, and they average over time (losing structure). Recommended use: (a) nearest-reference lookup ("this render is closest to Devilman track 7"), (b) a regression alarm when a mix change moves a cue far from its previous approved render, (c) per-section embeddings aligned to allin1 sections. Never present a CLAP score to the user as "quality".
- A 30B MoE captioner is heavy for a Mac; it would need a quantised build (MLX or llama.cpp-style) to be practical. Its "30 s" limit fits per-section critique well.
- Music Flamingo looks like the most music-literate "ear", and using it privately to describe the team's own renders is research-like, but its non-commercial license makes it a grey area for a commercial game's production process; ask the user or avoid.

### Gaps
- No Apple Silicon run reports were found for Qwen3-Omni Captioner or Music Flamingo (quantised MLX availability unverified).
- SALMONN, MU-LLaMA and LP-MusicCaps were not fetched (budget); they are older (2023–2024) and likely superseded by Qwen3-Omni / Music Flamingo, unverified.
- No published study was found validating CLAP/MERT distance against human preference for game-music fit.

## 4. Mixing/mastering analysis and assistants

### Takeaway
**Matchering** (GPL-3.0, pip) is a ready, CPU-only reference-mastering tool that matches RMS, frequency response, peak and stereo width to a reference; ideal as an "after the mix, match Ushio's master" step, and GPL is not a problem for an offline tool whose output (audio) is not code. **Diff-MST** (reference-based multitrack mixing) is research code, CC BY-NC-SA, CUDA-implied, and has no confirmed pretrained weights: not practical yet.

### Cited Findings
- **Matchering**: matches TARGET to REFERENCE "with the same RMS, FR, peak amplitude and stereo width"; Python 3.8+, 4 GB RAM; `pip install -U matchering`; `mg.process(target, reference, results=[mg.pcm24(...)])`; GPL-3.0; 408 commits, 33 open issues — [sergree/matchering](https://github.com/sergree/matchering)
- **Diff-MST** (Vanka et al., ISMIR 2024): applies a reference song's mixing style to a multitrack via a differentiable mixing console; CC BY-NC-SA 4.0; README does not say pretrained weights are provided; example commands use `CUDA_VISIBLE_DEVICES` — [sai-soum/Diff-MST](https://github.com/sai-soum/Diff-MST)

### Inferences
- Matchering's own analysis (its EQ curve between target and reference) is the "tonal-balance comparison" the pipeline needs; the team could also compute the same thing directly (averaged spectra in 1/3-octave bands vs references) with numpy + pyloudnorm, which keeps the LLM in control of each EQ move instead of handing mastering to a black box.
- GPL-3.0 on Matchering governs its code, not the audio it outputs; using it offline in the build pipeline does not put GPL code in the shipped game.
- Diff-MST's non-commercial license would make its mixes unshippable even if it ran; skip.

### Gaps
- pyloudnorm and automix-toolkit (Steinmetz) were not fetched; pyloudnorm is believed to be MIT and CPU-only, unverified here.
- No maintained, commercially licensed automatic-mixing model was found.

## 5. Symbolic composition models (idea generators, variation)

### Takeaway
The useful ones are infilling/accompaniment models, not text-to-song: **Anticipatory Music Transformer** (Apache-2.0 code; Stanford CRFM weights on HF) can generate accompaniment to a given melody and infill spans, which maps onto "give me 4 variations of bars 9–12". **text2midi** (MIT code, runs on MPS/CPU) produces MIDI from text but scored low on key and chord adherence (2.50/7 on chords). Neither should be expected to beat the LLM's own composing; they are variation sources.

### Cited Findings
- **Anticipatory Music Transformer** (arXiv 2306.08620): accompaniment for an isolated melody by passing it as controls to `generate`; infilling via a Colab; Apache-2.0 code; model `stanford-crfm/music-medium-800k` on HF; sample code calls `.cuda()`; no training code (points to Levanter) — [jthickstun/anticipation](https://github.com/jthickstun/anticipation)
- **text2midi** (AAAI 2025): text → MIDI; MIT code; inference picks CUDA, then MPS, then CPU (`requirements-mac.txt`); listening study 1–7: musical quality 4.62, key 3.64, chords 2.50, tempo 5.42, below ground truth on every item; correct key 33.6% on MidiCaps test — [AMAAI-Lab/Text2midi](https://github.com/AMAAI-Lab/Text2midi)

### Inferences
- Anticipatory Music Transformer is the best fit for an LLM pipeline: the LLM writes melody and form, the model proposes accompaniments or infills that the LLM then filters with its own theory checks. `.cuda()` in examples is likely a one-line change to `mps`/`cpu` for a medium model, but unverified.
- text2midi's weak chord/key adherence means it adds little over the LLM writing MIDI directly.
- Weight licenses for both were not stated on the pages; check the HF model cards before any generated MIDI ends up in a shipped cue.

### Gaps
- MusicLang, Magenta (MusicVAE, Coconet), FIGARO and newer "MIDI-LLMs" were not fetched (budget). Magenta's classic models are believed to be Apache-2.0 but TensorFlow 1-era and unmaintained, unverified.
- No 2025–2026 head-to-head quality comparison of symbolic models was found.

## 6. Audio generation for textures, one-shots and stems; timbre transfer

### Takeaway
Ranked for commercial game use: **DiffRhythm** (Apache-2.0 code and weights, runs on macOS) and **ACE-Step** (Apache-2.0 code; v1.5 released 2026-01-28; runs on Apple Silicon at roughly 26 s per minute of audio on an M2 Max for v1) are the clean options. **Stable Audio Open** is free for commercial use under $1M annual revenue (Stability Community License; you own outputs; must register for commercial use) and is better at sound effects and textures than music, making it the best fit for "textures and one-shots". **MusicGen/AudioCraft weights are CC BY-NC 4.0** (not shippable). **YuE** weights are CC BY-NC 4.0 with an added permission for individual creators to monetise outputs, but companies must ask; needs a 24 GB NVIDIA GPU. **RAVE** code is CC BY-NC 4.0.

### Cited Findings
- **Stable Audio Open 1.0**: Stability AI Community License; up to 47 s, 44.1 kHz stereo; trained on about 486k CC0/CC-BY/CC-Sampling+ recordings from Freesound and FMA; "better at sound effects and field recordings than music"; cannot generate realistic vocals — [HF stabilityai/stable-audio-open-1.0](https://huggingface.co/stabilityai/stable-audio-open-1.0)
- **Stability Community License**: free for individuals/organisations under USD 1M annual revenue; commercial use requires registering with Stability; above 1M needs an Enterprise license; "you own outputs generated from the Core Models or Derivative Works" — [stability.ai/license](https://stability.ai/license)
- **AudioCraft (MusicGen/AudioGen) weights**: "Attribution-NonCommercial 4.0 International" — [audiocraft LICENSE_weights](https://github.com/facebookresearch/audiocraft/blob/main/LICENSE_weights)
- **ACE-Step**: diffusion + DCAE + linear transformer; Apache-2.0 code; benchmark for 1 minute of audio at 27 steps: RTX 4090 1.74 s, M2 Max 26.43 s; macOS users run with `--bf16 false`; max VRAM 8 GB since 2025-05-10; repainting, lyric editing, variations, LoRAs (Lyric2Vocal, Text2Samples); StemGen "Coming Soon"; **v1.5 released 2026-01-28**; weight license not stated in the README — [ace-step/ACE-Step](https://github.com/ace-step/ACE-Step)
- ACE-Step 1.5: a secondary article says weights are MIT and the model card states generated music can be used commercially; the Gradio app runs on Macs after switching from vLLM to PyTorch; an M2 MacBook Air 16 GB user ran it locally; a community MLX weights repo exists — [Creative AI News](https://www.creativeainews.com/articles/best-open-source-ai-music-models-2026/); [bioerrorlog M2 run](https://en.bioerrorlog.work/entry/ace-step-15-local-m2-macbook); [HF thepatch/acestep-1.5-mlx](https://huggingface.co/thepatch/acestep-1.5-mlx)
- **DiffRhythm**: "code and DiT weights ... Apache License 2.0"; min 8 GB VRAM with `--chunked`; "can now run on MacOS" (2025-03-11); songs up to 1m35s (base) or 4m45s (full); v1.2 on 2025-05-09 — [ASLP-lab/DiffRhythm](https://github.com/ASLP-lab/DiffRhythm)
- **YuE (now YuE2 in the README)**: code Apache-2.0; weights CC BY-NC 4.0 with creator permission (individual creators may monetise outputs; companies must contact for a commercial license); Linux, NVIDIA BF16 GPU, 24 GB VRAM; 48 kHz stereo — [multimodal-art-projection/YuE](https://github.com/multimodal-art-projection/YuE)
- **RAVE**: license CC BY-NC 4.0; trains on your own audio (at least 128 examples for the latent PCA); min GPU memory 8 GB (v2_small) to 32 GB (v3); realtime via nn~ (Max/PureData) with `--streaming` export; RAVE VST beta for Mac — [RAVE LICENSE](https://raw.githubusercontent.com/acids-ircam/RAVE/master/LICENSE); [acids-ircam/RAVE](https://github.com/acids-ircam/RAVE)

### Inferences
- Under the game's rule ("every sound generated by our own code and tools"), the cleanest generative use is **training or conditioning on the team's own synthesized sounds**: e.g. Stable Audio Open's audio-to-audio or a LoRA on own material, or ACE-Step repainting of own renders. RAVE is the ideal "train on our own sounds" tool in spirit, but CC BY-NC 4.0 on the code means its outputs in a commercial game are at best unclear; avoid unless IRCAM grants a license.
- Stable Audio Open: the game is presumably under USD 1M revenue, so it is usable after registering; it is the best of these for drones, risers, metallic textures and one-shots, which fit "pitch black, amber highlights" sound design.
- ACE-Step's 26 s per minute on M2 Max (v1) is workable for textures and stems in a batch pipeline. Confirm the v1.5 weight license from the HF card before shipping anything.
- MusicGen and YuE (company use) are excluded from shipped audio.
- DDSP was not checked; it is believed to be Apache-2.0 (Magenta) and TensorFlow-based, and would be the commercially clean "timbre transfer on own sounds" alternative to RAVE — verify before relying on it.

### Gaps
- ACE-Step 1.5 weight license not seen on a primary page (only a secondary article).
- Stable Audio Open Small and any newer "Stable Audio 3.0" open weights not checked (the license page lists Stable Audio 3.0 among Core Models).
- Whether the YuE README's "YuE2" and its date (October 2026) reflect a real new release was only seen through one fetch.
- DDSP status and license unverified.

## 7. Singing/choir synthesis for choir stabs

### Takeaway
Two workable routes: **DiffSinger (openvpi fork, Apache-2.0 code) inside OpenUtau** (free, headless-scriptable via its file formats, but each voicebank has its own license), or **Synthesizer V Studio 2 Pro** (paid; scriptable in JavaScript/Lua inside the app; paid voicebanks reportedly all allow commercial use of rendered audio). For choir *stabs* (short, wordless "ah/oh"), stacking several voicebank renders at different pitches/timings is the usual way; neither tool is a choir engine.

### Cited Findings
- **DiffSinger (openvpi)**: Apache-2.0; 44.1 kHz; variance models for pitch, energy, breathiness; rectified-flow sampling; OpenUTAU listed under "Deployment & production"; prohibits generating a person's voice without consent; 1,183 commits, active — [openvpi/DiffSinger](https://github.com/openvpi/DiffSinger)
- **Synthesizer V Studio 2 Pro**: scripting in JavaScript (ECMAScript 5.1) and Lua 5.4, scripts loaded from source — [SynthV Scripting Manual](https://resource.dreamtonics.com/scripting/); user scripts are a Pro feature; each voicebank's terms are in its license.txt; "at the time of writing all paid voices allow commercial usage of the rendered audio" (community forum guide, dated) — [SynthV forum guide](https://forum.synthesizerv.com/t/topic/6220); Lite voicebank terms differ from paid ones — [Reddit r/SynthesizerV](https://lr.sudovanilla.org/r/SynthesizerV/comments/1f5nfe3/syntesizer_v_pro_voices)

### Inferences
- SynthV's scripting runs inside the GUI app, so it is not truly headless; the LLM could write the project file (.svp is JSON) and a script, but rendering still needs the app. DiffSinger via its own inference scripts (or OpenUtau CLI) is the more headless path.
- For the game's rule ("generated by our own code"), a voicebank is a recorded human singer's voice, closer to a sampler instrument than to a recorded track; it fits the same category as the samplers already used, but the user should decide.
- Pick DiffSinger voicebanks whose license.txt explicitly allows commercial use and record that license in the repo next to any rendered stab.

### Gaps
- OpenUtau CLI/headless rendering and NNSVS status were not checked.
- No primary list of commercially licensed DiffSinger voicebanks was found; must be checked per voicebank.
- Synthesizer V's current EULA was not read directly.
