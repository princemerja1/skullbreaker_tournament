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
  nothing else in frame for the recognizer to output. `translate=True` also
  maps commonly-confused letterforms (B/O/I/l/|) to their digit lookalikes
  before parsing, for tight single-value crops like the team number.
"""
import glob
import os
import re
import sys
from pathlib import Path

# On Windows, PaddlePaddle's GPU build needs CUDA/cuDNN DLLs discoverable via
# os.add_dll_directory() (Python 3.8+ no longer searches PATH for DLLs).
# Don't hardcode one drive/CUDA version - that breaks the moment this runs on
# a different machine (e.g. a friend's 4050/4060 laptop with CUDA installed
# elsewhere, or a different version). Instead: check the CUDA_PATH env var
# NVIDIA's installer sets, then fall back to scanning common install roots.
if sys.platform == "win32":
    _cuda_dirs_to_try = []

    env_cuda = os.environ.get("CUDA_PATH")
    if env_cuda:
        _cuda_dirs_to_try.append(os.path.join(env_cuda, "bin"))

    for drive in ("C:", "D:"):
        _cuda_dirs_to_try.extend(
            glob.glob(f"{drive}\\Program Files\\NVIDIA GPU Computing Toolkit\\CUDA\\v*\\bin")
        )

    for cuda_bin in _cuda_dirs_to_try:
        if os.path.isdir(cuda_bin):
            try:
                os.add_dll_directory(cuda_bin)
            except (OSError, ValueError):
                pass

    # pip-installed nvidia-cudnn-cu11 / nvidia-cublas-cu11 wheels ship their
    # own DLLs under site-packages - add those too if present.
    for pkg_name in ("cudnn", "cublas"):
        try:
            pkg = __import__(f"nvidia.{pkg_name}", fromlist=[pkg_name])
            bin_dir = Path(pkg.__file__).parent / "bin"
            if bin_dir.exists():
                os.add_dll_directory(str(bin_dir))
        except ImportError:
            pass

import numpy as np
from paddleocr import PaddleOCR

import config

_DIGIT_RE = re.compile(r"\d+")

_DIGIT_CONFUSION_TABLE = str.maketrans({
    "B": "8", "b": "8",
    "O": "0", "o": "0",
    "I": "1", "i": "1", "l": "1", "|": "1",
})


class OcrEngine:
    def __init__(self):
        kwargs = {
            "use_angle_cls": False,   # BGMI UI text is never rotated - skip for speed
            "lang": config.PADDLE_LANG,
            "use_gpu": config.USE_GPU,
            "show_log": False,
            "det_db_box_thresh": 0.4,  # slightly lower than default: small crops, thin fonts
            "rec_batch_num": 8,
        }
        if config.CUSTOM_REC_MODEL_PATH and os.path.exists(config.CUSTOM_REC_MODEL_PATH):
            kwargs["rec_model_dir"] = config.CUSTOM_REC_MODEL_PATH
            dict_path = "low_confidence_crops/custom_dict.txt"
            if os.path.exists(dict_path):
                kwargs["rec_char_dict_path"] = dict_path
            print(f"[ocr_engine] Loaded custom fine-tuned model from: {config.CUSTOM_REC_MODEL_PATH}")

        self._ocr = PaddleOCR(**kwargs)

    def read_text(self, img_bgr: np.ndarray, det: bool = True) -> str:
        """Returns best-guess text string from a crop, or '' if nothing detected.
        det=True runs full detection+recognition (use for names, where text
        position within the crop can vary). det=False skips detection and
        recognizes the whole crop as one text region directly - faster and
        more reliable for tight, pre-cropped single-value regions like a
        digit counter, where you already know there's exactly one thing to read."""
        result = self._ocr.ocr(img_bgr, det=det, cls=False)
        if not result or not result[0]:
            return ""
        if det:
            # result[0] is a list of [box, (text, confidence)] - concatenate all
            # detected fragments left-to-right in case the name got split.
            fragments = sorted(result[0], key=lambda r: r[0][0][0])  # sort by x of top-left point
            text = "".join(frag[1][0] for frag in fragments)
        else:
            # When det=False, result[0] is a list of (text, confidence) tuples directly.
            # Example: [('06', 0.99)]
            text = result[0][0][0]
        return text.strip()

    def read_digits(self, img_bgr: np.ndarray, det: bool = False, translate: bool = True) -> int | None:
        """Returns an int parsed from a digit crop, or None if nothing legible.
        translate=True (default) maps commonly-confused letterforms to digits
        first - worth keeping on for team numbers/elimination counts, since
        those crops should never legitimately contain letters."""
        raw = self.read_text(img_bgr, det=det)

        # Strip leading slashes (/), vertical bars (|), and punctuation delimiters FIRST
        # so '/2' becomes '2' (not '12') and '/1' becomes '1' (not '11').
        raw_cleaned = re.sub(r"^[/\s|\\:\-\.]+", "", raw)

        if translate:
            raw_cleaned = raw_cleaned.translate(_DIGIT_CONFUSION_TABLE)

        match = _DIGIT_RE.search(raw_cleaned)
        if not match:
            return None
        try:
            return int(match.group())
        except ValueError:
            return None
