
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
    r2_score,
    make_scorer
)

BASE_DIR = Path(__file__).resolve().parent

RANDOM_STATE = 42



df = pd.read_csv(
    BASE_DIR / "dataset.csv"
)

FEATURES = [
    "sleep_mismatch",
    "clean_difference",
    "noise_difference",
    "guests_difference",
    "smoking_mismatch",
    "study_mismatch",
    "personal_space_difference"
]

TARGET = "compatibility_score"


required_columns = FEATURES + [TARGET]

missing_columns = [
    column
    for column in required_columns
    if column not in df.columns
]

if missing_columns:
    raise ValueError(
        f"Missing columns: {missing_columns}"
    )

if df[required_columns].isnull().any().any():
    raise ValueError(
        "Dataset contains missing values"
    )

if not np.isfinite(
    df[required_columns].to_numpy(dtype=float)
).all():
    raise ValueError(
        "Dataset contains non-finite values"
    )

if not df[TARGET].between(0, 100).all():
    raise ValueError(
        "Invalid compatibility scores"
    )

for feature in FEATURES:

    allowed = (
        [0, 1]
        if feature.endswith("_mismatch")
        else [0, 1, 2, 3, 4]
    )

    if not df[feature].isin(allowed).all():
        raise ValueError(
            f"Invalid feature values: {feature}"
        )

X = df[FEATURES]
y = df[TARGET]


groups = X.astype(str).agg(
    "|".join,
    axis=1
)


splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.2,
    random_state=RANDOM_STATE
)

train_indices, test_indices = next(
    splitter.split(X, y, groups=groups)
)

X_train = X.iloc[train_indices]
X_test = X.iloc[test_indices]

y_train = y.iloc[train_indices]
y_test = y.iloc[test_indices]

groups_train = groups.iloc[train_indices]
groups_test = groups.iloc[test_indices]



group_overlap = len(
    set(groups_train) & set(groups_test)
)

if group_overlap != 0:
    raise RuntimeError(
        "Data leakage detected"
    )


models = {
    "Linear Regression": LinearRegression(),

    "Random Forest": RandomForestRegressor(
        n_estimators=200,
        max_depth=12,
        min_samples_leaf=2,
        random_state=RANDOM_STATE,
        n_jobs=-1
    )
}

def compatibility_rmse(y_true, y_pred):

    y_pred = np.clip(
        y_pred,
        0,
        100
    )

    return float(
        np.sqrt(
            mean_squared_error(y_true, y_pred)
        )
    )


rmse_scorer = make_scorer(
    compatibility_rmse,
    greater_is_better=False
)


cv = GroupKFold(n_splits=5)

results = {}

best_model = None
best_model_name = None
best_rmse = float("inf")

print("=" * 60)
print("IITU ROOMMATE COMPATIBILITY ML")
print("=" * 60)

print("Dataset type: Synthetic")
print("Dataset size:", len(df))
print("Number of features:", len(FEATURES))
print("Training records:", len(X_train))
print("Testing records:", len(X_test))
print("Unique feature groups:", groups.nunique())
print("Training groups:", groups_train.nunique())
print("Testing groups:", groups_test.nunique())
print("Train/test group overlap:", group_overlap)

print("\nINPUT FEATURES")

for index, feature in enumerate(
    FEATURES,
    start=1
):
    print(f"{index}. {feature}")


for name, model in models.items():

    print("\nTraining:", name)

    cv_scores = cross_val_score(
        model,
        X_train,
        y_train,
        groups=groups_train,
        cv=cv,
        scoring=rmse_scorer,
        error_score="raise"
    )

    cv_rmse = float(
        -cv_scores.mean()
    )

    results[name] = {
        "CV_RMSE": round(cv_rmse, 4)
    }

    print(
        "Cross-validation RMSE:",
        round(cv_rmse, 4)
    )

    if cv_rmse < best_rmse:

        best_rmse = cv_rmse
        best_model = model
        best_model_name = name


best_model.fit(
    X_train,
    y_train
)


predictions = best_model.predict(
    X_test
)

predictions = np.clip(
    predictions,
    0,
    100
)

mae = mean_absolute_error(
    y_test,
    predictions
)

rmse = np.sqrt(
    mean_squared_error(
        y_test,
        predictions
    )
)

r2 = r2_score(
    y_test,
    predictions
)

test_metrics = {
    "MAE": round(float(mae), 4),
    "RMSE": round(float(rmse), 4),
    "R2": round(float(r2), 4)
}


joblib.dump(
    {
        "model": best_model,
        "model_name": best_model_name,
        "features": FEATURES
    },
    BASE_DIR / "model.pkl"
)


metrics = {
    "dataset_type": "synthetic",

    "dataset_size": len(df),

    "number_of_features": len(FEATURES),

    "features": FEATURES,

    "training_size": len(X_train),

    "testing_size": len(X_test),

    "unique_feature_groups": int(
        groups.nunique()
    ),

    "training_groups": int(
        groups_train.nunique()
    ),

    "testing_groups": int(
        groups_test.nunique()
    ),

    "train_test_group_overlap": group_overlap,

    "cross_validation_folds": 5,

    "selected_model": best_model_name,

    "results": results,

    "test_metrics": test_metrics
}

with open(
    BASE_DIR / "metrics.json",
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        metrics,
        file,
        indent=4
    )


test_cases = {
    "Perfect match": [
        0, 0, 0, 0, 0, 0, 0
    ],

    "Minor differences": [
        0, 1, 1, 0, 0, 0, 1
    ],

    "Different study schedule": [
        0, 0, 0, 0, 0, 1, 0
    ],

    "Different personal space needs": [
        0, 0, 0, 0, 0, 0, 4
    ],

    "Smoking mismatch": [
        0, 0, 0, 0, 1, 0, 0
    ],

    "Maximum differences": [
        1, 4, 4, 4, 1, 1, 4
    ]
}


print("\n" + "=" * 60)

print("BEST MODEL:", best_model_name)

print("\nFINAL TEST RESULTS")

print("MAE:", round(mae, 4))
print("RMSE:", round(rmse, 4))
print("R2:", round(r2, 4))

print("\nEXAMPLE PREDICTIONS")

for name, values in test_cases.items():

    input_data = pd.DataFrame(
        [values],
        columns=FEATURES
    )

    prediction = best_model.predict(
        input_data
    )[0]

    score = round(
        float(np.clip(prediction, 0, 100)),
        2
    )

    print(f"{name}: {score}%")

print("\nModel saved: model.pkl")
print("Metrics saved: metrics.json")

print("=" * 60)
