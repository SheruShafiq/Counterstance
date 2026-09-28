# Convert render_song.mjs / render_sounds.mjs output (raw float32 stereo, 44.1 kHz) to a WAV.
import sys, numpy as np, soundfile as sf
x = np.fromfile(sys.argv[1], dtype='<f4').reshape(-1, 2); sf.write(sys.argv[2], x, 44100, subtype='FLOAT'); print(sys.argv[2], x.shape[0] / 44100, 's')
