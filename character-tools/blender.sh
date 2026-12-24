#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
export BLENDER_USER_EXTENSIONS="$PWD/.local/extensions"
export XDG_CONFIG_HOME="$PWD/.local/xdg"
export BLENDER_USER_RESOURCES="$PWD/.local/resources"
export BLENDER_USER_CONFIG="$PWD/.local/config"
export BLENDER_USER_SCRIPTS="$PWD/.local/scripts"
exec "${BLENDER:-blender}" --factory-startup --python-exit-code 1 -P enable_mpfb.py "$@"
