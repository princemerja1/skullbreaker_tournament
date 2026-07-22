"""
Alive/dead status must NEVER depend on OCR confidence - it's a deterministic
visual signal (dimmed text = eliminated), so we read it as a pixel-brightness
measurement, not a text-recognition problem. This is faster and far more
reliable than trying to OCR a "status".

Calibration note: ALIVE_DIM_THRESHOLD in config/.env needs a one-time tune
per capture setup (scrcpy scaling, phone brightness settings can shift the
baseline). Run `python alive_detector.py` standalone while pointed at a
known frame with a mix of alive/dead rows to print observed values and help
you pick a good threshold.
"""
import cv2
import numpy as np

import config


def is_row_alive(name_crop_bgr: np.ndarray, threshold: int = None) -> bool:
    """
    Checks if a player row is alive based on the peak pixel brightness (max value)
    in the name crop. Alive players have white text (peak brightness ~255), while
    eliminated players have dimmed text (peak brightness < 95).
    Using peak brightness is independent of the player name length, unlike mean luminance.
    """
    threshold = threshold if threshold is not None else config.ALIVE_DIM_THRESHOLD
    gray = cv2.cvtColor(name_crop_bgr, cv2.COLOR_BGR2GRAY)
    peak_brightness = int(np.max(gray)) if gray.size > 0 else 0
    return peak_brightness >= threshold


def debug_print_brightness(name_crop_bgr: np.ndarray, label: str = ""):
    gray = cv2.cvtColor(name_crop_bgr, cv2.COLOR_BGR2GRAY)
    b = int(np.max(gray)) if gray.size > 0 else 0
    print(f"[alive_detector] {label} peak_brightness={b} "
          f"(current threshold={config.ALIVE_DIM_THRESHOLD}) "
          f"-> {'ALIVE' if b >= config.ALIVE_DIM_THRESHOLD else 'DEAD'}")


if __name__ == "__main__":
    print(
        "This module is normally imported, not run directly. To calibrate:\n"
        "1. Add temporary debug_print_brightness() calls in main.py's per-row loop.\n"
        "2. Run main.py against a frame with known alive AND known dead rows.\n"
        "3. Pick a threshold between the two clusters of printed values and set\n"
        "   ALIVE_DIM_THRESHOLD in your .env accordingly."
    )
