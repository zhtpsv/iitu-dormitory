
from pathlib import Path

import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent

rng = np.random.default_rng(42)

N_SAMPLES = 10000

sleep_options = [
    "Early bird",
    "Night owl",
    "Flexible"
]

study_options = [
    "Morning",
    "Afternoon",
    "Evening",
    "Flexible"
]

smoking_options = ["Yes", "No"]

records = []

for _ in range(N_SAMPLES):

    # 1. Sleep schedule
    sleep_a = rng.choice(sleep_options)
    sleep_b = rng.choice(sleep_options)

    # 2. Cleanliness
    clean_a = rng.integers(1, 6)
    clean_b = rng.integers(1, 6)

    # 3. Noise tolerance
    noise_a = rng.integers(1, 6)
    noise_b = rng.integers(1, 6)

    # 4. Guests frequency
    guests_a = rng.integers(1, 6)
    guests_b = rng.integers(1, 6)

    # 5. Smoking
    smoking_a = rng.choice(
        smoking_options,
        p=[0.2, 0.8]
    )

    smoking_b = rng.choice(
        smoking_options,
        p=[0.2, 0.8]
    )

    # 6. Study schedule
    study_a = rng.choice(study_options)
    study_b = rng.choice(study_options)

    # 7. Personal space
    personal_space_a = rng.integers(1, 6)
    personal_space_b = rng.integers(1, 6)

    # Feature engineering

    sleep_mismatch = int(
        sleep_a != sleep_b
        and sleep_a != "Flexible"
        and sleep_b != "Flexible"
    )

    clean_difference = abs(clean_a - clean_b)

    noise_difference = abs(noise_a - noise_b)

    guests_difference = abs(guests_a - guests_b)

    smoking_mismatch = int(smoking_a != smoking_b)

    study_mismatch = int(
        study_a != study_b
        and study_a != "Flexible"
        and study_b != "Flexible"
    )

    personal_space_difference = abs(
        personal_space_a - personal_space_b
    )

    # Interaction penalties

    interaction_penalty = 0

    if clean_difference >= 3 and noise_difference >= 3:
        interaction_penalty += 5

    if sleep_mismatch == 1 and noise_difference >= 3:
        interaction_penalty += 4

    if guests_difference >= 3 and personal_space_difference >= 3:
        interaction_penalty += 4

    # Random variation
    random_noise = rng.normal(0, 3)

    # Compatibility score

    compatibility = (
        100
        - sleep_mismatch * 20
        - (clean_difference / 4) * 15
        - (noise_difference / 4) * 15
        - (guests_difference / 4) * 10
        - smoking_mismatch * 25
        - study_mismatch * 5
        - (personal_space_difference / 4) * 10
        - interaction_penalty
        + random_noise
    )

    compatibility = round(
        float(np.clip(compatibility, 0, 100)),
        2
    )

    records.append({

        # Student preferences

        "sleep_a": sleep_a,
        "sleep_b": sleep_b,

        "clean_a": clean_a,
        "clean_b": clean_b,

        "noise_a": noise_a,
        "noise_b": noise_b,

        "guests_a": guests_a,
        "guests_b": guests_b,

        "smoking_a": smoking_a,
        "smoking_b": smoking_b,

        "study_a": study_a,
        "study_b": study_b,

        "personal_space_a": personal_space_a,
        "personal_space_b": personal_space_b,

        # ML features

        "sleep_mismatch": sleep_mismatch,

        "clean_difference": clean_difference,

        "noise_difference": noise_difference,

        "guests_difference": guests_difference,

        "smoking_mismatch": smoking_mismatch,

        "study_mismatch": study_mismatch,

        "personal_space_difference": personal_space_difference,


        "compatibility_score": compatibility
    })

df = pd.DataFrame(records)

FEATURES = [
    "sleep_mismatch",
    "clean_difference",
    "noise_difference",
    "guests_difference",
    "smoking_mismatch",
    "study_mismatch",
    "personal_space_difference"
]


assert len(df) == N_SAMPLES

assert df.isnull().sum().sum() == 0

assert df["compatibility_score"].between(
    0, 100
).all()


df.to_csv(
    BASE_DIR / "dataset.csv",
    index=False
)


levels = pd.cut(
    df["compatibility_score"],
    bins=[-1, 50, 80, 90, 101],
    labels=[
        "Low",
        "Moderate",
        "High",
        "Excellent"
    ],
    right=False
)



print("=" * 60)
print("IITU ROOMMATE MATCHING DATASET")
print("=" * 60)

print("Dataset type: Synthetic")
print("Total records:", len(df))
print("Total columns:", len(df.columns))
print("ML input features:", len(FEATURES))
print("Missing values:", df.isnull().sum().sum())

print(
    "Unique feature combinations:",
    df[FEATURES].drop_duplicates().shape[0]
)

print("\nDataset preview:")
print(df.head())

print("\nCompatibility statistics:")
print(df["compatibility_score"].describe())

print("\nCompatibility distribution:")
print(levels.value_counts(sort=False))

print("\nDataset saved successfully: dataset.csv")
print("=" * 60)
