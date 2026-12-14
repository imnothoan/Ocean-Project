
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
