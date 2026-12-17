
from io import BytesIO
from fastapi import FastAPI, Body, HTTPException
from PIL import Image, UnidentifiedImageError
from test_species import predict

app = FastAPI(title="Ocean Species AI")

@app.get("/health")
def health():
    return {"status": "ok", "model": "species_fp32.onnx"}

@app.post("/predict")
def classify(image: bytes = Body(media_type="application/octet-stream")):
    if not image or len(image) > 10 * 1024 * 1024:
        raise HTTPException(400, "Invalid image size")

    try:
        return predict(BytesIO(image))
    except (UnidentifiedImageError, Image.DecompressionBombError,
            ValueError, OSError):
        raise HTTPException(400, "Invalid image")


# AI2 - Toxic Comment Moderation
from pydantic import BaseModel, Field
import logging

logger = logging.getLogger(__name__)

try:
    from toxic_predict import predict as predict_toxic
except Exception:
    logger.exception("AI2 model could not be loaded")
    predict_toxic = None


class ModerationRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


@app.post("/moderate")
def moderate(request: ModerationRequest):
    if predict_toxic is None:
        raise HTTPException(503, "Toxic model unavailable")
    try:
        return predict_toxic(request.text)
    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc


@app.get("/health/toxic")
def toxic_health():
    if predict_toxic is None:
        raise HTTPException(503, "Toxic model unavailable")
    return {
        "status": "ok",
        "model": "PhoBERT",
        "format": "fp32",
    }
