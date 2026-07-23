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
from preprocess import mean_luminance


def is_row_alive(name_crop_bgr: np.ndarray, threshold: int = None) -> bool:
    """
    Dual-check for alive status:
    1. Overall mean luminance of the crop (white text on dark card = 30..50 for alive, 14..22 for dead/empty).
    2. Peak text pixel brightness (95th percentile luminance).
    """
    if name_crop_bgr is None or name_crop_bgr.size == 0:
        return False

    threshold = threshold if threshold is not None else config.ALIVE_DIM_THRESHOLD
    gray = cv2.cvtColor(name_crop_bgr, cv2.COLOR_BGR2GRAY)
    mean_lum = float(np.mean(gray))
    peak_lum = float(np.percentile(gray, 95))

    return mean_lum >= threshold or (peak_lum >= 170 and mean_lum >= 25)


def debug_print_brightness(name_crop_bgr: np.ndarray, label: str = ""):
    b = mean_luminance(name_crop_bgr)
    print(f"[alive_detector] {label} mean_luminance={b:.1f} "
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
