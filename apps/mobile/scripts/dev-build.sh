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
  echo "Användning: ANDROID_SERIAL=<serial> dev-build.sh <enhetsnamn> [--build] [--log fil]" >&2
  exit 1
fi

device_id="$(adb shell getprop ro.serialno | tr -d '\r')"
stamp=".expo/last-install-fingerprint-${device_id:-$name}"

fingerprint="$(npx @expo/fingerprint . | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).hash))')"
installed="$(adb shell pm path "$PACKAGE" 2>/dev/null || true)"
previous="$(cat "$stamp" 2>/dev/null || true)"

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

if [ "$force_build" = 0 ] && [ "$need_prebuild" = 0 ] && [ -n "$installed" ] && [ "$fingerprint" = "$previous" ]; then
  echo "Inga native-ändringar, hoppar över bygget."
  exit 0
fi

if [ "$need_prebuild" = 1 ]; then
  echo "Native-konfigen har ändrats, genererar android-mappen..."
  logged npx expo prebuild --platform android --no-install --clean
  echo "$native_hash" >"$prebuild_stamp"
fi
echo "Native-delar har ändrats, bygger appen..."
logged npx expo run:android --no-bundler --device "$name"
mkdir -p "$(dirname "$stamp")"
echo "$fingerprint" >"$stamp"
