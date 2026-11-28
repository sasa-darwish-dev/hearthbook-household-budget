#!/bin/sh
# Capture Hearthbook's three desktop views and its phone overview.
# Invoke with: sh tools/shoot.sh. No app build or network assets are needed.
set -eu

# Resolve paths from the helper's location, even when invoked from elsewhere.
cd "$(dirname "$0")/.."

for required_command in node google-chrome convert; do
  if ! command -v "$required_command" >/dev/null 2>&1; then
    printf 'Screenshot capture needs %s on PATH.\n' "$required_command" >&2
    exit 1
  fi
done

server_pid=''
capture_directory=$(mktemp -d "${TMPDIR:-/tmp}/hearthbook-shots.XXXXXX")

cleanup() {
  # Always stop our own server, including when a capture or conversion fails.
  if [ -n "$server_pid" ]; then
    kill "$server_pid" 2>/dev/null || true
    wait "$server_pid" 2>/dev/null || true
  fi
  rm -rf "$capture_directory"
}

trap cleanup 0
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

capture_view() {
  image_name=$1
  viewport=$2
  route=$3

  # Chrome writes a lossless intermediate; ImageMagick makes the final JPEG.
  if ! google-chrome \
    --headless=new \
    --no-sandbox \
    --disable-gpu \
    --hide-scrollbars \
    --user-data-dir="$capture_directory/chrome-profile" \
    --window-size="$viewport" \
    --virtual-time-budget=5000 \
    --screenshot="$capture_directory/frame.png" \
    "http://localhost:8099/$route" >/dev/null 2>&1; then
    printf 'Chrome could not capture %s.\n' "$route" >&2
    exit 1
  fi
  convert "$capture_directory/frame.png" -quality 80 "screenshots/$image_name"
  image_bytes=$(wc -c < "screenshots/$image_name")
  if [ "$image_bytes" -gt 256000 ]; then
    convert "$capture_directory/frame.png" -quality 65 "screenshots/$image_name"
  fi
  printf 'Captured screenshots/%s (%s).\n' "$image_name" "$viewport"
}

mkdir -p screenshots
node serve.ts --port 8099 &
server_pid=$!
sleep 2
if ! kill -0 "$server_pid" 2>/dev/null; then
  printf 'The screenshot server could not start on port 8099.\n' >&2
  exit 1
fi

# A fresh set keeps the cover first and satisfies the submission's image limit.
rm -f screenshots/*
capture_view 1-overview.jpg 1280,1500 '#/'
capture_view 2-forecast.jpg 1280,1500 '#/forecast'
capture_view 3-networth.jpg 1280,1500 '#/networth'
capture_view 4-phone.jpg 390,1300 '#/'
