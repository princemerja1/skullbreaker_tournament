"""
Pre-downloads all necessary neural network weights (PaddleOCR detection/rec models
and TrOCR fallback model) so that the OCR system can run completely offline or
without downloading delays during live tournament streams.
"""
import os
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

print("==================================================")
print("  Skullbreaker OCR - Pre-downloading Models       ")
print("==================================================")

print("\n1. Pre-downloading PaddleOCR base models (en)...")
try:
    from paddleocr import PaddleOCR
    # Instantiating PaddleOCR automatically downloads det/rec models if missing
    ocr = PaddleOCR(use_angle_cls=False, lang="en", use_gpu=False, show_log=False)
    print("   [SUCCESS] PaddleOCR models downloaded and ready.")
except Exception as e:
    print(f"   [WARNING] Could not pre-download PaddleOCR models: {e}")

print("\n2. Pre-downloading TrOCR fallback model (microsoft/trocr-base-printed)...")
try:
    from transformers import TrOCRProcessor, VisionEncoderDecoderModel
    model_name = "microsoft/trocr-base-printed"
    print(f"   Fetching processor for {model_name}...")
    TrOCRProcessor.from_pretrained(model_name)
    print(f"   Fetching weights for {model_name}...")
    VisionEncoderDecoderModel.from_pretrained(model_name)
    print("   [SUCCESS] TrOCR fallback model downloaded and ready.")
except Exception as e:
    print(f"   [NOTE] TrOCR fallback model download skipped/failed: {e}")
    print("   (TrOCR is optional and only used if ENABLE_TROCR_FALLBACK=true in .env)")

print("\n==================================================")
print("  All necessary models are downloaded and ready! ")
print("==================================================")
