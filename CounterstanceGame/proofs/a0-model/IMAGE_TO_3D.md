# Image-to-3D vs script-built body: options check

Checked: 2026-11-10 (all facts below were read on the linked source pages that day unless marked "not verified").
Context: stylised slim female "shade" character (black body, fine white contour; silhouette and proportions matter most), Blender 5.1, Windows 11, RTX 4090 24 GB, user in the Netherlands (EU). Inputs available: front/side/back turnaround (one image, three views), face sheet, upper/lower body detail sheets.

Nothing was downloaded, installed, signed up for or paid for during this check.

---

## 1. Summary table

| Option | Local / hosted | Multi-view input | Disk (weights) | VRAM | Gated / account | Licence usable in NL (EU)? | Cost |
|---|---|---|---|---|---|---|---|
| Hunyuan3D-2mv (Tencent) | Local | Yes: front, left, back | ~4.93 GB per shape variant (one .safetensors); whole repo 29.6 GB | ~6 GB shape only (repo README) | HF not gated, but card sets `extra_gated_eu_disallowed: true` | **No**. Licence "does not apply in the European Union" | Free |
| Tencent HY 3D Global 3.0/3.1 (hosted Hunyuan) | Hosted (Tencent Cloud API) | Yes: front + left, right, back (3.1 also top, bottom, left_front, right_front) | n/a | n/a | Tencent Cloud account | Output ownership not stated in docs found (not verified) | 25 credits + 10 for multi-view = 35 credits; $0.02/credit postpaid = ~$0.70; 200 free credits |
| Pixal3D multi-view (TencentARC, on TRELLIS.2) | Local | Yes: any posed views with `transforms.json` (example 0/90/180/270 deg) | MV path ckpts ~23.6 GB (repo total 46 GB) + DINOv3 + RMBG-2.0 | not stated (community workflow: ~12 GB); not verified | HF not gated, but `extra_gated_eu_disallowed: true`; DINOv3 is manually gated; RMBG-2.0 is non-commercial | Code/weights MIT, but EU download flag and non-commercial RMBG-2.0 dependency | Free |
| TRELLIS (v1, Microsoft) | Local | Yes, "tuning-free" multi-image (not trained for it) | 3.30 GB | >= 16 GB | Not gated | Yes (MIT) | Free |
| TRELLIS.2-4B (Microsoft) | Local | No (single image) | 16.24 GB + DINOv3 + RMBG-2.0 | >= 24 GB | Model not gated; DINOv3 manually gated; RMBG-2.0 non-commercial | MIT, but dependency issues as Pixal3D | Free |
| Meshy (hosted) | Hosted | Yes: 1-4 images, first = front | n/a | n/a | Account | Paid plan: customer owns output; Free: CC BY 4.0 | 20 credits (mesh only) / 30 (2K texture) per multi-image job; Pro EUR 19/mo for 1,000 credits |
| Rodin Gen-2.5 (Hyper3D / Deemos, hosted) | Hosted | Yes: 1-5 images ("concat" mode for multiple views of one object per third-party docs) | n/a | n/a | Account | Rodin output: "will not limit your use"; export rights depend on plan | Creator $30/mo (~60 models per page estimate); base generation 0.5 credits |
| Tripo (hosted) | Hosted | Multiview to 3D listed (views not documented on pages reached) | n/a | n/a | Account | Free tier CC BY, no commercial use (third-party sources only; not verified on official page) | Multiview 20-30 credits; plan prices not verified (official pricing page returned 403) |

Rejected or lower priority (details in section 2): Stable Fast 3D / SPAR3D (single image, Stability Community Licence, gated), InstantMesh (single image, internally hallucinated views), CraftsMan3D (released model is single-image; multi-view model only on to-do list per GitHub), CharacterGen and StdGEN (single image, A-pose output; good for anime characters), Hunyuan3D-2.1 / Omni (single image; EU-excluded licence), ModelSheetTo3D (research code, no licence on repo).

---

## 2. Option details

### 2.1 Hunyuan3D-2mv (Tencent) - local, multi-view

- Links: https://github.com/Tencent-Hunyuan/Hunyuan3D-2 , https://huggingface.co/tencent/Hunyuan3D-2mv
- Multi-view: HF example passes a dict with `"front"`, `"left"`, `"back"` images to `Hunyuan3DDiTFlowMatchingPipeline` (subfolder `hunyuan3d-dit-v2-mv`). "right" is not shown (not verified whether accepted). Released 2025-03-18. Also turbo / fast variants.
- Size: each variant is one fp16 file of ~4.93 GB (`model.fp16.safetensors`, a duplicate `.ckpt` also exists; only one is needed). Whole HF repo = 29.58 GB if everything is pulled. Texture (Paint) model is separate (not sized here; not needed for a black shade figure).
- VRAM: README: ~6 GB for shape, ~16 GB shape + texture. Windows: README says macOS, Windows and Linux supported.
- Gating: HF `gated: false`, but card metadata has `extra_gated_eu_disallowed: true` (exact Hub behaviour for EU users not verified).
- Licence: TENCENT HUNYUAN 3D 2.0 COMMUNITY LICENSE AGREEMENT.
  - Cover page: "THIS LICENSE AGREEMENT DOES NOT APPLY IN THE EUROPEAN UNION, UNITED KINGDOM AND SOUTH KOREA".
  - s1(l) Territory: "the worldwide territory, excluding the territory of the European Union, United Kingdom and South Korea."
  - s5(c): "Any such use outside the Territory is unlicensed and unauthorized under this Agreement."
  - Outputs, s6(d): "Tencent claims no rights in Outputs You generate."
  - s5(b): Outputs may not be used "to improve any other AI model". AUP item 12 requires machine-generated content in public contexts to be "expressly and conspicuously" identified.
  - Commercial: allowed within Territory below a monthly-active-user threshold (above it "You must request a license from Tencent").
- **For a user in the Netherlands: no licence to use it at all.** Do not use.
- Quality notes (from repo description; not tested): dense triangle mesh from marching cubes / FlashVDM, no clean topology, no rig. Needs retopology for a game.

### 2.2 Hunyuan3D-2.1, Hunyuan3D-Omni (Tencent) - local, single image

- https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1 (2025-06-13; ~10 GB VRAM shape, 29 GB shape+texture), https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni (2025-09-25; 3.3B; ~10 GB; conditions: point cloud, voxel, bbox, pose/skeleton; HF repo 25.7 GB).
- Single image only per README. 2.1 licence: "TENCENT HUNYUAN 3D 2.1 COMMUNITY LICENSE AGREEMENT" with the same EU/UK/South Korea exclusion; Omni HF card: `tencent-hunyuan-community`, `extra_gated_eu_disallowed: true`.
- Hunyuan3D 2.5 / 3.0 / 3.1: no open weights found on the official GitHub (2.5 = technical report only, 2025-06-23). 3.x is offered hosted (2.3). Not usable locally from NL.

### 2.3 Tencent HY 3D Global (hosted Hunyuan 3.0 / 3.1) - multi-view

- Docs: billing https://www.tencentcloud.com/document/product/1281/74121 (updated 2026-01-19), API https://www.tencentcloud.com/document/api/1284/75540 (SubmitHunyuanTo3DProJob), DPSA module https://intl.cloud.tencent.com/document/product/1284/75295 (updated 2026-01-27). Web UI: 3d.hunyuanglobal.com redirects to hy3d.tencent.ai (page content not readable by fetch; not verified).
- Multi-view: `MultiViewImages` keys `left`, `right`, `back`; with Model 3.1 also `top`, `bottom`, `left_front`, `right_front`. One image per view; each side 128-5000 px; <= 8 MB encoded. Model 3.0 default, 3.1 optional.
- Options: GenerateType `Normal` (textured), `LowPoly` (with PolygonType triangle or "quadrilateral" mixed quad/tri; not available on 3.1), `Geometry` (untextured white model, GLB). FaceCount 3,000-1,500,000 (default 500,000).
- Cost: Professional per call: Normal 25 credits, Geometry 15; add-on MultiViewImages +10. Postpaid $0.02/credit, so Geometry + multi-view = 25 credits = ~$0.50; Normal + multi-view = 35 credits = ~$0.70. Prepaid 1,000 credits = $15. Free quota 200 credits (Professional). "Failed tasks do not deduct credits".
- Data: DPSA says Customer Content is "deleted upon the completion of the instructed processing"; generated content retained "for up to 7 days". The module does not mention training. EU region / GDPR transfer terms and output ownership: not found in the pages read (not verified). A third-party report says the web workspace marks output as reference-only (not verified on an official page).
- Different licence from the open weights (hosted service terms, not the Hunyuan community licence); whether the hosted ToS excludes the EU: not verified.

### 2.4 Pixal3D (TencentARC) - local, multi-view (newest found)

- Links: https://github.com/TencentARC/Pixal3D , https://huggingface.co/TencentARC/Pixal3D . SIGGRAPH 2026. Inference May 2026; **multi-view inference code released Sep 2026**.
- Multi-view: any number of views in a folder plus `transforms.json` with camera poses; first frame must be the canonical front view (Z-up). Example uses azimuth 0/90/180/270 at elevation 0, FOV 20. Views "are never cropped or rescaled", so framing must match the cameras. A front/side/back turnaround fits this well if the sheet is cropped consistently (orthographic sheet vs. 20-degree FOV camera: fit not verified).
- Weights: MV pipeline (`pipeline_mv.json`) uses 7 ckpts, roughly 23.6 GB; repo total 46.05 GB. Built on TRELLIS.2.
- Dependencies (from `pipeline_mv.json`): `facebook/dinov3-vitl16-pretrain-lvd1689m` (HF gated, manual approval, Meta DINOv3 licence) and `briaai/RMBG-2.0` (HF gated, CC BY-NC 4.0, "non commercial use only"). Background removal is skipped if the views already have alpha (README: views without alpha are matted automatically) - whether RMBG-2.0 is still loaded at start: not verified.
- Licence: MIT ("This project is released under the MIT License"); NOTICE lists dinov2, TRELLIS.2, Direct3D-S2, MoGe. But HF card has `extra_gated_eu_disallowed: true` - so a download from NL may be refused by the Hub even though the licence text has no EU exclusion (behaviour not verified).
- VRAM: not stated; low-VRAM mode exists. Community ComfyUI workflow reports "around 12 GB" (https://github.com/pixelartistry/PixelArtistry-Pixal3D-MultiView). OS: README does not state; TRELLIS.2 base is Linux-tested only. Windows likely needs WSL or community builds (not verified).
- Quality: TRELLIS.2-style O-Voxel output (dense triangles, PBR GLB). Needs retopology.

### 2.5 TRELLIS (v1) and TRELLIS.2 (Microsoft) - local

- TRELLIS v1: https://github.com/microsoft/TRELLIS , https://huggingface.co/microsoft/TRELLIS-image-large . MIT. Not gated. 3.30 GB. >= 16 GB VRAM. Linux tested; "Windows setup is not fully tested". Multi-image conditioning since 2024-12-18 (`example_multi_image.py`), but README calls it a "tuning-free algorithm without training a specialized model", so results may be weak for some sets. Views are not given camera poses (not verified in code).
- TRELLIS.2-4B: https://github.com/microsoft/TRELLIS.2 , https://huggingface.co/microsoft/TRELLIS.2-4B . Single image only. MIT. Model 16.24 GB, not gated; needs >= 24 GB VRAM; "tested only on Linux". `pipeline.json` pulls DINOv3 (manually gated) and RMBG-2.0 (non-commercial, gated). Handles open/non-manifold surfaces; GLB with PBR.
- Note: ModelSheetTo3D (Eurographics 2026, https://github.com/hjyoon02/ModelSheetTo3D) reconstructs characters from hand-drawn model sheets using TRELLIS for a base mesh, then deforms it to match line drawings (nvdiffrast + APAP). Tested on RTX 4090 via Docker. No licence on the repo; research code (2 commits). Closest match to this task in concept; not a production tool.

### 2.6 Stable Fast 3D / SPAR3D (Stability AI) - local, single image

- https://github.com/Stability-AI/stable-point-aware-3d , https://huggingface.co/stabilityai/stable-point-aware-3d (7.33 GB), https://huggingface.co/stabilityai/stable-fast-3d (4.03 GB).
- Single image (CLI accepts several paths but each is a separate job). SPAR3D: ~6-10.5 GB VRAM (README gives both), ~7 GB low-VRAM. Windows "experimental". Remesher options none / triangle / quad. Editable point cloud to fix the back side.
- Gated ("auto"): HF account, form (name, email, country, organisation, intended use), accept licence and privacy policy.
- Licence: Stability AI Community License. Outputs: "You own any outputs generated from the Models or Derivative Works to the extent permitted by applicable law." Commercial use free under USD 1M annual revenue; above that "You must request a license from Stability AI". Registration required for commercial use. Worldwide, no EU exclusion.
- Not multi-view; back of the figure is guessed. Low priority.

### 2.7 InstantMesh (TencentARC) - local, single image

- https://github.com/TencentARC/InstantMesh . Apache-2.0. Single image; Zero123++ generates the extra views internally (user cannot supply own views per README). VRAM not stated. 2024. Superseded; low priority.

### 2.8 CraftsMan3D - local

- https://github.com/wyysf-98/CraftsMan . README: "Currently, We provide the models with single view image as condition"; "release multiview(4 views) conditioned model" is on the to-do list. Licence statements conflict: README "CraftsMan3D is under MIT License"; HF `craftsman3d/craftsman` card says creativeml-openrail-m; HF `wyysf/CraftsMan` says agpl-3.0 (from search results, not opened). Linux/Docker. Low priority.

### 2.9 CharacterGen and StdGEN - local, single image, character-specific

- CharacterGen: https://github.com/zjp-shadow/CharacterGen , https://huggingface.co/zjpshadow/CharacterGen . Apache-2.0, not gated, 24.0 GB, last modified 2024-05-30. Single image -> canonical-pose multi-view images -> mesh (A-pose output is described on the project site; README only mentions an A-pose option in the render script). VRAM not stated.
- StdGEN (CVPR 2025): https://github.com/hyz317/StdGEN , https://huggingface.co/hyz317/StdGEN . Apache-2.0 code; 21.9 GB; single anime-style image -> A-pose image -> multi-view -> layered (body / clothes / hair) mesh. Disclaimer: checkpoints are "for research purposes only". `--low_vram` flag; no VRAM figure.
- Both are trained on anime-style characters; a near-silhouette black figure with white contour is out of their training distribution (expected to struggle with interior detail; not tested). They cannot use the artist's side/back views.

### 2.10 Meshy - hosted, multi-view

- https://www.meshy.ai/pricing , https://docs.meshy.ai/en/api/multi-image-to-3d , https://docs.meshy.ai/en/api/pricing , https://www.meshy.ai/terms-of-use , https://www.meshy.ai/privacy-policy
- Multi-image: 1-4 images "of the same object, taken from different angles"; with meshy-7.1 the first image is the front, order of others does not matter. `pose_mode`: `a-pose` or `t-pose`. Remesh: `triangle` or `quad` (quad-dominant), `target_polycount` 100-300,000; docs: "For the highest-quality 3D model, set it to `false`" (should_remesh). `symmetry_mode` deprecated, no effect.
- Cost: multi-image (meshy-7.1/6) 20 credits mesh-only, 30 with 2K texture. Plans (EUR): Free 100 credits (CC BY 4.0, no multi-view); Pro EUR 19/mo, 1,000 credits; Premium EUR 38; Ultra EUR 95.
- Ownership: paid plans "own their Customer Output"; Free output owned by Meshy and licensed to the user under CC BY 4.0.
- Training: ToS s2.9: Meshy may use non-Enterprise customer inputs and outputs "to train, validate, test, or improve Services"; "You may opt out of such use by contacting" support@meshy.ai. Data "may be transferred, processed, and stored anywhere in the world" (SCCs for EEA). **Uploading the artist's sheets means they may be used for training unless you email an opt-out.**
- Built-in auto-rigging exists on the platform (not verified on pages read).

### 2.11 Rodin Gen-2.5 (Hyper3D / Deemos) - hosted, multi-view

- https://hyper3d.ai/pricing , https://docs.hyper3d.ai/en/api-specification/rodin-gen2-5 , https://hyper3d.ai/legal/terms , https://hyper3d.ai/legal/privacy
- Multi-image: "Submit one to five `images`"; first image drives materials. `condition_mode` `concat` = multiple views of one object (from fal.ai / Scenario docs, not Hyper3D's own page; not verified). A `TAPose` flag for human-like models exists per third-party docs (not verified). Quad mesh mode: not verified on the 2.5 page (examples use `mesh_mode=Raw`).
- Cost: pricing page banner said "Prices can't be shown right now"; listed Creator $30/mo (~60 models), Business $120/mo, Free with direct credits at $1.5 each. API: base Gen-2.5 0.5 credits. Multi-image is "Limited" on Free.
- Rights: Rodin: Hyper3D "will not limit your use of such Output"; export for "private or commercial use" depends on plan. No ownership statement; no copyrightability warranty.
- Data: ToS s5: may use prompts and outputs "to provide, maintain and improve our services, and conduct and support research", including human review. Privacy policy: inputs kept until account deletion and used "to continuously provide you with better services"; no training opt-out described; refers to Delaware law, no GDPR section.

### 2.12 Tripo - hosted, multi-view

- https://www.tripo3d.ai/pricing (returned 403 to fetch), https://developers.tripo3d.ai/
- Developer page lists "Multiview to 3D" at 20-30 credits, "$0.10/ model" from 10 credits; P2.0 model advertises "Native quad topology". Which views, how many, pose options: not documented on pages reached (not verified).
- Plans, licence, training: only third-party and Tripo blog/help snippets reached: Free tier CC BY 4.0, no commercial use; Pro ~$19.90/mo with 3,000 credits; paid inputs/outputs excluded from training (Tripo help, ToS s5.2.2 per snippet). **All not verified on official pages.**

---

## 3. Fit for this character

- The figure is a near-silhouette: black body, white contour. Image-to-3D models infer depth from shading and texture. A flat black fill gives them almost no depth cues inside the outline; the outline itself is well captured by the views. Expect: good outer silhouette from front and side, guessed cross-sections (body roundness, breast/hip/buttock volume, limb section), and possibly blobby hands, fused fingers, fused legs/arm gaps if the pose has limbs close to the body. Not tested; this is an expectation, not a measurement.
- Multi-view models (Hunyuan-2mv, Pixal3D, Meshy, Rodin, HY 3D Global) use the side and back views, which directly constrain the depth profile. Single-image models (TRELLIS.2, SPAR3D, CharacterGen, StdGEN) will invent the side profile, which is exactly what matters most here.
- All outputs are dense triangle meshes (or decimated / quad-dominant remeshes on hosted services). None gives clean edge loops for deformation, none is guaranteed symmetric, and none is rigged (Meshy has optional A/T-pose and separate rigging; not tested). All need retopology and rigging.
- Turnaround sheets are orthographic; most models assume perspective cameras (Pixal3D example FOV 20 deg, which is close to orthographic). Minor distortion expected; not verified.
- Preprocessing needed for any option: crop the three views out of the turnaround at identical scale and vertical alignment, place each on a plain/transparent background, same canvas size. For Pixal3D also write `transforms.json`.

---

## 4. Recommendation

**Hybrid, with the script-built mesh as the deliverable.**

1. Build the body by script (procedural lofting) as planned. It gives clean, symmetric quad topology with edge loops where joints bend, exact control of proportions, and no licence, privacy or download issues. The sheets are already the ideal input for this: orthographic front/side/back give the loft its width (front) and depth (side) profiles directly - which is what an image-to-3D model would be guessing anyway.
2. Optionally, generate one image-to-3D mesh from the front/side/back crops and import it into Blender only as a **reference volume** (wireframe / in-front, non-rendered) to check cross-section roundness that the orthographic sheets cannot show (e.g. chest, hip, thigh sections). Optionally use it as a shrinkwrap target for a few interior loops, never as the shipped mesh.
3. Do not use an image-to-3D output as the starting topology: it would need full retopology, symmetrisation and rigging, which is more work than lofting for a slim, mostly smooth figure, and the black-fill art gives the models little to work with.

Which reference-volume source, in order:

- **A. Pixal3D multi-view (local)** - best technical fit (true multi-view with camera poses, newest, MIT, runs on a 4090). Blockers: HF EU-disallowed flag on the repo (may refuse the download from NL; not verified), DINOv3 manual-approval gate, RMBG-2.0 non-commercial gate, ~24 GB of MV checkpoints (plus DINOv3 and possibly RMBG-2.0; total not verified), Linux-first setup (WSL likely). Heavy to set up for a reference-only mesh.
- **B. Meshy Pro (hosted)**, 1-4 views, A-pose option, ~EUR 19 for one month, 20-30 credits per try (~30-50 tries in 1,000 credits). Simplest. Cost: training use of uploads unless opted out by email; data may leave the EU.
- **C. Tencent HY 3D Global (hosted, 3.1)**, front + left/right/back, Geometry mode, ~$0.50 per multi-view geometry job, 200 free credits (~8 jobs). DPSA says inputs are deleted after processing and outputs kept up to 7 days; output ownership and EU terms not verified - read the ToS before use.
- Not recommended: Hunyuan3D-2mv / 2.1 / Omni local weights (licence explicitly excludes the EU), single-image models (invent the side profile), CraftsMan (multi-view not released), Tripo (official terms not verifiable today).

If the scripted loft from the three orthographic views already matches the sheets in Blender (overlay check from front, side, back), step 2 can be skipped entirely.

---

## 5. What the user would have to approve

Script-only (recommended baseline): nothing - no download, account, licence or payment.

If adding a reference volume:

| Route | Downloads | Accounts / gates | Licence acceptance | Payment | Privacy |
|---|---|---|---|---|---|
| Pixal3D MV local | ~23.6 GB Pixal3D MV ckpts (or 46 GB full repo) + DINOv3 ViT-L (size not verified) + possibly RMBG-2.0 (size not verified) + Python/CUDA env, likely WSL | Hugging Face account; DINOv3 access request (name, date of birth, country, affiliation; manual approval); RMBG-2.0 form | MIT (Pixal3D), Meta DINOv3 licence (terms not read), BRIA RMBG-2.0 CC BY-NC 4.0; HF EU flag may block the download | None | Local only |
| Meshy | None (browser) | Meshy account | Meshy Terms of Use + Privacy Policy | Pro EUR 19/month (first month advertised at EUR 9.50) - cancel after use | Email support@meshy.ai to opt out of training before uploading; data may be processed outside the EU |
| Tencent HY 3D Global | None | Tencent Cloud international account (likely identity/billing verification; not verified) | Tencent Cloud / HY 3D Global ToS and DPSA | 200 free credits may suffice; otherwise prepaid 1,000 credits = $15 | Inputs deleted after processing, outputs kept up to 7 days (DPSA); EU transfer terms not verified |
| Rodin | None | Hyper3D account | Hyper3D ToS (outputs may be used to improve services and for research) | Creator $30/month | No training opt-out described |

Upload of the artist's design sheets to any hosted service should also be cleared with the artist (their art, possibly unreleased).
