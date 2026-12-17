#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
AI="$ROOT/backend/ai"
MODEL="$AI/models/toxic/phobert.onnx"

URL="https://github.com/imnothoan/Ocean-Project/releases/download/ai-toxic-v1/phobert.onnx"
SHA="07179bf8fe64cab891ffc0d371657afc4f4bffb5ade70ec018253b6ffe6caf90"

mkdir -p "$AI/models/toxic"

echo "===== CHECK MODEL ====="

if ! echo "$SHA  $MODEL" | sha256sum -c --status; then
    echo "Downloading PhoBERT model..."
    curl -fL --retry 3 "$URL" -o "$MODEL.part"

    echo "$SHA  $MODEL.part" | sha256sum -c
    mv "$MODEL.part" "$MODEL"
else
    echo "Model already exists and checksum is valid."
fi

echo "===== PYTHON ENVIRONMENT ====="

if [ ! -x "$AI/.venv/bin/python" ]; then
    python3 -m venv "$AI/.venv"
fi

echo "===== INSTALL DEPENDENCIES ====="

"$AI/.venv/bin/python" -m pip install \
    -r "$AI/requirements.txt"

echo "===== TEST TOXIC AI ====="

"$AI/.venv/bin/python" "$AI/toxic_predict.py" \
    "Toi yeu bien Viet Nam."

echo "===== SETUP COMPLETE ====="
echo "Start AI server:"
echo "cd backend/ai"
echo ".venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 8001"
