#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../../.."

STORE_PACKAGE="com.tlxq.eparadar"
PACKAGE="$STORE_PACKAGE.dev"
METRO_PORT=8081
IMAGE="system-images;android-35;google_apis_playstore;x86_64"
# shellcheck source=/dev/null
. tools/lib/stack.sh
mkdir -p "$LOG_DIR"

usage() {
  cat <<'EOF'
Usage: mise run e2e [-- flow.yaml ...]

Runs the Maestro flows in .maestro on the emulator eparadar_play against the local demo data.
Starts what is missing: Supabase, the emulator (without a window) and Metro, and stops it again when
the run ends or is cancelled.
A real phone is never touched. GitHub runs the same script in .github/workflows/e2e.yml (E2E_LOG_DIR sets the log folder).

  --no-reset   keep the database as it is (otherwise: supabase db reset)
  --setup      create the emulator eparadar_play if it is missing
  --pictures D save the flows' pictures in the folder D, with the device clock held at one hour
               (reads 12:00 in a fixed zone, set again as soon as it moves) and the demo data seeded relative to it (needs the reset),
               and the app hides the text caret, so two runs match
  --theme T    run the emulator in dark (default) or light mode
EOF
}

reset=1
setup=0
pictures=""
theme=dark
flows=()
while [ $# -gt 0 ]; do
  case "$1" in
    --no-reset) reset=0 ;;
    --setup) setup=1 ;;
    --pictures)
      pictures="$2"
      shift
      ;;
    --theme)
      theme="$2"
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

case "$theme" in
  dark | light) ;;
  *)
    echo "--theme is dark or light, not $theme." >&2
    exit 1
    ;;
esac

anchor=""
clock_zone=""
if [ -n "$pictures" ]; then
  anchor="$(date -u -d "@$(($(date +%s) / 3600 * 3600))" +%Y-%m-%dT%H:%M:%SZ)"
  offset=$((12 - 10#$(date -u -d "$anchor" +%H)))
  if [ "$offset" -gt 0 ]; then
    clock_zone="Etc/GMT-$offset"
  elif [ "$offset" -lt 0 ]; then
    clock_zone="Etc/GMT+$((-offset))"
  else
    clock_zone="Etc/GMT"
  fi
fi

step() { printf '\n▸ %s\n' "$1"; }
fail() {
  echo "$1" >&2
  exit 1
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
  npm ci >"$LOG_DIR/npm.log" 2>&1 || fail "npm ci failed. See $LOG_DIR/npm.log"
fi
[ -f apps/mobile/src/features/map/maplibre-inline.generated.ts ] || npm run -s maplibre -w apps/mobile

serial=""
gps_pid=""
clock_pid=""
metro_pid=""
emulator_pid=""
maestro_pid=""
started_supabase=0
device() { adb -s "$serial" "$@"; }
set_device_clock() {
  local epoch="$1" zone="$2" uptime
  uptime="$(device shell cat /proc/uptime | cut -d' ' -f1 | tr -d '.\r')"
  device shell cmd time_detector set_time_state_for_tests --elapsed_realtime "$((10#$uptime * 10))" --unix_epoch_time "$((epoch * 1000))" --user_should_confirm_time false >/dev/null
  device shell cmd time_zone_detector set_time_zone_state_for_tests --zone_id "$zone" --user_should_confirm_id false >/dev/null
}
demo() { device shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }
cleanup() {
  local code=$?
  if [ "$code" != 0 ] && [ -n "$serial" ]; then
    timeout 20 adb -s "$serial" exec-out screencap -p >"$LOG_DIR/failure.png" 2>/dev/null || true
    {
      free -m 2>&1 || true
      ps aux --sort=-rss 2>&1 | head -12 || true
      ss -ltnp 2>&1 || true
      adb -s "$serial" reverse --list 2>&1 || true
      curl -sS -m 5 "http://localhost:$METRO_PORT/status" 2>&1 || true
      curl -sS -m 5 "http://127.0.0.1:$METRO_PORT/status" 2>&1 || true
    } >"$LOG_DIR/network.txt" 2>&1
    timeout 30 adb -s "$serial" logcat -d -t 4000 >"$LOG_DIR/logcat.txt" 2>/dev/null || true
  fi
  [ -z "$maestro_pid" ] || kill "$maestro_pid" 2>/dev/null || true
  [ -z "$clock_pid" ] || kill "$clock_pid" 2>/dev/null || true
  if [ -n "$anchor" ] && [ -n "$serial" ] && [ -z "$emulator_pid" ]; then
    set_device_clock "$(date +%s)" "$(timedatectl show -p Timezone --value 2>/dev/null || echo UTC)" || true
  fi
  [ -z "$metro_pid" ] || kill -- "-$metro_pid" 2>/dev/null || true
  [ -z "$gps_pid" ] || kill "$gps_pid" 2>/dev/null || true
  if [ -n "$emulator_pid" ]; then
    [ -z "$serial" ] || device emu kill >/dev/null 2>&1 || true
    kill "$emulator_pid" 2>/dev/null || true
  elif [ -n "$serial" ]; then
    demo exit || true
  fi
  [ "$started_supabase" = 0 ] || stop_supabase
}
trap cleanup EXIT
trap 'exit 130' INT TERM HUP

functions_checkout() {
  docker inspect "supabase_edge_runtime_$(stack_project)" --format '{{range .Mounts}}{{println .Destination}}{{end}}' 2>/dev/null |
    sed -n 's|/supabase/functions$||p' | head -n 1 || true
}

step "Local Supabase"
if ! supabase_up; then
  started_supabase=1
  start_supabase >"$LOG_DIR/supabase.log" 2>&1 || fail "Supabase did not start. See $LOG_DIR/supabase.log"
else
  other="$(functions_checkout)"
  if [ -n "$other" ] && [ "$other" != "$PWD" ]; then
    echo "Local Supabase serves the Edge Functions of $other. Restarting it from this checkout."
    start_supabase >"$LOG_DIR/supabase.log" 2>&1 ||
      fail "Supabase did not restart. See $LOG_DIR/supabase.log"
  fi
fi
if [ "$reset" = 1 ]; then
  seed=()
  if [ -n "$anchor" ]; then
    mkdir -p supabase/.temp
    {
      echo "select set_config('app.seed_anchor', '$anchor', false);"
      cat supabase/seed.sql
      cat <<SQL
create function public.picture_pin_message_time() returns trigger language plpgsql as \$f\$
begin
  new.created_at := '$anchor'::timestamptz - interval '1 minute';
  return new;
end \$f\$;
create trigger picture_pin_message_time before insert on public.messages
  for each row execute function public.picture_pin_message_time();
SQL
    } >supabase/.temp/picture-seed.sql
    seed=(--sql-paths ./.temp/picture-seed.sql)
  fi
  supabase db reset --local "${seed[@]}" >"$LOG_DIR/reset.log" 2>&1 || fail "The demo data could not be reset. See $LOG_DIR/reset.log"
  echo "The demo data is fresh."
fi
curl -fs -o /dev/null "$MAILPIT_URL/api/v1/info" ||
  fail "Mailpit does not answer, and sign-up needs the email. Run supabase stop, then mise run e2e again."
deadline=$((SECONDS + 120))
until functions_up; do
  [ "$SECONDS" -lt "$deadline" ] || fail "The Edge Functions in local Supabase did not answer in 2 minutes. Run supabase stop, then mise run e2e again."
  sleep 2
done

step "Emulator"
emulator_args=(-skin 1080x2340 -no-window -gpu swiftshader_indirect)
[ -z "${CI:-}" ] || emulator_args+=(-memory 4096 -cores 4)
start_emulator "${emulator_args[@]}" || exit 1
case "$serial" in
  emulator-*) ;;
  *) fail "Only the emulator: a real phone can show where you are." ;;
esac
echo "$serial ($AVD)"

step "App"
ANDROID_SERIAL="$serial" bash apps/mobile/scripts/dev-build.sh "$AVD" --log "$LOG_DIR/build.log" ||
  fail "The app could not be built. See $LOG_DIR/build.log"

if [ -n "${CI:-}" ]; then
  (cd apps/mobile/android && ./gradlew --stop >/dev/null 2>&1) || true
fi

if device shell pm path "$STORE_PACKAGE" >/dev/null 2>&1; then
  echo "Removing $STORE_PACKAGE from the emulator: it answers the same link and stops the flows with a chooser."
  device uninstall "$STORE_PACKAGE" >/dev/null
fi

if [ "$reset" = 1 ]; then
  device shell pm clear "$PACKAGE" >/dev/null
fi
device reverse "tcp:$METRO_PORT" "tcp:$METRO_PORT" >/dev/null
device reverse "tcp:$SUPABASE_PORT" "tcp:$SUPABASE_PORT" >/dev/null
for permission in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS; do
  device shell pm grant "$PACKAGE" "android.permission.$permission" 2>/dev/null || true
done

start_gps_loop() {
  (
    while true; do
      set_demo_location "$serial"
      device reverse "tcp:$METRO_PORT" "tcp:$METRO_PORT" >/dev/null 2>&1 || true
      device reverse "tcp:$SUPABASE_PORT" "tcp:$SUPABASE_PORT" >/dev/null 2>&1 || true
      sleep 3
    done
  ) &
  gps_pid=$!
}
start_gps_loop

metro_running() { curl -fs "http://localhost:$METRO_PORT/status" 2>/dev/null | grep running >/dev/null; }

start_metro() {
  anon_key="$(supabase_key)"
  [ -n "$anon_key" ] || fail "No publishable key found in supabase status."
  (
    cd apps/mobile
    EXPO_PUBLIC_APP_ENV=local EXPO_PUBLIC_SUPABASE_URL="$SUPABASE_URL" EXPO_PUBLIC_SUPABASE_ANON_KEY="$anon_key" \
      EXPO_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA EXPO_PUBLIC_PICTURE_RUN="${anchor:+1}" \
      exec setsid npx expo start --dev-client --port "$METRO_PORT"
  ) >>"$LOG_DIR/metro.log" 2>&1 &
  metro_pid=$!
  deadline=$((SECONDS + 120))
  until metro_running; do
    kill -0 "$metro_pid" 2>/dev/null || fail "Metro stopped. See $LOG_DIR/metro.log"
    [ "$SECONDS" -lt "$deadline" ] || fail "Metro did not answer in 2 minutes. See $LOG_DIR/metro.log"
    sleep 1
  done
}

step "Metro"
if ! metro_running; then
  : >"$LOG_DIR/metro.log"
  start_metro
  echo "Started Metro against local Supabase."
  if [ -n "${CI:-}" ]; then
    echo "Warming the bundle."
    curl -sS -m 600 -o /dev/null "http://localhost:$METRO_PORT/.expo/.virtual-metro-entry.bundle?platform=android&dev=true&hot=false&lazy=true" ||
      echo "The bundle did not warm up; the flows go on."
  fi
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

prepare_device() {
  mapfile -t mobilecli < <(device shell ps -A -o PID,ARGS | awk '/mobilecli\.DeviceServer/ {print $1}')
  if [ "${#mobilecli[@]}" -gt 0 ]; then
    device shell kill "${mobilecli[@]}"
    echo "Stopped the mobile-mcp server on the emulator: it holds the screen and Maestro's driver cannot start."
  fi
  for scale in window_animation_scale transition_animation_scale animator_duration_scale; do
    device shell settings put global "$scale" 0
  done
  if [ "$theme" = dark ]; then
    device shell cmd uimode night yes >/dev/null
  else
    device shell cmd uimode night no >/dev/null
  fi
  device shell settings put global sysui_demo_allowed 1
  demo enter
  demo clock -e hhmm 1200
  demo battery -e level 100 -e plugged false
  demo network -e wifi hide
  demo network -e mobile hide
  demo notifications -e visible false
}

step "Maestro"
prepare_device
recover_device() {
  echo "The Maestro driver did not start. Restarting the device and trying the flow once more."
  if [ -n "$emulator_pid" ]; then
    device emu kill >/dev/null 2>&1 || true
    kill "$emulator_pid" 2>/dev/null || true
    deadline=$((SECONDS + 60))
    while [ -n "$(emulator_serial)" ] && [ "$SECONDS" -lt "$deadline" ]; do
      sleep 1
    done
    [ -z "$gps_pid" ] || kill "$gps_pid" 2>/dev/null || true
    start_emulator "${emulator_args[@]}" || fail "The emulator did not come back. See $LOG_DIR/emulator.log"
    device reverse "tcp:$METRO_PORT" "tcp:$METRO_PORT" >/dev/null
    device reverse "tcp:$SUPABASE_PORT" "tcp:$SUPABASE_PORT" >/dev/null
    for permission in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS; do
      device shell pm grant "$PACKAGE" "android.permission.$permission" 2>/dev/null || true
    done
    start_gps_loop
    prepare_device
  else
    adb kill-server >/dev/null 2>&1 || true
    adb start-server >/dev/null 2>&1 || true
    for driver in dev.mobile.maestro dev.mobile.maestro.test "$PACKAGE"; do
      device shell am force-stop "$driver" >/dev/null 2>&1 || true
    done
  fi
}

start_clock_pin() {
  [ -n "$anchor" ] || return 0
  set_device_clock "$(date -u -d "$anchor" +%s)" "$clock_zone"
  (
    while true; do
      set_device_clock "$(date -u -d "$anchor" +%s)" "$clock_zone" >/dev/null 2>&1 || true
    done
  ) &
  clock_pid=$!
}
start_clock_pin

if [ "${#flows[@]}" -eq 0 ]; then
  flows=(.maestro)
fi
if [ "${flows[*]}" = ".maestro" ]; then
  flows=(.maestro/flows/*.yaml)
fi
if [ -n "$pictures" ]; then
  rm -rf "$pictures"
  mkdir -p "$pictures"
fi
attempts=1
[ -z "${CI:-}" ] || attempts=2
restarted=0
failed=0
for flow in "${flows[@]}"; do
  name="$(basename "$flow" .yaml)"
  if ! metro_running; then
    [ "$restarted" = 0 ] || fail "Metro stopped again before $name. See $LOG_DIR/metro.log"
    [ -z "$metro_pid" ] || kill -- "-$metro_pid" 2>/dev/null || true
    echo "Metro stopped before $name. Starting it again."
    start_metro
    restarted=1
  fi
  output=()
  [ -z "$pictures" ] || output=(--test-output-dir "$pictures/$name" -e PICTURE_STAMP=bild)
  attempt=0
  recovered=0
  while [ "$attempt" -lt "$attempts" ]; do
    attempt=$((attempt + 1))
    maestro --device "$serial" test --format junit --output "$LOG_DIR/report-$name.xml" --debug-output "$LOG_DIR/maestro-$name" "${output[@]}" "$flow" > >(tee "$LOG_DIR/maestro-$name.out") 2>&1 &
    maestro_pid=$!
    if wait "$maestro_pid"; then
      echo "PASS $name"
      break
    fi
    sleep 1
    echo "FAIL $name (attempt $attempt)"
    if [ "$recovered" = 0 ] && maestro_driver_failed "$LOG_DIR/maestro-$name.out"; then
      recovered=1
      attempt=$((attempt - 1))
      recover_device
      continue
    fi
    [ "$attempt" != "$attempts" ] || failed=$((failed + 1))
  done
done
echo "$failed of ${#flows[@]} flows failed."
[ "$failed" = 0 ]
