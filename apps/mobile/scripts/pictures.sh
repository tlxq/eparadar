#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../../.."

STORE="${XDG_DATA_HOME:-$HOME/.local/share}/eparadar/pictures"
branch="$(git rev-parse --abbrev-ref HEAD)"
slug="$(printf '%s' "$branch" | tr -c 'A-Za-z0-9._-' '-')"
run="$STORE/run-$slug"
here="$STORE/$slug"
base="$STORE/master"
release_base="$STORE/release"
against=master
page="$here/index.html"

usage() {
  cat <<'EOF'
Usage: mise run pictures [-- --no-reset] [-- --baseline] [-- --release]

Runs the Maestro flows with pictures, in dark and then light mode (<screen>-light.png), and compares
each screen with master's latest pictures. A failed flow keeps the pictures taken and ends the run with exit 1. Pictures of branches that no longer exist are removed.
On master the pictures become the new baseline. On a branch it writes a before/after page:
  ~/.local/share/eparadar/pictures/<branch>/index.html
--baseline saves the run as the baseline, for example once a change is approved.
--compare-only rebuilds the page from the latest pictures without running the flows.
A branch is only compared with a baseline shot from the commit it branched off, or from one with the
same app: otherwise every screen differs and the run stops before the flows.
--release on the release PR compares with the last release's pictures instead; on master it also saves
the run as the release pictures.
EOF
}

e2e_args=()
save_base=0
release=0
compare_only=0
failed=0
while [ $# -gt 0 ]; do
  case "$1" in
    -h | --help)
      usage
      exit 0
      ;;
    --baseline) save_base=1 ;;
    --compare-only) compare_only=1 ;;
    --release) release=1 ;;
    *) e2e_args+=("$1") ;;
  esac
  shift
done

for folder in "$STORE"/*/; do
  name="$(basename "$folder")"
  name="${name#run-}"
  [ "$name" = master ] || [ "$name" = release ] || [ "$name" = web ] || [ "$name" = "$slug" ] && continue
  keep=0
  while read -r local_branch; do
    [ "$(printf '%s' "$local_branch" | tr -c 'A-Za-z0-9._-' '-')" = "$name" ] && keep=1
  done < <(git for-each-ref --format='%(refname:short)' refs/heads)
  [ "$keep" = 1 ] || rm -rf "$folder"
done

app_paths=(apps/mobile packages supabase .maestro)
if [ "$release" = 1 ] && [ "$branch" != master ]; then
  [ -d "$release_base" ] || {
    echo "There are no release pictures yet. After the release merge, run mise run pictures -- --release on master." >&2
    exit 1
  }
  base="$release_base"
  against="the last release"
elif [ "$branch" != master ] && [ "$save_base" = 0 ]; then
  [ -d "$base" ] || {
    echo "There are no master pictures to compare with. Run mise run pictures on master first." >&2
    exit 1
  }
  fork="$(git merge-base HEAD master)"
  shot_from="$(cat "$base/commit" 2>/dev/null || true)"
  if [ -z "$shot_from" ] || ! git cat-file -e "$shot_from^{commit}" 2>/dev/null ||
    [ -n "$(git log -1 --format=%h "$shot_from..$fork" -- "${app_paths[@]}")" ]; then
    echo "The master pictures are from ${shot_from:-an unknown commit}, and the app on master has changed since (this branch starts at $(git rev-parse --short "$fork"))." >&2
    echo "Run mise run pictures on master first, then again here." >&2
    exit 1
  fi
  if git merge-base --is-ancestor "$shot_from" master &&
    [ -n "$(git log -1 --format=%h "$fork..$shot_from" -- "${app_paths[@]}")" ]; then
    echo "The master pictures are newer than the commit this branch starts at. Rebase the branch onto master, then run again." >&2
    exit 1
  fi
fi

if [ "$compare_only" = 0 ]; then
  rm -rf "$here"
  mkdir -p "$here"
  for theme in dark light; do
    bash apps/mobile/scripts/e2e.sh --pictures "$run" --theme "$theme" "${e2e_args[@]}" || failed=1
    while IFS= read -r -d '' shot; do
      name="$(basename "$shot" .png)"
      [ "$theme" = dark ] || name="$name-light"
      cp "$shot" "$here/$name.png"
    done < <(find "$run" -path '*takeScreenshot*' -name '*.png' -print0)
    rm -rf "$run"
  done
fi
count="$(find "$here" -maxdepth 1 -name '*.png' | wc -l)"
[ "$count" -gt 0 ] || {
  echo "The flows saved no pictures." >&2
  exit 1
}

if [ "$branch" = master ] || [ "$save_base" = 1 ]; then
  if [ "$here" != "$base" ]; then
    rm -rf "$base"
    cp -R "$here" "$base"
  fi
  git rev-parse HEAD >"$base/commit"
  if [ "$release" = 1 ]; then
    rm -rf "$release_base"
    cp -R "$base" "$release_base"
  fi
  echo "Saved $count pictures as the baseline."
  exit "$failed"
fi

rows=""
changed=0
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
    else
      status="Same"
      tone="same"
    fi
  else
    before_cell="<div class=\"empty\">New screen</div>"
    status="New"
    tone="changed"
    changed=$((changed + 1))
  fi
  rows+="<section class=\"$tone\"><h2>$name <span>$status</span></h2><div class=\"pair\"><figure>$before_cell<figcaption>$against</figcaption></figure><figure><img src=\"$name-after.jpg\" alt=\"$name after\"><figcaption>$branch</figcaption></figure></div></section>"
done

for before in "$base"/*.png; do
  name="$(basename "$before" .png)"
  [ -f "$here/$name.png" ] && continue
  rows+="<section class=\"changed\"><h2>$name <span>Missing</span></h2><p>The screen was on master but not in this run.</p></section>"
  changed=$((changed + 1))
done

cat >"$page" <<EOF
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Picture check $branch</title>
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
<h1>Picture check: $branch</h1>
<p>$changed of $count screens differ from $against. Changed first, same at the bottom. The clock is held, so times and codes match between runs; the map redraws and the keyboard and status bar come in at slightly different moments, so a few screens still differ: look at them yourself.</p>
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
echo "Page: $page"
[ "$failed" = 0 ] || {
  echo "A flow failed: the pictures it took are kept, see the Maestro output above." >&2
  exit 1
}
