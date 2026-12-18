# Ocean AI Services

## Models

- AI1: Sea turtle species classification.
- AI2: Vietnamese toxic comment classification (PhoBERT).
- Runtime: ONNX Runtime CPU.
- Python: 3.14 (tested).
- Shared FastAPI server, port 8001.

## Setup

From the repository root:

```bash
bash setup_ai.sh
```

The setup script downloads the AI2 model from GitHub Release
and verifies its SHA256 checksum.

## Running with Expo Go

After setup, `npm run phone` from the repository root starts the local service for comments. Wait for `Comment moderation ready · PhoBERT` before sending a new comment. If port 8001 is occupied, set `COMMENT_PORT` in `backend/.env` to a free port for moderation. A configured `AI_SERVICE_URL` takes precedence and leaves that service under your control.

## Start AI server manually

```bash
cd backend/ai
.venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 8001
```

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

If AI2 is unavailable, comment moderation returns HTTP 503.
AI1 can continue running.

## Model storage

Large AI2 ONNX files are excluded from Git.
Tokenizer files and metadata are tracked in Git.

## Known limitations

Direct Supabase writes may bypass Express moderation.
Production enforcement requires additional database authorization changes.
