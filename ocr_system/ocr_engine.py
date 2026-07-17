"""
Thin wrapper around PaddleOCR.

Two logical modes, both using the SAME underlying model (loading two
PaddleOCR instances would double GPU memory for no benefit):

- read_text(): general player-name OCR, detection+recognition.
- read_digits(): for team numbers / elimination counts / remaining counters.
  We still run full rec, but post-filter output to digits only via regex,
  since PaddleOCR doesn't expose a hard character whitelist the way
  Tesseract's -c tessedit_char_whitelist does. In practice this is reliable
  because these crops are tightly bound to just the digit(s) - there's
  nothing else in frame for the recognizer to output.
"""
import re

import os
import sys

# On Windows Python 3.8+, DLL paths need to be added explicitly via os.add_dll_directory
if sys.platform == "win32":
    # 1. Add system CUDA bin directory
    cuda_path = r"D:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v11.8\bin"
    if os.path.exists(cuda_path):
        os.add_dll_directory(cuda_path)
    
    # 2. Add nvidia-cudnn-cu11 and nvidia-cublas-cu11 if installed via pip
    try:
        import nvidia.cudnn
        import nvidia.cublas
        from pathlib import Path
        
        cudnn_bin = Path(nvidia.cudnn.__file__).parent / "bin"
        if cudnn_bin.exists():
            os.add_dll_directory(str(cudnn_bin))
            
        cublas_bin = Path(nvidia.cublas.__file__).parent / "bin"
        if cublas_bin.exists():
            os.add_dll_directory(str(cublas_bin))
    except ImportError:
        pass

import numpy as np
from paddleocr import PaddleOCR

import config

_DIGIT_RE = re.compile(r"\d+")


class OcrEngine:
    def __init__(self):
        self._ocr = PaddleOCR(
            use_angle_cls=False,   # BGMI UI text is never rotated - skip for speed
            lang=config.PADDLE_LANG,
            use_gpu=config.USE_GPU,
            show_log=False,
            det_db_box_thresh=0.4,  # slightly lower than default: small crops, thin fonts
            rec_batch_num=8,
        )

    def read_text(self, img_bgr: np.ndarray) -> str:
        """Returns best-guess text string from a name crop, or '' if nothing detected."""
        result = self._ocr.ocr(img_bgr, cls=False)
        if not result or not result[0]:
            return ""
        # result[0] is a list of [box, (text, confidence)] - concatenate all
        # detected fragments left-to-right in case the name got split.
        fragments = sorted(result[0], key=lambda r: r[0][0][0])  # sort by x of top-left point
        text = "".join(frag[1][0] for frag in fragments)
        return text.strip()

    def read_digits(self, img_bgr: np.ndarray) -> int | None:
        """Returns an int parsed from digit crop, or None if nothing legible."""
        raw = self.read_text(img_bgr)
        match = _DIGIT_RE.search(raw)
        if not match:
            return None
        try:
            return int(match.group())
        except ValueError:
            return None
