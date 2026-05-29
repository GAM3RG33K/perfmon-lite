#!/bin/bash
# perfmon — install.sh
# Downloads a release binary for your OS/arch and installs it.
# Supports stable, dev, and beta channels.
#
# Usage:
#   macOS/Linux: curl -sfL https://get.perfmon.harshjoshi.dev | bash
#   Dev channel: curl -sfL https://get.perfmon.harshjoshi.dev | PERFMON_CHANNEL=dev bash
#   Beta:        curl -sfL https://get.perfmon.harshjoshi.dev | PERFMON_CHANNEL=beta bash
#   or:          ./scripts/install.sh [--prefix /usr/local] [--channel stable|dev|beta]

set -euo pipefail

REPO="${PERFMON_REPO:-GAM3RG33K/perfmon-lite}"
BIN_NAME="perfmon-tool"
CHANNEL="${PERFMON_CHANNEL:-stable}"

while [ $# -gt 0 ]; do
  case "$1" in
    --prefix) PREFIX_ARG="$2"; shift 2 ;;
    --channel|-c) CHANNEL="$2"; shift 2 ;;
    --help|-h)
      echo "Usage: $0 [--prefix <dir>] [--channel stable|dev|beta]"
      echo "  PERFMON_CHANNEL env var can also set the channel (default: stable)"
      exit 0 ;;
    *)
      if [ -z "${PREFIX_ARG:-}" ]; then
        PREFIX_ARG="$1"; shift
      else
        echo "ERROR: unknown argument: $1"; exit 1
      fi ;;
  esac
done

case "$CHANNEL" in
  stable|dev|beta) ;;
  *) echo "ERROR: invalid channel '$CHANNEL' (use stable, dev, or beta)"; exit 1 ;;
esac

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

# ── Resolve install directory ──────────────────────────────────────────
PREFIX="${PREFIX_ARG:-}"
if [ -z "$PREFIX" ]; then
  if [ -w "/usr/local/bin" ]; then
    PREFIX="/usr/local"
  else
    PREFIX="${HOME}/.local"
    mkdir -p "$PREFIX/bin"
  fi
fi
INSTALL_DIR="${PREFIX}/bin"

# ── Fetch release tag ──────────────────────────────────────────────────
echo "  checking $CHANNEL channel..."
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
echo "  latest release: $LATEST"

# ── Download binary ────────────────────────────────────────────────────
VER="${LATEST#v}"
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
echo ""

# ── Install ────────────────────────────────────────────────────────────
install -m 755 "${TMPDIR}/${BIN_NAME}" "${INSTALL_DIR}/${BIN_NAME}"

echo "  installed: ${INSTALL_DIR}/${BIN_NAME} ($(ls -lh "${INSTALL_DIR}/${BIN_NAME}" | awk '{print $5}'))"
echo ""

# ── Verify ─────────────────────────────────────────────────────────────
if ! "${INSTALL_DIR}/${BIN_NAME}" --version > /dev/null 2>&1; then
  echo "WARNING: installed binary failed --version check"
  exit 1
fi

echo "  ─────────────────────────────────────"
echo "   perfmon ${LATEST} installed! (channel: $CHANNEL)"
echo "   Binary: ${INSTALL_DIR}/${BIN_NAME}"
echo ""
echo "   Make sure ${INSTALL_DIR} is in your PATH."
echo "   Run:    ${BIN_NAME} --mock"
echo "  ─────────────────────────────────────"
