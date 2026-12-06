#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BIN_DIR="$ROOT_DIR/bin"
TARGET="$BIN_DIR/yt-dlp"

mkdir -p "$BIN_DIR"

echo "==> Downloading latest yt-dlp binary..."
if curl -fL --retry 3 --connect-timeout 15 \
  "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp" \
  -o "$TARGET"; then
  chmod +x "$TARGET"
  echo "==> Installed: $TARGET"
  "$TARGET" --version
else
  echo "!! Failed to download yt-dlp." >&2
  echo "   Install manually (pip install -U yt-dlp) or place the binary at $TARGET" >&2
  exit 1
fi
