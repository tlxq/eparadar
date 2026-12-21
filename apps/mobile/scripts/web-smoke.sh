#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../../.."

# shellcheck source=/dev/null
. tools/lib/stack.sh

usage() {
  cat <<'EOF'
Usage: mise run e2e:web

Builds the web app (app.eparadar.se) against the local demo data and runs apps/mobile/scripts/web-smoke.mjs
on it in Chromium: sign in, Profil, Flöde, Häng with Jag vill med, a profile with block and report, Inställningar, a screen file gone after a deploy, Dela plats seen by a friend, export, a screen only in the app, a car page, and a
throwaway account that opens the delete page signed out, signs in, comes back to it and deletes itself, and
a new account that signs up with the mailed code.
Starts Supabase if it is down. GitHub runs it with the Maestro flows in .github/workflows/e2e.yml. SMOKE_SHOTS=<dir> saves a picture of each page when a check fails.
EOF
}

case "${1:-}" in
  -h | --help)
    usage
    exit 0
    ;;
esac

if ! supabase_up; then
  start_supabase app
  wait_supabase
fi

if [ -n "${CI:-}" ]; then
  npx playwright-core install --with-deps chromium
else
  npx playwright-core install chromium >/dev/null
fi

dist=$(mktemp -d)
trap 'rm -rf "$dist"' EXIT

(
  cd apps/mobile
  EXPO_NO_DOTENV=1 \
    EXPO_PUBLIC_APP_ENV=local \
    EXPO_PUBLIC_SUPABASE_URL="$SUPABASE_URL" \
    EXPO_PUBLIC_SUPABASE_KEY="$(supabase_key)" \
    npx expo export --platform web --clear --output-dir "$dist"
)

service_key=$(supabase --workdir "$STACK_ROOT" status -o env 2>/dev/null |
  sed -n 's/^SERVICE_ROLE_KEY="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p')

node apps/mobile/scripts/web-smoke.mjs "$dist" "$SUPABASE_URL" "$service_key" "$MAILPIT_URL"
