#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../../.."

AVD="eparadar_play"
STORE_PACKAGE="com.tlxq.eparadar"
PACKAGE="$STORE_PACKAGE.dev"
METRO_PORT=8081
SUPABASE_URL="http://127.0.0.1:54321"
IMAGE="system-images;android-35;google_apis_playstore;x86_64"
export ANDROID_AVD_HOME="${ANDROID_AVD_HOME:-$HOME/.config/.android/avd}"
LOG_DIR="${TMPDIR:-/tmp}/eparadar-e2e"
mkdir -p "$LOG_DIR"

usage() {
  cat <<'EOF'
Usage: mise run e2e [-- flow.yaml ...]

Runs the Maestro flows in .maestro on the emulator eparadar_play against the local demo data.
Starts what is missing: Supabase, the emulator (without a window) and Metro, and stops it again when
the run ends or is cancelled.
Everything runs on this computer, nothing goes through GitHub. A real phone is never touched.

  --no-reset   keep the database as it is (otherwise: supabase db reset)
  --setup      create the emulator eparadar_play if it is missing
  --pictures D save the flows' pictures in the folder D
EOF
}

reset=1
setup=0
pictures=""
flows=()
while [ $# -gt 0 ]; do
  case "$1" in
    --no-reset) reset=0 ;;
    --setup) setup=1 ;;
    --pictures)
      pictures="$2"
      shift
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    *) flows+=("$1") ;;
  esac
  shift
done

step() { printf '\n▸ %s\n' "$1"; }
fail() {
  echo "$1" >&2
  exit 1
}

our_emulator() {
  local serial
  for serial in $(adb devices | awk '$1 ~ /^emulator-[0-9]+$/ && $2 == "device" { print $1 }'); do
    if adb -s "$serial" emu avd name 2>/dev/null | head -n 1 | tr -d '\r' | grep -x "$AVD" >/dev/null; then
      echo "$serial"
      return 0
    fi
  done
  return 0
}

if [ "$setup" = 1 ] && [ ! -d "$ANDROID_AVD_HOME/$AVD.avd" ]; then
  step "Creating the emulator $AVD"
  yes 2>/dev/null | sdkmanager --licenses >/dev/null 2>&1 || true
  sdkmanager --install "$IMAGE" "emulator" "platform-tools" >/dev/null
  echo no | avdmanager create avd --name "$AVD" --package "$IMAGE" --device "pixel_7" >/dev/null
  [ -d "$ANDROID_AVD_HOME/$AVD.avd" ] || fail "The emulator could not be created. Check that sdkmanager and KVM work."
fi

if [ ! -d node_modules/expo-router ]; then
  step "Installing the packages"
  npm ci >"$LOG_DIR/npm.log" 2>&1 || fail "npm ci misslyckades. Se $LOG_DIR/npm.log"
fi
[ -f apps/mobile/src/features/map/maplibre-inline.generated.ts ] || npm run -s maplibre -w apps/mobile

serial=""
gps_pid=""
metro_pid=""
emulator_pid=""
maestro_pid=""
started_supabase=0
device() { adb -s "$serial" "$@"; }
demo() { device shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }
cleanup() {
  [ -z "$maestro_pid" ] || kill "$maestro_pid" 2>/dev/null || true
  [ -z "$metro_pid" ] || kill -- "-$metro_pid" 2>/dev/null || true
  [ -z "$gps_pid" ] || kill "$gps_pid" 2>/dev/null || true
  if [ -n "$emulator_pid" ]; then
    [ -z "$serial" ] || device emu kill >/dev/null 2>&1 || true
    kill "$emulator_pid" 2>/dev/null || true
  elif [ -n "$serial" ]; then
    demo exit || true
  fi
  [ "$started_supabase" = 0 ] || supabase stop >/dev/null 2>&1 || true
}
trap cleanup EXIT
trap 'exit 130' INT TERM HUP

step "Local Supabase"
if ! curl -fs -o /dev/null "$SUPABASE_URL/auth/v1/health"; then
  started_supabase=1
  supabase start >"$LOG_DIR/supabase.log" 2>&1 || fail "Supabase did not start. See $LOG_DIR/supabase.log"
fi
if [ "$reset" = 1 ]; then
  supabase db reset --local >"$LOG_DIR/reset.log" 2>&1 || fail "The demo data could not be reset. See $LOG_DIR/reset.log"
  echo "The demo data is fresh."
fi
curl -fs -o /dev/null "http://127.0.0.1:54324/api/v1/info" ||
  fail "Mailpit does not answer, and sign-up needs the email. Run supabase stop, then mise run e2e again."
functions_up() {
  [ "$(curl -s -o /dev/null -w '%{http_code}' -X OPTIONS "$SUPABASE_URL/functions/v1/check-sign-up-age")" -lt 500 ]
}
deadline=$((SECONDS + 120))
until functions_up; do
  [ "$SECONDS" -lt "$deadline" ] || fail "The Edge Functions in local Supabase did not answer in 2 minutes. Run supabase stop, then mise run e2e again."
  sleep 2
done

step "Emulator"
serial="$(our_emulator)"
if [ -z "$serial" ]; then
  [ -d "$ANDROID_AVD_HOME/$AVD.avd" ] || fail "The emulator $AVD does not exist. Run: mise run e2e -- --setup"
  emulator -avd "$AVD" -skin 1080x2340 -no-window -no-snapshot-save -no-audio -no-boot-anim \
    -gpu swiftshader_indirect >"$LOG_DIR/emulator.log" 2>&1 &
  emulator_pid=$!
  deadline=$((SECONDS + 180))
  until serial="$(our_emulator)" && [ -n "$serial" ]; do
    [ "$SECONDS" -lt "$deadline" ] || fail "The emulator did not start in 3 minutes. See $LOG_DIR/emulator.log"
    sleep 2
  done
  until [ "$(adb -s "$serial" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; do
    [ "$SECONDS" -lt "$deadline" ] || fail "The emulator was not ready in 3 minutes."
    sleep 2
  done
fi
case "$serial" in
  emulator-*) ;;
  *) fail "Only the emulator: a real phone can show where you are." ;;
esac
echo "$serial ($AVD)"

step "App"
ANDROID_SERIAL="$serial" bash apps/mobile/scripts/dev-build.sh "$AVD" --log "$LOG_DIR/build.log" ||
  fail "The app could not be built. See $LOG_DIR/build.log"

if device shell pm path "$STORE_PACKAGE" >/dev/null 2>&1; then
  echo "Removing $STORE_PACKAGE from the emulator: it answers the same link and stops the flows with a chooser."
  device uninstall "$STORE_PACKAGE" >/dev/null
fi

if [ "$reset" = 1 ]; then
  device shell pm clear "$PACKAGE" >/dev/null
fi
device reverse "tcp:$METRO_PORT" "tcp:$METRO_PORT" >/dev/null
device reverse tcp:54321 tcp:54321 >/dev/null
for permission in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS; do
  device shell pm grant "$PACKAGE" "android.permission.$permission" 2>/dev/null || true
done

(
  while true; do
    device emu geo fix 18.0450 59.3150 >/dev/null 2>&1 || true
    sleep 3
  done
) &
gps_pid=$!

metro_running() { curl -fs "http://localhost:$METRO_PORT/status" 2>/dev/null | grep running >/dev/null; }

step "Metro"
if ! metro_running; then
  anon_key="$(supabase status -o env 2>/dev/null | sed -n 's/^PUBLISHABLE_KEY="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p' || true)"
  [ -n "$anon_key" ] || fail "No publishable key found in supabase status."
  (
    cd apps/mobile
    EXPO_PUBLIC_APP_ENV=local EXPO_PUBLIC_SUPABASE_URL="$SUPABASE_URL" EXPO_PUBLIC_SUPABASE_ANON_KEY="$anon_key" \
      exec setsid npx expo start --dev-client --port "$METRO_PORT"
  ) >"$LOG_DIR/metro.log" 2>&1 &
  metro_pid=$!
  deadline=$((SECONDS + 120))
  until metro_running; do
    kill -0 "$metro_pid" 2>/dev/null || fail "Metro stannade. Se $LOG_DIR/metro.log"
    [ "$SECONDS" -lt "$deadline" ] || fail "Metro did not answer in 2 minutes. See $LOG_DIR/metro.log"
    sleep 1
  done
  echo "Started Metro against local Supabase."
else
  pid="$(ss -ltnpH "sport = :$METRO_PORT" 2>/dev/null | grep -o 'pid=[0-9]*' | head -n 1 | cut -d= -f2 || true)"
  url=""
  if [ -n "$pid" ]; then
    url="$(tr '\0' '\n' <"/proc/$pid/environ" 2>/dev/null | sed -n 's/^EXPO_PUBLIC_SUPABASE_URL=//p' || true)"
  fi
  if [ "$url" != "$SUPABASE_URL" ]; then
    echo "Metro is already running, and there is no way to tell that it points at local Supabase." >&2
    fail "The flows write posts and messages. Stop Metro, and e2e starts its own against the demo data."
  fi
  echo "Metro is already running against local Supabase."
fi

step "Maestro"
device shell settings put global sysui_demo_allowed 1
demo enter
demo clock -e hhmm 1200
demo battery -e level 100 -e plugged false
demo network -e wifi show -e level 4 -e fully true
demo network -e mobile hide
demo notifications -e visible false
if [ "${#flows[@]}" -eq 0 ]; then
  flows=(.maestro)
fi
output=()
if [ -n "$pictures" ]; then
  rm -rf "$pictures"
  mkdir -p "$pictures"
  output=(--test-output-dir "$pictures")
fi
maestro --device "$serial" test --format junit --output "$LOG_DIR/report.xml" "${output[@]}" "${flows[@]}" &
maestro_pid=$!
wait "$maestro_pid"
