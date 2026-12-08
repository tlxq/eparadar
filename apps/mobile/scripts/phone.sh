#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

# shellcheck source=/dev/null
. scripts/emulator.sh

PACKAGE="com.tlxq.eparadar.dev"
PHONE_HOST="${PHONE_HOST:-}"
METRO_PORT=8081
SUPABASE_PORT=54321

build=()
port=""
wanted=""
app_env="local"
dev=0
while [ $# -gt 0 ]; do
  case "$1" in
    --build) build=(--build) ;;
    --dev) dev=1 ;;
    --device)
      wanted="${2:-}"
      shift
      ;;
    --env)
      app_env="${2:-}"
      shift
      ;;
    [0-9]*) port="$1" ;;
    *)
      echo "Usage: mise run phone -- [--build] [--device <model>] [--env local|production] [<port>]" >&2
      exit 1
      ;;
  esac
  shift
done

case "$app_env" in
  local) ;;
  production) eas_env="production" ;;
  *)
    echo "Unknown environment \"$app_env\". Pick local or production." >&2
    exit 1
    ;;
esac

while IFS=$'\t' read -r _ type addr; do
  if [ "$type" = "_adb-tls-connect._tcp" ]; then
    adb connect "$addr" >/dev/null 2>&1 || true
  fi
done < <(adb mdns services | tail -n +2)

if [ -z "$(adb devices | awk 'NR > 1 && $2 == "device"')" ] && [ -n "$port" ] && [ -n "$PHONE_HOST" ]; then
  phone_ip="$(tailscale ip -4 "$PHONE_HOST" 2>/dev/null || true)"
  if [ -n "$phone_ip" ]; then
    adb connect "$phone_ip:$port" >/dev/null || true
  fi
fi

picked="$(bash scripts/pick-device.sh "$wanted")"
if [ -z "$picked" ] && [ -z "$wanted" ] && [ "$dev" = 0 ]; then
  echo "No phone found: starting the emulator $AVD."
  start_emulator || exit 1
  picked="$(bash scripts/pick-device.sh "$wanted")"
fi
if [ -z "$picked" ] && [ "$dev" = 1 ]; then
  echo "No phone found: Metro starts anyway. Run mise run phone once the phone is on."
elif [ -z "$picked" ]; then
  echo "No phone found${wanted:+ matching \"$wanted\"}." >&2
  echo "Turn on Wireless debugging on the phone (first time: mise exec -- adb pair <ip>:<port>), or run: mise run phone -- <port>" >&2
  exit 1
fi

host="localhost"
serial=""
if [ -n "$picked" ]; then
  read -r serial model <<<"$picked"
  export ANDROID_SERIAL="$serial"
  case "$serial" in
    emulator-*)
      model="$(adb emu avd name | head -n 1 | tr -d '\r')"
      set_demo_location "$serial"
      ;;
  esac
  echo "Phone: $model ($serial)"

  bash scripts/dev-build.sh "$model" "${build[@]}"

  if ! adb reverse "tcp:$METRO_PORT" "tcp:$METRO_PORT" >/dev/null 2>&1; then
    host="$(tailscale ip -4 | head -n 1)"
  fi
fi
metro_url="http://$host:$METRO_PORT"

started_supabase=0
opener=""
cleanup() {
  [ -z "$opener" ] || kill "$opener" 2>/dev/null || true
  [ "$started_supabase" = 0 ] || supabase --workdir ../.. stop >/dev/null 2>&1 || true
}
trap cleanup EXIT
trap 'exit 130' INT TERM HUP

export EXPO_PUBLIC_APP_ENV="$app_env"
if [ "$app_env" = local ]; then
  if [ "$dev" = 1 ]; then
    echo "Waiting for the local Supabase..."
    ../../tools/wait-supabase
  elif ! curl -fs -o /dev/null "http://127.0.0.1:$SUPABASE_PORT/auth/v1/health"; then
    echo "Starting the local Supabase. It stops again when Metro ends."
    started_supabase=1
    ../../tools/ensure-env
    supabase --workdir ../.. start >/dev/null
  fi
  supabase_host="$host"
  if [ -n "$serial" ] && [ "$host" = localhost ]; then
    adb reverse "tcp:$SUPABASE_PORT" "tcp:$SUPABASE_PORT" >/dev/null
    supabase_host="127.0.0.1"
  fi
  EXPO_PUBLIC_SUPABASE_ANON_KEY="$(supabase --workdir ../.. status -o env 2>/dev/null | sed -n 's/^PUBLISHABLE_KEY="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p' || true)"
  if [ -z "$EXPO_PUBLIC_SUPABASE_ANON_KEY" ]; then
    echo "No publishable key in supabase status." >&2
    exit 1
  fi
  export EXPO_PUBLIC_SUPABASE_URL="http://$supabase_host:$SUPABASE_PORT"
  export EXPO_PUBLIC_SUPABASE_ANON_KEY
  export EXPO_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA
else
  export EXPO_PUBLIC_SUPABASE_URL="" EXPO_PUBLIC_SUPABASE_ANON_KEY=""
fi

metro_running() {
  curl -fs "http://localhost:$METRO_PORT/status" 2>/dev/null | grep running >/dev/null
}

open_app() {
  [ -n "$serial" ] || return 0
  until metro_running; do
    sleep 1
  done
  encoded="$(node -e 'console.log(encodeURIComponent(process.argv[1]))' "$metro_url")"
  adb shell am start -a android.intent.action.VIEW \
    -d "exp+eparadar://expo-development-client/?url=$encoded" "$PACKAGE" >/dev/null
  echo "Opened the app on $model against $metro_url"
}

metro_env() {
  local pid
  pid="$(ss -ltnpH "sport = :$METRO_PORT" 2>/dev/null | grep -o 'pid=[0-9]*' | head -n 1 | cut -d= -f2 || true)"
  [ -n "$pid" ] || return 0
  tr '\0' '\n' <"/proc/$pid/environ" 2>/dev/null | sed -n 's/^EXPO_PUBLIC_APP_ENV=//p' || true
}

if metro_running; then
  running_env="$(metro_env)"
  if [ "$running_env" != "$app_env" ]; then
    echo "Metro already runs against ${running_env:-an unknown environment}, not $app_env. Stop it and run again." >&2
    exit 1
  fi
  open_app
  echo "Metro already runs against $app_env, using it."
  exit 0
fi

open_app &
opener=$!

if [ "$app_env" = local ]; then
  npx expo start --dev-client --port "$METRO_PORT"
else
  npx eas env:exec "$eas_env" --non-interactive "npx expo start --dev-client --port $METRO_PORT"
fi
