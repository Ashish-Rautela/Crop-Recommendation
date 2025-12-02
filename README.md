# 🌾 Smart Crop Recommendation System

![Python](https://img.shields.io/badge/Python-3.8%2B-blue)
![Node.js](https://img.shields.io/badge/Node.js-14%2B-green)
![Flask](https://img.shields.io/badge/Flask-2.0%2B-lightgrey)
![MongoDB](https://img.shields.io/badge/MongoDB-4.4%2B-green)

An AI-powered full-stack web application that predicts the best crop to cultivate based on soil parameters (N, P, K, pH) and climate conditions. The system features a microservices architecture with a Python-based Machine Learning service and a Node.js API Gateway, all connected to a responsive frontend.

## ✨ Features

* **Dual Prediction Modes:**
    * **📍 Location Based:** Auto-loads state-specific soil data (N, P, K) for Indian states; users only provide current climate info.
    * **⚙️ Manual Mode:** Allows detailed input of all parameters including Nitrogen, Phosphorus, Potassium, Temperature, Humidity, pH, and Rainfall.
* **🧠 Machine Learning:** Uses a **Random Forest Classifier** trained on agricultural data to predict optimal crops with high confidence.
* **📊 Analytics Dashboard:** Tracks total predictions, top recommended crops, and usage statistics.
* **⚡ Microservices Architecture:** Separates the ML inference engine (Flask) from the application logic and database management (Node.js).

## 📂 Project Structure

```bash
├── flask_api/             # Python Flask Service
│   └── app.py             # ML Inference API
├── frontend/              # User Interface
│   ├── index.html         # Main dashboard
│   ├── script.js          # Frontend logic & API calls
│   └── style.css          # Styling
├── ml_backend/            # Model Training & Data
│   ├── model_train.py     # Script to train Random Forest model
│   ├── test_model.py      # Script to test model accuracy
│   └── crop_recommendation.csv # Dataset (Required)
└── node_api/              # API Gateway & Database
    └── server.js          # Express server & MongoDB connection

🚀 Installation & SetupPrerequisitesPython 3.xNode.js & npmMongoDB (Running locally or via Atlas URI)1. Setup ML Backend & ModelFirst, generate the model file required for predictions.Bashcd ml_backend

# Install dependencies
pip install pandas scikit-learn numpy

# Train the model (creates model.pkl)
python model_train.py
Note: Ensure crop_recommendation.csv is present in the ml_backend/ folder before training.2. Start Flask API ServiceThis service handles the actual crop prediction logic.Bashcd ../flask_api

# Install dependencies
pip install flask flask-cors numpy pickle-mixin

# Start the Flask server
python app.py
Runs on: http://localhost:50003. Start Node.js API GatewayThis service manages the database and routes requests.Bashcd ../node_api

# Install dependencies
npm install express mongoose cors axios dotenv

# Start the Node server
node server.js
Runs on: http://localhost:30004. Launch FrontendSimply open frontend/index.html in your web browser.Tip: Use a live server (like VS Code Live Server) to serve the HTML file to avoid CORS issues associated with opening local files directly.🔌 API DocumentationThe system uses Node.js (Port 3000) as the primary entry point for the frontend.MethodEndpointDescriptionPOST/api/predictManual prediction using full parameters.POST/api/predict-by-locationPrediction using State name + Climate data.GET/api/statesFetches list of supported Indian states.GET/api/statsReturns system usage statistics (total predictions, top crops).🛠️ Tech StackFrontend: HTML5, CSS3, Vanilla JavaScriptAPI Gateway: Node.js, Express.jsML Engine: Python, Flask, Scikit-learnDatabase: MongoDBData Processing: Pandas, NumPy