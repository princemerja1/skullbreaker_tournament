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

    # pip-installed nvidia-* wheels ship their own DLLs under site-packages
    for pkg_name in ("cudnn", "cublas", "cuda_runtime", "cuda_nvrtc"):
        try:
            pkg = __import__(f"nvidia.{pkg_name}", fromlist=[pkg_name])
            bin_dir = Path(pkg.__file__).parent / "bin"
            if bin_dir.exists():
                os.add_dll_directory(str(bin_dir))
        except (ImportError, AttributeError, OSError):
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
        use_gpu = config.USE_GPU
        base_kwargs = {
            "use_angle_cls": False,   # BGMI UI text is never rotated - skip for speed
            "lang": config.PADDLE_LANG,
            "show_log": False,
            "det_db_box_thresh": 0.4,  # slightly lower than default: small crops, thin fonts
            "rec_batch_num": 8,
        }

        # 1. Base PaddleOCR instance with fail-safe GPU -> CPU fallback
        if use_gpu:
            try:
                self._ocr = PaddleOCR(use_gpu=True, **base_kwargs)
                print("[ocr_engine] PaddleOCR initialized successfully with GPU acceleration.")
            except Exception as e:
                print(f"[ocr_engine] WARNING: GPU initialization failed ({e}). Falling back to CPU mode.")
                use_gpu = False
                self._ocr = PaddleOCR(use_gpu=False, **base_kwargs)
        else:
            self._ocr = PaddleOCR(use_gpu=False, **base_kwargs)
            print("[ocr_engine] PaddleOCR initialized in CPU mode.")

        # 2. Custom fine-tuned recognition engine for player names
        self._name_ocr = self._ocr
        if config.CUSTOM_REC_MODEL_PATH and os.path.exists(config.CUSTOM_REC_MODEL_PATH):
            custom_kwargs = {
                **base_kwargs,
                "use_gpu": use_gpu,
                "rec_model_dir": config.CUSTOM_REC_MODEL_PATH,
            }
            dict_path = "low_confidence_crops/custom_dict.txt"
            if os.path.exists(dict_path):
                custom_kwargs["rec_char_dict_path"] = dict_path
            try:
                self._name_ocr = PaddleOCR(**custom_kwargs)
                print(f"[ocr_engine] Loaded custom fine-tuned model for player names from: {config.CUSTOM_REC_MODEL_PATH}")
            except Exception as e:
                print(f"[ocr_engine] WARNING: Custom model loading failed ({e}). Falling back to base model.")
                self._name_ocr = self._ocr

    def read_text(self, img_bgr: np.ndarray, det: bool = True) -> str:
        """Returns best-guess text string from a player name crop."""
        result = self._name_ocr.ocr(img_bgr, det=det, cls=False)
        if not result or not result[0]:
            return ""
        if det:
            fragments = sorted(result[0], key=lambda r: r[0][0][0])
            text = "".join(frag[1][0] for frag in fragments)
        else:
            text = result[0][0][0]
        return text.strip()

    def read_digits(self, img_bgr: np.ndarray, det: bool = False, translate: bool = True) -> int | None:
        """Returns an int parsed from a digit crop using base PaddleOCR."""
        result = self._ocr.ocr(img_bgr, det=det, cls=False)
        if not result or not result[0]:
            return None
        raw = result[0][0][0] if not det else "".join(frag[1][0] for frag in sorted(result[0], key=lambda r: r[0][0][0]))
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
