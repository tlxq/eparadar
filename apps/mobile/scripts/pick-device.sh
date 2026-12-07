#!/usr/bin/env bash
set -euo pipefail

wanted="${1:-}"

mapfile -t found < <(
  adb devices -l | awk 'NR > 1 && $2 == "device" && $1 !~ /\._adb-tls-connect\._tcp$/ {
    model = ""
    for (i = 3; i <= NF; i++) if ($i ~ /^model:/) model = substr($i, 7)
    print $1, model
  }' | grep -i -- "$wanted" || true
)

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
