"""Generate the promo voiceover with a local neural TTS (Kokoro-82M, voice af_heart).

Usage: python tools/make_vo.py <model.onnx> <voices.npz> <out_dir>
Writes one WAV per line plus vo.json with trimmed speech timings.
"""
import json, sys, os
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

LINES = [
    ("hook",    "Your headphones have been lying to you."),
    ("feel",    "This is what music is supposed to feel like."),
    ("meet",    "Meet your new favourite headphones."),
    ("anc",     "One tap, and the whole world goes quiet."),
    ("battery", "Forty hours of battery. A whole week, on one charge."),
    ("hifi",    "Crystal clear highs, and bass you can actually feel."),
    ("comfort", "So soft, you'll forget you're even wearing them."),
    ("proof",   "Over ten thousand listeners already made the switch."),
    ("cta",     "Feel every beat. Live the sound."),
    ("link",    "Tap the link, and get yours today."),
]
VOICE, SPEED = "af_heart", 1.06

def trim(sig, sr, thr_db=-42):
    frame = int(sr * 0.01)
    rms = np.array([np.sqrt(np.mean(sig[i:i+frame]**2) + 1e-12) for i in range(0, len(sig) - frame, frame)])
    db = 20 * np.log10(rms + 1e-9)
    idx = np.where(db > thr_db)[0]
    if len(idx) == 0: return 0, len(sig)
    a = max(0, idx[0] * frame - int(0.02 * sr)); b = min(len(sig), (idx[-1] + 1) * frame + int(0.06 * sr))
    return a, b

def main():
    model, voices, out = sys.argv[1:4]
    os.makedirs(out, exist_ok=True)
    k = Kokoro(model, voices)
    meta = []
    for key, text in LINES:
        sig, sr = k.create(text, voice=VOICE, speed=SPEED, lang="en-us")
        a, b = trim(sig, sr)
        sig = sig[a:b]
        # find internal pauses (for word timing): 10ms frames below threshold for >= 120ms
        frame = int(sr * 0.01)
        rms = np.array([np.sqrt(np.mean(sig[i:i+frame]**2) + 1e-12) for i in range(0, len(sig) - frame, frame)])
        quiet = 20 * np.log10(rms + 1e-9) < -40
        pauses, run = [], 0
        for i, q in enumerate(quiet):
            if q: run += 1
            else:
                if run >= 12: pauses.append([round((i - run) * 0.01, 3), round(i * 0.01, 3)])
                run = 0
        path = os.path.join(out, f"{key}.wav")
        sf.write(path, sig, sr, subtype="PCM_16")
        meta.append({"key": key, "text": text, "dur": round(len(sig) / sr, 3), "pauses": pauses})
        print(f"{key:8s} {len(sig)/sr:5.2f}s pauses={pauses}")
    json.dump({"voice": VOICE, "sr": sr, "lines": meta}, open(os.path.join(out, "vo.json"), "w"), indent=1)

if __name__ == "__main__":
    main()
