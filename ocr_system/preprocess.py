"""
Preprocessing tuned for the two specific accuracy problems in this project:

1. Dead players' names are dimmed (lower contrast/brightness) - a fixed
   global threshold either loses dim text or blows out bright text. CLAHE
   (adaptive local histogram equalization) normalizes both to a similar
   readable range before thresholding.

2. Stylish names full of decorative Unicode symbols - not solved here at
   the pixel level, that's handled downstream by matcher.py's normalization
   + fuzzy match against the known (small) roster. This module's job is
   just to make whatever characters ARE present as legible as possible.
"""
import cv2
import numpy as np


def upscale(img: np.ndarray, factor: float = 3.0) -> np.ndarray:
    h, w = img.shape[:2]
    return cv2.resize(img, (int(w * factor), int(h * factor)), interpolation=cv2.INTER_CUBIC)


def clahe_normalize(gray: np.ndarray) -> np.ndarray:
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
    return clahe.apply(gray)


def prep_text_region(img_bgr: np.ndarray) -> np.ndarray:
    """
    Full pipeline for name / general text crops:
    grayscale -> CLAHE -> denoise -> adaptive threshold -> upscale.
    Returns a 3-channel BGR image (PaddleOCR expects BGR/RGB, not single channel)
    so we convert back at the end.
    """
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    normalized = clahe_normalize(gray)
    denoised = cv2.fastNlMeansDenoising(normalized, h=7)
    thresh = cv2.adaptiveThreshold(
        denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 21, 5
    )
    upscaled = upscale(thresh, 3.0)
    return cv2.cvtColor(upscaled, cv2.COLOR_GRAY2BGR)


def prep_digit_region(img_bgr: np.ndarray, pad: int = 6) -> np.ndarray:
    """
    Tighter pipeline for small digit crops (team number, elimination count,
    remaining/team counters). These are high-contrast in the source UI, so
    we skip aggressive denoising (which can erode thin digit strokes) and
    rely more on upscale + CLAHE + Otsu threshold.

    `pad` adds a border of replicated edge pixels before any processing.
    This matters specifically for repeated-digit cases (e.g. "11") - a
    recognizer given a crop with zero margin around two identical narrow
    strokes can merge them into what it reads as one bold character. A
    small margin gives it visual room to see them as two separate glyphs.
    """
    if pad > 0:
        img_bgr = cv2.copyMakeBorder(img_bgr, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    normalized = clahe_normalize(gray)
    upscaled = upscale(normalized, 4.0)
    _, thresh = cv2.threshold(upscaled, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    return cv2.cvtColor(thresh, cv2.COLOR_GRAY2BGR)


def mean_luminance(img_bgr: np.ndarray) -> float:
    """Used by alive_detector.py - raw (non-thresholded) brightness of a name
    region, to distinguish dimmed (dead) rows from full-brightness (alive) rows."""
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    return float(np.mean(gray))
