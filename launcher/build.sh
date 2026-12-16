#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
rm -f MinimalHome.wgt
zip -rq MinimalHome.wgt config.xml index.html home.css app.js icon.png icons
echo "Built $(pwd)/MinimalHome.wgt ($(wc -c < MinimalHome.wgt | tr -d ' ') bytes)"
