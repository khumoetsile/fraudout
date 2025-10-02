#!/bin/bash

# FraudOut Backend Startup Script
echo "🚀 Starting FraudOut Backend..."

# Navigate to project directory
cd /path/to/your/fraudout/project

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install --production
fi

# Create uploads directory if it doesn't exist
mkdir -p uploads

# Start the backend with PM2
echo "🔄 Starting backend server..."
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Show status
pm2 status

echo "✅ Backend started successfully!"
echo "🌐 Backend should be accessible at: https://fraudback.khumo.co.bw"
echo "🔍 Health check: https://fraudback.khumo.co.bw/health"
