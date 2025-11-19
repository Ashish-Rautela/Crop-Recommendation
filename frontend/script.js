// API Configuration
const API_URL = 'http://localhost:3000/api';

// DOM Elements
const predictionForm = document.getElementById('predictionForm');
const loadingDiv = document.getElementById('loading');
const resultsSection = document.getElementById('resultsSection');
const errorMessage = document.getElementById('errorMessage');

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('Crop Recommendation System loaded');
    loadStatistics();
    
    // Add form submission handler
    predictionForm.addEventListener('submit', handleFormSubmit);
});

// Handle form submission
async function handleFormSubmit(e) {
    e.preventDefault();
    
    // Hide previous results and errors
    hideElement(resultsSection);
    hideElement(errorMessage);
    showElement(loadingDiv);
    
    // Get form data
    const formData = new FormData(predictionForm);
    const data = {
        N: parseFloat(formData.get('N')),
        P: parseFloat(formData.get('P')),
        K: parseFloat(formData.get('K')),
        temperature: parseFloat(formData.get('temperature')),
        humidity: parseFloat(formData.get('humidity')),
        ph: parseFloat(formData.get('ph')),
        rainfall: parseFloat(formData.get('rainfall'))
    };
    
    console.log('Sending prediction request:', data);
    
    try {
        // Call the Node.js API
        const response = await fetch(`${API_URL}/predict`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        console.log('Prediction response:', result);
        
        if (result.status === 'success') {
            displayResults(result.data, data);
            loadStatistics(); // Refresh statistics after new prediction
        } else {
            showError(result.message || 'Prediction failed. Please try again.');
        }
        
    } catch (error) {
        console.error('Error:', error);
        showError('Failed to connect to the server. Please ensure the Node.js API is running on port 3000.');
    } finally {
        hideElement(loadingDiv);
    }
}

// Display prediction results
function displayResults(data, inputData) {
    // Display main recommendation
    document.getElementById('recommendedCrop').textContent = data.recommended_crop;
    document.getElementById('confidenceValue').textContent = `${data.confidence}%`;
    
    // Set confidence badge with appropriate text
    const confidenceBadge = document.getElementById('confidenceBadge');
    confidenceBadge.textContent = getConfidenceLevel(data.confidence);
    
    // Display top 3 recommendations
    const top3List = document.getElementById('top3List');
    top3List.innerHTML = '';
    
    data.top_3_recommendations.forEach((rec, index) => {
        const item = document.createElement('div');
        item.className = `recommendation-item rank-${index + 1}`;
        item.innerHTML = `
            <div class="crop-info">
                <div class="rank-badge">${index + 1}</div>
                <span>${rec.crop}</span>
            </div>
            <div class="probability">${rec.probability.toFixed(2)}%</div>
        `;
        top3List.appendChild(item);
    });
    
    // Display input parameters summary
    const inputSummary = document.getElementById('inputSummary');
    inputSummary.innerHTML = '';
    
    const parameters = [
        { label: 'Nitrogen (N)', value: inputData.N, unit: 'kg/ha' },
        { label: 'Phosphorus (P)', value: inputData.P, unit: 'kg/ha' },
        { label: 'Potassium (K)', value: inputData.K, unit: 'kg/ha' },
        { label: 'Temperature', value: inputData.temperature, unit: '°C' },
        { label: 'Humidity', value: inputData.humidity, unit: '%' },
        { label: 'pH Level', value: inputData.ph, unit: '' },
        { label: 'Rainfall', value: inputData.rainfall, unit: 'mm' }
    ];
    
    parameters.forEach(param => {
        const item = document.createElement('div');
        item.className = 'parameter-item';
        item.innerHTML = `
            <div class="parameter-label">${param.label}</div>
            <div class="parameter-value">${param.value} ${param.unit}</div>
        `;
        inputSummary.appendChild(item);
    });
    
    // Show results section
    showElement(resultsSection);
    
    // Smooth scroll to results
    setTimeout(() => {
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
}

// Get confidence level text based on percentage
function getConfidenceLevel(confidence) {
    if (confidence >= 90) return 'Very High';
    if (confidence >= 75) return 'High';
    if (confidence >= 60) return 'Moderate';
    return 'Low';
}

// Load and display system statistics
async function loadStatistics() {
    try {
        const response = await fetch(`${API_URL}/stats`);
        const result = await response.json();
        
        if (result.status === 'success') {
            const stats = result.data;
            
            // Update total predictions
            document.getElementById('totalPredictions').textContent = 
                stats.totalPredictions || '0';
            
            // Update average confidence
            document.getElementById('avgConfidence').textContent = 
                stats.averageConfidence ? `${stats.averageConfidence}%` : '-';
            
            // Update top crop
            document.getElementById('topCrop').textContent = 
                stats.topCrops && stats.topCrops.length > 0 
                    ? stats.topCrops[0].crop 
                    : '-';
        }
    } catch (error) {
        console.error('Error loading statistics:', error);
        // Silently fail - statistics are not critical for main functionality
    }
}

// Fill form with sample data for testing
function fillSampleData() {
    const sampleData = {
        N: 90,
        P: 42,
        K: 43,
        temperature: 20.87,
        humidity: 82.00,
        ph: 6.50,
        rainfall: 202.93
    };
    
    // Fill each form field
    Object.keys(sampleData).forEach(key => {
        const input = document.querySelector(`[name="${key}"]`);
        if (input) {
            input.value = sampleData[key];
        }
    });
    
    // Show success notification
    showNotification('Sample data loaded successfully! Click "Get Recommendation" to test.', 'success');
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    showElement(errorMessage);
    
    // Scroll to error message
    setTimeout(() => {
        errorMessage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
}

// Show notification toast
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        font-weight: 500;
        max-width: 350px;
        animation: slideInRight 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Utility function to show element
function showElement(element) {
    if (element) {
        element.classList.remove('hidden');
    }
}

// Utility function to hide element
function hideElement(element) {
    if (element) {
        element.classList.add('hidden');
    }
}

// Add CSS animations for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Log ready message
console.log('✅ Crop Recommendation System JavaScript loaded successfully');
console.log('📡 API URL:', API_URL);
