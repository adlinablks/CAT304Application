import pandas as pd
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.dummy import DummyClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)

# Define dataset location
BASE_DIR = Path(__file__).resolve().parent
INPUT_FILE = BASE_DIR / "data" / "kuching_training.csv"

# 1. Load training dataset
df = pd.read_csv(INPUT_FILE)

df["DATE"] = pd.to_datetime(df["DATE"])
df = df.sort_values("DATE").reset_index(drop=True)

print("=== FLOOD PREDICTION MODEL ===")

# 2. Define input features and target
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

# 3. Chronological 80/20 split
split_index = int(len(df) * 0.8)

# Leave a seven-day separation gap
train_data = df.iloc[:split_index - 7]
test_data = df.iloc[split_index:]

X_train = train_data[features]
y_train = train_data[target]

X_test = test_data[features]
y_test = test_data[target]

print("\nTraining records:", len(train_data))
print("Testing records:", len(test_data))

print("\nTraining period:")
print(train_data["DATE"].min().date(), "to",
      train_data["DATE"].max().date())

print("\nTesting period:")
print(test_data["DATE"].min().date(), "to",
      test_data["DATE"].max().date())

# 4. Train a simple baseline model
baseline = DummyClassifier(strategy="most_frequent")
baseline.fit(X_train, y_train)

baseline_predictions = baseline.predict(X_test)

print("\nBaseline accuracy:",
      round(accuracy_score(y_test, baseline_predictions) * 100, 2),
      "%")

# 5. Create Random Forest model
model = RandomForestClassifier(
    n_estimators=200,
    max_depth=8,
    min_samples_leaf=5,
    class_weight="balanced",
    random_state=42,
    n_jobs=-1
)

# 6. Train the model
print("\nTraining Random Forest model...")

model.fit(X_train, y_train)

print("Model training completed!")

# 7. Make predictions
y_pred = model.predict(X_test)

# 8. Evaluate model performance
accuracy = accuracy_score(y_test, y_pred)

print("\n=== MODEL EVALUATION ===")
print("Accuracy:", round(accuracy * 100, 2), "%")

print("\nClassification Report:")
print(classification_report(y_test, y_pred, zero_division=0))

print("\nConfusion Matrix:")
print(confusion_matrix(y_test, y_pred, labels=[0, 1]))

# 9. Display feature importance
importance = pd.Series(
    model.feature_importances_,
    index=features
).sort_values(ascending=False)

print("\n=== FEATURE IMPORTANCE ===")
print(importance)

print("\nModel training and evaluation completed!")