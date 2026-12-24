#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node check_mcp.mjs
bash blender.sh -b -P check_mpfb.py
npm --prefix vendor/handcraft test
# The fitting tests reject outputs within a Git tree, including some cloud /tmp mounts.
if [[ -e "${TMPDIR:-/tmp}/.git" ]]; then
    test_tmp=$(mktemp -d /dev/shm/humanoit-tests.XXXXXXXX)
    export TMPDIR="$test_tmp"
    trap 'rmdir "$test_tmp" 2>/dev/null || true' EXIT
fi
npm --prefix vendor/humanoit run test:public
HUMANOIT_HOME="$PWD/.local/humanoit" npm --prefix vendor/humanoit run build:web
