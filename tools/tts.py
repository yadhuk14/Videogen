"""Free local narration with Kokoro (kokoro-onnx), then clean-up and word timings.

Usage: python tools/tts.py <text_file> <out_dir> [--voice bm_george] [--speed 1.05]
Writes <out_dir>/voice_raw.wav, voice.wav (even pauses: 0.3 s after sentences, <=0.16 s inside, -14 LUFS, 48 kHz mono) and words.json.
Model files: $KOKORO_DIR (default /home/user/models/kokoro): model_quantized.onnx + voices.npz.
"""
import argparse, json, os, subprocess, sys
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
import numpy as np, soundfile as sf

KDIR = os.environ.get("KOKORO_DIR", "/home/user/models/kokoro")


# pause after each sentence/phrase end (seconds): even, natural rhythm instead of Kokoro's random gaps
PAUSE = {".": 0.30, "!": 0.26, "?": 0.38, ":": 0.22, ";": 0.22}
INNER_MAX = 0.16  # cap on pauses inside a sentence (commas) so they never outlast a full stop


def _trim(a, sr, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]
    return a[max(0, idx[0] - int(sr * 0.02)):idx[-1] + int(sr * 0.06)] if len(idx) else a


def _cap_inner(a, sr, cap):
    # shorten silent runs (>cap) inside a sentence to cap
    win = int(sr * 0.01); n = len(a) // win
    quiet = np.array([np.abs(a[i * win:(i + 1) * win]).max() < 0.01 for i in range(n)])
    out, i = [], 0
    while i < n:
        j = i
        while j < n and quiet[j] == quiet[i]: j += 1
        seg = a[i * win:j * win]
        if quiet[i] and (j - i) * win > cap * sr: seg = seg[:int(cap * sr)]
        out.append(seg); i = j
    out.append(a[n * win:])
    return np.concatenate(out)


def synth(text, voice, speed, out):
    import re
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(KDIR, "model_quantized.onnx"), os.path.join(KDIR, "voices.npz"))
    text = " ".join(text.split())
    # one sentence (or colon/semicolon phrase) per call, so every phrase gets a full, natural intonation curve
    sents = [x.strip() for x in re.findall(r"[^.!?:;]+[.!?:;]*", text) if x.strip()]
    parts, sr = [], 24000
    for snt in sents:
        a, sr = k.create(snt, voice=voice, speed=speed, lang="en-gb" if voice.startswith("b") else "en-us")
        a = _cap_inner(_trim(a, sr), sr, INNER_MAX)
        parts += [a, np.zeros(int(sr * PAUSE.get(snt[-1], 0.2)), np.float32)]
    sf.write(out, np.concatenate(parts[:-1] + [np.zeros(int(sr * 0.1), np.float32)]), sr)


def clean(src, dst):
    # cap silences at 0.25 s, gentle EQ, loudness -14 LUFS, 48 kHz
    af = ("silenceremove=stop_periods=-1:stop_duration=0.45:stop_threshold=-45dB,"
          "highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=5:release=80,"
          "loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af", af, "-ac", "1", dst], check=True)


def words(wav, out):
    from faster_whisper import WhisperModel
    m = WhisperModel("tiny.en", device="cpu", compute_type="int8")
    a, sr = sf.read(wav, dtype="float32")  # pass audio as an array (avoids PyAV version issues)
    if a.ndim > 1: a = a.mean(1)
    a = np.interp(np.arange(0, len(a), sr / 16000), np.arange(len(a)), a).astype(np.float32)
    segs, _ = m.transcribe(a, word_timestamps=True, language="en")
    w = [{"w": x.word.strip(), "s": round(x.start, 3), "e": round(x.end, 3)} for s in segs for x in s.words]
    json.dump(w, open(out, "w"), indent=0)
    return w


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("text"); ap.add_argument("out")
    ap.add_argument("--voice", default="bm_george"); ap.add_argument("--speed", type=float, default=1.1)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    raw, wav = os.path.join(a.out, "voice_raw.wav"), os.path.join(a.out, "voice.wav")
    synth(open(a.text).read(), a.voice, a.speed, raw)
    clean(raw, wav)
    w = words(wav, os.path.join(a.out, "words.json"))
    dur = sf.info(wav).duration
    gaps = [round(w[i + 1]["s"] - w[i]["e"], 2) for i in range(len(w) - 1)]
    print(json.dumps({"duration": round(dur, 2), "words": len(w), "wps": round(len(w) / dur, 2), "max_gap": max(gaps or [0])}))


if __name__ == "__main__":
    sys.exit(main())
