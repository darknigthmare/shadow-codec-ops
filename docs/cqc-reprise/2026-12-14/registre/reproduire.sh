#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export TMPDIR="${TMPDIR:-/dev/shm}"
export PYTHONDONTWRITEBYTECODE=1
scratch=$(mktemp -d "$TMPDIR/cqc-animations-XXXXXXXX")
trap 'rm -rf -- "$scratch"' EXIT
python3 -B sources.py "$scratch"
for mode in direct archives differe
do
    node capture.mjs "$scratch" "$mode"
    python3 -B pixels.py "$scratch" "$mode"
done
node capture.mjs "$scratch" pieces
python3 -B registre.py "$scratch" "$@"
