#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

PACKAGE="com.tlxq.eparadar.dev"
PHONE_HOST="${PHONE_HOST:-}"
METRO_PORT=8081
SUPABASE_PORT=54321

force_build=0
port=""
wanted=""
app_env="local"
while [ $# -gt 0 ]; do
  case "$1" in
    --build) force_build=1 ;;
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
      echo "Användning: npm run phone [-- --build] [-- --device <modell>] [-- --env local|staging|production] [-- <port>]" >&2
      exit 1
      ;;
  esac
  shift
done

case "$app_env" in
  local) ;;
  staging) eas_env="preview" ;;
  production) eas_env="production" ;;
  *)
    echo "Okänd miljö \"$app_env\". Välj local, staging eller production." >&2
    exit 1
    ;;
esac

devices() {
  adb devices -l | awk 'NR > 1 && $2 == "device" && $1 !~ /\._adb-tls-connect\._tcp$/ {
    model = ""
    for (i = 3; i <= NF; i++) if ($i ~ /^model:/) model = substr($i, 7)
    print $1, model
  }'
}

while IFS=$'\t' read -r _ type addr; do
  if [ "$type" = "_adb-tls-connect._tcp" ]; then
    adb connect "$addr" >/dev/null 2>&1 || true
  fi
done < <(adb mdns services | tail -n +2)

if [ -z "$(devices)" ] && [ -n "$port" ] && [ -n "$PHONE_HOST" ]; then
  phone_ip="$(tailscale ip -4 "$PHONE_HOST" 2>/dev/null || true)"
  if [ -n "$phone_ip" ]; then
    adb connect "$phone_ip:$port" >/dev/null || true
  fi
fi

mapfile -t found < <(devices | grep -i -- "$wanted" || true)
if [ "${#found[@]}" -eq 0 ]; then
  echo "Hittar ingen telefon${wanted:+ som matchar \"$wanted\"}." >&2
  echo "Slå på Trådlös felsökning på telefonen, eller kör: npm run phone -- <port>" >&2
  exit 1
fi

if [ "${#found[@]}" -gt 1 ]; then
  echo "Flera telefoner hittades, välj en:"
  PS3="Nummer: "
  select choice in "${found[@]}"; do
    [ -n "$choice" ] && break
  done
  found=("$choice")
fi

read -r serial model <<<"${found[0]}"
export ANDROID_SERIAL="$serial"
echo "Telefon: $model ($serial)"

device_id="$(adb shell getprop ro.serialno | tr -d '\r')"
stamp=".expo/last-install-fingerprint-${device_id:-$model}"

fingerprint="$(npx @expo/fingerprint . | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).hash))')"
installed="$(adb shell pm path "$PACKAGE" 2>/dev/null || true)"
previous="$(cat "$stamp" 2>/dev/null || true)"

native_inputs() {
  for f in app.json app.config.ts app.config.js google-services.json package.json; do
    [ -f "$f" ] && sha256sum "$f"
  done
  find assets -type f -print0 | sort -z | xargs -0 -r sha256sum
}

native_hash="$(native_inputs | sha256sum | cut -d' ' -f1)"
prebuild_stamp="android/.prebuild-stamp"
prebuild_previous="$(cat "$prebuild_stamp" 2>/dev/null || true)"
need_prebuild=0
if [ ! -d android ] || [ "$native_hash" != "$prebuild_previous" ]; then
  need_prebuild=1
fi

if [ "$force_build" = 1 ] || [ "$need_prebuild" = 1 ] || [ -z "$installed" ] || [ "$fingerprint" != "$previous" ]; then
  if [ "$need_prebuild" = 1 ]; then
    echo "Native-konfigen har ändrats, genererar android-mappen..."
    npx expo prebuild --platform android --no-install --clean
    echo "$native_hash" >"$prebuild_stamp"
  fi
  echo "Native-delar har ändrats, bygger appen..."
  npx expo run:android --no-bundler --device "$model"
  mkdir -p "$(dirname "$stamp")"
  echo "$fingerprint" >"$stamp"
else
  echo "Inga native-ändringar, hoppar över bygget."
fi

if adb reverse "tcp:$METRO_PORT" "tcp:$METRO_PORT" >/dev/null 2>&1; then
  host="localhost"
else
  host="$(tailscale ip -4 | head -n 1)"
fi
metro_url="http://$host:$METRO_PORT"

export EXPO_PUBLIC_APP_ENV="$app_env"
if [ "$app_env" = local ]; then
  if ! curl -fs -o /dev/null "http://127.0.0.1:$SUPABASE_PORT/auth/v1/health"; then
    echo "Startar lokala Supabase..."
    supabase --workdir ../.. start >/dev/null
  fi
  supabase_host="$host"
  if [ "$host" = localhost ]; then
    adb reverse "tcp:$SUPABASE_PORT" "tcp:$SUPABASE_PORT" >/dev/null
    supabase_host="127.0.0.1"
  fi
  EXPO_PUBLIC_SUPABASE_ANON_KEY="$(supabase --workdir ../.. status -o env 2>/dev/null | sed -n 's/^ANON_KEY="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p' || true)"
  if [ -z "$EXPO_PUBLIC_SUPABASE_ANON_KEY" ]; then
    echo "Hittade ingen anon-nyckel i supabase status." >&2
    exit 1
  fi
  export EXPO_PUBLIC_SUPABASE_URL="http://$supabase_host:$SUPABASE_PORT"
  export EXPO_PUBLIC_SUPABASE_ANON_KEY
else
  export EXPO_PUBLIC_SUPABASE_URL="" EXPO_PUBLIC_SUPABASE_ANON_KEY=""
fi

metro_running() {
  curl -fs "http://localhost:$METRO_PORT/status" 2>/dev/null | grep -q running
}

open_app() {
  until metro_running; do
    sleep 1
  done
  encoded="$(node -e 'console.log(encodeURIComponent(process.argv[1]))' "$metro_url")"
  adb shell am start -a android.intent.action.VIEW \
    -d "exp+eparadar://expo-development-client/?url=$encoded" "$PACKAGE" >/dev/null
  echo "Öppnade appen på $model mot $metro_url"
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
    echo "Metro körs redan mot ${running_env:-en okänd miljö}, inte $app_env. Stoppa den och kör igen." >&2
    exit 1
  fi
  open_app
  echo "Metro körs redan mot $app_env, använder den."
  exit 0
fi

open_app &

if [ "$app_env" = local ]; then
  exec npx expo start --dev-client --port "$METRO_PORT"
fi
exec npx eas env:exec "$eas_env" --non-interactive "npx expo start --dev-client --port $METRO_PORT"
