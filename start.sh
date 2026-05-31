#!/bin/bash
set -e

echo "=== FitTrack Local Setup ==="

# Check dependencies
command -v python3 >/dev/null 2>&1 || { echo "Python 3 is required"; exit 1; }
command -v node >/dev/null 2>&1 || { echo "Node.js is required"; exit 1; }
command -v ollama >/dev/null 2>&1 || { echo "Warning: Ollama not found. Install from https://ollama.ai"; }

cd "$(dirname "$0")"

# Backend setup
echo ""
echo "--- Setting up backend ---"
cd backend
python3 -m venv venv 2>/dev/null || true
source venv/bin/activate
pip install -q -r requirements.txt
mkdir -p data

echo "Starting backend..."
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

cd ..

# Frontend setup
echo ""
echo "--- Setting up frontend ---"
cd frontend
[ -d node_modules ] || npm install

echo "Starting frontend..."
npm run dev &
FRONTEND_PID=$!

cd ..

# Try to start Ollama and pull model if available
if command -v ollama >/dev/null 2>&1; then
  echo ""
  echo "--- Checking Ollama ---"
  ollama serve &>/dev/null &
  sleep 2
  ollama pull llama3.2 2>/dev/null || true
fi

echo ""
echo "=== FitTrack is running ==="
echo "  Frontend: http://localhost:3000"
echo "  Backend API: http://localhost:8000"
echo "  API Docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop all services"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
