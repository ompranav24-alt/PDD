#!/usr/bin/env bash
set -euo pipefail

mkdir -p "Test Results/Logs" "Test Results/Screenshots"

echo "=== Tool Path Verification ==="
which python uvicorn appium adb curl

# Start PCOSense FastAPI Backend in background
(
  cd PCOSenseAI-Backend
  exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --log-level warning
) > "Test Results/Logs/backend.log" 2>&1 &
BACKEND_PID=$!

# Start Appium Server in background
appium --address 127.0.0.1 --port 4723 --relaxed-security --log "Test Results/Logs/appium.log" > /dev/null 2>&1 &
APPIUM_PID=$!

cleanup() {
  kill "$APPIUM_PID" 2>/dev/null || true
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT

# Stage 7: Verify Emulator Readiness
echo "=== Verifying Emulator Boot ==="
adb wait-for-device
for i in $(seq 1 60); do
  BOOT=$(adb shell getprop sys.boot_completed | tr -d '\r')
  if [ "$BOOT" = "1" ]; then
    echo "Emulator boot completed."
    break
  fi
  sleep 2
done
adb reverse tcp:8000 tcp:8000 || true

# Stage 8: Install APK
APK="PCOSenseAI/android/app/build/outputs/apk/release/app-release.apk"
echo "=== Installing APK: $APK ==="
adb install -r "$APK"

# Stage 9 - 10: Verify Appium & Backend Health
echo "=== Checking Appium & Backend Health ==="
for i in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:4723/status | grep -q '"ready":true'; then
    echo "Appium server is healthy."
    break
  fi
  sleep 1
done
curl -fsS http://127.0.0.1:8000/ > /dev/null

# Stage 11 - 17: Execute Appium E2E Tests & Generate All Reports
export ANDROID_VERSION="${ANDROID_VERSION:-14}"
export ANDROID_DEVICE_NAME="${ANDROID_DEVICE_NAME:-Pixel_6_API_34}"
export APK_PATH="$PWD/$APK"
export E2E_DRY_RUN="${E2E_DRY_RUN:-false}"

python -m automation.runners.run_e2e \
  --reruns "${RERUNS:-1}" \
  --min-pass-pct "${MIN_PASS_PCT:-95.0}"
