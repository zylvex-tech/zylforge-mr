#!/bin/sh
# Point this clone at the repository's hooks directory.
#
# Repository-local (`--local`) and reversible:
#   git config --unset core.hooksPath
set -eu
cd "$(dirname "$0")/.."
git config --local core.hooksPath scripts/hooks
chmod +x scripts/hooks/pre-commit 2>/dev/null || true
echo "pre-commit gates installed (core.hooksPath=scripts/hooks)"
echo "bypass a single commit with: git commit --no-verify"
