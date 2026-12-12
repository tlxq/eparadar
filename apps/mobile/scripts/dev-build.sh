#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

PACKAGE="com.tlxq.eparadar.dev"

name=""
force_build=0
log=""
while [ $# -gt 0 ]; do
  case "$1" in
    --build) force_build=1 ;;
    --log)
      log="$2"
      shift
      ;;
    *) name="$1" ;;
  esac
  shift
done

if [ -z "$name" ] || [ -z "${ANDROID_SERIAL:-}" ]; then
  echo "Usage: ANDROID_SERIAL=<serial> dev-build.sh <device name> [--build] [--log file]" >&2
  exit 1
fi

DEVICE_STAMP="/data/local/tmp/eparadar-dev-stamp"

installed_at() {
  grep -m1 -o 'lastUpdateTime=[^[:cntrl:]]*' < <(adb shell dumpsys package "$PACKAGE" 2>/dev/null) || true
}

fingerprint="$(bash scripts/fingerprint.sh)"
installed="$(adb shell pm path "$PACKAGE" 2>/dev/null || true)"
previous="$(adb shell "cat $DEVICE_STAMP 2>/dev/null" 2>/dev/null | tr -d '\r' || true)"
installed_now="$(installed_at)"

native_inputs() {
  for f in app.json app.config.ts app.config.js google-services.json package.json; do
    [ -f "$f" ] && sha256sum "$f"
  done
  find assets -type f -print0 | sort -z | xargs -0 -r sha256sum
}

[ -z "$log" ] || : >"$log"
native_hash="$(native_inputs | sha256sum | cut -d' ' -f1)"
logged() {
  if [ -n "$log" ]; then
    "$@" >>"$log" 2>&1
  else
    "$@"
  fi
}

prebuild_stamp="android/.prebuild-stamp"
prebuild_previous="$(cat "$prebuild_stamp" 2>/dev/null || true)"
need_prebuild=0
if [ ! -d android ] || [ "$native_hash" != "$prebuild_previous" ]; then
  need_prebuild=1
fi

if [ "$force_build" = 0 ] && [ "$need_prebuild" = 0 ] && [ -n "$installed" ] && [ -n "$installed_now" ] && [ "$fingerprint $installed_now" = "$previous" ]; then
  echo "No native changes, skipping the build."
  exit 0
fi

save_stamp() {
  printf '%s' "$fingerprint $(installed_at)" | adb shell "cat > $DEVICE_STAMP" || echo "Could not save the build stamp on the device; the next run rebuilds." >&2
}

saved_apk=""
[ -z "${DEV_BUILD_APK_DIR:-}" ] || saved_apk="$DEV_BUILD_APK_DIR/$fingerprint.apk"
if [ "$force_build" = 0 ] && [ -n "$saved_apk" ] && [ -f "$saved_apk" ]; then
  echo "Installing the saved build of these native parts..."
  logged adb install -r -d "$saved_apk"
  save_stamp
  exit 0
fi

if [ "$need_prebuild" = 1 ]; then
  echo "The native config changed, generating the android folder..."
  logged npx expo prebuild --platform android --no-install --clean
  echo "$native_hash" >"$prebuild_stamp"
fi
echo "Native parts changed, building the app..."
logged npx expo run:android --no-bundler --device "$name"
save_stamp
if [ -n "$saved_apk" ]; then
  mkdir -p "$DEV_BUILD_APK_DIR"
  cp android/app/build/outputs/apk/debug/app-debug.apk "$saved_apk"
fi
