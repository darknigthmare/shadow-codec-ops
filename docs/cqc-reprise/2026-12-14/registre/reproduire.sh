#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export TMPDIR="${TMPDIR:-/dev/shm}"
export PYTHONDONTWRITEBYTECODE=1
if [[ -n "${CQC_REGISTRE_CACHE:-}" ]]; then
    scratch=$(cd "$CQC_REGISTRE_CACHE" && pwd)
else
    scratch=$(mktemp -d "$TMPDIR/cqc-animations-XXXXXXXX")
    trap 'rm -rf -- "$scratch"' EXIT
fi
python3 -B sources.py "$scratch"
for mode in direct archives
do
    node capture.mjs "$scratch" "$mode"
    python3 -B pixels.py "$scratch" "$mode"
done
python3 -B differe.py "$scratch"
python3 -B pixels.py "$scratch" differe
node capture.mjs "$scratch" pieces
python3 -B registre.py "$scratch" "$@"
