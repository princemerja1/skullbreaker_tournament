# Skullbreaker BGMI OCR Client

Reads the live in-game team panel (the "Remaining X · Team Y" screen) off a
scrcpy-mirrored phone, resolves player names/kills/alive-status per team
slot, and syncs to your Next.js `/api/match-update` webhook in real time.

## How it solves the two hard problems

- **Dimmed (dead) player text breaks OCR contrast** → `preprocess.py` runs
  CLAHE (adaptive local contrast normalization) before thresholding, so dim
  and bright rows both land in a readable range. Separately, alive/dead is
  **never inferred from OCR** at all — `alive_detector.py` measures raw pixel
  luminance of the name row directly, which is deterministic and immune to
  text-recognition noise.
- **Stylish names full of decorative symbols** → `matcher.py` strips names
  down to their alphanumeric core (mirrors the Next.js `normalizeName()`
  exactly) and fuzzy-matches against a **tiny candidate pool**: just the ≤4
  registered players on the team that slot belongs to — not your whole
  player database. Team identity itself never depends on name matching: it's
  resolved by OCR'ing the single big colored team-number digit and looking
  it up directly against `tournament_teams.room_slot`.

## Setup

```bash
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt

# Install ONE PaddlePaddle build matching your GPU's CUDA version
# (see comments in requirements.txt). On your RTX 4050/4060 laptops,
# CUDA 12.x is almost certainly right - check with: nvidia-smi
pip install paddlepaddle-gpu==2.6.1.post120 -f https://www.paddlepaddle.org.cn/whl/windows/mkl/avx/stable.html

cp .env.example .env
# edit .env: API_BASE_URL, OCR_API_KEY, MATCH_ID, SCRCPY_WINDOW_TITLE
```

Launch scrcpy with a predictable window title so the capture module can find
it reliably. Native phone resolution is 2772×1240 (landscape) - mirror it
capped rather than at full native res, since OCR accuracy doesn't need the
extra pixels but preprocessing/inference time scales with them, and the GPU
may be shared with the game or OBS:

```bash
scrcpy --window-title="BGMI_CAP" --max-size=1600
```

**Calibrate against this same capped size** - if you later change `--max-size`,
recalibrate too. The ROI profile stores fractional coordinates so window
*resizing* is fine, but a different mirror resolution can shift font
rendering/DPI enough to matter for tight digit crops.

## Testing without a live scrcpy window (dev workflow)

You don't need a phone connected to develop/tune the OCR pipeline. Set in `.env`:

```bash
CAPTURE_MODE=file
TEST_IMAGE_PATH=test_frames/frame_001.jpg
```

`main.py` and `roi_calibrator.py` both respect `CAPTURE_MODE` - calibrate
against a screenshot the same way you would a live window, then run the
full pipeline against that same static frame repeatedly to iterate quickly
on preprocessing/threshold tuning.

`test_frames/` ships with your two uploaded screenshots (`frame_001.jpg`,
`frame_002.jpg` - remaining 43→41, the same match a few seconds apart). To
exercise the staleness/dedupe/one-way-merge logic in `state_tracker.py`
across a sequence rather than a single static frame:

```bash
CAPTURE_MODE=folder
TEST_FOLDER_PATH=test_frames
```

This cycles through every image in the folder in filename order (looping),
one per `grab_frame()` call - drop in more named `frame_003.jpg`,
`frame_004.jpg`, etc. as you collect more real screenshots to build out a
proper test sequence covering scroll-overlap, new eliminations, and players
dying.

Switch back to `CAPTURE_MODE=window` once you're ready to test against the
live mirrored phone.

## One-time calibration (per phone / per scrcpy window size)

With the BGMI team panel open on-screen:

```bash
python roi_calibrator.py
```

Click the 6 points as prompted, press `s` to save. This produces
`roi_profile.json` in **fractional coordinates**, so it keeps working even
if you later resize the scrcpy window — you only need to recalibrate if the
phone's screen aspect ratio itself changes (different phone model).

If your first live run shows names/eliminations getting cropped slightly
off, the sub-cell splits (`NAME_COL_START/END`, `ELIM_COL_START/END`,
`TEAM_NUM_COL_END` constants at the top of `roi_calibrator.py`) are the
knobs to nudge — they're fractions *within* a single team cell, tuned from
your screenshots but your device's font/DPI scaling may shift them slightly.

## Calibrate the alive/dead brightness threshold

`ALIVE_DIM_THRESHOLD` in `.env` needs a one-time tune against your actual
capture (scrcpy scaling and phone brightness shift the baseline). Easiest
way: temporarily call `alive_detector.debug_print_brightness()` inside the
per-row loop in `main.py`, run against a frame with a known mix of alive and
dead rows, and read off the printed luminance values — pick a threshold
between the two clusters.

## Run

```bash
python main.py
```

- Polls the `Remaining` counter cheaply every tick (`CAPTURE_INTERVAL_SEC`).
- Only runs the full 9-slot × 4-row OCR pass when `Remaining` changes, or
  every `FULL_OCR_MIN_INTERVAL_SEC` as a fallback — this is what keeps GPU
  load and API traffic reasonable instead of OCR'ing every frame.
- A monotonic-decrease check on `Remaining` discards stale/out-of-order
  frames (e.g. a mistimed scroll capture) before they can overwrite newer
  state.
- Only slots whose merged state actually changed get sent to the API —
  kills only ever increase, alive→dead is one-way, enforced locally in
  `state_tracker.py` in addition to whatever merge logic your Postgres
  webhook does server-side.
- Press `q` to quit.

## What's intentionally NOT built yet (next steps)

- **End-of-match results screen OCR.** This project only covers the live
  in-game overlay (`screen_type: "in_game_overlay"`). The results screen has
  a different layout — recommend calibrating it the same way (a second
  `roi_calibrator.py`-style profile) once you can share screenshots of it,
  then wiring a `screen_type: "match_results"` payload builder alongside
  `build_slot_payload()`.
- **Auto-detection of screen transitions** (lobby → in-game → results). Right
  now the client assumes it's always pointed at the in-game team panel.
  Simplest robust addition: template-match a fixed UI element unique to each
  screen state to auto-switch modes, or a manual hotkey trigger.
- **Server-side `live_match_state` staging table** — discussed earlier: keep
  live in-game reads separate from the authoritative `match_player_results`,
  and reconcile from the (higher-confidence, static) results screen at match
  end rather than trusting accumulated live reads. That's a Next.js/Postgres
  change, not part of this Python client, but worth doing before this feeds
  real prize-money results.

## Tuning loop

The CV/OCR parameter tuning (ROI pixel-nudging, CLAHE clip limits, the alive
threshold, fuzzy-match score cutoff) is inherently iterative against real
footage — that's the phase to hand to Antigravity or just run locally on
your ROG laptop with live BGMI matches, since it needs a tight edit→run→look
loop against your actual capture, not something to get right from a written
spec alone.
