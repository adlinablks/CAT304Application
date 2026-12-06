
import json
import pandas as pd
import numpy as np

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

DATA_FILE = BASE_DIR / "data" / "malaysia_flood_master.csv"

# Required columns based on the existing dataset
REQUIRED_COLUMNS = [
    "DATE",
    "City",
    "Temperature_C",
    "Humidity_pct",
    "Wind_Speed_ms",
    "Rainfall_3day",
    "Rainfall_7day",
    "Rainfall_14day",
    "Rainfall_cumsum7",
    "Month",
    "Is_Monsoon",
    "Flood",
    "Flash_Flood"
]


def validate_dataset(file_path):

    errors = []

    # Check file type
    if Path(file_path).suffix.lower() != ".csv":
        return {
            "valid": False,
            "errors": ["Only CSV files are accepted"]
        }

    # Read dataset
    try:
        df = pd.read_csv(file_path)

    except Exception:
        return {
            "valid": False,
            "errors": ["Unable to read CSV file"]
        }

    # Check required columns
    missing_columns = [
        column for column in REQUIRED_COLUMNS
        if column not in df.columns
    ]

    if missing_columns:
        return {
            "valid": False,
            "errors": [
                "Missing required columns: "
                + ", ".join(missing_columns)
            ]
        }

    # Select Kuching records
    kuching = df[
        df["City"].astype(str).str.strip().str.lower()
        == "kuching"
    ].copy()

    if kuching.empty:
        return {
            "valid": False,
            "errors": ["No Kuching records found"]
        }

    # Check missing values
    missing_values = int(
        kuching[REQUIRED_COLUMNS].isnull().sum().sum()
    )

    if missing_values > 0:
        errors.append(
            f"Found {missing_values} missing values"
        )

    # Validate dates
    kuching["DATE"] = pd.to_datetime(
        kuching["DATE"],
        errors="coerce"
    )

    invalid_dates = int(kuching["DATE"].isna().sum())

    if invalid_dates > 0:
        errors.append(
            f"Found {invalid_dates} invalid dates"
        )

    # Check duplicate daily records
    duplicate_dates = int(
        kuching["DATE"].dropna().duplicated().sum()
    )

    if duplicate_dates > 0:
        errors.append(
            f"Found {duplicate_dates} duplicate dates"
        )

    # Check numeric columns
    numeric_columns = [
        column for column in REQUIRED_COLUMNS
        if column not in ["DATE", "City"]
    ]

    for column in numeric_columns:

        kuching[column] = pd.to_numeric(
            kuching[column],
            errors="coerce"
        )

        if not np.isfinite(kuching[column]).all():
            errors.append(
                f"Invalid numeric values in {column}"
            )

    # Check binary columns
    binary_columns = [
        "Flood",
        "Flash_Flood",
        "Is_Monsoon"
    ]

    for column in binary_columns:

        if not kuching[column].isin([0, 1]).all():
            errors.append(
                f"{column} must contain only 0 or 1"
            )

    # Check humidity range
    if not kuching["Humidity_pct"].between(0, 100).all():
        errors.append("Humidity must be between 0 and 100")

    # Check month values
    if not kuching["Month"].isin(range(1, 13)).all():
        errors.append("Month must be between 1 and 12")

    # Check non-negative measurements
    non_negative_columns = [
        "Wind_Speed_ms",
        "Rainfall_3day",
        "Rainfall_7day",
        "Rainfall_14day",
        "Rainfall_cumsum7"
    ]

    for column in non_negative_columns:

        if (kuching[column] < 0).any():
            errors.append(
                f"{column} contains negative values"
            )

    # Sort records chronologically
    kuching = kuching.sort_values("DATE")

    # Check minimum records
    if len(kuching) < 15:
        errors.append("At least 15 daily records are required")

    # Check continuous daily dates
    if invalid_dates == 0 and duplicate_dates == 0:

        date_differences = kuching["DATE"].diff().dropna()

        if not (date_differences == pd.Timedelta(days=1)).all():
            errors.append(
                "Dataset contains missing daily dates"
            )

        if not (
            kuching["Month"] == kuching["DATE"].dt.month
        ).all():
            errors.append("Month values do not match dates")

    # Return validation results
    return {
        "valid": len(errors) == 0,
        "filename": Path(file_path).name,
        "total_records": len(df),
        "kuching_records": len(kuching),
        "missing_values": missing_values,
        "invalid_dates": invalid_dates,
        "duplicate_dates": duplicate_dates,
        "start_date": (
            kuching["DATE"].min().strftime("%Y-%m-%d")
            if kuching["DATE"].notna().any()
            else None
        ),
        "end_date": (
            kuching["DATE"].max().strftime("%Y-%m-%d")
            if kuching["DATE"].notna().any()
            else None
        ),
        "errors": errors
    }


# Test dataset validation
if __name__ == "__main__":

    print("=== DATASET VALIDATION ===")

    result = validate_dataset(DATA_FILE)

    print(json.dumps(result, indent=4))

    if result["valid"]:
        print("\nDataset validation passed!")
    else:
        print("\nDataset validation failed!")
