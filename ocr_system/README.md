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

## 🚀 1-Click Setup & 1-Click Run (For Quick Setup on Any PC)

This OCR system is fully portable and auto-configures itself for any PC or laptop (NVIDIA GPU RTX 20/30/40 series, GTX series, or CPU fallback).

### 1. One-Click Setup & Model Pre-download
Double click `setup.bat` (or run in terminal):
```cmd
setup.bat
```
This automatically:
- Creates a Python virtual environment (`venv`).
- Auto-detects the system's NVIDIA GPU / CUDA driver version (`CUDA 12.x`, `CUDA 11.x`, or CPU).
- Installs optimal `paddlepaddle-gpu` (or CPU `paddlepaddle`), `torch`, and all dependencies.
- **Pre-downloads all neural network model weights** (PaddleOCR and TrOCR) so the system runs smoothly without download stalls during live streams.

### 2. One-Click Run
Double click `run.bat` (or run in terminal):
```cmd
run.bat
```
This activates the virtual environment, loads your `.env` settings, and launches `main.py` live.

### 3. One-Click Web Studio & ROI Calibrator
Double click `run_web_studio.bat` to launch the interactive Web Studio on `http://localhost:5000`.

---

## Manual Setup (Alternative)

```bash
python -m venv venv
venv\Scripts\activate          # Windows
python setup_env.py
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

**Click 8 points in order:**
1-2. Grid top-left / bottom-right (just inside the "05" box, and bottom-right of the last card)
3-4. "Remaining" number top-left / bottom-right
5-6. "Team" count number top-left / bottom-right
7-8. Zone/stage indicator top-left / bottom-right (bottom-right of screen, e.g. "Stage 2")

**Two tuning modes after the 8 clicks, toggle with `M`:**

**Corner Nudge mode (default)** — independently move any single one of the 8 corner points by small pixel steps, instead of being stuck with whatever precision your mouse click landed at on a scaled-down display. Since every box (grid, Remaining, Team count, Zone stage) is defined by 2 corners, nudging each corner independently gives you full independent control over that box's width AND height on every side:
- `1`-`8` — select which corner point to nudge (turns yellow)
- `W` / `A` / `X` / `D` — nudge the selected point up / left / down / right
- `-` / `=` — decrease/increase how many pixels each nudge press moves

**Layout Tuning mode** — the derived sub-cell ratios (column/row gaps, team-number box size, name/elimination column boundaries, leader row height) through one consistent cursor:
- `TAB` or `N` — select next parameter
- `B` — select previous parameter
- `[` / `]` — decrease/increase the currently selected parameter

Both modes: `S` save, `R` reset all 8 points, `Q` quit without saving.

The name column always starts right after wherever you set the team-number width, plus a small fixed margin - so widening it can never make it overlap the player name text.

Adding a new tunable parameter later (say, a per-column width adjustment) just means adding one entry to the `PARAMS` list at the top of `roi_calibrator.py` - the cursor/key handling is generic and doesn't need touching.

**Why this matters**: BGMI's card grid has real spacing between cards, not zero-gap edge-to-edge cells. Getting the gap ratios right is what fixes "some slots detected, others not" - a wrong gap ratio causes cumulative drift as you move right/down through the grid, so nearby cells look fine while farther ones land on the wrong content entirely.

After the 8 points and tuning, you'll be prompted to optionally add named custom regions (press Enter to skip). This is the extension point for anything else you want tracked later (kill-feed box, timer, etc.) without writing new code - see "Adding new trackable regions" below.

If names/eliminations still look slightly cropped after this, the sub-cell splits (`NAME_COL_START/END`, `ELIM_COL_START/END`, `TEAM_NUM_COL_END` constants at the top of `roi_calibrator.py`) are the next knob - fractions *within* a single team cell.

## Diagnosing missed or misread slots

Set in `.env`:
```
DEBUG_MODE=true
```

Then run `main.py`. For every one of the 9 grid cells, every run now prints:
- The raw OCR text read from the team-number crop, before digit parsing
- Whether that number matched a registered `room_slot` for this match
- Per-row: raw OCR'd name, fuzzy-match result + score, elimination count, alive/dead

Every crop it OCR's also gets saved to `debug_crops/` as PNGs (e.g.
`r0c2_teamnum_raw.png`) - open that folder and look directly at what pixels
each ROI captured. This is the fast path to fixing a bad crop instead of
guessing from console numbers alone: if a slot's `teamnum_raw.png` shows half
a digit or the wrong cell's content, that's a calibration issue (see gap
tuning above); if the crop looks correct but OCR still misreads it, that's a
preprocessing/threshold issue instead.

## Adding new trackable regions (e.g. kill-feed, timer)

Re-run `python roi_calibrator.py`, and when prompted after the 8 core points,
type a name (e.g. `kill_feed`) and click its top-left/bottom-right corners.
It gets saved into the profile and automatically OCR'd + attached to every
payload under a `"custom"` key - `{"custom": {"kill_feed": "<raw text>"}}` -
with zero code changes. Your Next.js `/api/match-update` handler currently
won't do anything with unrecognized payload fields, so wire up handling
there once you're ready to act on it.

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

## Known tricky case: two-digit team numbers with repeated digits (e.g. "11")

Two identical adjacent glyphs (like "11") are more prone to OCR misreads than
visually distinct pairs (like "10", which reads fine even at a tight crop) -
a recognizer given zero margin around two identical narrow strokes can
perceive them as one bolder character. Three things address this together:
1. Team-number OCR uses full detection (`det=True`), same as eliminations counts, rather than the faster but more failure-prone single-blob mode.
2. Digit crops get a small padding border before preprocessing, giving the recognizer visual room to see two separate glyphs.
3. If you still see this in `debug_crops/`, widen the team-number box with `V` during calibration - see the calibration section above.

If a slot's OCR read doesn't match any registered `room_slot`, the system
logs it and skips that slot rather than guessing - it will never silently
substitute a different team number, even if a numeric coincidence exists.

## TrOCR second-opinion fallback (optional, for the hardest names)

PaddleOCR handles the large majority of crops fast and accurately. For the
minority of heavily-decorated names that fail to fuzzy-match your roster
confidently (score below `FUZZY_MATCH_MIN_SCORE`), you can enable a second
opinion from TrOCR - a transformer model built specifically for recognizing
single pre-cropped text lines, which is a closer match to your per-field
crop style than PaddleOCR's document-oriented recognizer.

**This is off by default** - it adds a `torch` + `transformers` dependency
and is only worth turning on once you've hit real accuracy limits with
PaddleOCR alone, since it never runs on the crops that already match fine.

Enable it:
```
ENABLE_TROCR_FALLBACK=true
```
Install the extra dependencies (see the commented block in `requirements.txt`
for the right `torch` install command for your CUDA version):
```bash
pip install transformers Pillow
pip install torch --index-url https://download.pytorch.org/whl/cu121
```

How it behaves: for each name, PaddleOCR's read is tried first. Only if that
fails to confidently match the known roster does the same crop get sent to
TrOCR for a second attempt, and the fallback result is used only if it
scores strictly better than PaddleOCR's original attempt - a worse second
opinion never overrides a decent primary read. The model loads lazily on
first use (a few seconds, one time only), not at startup, so leaving this
enabled costs nothing on matches where every name already resolves cleanly.

With `DEBUG_MODE=true`, any slot resolved via the fallback shows `[via
trocr]` in the debug output, so you can see exactly how often it's actually
being used.
