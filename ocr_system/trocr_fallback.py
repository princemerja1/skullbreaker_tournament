"""
Second-opinion OCR for the hard cases only. PaddleOCR handles the bulk of
crops fast and accurately; this module only runs when a name's fuzzy-match
score against the known roster falls below FUZZY_MATCH_MIN_SCORE - i.e. the
handful of heavily decorated/stylized names per match, not all 40+ crops
per frame. Running a transformer-based single-line recognizer on everything
would be far too slow for real-time use; running it only on flagged
uncertain reads costs almost nothing and can rescue names PaddleOCR's
CRNN-style recognizer struggles with.

Lazily loaded: the model only loads into GPU memory the first time a
low-confidence case actually occurs, not at startup.
"""
import cv2
import numpy as np

import config

_model = None
_processor = None
_device = None
_disabled = False


def _ensure_loaded():
    global _model, _processor, _device, _disabled
    if _model is not None or _disabled:
        return

    print(f"[trocr_fallback] Loading {config.TROCR_MODEL_NAME} for the first time "
          f"(only happens once, on the first low-confidence match)...")

    try:
        import os
        os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
        import torch
        from transformers import TrOCRProcessor, VisionEncoderDecoderModel

        _device = "cuda" if (config.USE_GPU and torch.cuda.is_available()) else "cpu"
        _processor = TrOCRProcessor.from_pretrained(config.TROCR_MODEL_NAME)
        try:
            _model = VisionEncoderDecoderModel.from_pretrained(config.TROCR_MODEL_NAME).to(_device)
        except Exception as cuda_err:
            if _device != "cpu":
                print(f"[trocr_fallback] CUDA model placement failed ({cuda_err}), falling back to CPU...")
                _device = "cpu"
                _model = VisionEncoderDecoderModel.from_pretrained(config.TROCR_MODEL_NAME).to("cpu")
            else:
                raise cuda_err
        _model.eval()

        print(f"[trocr_fallback] Loaded successfully on {_device}.")
    except Exception as e:
        print(f"[trocr_fallback] Warning: Could not load PyTorch / transformers model ({e}). "
              f"Skipping TrOCR fallback. Set ENABLE_TROCR_FALLBACK=false in .env if not needed.")
        _disabled = True


def read_name(crop_bgr: np.ndarray) -> str:
    """
    Runs TrOCR on a raw (unpreprocessed) BGR name crop. TrOCR was trained on
    natural single-line text images, so skip PaddleOCR's CLAHE/threshold/
    binarization pipeline here - that preprocessing is tuned for PaddleOCR's
    recognizer, not this one. Feed it the cleanest possible color crop.
    """
    if not config.ENABLE_TROCR_FALLBACK:
        return ""

    _ensure_loaded()
    if _disabled or _model is None:
        return ""

    import torch
    from PIL import Image

    rgb = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2RGB)
    pil_img = Image.fromarray(rgb)

    pixel_values = _processor(images=pil_img, return_tensors="pt").pixel_values.to(_device)
    with torch.no_grad():
        generated_ids = _model.generate(pixel_values, max_new_tokens=32)
    text = _processor.batch_decode(generated_ids, skip_special_tokens=True)[0]
    return text.strip()
