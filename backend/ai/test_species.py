
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent / "models"

with open(ROOT / "metadata.json", encoding="utf-8") as f:
    meta = json.load(f)

session = ort.InferenceSession(
    str(ROOT / meta["selected"]),
    providers=["CPUExecutionProvider"],
)

def predict(image_path):
    with Image.open(image_path) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")

    w, h = image.size
    resize = meta["resize"]
    crop = meta["center_crop"]

    ratio = resize / min(w, h)

    image = image.resize(
        (int(w * ratio), int(h * ratio)),
        Image.Resampling.BILINEAR,
    )

    w, h = image.size
    left = round((w - crop) / 2)
    top = round((h - crop) / 2)

    image = image.crop((left, top, left + crop, top + crop))

    x = np.asarray(image, dtype=np.float32) / 255.0

    mean = np.array(meta["mean"], dtype=np.float32)
    std = np.array(meta["std"], dtype=np.float32)

    x = (x - mean) / std
    x = np.transpose(x, (2, 0, 1))[None, ...]

    logits = session.run(["logits"], {"image": x})[0][0]

    scores = np.exp(logits - np.max(logits))
    scores /= scores.sum()

    ranking = np.argsort(scores)[::-1]
    best, second = map(int, ranking[:2])

    score = float(scores[best])
    margin = float(scores[best] - scores[second])

    accepted = (
        best != meta["other_id"]
        and score >= meta["threshold"]
        and margin >= meta["margin"]
    )

    return {
        "suggestion": meta["classes"][best] if accepted else None,
        "score": score,
        "margin": margin,
        "needs_review": not accepted,
    }

if __name__ == "__main__":
    print(json.dumps(
        predict(sys.argv[1]),
        ensure_ascii=False,
        indent=2,
    ))
