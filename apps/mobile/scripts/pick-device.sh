#!/usr/bin/env bash
set -euo pipefail

wanted="${1:-}"

mapfile -t listed < <(
  adb devices -l | awk 'NR > 1 && $2 == "device" && $1 !~ /\._adb-tls-connect\._tcp$/ {
    model = ""
    usb = 0
    for (i = 3; i <= NF; i++) {
      if ($i ~ /^model:/) model = substr($i, 7)
      if ($i ~ /^usb:/) usb = 1
    }
    print usb, $1, model
  }' | sort -k1,1nr -s | grep -i -- "$wanted" || true
)

if [ -z "$wanted" ] && [ -n "${ANDROID_SERIAL:-}" ]; then
  for entry in "${listed[@]}"; do
    read -r _ serial model <<<"$entry"
    if [ "$serial" = "$ANDROID_SERIAL" ]; then
      echo "$serial $model"
      exit 0
    fi
  done
  echo "ANDROID_SERIAL is $ANDROID_SERIAL, but no such phone is connected." >&2
  exit 1
fi

found=()
seen=" "
for entry in "${listed[@]}"; do
  read -r _ serial model <<<"$entry"
  kind="$(adb -s "$serial" shell getprop ro.build.characteristics 2>/dev/null | tr -d "\r" || true)"
  if [ -z "$wanted" ] && [[ ",$kind," == *,tv,* ]]; then
    echo "Skipping $model ($serial): it is a TV." >&2
    continue
  fi
  hardware="$(adb -s "$serial" shell getprop ro.serialno 2>/dev/null | tr -d "\r" || true)"
  hardware="${hardware:-$serial}"
  case "$seen" in
    *" $hardware "*) continue ;;
  esac
  seen+="$hardware "
  found+=("$serial $model")
done

if [ -z "$wanted" ] && [ "${#found[@]}" -gt 1 ]; then
  phones=()
  for entry in "${found[@]}"; do
    case "$entry" in
      emulator-*) ;;
      *) phones+=("$entry") ;;
    esac
  done
  if [ "${#phones[@]}" -gt 0 ] && [ "${#phones[@]}" -lt "${#found[@]}" ]; then
    echo "Skipping the emulator: a phone is connected." >&2
    found=("${phones[@]}")
  fi
fi

if [ "${#found[@]}" -gt 1 ]; then
  if [ ! -t 0 ] || [ ! -t 2 ]; then
    echo "More than one phone is connected:" >&2
    printf '  %s\n' "${found[@]}" >&2
    echo "Pick one with: mise run phone -- --device <model>" >&2
    exit 1
  fi
  echo "More than one phone is connected, pick one:" >&2
  PS3="Number: "
  select choice in "${found[@]}"; do
    [ -n "$choice" ] && break
  done
  found=("$choice")
fi

[ "${#found[@]}" -eq 0 ] || echo "${found[0]}"
