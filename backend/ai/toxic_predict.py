import json
import os
import sys
import time
import unicodedata
from pathlib import Path

import numpy as np
import onnxruntime as ort
from transformers import AutoTokenizer
from underthesea import word_tokenize

ROOT = Path(__file__).resolve().parent / "models" / "toxic"

with open(ROOT / "metadata.json", encoding="utf-8") as f:
    meta = json.load(f)

LABELS = meta["labels"]
MAX_LENGTH = int(meta["max_length"])

tokenizer = AutoTokenizer.from_pretrained(
    str(ROOT / "tokenizer"),
    use_fast=False,
    local_files_only=True,
)

options = ort.SessionOptions()
options.graph_optimization_level = (
    ort.GraphOptimizationLevel.ORT_ENABLE_ALL
)
options.intra_op_num_threads = min(4, os.cpu_count() or 1)
options.inter_op_num_threads = 1

session = ort.InferenceSession(
    str(ROOT / meta["model_file"]),
    sess_options=options,
    providers=["CPUExecutionProvider"],
)


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFC", text)
    return " ".join(text.split())


def preprocess(text: str) -> str:
    return word_tokenize(
        normalize(text),
        format="text",
    )


def predict(text: str) -> dict:
    started = time.perf_counter()

    if not isinstance(text, str):
        raise ValueError("Text must be a string")

    text = normalize(text)

    if not text:
        raise ValueError("Text cannot be empty")

    if len(text) > 2000:
        raise ValueError("Text exceeds 2000 characters")

    segmented = preprocess(text)

    token_ids = tokenizer.encode(
        segmented,
        add_special_tokens=False,
        truncation=False,
    )

    window = MAX_LENGTH - tokenizer.num_special_tokens_to_add()
    stride = window - 24

    results = []

    for offset in range(0, max(1, len(token_ids)), stride):
        chunk = token_ids[offset:offset + window]

        ids = tokenizer.build_inputs_with_special_tokens(chunk)
        mask = [1] * len(ids)

        pad = MAX_LENGTH - len(ids)

        ids += [tokenizer.pad_token_id] * pad
        mask += [0] * pad

        encoded = {
            "input_ids": np.array([ids], dtype=np.int64),
            "attention_mask": np.array([mask], dtype=np.int64),
        }

        inputs = {
            item.name: encoded[item.name]
            for item in session.get_inputs()
        }

        logits = session.run(["logits"], inputs)[0][0]

        if len(logits) != len(LABELS):
            raise RuntimeError("Model label count mismatch")

        scores = np.exp(logits - np.max(logits))
        scores /= scores.sum()

        best = int(np.argmax(scores))
        results.append((best, scores))

        if offset + window >= len(token_ids):
            break

    blocked = [
        item for item in results
        if meta["policy"][LABELS[item[0]]] != "allow"
    ]

    best, scores = max(
        blocked or results,
        key=lambda item: float(item[1][item[0]]),
    )

    label = LABELS[best]
    allowed = meta["policy"][label] == "allow"

    return {
        "label": label,
        "label_id": best,
        "confidence": round(float(scores[best]), 6),
        "allowed": allowed,
        "action": meta["policy"][label],
        "message": meta["messages"][label],
        "retry_required": not allowed,
        "account_penalty": False,
        "probabilities": {
            name: round(float(score), 6)
            for name, score in zip(LABELS, scores)
        },
        "latency_ms": round(
            (time.perf_counter() - started) * 1000,
            2,
        ),
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python toxic_predict.py TEXT")
        sys.exit(1)

    result = predict(" ".join(sys.argv[1:]))

    print(json.dumps(
        result,
        ensure_ascii=False,
        indent=2,
    ))
