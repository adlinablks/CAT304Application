import pandas as pd
from pathlib import Path

# Define file locations
BASE_DIR = Path(__file__).resolve().parent
INPUT_FILE = BASE_DIR / "data" / "malaysia_flood_master.csv"
OUTPUT_FILE = BASE_DIR / "data" / "kuching_cleaned.csv"

# 1. Load the original dataset
df = pd.read_csv(INPUT_FILE)

print("=== FLOOD DATA PREPROCESSING ===")
print("Original dataset size:", len(df))

# 2. Filter data for Kuching
kuching = df[df["City"].str.strip().str.lower() == "kuching"].copy()

print("Kuching records:", len(kuching))

# 3. Convert date column
kuching["DATE"] = pd.to_datetime(kuching["DATE"], errors="coerce")

# 4. Check and handle missing values
print("\nMissing values:")
print(kuching.isnull().sum())

kuching = kuching.dropna()

# 5. Check and remove duplicates
print("\nDuplicate records:", kuching.duplicated().sum())

kuching = kuching.drop_duplicates()

# 6. Sort data chronologically
kuching = kuching.sort_values("DATE").reset_index(drop=True)

# 7. Display cleaned dataset information
print("\n=== CLEANED DATASET ===")
print("Total records:", len(kuching))
print("Start date:", kuching["DATE"].min().date())
print("End date:", kuching["DATE"].max().date())

# 8. Check flood label distribution
print("\nFlood label distribution:")
print(kuching["Flood"].value_counts().sort_index())

# 9. Check flash flood label distribution
print("\nFlash flood label distribution:")
print(kuching["Flash_Flood"].value_counts().sort_index())

# 10. Save cleaned dataset
kuching.to_csv(OUTPUT_FILE, index=False)

print("\nData preprocessing completed successfully!")
print("Cleaned dataset saved to:", OUTPUT_FILE)