from collections import deque
from pathlib import Path
from typing import Deque

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field


BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model" / "model.joblib"
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(
    title="Iris Species Intelligence",
    description="A polished interface and API for iris species prediction.",
    version="2.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


class FlowerData(BaseModel):
    sepal_length: float = Field(..., ge=0, le=10)
    sepal_width: float = Field(..., ge=0, le=10)
    petal_length: float = Field(..., ge=0, le=10)
    petal_width: float = Field(..., ge=0, le=10)


class BatchPredictionRequest(BaseModel):
    flowers: list[FlowerData] = Field(..., min_length=1, max_length=100)


SPECIES = ("setosa", "versicolor", "virginica")
FEATURE_NAMES = ("sepal_length", "sepal_width", "petal_length", "petal_width")
PREDICTION_HISTORY: Deque[dict] = deque(maxlen=50)

try:
    model = joblib.load(MODEL_PATH)
except FileNotFoundError as exc:
    raise RuntimeError(f"Model file not found: {MODEL_PATH}") from exc
except (EOFError, OSError) as exc:
    raise RuntimeError(f"Unable to load model file: {MODEL_PATH}") from exc


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


def predict_one(data: FlowerData) -> dict:
    features = np.array([[
        data.sepal_length,
        data.sepal_width,
        data.petal_length,
        data.petal_width,
    ]])

    prediction = int(model.predict(features)[0])
    probabilities = model.predict_proba(features)[0]
    confidence = float(probabilities[prediction])

    return {
        "prediction": prediction,
        "flower": SPECIES[prediction],
        "confidence": round(confidence, 4),
        "probabilities": {
            SPECIES[index]: round(float(probability), 4)
            for index, probability in enumerate(probabilities)
        },
        "features": data.model_dump(),
    }


@app.get("/", include_in_schema=False)
def home():
    index_file = STATIC_DIR / "index.html"
    if index_file.exists():
        return FileResponse(index_file)
    return {"name": app.title, "docs": "/docs", "health": "/health"}


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model": type(model).__name__,
        "modelLoaded": True,
        "version": app.version,
        "historyLimit": PREDICTION_HISTORY.maxlen,
    }


@app.get("/api/species")
def species():
    return [
        {
            "id": 0,
            "name": "Setosa",
            "description": "Small petals with a compact, distinctive structure.",
        },
        {
            "id": 1,
            "name": "Versicolor",
            "description": "Medium-sized flower with balanced sepal and petal dimensions.",
        },
        {
            "id": 2,
            "name": "Virginica",
            "description": "The largest iris variety, with broad petals and sepals.",
        },
    ]


@app.get("/api/examples")
def examples():
    return [
        {"label": "Setosa sample", "sepal_length": 5.1, "sepal_width": 3.5, "petal_length": 1.4, "petal_width": 0.2},
        {"label": "Versicolor sample", "sepal_length": 5.9, "sepal_width": 2.8, "petal_length": 4.3, "petal_width": 1.3},
        {"label": "Virginica sample", "sepal_length": 6.5, "sepal_width": 3.0, "petal_length": 5.8, "petal_width": 2.2},
    ]


@app.post("/predict")
def predict(data: FlowerData):
    result = predict_one(data)
    PREDICTION_HISTORY.appendleft(result)
    return result


@app.post("/api/predict/batch")
def predict_batch(request: BatchPredictionRequest):
    results = [predict_one(item) for item in request.flowers]
    PREDICTION_HISTORY.extendleft(reversed(results))
    return {"count": len(results), "results": results}


@app.get("/api/history")
def history():
    return {"count": len(PREDICTION_HISTORY), "results": list(PREDICTION_HISTORY)}


@app.delete("/api/history")
def clear_history():
    PREDICTION_HISTORY.clear()
    return {"cleared": True, "count": 0}
