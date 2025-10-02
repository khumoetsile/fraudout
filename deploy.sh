#!/bin/bash

# FraudOut Production Deployment Script
echo "🚀 Starting FraudOut Production Deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "app-config.json" ]; then
    print_error "app-config.json not found. Please run this script from the project root."
    exit 1
fi

print_status "Building frontend for production..."
cd web
npm run build:prod
if [ $? -ne 0 ]; then
    print_error "Frontend build failed!"
    exit 1
fi
cd ..

print_status "Installing backend dependencies..."
cd server
npm install --production
if [ $? -ne 0 ]; then
    print_error "Backend dependency installation failed!"
    exit 1
fi
cd ..

print_status "Creating uploads directory..."
mkdir -p uploads

print_status "Setting up database..."
print_warning "Make sure your MySQL database is running and accessible with the credentials in app-config.json"

print_status "Deployment preparation complete!"
echo ""
echo "📋 Next steps:"
echo "1. Upload the entire project to your server"
echo "2. Make sure Node.js and npm are installed on your server"
echo "3. Install PM2 for process management: npm install -g pm2"
echo "4. Start the backend server: pm2 start server/src/index.ts --name fraudout-backend"
echo "5. Serve the frontend from the web/dist/web/browser directory"
echo "6. Configure your web server (nginx/apache) to:"
echo "   - Serve frontend from: web/dist/web/browser"
echo "   - Proxy API requests to: http://localhost:8080"
echo "   - Proxy WebSocket to: ws://localhost:8080"
echo ""
echo "🌐 Your domains:"
echo "   Frontend: https://fraudout.khumo.co.bw"
echo "   Backend:  https://fraudback.khumo.co.bw"
echo ""
print_status "Deployment script completed successfully!"
