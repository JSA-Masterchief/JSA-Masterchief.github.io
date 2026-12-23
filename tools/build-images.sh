#!/usr/bin/env bash
# Rebuilds the social preview card and the apple touch icon from their HTML
# sources, using headless Chrome. Run from the repo root.
set -e
CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
here="$(cd "$(dirname "$0")" && pwd)"
# Chrome on Windows needs C:/... paths, not Git Bash /c/... ones.
win() { if command -v cygpath >/dev/null 2>&1; then cygpath -m "$1"; else echo "$1"; fi; }
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1200,630 --virtual-time-budget=25000 \
  --screenshot="$(win "$here/../assets/og.png")" "file:///$(win "$here/og.html")"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=180,180 --virtual-time-budget=3000 \
  --screenshot="$(win "$here/../assets/apple-touch-icon.png")" "file:///$(win "$here/touch-icon.html")"
