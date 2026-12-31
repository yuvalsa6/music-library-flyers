# Project notes for Claude

## What this is
"ספריית שמע לאימונים": a Hebrew (RTL) PWA audio library for acrobatic gymnastics coaches
(training music, practice queue, A-B loop, speed, count-in, run log, remote control between devices).
It started as a Claude artifact and was converted to a standalone app.
The owner talks in Hebrew and is not a developer: explain in plain Hebrew, give step-by-step
instructions for GitHub/Firebase screens, and show previews before shipping visual changes.

## Files
- `index.html`: the whole app (HTML/CSS/JS, ~2000 lines, many layered style blocks).
  Later layers override earlier ones; the last `<style id="ui2">` block and the `ui2` script
  near the end are the current design layer (app bar, settings sheet, player sections, icons).
  (v221) Newest layer: `<style id="ui4">` + the ui4 script before the last script (design from the owner's
  clickable prototype): bottom nav (#bnav), library search (#u4s, wraps render), mini player status/swipe-up,
  player quick chips + tabs (segs / marks / run+notes) + draggable A/B ends, queue hero card + live gap row,
  new add-to-queue sheet (wraps openPicker). Active when body.ui4; settings toggle "העיצוב החדש" (localStorage
  ui4=0) brings back the previous design. It wraps existing functions (render, ui, tabsR, plHead, qGapRow,
  runGap, stopGap, pickBtn, openPicker, flyToQueue) and never changes data or sync.
- `cloud.js`: Firebase adapter exposing the old artifact API `window.claude.use('db'|'assets')`.
  Data lives under `libs/<ACCESS CODE>/<collection>/<doc>`; the code is entered once per device
  (or via `#code=XXXX-XXXX-XXXX` link) and kept in localStorage. Also `fastSet` (parallel REST
  writes for audio chunks).
- `config.js`: Firebase web config (public by design). `CLOUD_USE_STORAGE=false` (audio stored as
  bytes chunks in Firestore, 960KB pieces; older songs may be base64 strings, both are read).
- Audio storage server (optional): `AUDIO_HOST` in config.js = a Cloudflare Worker (`worker/audio-worker.js`)
  in front of a Backblaze B2 bucket; songs stored there get `asset:'b2:<itemId>'`. Empty AUDIO_HOST = old
  behaviour (Firestore chunks). `AUDIO_MIGRATE=true` moves old chunk songs to the server. Setup: docs/audio-host.md.
  Local test: run the worker in Node against a fake B2 (see scratchpad wk/serve.mjs pattern).
- `sw.js`: service worker (network-first, `no-cache`); bump `CACHE` on every release.
- `firestore.rules`: only `libs/{code}/{coll}/{doc}` with code length >= 14 is readable/writable.
  Device blocking (v200): `seen/<auth uid>` device registry, `adm/owner {uids}` = library managers (first claim
  wins, then only managers change it), `blk/<auth uid>` = blocked devices (managers only). Rules deny a blocked
  device everything except `audio` reads (saves one read per piece) and its own `blk` doc.
  (v205) `log` = change log (who added/renamed/moved/deleted songs, folders, blocks); any non-blocked device creates
  entries with its own uid, only managers read them (settings). A blocked device
  (v208) Join without the code: anyone without a code sends a request with just a name to the shared pseudo-library
  `libs/JOINREQ-PUBLIC/q/<uid>` (works with the old rules too; managers see it in settings); the requester sends an ECDH public
  key, the manager writes the code encrypted (`box`), only the requester decrypts. `perm/<uid> {cats}` = categories a
  device may see (client-side filter: items, tabs; managers set it, null/absent = whole library).
  (v212) Device names: `names/<FP>` {name, prev}. FP (device fingerprint) is NOT unique (same iPhone model = same FP), so a
  name is never adopted silently: a new install gets it as a suggestion; a rename follows only to installs whose name was
  `prev`. Manager list groups `seen` rows by fp + same name (app + browser on one phone); actions apply to all uids.
  (v201) only loses the cloud library: D=null, library songs removed from it, the app keeps working locally. The rules must be pasted
  into Firebase console → Firestore → Rules by the owner whenever this file changes.
- `.github/workflows/pages.yml`: deploys to GitHub Pages on push to `main`.
- `.claude/skills/`: `frontend-design` and `ui-ux-pro-max` (search tool:
  `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain <d>`).

- Sound health (v268): a 1 s watchdog unmutes a stuck `au.muted`, restores a 0 gain on the volume route, reloads a "stalled"
  song (playing but time not moving) at the same point, and replaces a leftover silent placeholder (`silentUrl`, used while
  following a remote song whose file is missing) with the real file (`realSrcFix`, also on leaving remote and in startPlay).
  Playing while controlling a device that has not answered for >10 s plays locally instead (`rcDead`). Incidents are kept in
  localStorage `ahLog` and in Firestore `diag/a_<FP>` (read them read-only when the owner reports silence).

- Volume (v279): the Web Audio "volume route" (createMediaElementSource + gain, used on iPhone and above 100%) is no longer
  built: on a remotely controlled iPhone iOS stopped it and only a touch on that screen brought sound back (owner's report).
  Volume = regular `au.volume` 10%-100%; iPhone always 100% (controller shows a note, `nv` in the state). Route code is dormant.
- Song volume (v284): song ⋯ menu "עוצמת השיר" (`levelSheet`/`levelApply`, replaces the old match/undo items): MP3 only in 1.5 dB
  steps written in the file (`mpGainFile`, no re-encode, owner's choice: no quality loss; typed values snap to 1.5); other files 1 dB / exact
  via `lvEncode`. Preview (v286) via two plain Audio elements, NOT Web Audio (it stayed silent on iPhone): "changed" = the changed file itself
  (MP3 `mpGainFile`, else a WAV), prepared ahead so a tap plays inside the gesture; original; reference "אורן וטלי טמפ". Changes add up (`lvl.db` total,
  `rep` = original, `prev` = replaced version); "חזרה למקור" = `levelUndo`. Mini player seek bar moves only by dragging the line (v281).
- Batch matching (v285): settings "עוצמת מוזיקות" → `levelBulk`: chosen categories, only songs quieter than the reference, steps
  of 1.5 dB rounded UP (owner: rather a bit louder), capped at the clipping limit (`lvPlan`); last batch kept in localStorage
  `lvBatch` for "back to the original" (new songs: `levelUndo`; songs changed before: `lvChange(-db)`).
- No-clip protection (v287, owner: never break the sound, warn but never block): above the clipping limit an MP3 gets per-granule
  gain (`mpGainFile(u,steps,red)`, `lvProtect`): calibrate (v288) by LOWERING a run of 8 granules in a test copy and taking the
  midpoint of the dip's edges (v287 used one granule's dip centroid and had the sign inverted: failed on real music), lower only the
  granules over the ceiling (+1 before, slow release after), decode and re-check until nothing clips. `audible` (v288: max >4 steps,
  >25% of granules, or >35% within 1 s); failure reasons `why` -> `LV_WHY` text = warning ⚠ "ייתכנו נשימות" in the sheet and the batch list. Pieces list kept in `lvl.red` ("g:v,...") so undo
  is exact from any phone. Non-MP3 files: only up to the limit (re-encoded anyway).
- Tests (2026-12-11): `tests/` in the repo (emulator config, `seed.mjs` synthetic demo library, `lib.js` helpers, `scenarios/*.js`,
  `run.sh`). CI `.github/workflows/tests.yml` runs them on every PR: check its result before self-merging. Add a scenario with
  every change. (Older ad-hoc suites lived in the session scratchpad and were lost with a container change.)
- Audit & plan artifact: https://claude.ai/artifact/QuuqkLrajRTJKVSBR9BVEc (owner's choices in its db collection `decisions`).

- Audit follow-ups shipped (v269-v274): SW opens from cache after 2.5 s on weak Wi-Fi (single version per opening);
  `ctl/<ME>` written only while a controller is attached (`ctlFrom`), `state/main`/`runs` only on change (1,680 -> 180
  writes/h); safe delete: `delPend` (8 s undo, finished on next open via `delPend` in localStorage) + local recycle bin
  (`trashLocal` meta + kept IDB blob, 30 days, restore = new id; settings `#trsec`); dead compression code removed, Drive
  timers only when HAS_DRIVE, diag keyed by auth uid (`diagId`); old-design notice (v273, removal scheduled);
  settings "בדיקת צליל" (`#ahsec`) lists auto-fixed no-sound cases (owner can screenshot it: the library code is not available
  to Claude, so diag can't be read directly).

## Live setup
- App: https://yuvalsa6.github.io/music-library-flyers/ (repo is public).
- Firebase project `music-library-flyers` (Spark/free plan, anonymous auth, Firestore).
- The library access code is private: never write it into the repo, commits or PRs.
- The app auto-updates on open; version shown in the settings sheet (`APP_VER` in index.html).

## Working rules learned
- Never interact with the real library in tests (clicks once added items to the real queue).
  Use the Firebase emulator (`npx firebase emulators:exec --only firestore,auth`) with a seeded
  copy, or local mode. Reading real data read-only is OK when needed.
- Keep Firestore usage within the free quota (avoid frequent polling/heartbeats).
- Check layout stability (no jumps while syncing), 44px touch targets, contrast >= 4.5:1,
  light + dark, 375px and landscape before shipping UI changes.
- Workflow (owner's standing request, 2026-11-11): develop on the session branch, test (emulator/local), open a PR
  and merge it yourself right away, so the update reaches the app without the owner clicking anything.
  Only merge after the tests for the change passed; if something could not be tested or is risky/unclear, say so
  and ask before merging. After merging, check that the "Deploy to GitHub Pages" run succeeded (it retries once by itself;
  if it still fails with "No artifacts named github-pages", re-run it), then tell the owner the new version number.
- PR link: no need to send links to merged PRs. Send one only if a PR is deliberately left open for the owner,
  as the LAST line, clearly labeled (e.g. `🔗 לאישור ב-GitHub: <url>`).

## Open thread
- Audio storage server setup (ON HOLD, owner's progress as of 2026-11-10):
  done: Backblaze account (region US East), private bucket (Object Lock off), endpoint
  `s3.us-east-005.backblazeb2.com`.
  next: confirm Caps & Alerts are set to $0 → create application key `audio-worker` (Read and Write, that
  bucket only) and have the owner save keyID + applicationKey → Cloudflare account → Worker `audio-lib` (Hello World) → paste worker/audio-worker.js → add variables
  B2_ENDPOINT, B2_BUCKET, B2_KEY_ID (secret), B2_APP_KEY (secret), LIB_CODES (secret) → test `/ping?k=<code>` →
  owner sends the workers.dev URL → set AUDIO_HOST in config.js (AUDIO_MIGRATE=false) → test one song on two
  devices → AUDIO_MIGRATE=true. Never ask for or write the keys or the library code.
- iPhone lock screen (2026-11-12): after ~10s paused, lock-screen "play" goes to Apple Music. Confirmed an iOS limit
  for web pages: the bare test page `test/` (plain <audio> + MediaMetadata) does the same, in Safari too.
  Tried and dropped: silent "hold" in a second element (iOS bound the controls to it, buttons inverted) and in the
  same element (owner disliked). Current app: iOS handles play/pause/seek natively; app sets metadata, next/prev,
  audioSession='playback'. Only real fix: a native wrapper (e.g. Capacitor + TestFlight). Waiting for owner's choice.
- New app icon: paused. Favored direction: a ♫ made of two acrobats (flyer in a handstand on the
  left note head, base standing on the right note head holding her foot; her leg is the beam).
