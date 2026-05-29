#!/bin/bash
# perfmon — uninstall.sh
# Removes perfmon-tool binary from common install locations.
# Usage: ./scripts/uninstall.sh
#   or:  curl -sfL https://get.perfmon.harshjoshi.dev/uninstall | bash
set -euo pipefail

REMOVED=false

echo "Uninstalling perfmon-tool..."

# Common locations — check both old name (perfmon) and new name (perfmon-tool)
for dir in /usr/local/bin "${HOME}/.local/bin"; do
  for bin in perfmon-tool perfmon; do
    path="${dir}/${bin}"
    if [ -f "$path" ]; then
      rm -f "$path"
      echo "  Removed ${path}"
      REMOVED=true
    fi
  done
done

if [ "$REMOVED" = false ]; then
  echo "  perfmon-tool not found in common locations."
fi

echo ""
echo "  ─────────────────────────────────────"
echo "  Goodbye! Thanks for trying perfmon-tool."
echo ""
echo "  To reinstall:"
echo "    stable:  curl -sfL https://get.perfmon.harshjoshi.dev | bash"
echo "    dev:     curl -sfL https://get.perfmon.harshjoshi.dev | PERFMON_CHANNEL=dev bash"
echo "    beta:    curl -sfL https://get.perfmon.harshjoshi.dev | PERFMON_CHANNEL=beta bash"
echo "  ─────────────────────────────────────"
