#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../../.."

STORE="${XDG_DATA_HOME:-$HOME/.local/share}/eparadar/pictures"
branch="$(git rev-parse --abbrev-ref HEAD)"
slug="$(printf '%s' "$branch" | tr -c 'A-Za-z0-9._-' '-')"

usage() {
  cat <<'EOF'
Usage: mise run pictures [-- --theme dark|light] [-- --out DIR] [-- flow.yaml ...]
       pictures.sh --compare BEFORE AFTER [--before-label TEXT] [--after-label TEXT]

Runs the Maestro flows with pictures, in dark and then light mode (<screen>-light.png), into
~/.local/share/eparadar/pictures/<branch>/ or --out DIR. --theme runs one mode only. Other arguments go
to e2e.sh. A failed flow keeps the pictures taken and ends the run with exit 1. Pictures of branches
that no longer exist are removed.

--compare writes AFTER/index.html, a before/after page of every screen in the two folders.

The e2e workflow in GitHub takes the pictures of record and builds the page against master (see
docs/development.md). This script is for writing a flow or chasing a failure on the desk.
EOF
}

command -v magick >/dev/null || magick() { convert "$@"; }

compare() {
  local base="$1" here="$2" against="$3" label="$4" page="$2/index.html"
  local rows="" changed=0 count name before after fraction percent before_cell status tone names=""
  count="$(find "$here" -maxdepth 1 -name '*.png' | wc -l)"
  [ "$count" -gt 0 ] || {
    echo "There are no pictures in $here." >&2
    exit 1
  }
  for after in "$here"/*.png; do
    name="$(basename "$after" .png)"
    before="$base/$name.png"
    magick "$after" -resize 360x -quality 75 "$here/$name-after.jpg"
    if [ -f "$before" ]; then
      fraction="$(magick "$before" "$after" -resize 270x -compose difference -composite -colorspace gray -threshold 3% -format '%[fx:mean]' info: 2>/dev/null || echo 1)"
      percent="$(awk -v f="$fraction" 'BEGIN { printf "%.2f", f * 100 }')"
      magick "$before" -resize 360x -quality 75 "$here/$name-before.jpg"
      before_cell="<img src=\"$name-before.jpg\" alt=\"$name before\">"
      if awk -v p="$percent" 'BEGIN { exit !(p >= 0.1) }'; then
        status="Changed $percent %"
        tone="changed"
        changed=$((changed + 1))
        names+=" $name"
      else
        status="Same"
        tone="same"
      fi
    else
      before_cell="<div class=\"empty\">New screen</div>"
      status="New"
      tone="changed"
      changed=$((changed + 1))
      names+=" $name"
    fi
    rows+="<section class=\"$tone\"><h2>$name <span>$status</span></h2><div class=\"pair\"><figure>$before_cell<figcaption>$against</figcaption></figure><figure><img src=\"$name-after.jpg\" alt=\"$name after\"><figcaption>$label</figcaption></figure></div></section>"
  done

  for before in "$base"/*.png; do
    [ -f "$before" ] || continue
    name="$(basename "$before" .png)"
    [ -f "$here/$name.png" ] && continue
    rows+="<section class=\"changed\"><h2>$name <span>Missing</span></h2><p>The screen was in $against but not in this run.</p></section>"
    changed=$((changed + 1))
    names+=" $name"
  done

  cat >"$page" <<EOF
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Picture check $label</title>
<style>
:root { --bg: #0f1422; --card: #171b23; --line: #2a3142; --fg: #e9edf6; --muted: #9aa5bd; --warn: #f0bb55; --ok: #5fd197; color-scheme: dark; }
body { margin: 0; background: var(--bg); color: var(--fg); font: 15px/1.5 Inter, system-ui, sans-serif; }
main { max-width: 860px; margin: 0 auto; padding: 24px 16px 64px; display: grid; gap: 20px; }
h1 { margin: 0; font-size: 26px; }
p { margin: 0; color: var(--muted); }
section { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 16px; display: grid; gap: 12px; }
section.same { opacity: 0.6; }
h2 { margin: 0; font-size: 17px; display: flex; gap: 10px; align-items: baseline; }
h2 span { font-size: 13px; font-weight: 700; color: var(--ok); }
.changed h2 span { color: var(--warn); }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
figure { margin: 0; display: grid; gap: 6px; }
img { width: 100%; border-radius: 10px; border: 1px solid var(--line); }
figcaption { font-size: 12px; color: var(--muted); }
.empty { aspect-ratio: 1080 / 2340; border: 1px dashed var(--line); border-radius: 10px; display: grid; place-items: center; color: var(--muted); }
</style>
<main>
<h1>Picture check: $label</h1>
<p>$changed of $count screens differ from $against. Changed first, same at the bottom. The clock is held and animations are off, so a screen that differs comes from the change.</p>
$rows
</main>
</html>
EOF

  python3 -I - "$page" <<'PY'
import re, sys
path = sys.argv[1]
html = open(path, encoding="utf-8").read()
blocks = re.findall(r'<section class="(?:changed|same)">.*?</section>', html, flags=re.S)
ordered = [b for b in blocks if b.startswith('<section class="changed"')] + [b for b in blocks if b.startswith('<section class="same"')]
start = html.index(blocks[0])
end = html.index(blocks[-1]) + len(blocks[-1])
open(path, "w", encoding="utf-8").write(html[:start] + "".join(ordered) + html[end:])
PY

  echo "$changed of $count screens differ from $against."
  [ "$changed" -eq 0 ] || echo "Differ:$names"
  echo "Page: $page"
}

if [ "${1:-}" = --compare ]; then
  [ $# -ge 3 ] || {
    usage >&2
    exit 1
  }
  base="$2"
  here="$3"
  against="the baseline"
  label="this run"
  shift 3
  while [ $# -gt 0 ]; do
    case "$1" in
      --before-label)
        against="$2"
        shift
        ;;
      --after-label)
        label="$2"
        shift
        ;;
      *)
        usage >&2
        exit 1
        ;;
    esac
    shift
  done
  compare "$base" "$here" "$against" "$label"
  exit 0
fi

e2e_args=()
themes=(dark light)
here=""
while [ $# -gt 0 ]; do
  case "$1" in
    -h | --help)
      usage
      exit 0
      ;;
    --theme)
      themes=("$2")
      shift
      ;;
    --out)
      here="$2"
      shift
      ;;
    *) e2e_args+=("$1") ;;
  esac
  shift
done

if [ -z "$here" ]; then
  here="$STORE/$slug"
  for folder in "$STORE"/*/; do
    [ -d "$folder" ] || continue
    name="$(basename "$folder")"
    name="${name#run-}"
    [ "$name" = web ] || [ "$name" = "$slug" ] && continue
    keep=0
    while read -r local_branch; do
      [ "$(printf '%s' "$local_branch" | tr -c 'A-Za-z0-9._-' '-')" = "$name" ] && keep=1
    done < <(git for-each-ref --format='%(refname:short)' refs/heads)
    [ "$keep" = 1 ] || rm -rf "$folder"
  done
fi

run="$(mktemp -d)"
trap 'rm -rf "$run"' EXIT
failed=0
rm -rf "$here"
mkdir -p "$here"
for theme in "${themes[@]}"; do
  bash apps/mobile/scripts/e2e.sh --pictures "$run/shots" --theme "$theme" "${e2e_args[@]}" || failed=1
  while IFS= read -r -d '' shot; do
    name="$(basename "$shot" .png)"
    [ "$theme" = dark ] || name="$name-light"
    cp "$shot" "$here/$name.png"
  done < <(find "$run/shots" -path '*takeScreenshot*' -name '*.png' -print0 2>/dev/null)
  rm -rf "$run/shots"
done
git rev-parse HEAD >"$here/commit"
count="$(find "$here" -maxdepth 1 -name '*.png' | wc -l)"
echo "Saved $count pictures in $here."
[ "$count" -gt 0 ] || {
  echo "The flows saved no pictures." >&2
  exit 1
}
[ "$failed" = 0 ] || {
  echo "A flow failed: the pictures it took are kept, see the Maestro output above." >&2
  exit 1
}
