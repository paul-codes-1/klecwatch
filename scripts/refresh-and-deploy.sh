#!/bin/bash
# Weekly refresh: live KLEC files (current + prior year) update; Wayback years are immutable.
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
echo "=== KLEC Watch refresh $(date -u +%FT%TZ) ==="
node scripts/fetch-klec.mjs
# bills + industry files are live-only; re-pull current ones
UA="Mozilla/5.0"
Y=$(date +%Y); P=$((Y-1))
curl -s -A "$UA" --max-time 60 -o "data/raw/bills/$Y.pdf" "https://klec.ky.gov/Reports/Reports/lecbills$Y.pdf" || true
curl -s -A "$UA" --max-time 60 -o "data/raw/bills/$P.pdf" "https://klec.ky.gov/Reports/Reports/lecbills$P.pdf" || true
curl -s -A "$UA" --max-time 30 -o "data/raw/nob/$Y.txt" "https://klec.ky.gov/Reports/Reports/EmpExpNOB.txt" || true
curl -s -A "$UA" --max-time 30 -o "data/raw/nob/$P.txt" "https://klec.ky.gov/Reports/Reports/EmpExpNOBPrior.txt" || true
node scripts/build-data.mjs | tail -3
./deploy/deploy.sh   # builds + prerenders + ships
echo "=== refresh complete $(date -u +%FT%TZ) ==="
