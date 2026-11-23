#!/bin/sh
set -e

echo "Waiting for database..."
sleep 2

echo "Running migrations..."
/app/api migrate || true

echo "Starting API server..."
exec /app/api
