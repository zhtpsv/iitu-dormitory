
from pathlib import Path
from typing import Literal

import joblib
import numpy as np
import pandas as pd

from fastapi import FastAPI
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent

# Load trained model
bundle = joblib.load(
    BASE_DIR / "model.pkl"
)

model = bundle["model"]
model_name = bundle["model_name"]
features = bundle["features"]

app = FastAPI(
    title="IITU Roommate Matching ML API",
    version="1.0.0"
)


# Student preferences validation
class StudentPreferences(BaseModel):

    sleep: Literal[
        "Early bird",
        "Night owl",
        "Flexible"
    ]

    clean: int = Field(ge=1, le=5)

    noise: int = Field(ge=1, le=5)

    guests: int = Field(ge=1, le=5)

    smoking: Literal["Yes", "No"]


class PredictionRequest(BaseModel):

    student_a: StudentPreferences

    student_b: StudentPreferences


# API status
@app.get("/")
def home():

    return {
        "status": "online",
        "service": "IITU Roommate Matching ML",
        "model": model_name,
        "dataset_type": "synthetic"
    }


# Compatibility prediction
@app.post("/predict")
def predict(request: PredictionRequest):

    a = request.student_a
    b = request.student_b

    sleep_mismatch = int(
        a.sleep != b.sleep
        and a.sleep != "Flexible"
        and b.sleep != "Flexible"
    )

    values = {
        "sleep_mismatch": sleep_mismatch,

        "clean_difference": abs(
            a.clean - b.clean
        ),

        "noise_difference": abs(
            a.noise - b.noise
        ),

        "guests_difference": abs(
            a.guests - b.guests
        ),

        "smoking_mismatch": int(
            a.smoking != b.smoking
        )
    }

    input_data = pd.DataFrame(
        [values],
        columns=features
    )

    prediction = model.predict(input_data)[0]

    score = round(
        float(np.clip(prediction, 0, 100)),
        2
    )

    if score >= 90:
        level = "Excellent"

    elif score >= 80:
        level = "High"

    elif score >= 50:
        level = "Moderate"

    else:
        level = "Low"

    return {
        "matchScore": score,
        "compatibilityLevel": level,
        "model": model_name,
        "method": "machine_learning",
        "datasetType": "synthetic",
        "features": values
    }