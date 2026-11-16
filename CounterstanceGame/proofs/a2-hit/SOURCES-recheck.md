# Sources for proof A2: a hit that is not a beep

Date: 2026-11-10

Status: second, independent check. A file named `SOURCES.md` already existed in this folder when this was written. It was created minutes earlier by another run, not by this one, so it was not overwritten. Both files can be compared.

## What was asked

Raw material for two game sound effects, for a commercial game, on the user's RTX 4090 (24 GB, Windows):

- (a) a sword blade cutting into a body (flesh slash or impact)
- (b) steel on steel (sword clash or parry ring)

Research only: no downloads, no installs, nothing changed except this file.

## How this was checked

- Each page was opened with a page-reading tool, which pulled out the quoted sentences. Quote marks mark that extraction, so check the exact words on the live page before a decision depends on them.
- Search-result summaries are labelled as such. Anything that could not be opened is listed under Not verified.
- Licence readings are plain readings, not legal advice.

## Short answer

1. Build the sounds from CC0 recordings (Freesound, plus Kenney's CC0 Impact Sounds), layered and shaped in code. CC0 needs no licence sign-up, no revenue threshold and no credit. This fits the project rule that, since 2026-11-09, allows layers from generated or free-licence sources shaped in code (`D:\code\MeProjects\Counterstance\CLAUDE.md`, rule 9).
2. Optional second source: Stable Audio Open 1.0, for extra textures and tails. Its licence allows commercial use of outputs below US$1M annual revenue, but it needs a Hugging Face gate click and, for commercial use, a registration. No page read here shows it makes metal clashes or flesh cuts well.
3. Leave BBC Sound Effects out (not for commercial use). Use Sonniss only as a reference, not as shipped raw files (see 2c).

## 1. Local sound-generation models

| Model | Weights licence (as the page states it) | Gated | Weights size (Files tab) | Commercial use of outputs | Verdict |
|---|---|---|---|---|---|
| Stable Audio Open 1.0 | Stability AI Community License | Yes | 4.85 GB single file; diffusers folders about 5.3 GB | Yes, under US$1M annual revenue; register for commercial use | Main candidate for optional extras |
| Stable Audio Open Small | Stability AI Community License | Yes | 1.68 GB single file | Same | Lighter alternative |
| EzAudio | MIT (Hugging Face tag) | No gate shown | Repo 13.1 GB; `ckpts/` not itemised | Permissive tag, but trained on AudioSet, VGGSound and AudioCaps | Second choice, rights less clear |
| MMAudio | Code MIT; checkpoints CC-BY-NC 4.0 | Not checked on HF | Not checked | No | Excluded |
| TangoFlux | "for non-commercial research use only" | No gate shown | Not shown | No | Excluded |
| AudioLDM 2 | cc-by-nc-sa-4.0 | No gate shown | 1.1B total (page table) | No | Excluded |
| AudioGen medium | cc-by-nc-4.0 | No gate shown | Not shown | No | Excluded |
| Tango 2 | cc-by-nc-sa-4.0 | No gate shown | Not shown | No | Excluded |

### 1a. Stable Audio Open 1.0 (Stability AI)

- Model page: https://huggingface.co/stabilityai/stable-audio-open-1.0
- Licence file: https://huggingface.co/stabilityai/stable-audio-open-1.0/blob/main/LICENSE.md
- Licence name: "STABILITY AI COMMUNITY LICENSE AGREEMENT", "Last Updated: July 5, 2024".
- Gate: "You need to agree to share your Hugging Face information to access this model." Also: "This repository is publicly accessible, but you have to accept the conditions to access its files and content."
- Commercial use: "This Agreement is intended to allow research, non-commercial, and limited commercial uses of the Models free of charge." Free access is kept for "people or organizations generating annual revenue of less than US $1,000,000".
- Registration: "If You are using or distributing the Stability AI Materials for a Commercial Purpose, You must register with Stability AI".
- Above US$1M: "any licenses granted to You under this Agreement shall terminate as of such date". A licence must then be requested from Stability.
- Outputs: "You own any outputs generated from the Models or Derivative Works to the extent permitted by applicable law." Stability's licence page says the same in fewer words: "as between you and Stability, you own outputs generated from the Core Models or Derivative Works" (https://stability.ai/license).
- Redistributing the model: if you give the Materials or a Derivative Work to third parties, you must pass on the agreement and "prominently display 'Powered by Stability AI' on a related website". Outputs are not Derivative Works: the definition says they "do not include the output of any Model". Our reading is that shipping generated WAVs is not shipping the model. Not checked by counsel.
- Size (Files tab): `model.safetensors` 4.85 GB; `model.ckpt` 4.85 GB (same model, other format); `vae_model.ckpt` 624 MB. Diffusers folders: `transformer` 4.23 GB, `text_encoder` 439 MB, `vae` 624 MB. One working set in that layout is about 5.3 GB.
- Training data: "Trained only on Creative Commons (CC) licensed audio." (paper, section 1, https://arxiv.org/html/2407.14358). Counts: "266,324 CC0, 194,840 CC-BY, and 11,454 CC Sampling+ audio recordings" (paper, section 3). The diffusers docs say: "All audio files are licensed under CC0, CC BY, or CC Sampling+." (https://huggingface.co/docs/diffusers/api/pipelines/stable_audio)
- Sound-effects evidence: the model card says "The model is better at generating sound effects and field recordings than music." The paper says the results show "its potential to generate realistic sounds and field recordings" (section 5.1). No test on metal clashes or flesh cuts was found.
- Running it: diffusers `StableAudioPipeline`; up to 47 s of stereo audio at 44.1 kHz; the docs example uses fp16 on CUDA (https://huggingface.co/docs/diffusers/api/pipelines/stable_audio). Original code: https://github.com/Stability-AI/stable-audio-tools. VRAM use was not verified.

### 1b. Stable Audio Open Small (Stability AI)

- Model page: https://huggingface.co/stabilityai/stable-audio-open-small
- Licence tag "stability-ai-community". The licence file (https://huggingface.co/stabilityai/stable-audio-open-small/blob/main/LICENSE) carries the same clauses as 1a, "Last Updated: July 5, 2024".
- Model card on commercial use: "To use this model commercially, please refer to https://stability.ai/license".
- Gate: same wording as 1a.
- Size: `model.safetensors` 1.68 GB; `model.ckpt` and `base_model.ckpt` are 1.68 GB each (duplicates). Diffusers folders not checked.
- Sound effects: "The model is better at generating sound effects and field recordings than music." The card also says the DiT "was trained solely on the Freesound dataset".

### 1c. EzAudio

- Code: https://github.com/haidog-yaqub/EzAudio. "The code in this repository is released under the MIT license."
- Weights: https://huggingface.co/OpenSound/EzAudio. Tag "License: mit". No gate notice and no licence text on the page. Repo 13.1 GB; the `ckpts/` folder is not itemised.
- Paper: "EzAudio: Enhancing Text-to-Audio Generation with Efficient Diffusion Transformer" (https://arxiv.org/abs/2409.10819). Abstract: "designed to produce high-quality, natural-sounding sound effects".
- Training data (full paper, https://arxiv.org/html/2409.10819): "We train the waveform VAE on AudioSet" (section 3.1); captions refined "for AudioSet and VGGSound" (section 2.3); fine-tuned "on AudioCaps" (section 2.3). These sets are not curated to CC0 or CC-BY the way Stable Audio's are. Their own licences were not checked here.
- Verdict: second choice. The model tag is permissive, but the data sources are less clear than Stable Audio's.

### 1d. Excluded (non-commercial)

- MMAudio: code "released under the MIT license"; checkpoints "released on Hugging Face under the CC-BY-NC 4.0 license"; "We do not guarantee that the pre-trained models are suitable for commercial use." (https://github.com/hkchengrex/MMAudio)
- TangoFlux: "The TangoFlux checkpoints are for non-commercial research use only." (https://huggingface.co/declare-lab/TangoFlux). The same page names a Stability AI licence for the model, which conflicts. Treated as no.
- AudioLDM 2: licence tag cc-by-nc-sa-4.0 (https://huggingface.co/cvssp/audioldm2).
- AudioGen medium (Meta): licence tag cc-by-nc-4.0 (https://huggingface.co/facebook/audiogen-medium).
- Tango 2: licence tag cc-by-nc-sa-4.0 (https://huggingface.co/declare-lab/tango2).

## 2. Free libraries of recordings

### 2a. Freesound (CC0 filter)

- Search used: https://freesound.org/search/?q=sword+clash&f=license%3A%22Creative+Commons+0%22
- CC0 wording on a sound page: "You can copy, modify, distribute and perform the sound, even for commercial purposes, all without the need of asking permission to the author." (https://freesound.org/people/Amaiguri/sounds/518992/)
- Each page below was opened and shows CC0 and a "Login to download" button:
  - "Sword_Clash (7).wav", JohnBuhr, 1.17 s. Tags include clang, clank, clash, metal-on-metal, sword, steel, and an "Ipod" tag (a lo-fi recording). https://freesound.org/people/JohnBuhr/sounds/326868/
  - "SwordClash.wav", Amaiguri, 6.58 s. Tags include Clash, Steel, Ring, Sword. https://freesound.org/people/Amaiguri/sounds/518992/
  - "cutting slicing flesh with knife.flac", kyles, 6.17 s. Tags: cutting, flesh, knife, slicing. https://freesound.org/people/kyles/sounds/637470/
  - "slashkut.wav", Abyssmal, 0.49 s. Tags: cut, knife, slash, violence, zing. A search snippet describes it as a knife slashing through flesh. https://freesound.org/people/Abyssmal/sounds/35213/
- Caveat: Freesound licences are per sound. Search summaries showed some sword and knife hits under CC BY and CC BY-NC. Those were not opened. Fit to the two sounds is judged from titles and tags, not by listening.

### 2b. Kenney: Impact Sounds

- https://kenney.nl/assets/impact-sounds: licence "Creative Commons CC0", 130 files, tags impact and foley. The page does not list file names, so metal or sword file names are not verified.
- CC0 deed: "You can copy, modify, distribute and perform the work, even for commercial purposes, all without asking permission." (https://creativecommons.org/publicdomain/zero/1.0/). The deed does not require attribution.

### 2c. Sonniss GameAudioGDC bundle

- https://sonniss.com/gameaudiogdc/: "All of the sounds are royalty free and commercially usable." The latest bundle the page covers is GDC 2024, "9 parts, 23.5 GB". No sword or metal pack is named on the page. The track list is in an external sheet, which was not opened.
- Licence "Version 2.0 · Effective 27 August 2026" (https://sonniss.com/gdc-bundle-license/):
  - "Licensee may use and modify the licensed sound effects for personal and commercial projects"
  - Attribution: "without attribution to the original creator"
  - "Games, films, videos, podcasts, apps and interactive projects all count"
  - "Licensee may not distribute, publish, sub-license or otherwise supply the sound effects as sound effects", which covers supply "as part of a sound effects library, sample pack, asset pack"
  - "This does not restrict the Licensee's finished projects, which may be shared, published and sold in the normal way."
  - "Licensee is expressly prohibited from using any sound effects licensed under this Agreement" "for the purpose of training artificial intelligence technologies."
- Meaning for Counterstance: a finished game may use the sounds. A public web game that serves raw sound files to any visitor may count as "supplying" them. That is a question for the user, and for a lawyer if it matters. Keep Sonniss out of shipped raw files.

### 2d. BBC Sound Effects (RemArc): not for this game

- https://sound-effects.bbcrewind.co.uk could not be opened by the page tool. Search summaries say RemArc allows "personal, educational, and research use" and excludes commercial use. The RemArc terms are said to sit in https://github.com/bbcarchdev/Remarc (doc folder), but the document text was not shown there. Not verified from the primary text.

### 2e. OpenGameArt: search snippets only

- "20 sword sound effects attacks and clashes", licence shown in a search snippet as CC0: https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes
- "metal impact sounds": https://opengameart.org/content/metal-impact-sounds
- Both pages returned HTTP 403 to the page tool. The licences above come from search snippets only.

## 3. Recommended route and what the user has to click

Route: CC0 recordings as the spine (Freesound and Kenney), layered and shaped in code. Stable Audio Open 1.0 is optional, for extra textures and tails, after a listening test.

Why this order: CC0 recordings are real blade-on-blade and knife-into-flesh sounds, with no licence click and no revenue question. The generator has no evidence yet on these two sounds, and its licence adds a gate and, for commercial use, a registration.

The user would click:

1. Freesound: create a free account at https://freesound.org, log in, and download each chosen CC0 sound. Keep the page URL beside each file.
2. Kenney: open https://kenney.nl/assets/impact-sounds and use its download button. Whether it asks for anything was not checked.
3. Optional, Stable Audio Open 1.0:
   - a. Sign in or create a Hugging Face account at https://huggingface.co.
   - b. Open https://huggingface.co/stabilityai/stable-audio-open-1.0 and accept the conditions ("agree to share your Hugging Face information").
   - c. Read the licence linked from that page.
   - d. If Counterstance will ever earn money: register with Stability AI for a Commercial Purpose. The registration page was not opened; start at https://stability.ai/license.
   - e. Create a read access token on Hugging Face so the tools can download the weights. This is standard practice and was not checked on a page here.
   - f. Download about 5.3 GB (diffusers layout) or 4.85 GB (single file). This download is for the user to start.

## 4. Questions for the user

1. Will Counterstance ever be sold or earn money? That decides whether the Stability registration applies.
2. Leave Sonniss out of shipped raw files, given the "supply ... as sound effects" line? (Recommended.)

## Not verified

- BBC RemArc licence text: the primary page is blocked to the tool; only secondary sources were read.
- OpenGameArt licences and contents: both pages returned 403.
- Kenney Impact Sounds file names (metal, sword): not on the page; no working copy of the file list was found.
- Sonniss track list (external sheet): not opened. No sword or metal pack is confirmed.
- Sonniss: a search snippet says the bundle is "licensed for media production only". That wording was not seen on the page. The licence says downloads follow the version on the download date.
- Stable Audio Open: whether outputs need the "Powered by Stability AI" line, or credit to the Freesound authors. The licence read here does not say so. The Acceptable Use Policy it links was not read.
- Stable Audio Open: VRAM use and generation time on a 24 GB card, and Windows support in stable-audio-tools.
- Stable Audio Open: quality on clashes or flesh cuts. No test was found.
- EzAudio: `ckpts/` file names and sizes, and the licences of the AudioSet, VGGSound and AudioCaps clips.
- TangoFlux: conflicting licence statements on its page.
- Freesound: no sound was listened to. Each sound's licence should be read on its page at download.
- Quotes were pulled by a page-reading tool. Check them verbatim on the live page.

## Differences from the existing SOURCES.md in this folder

- EzAudio's training data is now confirmed from the full paper: AudioSet, VGGSound and AudioCaps. The existing file is right about this.
- Kenney: this check used "Impact Sounds" (130 files, CC0). The existing file uses "RPG Audio".
- Not checked here: Pixabay, Zapsplat, the Freesound search counts (133, 10, 42), and the Stability registration URL (https://stability.ai/community-license). The existing file's figures for these are not confirmed here.
- Sonniss: this check read the licence at https://sonniss.com/gdc-bundle-license/ (version 2.0, effective 27 August 2026). The existing file's "about 207 GB" total is not confirmed here. The page shows GDC 2024 at 23.5 GB.
