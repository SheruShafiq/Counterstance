# Sample libraries for a headless, script-driven music pipeline (Apple Silicon, 2026-10-16)

Scope: free or cheap libraries that would most improve an Ushio / Devilman Crybaby-style EBM score (arp hooks, choir chops as percussion, lone cello, tight spiccato in 7/8, roaring leads, hard drums), rendered with FluidSynth (SF2), sfizz_render (SFZ), or pedalboard/DawDreamer (VST3/AU). Rejected already: VSCO 2 CE (it is the same library sfzinstruments lists as "VS Chamber Orchestra: Community Edition") and the MuseScore General GM choir.

Headless legend used below: **SFZ** = sfizz_render, zero GUI. **VST3-OK** = a plugin confirmed to render from pedalboard. **VST3-state** = renders, but the patch has to be chosen once in the GUI (`show_editor`) and the state saved as bytes, then restored. **Locked** = needs a proprietary player that has known problems headless.

## 1. Can locked players (Kontakt, Decent Sampler, Spitfire, SINE) run headless? Can Decent Sampler be converted to SFZ?

### Takeaway
Spitfire's own plugin (BBC SO Discover, and so very likely LABS and the Originals) renders headless in pedalboard from v0.7.6 on. Kontakt is unreliable headless: the documented route is to open the editor once, pick the NKI, and save the state. Recent Kontakt 7.6 failed to open in both DawDreamer and pedalboard. The cleanest way around every locked format that isn't encrypted is ConvertWithMoss, which has a CLI and converts DecentSampler, unencrypted Kontakt NKI/NKM (versions 1 to 7), EXS and SF2 to SFZ for sfizz.

### Cited Findings
- pedalboard's VST3Plugin has `raw_state` ("A bytes object representing the plugin's internal state", usually XML), `preset_data` ("the current plugin state as bytes in .vstpreset format"), `load_preset(.vstpreset)` and `show_editor()` (main thread only, blocks until closed). Instruments render via `process()` with a list of MIDI messages. Instrument support arrived in v0.7.4. Warning: invalid state data can crash the process, and some VST3s "may throw errors, hang, generate incorrect output, or outright crash if called from background threads" — [pedalboard API reference](https://spotify.github.io/pedalboard/reference/pedalboard.html)
- Spitfire plugins on macOS produced no audio until a UI was shown. The maintainer reproduced it and fixed it in pedalboard **0.7.6**. A contributor then confirmed **BBC Symphony Orchestra Discover** works on Windows (and Orchestools Strings on Linux) — [pedalboard #233](https://github.com/spotify/pedalboard/issues/233)
- Some VST3 plugins don't apply preset data until the editor has been shown (open issue). Community workaround: `inst.raw_state = inst.raw_state; inst.load_preset(p); inst.raw_state = inst.raw_state` (tested with u-he Diva) — [pedalboard #394](https://github.com/spotify/pedalboard/issues/394)
- An open issue reports being unable to change instruments in BBC SO via MIDI messages. In practice, patch choice is GUI or state, not MIDI program change — [pedalboard #311](https://github.com/spotify/pedalboard/issues/311)
- Spectrasonics VST3s usually segfault on load in pedalboard — [pedalboard #346](https://github.com/spotify/pedalboard/issues/346)
- pedalboard's official compatibility list names only five plugins, with none of Kontakt, Decent Sampler, Spitfire, Vital or Surge on it — [COMPATIBILITY.md](https://github.com/spotify/pedalboard/blob/master/COMPATIBILITY.md)
- DawDreamer author on Kontakt: "There isn't a straightforward way to load an NKI file". The two options are replacing the default `kontakt_def.nkm`, or `open_editor`, choosing the NKI, saving the state and reloading it on later runs — [DawDreamer #133](https://github.com/DBraun/DawDreamer/issues/133)
- Kontakt 7.6 does not open in DawDreamer. A user reports pedalboard has the same issue, while Reaper renders correctly. The author redirected the user to pedalboard — [DawDreamer #180](https://github.com/DBraun/DawDreamer/issues/180). Other open DawDreamer issues: Kontakt 6 UI problems without an audio device ([#173](https://github.com/DBraun/DawDreamer/issues/173)), segfault in `load_vst3_preset` ([#71](https://github.com/DBraun/DawDreamer/issues/71)), Surge making no sound ([#120](https://github.com/DBraun/DawDreamer/issues/120))
- Kontakt libraries need full Kontakt unless they are "Player" libraries: the free Kontakt Player runs a non-Player library "in demo mode for 15 minutes" — [Pianobook FAQ](https://www.pianobook.co.uk/faq/)
- **Decent Sampler**: free ($0), v1.38.0; on macOS VST, VST3, AU, AAX and Standalone, "Intel & ARM/Native Silicon"; also Linux VST3 and iOS AUv3. The page says nothing about a CLI or scripting — [Decent Samples](https://www.decentsamples.com/product/decent-sampler-plugin/)
- Decent Sampler's "save current state" is reported (community Q&A) to be binary with absolute sample paths — [decentsamples Q&A](https://decentsamples.com/qa/274/what-is-save-current-state-for). Samples failed to recall across machines because the WAV paths differed — [HISE forum](https://forum.hise.audio/post/64230)
- **ConvertWithMoss** (LGPL-3.0, Java; macOS build script in the repo) reads and writes DecentSampler (.dspreset/.dslibrary/.dsbundle), SFZ, SoundFont 2, Logic EXS24, Kontakt NKI and many hardware formats. It has a real **CLI**: `ConvertWithMoss -s <source> -d <dest> SRC... DEST_FOLDER`, with `-P` for machine-readable progress on stderr. Kontakt NKI/NKM is supported as a source for versions 1, 1.5, 2–4.1.x, 4.2.2+ and 5–7, including most NCW-compressed samples. **"Encrypted files are not supported."** DecentSampler LFOs map to and from SFZ. Envelopes and filters are converted where the format supports them — [ConvertWithMoss README](https://github.com/git-moss/ConvertWithMoss) (docs: `documentation/README.md` and `README-FORMATS.md` in the repo); version line v19 per [KVR thread](https://www.kvraudio.com/forum/viewtopic.php?p=8383088)
- **Orchestral Tools SINE** (Layers, free; SINEfactory Helix strings, Ratio, Gearbox) runs only in the SINE Player and needs an OT account login to download content. Formats are VST, VST3, AU, AAX and Standalone; Layers is about 17 GB — [OT Layers](https://orchestraltools.com/store/collections/layers); [MusicTech](https://musictech.com/guides/buyers-guide/best-freeware-orchestral-plug-ins/); [BPB SINEfactory](https://bedroomproducersblog.com/2021/02/02/orchestral-tools-sinefactory/)

### Inferences
- Priority order for headless: **SFZ (sfizz) > Decent Sampler converted to SFZ via ConvertWithMoss > Spitfire plugin (VST3-state) > SINE/Kontakt (Locked)**. Converting DS to SFZ also avoids the absolute-path state problem and gets the instrument into the git-pinned SFZ tree.
- A Spitfire workflow that should work: once per patch, `p=load_plugin(...); p.show_editor()`, pick the patch, close, then save `p.raw_state` to `dev/music/states/<name>.bin`. Renders then restore `raw_state` (and reassign it once, per #394) before `process()`. This needs a one-time test per plugin: the pedalboard version must be ≥ 0.7.6, and #311 suggests the state, not MIDI, is what selects the instrument.
- Decent Sampler as a VST3 host target is untested anywhere I could find. No pedalboard or DawDreamer issue mentions it. Treat it as "convert, don't host".
- Paid Kontakt libraries are usually encrypted, so ConvertWithMoss cannot unlock them. Free or open NKIs (many Pianobook items) are fair game.

### Gaps
- No source confirms whether the LABS 2.x ("green") plugin or Splice INSTRUMENT loads in pedalboard. Only BBC SO Discover is confirmed.
- No source confirms whether SINE Player renders in pedalboard, or how it handles login and licence checks headless.
- No source covers Decent Sampler loaded as a VST3 in pedalboard/DawDreamer, or whether its state carries the .dspreset path.
- ConvertWithMoss's exact DecentSampler→SFZ fidelity (round robins, `seqMode`, keyswitches) needs a test conversion.

## 2. Modern-sounding strings (shorts and fast sustains), free or cheap, headless

### Takeaway
Nothing free and open in SFZ sounds "modern Hollywood". The open SFZ sets (Sonatina, VPO, VSCO) are the "ancient" sound the user rejected. The best realistic options are Spitfire's own plugin (BBC SO Discover now; BBC SO Core £399 or an Originals pack about $25 for real modern shorts) through pedalboard with saved state, plus Karoryfer's CC0 and cheap commercial SFZ solo strings for the lone cello. Cinematic Studio Strings is the sound reference but is a Kontakt library and only headless through the fragile Kontakt route.

### Cited Findings
- **BBC SO Discover**: free (an older SOS review mentions an optional £49 paid route), 33 instruments, 47 articulations, about 200 MB — [Sound On Sound review](https://www.soundonsound.com/reviews/spitfire-audio-bbc-symphony-orchestra-discover). **Core**: about £399, 23 GB / 305 articulations per SOS (Dubspot says about 28 GB / about 344). **Pro** about £899 — [Dubspot](https://blog.dubspot.com/plugins/bbcso). Sources conflict on Core's mic mixes. Renders in pedalboard (above).
- **Spitfire Originals Epic Strings**: about $26.50 list (low $23), 11 articulations (long, short, pizzicato, slow and octave variants), 60 players at AIR — [musicsoftwaredeals](https://musicsoftwaredeals.com/price-history/originals-epic-strings-by-spitfire-audio/). Spiccato isn't named. **Originals Intimate Strings**: chamber section 8/6/4/4/3 — [Spitfire collection](https://www.spitfireaudio.com/collections/chamber-and-small.oembed)
- **Spitfire licence**: the support page says output from libraries obtained from Spitfire is royalty-free and allowed in commercial releases, including incidental music for film and video games. It may not be used to build another sample library — [Spitfire support](https://support.spitfireaudio.com/en/articles/11815239-are-spitfire-audio-sample-libraries-royalty-free-and-can-i-use-them-on-commercial-recordings). Spitfire was acquired by Splice in 2025 but keeps its brand — [MusicManta](https://www.musicmanta.com/news/splice-acquires-spitfire-audio)
- **Spitfire LABS** now redirects to Splice: labs.spitfireaudio.com → splice.com/instrument/labs-instrument. A free Splice account is required. "LABS+" packs need an INSTRUMENT or Creator plan. The page names "Originals Emotional Cello" (solo cello with Reinoud Ford) — [Splice LABS page](https://splice.com/instrument/labs-instrument). Historic free LABS titles include Strings, Frozen Strings, Amplified Cello Quartet, Choir and Synth Pads — [DBS Institute](https://insider.dbsinstitute.ac.uk/free-software-friday-spitfire-audio-labs)
- **Cinematic Studio Strings**: $399 at launch (2016). It runs in the free Kontakt Player 5.5+ — [KVR news](https://www.kvraudio.com/news-print.php?id=34044); [Ask.Audio](https://ask.audio/articles/review-cinematic-studio-solo-strings). The current price was not found.
- **Orchestral Tools SINE**: Layers (free, strings/woods/brass layered by mod wheel, Teldex) and SINEfactory Helix (free strings) — [OT Layers](https://www.orchestraltools.com/layers); [BPB](https://bedroomproducersblog.com/2021/02/02/orchestral-tools-sinefactory/). SINE Player only (Locked).
- **Open SFZ orchestras** (sfzinstruments index): Sonatina Symphonic Orchestra 4.0 (CC Sampling Plus 1.0, 1.39 GB); Virtual Playing Orchestra 3.2 (618 MB, licence not listed); VS Chamber Orchestra CE (CC0, 2.3 GB) — [sfzinstruments/orchestra](https://sfzinstruments.github.io/orchestra/). VPO is built from Sonatina, No Budget Orchestra, VSCO2 CE, Iowa and Philharmonia samples, with round-robin staccato; its site may be down (forum report) — [BPB](https://bedroomproducersblog.com/2017/02/07/virtual-playing-orchestra/); [Ardour forum](https://discourse.ardour.org/t/virtual-playing-orchestra-website-closed/110816)
- **Karoryfer SFZ strings** (sfzinstruments/strings): **Bigcat Cello** (CC0, "a flexible cello"), **String Cyborgs** (CC0, "part violin family, part machine"), Meatbass and Sneakybass (CC0); commercial **Vengeful Cello** v2 (1.8 GB, extended techniques plus a string-based synth), **Merciful Cello** (0.9 GB, true vibrato and legato), Vengeful Violin, Viola and Bass, **Strange String Summer** (1.2 GB textures) — [sfzinstruments/strings](https://sfzinstruments.github.io/strings/)
- **University of Iowa MIS**: freely available since 1997, "used for any project without restrictions". Strings arco and pizz, vibrato and non-vibrato; 2011+ recordings at 24/96 — [UIowa MIS](https://theremin.music.uiowa.edu/MIS.html). These are raw chromatic notes, not a mapped instrument.

### Inferences
- For the Ushio sound (tight spiccato in 7/8 plus a lone cello), the most likely to land: **BBC SO Discover shorts now** (free, already working). Upgrade to **BBC SO Core** if the shorts satisfy but the articulation count doesn't. Add **Karoryfer Vengeful/Merciful Cello** (SFZ, zero-GUI) for the solo cello, and audition **LABS Emotional Cello / Amplified Cello Quartet** through the saved-state route.
- Sustains "without slow swells" are mostly a sample-start question: in SFZ, an `offset=` or a short `ampeg_attack` override fixes it in the mapping. In Spitfire, the "tightness" control does it if exposed as a parameter. Worth testing before buying anything.
- Iowa and Philharmonia raw notes are licence-clean seed material for custom SFZ, but they won't sound modern without heavy processing.

### Gaps
- The Philharmonia samples licence page failed to load (redirect loop), so its terms are unverified.
- No current price for CSS or the Originals Intimate Strings articulation list.
- Sonatina's CC Sampling Plus 1.0 terms for game use were not verified (the licence has non-trivial restrictions).
- VPO's licence is not stated in the sources found.

## 3. Choirs and vocal chops (modern, not GM)

### Takeaway
Free or open choirs with staccato syllables (the "choir as percussion" sound) are scarce. The open SFZ options are niche (Karoryfer's West African choirs, a CC0 death-metal voice). The practical paths: Spitfire LABS Choir via saved state, Splice vocal one-shots (perpetual, royalty-free licence that covers games), or chopping our own choir sustains into one-shots in code. Commercial syllable choirs (e.g. Storm Choir) are Kontakt and expensive.

### Cited Findings
- No free 2025-era choir with staccato syllables in DS or SFZ was found. **Dave Choir** (2019) is free in Kontakt, SFZ and DS, but only 'ah' and 'oh' with no staccato — [Decent Samples post](https://www.decentsamples.com/?p=8646). **Rain Choir** (2024) is a free DS-only pad from processed field recordings — [BPB](https://bedroomproducersblog.com/2024/04/10/rain-choir-decent-sampler/). **Storm Choir 2** Core is $329 (commercial, Kontakt) — search summary from [rekkerd](https://rekkerd.org/?p=93524)
- **Karoryfer SFZ vocals**: **Torgbe** (male choir, Ewe/Akan/Ga-Adangbe, 1 GB), **Hadziha** (female choir, 980 MB), Hadzi-Fia and Hadzi-Hevi (solo male and female, Ewe), **Hster** (mezzo in reconstructed Proto-Indo-European, 1 GB), Dandelion Witch (Polish highland female), all commercial; **272 Merry Orks** (CC0, female death-metal vocals) — [sfzinstruments/vocals](https://sfzinstruments.github.io/vocals/)
- **Spitfire LABS Choir** exists in the LABS catalogue — [DBS Institute](https://insider.dbsinstitute.ac.uk/free-software-friday-spitfire-audio-labs). Licence as Spitfire above.
- **Splice Sounds licence**: a "non-exclusive, non-transferable, perpetual right" to use Sounds in New Recordings and Creative Works, explicitly including **video games**, film and TV; "100% royalty-free". Banned: sublicensing Sounds in isolation, redistribution in sample packs, re-recording, and **use as AI training or source material for generative models**. The terms don't clearly say whether the licence survives account termination (XI(4) ends "saved Sounds" use when Services end) — [Splice Terms](https://splice.com/terms)
- **Pianobook** packs: the uploader grants use in "any commercial and non-commercial compositions". Pianobook doesn't guarantee packs are copyright-clean, and redistributing or selling the libraries is forbidden. Formats are Decent Sampler, Kontakt, EXS24, Ableton and SFZ — [Pianobook FAQ](https://www.pianobook.co.uk/faq/)

### Inferences
- Splice's AI-training ban matters here: an LLM *composing* with a Splice sample is ordinary use, but feeding Splice audio to an analysis or training model (e.g. Demucs or Basic Pitch transcription for "learning") could brush against "source material for generative AI". Keep Splice samples out of the ML tooling.
- Hster (Proto-Indo-European mezzo) and Torgbe/Hadziha are unusual, non-Western choir timbres that fit the canon's "NieR vocals, doom" direction better than a Latin Hollywood choir, and they are zero-GUI SFZ. They're worth hearing first.
- The choir-chop-as-percussion sound can be made from any sustain choir. Render short slices with a fast amp envelope in sfizz, or slice the WAVs in code. Owning a "staccato choir" library is less important than a clean sustain set.

### Gaps
- No licence or headless confirmation for specific Pianobook choir titles (each pack would need checking).
- No sourced free vocal-chop pack with an explicit game-use licence was gathered, apart from Splice and 99Sounds.

## 4. Drums and percussion (techno, EBM, industrial, DnB)

### Takeaway
For drum-machine one-shots with SFZ maps, Samples From Mars is the strongest cheap source ("All the Samples From Mars" bundle $99; single machines $29–39; "TR From Mars" $69). Its licence wording is ambiguous for games, so confirm by email. For SFZ acoustic and industrial-adjacent kits, Karoryfer's CC0 kits (Big Rusty Drums, Unruly Drums, Frankensnare) and SM Drums (public domain) are licence-clean and zero-GUI.

### Cited Findings
- **Samples From Mars SFZ collection** prices: 606/707/DMX/LinnDrum/MPC3000 at $29; 808 and LM1 at $39; **TR From Mars $69** (was $223); MPC2000 Snacks and Free Vinyl Drums **$0**; yearly bundles $79; **All the Samples From Mars $99** (was $2,503) — [SFM SFZ collection](https://samplesfrommars.com/collections/sfz/drum-machine-samples). sfzinstruments lists "more than twenty" SFM drum-machine libraries with SFZ mappings, and "more than two dozen" Wave Alchemy libraries with SFZ drumkit maps; the free **MFB Tanzbar** pack (Wave Alchemy) includes SFZ — [sfzinstruments/drum_machines](https://sfzinstruments.github.io/drum_machines/)
- **SFM licence**: the samples may be "used for and reproduced within your new musical compositions and productions only", single user, worldwide. Copying, reselling or trading is prohibited. Clause 2 says "for your personal use only", and the page doesn't mention games — [SFM Terms](https://samplesfrommars.com/pages/terms-conditions)
- **Open SFZ kits**: Big Rusty Drums (CC0, 2.3 GB, "oversized drum kit from 1980s Poland"), Unruly Drums (CC0, 2 GB, every drum a snare), Frankensnare (CC0, 900 MB), Gogodze Phu Vol II (CC0, 133 MB, variable fidelity), Swirly Drums (CC0), **SM Drums** (public domain, 2.2+ GB), Naked Drums (CC-BY-4.0, 1.3 GB), DRS and Muldjord kits (CC-BY-4.0), Salamander Drumkit (CC-BY-SA-3.0) — [sfzinstruments/drums](https://sfzinstruments.github.io/drums/). Percussion: Epic Tom ("Hexadeca Tom", 153 MB, custom licence), Kitchen X (custom), Gogodze Phu Vol I (CC0) — [sfzinstruments/percussion](https://sfzinstruments.github.io/percussion/)
- **99Sounds**: "royalty-free for personal and commercial projects", game development explicitly allowed, no attribution required. No redistribution of the files on their own, and no use in noise or sleep apps — [99Sounds licence](https://99sounds.org/license/)

### Inferences
- The 909 is the core EBM and techno drum. "TR From Mars" (by name the TR-series bundle, so 808/909/606/707) or the $99 everything bundle is the cheapest complete hit. Its SFZ maps drop straight into sfizz. Email SFM to confirm game soundtrack use before shipping (the terms only say "musical compositions and productions").
- Industrial hits: run CC0 acoustic kits (Big Rusty, Unruly) through distortion and bitcrush in pedalboard. That is licence-clean and matches "hard drums" better than clean 909s alone.
- Because the game's SFX rule (rule 9) is synth-only and "no recorded sounds", these samples should be confined to the **music** pipeline. Whether rule 9 allows recorded samples in music at all is the user's call (memory: "rule 9 kept music synth-only" was questioned and pitched before).

### Gaps
- The exact contents of "TR From Mars" (whether it includes the 909) were not confirmed on its product page.
- No SFM statement on game use.

## 5. Hybrid and cinematic textures, risers, impacts, dark sound design (free or cheap)

### Takeaway
99Sounds is the cleanest free source (game use explicitly allowed). The SFZ index adds a few CC0 cinematic pad multisamples (Minifreak and Wavestate pads), Karoryfer's String Cyborgs and Cowsynth, and the commercial Strange String Summer for string textures. Splice is the deep paid pool, with a game-friendly but AI-hostile licence.

### Cited Findings
- 99Sounds licence as above; it promotes an "SFX Toolkit" (cinematic, Gumroad) — [99Sounds licence](https://99sounds.org/license/)
- CC0 SFZ synth textures: **Minifreak Pads** (5 cinematic landscapes, 265 MB), **Wavestate Pads** (3, 160 MB), Caveman Cosmonaut (Unitra organ "anachronistic synth"), **Cowsynth** (bagpipes "treated" as a synth) — [sfzinstruments/synthesizers](https://sfzinstruments.github.io/synthesizers/)
- Karoryfer **String Cyborgs** (CC0) and **Strange String Summer** (commercial, 1.2 GB, bowed and folk textures) — [sfzinstruments/strings](https://sfzinstruments.github.io/strings/)
- Splice: game use allowed, AI-training use banned — [Splice Terms](https://splice.com/terms)

### Inferences
- Risers and impacts are better *synthesised* in this pipeline (the project already synthesises everything else). Samples are worth it mainly for real acoustic textures: bowed metal, choirs, real strings.

### Gaps
- Specific 99Sounds pack names and contents for impacts and risers were not fetched.

## 6. SFZ collections worth having (summary)

### Takeaway
Worth pulling: Karoryfer's CC0 set (Bigcat Cello, String Cyborgs, Big Rusty / Unruly / Frankensnare drums, 272 Merry Orks, Cowsynth), SM Drums, the CC0 Minifreak and Wavestate pads, and (paid, cheap) Samples From Mars SFZ drum machines plus Karoryfer's Vengeful/Merciful Cello and Hster/Torgbe/Hadziha vocals. Skip Sonatina, VPO and VSCO2 CE for the user-facing sound (they are the rejected "ancient" family).

### Cited Findings
- Full category tables with licences and sizes: [sfzinstruments index](https://sfzinstruments.github.io/), plus [orchestra](https://sfzinstruments.github.io/orchestra/), [strings](https://sfzinstruments.github.io/strings/), [vocals](https://sfzinstruments.github.io/vocals/), [drums](https://sfzinstruments.github.io/drums/), [drum_machines](https://sfzinstruments.github.io/drum_machines/), [percussion](https://sfzinstruments.github.io/percussion/), [synthesizers](https://sfzinstruments.github.io/synthesizers/). The index notes some instruments use opcodes not every player supports. It links to further lists at [Freepats](https://freepats.zenvoid.org/) and [Hilbricht's FOSS sampled instruments](https://hilbricht.net/foss-sampled-instruments.html)
- Versilian Community Sample Library (CC0, v1.2.2, "general-purpose... suitable for use in software and media of all kinds") — [sfzinstruments/misc](https://sfzinstruments.github.io/misc/)

### Inferences
- Since ConvertWithMoss converts DS and unencrypted NKI to SFZ, the effective SFZ pool includes most free Pianobook and Decent Sampler libraries. Pianobook's licence covers "compositions", which should include a game score, but each pack's uploader carries the copyright risk.
- Suggested first tests, cheapest evidence first: (1) pedalboard ≥ 0.7.6 + BBC SO Discover spiccato with saved `raw_state`, rendered in 7/8; (2) Karoryfer Bigcat Cello (free) vs Vengeful Cello in sfizz_render; (3) ConvertWithMoss CLI on one Pianobook DS choir → SFZ → sfizz.

### Gaps
- sfizz's opcode coverage against specific Karoryfer and SFM files was not checked (the index warns some opcodes are unsupported in some players).
