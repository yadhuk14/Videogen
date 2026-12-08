#!/usr/bin/env bash
# One-time setup for a fresh Claude Code cloud session (scheduled daily runs): Python TTS/ASR deps, Kokoro model +
# voices, renderer node_modules. Idempotent: skips whatever is already there. Run from the repo root.
#   bash tools/setup_session.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
KDIR="${KOKORO_DIR:-/home/user/models/kokoro}"
HF="https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main"
export HF_HUB_DISABLE_XET=1

python3 -c "import kokoro_onnx, faster_whisper, soundfile" 2>/dev/null || pip install -q kokoro-onnx faster-whisper soundfile

mkdir -p "$KDIR"
[ -s "$KDIR/model_quantized.onnx" ] || curl -fsSL --retry 4 -o "$KDIR/model_quantized.onnx" "$HF/onnx/model_quantized.onnx"
for v in bm_george am_michael bm_lewis am_adam; do
  [ -s "$KDIR/$v.bin" ] || curl -fsSL --retry 4 -o "$KDIR/$v.bin" "$HF/voices/$v.bin"
done
[ -s "$KDIR/voices.npz" ] || python3 - "$KDIR" <<'EOF'
import sys, glob, os, numpy as np
d = sys.argv[1]
np.savez(os.path.join(d, "voices.npz"), **{os.path.basename(p)[:-4]: np.fromfile(p, dtype=np.float32).reshape(-1, 1, 256) for p in glob.glob(os.path.join(d, "*.bin"))})
EOF

[ -d "$ROOT/renderer/node_modules/remotion" ] || (cd "$ROOT/renderer" && npm install --no-audit --no-fund --loglevel=error)
echo "setup ok: kokoro=$KDIR renderer=$ROOT/renderer"
