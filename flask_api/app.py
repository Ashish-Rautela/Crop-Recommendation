from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import numpy as np
import os

app = Flask(__name__)
CORS(app)  # Allow cross-origin requests

# Load the trained model
MODEL_PATH = '../ml_backend/model.pkl'
model = None

try:
    with open(MODEL_PATH, 'rb') as f:
        model = pickle.load(f)
    print("✅ Model loaded successfully!")
except FileNotFoundError:
    print(f"❌ Model file not found at {MODEL_PATH}")
    print("Please train the model first using 'model_train.py'")

# State-wise soil and climate data for Indian states
STATE_DATA = {
    "Andhra Pradesh": {"N": 45, "P": 55, "K": 50, "temperature": 28.5, "humidity": 65, "ph": 7.2, "rainfall": 940},
    "Arunachal Pradesh": {"N": 70, "P": 40, "K": 45, "temperature": 20.0, "humidity": 80, "ph": 5.8, "rainfall": 2800},
    "Assam": {"N": 75, "P": 50, "K": 55, "temperature": 24.0, "humidity": 85, "ph": 5.5, "rainfall": 2200},
    "Bihar": {"N": 65, "P": 45, "K": 50, "temperature": 26.5, "humidity": 70, "ph": 7.0, "rainfall": 1200},
    "Chhattisgarh": {"N": 55, "P": 50, "K": 48, "temperature": 27.0, "humidity": 68, "ph": 6.8, "rainfall": 1300},
    "Goa": {"N": 40, "P": 45, "K": 42, "temperature": 27.5, "humidity": 75, "ph": 6.5, "rainfall": 3000},
    "Gujarat": {"N": 35, "P": 40, "K": 38, "temperature": 27.0, "humidity": 60, "ph": 7.5, "rainfall": 800},
    "Haryana": {"N": 80, "P": 55, "K": 50, "temperature": 25.0, "humidity": 65, "ph": 7.8, "rainfall": 600},
    "Himachal Pradesh": {"N": 85, "P": 60, "K": 55, "temperature": 18.0, "humidity": 70, "ph": 6.2, "rainfall": 1500},
    "Jharkhand": {"N": 60, "P": 48, "K": 52, "temperature": 26.0, "humidity": 72, "ph": 6.5, "rainfall": 1400},
    "Karnataka": {"N": 50, "P": 52, "K": 48, "temperature": 26.0, "humidity": 68, "ph": 6.8, "rainfall": 1200},
    "Kerala": {"N": 45, "P": 50, "K": 45, "temperature": 27.0, "humidity": 80, "ph": 5.5, "rainfall": 3000},
    "Madhya Pradesh": {"N": 55, "P": 50, "K": 48, "temperature": 26.5, "humidity": 65, "ph": 7.2, "rainfall": 1100},
    "Maharashtra": {"N": 50, "P": 48, "K": 50, "temperature": 26.0, "humidity": 65, "ph": 7.0, "rainfall": 1200},
    "Manipur": {"N": 68, "P": 45, "K": 48, "temperature": 21.0, "humidity": 78, "ph": 5.8, "rainfall": 1800},
    "Meghalaya": {"N": 72, "P": 42, "K": 46, "temperature": 20.0, "humidity": 85, "ph": 5.5, "rainfall": 2500},
    "Mizoram": {"N": 70, "P": 44, "K": 47, "temperature": 21.5, "humidity": 82, "ph": 5.6, "rainfall": 2200},
    "Nagaland": {"N": 68, "P": 43, "K": 46, "temperature": 21.0, "humidity": 80, "ph": 5.7, "rainfall": 2000},
    "Odisha": {"N": 58, "P": 48, "K": 50, "temperature": 27.0, "humidity": 75, "ph": 6.5, "rainfall": 1500},
    "Punjab": {"N": 90, "P": 58, "K": 52, "temperature": 24.0, "humidity": 68, "ph": 7.5, "rainfall": 650},
    "Rajasthan": {"N": 30, "P": 35, "K": 35, "temperature": 27.5, "humidity": 55, "ph": 8.0, "rainfall": 550},
    "Sikkim": {"N": 82, "P": 55, "K": 50, "temperature": 18.5, "humidity": 75, "ph": 5.8, "rainfall": 3500},
    "Tamil Nadu": {"N": 42, "P": 52, "K": 48, "temperature": 28.5, "humidity": 70, "ph": 7.0, "rainfall": 950},
    "Telangana": {"N": 48, "P": 54, "K": 50, "temperature": 28.0, "humidity": 66, "ph": 7.3, "rainfall": 900},
    "Tripura": {"N": 70, "P": 46, "K": 48, "temperature": 23.5, "humidity": 82, "ph": 5.6, "rainfall": 2100},
    "Uttar Pradesh": {"N": 75, "P": 52, "K": 50, "temperature": 26.0, "humidity": 70, "ph": 7.4, "rainfall": 1000},
    "Uttarakhand": {"N": 88, "P": 58, "K": 54, "temperature": 20.5, "humidity": 72, "ph": 6.5, "rainfall": 1600},
    "West Bengal": {"N": 72, "P": 50, "K": 52, "temperature": 26.5, "humidity": 78, "ph": 6.2, "rainfall": 1750},
    "Delhi": {"N": 78, "P": 54, "K": 50, "temperature": 25.5, "humidity": 65, "ph": 7.6, "rainfall": 700}
}

# Home route
@app.route('/', methods=['GET'])
def home():
    return jsonify({
        'status': 'success',
        'message': 'Crop Recommendation API is running',
        'endpoints': {
            '/predict': 'POST - Get crop recommendation with manual parameters',
            '/predict-by-location': 'POST - Get crop recommendation by state',
            '/states': 'GET - Get list of available states',
            '/state/<name>': 'GET - Get soil data for specific state',
            '/health': 'GET - Check API health'
        }
    })

# Health check route
@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None
    })

# Get all available states
@app.route('/states', methods=['GET'])
def get_states():
    states = sorted(list(STATE_DATA.keys()))
    return jsonify({
        'status': 'success',
        'data': {
            'states': states,
            'total': len(states)
        }
    })

# Get soil data for a specific state
@app.route('/state/<state_name>', methods=['GET'])
def get_state_data(state_name):
    # Decode and normalize state name
    state_name = state_name.strip()
    
    if state_name in STATE_DATA:
        return jsonify({
            'status': 'success',
            'data': {
                'state': state_name,
                'soil_parameters': STATE_DATA[state_name]
            }
        })
    else:
        return jsonify({
            'status': 'error',
            'message': f'State "{state_name}" not found in database'
        }), 404

# Predict by location (state)
@app.route('/predict-by-location', methods=['POST'])
def predict_by_location():
    if model is None:
        return jsonify({'status': 'error', 'message': 'Model not loaded.'}), 500

    try:
        data = request.get_json()
        
        if 'state' not in data:
            return jsonify({
                'status': 'error', 
                'message': 'State name is required'
            }), 400
        
        state_name = data['state'].strip()
        
        if state_name not in STATE_DATA:
            return jsonify({
                'status': 'error',
                'message': f'State "{state_name}" not found. Please select a valid Indian state.'
            }), 404
        
        # Get soil parameters for the state
        soil_params = STATE_DATA[state_name]
        
        # Prepare features for prediction
        features = np.array([[
            soil_params['N'],
            soil_params['P'],
            soil_params['K'],
            soil_params['temperature'],
            soil_params['humidity'],
            soil_params['ph'],
            soil_params['rainfall']
        ]])
        
        # Make prediction
        pred = model.predict(features)[0]
        probs = model.predict_proba(features)[0]
        confidence = float(np.max(probs) * 100)
        
        # Top 3 crop recommendations
        top3_idx = np.argsort(probs)[-3:][::-1]
        top3 = [{'crop': model.classes_[i], 'probability': round(float(probs[i]*100), 2)} for i in top3_idx]
        
        return jsonify({
            'status': 'success',
            'data': {
                'state': state_name,
                'recommended_crop': pred,
                'confidence': round(confidence, 2),
                'top_3_recommendations': top3,
                'soil_parameters_used': soil_params
            }
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error', 
            'message': f'Prediction failed: {str(e)}'
        }), 500

# Original manual prediction route
@app.route('/predict', methods=['POST'])
def predict():
    if model is None:
        return jsonify({'status': 'error', 'message': 'Model not loaded.'}), 500

    try:
        data = request.get_json()

        # Required input fields
        required = ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall']
        missing = [f for f in required if f not in data]
        if missing:
            return jsonify({'status': 'error', 'message': f'Missing fields: {", ".join(missing)}'}), 400

        # Extract features in order
        features = np.array([[float(data[f]) for f in required]])

        # Simple range validation
        if not (0 <= features[0][0] <= 200): return jsonify({'status': 'error', 'message': 'N should be 0-200'}), 400
        if not (0 <= features[0][1] <= 200): return jsonify({'status': 'error', 'message': 'P should be 0-200'}), 400
        if not (0 <= features[0][2] <= 200): return jsonify({'status': 'error', 'message': 'K should be 0-200'}), 400
        if not (0 <= features[0][3] <= 50): return jsonify({'status': 'error', 'message': 'Temperature should be 0-50°C'}), 400
        if not (0 <= features[0][4] <= 100): return jsonify({'status': 'error', 'message': 'Humidity should be 0-100%'}), 400
        if not (0 <= features[0][5] <= 14): return jsonify({'status': 'error', 'message': 'pH should be 0-14'}), 400
        if not (0 <= features[0][6] <= 500): return jsonify({'status': 'error', 'message': 'Rainfall should be 0-500mm'}), 400

        # Make prediction
        pred = model.predict(features)[0]
        probs = model.predict_proba(features)[0]
        confidence = float(np.max(probs) * 100)

        # Top 3 crop recommendations
        top3_idx = np.argsort(probs)[-3:][::-1]
        top3 = [{'crop': model.classes_[i], 'probability': round(float(probs[i]*100), 2)} for i in top3_idx]

        return jsonify({
            'status': 'success',
            'data': {
                'recommended_crop': pred,
                'confidence': round(confidence, 2),
                'top_3_recommendations': top3,
                'input_parameters': {k: float(data[k]) for k in required}
            }
        })

    except ValueError as e:
        return jsonify({'status': 'error', 'message': f'Invalid input: {str(e)}'}), 400
    except Exception as e:
        return jsonify({'status': 'error', 'message': f'Prediction failed: {str(e)}'}), 500

if __name__ == '__main__':
    if model is None:
        print("⚠️ Model not loaded. Run 'model_train.py' first.")
    app.run(debug=True, host='0.0.0.0', port=5000)