#!/usr/bin/env bash
# Build, install and launch the ConnectXGEN Flutter app on a connected Android device/emulator.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MOBILE_DIR="$ROOT_DIR/mobile"

ADB_BIN="${ADB_BIN:-}"
if [ -z "$ADB_BIN" ]; then
  if command -v adb >/dev/null 2>&1; then
    ADB_BIN="adb"
  elif [ -x "$HOME/Android/Sdk/platform-tools/adb" ]; then
    ADB_BIN="$HOME/Android/Sdk/platform-tools/adb"
  else
    echo "adb not found. Install the Android platform-tools or set ADB_BIN." >&2
    exit 1
  fi
fi

if ! "$ADB_BIN" devices | awk 'NR>1 && $2=="device" {found=1} END {exit !found}'; then
  echo "No Android device/emulator connected. Start an emulator or connect a phone with USB debugging." >&2
  exit 1
fi

cd "$MOBILE_DIR"
echo "==> Fetching Flutter packages"
flutter pub get

echo "==> Building debug APK"
flutter build apk --debug

APK="$MOBILE_DIR/build/app/outputs/flutter-apk/app-debug.apk"
echo "==> Installing $APK"
"$ADB_BIN" install -r "$APK"

echo "==> Launching ConnectXGEN"
"$ADB_BIN" shell am force-stop com.connectxgen.connectxgen_mobile || true
"$ADB_BIN" shell monkey -p com.connectxgen.connectxgen_mobile -c android.intent.category.LAUNCHER 1

echo "==> Mobile app installed and launched"
