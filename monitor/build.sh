#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
rm -f TVMonitor.wgt
zip -rq TVMonitor.wgt config.xml index.html style.css app.js icon.png
echo "Built $(pwd)/TVMonitor.wgt ($(wc -c < TVMonitor.wgt | tr -d ' ') bytes)"
