#!/usr/bin/env sh
# Run the repository's static gates locally, the same ones CI enforces.
#
# `python3` does not exist on every developer machine (it does not on the
# Windows checkout this was written for), which made both CI gates exit 127
# locally — so drift was only ever discovered on push. Pick whichever
# interpreter exists rather than assuming one.
#
# Usage: scripts/gates.sh          (or: git config core.hooksPath scripts/hooks)
set -eu

cd "$(dirname "$0")/.."

if command -v python3 >/dev/null 2>&1; then
    PY=python3
elif command -v python >/dev/null 2>&1; then
    PY=python
else
    echo "FAIL: no python interpreter found (need python3 or python)" >&2
    exit 1
fi

status=0
for gate in \
    registry_check.py \
    capability_drift_check.py \
    capability_status_check.py \
    module_coverage_check.py \
    crlf_check.py
do
    printf '\n=== %s ===\n' "$gate"
    if ! "$PY" "scripts/$gate"; then
        status=1
    fi
done

if [ "$status" -ne 0 ]; then
    printf '\nGATES FAILED\n' >&2
fi
exit "$status"
