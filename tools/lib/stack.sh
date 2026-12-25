#!/usr/bin/env bash
# shellcheck disable=SC2034

STACK_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
AVD="eparadar_play"
DEMO_LON="18.0450"
DEMO_LAT="59.3150"
SUPABASE_PORT=54321
SUPABASE_URL="http://127.0.0.1:$SUPABASE_PORT"
MAILPIT_URL="http://127.0.0.1:54324"
export ANDROID_AVD_HOME="${ANDROID_AVD_HOME:-$HOME/.config/.android/avd}"
LOG_DIR="${E2E_LOG_DIR:-${TMPDIR:-/tmp}/eparadar-e2e}"

stack_project() {
  awk -F'"' '/^\[/ { exit } /^project_id = / { print $2; exit }' "$STACK_ROOT/supabase/config.toml"
}

port_pid() {
  ss -ltnpH "sport = :$1" 2>/dev/null | grep -o 'pid=[0-9]*' | head -n 1 | cut -d= -f2 || true
}

pid_dir() {
  readlink "/proc/$1/cwd" 2>/dev/null || true
}

metro_serves_dir() {
  local running
  running="$(pid_dir "$(port_pid "$1")")"
  [ "$running" = "$2" ] && return 0
  echo "Metro on port $1 serves ${running:-an unknown folder}, not $2. Stop it, or run with METRO_PORT set to a free port." >&2
  return 1
}

supabase_up() {
  curl -fs -o /dev/null --max-time 2 "$SUPABASE_URL/auth/v1/health"
}

wait_supabase() {
  local deadline=$((SECONDS + ${1:-600}))
  until supabase_up; do
    if [ "$SECONDS" -ge "$deadline" ]; then
      echo "Local Supabase did not answer in time." >&2
      return 1
    fi
    sleep 2
  done
}

functions_up() {
  [ "$(curl -s -o /dev/null -w '%{http_code}' -X OPTIONS "$SUPABASE_URL/functions/v1/check-sign-up-age")" -lt 500 ]
}

reserve_supabase_ports() {
  [ -n "${GITHUB_ACTIONS:-}" ] || return 0
  sudo -n sysctl -qw net.ipv4.ip_local_reserved_ports=54320-54329
}

start_supabase() {
  local skip=()
  reserve_supabase_ports
  if [ -n "${CI:-}" ]; then
    case "${1:-app}" in
      db) skip=(-x "studio,imgproxy,logflare,vector,edge-runtime,mailpit,realtime,postgres-meta,supavisor") ;;
      *) skip=(-x "studio,imgproxy,logflare,vector,postgres-meta,supavisor") ;;
    esac
  fi
  supabase --workdir "$STACK_ROOT" stop >/dev/null 2>&1 || true
  supabase --workdir "$STACK_ROOT" start "${skip[@]}" && return
  if [ -n "${GITHUB_ACTIONS:-}" ]; then
    echo "Who holds Supabase's ports:"
    sudo -n ss -Htanp '( sport >= :54320 and sport <= :54329 )' || true
  fi
  return 1
}

stop_supabase() {
  supabase --workdir "$STACK_ROOT" stop >/dev/null 2>&1 || true
}

names_hosted_project() {
  grep -aqE '[a-z0-9]{20}\.supabase\.co' "$1"
}

supabase_key() {
  supabase --workdir "$STACK_ROOT" status -o env 2>/dev/null |
    sed -n 's/^PUBLISHABLE_KEY="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p' || true
}

emulator_serial() {
  command -v adb >/dev/null || return 0
  local found
  for found in $(adb devices 2>/dev/null | awk '$1 ~ /^emulator-[0-9]+$/ && $2 == "device" { print $1 }'); do
    if adb -s "$found" emu avd name 2>/dev/null | head -n 1 | tr -d '\r' | grep -x "$AVD" >/dev/null; then
      echo "$found"
      return 0
    fi
  done
  return 0
}

set_demo_location() {
  adb -s "$1" emu geo fix "$DEMO_LON" "$DEMO_LAT" >/dev/null 2>&1 || true
}

maestro_driver_failed() {
  grep -Eqi 'driver did not start up in time|UNAVAILABLE: io exception|Failed to connect to /127\.0\.0\.1:7001|DEADLINE_EXCEEDED' "$1" 2>/dev/null
}

emulator_alive() {
  kill -0 "$emulator_pid" 2>/dev/null && return 0
  echo "The emulator stopped while starting. Last lines of $LOG_DIR/emulator.log:" >&2
  tail -n 5 "$LOG_DIR/emulator.log" >&2
  return 1
}

start_emulator() {
  local deadline
  serial="$(emulator_serial)"
  if [ -n "$serial" ]; then
    return 0
  fi
  if [ ! -d "$ANDROID_AVD_HOME/$AVD.avd" ]; then
    echo "The emulator $AVD does not exist. Run: mise run e2e -- --setup" >&2
    return 1
  fi
  case " $* " in
    *" -no-window "*) ;;
    *)
      if [ -z "${DISPLAY:-}" ]; then
        echo "No display (DISPLAY is empty), so the emulator window cannot open. Run this from a desktop terminal." >&2
        return 1
      fi
      ;;
  esac
  mkdir -p "$LOG_DIR"
  setsid emulator -avd "$AVD" -no-snapshot-save -no-audio -no-boot-anim "$@" >"$LOG_DIR/emulator.log" 2>&1 &
  emulator_pid=$!
  export emulator_pid
  deadline=$((SECONDS + 180))
  until serial="$(emulator_serial)" && [ -n "$serial" ]; do
    emulator_alive || return 1
    if [ "$SECONDS" -ge "$deadline" ]; then
      echo "The emulator did not start in 3 minutes. See $LOG_DIR/emulator.log" >&2
      return 1
    fi
    sleep 2
  done
  until [ "$(adb -s "$serial" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; do
    emulator_alive || return 1
    if [ "$SECONDS" -ge "$deadline" ]; then
      echo "The emulator was not ready in 3 minutes." >&2
      return 1
    fi
    sleep 2
  done
  set_demo_location "$serial"
}
