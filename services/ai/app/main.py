"""Entry point of the Python AI/NLP Service.

Run with:  python -m app.main   (docs/decisions/0004-ai-service.md §4)
"""

import os
from pathlib import Path

import uvicorn
from fastapi import FastAPI
from pydantic import BaseModel, Field

from app.extractors.skills import build_extractors, count_sections
from app.matching.careers import ReferenceModel, TrainedModel, predict

SERVICE_NAME = "ai-service"

# Configuration comes from environment variables (CLAUDE.md §12, §13).
# Defaults are for local development only.
ENVIRONMENT = os.getenv("NODE_ENV", "development")
PORT = int(os.getenv("AI_SERVICE_PORT", "8000"))
IS_DEVELOPMENT = ENVIRONMENT == "development"
# Processed reference dataset (skills, aliases, occupations). Docker mounts it
# read-only at /data; locally it is the repository's datasets/processed.
# (the default is only computed outside Docker, where /app has no parent folders)
DATASET_DIR = Path(os.getenv("DATASET_DIR") or Path(__file__).resolve().parents[3] / "datasets" / "processed")
# Phase 6 output folder; unset = reference stand-in model (careers.py)
MODEL_DIR = os.getenv("MODEL_DIR")

# Loaded once at start-up (about 0.2 s), shared by every request
EXTRACTORS = build_extractors(DATASET_DIR / "skill")
MODEL = TrainedModel(Path(MODEL_DIR)) if MODEL_DIR else ReferenceModel(DATASET_DIR)

# Interactive API docs are disabled outside development (ADR 0004 §5).
app = FastAPI(
    title="Career Prediction AI Service",
    docs_url="/docs" if IS_DEVELOPMENT else None,
    redoc_url="/redoc" if IS_DEVELOPMENT else None,
    openapi_url="/openapi.json" if IS_DEVELOPMENT else None,
)


@app.get("/health")
def health() -> dict:
    """Liveness check used by the Express backend (ENVIRONMENT_SETUP §39).

    Uses the Standard Response Format (API.md §6).
    Must not expose sensitive information (ENVIRONMENT_SETUP §40).
    """
    return {
        "success": True,
        "data": {"status": "ok", "service": SERVICE_NAME},
    }


class ResumeSections(BaseModel):
    projects: list[str] = Field(default=[], max_length=50)
    experience: list[str] = Field(default=[], max_length=50)
    certificates: list[str] = Field(default=[], max_length=50)


class ExtractRequest(BaseModel):
    text: str = Field(max_length=20_000)
    sections: ResumeSections | None = None


class PredictRequest(BaseModel):
    skills: list[str] = Field(max_length=500)


@app.post("/extract")
def extract(body: ExtractRequest) -> dict:
    """Skills found in resume text by both methods of hypothesis 7.1 (ADR 0013 §4),
    plus how many items of each resume section mention each skill (ADR 0016)."""
    data = {method: sorted(ex.find(body.text)) for method, ex in
            (("proposed", EXTRACTORS["PROPOSED"]), ("baseline", EXTRACTORS["BASELINE"]))}
    data["evidence"] = count_sections(EXTRACTORS["PROPOSED"], body.sections.model_dump()) if body.sections else {}
    return {"success": True, "data": data}


@app.post("/predict")
def predict_families(body: PredictRequest) -> dict:
    """Score of every career family and the top 3 with their skill profiles."""
    return {"success": True, "data": predict(MODEL, set(body.skills))}


if __name__ == "__main__":
    # 0.0.0.0 = listen on all network interfaces, so other containers
    # (the backend) can reach this service inside Docker.
    uvicorn.run(app, host="0.0.0.0", port=PORT)
