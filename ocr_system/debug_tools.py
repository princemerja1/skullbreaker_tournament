"""
When config.DEBUG_MODE is on, saves every OCR'd crop to debug_crops/ with a
descriptive filename, so you can open the folder and SEE exactly what pixels
each ROI is capturing - the fastest way to diagnose a misaligned crop versus
guessing from console output alone.
"""
import os

import cv2

import config

_DEBUG_DIR = "debug_crops"
_LOW_CONF_DIR = "low_confidence_crops"


def save_crop(img, label: str):
    if not config.DEBUG_MODE:
        return
    os.makedirs(_DEBUG_DIR, exist_ok=True)
    path = os.path.join(_DEBUG_DIR, f"{label}.png")
    cv2.imwrite(path, img)


def save_low_confidence_crop(img, raw_text: str, score: float, matched_name: str | None = None):
    """
    Saves crop images where fuzzy match score is low (< 80%) to automatically
    build a real-world test dataset of tricky player names.
    """
    if img is None or img.size == 0:
        return
    os.makedirs(_LOW_CONF_DIR, exist_ok=True)
    import time
    clean_text = "".join(c for c in raw_text if c.isalnum()) or "empty"
    timestamp = int(time.time() * 1000)
    score_int = int(score)
    filename = f"score{score_int:02d}_{clean_text}_{timestamp}.png"
    path = os.path.join(_LOW_CONF_DIR, filename)
    cv2.imwrite(path, img)
