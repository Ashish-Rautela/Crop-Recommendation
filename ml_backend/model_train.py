import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, accuracy_score
import pickle

def train_model():
    """
    Train a Random Forest Classifier for crop recommendation
    and save the model as a pickle file.
    """
    print("📥 Loading dataset...")
    df = pd.read_csv('crop_recommendation.csv')

    print(f"\nDataset shape: {df.shape}")
    print(f"First few rows:\n{df.head()}")
    print(f"\nMissing values:\n{df.isnull().sum()}")
    print(f"\nCrop distribution:\n{df['label'].value_counts()}")

    # Features and target
    X = df[['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall']]
    y = df['label']

    # Train-test split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f"\nTraining samples: {X_train.shape[0]}, Testing samples: {X_test.shape[0]}")

    # Train Random Forest
    print("\n🛠 Training Random Forest Classifier...")
    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=20,
        min_samples_split=5,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1
    )
    model.fit(X_train, y_train)

    # Evaluate
    y_pred = model.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    print(f"\n✅ Accuracy: {accuracy * 100:.2f}%")
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred))

    # Feature importance
    feature_importance = pd.DataFrame({
        'feature': X.columns,
        'importance': model.feature_importances_
    }).sort_values('importance', ascending=False)
    print("\nFeature Importance:")
    print(feature_importance)

    # Save model
    print("\n💾 Saving model as 'model.pkl'...")
    with open('model.pkl', 'wb') as f:
        pickle.dump(model, f)
    print("Model saved successfully!")

    # Test loading the model
    print("\n🔍 Testing saved model...")
    with open('model.pkl', 'rb') as f:
        loaded_model = pickle.load(f)
    sample_data = np.array([[90, 42, 43, 20.87, 82.00, 6.50, 202.93]])
    prediction = loaded_model.predict(sample_data)
    print(f"Sample prediction: {prediction[0]}")

    return model

if __name__ == "__main__":
    train_model()
