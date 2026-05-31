#!/bin/bash
echo "Stopping FitTrack services..."

KILLED=0

# Kill by port
for PORT in 8000 3000; do
  PIDS=$(lsof -ti:$PORT 2>/dev/null)
  if [ -n "$PIDS" ]; then
    echo "$PIDS" | xargs kill -9 2>/dev/null
    echo "  Stopped port $PORT (PID $PIDS)"
    KILLED=$((KILLED + 1))
  fi
done

# Kill any stray uvicorn / next processes from this project
pkill -f "uvicorn app.main:app" 2>/dev/null && echo "  Stopped uvicorn" && KILLED=$((KILLED + 1))
pkill -f "next dev\|next start" 2>/dev/null && echo "  Stopped Next.js" && KILLED=$((KILLED + 1))

if [ "$KILLED" -eq 0 ]; then
  echo "  Nothing was running."
else
  echo "Done — $KILLED service(s) stopped."
fi
