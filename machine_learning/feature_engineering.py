import pandas as pd
from pathlib import Path

# Define file locations
BASE_DIR = Path(__file__).resolve().parent
INPUT_FILE = BASE_DIR / "data" / "kuching_cleaned.csv"
OUTPUT_FILE = BASE_DIR / "data" / "kuching_training.csv"

# 1. Load cleaned dataset
df = pd.read_csv(INPUT_FILE)

print("=== FEATURE ENGINEERING ===")
print("Original records:", len(df))

# 2. Convert and sort dates
df["DATE"] = pd.to_datetime(df["DATE"])
df = df.sort_values("DATE").reset_index(drop=True)

# 3. Verify that records are consecutive daily records
if not df["DATE"].diff().dropna().eq(pd.Timedelta(days=1)).all():
    raise ValueError("Dataset contains missing or duplicate dates.")

# 4. Create target for the upcoming seven days
future_flood = []

for day in range(1, 8):
    future_flood.append(df["Flood"].shift(-day))

future_flood = pd.concat(future_flood, axis=1)

df["Flood_Next_7_Days"] = future_flood.max(
    axis=1, skipna=False
)

# 5. Remove records without complete future data
df = df.dropna(subset=["Flood_Next_7_Days"]).copy()

# Convert target into integer (0 or 1)
df["Flood_Next_7_Days"] = df["Flood_Next_7_Days"].astype(int)

# 6. Select input features
features = [
    "Temperature_C",
    "Humidity_pct",
    "Wind_Speed_ms",
    "Rainfall_3day",
    "Rainfall_7day",
    "Rainfall_14day",
    "Month",
    "Is_Monsoon"
]

# 7. Prepare final training dataset
training_data = df[
    ["DATE"] + features + ["Flood_Next_7_Days"]
]

# 8. Display results
print("\nSelected features:")
for feature in features:
    print("-", feature)

print("\nTotal training records:", len(training_data))

print("\nTarget distribution:")
print(training_data["Flood_Next_7_Days"].value_counts().sort_index())

# 9. Save the training dataset
training_data.to_csv(OUTPUT_FILE, index=False)

print("\nFeature engineering completed successfully!")
print("Training dataset saved to:", OUTPUT_FILE)