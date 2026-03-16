#!/usr/bin/env bash
set -e
PORT=${PORT:-4000}
# find PIDs listening on the PORT
PIDS=$(lsof -t -iTCP:${PORT} -sTCP:LISTEN || true)
if [ -n "$PIDS" ]; then
  echo "Killing processes on port ${PORT}: $PIDS"
  echo $PIDS | xargs -r kill
  sleep 1
fi
# ensure env
export USE_SQL=${USE_SQL:-true}
export PORT
echo "Starting nodemon src/index.js (PORT=${PORT} USE_SQL=${USE_SQL})"
exec npx nodemon src/index.js
