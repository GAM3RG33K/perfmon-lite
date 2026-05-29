#!/bin/bash
# perfmon — update.sh
# Checks the currently installed version against the latest GitHub release
# and upgrades if a newer version is available.
# Supports stable, dev, and beta channels (auto-detected from current version).
#
# Usage: ./scripts/update.sh [--channel stable|dev|beta]
#   or:  curl -sfL https://get.perfmon.harshjoshi.dev/update | PERFMON_CHANNEL=dev bash
#   or:  curl -sfL https://get.perfmon.harshjoshi.dev/update | bash

set -euo pipefail

REPO="${PERFMON_REPO:-GAM3RG33K/perfmon-lite}"
BIN_NAME="perfmon-tool"

while [ $# -gt 0 ]; do
  case "$1" in
    --channel|-c) CHANNEL_ARG="$2"; shift 2 ;;
    --help|-h)
      echo "Usage: $0 [--channel stable|dev|beta]"
      echo "  Channel auto-detected from installed version if not specified."
      echo "  PERFMON_CHANNEL env var can also set the channel."
      exit 0 ;;
    *) echo "ERROR: unknown argument: $1"; exit 1 ;;
  esac
done

# ── Locate installed binary ────────────────────────────────────────────
BIN_PATH="$(command -v "$BIN_NAME" 2>/dev/null || true)"
if [ -z "$BIN_PATH" ]; then
  for dir in /usr/local/bin "${HOME}/.local/bin"; do
    if [ -x "${dir}/${BIN_NAME}" ]; then
      BIN_PATH="${dir}/${BIN_NAME}"
      break
    fi
  done
fi

if [ -z "$BIN_PATH" ]; then
  echo "ERROR: perfmon not found in PATH or common locations."
  echo "       Run scripts/install.sh first."
  exit 1
fi

# ── Detect current version ─────────────────────────────────────────────
CURRENT="$("${BIN_PATH}" --version 2>/dev/null | sed 's/.*v//' || true)"
if [ -z "$CURRENT" ]; then
  echo "ERROR: could not detect installed version from ${BIN_PATH}"
  exit 1
fi
echo "  installed:  v${CURRENT}"

# ── Resolve channel ────────────────────────────────────────────────────
CHANNEL="${PERFMON_CHANNEL:-${CHANNEL_ARG:-}}"
if [ -z "$CHANNEL" ]; then
  case "$CURRENT" in
    *-dev*)  CHANNEL="dev"  ;;
    *-beta*) CHANNEL="beta" ;;
    *)       CHANNEL="stable" ;;
  esac
fi

case "$CHANNEL" in
  stable|dev|beta) ;;
  *) echo "ERROR: invalid channel '$CHANNEL' (use stable, dev, or beta)"; exit 1 ;;
esac

echo "  channel:    $CHANNEL"

# ── Fetch release from GitHub ──────────────────────────────────────────
echo "  checking GitHub..."
fetch_tag() {
  local ch="$1"
  case "$ch" in
    dev)
      curl -sfL "https://api.github.com/repos/${REPO}/releases?per_page=10" \
        | grep '"tag_name":' \
        | sed 's/.*"tag_name": *"\(.*\)",*/\1/' \
        | grep -- '-dev' \
        | head -1
      ;;
    beta)
      curl -sfL "https://api.github.com/repos/${REPO}/releases?per_page=10" \
        | grep '"tag_name":' \
        | sed 's/.*"tag_name": *"\(.*\)",*/\1/' \
        | grep -- '-beta' \
        | head -1
      ;;
    *)
      curl -sfL "https://api.github.com/repos/${REPO}/releases/latest" \
        | grep '"tag_name":' \
        | sed 's/.*"tag_name": *"\(.*\)",*/\1/'
      ;;
  esac
}

LATEST="$(fetch_tag "$CHANNEL")"

if [ -z "$LATEST" ]; then
  echo "ERROR: could not fetch latest release for '$CHANNEL' channel from GitHub"
  exit 1
fi
echo "  latest:     ${LATEST}"

# ── Compare versions ───────────────────────────────────────────────────
LATEST_STR="${LATEST#v}"
if [ "$CURRENT" = "$LATEST_STR" ]; then
  echo ""
  echo "  ✓ perfmon is already up to date on '$CHANNEL' channel (v${CURRENT})"
  exit 0
fi

echo ""
echo "  New version available: ${LATEST} (current: v${CURRENT})"

# ── Detect platform ────────────────────────────────────────────────────
OS="$(uname -s)"
ARCH="$(uname -m)"

case "$OS" in
  Linux)  GOOS="linux"  ;;
  Darwin) GOOS="darwin" ;;
  *)      echo "ERROR: unsupported OS: $OS"; exit 1 ;;
esac

case "$ARCH" in
  x86_64|amd64) GOARCH="amd64" ;;
  aarch64|arm64) GOARCH="arm64" ;;
  *)            echo "ERROR: unsupported arch: $ARCH"; exit 1 ;;
esac

# ── Download and replace ───────────────────────────────────────────────
VER="${LATEST_STR}"
if [ "$GOOS" = "darwin" ]; then
  ASSET="perfmon-tool-${VER}-darwin-${GOARCH}"
elif [ "$GOOS" = "windows" ]; then
  ASSET="perfmon-tool-${VER}-windows-${GOARCH}.exe"
else
  ASSET="perfmon-tool-${VER}-linux-${GOARCH}"
fi
URL="https://github.com/${REPO}/releases/download/${LATEST}/${ASSET}"

TMPDIR=$(mktemp -d)
trap 'rm -rf "$TMPDIR"' EXIT

echo "  downloading: ${URL}"
curl -sfL "$URL" -o "${TMPDIR}/${BIN_NAME}"

ORIG_MODE=$(stat -f "%Lp" "$BIN_PATH" 2>/dev/null || echo "755")
echo "  upgrading:  ${BIN_PATH}"

if [ -w "$BIN_PATH" ]; then
  cp "${TMPDIR}/${BIN_NAME}" "$BIN_PATH"
  chmod "$ORIG_MODE" "$BIN_PATH"
else
  echo "  (escalating with sudo...)"
  sudo cp "${TMPDIR}/${BIN_NAME}" "$BIN_PATH"
  sudo chmod "$ORIG_MODE" "$BIN_PATH"
fi

# ── Verify ─────────────────────────────────────────────────────────────
if ! "$BIN_PATH" --version > /dev/null 2>&1; then
  echo "ERROR: updated binary failed --version check"
  exit 1
fi

NEW_VER="$("${BIN_PATH}" --version 2>/dev/null | sed 's/.*v//')"
echo ""
echo "  ─────────────────────────────────────"
echo "   perfmon updated: v${CURRENT} → v${NEW_VER} (channel: $CHANNEL)"
echo "   Binary: ${BIN_PATH}"
echo "  ─────────────────────────────────────"
