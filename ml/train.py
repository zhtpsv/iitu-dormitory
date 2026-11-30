from pathlib import Path

import json
import joblib
import numpy as np
import pandas as pd

from sklearn.model_selection import (
    GroupShuffleSplit,
    GroupKFold,
    cross_val_score
)

from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor

from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score
)

BASE_DIR = Path(__file__).resolve().parent

# Load dataset
df = pd.read_csv(BASE_DIR / "dataset.csv")

FEATURES = [
    "sleep_mismatch",
    "clean_difference",
    "noise_difference",
    "guests_difference",
    "smoking_mismatch"
]

TARGET = "compatibility_score"

X = df[FEATURES]
y = df[TARGET]

# Group identical feature combinations
groups = X.astype(str).agg("|".join, axis=1)

# Split dataset
splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.2,
    random_state=42
)

train_indices, test_indices = next(
    splitter.split(X, y, groups=groups)
)

X_train = X.iloc[train_indices]
X_test = X.iloc[test_indices]

y_train = y.iloc[train_indices]
y_test = y.iloc[test_indices]

groups_train = groups.iloc[train_indices]

# Define ML models
models = {
    "Linear Regression": LinearRegression(),

    "Random Forest": RandomForestRegressor(
        n_estimators=200,
        max_depth=12,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1
    )
}

results = {}

best_model = None
best_model_name = None
best_rmse = float("inf")

cv = GroupKFold(n_splits=5)

print("=" * 50)
print("ROOMMATE COMPATIBILITY ML")
print("=" * 50)

print("Dataset size:", len(df))
print("Training records:", len(X_train))
print("Testing records:", len(X_test))

# Compare models using cross-validation
for name, model in models.items():

    cv_scores = cross_val_score(
        model,
        X_train,
        y_train,
        groups=groups_train,
        cv=cv,
        scoring="neg_root_mean_squared_error"
    )

    cv_rmse = float(-cv_scores.mean())

    results[name] = {
        "CV_RMSE": round(cv_rmse, 4)
    }

    print("\n" + name)
    print("Cross-validation RMSE:", round(cv_rmse, 4))

    if cv_rmse < best_rmse:

        best_rmse = cv_rmse
        best_model = model
        best_model_name = name

# Train selected model
best_model.fit(X_train, y_train)

# Evaluate on independent test data
predictions = best_model.predict(X_test)

predictions = np.clip(predictions, 0, 100)

mae = mean_absolute_error(y_test, predictions)

rmse = np.sqrt(
    mean_squared_error(y_test, predictions)
)

r2 = r2_score(y_test, predictions)

test_metrics = {
    "MAE": round(float(mae), 4),
    "RMSE": round(float(rmse), 4),
    "R2": round(float(r2), 4)
}

# Save trained model
joblib.dump(
    {
        "model": best_model,
        "model_name": best_model_name,
        "features": FEATURES
    },
    BASE_DIR / "model.pkl"
)

# Save evaluation results
metrics = {
    "dataset_type": "synthetic",
    "dataset_size": len(df),
    "training_size": len(X_train),
    "testing_size": len(X_test),
    "selected_model": best_model_name,
    "results": results,
    "test_metrics": test_metrics
}

with open(
    BASE_DIR / "metrics.json",
    "w",
    encoding="utf-8"
) as file:

    json.dump(metrics, file, indent=4)

# Example prediction
test_case = pd.DataFrame(
    [[0, 1, 1, 0, 0]],
    columns=FEATURES
)

prediction = best_model.predict(test_case)[0]

prediction = round(
    float(np.clip(prediction, 0, 100)),
    2
)

print("\n" + "=" * 50)

print("BEST MODEL:", best_model_name)

print("\nFINAL TEST RESULTS")
print("MAE:", round(mae, 4))
print("RMSE:", round(rmse, 4))
print("R2:", round(r2, 4))

print("\nTest compatibility score:", prediction)

print("Model saved: model.pkl")
print("Metrics saved: metrics.json")

print("=" * 50)