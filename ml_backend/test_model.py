import pickle
import numpy as np
import pandas as pd

# Load the trained model
with open('model.pkl', 'rb') as f:
    model = pickle.load(f)

# Load feature names (optional, if needed for future)
# with open('features.pkl', 'rb') as f:
#     features = pickle.load(f)

# Sample inputs: [N, P, K, temperature, humidity, ph, rainfall]
sample_inputs = [
    [90, 42, 43, 20.87, 82.00, 6.5, 202.93],
    [85, 58, 41, 25.0, 70.0, 6.8, 120.0],
    [60, 55, 60, 30.0, 60.0, 7.0, 80.0],
]

# Number of top crops to recommend
top_n = 3

# Get class names
class_names = model.classes_

for i, sample in enumerate(sample_inputs, 1):
    probs = model.predict_proba([sample])[0]
    # Create a DataFrame of crops and probabilities
    df_probs = pd.DataFrame({'crop': class_names, 'probability': probs})
    # Sort descending and get top N
    top_crops = df_probs.sort_values(by='probability', ascending=False).head(top_n)
    print(f"\nSample {i} input: {sample}")
    print("Top recommendations:")
    print(top_crops.reset_index(drop=True))
