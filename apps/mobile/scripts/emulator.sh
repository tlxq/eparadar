#!/usr/bin/env bash

AVD="eparadar_play"
DEMO_LON="18.0450"
DEMO_LAT="59.3150"
export ANDROID_AVD_HOME="${ANDROID_AVD_HOME:-$HOME/.config/.android/avd}"
LOG_DIR="${E2E_LOG_DIR:-${TMPDIR:-/tmp}/eparadar-e2e}"
mkdir -p "$LOG_DIR"

our_emulator() {
  local found
  for found in $(adb devices | awk '$1 ~ /^emulator-[0-9]+$/ && $2 == "device" { print $1 }'); do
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

emulator_alive() {
  kill -0 "$emulator_pid" 2>/dev/null && return 0
  echo "The emulator stopped while starting. Last lines of $LOG_DIR/emulator.log:" >&2
  tail -n 5 "$LOG_DIR/emulator.log" >&2
  return 1
}

start_emulator() {
  local deadline
  serial="$(our_emulator)"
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
  setsid emulator -avd "$AVD" -no-snapshot-save -no-audio -no-boot-anim "$@" >"$LOG_DIR/emulator.log" 2>&1 &
  emulator_pid=$!
  export emulator_pid
  deadline=$((SECONDS + 180))
  until serial="$(our_emulator)" && [ -n "$serial" ]; do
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
