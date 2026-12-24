#!/usr/bin/env bash
# Run from a trusted checkout. Dependencies stay inside this directory.
set -euo pipefail
cd "$(dirname "$0")"
node -e 'const [a,b]=process.versions.node.split(".").map(Number);if(a<22||(a===22&&b<12))throw Error("Need Node 22.12+ (tested with Node 24)")'
command -v "${BLENDER:-blender}" >/dev/null || { echo "Install Blender 4.3 or set BLENDER to its executable" >&2; exit 1; }
mkdir -p vendor .local/extensions/user_default output
checkout() {
    local repo="$1" rev="$2" dir="vendor/${1##*/}"
    if [[ ! -e "$dir" ]]; then
        git init -q "$dir"
        git -C "$dir" remote add origin "https://github.com/$repo.git"
    fi
    [[ "$(git -C "$dir" remote get-url origin)" == "https://github.com/$repo.git" ]] || { echo "Unexpected remote for $repo"; exit 1; }
    if ! git -C "$dir" rev-parse --verify HEAD >/dev/null 2>&1; then
        git -C "$dir" fetch --depth=1 origin "$rev"
        git -C "$dir" checkout --detach "$rev"
    fi
    [[ "$(git -C "$dir" rev-parse HEAD)" == "$rev" ]] && git -C "$dir" diff --quiet HEAD -- || {
        echo "Check local changes or version in $dir. Leaving the checkout untouched." >&2
        exit 1
    }
}
checkout azakhary/humanoit 31ebd492d41543327421d4ff33850549b15a675b
checkout makehumancommunity/mpfb2 30c159e4632ce72a6c0c6ec9650987cf432608cc
checkout kevintngo/handcraft af2c578e6489afe88bf5dcc092a5da5cac11be68
link=.local/extensions/user_default/mpfb
if [[ ! -e "$link" ]]; then ln -s ../../../vendor/mpfb2/src/mpfb "$link"; fi
[[ "$link" -ef vendor/mpfb2/src/mpfb ]] || { echo "Unexpected MPFB extension path"; exit 1; }
for project in humanoit handcraft; do
    npm --prefix "vendor/$project" ci --ignore-scripts --no-audit --no-fund
done
bash verify.sh
