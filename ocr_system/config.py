"""
Central config. Loads from .env and exposes typed constants.
Fails loudly if security-critical values are missing/default -
never silently run with a guessable API key.
"""
import os
import sys
from dotenv import load_dotenv

load_dotenv()


def _require(name: str) -> str:
    val = os.getenv(name)
    if not val:
        sys.exit(f"[config] Missing required env var: {name}. Copy .env.example to .env and fill it in.")
    return val


API_BASE_URL = _require("API_BASE_URL").rstrip("/")
OCR_API_KEY = _require("OCR_API_KEY")

if OCR_API_KEY in ("secret_key_123", "replace_with_real_key_never_the_default"):
    sys.exit("[config] OCR_API_KEY is still a placeholder/default value. Set a real key before running.")

MATCH_ID = _require("MATCH_ID")

SCRCPY_WINDOW_TITLE = os.getenv("SCRCPY_WINDOW_TITLE", "scrcpy")

# --- Capture source: "window" (live scrcpy) | "file" (single static image,
# re-read every loop - good for dev) | "folder" (cycles a sequence of test
# screenshots, good for testing staleness/dedupe logic across frames) ---
CAPTURE_MODE = os.getenv("CAPTURE_MODE", "window")
TEST_IMAGE_PATH = os.getenv("TEST_IMAGE_PATH", "test_frames/sample.jpg")
TEST_FOLDER_PATH = os.getenv("TEST_FOLDER_PATH", "test_frames")

USE_GPU = os.getenv("USE_GPU", "true").lower() == "true"
PADDLE_LANG = os.getenv("PADDLE_LANG", "en")
CUSTOM_REC_MODEL_PATH = os.getenv("CUSTOM_REC_MODEL_PATH", "")

ROI_PROFILE = os.getenv("ROI_PROFILE", "roi_profile.json")

CAPTURE_INTERVAL_SEC = float(os.getenv("CAPTURE_INTERVAL_SEC", "0.5"))
FULL_OCR_MIN_INTERVAL_SEC = float(os.getenv("FULL_OCR_MIN_INTERVAL_SEC", "1.0"))
ALIVE_DIM_THRESHOLD = int(os.getenv("ALIVE_DIM_THRESHOLD", "28"))
FUZZY_MATCH_MIN_SCORE = int(os.getenv("FUZZY_MATCH_MIN_SCORE", "70"))

# --- Debugging ---
# When true: prints raw OCR text (before digit-filtering) for every grid
# cell's team-number crop, whether it matched a cached room_slot, and saves
# each crop to debug_crops/ so you can visually inspect exactly what the
# ROI is capturing. This is the tool for diagnosing "only N of 9 detected".
DEBUG_MODE = os.getenv("DEBUG_MODE", "false").lower() == "true"

# --- TrOCR second-opinion fallback ---
# Only invoked for names that fail to fuzzy-match confidently against the
# known roster (score < FUZZY_MATCH_MIN_SCORE). Lazily loaded - has zero
# cost unless a low-confidence case actually occurs. Keep off by default
# since it adds a transformers/torch dependency; turn on once you've hit
# real accuracy limits with PaddleOCR alone on your hardest names.
ENABLE_TROCR_FALLBACK = os.getenv("ENABLE_TROCR_FALLBACK", "false").lower() == "true"
TROCR_MODEL_NAME = os.getenv("TROCR_MODEL_NAME", "microsoft/trocr-base-printed")

# Fixed by BGMI's in-game team panel layout - do not change unless Krafton
# changes the UI.
GRID_ROWS = 3
GRID_COLS = 3
ROWS_PER_SLOT = 4  # leader + 3 teammates
