# Tests

Automatic checks of the app against a local copy of the cloud (Firebase emulator) with a made-up demo library
(24 generated tone "songs", code `DEMO-DEMO-DEMO`). The real library is never touched.

Run: `tests/run.sh smoke.js queue.js remote.js` (needs Java and Node; Playwright with Chromium).
Each run starts fresh: emulator → `seed.mjs` → scenarios. A scenario prints PASS/FAIL lines and exits non-zero on failure.
The same run happens on GitHub for every pull request (`.github/workflows/tests.yml`).

Add a scenario for every change: `scenarios/<name>.js`, using the helpers in `lib.js`.
