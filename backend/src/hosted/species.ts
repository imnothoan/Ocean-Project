import { Router } from "express";
import multer from "multer";
import { route } from "./client.js";
import { HttpError } from "../middleware/errors.js";

export const species = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
});

species.post(
  "/ai/species",
  upload.single("image"),
  route(async (_db, req) => {
    if (!req.file) {
      throw new HttpError(400, "Image is required");
    }

    const response = await fetch("http://127.0.0.1:8001/predict", {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: new Uint8Array(req.file.buffer),
      signal: AbortSignal.timeout(30000),
    }).catch(() => {
      throw new HttpError(503, "AI service unavailable");
    });

    if (!response.ok) {
      throw new HttpError(
        response.status === 400 ? 400 : 502,
        "Could not classify image",
      );
    }

    return response.json();
  }),
);
