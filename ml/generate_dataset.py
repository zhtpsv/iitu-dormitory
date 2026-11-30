from pathlib import Path

import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent

rng = np.random.default_rng(42)

N_SAMPLES = 2000

sleep_options = [
    "Early bird",
    "Night owl",
    "Flexible"
]

smoking_options = ["Yes", "No"]

records = []

for _ in range(N_SAMPLES):

    sleep_a = rng.choice(sleep_options)
    sleep_b = rng.choice(sleep_options)

    clean_a = rng.integers(1, 6)
    clean_b = rng.integers(1, 6)

    noise_a = rng.integers(1, 6)
    noise_b = rng.integers(1, 6)

    guests_a = rng.integers(1, 6)
    guests_b = rng.integers(1, 6)

    smoking_a = rng.choice(
        smoking_options,
        p=[0.2, 0.8]
    )

    smoking_b = rng.choice(
        smoking_options,
        p=[0.2, 0.8]
    )

    sleep_mismatch = int(
        sleep_a != sleep_b
        and sleep_a != "Flexible"
        and sleep_b != "Flexible"
    )

    clean_difference = abs(clean_a - clean_b)

    noise_difference = abs(noise_a - noise_b)

    guests_difference = abs(guests_a - guests_b)

    smoking_mismatch = int(smoking_a != smoking_b)

    interaction_penalty = (
        8 if clean_difference >= 3
        and noise_difference >= 3
        else 0
    )

    random_noise = rng.normal(0, 3)

    compatibility = (
        100
        - sleep_mismatch * 12
        - clean_difference * 7
        - noise_difference * 8
        - guests_difference * 5
        - smoking_mismatch * 30
        - interaction_penalty
        + random_noise
    )

    compatibility = round(
        float(np.clip(compatibility, 0, 100)),
        2
    )

    records.append({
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

        "sleep_mismatch": sleep_mismatch,
        "clean_difference": clean_difference,
        "noise_difference": noise_difference,
        "guests_difference": guests_difference,
        "smoking_mismatch": smoking_mismatch,

        "compatibility_score": compatibility
    })

df = pd.DataFrame(records)

df.to_csv(
    BASE_DIR / "dataset.csv",
    index=False
)

print("=" * 50)
print("ROOMMATE MATCHING DATASET")
print("=" * 50)

print("Total records:", len(df))
print("Total columns:", len(df.columns))
print("Missing values:", df.isnull().sum().sum())

print("\nDataset preview:")
print(df.head())

print("\nCompatibility statistics:")
print(df["compatibility_score"].describe())

print("\nDataset saved successfully: dataset.csv")