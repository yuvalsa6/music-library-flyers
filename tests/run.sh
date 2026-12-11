#!/bin/bash
# Usage: tests/run.sh <scenario.js> [more scenarios...]
# Starts the Firestore + Auth emulators, serves the app on :8765, seeds the demo library and runs each scenario
# (fresh emulator data per run). Exit code is non-zero when a scenario fails.
set -e
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"
cp "$ROOT/firestore.rules" .rules-copy.rules
CMDS=""
for s in "$@"; do CMDS="$CMDS && node scenarios/$s"; done
npx -y firebase-tools@13 emulators:exec --project demo-lib --only firestore,auth \
  "(cd '$ROOT' && python3 -m http.server 8765 >/dev/null 2>&1 &) ; sleep 1 ; node seed.mjs $CMDS"
