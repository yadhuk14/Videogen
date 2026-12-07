"""Free local narration with Kokoro (kokoro-onnx), then clean-up and word timings.

Usage: python tools/tts.py <text_file> <out_dir> [--voice bm_george] [--speed 1.05]
Writes <out_dir>/voice_raw.wav, voice.wav (pauses capped at 0.25 s, -14 LUFS, 48 kHz mono) and words.json.
Model files: $KOKORO_DIR (default /home/user/models/kokoro): model_quantized.onnx + voices.npz.
"""
import argparse, json, os, subprocess, sys
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
import numpy as np, soundfile as sf

KDIR = os.environ.get("KOKORO_DIR", "/home/user/models/kokoro")


def synth(text, voice, speed, out):
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(KDIR, "model_quantized.onnx"), os.path.join(KDIR, "voices.npz"))
    parts = []
    for line in [l.strip() for l in text.splitlines() if l.strip()]:
        a, sr = k.create(line, voice=voice, speed=speed, lang="en-gb" if voice.startswith("b") else "en-us")
        parts += [a, np.zeros(int(sr * 0.12), np.float32)]
    sf.write(out, np.concatenate(parts), sr)


def clean(src, dst):
    # cap silences at 0.25 s, gentle EQ, loudness -14 LUFS, 48 kHz
    af = ("silenceremove=stop_periods=-1:stop_duration=0.25:stop_threshold=-45dB,"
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
    ap.add_argument("--voice", default="bm_george"); ap.add_argument("--speed", type=float, default=1.05)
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
