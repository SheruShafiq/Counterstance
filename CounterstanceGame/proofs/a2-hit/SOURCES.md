# Sources for hit sounds: blade into body, steel on steel

Everything below was checked on 2026-11-10 by reading the web pages named. Nothing was downloaded. Quotes are copied from the page or licence named. Anything I could not confirm is marked **not verified**. This is a factual summary, not legal advice.

Sounds needed:
- (a) A blade cutting into a body: flesh or cloth impact, slash, stab.
- (b) Steel on steel: sword clash, parry.

---

## 1. AI sound generators that run locally (RTX 4090, 24 GB, Windows)

### Summary

| Model | Weights on disk | Gated | Licence | Commercial use |
|---|---|---|---|---|
| Stable Audio Open 1.0 | 4.85 GB (`model.safetensors`) + 624 MB VAE | Yes (HF account and accept terms) | Stability AI Community License | Yes, if annual revenue is under US$1M and you register |
| Stable Audio Open Small | 1.68 GB (`model.safetensors`) | Yes (HF account and accept terms) | Stability AI Community License | Same as above |
| EzAudio | about 13.1 GB repo total | No gate seen | "mit" tag on HF | Unclear: trained on AudioSet/VGGSound (YouTube) data, see below |
| MMAudio | about 54.7 GB repo total | No gate seen | CC BY-NC 4.0 | **No** |
| TangoFlux | not checked | No gate seen | Non-commercial | **No** |
| AudioGen medium (Meta) | about 1.5B parameters | not verified | CC BY-NC 4.0 | **No** |
| AudioLDM 2 | about 1.1B parameters | No gate seen | CC BY-NC-SA 4.0 | **No** |
| Tango 2 | not checked | No gate seen | CC BY-NC-SA 4.0 | **No** |

Only the two Stable Audio Open models have a licence that clearly allows a commercial game. The rest are listed only so they can be ruled out.

### 1a. Stable Audio Open 1.0 (Stability AI): chosen

- Model page: https://huggingface.co/stabilityai/stable-audio-open-1.0
- Files: https://huggingface.co/stabilityai/stable-audio-open-1.0/tree/main
- Code (inference and Gradio UI): https://github.com/Stability-AI/stable-audio-tools (MIT licence)
- Size on disk (files tab): `model.safetensors` 4.85 GB. `model.ckpt` 4.85 GB is the same weights in another format, so you need only one of them. `vae_model.ckpt` 624 MB. There are also diffusers subfolders (`transformer`, `vae`, `text_encoder`, ...) with sizes not shown. The T5-base text encoder is extra. Expect about 5.5 to 11 GB, depending on which format you fetch (estimate).
- Output: up to 47 s, 44.1 kHz stereo. About 1B parameters. No official VRAM figure is given. A 1B model in fp16 fits easily in 24 GB (estimate, not verified on this machine).
- Gated: yes. The page says: "You need to agree to share your Hugging Face information to access this model."
- Windows: the stable-audio-tools README does not mention Windows. Windows support is **not verified**.
- Training data (model card): 486,492 recordings, all licensed CC0, CC BY or CC Sampling+: 472,618 from Freesound and 13,874 from the Free Music Archive. Attribution CSVs for these are in the repo. This licensed-data origin matters for output rights. Stability publishes the dataset attribution, but the licence makes no promise about how close any one output is to a training file.
- Licence: Stability AI Community License Agreement, "Last Updated: July 5, 2024" (`LICENSE.md` in the repo). Own words:
  - Revenue threshold: "this Agreement preserves free access to the Models for people or organizations generating annual revenue of less than US $1,000,000 (or local currency equivalent)."
  - Registration: "If You are using or distributing the Stability AI Materials for a Commercial Purpose, You must register with Stability AI at (https://stability.ai/community-license)."
  - Above $1M: "any licenses granted to You under this Agreement shall terminate as of such date". You must then ask Stability for an Enterprise licence.
  - Outputs: "You own any outputs generated from the Models or Derivative Works to the extent permitted by applicable law."
  - Output restriction: outputs may not be used to "create or improve any foundational generative AI model (excluding the Models or Derivative Works)."
  - Redistributing the weights: "If You distribute or make available the Stability AI Materials or a Derivative Work to a third party", you must "provide a copy of this Agreement to that third party" and "prominently display "Powered by Stability AI"". This applies to shipping the **model**. Whether "Powered by Stability AI" is also needed for a game that ships only generated WAVs is **not verified**. My reading of the clause is that it covers distribution of the Materials, not of outputs.
- Stability licence page (https://stability.ai/license) describes the Community tier as for those "with less than $1M in annual revenue". It also mentions a "Stable Audio 3.0" in the Core Models list. I did not check that model, so it is **not verified**.

### 1b. Stable Audio Open Small (Stability AI): alternative

- Model page: https://huggingface.co/stabilityai/stable-audio-open-small
- Files: https://huggingface.co/stabilityai/stable-audio-open-small/tree/main
- Size: `model.safetensors` 1.68 GB (or `model.ckpt` 1.68 GB). `base_model.ckpt` 1.68 GB is optional. There is also a `tflite-arm-path/` folder for phones, which you do not need.
- 0.5B parameters, up to 11 s, 44.1 kHz stereo. The card says it is better at sound effects and field recordings than at music. This suits short hits.
- Gated: yes, with the same wording as 1.0.
- Licence: the same Stability AI Community License (same quotes as 1a).
- Training data: the same Freesound and FMA set (CC0, CC BY, CC Sampling+). The DiT was trained on Freesound only.

### 1c. EzAudio: runs locally, but rights are unclear

- GitHub: https://github.com/haidog-yaqub/EzAudio (code MIT)
- Weights: https://huggingface.co/OpenSound/EzAudio. The HF licence tag is "mit". There is no licence text or commercial statement on the page. The repo total is 13.1 GB (`ckpts/` folder).
- Gated: no gate notice seen.
- Training data (paper, arXiv 2409.10819): "We train the waveform VAE on AudioSet", with captions from VGGSound, and "we fine-tune the model on AudioCaps". AudioSet, VGGSound and AudioCaps are clips taken from YouTube videos with no licence to reuse the audio. The MIT tag covers the weights, but it does not settle whether outputs could resemble third-party recordings. **Not recommended for a commercial release** until this is clarified.

### 1d. Ruled out: non-commercial licences

- **MMAudio**: https://huggingface.co/hkchengrex/MMAudio and https://github.com/hkchengrex/MMAudio. HF page: "the checkpoints are licensed under CC BY-NC 4.0 and can be used for non-commercial purposes only." Repo about 54.7 GB.
- **TangoFlux**: https://huggingface.co/declare-lab/TangoFlux. "The TangoFlux checkpoints are for non-commercial research use only." Also bound by Stable Audio Open's licence and WavCaps' licence.
- **AudioGen medium (Meta AudioCraft)**: https://huggingface.co/facebook/audiogen-medium. Licence tag "cc-by-nc-4.0". Licence text is not on the page.
- **AudioLDM 2**: https://huggingface.co/cvssp/audioldm2. Licence tag "cc-by-nc-sa-4.0".
- **Tango 2**: https://huggingface.co/declare-lab/tango2. Licence tag "cc-by-nc-sa-4.0".

---

## 2. Free sound libraries

### Summary

| Library | Licence | Commercial game use | Redistribute raw files as a library |
|---|---|---|---|
| Freesound (CC0 filter) | CC0 per sound (check each one) | Yes | Yes for CC0 |
| Sonniss GDC Game Audio Bundle | Sonniss royalty-free licence | Yes, no attribution | **No** |
| Pixabay sound effects | Pixabay Content License | Yes, no attribution | **No** (no "Standalone" distribution) |
| Kenney (RPG Audio) | CC0 | Yes | Yes |
| Zapsplat | Zapsplat Standard License | Yes, with credit on the free tier | **No** |
| BBC Sound Effects (RemArc) | RemArc | **No** (personal, educational or research use only) | No |

In all of the commercial options above, shipping sounds inside a game (compiled or packed, as part of the product) is allowed. Sonniss, Pixabay and Zapsplat do not allow handing the raw files on as a sound library or asset pack. Keep raw source files out of any public repo or mod kit for those three.

### 2a. Freesound, CC0 only: chosen for real recordings

- Site: https://freesound.org
- Steel on steel, CC0 filter on, 133 results:
  https://freesound.org/search/?q=sword+clash&f=license%3A%22Creative+Commons+0%22
  Examples:
  - "Sword_Clash (7).wav" by JohnBuhr: https://freesound.org/people/JohnBuhr/sounds/326868/
  - "Swords Clash - High Quality #2": https://freesound.org/people/Christopherderp/sounds/364530/
  - "Sword block combo.wav": https://freesound.org/people/ethanchase7744/sounds/440069/
  - "Parry" by Nalgotico: https://freesound.org/people/Nalgotico/sounds/737537/
  - "WEAPSwrd_Sword Blades Grinding": https://freesound.org/people/Hano_van_Dalen/sounds/767323/
- Blade into body, CC0 filter on:
  - Search "sword flesh", 10 results: https://freesound.org/search/?q=sword+flesh&f=license%3A%22Creative+Commons+0%22
  - Search "stab flesh", 42 results: https://freesound.org/search/?q=stab+flesh&f=license%3A%22Creative+Commons+0%22
  Examples:
  - "Slicing through flesh" by NeoSpica: https://freesound.org/people/NeoSpica/sounds/504615/
  - "Sword hits the body.wav" by vdovitsky: https://freesound.org/people/vdovitsky/sounds/411122/
  - "Sword stab 2" by ihitokage: https://freesound.org/people/ihitokage/sounds/395373/
  - "Bloody Blade.wav": https://freesound.org/people/Kreastricon62/sounds/323525/
  - "Blunt Force Trauma (Clean and Juicy)": https://freesound.org/people/TheFilmLook/sounds/365574/
  - "Large Swede Stab with Whoosh.wav" (vegetable foley): https://freesound.org/people/minituffy/sounds/385966/
- Licence (FAQ, https://freesound.org/help/faq/): each sound has its own licence. With the CC0 filter applied, the FAQ says that with "zero" you can do pretty much what you want, and: "You could even sell the sound, ... but you can't claim you are the author!" It also warns: "Some sounds you cannot use commercially, and many of the sounds you need to credit the author." So keep the CC0 filter on, and check the licence shown on each sound's page before you use it.
- Redistribution: CC0 allows redistribution, including as a library.
- Account: a free Freesound account is needed to download ("make sure you are logged into your registered account").
- I did not open each example to check its licence individually. The search filter shows them as CC0. Per-file licence is **not verified**.

### 2b. Sonniss GDC Game Audio Bundle: large professional set

- Site: https://sonniss.com/gameaudiogdc (years 2015 to 2024. The page says there was no 2025 bundle. Total is about 207 GB by my sum.)
- Licence: https://sonniss.com/gdc-bundle-license. Own words:
  - Use is allowed "for personal and commercial projects without attribution".
  - "Games, films, videos, podcasts, apps and interactive projects all count".
  - You may not pass the effects on "as sound effects". The bundle page adds: "That covers the original files and any edited or re-designed versions."
  - "Use for AI/ML training is strictly prohibited under our license terms."
- Not CC0. The files can ship inside the game but cannot be redistributed. You also **may not use them to fine-tune or condition an AI model**.
- Which bundle years contain sword clash or flesh impacts was **not verified**, because there is no online search of the contents.
- Account: the page says an account is optional.

### 2c. Pixabay sound effects

- Search: https://pixabay.com/sound-effects/search/sword/ (611 results, for example "Sword Clash/Hit", "Violent Sword Slice", "Armor Impact from Sword")
- Licence (https://pixabay.com/service/terms/ and the licence summary). Own words:
  - Content may be used "for commercial or non-commercial purposes".
  - "Use Content without having to attribute the author".
  - "You cannot sell or distribute the Content (either in digital or physical form) on a Standalone basis". Standalone means "no creative effort has been applied to the Content and it remains in substantially the same form".
- Use inside a game is not addressed by name. A game is a creative work, so in-game use appears fine, but this is **not verified**.
- Pixabay contains user uploads, some of them AI-generated (they must be labelled as such).

### 2d. Kenney: small CC0 packs

- RPG Audio: https://kenney.nl/assets/rpg-audio (50 files). Licence: "Creative Commons CC0".
- The page did not list file names. I believe it contains knife-slice and metal sounds, but its sword and flesh content is **not verified**. Expect generic game foley, not realistic sword combat.

### 2e. OpenGameArt

- https://opengameart.org (mixed licences per item: CC0, CC-BY, GPL and others). Search pages returned HTTP 403 to my fetcher, so contents and licences are **not verified**.

### 2f. Zapsplat

- https://www.zapsplat.com. Licence pages returned HTTP 403, so these points come from search snippets and are **not verified** against the current text:
  - Free (Basic) users must credit Zapsplat, for example "Sound effects obtained from zapsplat.com".
  - Redistributing their sounds "in any form (e.g., sound libraries, file sharing, apps…)" is prohibited.
  - A Gold or donation upgrade removes the credit requirement.
- Account required.

### 2g. BBC Sound Effects: not usable

- https://sound-effects.bbcrewind.co.uk (the licensing page could not be fetched).
- Secondary sources quote the RemArc licence as allowing use "for personal, educational or research purposes" only. Commercial use needs a paid licence through Pro Sound Effects. **Not usable for a commercial game.** Exact licence wording is **not verified**.

---

## 3. Recommendation

**Route: Freesound (CC0 filter) for the raw recordings, plus Stable Audio Open Small (or 1.0) locally for variations.**

Why:
- Freesound CC0 has real recordings of both target sounds (133 CC0 "sword clash" results, and dozens of stab or flesh results). CC0 allows commercial use and redistribution with no credit. It is the cleanest licence position, with nothing to sign.
- Stable Audio Open is the only checked model whose licence allows commercial use (free under US$1M annual revenue). It was trained only on CC0, CC BY and CC Sampling+ audio, and you own the outputs. Use it to produce extra variations of clashes and stabs to layer with the recordings.
- Sonniss is a good optional extra for higher-quality recordings, but the files must not be redistributed and must not be fed to an AI model. Do not use Sonniss files as prompts or inputs to Stable Audio's audio-to-audio mode.

What the user has to click or accept:

1. **Freesound**
   - Sign up for a free account at https://freesound.org (email, username, password, accept Freesound's terms of use).
   - Open the CC0 search links above.
   - On each sound you use, check that its page shows "Creative Commons 0", then click Download.
   - No licence checkbox per sound. Keep a list of the URLs anyway, as a record of where each file came from.
2. **Stable Audio Open (Small or 1.0)**
   - Sign up for a free Hugging Face account at https://huggingface.co/join.
   - Open https://huggingface.co/stabilityai/stable-audio-open-small (or `-1.0`) and fill in and submit the gate form ("agree to share your Hugging Face information"), accepting the Stability AI Community License.
   - Create an HF access token (Settings, then Access Tokens, read scope) so the local tools can fetch the weights.
   - Before any commercial release, register for the Community License at https://stability.ai/community-license. The licence says "You must register" for Commercial Purpose use.
   - If annual revenue ever reaches US$1M, contact Stability for an Enterprise licence.
3. **Optional, Sonniss GDC bundle**: download from https://sonniss.com/gameaudiogdc. The licence applies on use. An account is optional per the page.

Still uncertain (**not verified**):
- Whether Stable Audio Open and stable-audio-tools run cleanly on native Windows. The README does not mention Windows. WSL2 or ComfyUI's Stable Audio support may be the practical path.
- How well the models make convincing blade-into-flesh sounds. The training data is Freesound-heavy, and Freesound has few such recordings, so prompts may give generic thuds.
- The exact per-file licence of each Freesound example listed (shown as CC0 by the search filter).
- Current Zapsplat, BBC RemArc and OpenGameArt licence wording (pages blocked).
