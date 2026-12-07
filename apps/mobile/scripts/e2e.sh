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
Användning: mise run e2e [-- flöde.yaml ...]

Kör Maestro-flödena i .maestro mot emulatorn eparadar_play och den lokala demodatan.
Startar det som saknas: Supabase, emulatorn (utan fönster) och Metro.
Allt körs på datorn, inget går via GitHub. En riktig telefon rörs aldrig.

  --no-reset   behåll databasen som den är (annars: supabase db reset)
  --setup      skapa emulatorn eparadar_play om den saknas (bygg sedan appen en gång)
  --pictures K spara flödenas bilder i katalogen K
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
    if adb -s "$serial" emu avd name 2>/dev/null | head -n 1 | tr -d '\r' | grep -qx "$AVD"; then
      echo "$serial"
      return 0
    fi
  done
  return 0
}

if [ "$setup" = 1 ] && [ ! -d "$ANDROID_AVD_HOME/$AVD.avd" ]; then
  step "Skapar emulatorn $AVD"
  yes 2>/dev/null | sdkmanager --licenses >/dev/null 2>&1 || true
  sdkmanager --install "$IMAGE" "emulator" "platform-tools" >/dev/null
  echo no | avdmanager create avd --name "$AVD" --package "$IMAGE" --device "pixel_7" >/dev/null
  [ -d "$ANDROID_AVD_HOME/$AVD.avd" ] || fail "Emulatorn kunde inte skapas. Kolla att sdkmanager och KVM fungerar."
fi

if [ ! -d node_modules/expo-router ]; then
  step "Installerar paketen"
  npm ci >"$LOG_DIR/npm.log" 2>&1 || fail "npm ci misslyckades. Se $LOG_DIR/npm.log"
fi
[ -f apps/mobile/src/features/map/maplibre-inline.generated.ts ] || npm run -s maplibre -w apps/mobile

serial=""
gps_pid=""
metro_pid=""
functions_pid=""
cleanup() {
  for pid in "$functions_pid" "$metro_pid"; do
    [ -z "$pid" ] || kill -- "-$pid" 2>/dev/null || true
  done
  [ -z "$gps_pid" ] || kill "$gps_pid" 2>/dev/null || true
  [ -z "$serial" ] || demo exit || true
}
trap cleanup EXIT

step "Lokala Supabase"
if ! curl -fs -o /dev/null "$SUPABASE_URL/auth/v1/health"; then
  supabase start >"$LOG_DIR/supabase.log" 2>&1 || fail "Supabase startade inte. Se $LOG_DIR/supabase.log"
fi
if [ "$reset" = 1 ]; then
  supabase db reset --local >"$LOG_DIR/reset.log" 2>&1 || fail "Demodatan kunde inte återställas. Se $LOG_DIR/reset.log"
  echo "Demodatan är ny."
fi
curl -fs -o /dev/null "http://127.0.0.1:54324/api/v1/info" ||
  fail "Mailpit svarar inte, och registreringen behöver mejlet. Kör supabase stop och sedan mise run e2e igen."
functions_up() {
  [ "$(curl -s -o /dev/null -w '%{http_code}' -X OPTIONS "$SUPABASE_URL/functions/v1/check-sign-up-age")" -lt 500 ]
}
if ! functions_up; then
  setsid supabase functions serve >"$LOG_DIR/functions.log" 2>&1 &
  functions_pid=$!
  deadline=$((SECONDS + 120))
  until functions_up; do
    kill -0 "$functions_pid" 2>/dev/null || fail "Edge-funktionerna startade inte. Se $LOG_DIR/functions.log"
    [ "$SECONDS" -lt "$deadline" ] || fail "Edge-funktionerna svarade inte på 2 minuter. Se $LOG_DIR/functions.log"
    sleep 2
  done
  echo "Startade edge-funktionerna."
fi

step "Emulatorn"
serial="$(our_emulator)"
if [ -z "$serial" ]; then
  [ -d "$ANDROID_AVD_HOME/$AVD.avd" ] || fail "Emulatorn $AVD finns inte. Kör: mise run e2e -- --setup"
  emulator -avd "$AVD" -skin 1080x2340 -no-window -no-snapshot-save -no-audio -no-boot-anim \
    -gpu swiftshader_indirect >"$LOG_DIR/emulator.log" 2>&1 &
  deadline=$((SECONDS + 180))
  until serial="$(our_emulator)" && [ -n "$serial" ]; do
    [ "$SECONDS" -lt "$deadline" ] || fail "Emulatorn startade inte på 3 minuter. Se $LOG_DIR/emulator.log"
    sleep 2
  done
  until [ "$(adb -s "$serial" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; do
    [ "$SECONDS" -lt "$deadline" ] || fail "Emulatorn blev inte klar på 3 minuter."
    sleep 2
  done
fi
case "$serial" in
  emulator-*) ;;
  *) fail "Bara emulatorn: en riktig telefon kan visa var du är." ;;
esac
echo "$serial ($AVD)"
device() { adb -s "$serial" "$@"; }

device shell pm path "$PACKAGE" >/dev/null 2>&1 ||
  fail "Appen finns inte på emulatorn. Bygg den en gång: cd apps/mobile && npx expo prebuild --platform android --clean && npx expo run:android --no-bundler --device $AVD"

if device shell pm path "$STORE_PACKAGE" >/dev/null 2>&1; then
  echo "Tar bort $STORE_PACKAGE från emulatorn: den svarar på samma länk och stoppar flödena med en väljare."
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

demo() { device shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }

(
  while true; do
    device emu geo fix 18.0450 59.3150 >/dev/null 2>&1 || true
    sleep 3
  done
) &
gps_pid=$!

metro_running() { curl -fs "http://localhost:$METRO_PORT/status" 2>/dev/null | grep -q running; }

step "Metro"
if ! metro_running; then
  anon_key="$(supabase status -o env 2>/dev/null | sed -n 's/^PUBLISHABLE_KEY="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p' || true)"
  [ -n "$anon_key" ] || fail "Hittade ingen publishable-nyckel i supabase status."
  (
    cd apps/mobile
    EXPO_PUBLIC_APP_ENV=local EXPO_PUBLIC_SUPABASE_URL="$SUPABASE_URL" EXPO_PUBLIC_SUPABASE_ANON_KEY="$anon_key" \
      exec setsid npx expo start --dev-client --port "$METRO_PORT"
  ) >"$LOG_DIR/metro.log" 2>&1 &
  metro_pid=$!
  deadline=$((SECONDS + 120))
  until metro_running; do
    kill -0 "$metro_pid" 2>/dev/null || fail "Metro stannade. Se $LOG_DIR/metro.log"
    [ "$SECONDS" -lt "$deadline" ] || fail "Metro svarade inte på 2 minuter. Se $LOG_DIR/metro.log"
    sleep 1
  done
  echo "Startade Metro mot lokala Supabase."
else
  pid="$(ss -ltnpH "sport = :$METRO_PORT" 2>/dev/null | grep -o 'pid=[0-9]*' | head -n 1 | cut -d= -f2 || true)"
  url=""
  if [ -n "$pid" ]; then
    url="$(tr '\0' '\n' <"/proc/$pid/environ" 2>/dev/null | sed -n 's/^EXPO_PUBLIC_SUPABASE_URL=//p' || true)"
  fi
  if [ "$url" != "$SUPABASE_URL" ]; then
    echo "Metro körs redan, och det går inte att se att den pekar på lokala Supabase." >&2
    fail "Flödena skriver poster och meddelanden. Stoppa Metro, så startar e2e en egen mot demodatan."
  fi
  echo "Metro körs redan mot lokala Supabase."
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
maestro --device "$serial" test --format junit --output "$LOG_DIR/report.xml" "${output[@]}" "${flows[@]}"
