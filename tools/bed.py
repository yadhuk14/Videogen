"""Original synthesized music bed + SFX, mixed under the narration (all numpy, no samples).

Usage: python tools/bed.py <voice.wav> <out mix.wav> --cuts 144,224,606,781 --clink 755 [--pop 890] [--fps 30]
Bed: soft plucked arpeggio (I-vi-IV-V in C, 100 bpm) + sub pad, ducked ~-10 dB under speech.
SFX: whoosh at each cut, glassy clink at --clink, a bright pop at --pop.
"""
import argparse
import numpy as np, soundfile as sf

SR = 48000
rng = np.random.default_rng(7)


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)


def pluck(freq, dur, d=0.35):
    n = int(SR * dur); t = np.arange(n) / SR
    w = np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(4 * np.pi * freq * t) + 0.1 * np.sin(6 * np.pi * freq * t)
    return w * env(n, 0.005, d)


def whoosh(dur=0.45):
    n = int(SR * dur); x = rng.standard_normal(n)
    # sweep a one-pole lowpass upward then down
    k = np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.25 + 0.02
    y = np.zeros(n); acc = 0.0
    for i in range(n):
        acc += k[i] * (x[i] - acc); y[i] = acc
    return y * np.sin(np.linspace(0, np.pi, n)) * 1.6


def clink():
    out = 0
    for f, a in ((2093, 1), (3136, 0.6), (4699, 0.35)):
        out = out + a * pluck(f, 1.2, 0.25)
    return out * 0.5


def pop():
    n = int(SR * 0.25); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (900 - 1800 * t) * t) * env(n, 0.002, 0.05)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("voice"); ap.add_argument("out")
    ap.add_argument("--cuts", default=""); ap.add_argument("--clink", type=int); ap.add_argument("--pop", type=int)
    ap.add_argument("--fps", type=int, default=30); ap.add_argument("--frames", type=int)
    a = ap.parse_args()
    v, sr = sf.read(a.voice, dtype="float32")
    if v.ndim > 1: v = v.mean(1)
    assert sr == SR, sr
    n = max(len(v), int((a.frames or 0) / a.fps * SR)) + SR // 2
    bed = np.zeros(n)
    beat = 60 / 100 / 2  # eighth notes
    chords = [[261.6, 329.6, 392.0, 523.3], [220.0, 261.6, 329.6, 440.0], [174.6, 220.0, 261.6, 349.2], [196.0, 246.9, 293.7, 392.0]]
    i = 0
    while i * beat * SR < n:
        ch = chords[(i // 16) % 4]
        note = ch[[0, 1, 2, 3, 2, 1, 2, 3][i % 8]] * 2
        s = int(i * beat * SR); p = pluck(note, 0.6) * (0.9 if i % 2 == 0 else 0.6)
        bed[s:s + len(p)] += p[: n - s]
        if i % 16 == 0:  # soft bass under each chord
            b = pluck(ch[0] / 2, beat * 16, 1.2) * 0.8
            bed[s:s + len(b)] += b[: n - s]
        i += 1
    bed *= 0.06
    # duck under speech (envelope follower on the voice)
    vv = np.zeros(n); vv[: len(v)] = np.abs(v)
    win = int(0.08 * SR); e = np.convolve(vv, np.ones(win) / win, "same")
    duck = 1 - 0.68 * np.clip(e / (e.max() * 0.15 + 1e-9), 0, 1)
    duck = np.convolve(duck, np.ones(win) / win, "same")
    bed *= duck
    sfx = np.zeros(n)
    def put(x, frame, g):
        s = int(frame / a.fps * SR); sfx[s:s + len(x)] += g * x[: n - s]
    for c in [int(c) for c in a.cuts.split(",") if c]:
        put(whoosh(), c - 6, 0.18)
    if a.clink is not None: put(clink(), a.clink, 0.22)
    if a.pop is not None: put(pop(), a.pop, 0.25)
    mix = bed + sfx; mix[: len(v)] += v
    mix /= max(1.0, np.abs(mix).max() / 0.97)
    sf.write(a.out, mix.astype(np.float32), SR)
    print("wrote", a.out, round(n / SR, 2), "s")


if __name__ == "__main__":
    main()
