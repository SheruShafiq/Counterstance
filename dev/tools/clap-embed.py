# Dev-only: CLAP audio embeddings for dev/tools/sound-rate.mjs (RESEARCH.md, "Tooling for the PC": spike, 2026-11-03).
# One line of JSON per run: {"model": ..., "emb": {path: [floats, unit length]}}. The model is LAION's CLAP through transformers
# (laion/larger_clap_general: trained on general sound, effects included), on the GPU when there is one; audio resampled to its 48 kHz.
#   <venv>/python -I dev/tools/clap-embed.py a.wav b.wav ...
# The venv (2026-11-03, the PC): uv venv --python 3.12 ~/.venvs/clap; uv pip install torch torchaudio (cu128 index) transformers soundfile librosa
import json, sys
import numpy as np, soundfile as sf, librosa, torch
from transformers import ClapModel, ClapProcessor

NAME = 'laion/larger_clap_general'
dev = 'cuda' if torch.cuda.is_available() else 'cpu'
model = ClapModel.from_pretrained(NAME).to(dev).eval()
proc = ClapProcessor.from_pretrained(NAME)
out = {}
for p in sys.argv[1:]:
    a, sr = sf.read(p, dtype='float32', always_2d=True)
    a = librosa.resample(a.mean(axis=1), orig_sr=sr, target_sr=48000) if sr != 48000 else a.mean(axis=1)
    x = proc(audio=[a], sampling_rate=48000, return_tensors='pt').to(dev)
    with torch.no_grad():
        f = model.get_audio_features(**x)
    # (transformers 5 returns an output object, its projected embedding pooler_output; 4 returned the tensor itself)
    e = (f if torch.is_tensor(f) else f.pooler_output).reshape(-1)
    e = e / e.norm()
    out[p] = [round(float(v), 6) for v in e.cpu().numpy()]
print(json.dumps({'model': NAME, 'device': dev, 'emb': out}))
