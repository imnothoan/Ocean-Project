# Ocean AI Services

## Models

- AI1: Sea turtle species classification.
- AI2: Vietnamese toxic comment classification (PhoBERT).
- Runtime: ONNX Runtime CPU.
- Python 3.11–3.14. Python 3.11 uses NumPy 2.4.6.
- Shared FastAPI server, port 8001.

## Install and start both models

From the repository root in Git Bash on Windows x64, or Bash on macOS/Linux, run

```bash
bash setup_ai.sh --start
```

Leave that terminal open and run `npm run phone` in a second terminal at the repository root.
Omit `--start` to install and test the comment model without starting a server.

The script verifies the PhoBERT download against its SHA256 checksum. On Windows it uses native CPython for ONNX. It can create a separate `.venv-win` without replacing an MSYS environment. If no compatible Windows Python is available, it uses uv to obtain managed Python 3.11. A first install needs internet access.

## Health checks

- GET /health
- GET /health/toxic

## AI2 moderation

- POST /moderate
- Request: {"text": "Your comment"}

Labels:
- CLEAN: Allow.
- OFFENSIVE: Request revision.
- HATE: Request revision.

Rejected comments retain the user's draft.
No automatic account penalty is applied.

The laptop API allows comments when local PhoBERT is offline. It checks again on the next submission. Production still requires moderation. The species model can run independently.

## Model storage

Large AI2 ONNX files are excluded from Git.
Tokenizer files and metadata are tracked in Git.

## Known limitations

Direct Supabase writes may bypass Express moderation.
Production enforcement requires additional database authorization changes.
