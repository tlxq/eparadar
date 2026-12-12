#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

npx @expo/fingerprint . | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).hash))'
