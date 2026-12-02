
from pathlib import Path
from typing import Literal

import json
import joblib
import numpy as np
import pandas as pd

from fastapi import FastAPI
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent

# ==========================================
# LOAD TRAINED MODEL
# ==========================================

bundle = joblib.load(
    BASE_DIR / "model.pkl"
)

model = bundle["model"]
model_name = bundle["model_name"]
features = bundle["features"]

EXPECTED_FEATURES = [
    "sleep_mismatch",
    "clean_difference",
    "noise_difference",
    "guests_difference",
    "smoking_mismatch",
    "study_mismatch",
    "personal_space_difference"
]

if list(features) != EXPECTED_FEATURES:

    raise RuntimeError(
        "Model feature mismatch. Run train.py first."
    )

# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="IITU Roommate Matching ML API",
    description=(
        "Machine learning API for roommate "
        "compatibility prediction using seven "
        "student preference parameters."
    ),
    version="2.0.0"
)

# ==========================================
# STUDENT PREFERENCES VALIDATION
# ==========================================

class StudentPreferences(BaseModel):

    # 1. Sleep schedule

    sleep: Literal[
        "Early bird",
        "Night owl",
        "Flexible"
    ]

    # 2. Cleanliness

    clean: int = Field(
        ge=1,
        le=5,
        description="Cleanliness preference"
    )

    # 3. Noise tolerance

    noise: int = Field(
        ge=1,
        le=5,
        description="Noise tolerance"
    )

    # 4. Guests frequency

    guests: int = Field(
        ge=1,
        le=5,
        description="Frequency of guests"
    )

    # 5. Smoking

    smoking: Literal[
        "Yes",
        "No"
    ]

    # 6. Study schedule

    study: Literal[
        "Morning",
        "Afternoon",
        "Evening",
        "Flexible"
    ]

    # 7. Personal space

    personal_space: int = Field(
        ge=1,
        le=5,
        description="Need for personal space"
    )


class PredictionRequest(BaseModel):

    student_a: StudentPreferences

    student_b: StudentPreferences


# ==========================================
# API STATUS
# ==========================================

@app.get("/")
def home():

    return {
        "status": "online",
        "service": "IITU Roommate Matching ML",
        "version": "2.0.0",
        "model": model_name,
        "dataset_type": "synthetic",
        "number_of_features": len(features),
        "features": features
    }


# ==========================================
# MODEL METRICS
# ==========================================

@app.get("/metrics")
def get_metrics():

    with open(
        BASE_DIR / "metrics.json",
        "r",
        encoding="utf-8"
    ) as file:

        return json.load(file)


# ==========================================
# COMPATIBILITY PREDICTION
# ==========================================

@app.post("/predict")
def predict(request: PredictionRequest):

    a = request.student_a
    b = request.student_b

    # Sleep schedule mismatch

    sleep_mismatch = int(
        a.sleep != b.sleep
        and a.sleep != "Flexible"
        and b.sleep != "Flexible"
    )

    # Study schedule mismatch

    study_mismatch = int(
        a.study != b.study
        and a.study != "Flexible"
        and b.study != "Flexible"
    )

    # Feature engineering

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
        ),

        "study_mismatch": study_mismatch,

        "personal_space_difference": abs(
            a.personal_space - b.personal_space
        )
    }

    # Convert input to DataFrame

    input_data = pd.DataFrame(
        [values],
        columns=features
    )

    # ML prediction

    prediction = model.predict(
        input_data
    )[0]

    score = round(
        float(np.clip(prediction, 0, 100)),
        2
    )

    # Compatibility level

    if score >= 90:

        level = "Excellent"

    elif score >= 80:

        level = "High"

    elif score >= 50:

        level = "Moderate"

    else:

        level = "Low"

    # API response

    return {
        "matchScore": score,
        "compatibilityLevel": level,
        "model": model_name,
        "method": "machine_learning",
        "datasetType": "synthetic",
        "numberOfFeatures": len(features),
        "features": values
    }
