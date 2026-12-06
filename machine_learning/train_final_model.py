import pandas as pd
import joblib
import sklearn

from pathlib import Path
from sklearn.ensemble import RandomForestClassifier

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    fbeta_score,
    confusion_matrix,
    classification_report
)

# 1. Define file locations
BASE_DIR = Path(__file__).resolve().parent

INPUT_FILE = BASE_DIR / "data" / "kuching_training.csv"

MODEL_DIR = BASE_DIR / "models"
MODEL_DIR.mkdir(exist_ok=True)

MODEL_FILE = MODEL_DIR / "flood_model.joblib"

# 2. Load training dataset
df = pd.read_csv(INPUT_FILE)

df["DATE"] = pd.to_datetime(df["DATE"])
df = df.sort_values("DATE").reset_index(drop=True)

print("=== FINAL FLOOD PREDICTION MODEL ===")

# 3. Define input features and target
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

# Selected threshold from model validation
threshold = 0.45

# 4. Chronological dataset splitting
train_end = int(len(df) * 0.6)
validation_end = int(len(df) * 0.8)

# Keep the same training data used during validation
train_data = df.iloc[:train_end - 7]
test_data = df.iloc[validation_end:]

X_train = train_data[features]
y_train = train_data[target]

X_test = test_data[features]
y_test = test_data[target]

print("\nTraining records:", len(train_data))
print("Testing records:", len(test_data))

# 5. Create selected Random Forest model
model = RandomForestClassifier(
    n_estimators=200,
    max_depth=8,
    min_samples_leaf=5,
    class_weight="balanced",
    random_state=42,
    n_jobs=-1
)

# 6. Train model
print("\nTraining selected Random Forest model...")

model.fit(X_train, y_train)

print("Training completed!")

# 7. Generate predictions using selected threshold
probabilities = model.predict_proba(X_test)[:, 1]

y_pred = (probabilities >= threshold).astype(int)

# 8. Evaluate model
accuracy = accuracy_score(y_test, y_pred)
precision = precision_score(y_test, y_pred, zero_division=0)
recall = recall_score(y_test, y_pred, zero_division=0)
f1 = f1_score(y_test, y_pred, zero_division=0)
f2 = fbeta_score(y_test, y_pred, beta=2, zero_division=0)

print("\n=== FINAL MODEL EVALUATION ===")

print("Model: Random Forest")
print("Threshold:", threshold)
print("Accuracy:", round(accuracy * 100, 2), "%")
print("Precision:", round(precision * 100, 2), "%")
print("Recall:", round(recall * 100, 2), "%")
print("F1-score:", round(f1, 4))
print("F2-score:", round(f2, 4))

print("\nClassification Report:")
print(classification_report(y_test, y_pred, zero_division=0))

print("\nConfusion Matrix:")
print(confusion_matrix(y_test, y_pred, labels=[0, 1]))

# 9. Store model and configuration
model_package = {
    "model": model,
    "model_name": "Random Forest",
    "features": features,
    "threshold": threshold,
    "prediction_days": 7,
    "location": "Kuching",
    "experimental": True,
    "target_definition": "Rainfall-based flood risk indicator",
    "sklearn_version": sklearn.__version__,
    "metrics": {
        "accuracy": float(accuracy),
        "precision": float(precision),
        "recall": float(recall),
        "f1_score": float(f1),
        "f2_score": float(f2)
    }
}

# 10. Save trained model
joblib.dump(model_package, MODEL_FILE)

print("\nModel saved successfully!")
print("Model location:", MODEL_FILE)

print("\nFinal model training completed!")