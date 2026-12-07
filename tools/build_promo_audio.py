"""Ayesh launch film — soundtrack, sound design, VO mix and shared timeline.

Everything here is synthesized from scratch (no samples):
  * an Afro-pop groove at 100 BPM (kick, clap, rim, shaker, log-drum bass,
    Rhodes-style keys, marimba hook)
  * sound design: impacts, riser, whooshes, glitch, ticks, pops, taps
  * the voiceover (made by tools/make_vo.py) placed on the beat grid,
    lightly compressed, with the music side-chained underneath it

Outputs
  promo/timeline.json  — scene / word / beat timings used by the visuals
  promo/build/mix.wav  — the final stereo mix (48 kHz)

Usage: python tools/build_promo_audio.py
"""
import json
import os
import re

import numpy as np
import soundfile as sf
from scipy import signal

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VO_DIR = os.path.join(ROOT, "promo", "vo")
OUT_DIR = os.path.join(ROOT, "promo", "build")

SR = 48000
BPM = 100
BEAT = 60 / BPM          # 0.6 s
STEP = BEAT / 4          # 16th note
BAR = BEAT * 4           # 2.4 s
TOTAL = 31.8
RNG = np.random.default_rng(7)

# scene id, start (s), VO key, VO start (s)
SCENES = [
    ("hook",    0.0,  "hook",    0.12),
    ("feel",    2.4,  "feel",    2.45),
    ("meet",    4.8,  "meet",    4.95),
    ("anc",     7.8,  "anc",     7.95),
    ("battery", 11.4, "battery", 11.5),
    ("hifi",    15.0, "hifi",    15.1),
    ("comfort", 18.6, "comfort", 18.7),
    ("proof",   21.6, "proof",   21.7),
    ("cta",     25.2, "cta",     25.35),
]
EXTRA_VO = [("link", 28.0)]
DROP_START, DROP_END = 4.8, 30.0


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
def secs(n):
    return int(round(n * SR))


def tt(dur):
    return np.arange(secs(dur)) / SR


def noise(dur):
    return RNG.standard_normal(secs(dur))


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="high", fs=SR, output="sos"), x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="low", fs=SR, output="sos"), x)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


class Bus:
    def __init__(self):
        self.L = np.zeros(secs(TOTAL + 3))
        self.R = np.zeros(secs(TOTAL + 3))

    def add(self, x, at, gain=1.0, pan=0.0):
        i = secs(at)
        if i >= len(self.L):
            return
        x = x[: len(self.L) - i] * gain
        l = np.cos((pan + 1) * np.pi / 4)
        r = np.sin((pan + 1) * np.pi / 4)
        self.L[i:i + len(x)] += x * l * 1.414
        self.R[i:i + len(x)] += x * r * 1.414

    def stereo(self):
        return np.stack([self.L, self.R], axis=1)


def reverb_ir(rt=1.6, dur=2.2, bright=6000):
    t = tt(dur)
    env = np.exp(-6.9 * t / rt)
    irl = lp(noise(dur), bright) * env
    irr = lp(noise(dur), bright) * env
    pre = secs(0.012)
    irl[:pre] = 0
    irr[:pre] = 0
    return irl / np.abs(irl).sum() * 25, irr / np.abs(irr).sum() * 25


def apply_reverb(st, wet, rt=1.6, bright=6000):
    irl, irr = reverb_ir(rt, bright=bright)
    l = signal.fftconvolve(st[:, 0], irl)[: len(st)]
    r = signal.fftconvolve(st[:, 1], irr)[: len(st)]
    return st + wet * np.stack([l, r], axis=1)


# --------------------------------------------------------------------------
# instruments
# --------------------------------------------------------------------------
def kick():
    t = tt(0.55)
    f = 46 + 120 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 5.5)
    click = bp(noise(0.55), 1500, 6000) * np.exp(-t * 250) * 0.35
    return np.tanh((body + click) * 1.6) * 0.9


def clap():
    out = np.zeros(secs(0.5))
    for k, d in enumerate([0, 0.011, 0.023]):
        n = bp(noise(0.5), 900, 3200) * np.exp(-tt(0.5) * (90 if k < 2 else 16))
        out[secs(d):] += n[: len(out) - secs(d)]
    return out * 0.55


def rim():
    t = tt(0.12)
    s = (np.sin(2 * np.pi * 1750 * t) * 0.6 + np.sin(2 * np.pi * 820 * t) * 0.5) * np.exp(-t * 55)
    return (s + bp(noise(0.12), 2000, 7000) * np.exp(-t * 300) * 0.5) * 0.35


def shaker(v=1.0):
    t = tt(0.09)
    env = (1 - np.exp(-t * 400)) * np.exp(-t * 55)
    return hp(noise(0.09), 6000) * env * 0.16 * v


def hat_open():
    t = tt(0.4)
    return hp(noise(0.4), 7500) * np.exp(-t * 10) * 0.12


def logdrum(m, dur=0.42):
    t = tt(dur)
    f = mtof(m) * (1 + 0.5 * np.exp(-t * 60))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) + 0.25 * np.sin(2 * ph)
    env = np.exp(-t * 7) * (1 - np.exp(-t * 900))
    return np.tanh(s * env * 2.0) * 0.55


def keys(notes, dur):
    t = tt(dur + 0.8)
    out = np.zeros_like(t)
    trem = 1 + 0.12 * np.sin(2 * np.pi * 4.6 * t)
    env = np.where(t < dur, 1.0, np.exp(-(t - dur) * 5)) * (1 - np.exp(-t * 200)) * (0.55 + 0.45 * np.exp(-t * 1.8))
    for m in notes:
        f = mtof(m)
        out += np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 4) + 0.12 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t * 7)
    return out * env * trem * 0.07


def pad(notes, dur):
    t = tt(dur + 1.0)
    out = np.zeros_like(t)
    for m in notes:
        for det in (-0.12, 0.12):
            f = mtof(m) * 2 ** (det / 12)
            out += signal.sawtooth(2 * np.pi * f * t + RNG.random() * 6)
    out = lp(out, 1400)
    env = np.minimum(1, t / 0.35) * np.where(t < dur, 1.0, np.exp(-(t - dur) * 3))
    return out * env * 0.018


def marimba(m):
    t = tt(0.6)
    f = mtof(m)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 8) + 0.35 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t * 32)) * 0.22


# --------------------------------------------------------------------------
# sound design
# --------------------------------------------------------------------------
def impact(size=1.0):
    t = tt(2.6)
    sub = np.sin(2 * np.pi * np.cumsum(38 + 40 * np.exp(-t * 6)) / SR) * np.exp(-t * 1.6)
    hit = lp(noise(2.6), 3500) * np.exp(-t * 9) * 0.6
    crack = bp(noise(2.6), 2000, 9000) * np.exp(-t * 40) * 0.5
    return np.tanh((sub * 1.1 + hit + crack) * 1.3) * 0.75 * size


def riser(dur):
    t = tt(dur)
    k = t / dur
    n = noise(dur)
    out = np.zeros_like(n)
    blk = secs(0.05)
    for i in range(0, len(n), blk):
        c = 300 * (9000 / 300) ** k[min(i, len(k) - 1)]
        out[i:i + blk] = bp(n[max(0, i - 512):i + blk], max(60, c * 0.7), min(SR / 2 - 100, c * 1.3))[-len(n[i:i + blk]):]
    tone = np.sin(2 * np.pi * np.cumsum(180 * (6 ** k)) / SR) * 0.25
    return (out * 0.55 + tone) * (k ** 2.2) * 0.55


def whoosh(dur=0.55, up=True):
    t = tt(dur)
    k = t / dur
    env = np.sin(np.pi * k) ** 2
    n = noise(dur)
    lo = bp(n, 300, 1400)
    hi = bp(n, 1500, 7000)
    mix = k if up else 1 - k
    return (lo * (1 - mix) + hi * mix) * env * 0.42


def glitch():
    out = np.zeros(secs(0.32))
    pos = 0
    while pos < len(out) - secs(0.03):
        L = secs(RNG.uniform(0.012, 0.035))
        seg = np.sign(np.sin(2 * np.pi * RNG.uniform(200, 1800) * tt(L / SR))) * 0.25 + bp(noise(L / SR), 800, 6000) * 0.4
        out[pos:pos + L] += seg
        pos += L + secs(RNG.uniform(0, 0.02))
    return out * 0.5


def tick():
    t = tt(0.03)
    return np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 260) * 0.25


def pop(m=79):
    t = tt(0.12)
    f = mtof(m) * (1 + 0.6 * np.exp(-t * 60))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * 0.3


def tap():
    t = tt(0.08)
    return (bp(noise(0.08), 1500, 5000) * np.exp(-t * 180) + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 60) * 0.6) * 0.45


def stamp():
    t = tt(0.6)
    return np.tanh((np.sin(2 * np.pi * 70 * t) * np.exp(-t * 9) + lp(noise(0.6), 2500) * np.exp(-t * 25) * 0.7) * 1.4) * 0.6


def soft_thump():
    t = tt(0.5)
    return lp(noise(0.5), 500) * np.exp(-t * 12) * 0.8 + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 14) * 0.4


# --------------------------------------------------------------------------
# VO + word timings
# --------------------------------------------------------------------------
def word_timings(line, start):
    words = line["text"].split()
    dur = line["dur"]
    pauses = line["pauses"]
    weights = [len(re.sub(r"[^\w']", "", w)) + 2 for w in words]
    # word boundaries (after word i) and their char-proportional position
    total = sum(weights)
    cum = np.cumsum(weights)[:-1] / total
    speech = dur - sum(b - a for a, b in pauses)
    anchors = {}
    for a, b in pauses:
        frac = (a - sum(min(pb, a) - pa for pa, pb in pauses if pa < a)) / max(speech, 1e-6)
        best, bd = None, 9
        for i, c in enumerate(cum):
            d = abs(c - frac) * (0.5 if re.search(r"[.,!?]$", words[i]) else 1.0)
            if d < bd and i not in anchors:
                best, bd = i, d
        if best is not None:
            anchors[best] = (a, b)
    # build segments
    segs, s0, t0 = [], 0, 0.0
    for i in sorted(anchors):
        a, b = anchors[i]
        segs.append((s0, i + 1, t0, a))
        s0, t0 = i + 1, b
    segs.append((s0, len(words), t0, dur))
    out = []
    for ws, we, ta, tb in segs:
        w = weights[ws:we]
        acc = ta
        for j, k in enumerate(range(ws, we)):
            d = (tb - ta) * w[j] / sum(w)
            out.append({"w": words[k], "t0": round(start + acc, 3), "t1": round(start + acc + d, 3)})
            acc += d
    return out


def load_vo():
    meta = json.load(open(os.path.join(VO_DIR, "vo.json")))
    lines = {l["key"]: l for l in meta["lines"]}
    return lines


def compress(x, thr_db=-20, ratio=3.0, att=0.004, rel=0.12):
    env = np.zeros_like(x)
    a_att, a_rel = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR))
    lvl = 0.0
    ax = np.abs(x)
    for i in range(len(x)):
        c = ax[i]
        lvl = a_att * lvl + (1 - a_att) * c if c > lvl else a_rel * lvl + (1 - a_rel) * c
        env[i] = lvl
    db = 20 * np.log10(env + 1e-9)
    gr = np.where(db > thr_db, (thr_db - db) * (1 - 1 / ratio), 0)
    return x * 10 ** (gr / 20)


# --------------------------------------------------------------------------
# build
# --------------------------------------------------------------------------
def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    vo_lines = load_vo()

    # ---- timeline: words ----
    words, vo_events = [], []
    for sid, start, key, at in SCENES:
        words += [dict(w, line=key) for w in word_timings(vo_lines[key], at)]
        vo_events.append((key, at))
    for key, at in EXTRA_VO:
        words += [dict(w, line=key) for w in word_timings(vo_lines[key], at)]
        vo_events.append((key, at))

    def wt(line, word, which="t0"):
        for w in words:
            if w["line"] == line and re.sub(r"[^\w']", "", w["w"]).lower() == word:
                return w[which]
        raise KeyError((line, word))

    music, drums, sfx, voice = Bus(), Bus(), Bus(), Bus()
    kicks = []

    # ---- groove ----
    CHORDS = [
        (45, [57, 60, 64, 67]),   # Am7
        (41, [53, 57, 60, 64]),   # Fmaj7
        (48, [55, 60, 64, 71]),   # Cmaj7
        (43, [55, 59, 62, 64]),   # G6
    ]
    KICK = [0, 7, 8]
    CLAP = [4, 12]
    RIM = [3, 6, 10, 13]
    BASS = [(0, 0), (3, 0), (6, 7), (10, 0), (12, 12), (14, 7)]
    MEL = [[(0, 76), (3, 79), (6, 81), (10, 79), (12, 76)],
           [(0, 74), (3, 76), (6, 72), (8, 69), (11, 72), (14, 74)]]
    nbars = int(np.ceil(TOTAL / BAR))
    for b in range(nbars):
        t_bar = b * BAR
        root, notes = CHORDS[b % 4]
        in_drop = DROP_START <= t_bar < DROP_END
        intro = t_bar < 2.4
        build = 2.4 <= t_bar < DROP_START
        if t_bar < 30.0:
            music.add(keys(notes, BAR * 0.98), t_bar, 0.9 if in_drop else 0.6, -0.15)
            music.add(pad(notes, BAR), t_bar, 1.0 if in_drop else 0.7, 0.2)
        for s in range(16):
            t = t_bar + s * STEP
            if t >= DROP_END:
                break
            swing = STEP * 0.12 if s % 2 else 0.0
            if in_drop:
                if s in KICK:
                    drums.add(kick(), t, 1.0); kicks.append(round(t, 3))
                if s in CLAP:
                    drums.add(clap(), t, 0.8, 0.05)
                if s in RIM:
                    drums.add(rim(), t + swing, 0.8, -0.35)
                drums.add(shaker(1.0 if s % 4 == 2 else 0.55), t + swing, 1.0, 0.4)
                if s == 14:
                    drums.add(hat_open(), t + swing, 1.0, 0.25)
                for st, iv in BASS:
                    if st == s:
                        music.add(logdrum(root + iv), t, 1.0)
                for st, m in MEL[b % 2]:
                    if st == s and b >= 3:
                        music.add(marimba(m), t + swing, 0.8, 0.3 if b % 2 else -0.3)
            elif intro:
                if s in (0, 8):
                    drums.add(kick(), t, 0.85); kicks.append(round(t, 3))
                if s % 2 == 0:
                    drums.add(shaker(0.5), t, 0.8, 0.4)
                if s == 0:
                    music.add(logdrum(root), t, 0.9)
            elif build:
                if s % 4 == 0:
                    drums.add(kick(), t, 0.9); kicks.append(round(t, 3))
                drums.add(shaker(0.8 if s % 2 else 0.5), t + swing, 1.0, 0.4)
                if s in (0, 6, 10):
                    music.add(logdrum(root + (0 if s != 6 else 7)), t, 0.9)

    # snare roll into the drop
    t = DROP_START - 1.2
    step = STEP
    while t < DROP_START - 0.02:
        k = 1 - (DROP_START - t) / 1.2
        drums.add(clap(), t, 0.25 + 0.5 * k, 0.05)
        t += step if k < 0.5 else step / 2
    # last bar: final stab
    music.add(keys([57, 60, 64, 67, 72], 2.2), 30.0, 1.2)
    music.add(pad([57, 64, 69], 1.6), 30.0, 1.2)
    music.add(logdrum(45, 1.2), 30.0, 1.0)
    drums.add(kick(), 30.0, 1.0); kicks.append(30.0)

    # ---- sound design ----
    sfx.add(impact(1.0), 0.0, 0.9)
    sfx.add(riser(1.9), DROP_START - 1.9, 0.8)
    sfx.add(impact(1.1), DROP_START, 1.0)
    sfx.add(impact(1.0), 25.2, 0.9)
    for cut in (2.4, 7.8, 11.4, 15.0, 18.6, 21.6):
        sfx.add(whoosh(0.5, cut % 2 < 1), cut - 0.3, 0.9, -0.5 if cut % 4.8 < 2.4 else 0.5)
    t_lying = wt("hook", "lying")
    sfx.add(glitch(), t_lying - 0.02, 0.6)
    sfx.add(glitch(), 2.25, 0.5)
    t_tap = wt("anc", "tap")
    sfx.add(tap(), t_tap + 0.05, 1.0)
    sfx.add(soft_thump(), t_tap + 0.35, 0.8)
    t_forty = wt("battery", "forty")
    for i in range(20):
        sfx.add(tick(), t_forty + 0.15 + i * 0.055, 0.7 + i * 0.02, (i % 2) * 0.4 - 0.2)
    sfx.add(stamp(), wt("battery", "week"), 0.9)
    t_bass = wt("hifi", "bass")
    sfx.add(impact(0.9), t_bass, 0.8)
    t_crystal = wt("hifi", "crystal")
    for i in range(6):
        sfx.add(pop(88 + i * 2), t_crystal + i * 0.06, 0.25, 0.6 - i * 0.2)
    t_soft = wt("comfort", "soft")
    sfx.add(soft_thump(), t_soft, 0.7)
    sfx.add(soft_thump(), t_soft + 0.9, 0.5)
    t_over = wt("proof", "over")
    for i in range(9):
        sfx.add(pop(76 + (i % 4) * 3), t_over + 0.2 + i * 0.16, 0.6, ((i % 3) - 1) * 0.5)
    t_tap2 = wt("link", "tap")
    sfx.add(tap(), t_tap2 + 0.05, 1.0)

    # ---- VO ----
    for key, at in vo_events:
        x, sr = sf.read(os.path.join(VO_DIR, key + ".wav"), dtype="float64")
        if sr != SR:
            x = signal.resample_poly(x, SR, sr)
        x = hp(x, 90)
        x = compress(x, -22, 3.0)
        x = x + 0.22 * hp(x, 3000)           # presence
        x = x / (np.abs(x).max() + 1e-9) * 0.9
        voice.add(x, at, 1.0)

    # ---- mix ----
    mus = music.stereo()
    dr = drums.stereo()
    fx = sfx.stereo()
    vo = voice.stereo()

    n = len(mus)
    tl = np.arange(n) / SR

    # "the whole world goes quiet" — muffle the music under ANC
    t_world = wt("anc", "whole")
    m = np.clip((tl - (t_world - 0.25)) / 0.35, 0, 1) * np.clip((11.25 - tl) / 0.5, 0, 1)
    band = np.stack([m, m], axis=1)
    mus_lp = np.stack([lp(mus[:, 0], 380, 4), lp(mus[:, 1], 380, 4)], axis=1)
    dr_lp = np.stack([lp(dr[:, 0], 300, 4), lp(dr[:, 1], 300, 4)], axis=1)
    mus = mus * (1 - band) + mus_lp * band
    dr = dr * (1 - band) + dr_lp * band * 0.7

    # side-chain music + drums under the voice
    vo_env = np.abs(vo).max(axis=1)
    vo_env = signal.sosfilt(signal.butter(1, 6, fs=SR, output="sos"), vo_env)
    vo_env = np.clip(vo_env / (vo_env.max() + 1e-9) * 3.0, 0, 1)
    duck = 1 - 0.42 * vo_env
    # gentle kick pump on the musical bed
    pump = np.ones(n)
    for k in kicks:
        i = secs(k)
        L = min(secs(0.25), n - i)
        if L > 0:
            pump[i:i + L] = np.minimum(pump[i:i + L], 1 - 0.25 * np.exp(-np.arange(L) / (0.06 * SR)))

    bed = apply_reverb(mus, 0.22, 1.8) * (duck * pump)[:, None] + dr * duck[:, None] * 0.95
    fx = apply_reverb(fx, 0.25, 1.4)
    vo = apply_reverb(vo, 0.07, 0.7, 7000)

    if os.environ.get("STEMS"):
        for name, st in (("bed", bed), ("fx", fx), ("vo", vo)):
            sf.write(os.path.join(OUT_DIR, "stem_" + name + ".wav"), st[:secs(TOTAL)].astype(np.float32), SR, subtype="FLOAT")
    # tame the sub so the voice carries on phone speakers
    for c in range(2):
        bed[:, c] = hp(bed[:, c], 32)
        bed[:, c] = bed[:, c] - 0.32 * lp(bed[:, c], 120)
    mix = bed * 0.62 + fx * 0.75 + vo * 1.3
    # fade tail
    end = secs(TOTAL)
    fade = secs(0.6)
    mix[end - fade:end] *= np.linspace(1, 0, fade)[:, None]
    mix = mix[:end]
    # master: soft clip + normalise
    peak = np.abs(mix).max()
    mix = np.tanh(mix / peak * 1.25) / np.tanh(1.25) * 0.93
    sf.write(os.path.join(OUT_DIR, "mix.wav"), mix.astype(np.float32), SR, subtype="FLOAT")

    # ---- timeline for the visuals ----
    timeline = {
        "fps": 30, "width": 1080, "height": 1920, "duration": TOTAL, "bpm": BPM,
        "scenes": [{"id": s[0], "start": s[1]} for s in SCENES],
        "words": words,
        "kicks": kicks,
        "drop": [DROP_START, DROP_END],
        "marks": {
            "lying": t_lying, "tap": t_tap, "world": t_world, "forty": t_forty,
            "week": wt("battery", "week"), "crystal": t_crystal, "bass": t_bass,
            "soft": t_soft, "over": t_over, "tap2": t_tap2,
            "feel": wt("feel", "feel"), "meet": wt("meet", "meet"),
            "every": wt("cta", "feel"), "live": wt("cta", "live"), "favourite": wt("meet", "favourite"),
            "forget": wt("comfort", "forget"), "ten": wt("proof", "ten"),
        },
    }
    json.dump(timeline, open(os.path.join(ROOT, "promo", "timeline.json"), "w"), indent=1)
    print("mix:", round(len(mix) / SR, 2), "s;", len(words), "words;", len(kicks), "kicks")
    print(json.dumps(timeline["marks"]))


if __name__ == "__main__":
    main()
