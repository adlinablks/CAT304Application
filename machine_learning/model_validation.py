import pandas as pd
import numpy as np
from pathlib import Path

from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    fbeta_score,
    confusion_matrix
)

# 1. Load the dataset
BASE_DIR = Path(__file__).resolve().parent
INPUT_FILE = BASE_DIR / "data" / "kuching_training.csv"

df = pd.read_csv(INPUT_FILE)

df["DATE"] = pd.to_datetime(df["DATE"])
df = df.sort_values("DATE").reset_index(drop=True)

print("=== FLOOD MODEL VALIDATION ===")

# 2. Define features and target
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

target = "Flood_Next_7_Days"

# 3. Chronological 60/20/20 split
train_end = int(len(df) * 0.6)
validation_end = int(len(df) * 0.8)

# Seven-day gaps prevent target overlap
train_data = df.iloc[:train_end - 7]
validation_data = df.iloc[train_end:validation_end - 7]
test_data = df.iloc[validation_end:]

X_train = train_data[features]
y_train = train_data[target]

X_val = validation_data[features]
y_val = validation_data[target]

print("\nTraining records:", len(train_data))
print("Validation records:", len(validation_data))
print("Reserved testing records:", len(test_data))

# 4. Define machine learning models
models = {
    "Logistic Regression": make_pipeline(
        StandardScaler(),
        LogisticRegression(
            class_weight="balanced",
            max_iter=1000,
            random_state=42
        )
    ),

    "Decision Tree": DecisionTreeClassifier(
        max_depth=5,
        min_samples_leaf=10,
        class_weight="balanced",
        random_state=42
    ),

    "Random Forest": RandomForestClassifier(
        n_estimators=200,
        max_depth=8,
        min_samples_leaf=5,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1
    )
}

# 5. Define thresholds to experiment with
thresholds = np.arange(0.20, 0.81, 0.05)

results = []

# 6. Train and validate each model
for name, model in models.items():

    print("\nTraining", name, "...")

    model.fit(X_train, y_train)

    probabilities = model.predict_proba(X_val)[:, 1]

    for threshold in thresholds:

        predictions = (
            probabilities >= threshold
        ).astype(int)

        tn, fp, fn, tp = confusion_matrix(
            y_val, predictions, labels=[0, 1]
        ).ravel()

        results.append({
            "Model": name,
            "Threshold": round(threshold, 2),
            "Accuracy": accuracy_score(y_val, predictions),
            "Precision": precision_score(
                y_val, predictions, zero_division=0
            ),
            "Recall": recall_score(
                y_val, predictions, zero_division=0
            ),
            "F1": f1_score(
                y_val, predictions, zero_division=0
            ),
            "F2": fbeta_score(
                y_val, predictions, beta=2,
                zero_division=0
            ),
            "False_Positive": fp,
            "False_Negative": fn,
            "True_Positive": tp
        })

# 7. Convert results into a DataFrame
results_df = pd.DataFrame(results)

# Rank models by F2-score
results_df = results_df.sort_values(
    ["F2", "Precision"],
    ascending=False
).reset_index(drop=True)

# 8. Display the best threshold for each model
best_per_model = results_df.drop_duplicates(
    subset=["Model"]
)

print("\n=== BEST RESULT FOR EACH MODEL ===")

print(best_per_model.round(4).to_string(index=False))

# 9. Identify the overall best configuration
best = results_df.iloc[0]

print("\n=== BEST MODEL CONFIGURATION ===")
print("Model:", best["Model"])
print("Threshold:", best["Threshold"])
print("Accuracy:", round(best["Accuracy"] * 100, 2), "%")
print("Precision:", round(best["Precision"] * 100, 2), "%")
print("Recall:", round(best["Recall"] * 100, 2), "%")
print("F1-score:", round(best["F1"], 4))
print("F2-score:", round(best["F2"], 4))
print("False positives:", best["False_Positive"])
print("False negatives:", best["False_Negative"])
print("True positives:", best["True_Positive"])

# 10. Save validation results
OUTPUT_FILE = BASE_DIR / "data" / "model_validation_results.csv"

results_df.to_csv(OUTPUT_FILE, index=False)

print("\nModel validation completed successfully!")
print("Results saved to:", OUTPUT_FILE)