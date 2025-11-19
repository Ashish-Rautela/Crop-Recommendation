const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Config
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/crop_recommendation';
const FLASK_API_URL = process.env.FLASK_API_URL || 'http://localhost:5000';
const PORT = process.env.PORT || 3000;

// MongoDB connection
mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB connected'))
.catch((err) => console.error('❌ MongoDB connection error:', err));

// Prediction Schema
const predictionSchema = new mongoose.Schema({
    inputData: {
        N: Number,
        P: Number,
        K: Number,
        temperature: Number,
        humidity: Number,
        ph: Number,
        rainfall: Number
    },
    result: {
        recommended_crop: String,
        confidence: Number,
        top_3_recommendations: [{
            crop: String,
            probability: Number
        }],
        state: String,
        soil_parameters_used: Object
    },
    predictionType: {
        type: String,
        enum: ['manual', 'location'],
        default: 'manual'
    },
    timestamp: { type: Date, default: Date.now },
    ipAddress: String,
    userAgent: String
}, { timestamps: true });

const Prediction = mongoose.model('Prediction', predictionSchema);

// Routes

// Health check
app.get('/api/health', async (req, res) => {
    try {
        const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
        let flaskStatus = 'unknown';

        try {
            await axios.get(`${FLASK_API_URL}/health`, { timeout: 3000 });
            flaskStatus = 'connected';
        } catch {
            flaskStatus = 'disconnected';
        }

        res.json({
            status: 'success',
            message: 'Node.js API is running',
            services: { database: dbStatus, flaskAPI: flaskStatus },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// Get all available states
app.get('/api/states', async (req, res) => {
    try {
        const flaskResponse = await axios.get(`${FLASK_API_URL}/states`, { timeout: 5000 });
        
        if (flaskResponse.data.status === 'success') {
            res.json(flaskResponse.data);
        } else {
            res.status(500).json({ 
                status: 'error', 
                message: 'Failed to fetch states from Flask API' 
            });
        }
    } catch (error) {
        console.error('Error fetching states:', error.message);
        res.status(500).json({ 
            status: 'error', 
            message: 'Failed to connect to Flask API',
            details: error.message 
        });
    }
});

// Get soil data for a specific state
app.get('/api/state/:stateName', async (req, res) => {
    try {
        const { stateName } = req.params;
        const flaskResponse = await axios.get(
            `${FLASK_API_URL}/state/${encodeURIComponent(stateName)}`,
            { timeout: 5000 }
        );
        
        if (flaskResponse.data.status === 'success') {
            res.json(flaskResponse.data);
        } else {
            res.status(404).json(flaskResponse.data);
        }
    } catch (error) {
        if (error.response && error.response.status === 404) {
            res.status(404).json(error.response.data);
        } else {
            console.error('Error fetching state data:', error.message);
            res.status(500).json({ 
                status: 'error', 
                message: 'Failed to fetch state data',
                details: error.message 
            });
        }
    }
});

// Predict by location (state) with user-provided climate data
app.post('/api/predict-by-location', async (req, res) => {
    try {
        const { state, temperature, humidity, rainfall } = req.body;

        // Validate required fields
        if (!state) {
            return res.status(400).json({ 
                status: 'error', 
                message: 'State name is required' 
            });
        }

        if (!temperature || !humidity || !rainfall) {
            return res.status(400).json({ 
                status: 'error', 
                message: 'Temperature, humidity, and rainfall are required' 
            });
        }

        // Call Flask API for location-based prediction
        const flaskResponse = await axios.post(
            `${FLASK_API_URL}/predict-by-location`,
            { 
                state,
                temperature: parseFloat(temperature),
                humidity: parseFloat(humidity),
                rainfall: parseFloat(rainfall)
            },
            { timeout: 10000 }
        );

        if (flaskResponse.data.status === 'success') {
            const predictionData = flaskResponse.data.data;
            
            // Save prediction to database
            const prediction = new Prediction({
                inputData: predictionData.soil_parameters_used,
                result: {
                    recommended_crop: predictionData.recommended_crop,
                    confidence: predictionData.confidence,
                    top_3_recommendations: predictionData.top_3_recommendations,
                    state: predictionData.state,
                    soil_parameters_used: predictionData.soil_parameters_used
                },
                predictionType: 'location',
                ipAddress: req.ip,
                userAgent: req.get('user-agent')
            });
            await prediction.save();

            res.json({ 
                status: 'success', 
                data: predictionData,
                predictionId: prediction._id 
            });
        } else {
            res.status(500).json({ 
                status: 'error', 
                message: 'Flask API returned an error', 
                details: flaskResponse.data 
            });
        }
        
    } catch (error) {
        console.error('Error in /api/predict-by-location:', error.message);

        if (error.code === 'ECONNREFUSED') {
            return res.status(503).json({
                status: 'error',
                message: 'Flask ML API is not available. Ensure it is running on port 5000.'
            });
        }

        if (error.response && error.response.status === 404) {
            return res.status(404).json(error.response.data);
        }

        if (error.response && error.response.status === 400) {
            return res.status(400).json(error.response.data);
        }

        res.status(500).json({ 
            status: 'error', 
            message: 'Location-based prediction failed', 
            details: error.message 
        });
    }
});

// Original manual prediction endpoint
app.post('/api/predict', async (req, res) => {
    try {
        const { N, P, K, temperature, humidity, ph, rainfall } = req.body;

        // Validate input
        if (!N || !P || !K || !temperature || !humidity || !ph || !rainfall) {
            return res.status(400).json({ 
                status: 'error', 
                message: 'All fields are required (N, P, K, temperature, humidity, ph, rainfall)' 
            });
        }

        const inputData = { 
            N: parseFloat(N), 
            P: parseFloat(P), 
            K: parseFloat(K), 
            temperature: parseFloat(temperature), 
            humidity: parseFloat(humidity), 
            ph: parseFloat(ph), 
            rainfall: parseFloat(rainfall)
        };

        // Call Flask API
        const flaskResponse = await axios.post(
            `${FLASK_API_URL}/predict`, 
            inputData, 
            { timeout: 10000 }
        );

        if (flaskResponse.data.status === 'success') {
            const prediction = new Prediction({
                inputData,
                result: {
                    recommended_crop: flaskResponse.data.data.recommended_crop,
                    confidence: flaskResponse.data.data.confidence,
                    top_3_recommendations: flaskResponse.data.data.top_3_recommendations
                },
                predictionType: 'manual',
                ipAddress: req.ip,
                userAgent: req.get('user-agent')
            });
            await prediction.save();

            res.json({ 
                status: 'success', 
                data: flaskResponse.data.data, 
                predictionId: prediction._id 
            });
        } else {
            res.status(500).json({ 
                status: 'error', 
                message: 'Flask API returned an error', 
                details: flaskResponse.data 
            });
        }
    } catch (error) {
        console.error('Error in /api/predict:', error.message);

        if (error.code === 'ECONNREFUSED') {
            return res.status(503).json({
                status: 'error',
                message: 'Flask ML API is not available. Ensure it is running.'
            });
        }

        if (error.response && error.response.status === 400) {
            return res.status(400).json(error.response.data);
        }

        res.status(500).json({ 
            status: 'error', 
            message: 'Prediction failed', 
            details: error.message 
        });
    }
});

// Prediction history
app.get('/api/history', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const page = parseInt(req.query.page) || 1;
        const skip = (page - 1) * limit;
        const type = req.query.type; // 'manual' or 'location'

        const query = type ? { predictionType: type } : {};

        const predictions = await Prediction.find(query)
            .sort({ timestamp: -1 })
            .limit(limit)
            .skip(skip)
            .select('-__v');

        const total = await Prediction.countDocuments(query);

        res.json({
            status: 'success',
            data: {
                predictions,
                pagination: { 
                    total, 
                    page, 
                    limit, 
                    pages: Math.ceil(total / limit) 
                }
            }
        });
    } catch (error) {
        res.status(500).json({ 
            status: 'error', 
            message: 'Failed to fetch prediction history' 
        });
    }
});

// Statistics
app.get('/api/stats', async (req, res) => {
    try {
        const totalPredictions = await Prediction.countDocuments();
        
        const predictionsByType = await Prediction.aggregate([
            { $group: { _id: '$predictionType', count: { $sum: 1 } } }
        ]);

        const cropStats = await Prediction.aggregate([
            { $group: { _id: '$result.recommended_crop', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);

        const stateStats = await Prediction.aggregate([
            { $match: { 'result.state': { $exists: true, $ne: null } } },
            { $group: { _id: '$result.state', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);

        const avgConfidence = await Prediction.aggregate([
            { $group: { _id: null, avgConfidence: { $avg: '$result.confidence' } } }
        ]);

        res.json({
            status: 'success',
            data: {
                totalPredictions,
                predictionsByType: predictionsByType.map(item => ({
                    type: item._id,
                    count: item.count
                })),
                topCrops: cropStats.map(item => ({ 
                    crop: item._id, 
                    count: item.count 
                })),
                topStates: stateStats.map(item => ({
                    state: item._id,
                    count: item.count
                })),
                averageConfidence: avgConfidence[0]?.avgConfidence?.toFixed(2) || 0
            }
        });
    } catch (error) {
        res.status(500).json({ 
            status: 'error', 
            message: 'Failed to fetch statistics' 
        });
    }
});

// 404 handler
app.use((req, res) => res.status(404).json({ 
    status: 'error', 
    message: 'Route not found' 
}));

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        status: 'error',
        message: 'Something went wrong!',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Node.js API running on http://localhost:${PORT}`);
    console.log(`📊 Flask API endpoint: ${FLASK_API_URL}`);
    console.log(`🗄️  MongoDB URI: ${MONGODB_URI}`);
});