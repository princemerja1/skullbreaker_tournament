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


def save_crop(img, label: str):
    if not config.DEBUG_MODE:
        return
    os.makedirs(_DEBUG_DIR, exist_ok=True)
    path = os.path.join(_DEBUG_DIR, f"{label}.png")
    cv2.imwrite(path, img)
