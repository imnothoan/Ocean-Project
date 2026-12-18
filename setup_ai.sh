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
cd "$AI"
export PYTHONUTF8=1
PY=.venv/bin/python
case "$(uname -s)" in
    MINGW*|MSYS*|CYGWIN*)
        # MSYS Python has bin/python but cannot load native Windows ONNX wheels.
        # Leave the existing environment intact and prefer native CPython.
        compatible='import sys,sysconfig; sys.exit(not ((3,11) <= sys.version_info[:2] <= (3,14) and sysconfig.get_platform() == "win-amd64"))'
        PY=.venv-win/Scripts/python.exe
        if .venv/Scripts/python.exe -c "$compatible" 2>/dev/null; then
            PY=.venv/Scripts/python.exe
        elif [[ ! -f "$PY" ]]; then
            if py -3 -c "$compatible" 2>/dev/null; then
                py -3 -m venv .venv-win
            elif python -c "$compatible" 2>/dev/null; then
                python -m venv .venv-win
            else
                # Bootstrap a managed x64 Python from Git Bash without touching PATH.
                if command -v uv >/dev/null; then
                    UV=uv
                else
                    BOOT=python
                    if [[ -x .venv/bin/python ]]; then BOOT=.venv/bin/python; fi
                    mkdir -p .bootstrap
                    echo "uv==0.13.9 --hash=sha256:6a44b2ed8111d2f60d2b92627c5dccda3f7ed7570b18ce115e569cd68c28246b" > .bootstrap/uv.txt
                    "$BOOT" -m pip download --platform win_amd64 --only-binary=:all: \
                        --no-deps --dest .bootstrap --require-hashes -r .bootstrap/uv.txt
                    "$BOOT" -m zipfile -e .bootstrap/uv-0.13.9-py3-none-win_amd64.whl .bootstrap
                    UV=.bootstrap/uv-0.13.9.data/scripts/uv.exe
                fi
                "$UV" venv --seed --managed-python --python 3.11 .venv-win
            fi
        fi
        ;;
    *)
        if [[ ! -x "$PY" ]]; then python3 -m venv .venv; fi
        ;;
esac

echo "===== INSTALL DEPENDENCIES ====="
"$PY" -m pip install -r requirements.txt
if [[ "${1:-}" == "--start" ]]; then
    exec "$PY" -m uvicorn server:app --host 127.0.0.1 --port 8001
fi

echo "===== TEST TOXIC AI ====="
"$PY" toxic_predict.py "Toi yeu bien Viet Nam."
echo "Start both models from the repository root: bash setup_ai.sh --start"
