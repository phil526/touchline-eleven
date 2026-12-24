#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 nano/install.py install
npm --prefix nano ci --no-audit --no-fund --ignore-scripts
node nano/check.cjs
