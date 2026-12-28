#!/usr/bin/env bash
# Read published sources only. Publish the resulting commit through the usual Pages branch.
set -euo pipefail
cd "$(dirname "$0")/.."
rows=$(mktemp)
trap 'rm -f "$rows"' EXIT
python3 tools/sync_published.py > "$rows"
python3 tools/build_index.py
node tools/build_supplement.mjs < "$rows"
python3 tools/sync_criticism.py
node tools/build_readable_catalog.mjs
python3 -m unittest discover -s tests -p 'test_*.py'
node --test tests/*.test.mjs
