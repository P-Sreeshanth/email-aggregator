#!/bin/bash

echo "🚀 Starting ReachInbox Email Onebox Setup..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if docker-compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "⚠️  Please edit .env file with your credentials before running the app"
    exit 1
fi

echo "📦 Installing dependencies..."
npm install

echo "🐳 Starting Docker services (Elasticsearch + ChromaDB)..."
docker-compose up -d

echo "⏳ Waiting for services to be healthy (30 seconds)..."
sleep 30

echo "🔍 Checking Elasticsearch health..."
curl -s http://localhost:9200/_cluster/health | grep -q "green\|yellow"
if [ $? -eq 0 ]; then
    echo "✅ Elasticsearch is healthy"
else
    echo "⚠️  Elasticsearch might not be fully ready, but continuing..."
fi

echo "✅ Setup complete!"
echo ""
echo "🎯 Next steps:"
echo "1. Edit .env with your IMAP credentials and API keys"
echo "2. Run 'npm run dev' to start the backend"
echo "3. Open frontend/index.html in a browser or serve with 'python3 -m http.server 8080'"
echo ""
echo "📚 Check README.md for detailed instructions"
