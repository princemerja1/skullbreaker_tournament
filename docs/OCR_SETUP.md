# OCR & Computer Vision Subsystem Guide

This document details the architecture, setup, configuration, and operation of the autonomous Computer Vision and Optical Character Recognition (OCR) pipeline in `ocr_system/`.

---

## 1. Subsystem Architecture

The OCR subsystem automates scorecard processing from match end-screens, converting raw pixel data into verified tournament records, live OBS broadcast updates, and qualifier stage progressions.

```mermaid
flowchart TD
    RawImage[Match End-Screen Screenshot] --> Preprocessor[OpenCV Preprocessor: Contrast & Noise Removal]
    Preprocessor --> PaddleEngine[Primary Engine: PaddleOCR]

    PaddleEngine -->|Confidence >= 0.85| SlotParser[Regex & Slot Verification Parser]
    
    PaddleEngine -->|Confidence < 0.85| TesseractEngine[Secondary Fallback: Tesseract OCR]
    TesseractEngine -->|Confidence >= 0.80| SlotParser

    TesseractEngine -->|Confidence < 0.80| TrOCREngine[Tertiary Fallback: HuggingFace TrOCR]
    TrOCREngine -->|Confidence >= 0.75| SlotParser

    TrOCREngine -->|Unresolved / Low Res| VisionLLM[Multimodal Cloud Vision: Gemini / Groq]
    VisionLLM --> SlotParser

    SlotParser --> OperatorReview[Operator Review & DB Commit]
    OperatorReview -->|POST /api/match-update| NextBackend[Next.js Backend API]
```

---

## 2. Supported Engines & Providers

1. **PaddleOCR (Primary Local Engine)**:
   - High-throughput text detection (DBNet) and recognition (CRNN).
   - Operates on local CPU or NVIDIA GPU.
2. **Tesseract OCR (Secondary Offline Fallback)**:
   - Traditional LSTM-based OCR engine for high-contrast tabular crops.
   - Requires Tesseract binary in system PATH.
3. **TrOCR (Tertiary Deep Learning Fallback)**:
   - Vision Transformer model (`microsoft/trocr-base-stage1`) for distorted, low-contrast, or stylized game typography.
4. **Cloud Multimodal Vision LLMs (`ocr_system/vision_provider.py`)**:
   - **Google Gemini 2.5 Flash**: Fast multimodal inference for challenging screenshots.
   - **Groq Cloud Vision**: High-speed inference using `llama-3.2-11b-vision-preview`.

---

## 3. Installation & Environment Setup

### Prerequisites
- Python 3.10 to 3.12
- Tesseract OCR (Version 5.x)
- Visual C++ Build Tools (on Windows)

### Step 1: Create Virtual Environment
```bash
cd ocr_system
python -m venv venv

# Windows PowerShell:
.\venv\Scripts\Activate.ps1

# Linux / macOS:
source venv/bin/activate
```

### Step 2: Install Python Dependencies
```bash
pip install -r requirements.txt
```

### Step 3: Hardware Acceleration (Optional)
- **CPU (Default)**: Standard packages run cleanly on CPU without extra flags.
- **NVIDIA GPU (CUDA 11.8 / 12.x)**:
  ```bash
  pip install paddlepaddle-gpu==2.6.1.post120 -f https://www.paddlepaddle.org.cn/whl/windows/mkl/avx/stable.html
  ```

---

## 4. Operator Web Studio (`web_studio.py`)

Tournament operators can calibrate regions of interest (ROI) and audit OCR extractions via Streamlit:
```bash
streamlit run web_studio.py
```
Open [http://localhost:8501](http://localhost:8501) to:
- Test scorecard images with real-time bounding box overlays.
- Inspect confidence scores and extracted kill/placement numbers.
- Manually edit or confirm disputed scores before pushing to the tournament database.

---

## 5. Troubleshooting OCR Operations

- **Missing Tesseract**: Ensure `tesseract` is accessible in your system terminal (`tesseract --version`). On Windows, add `C:\Program Files\Tesseract-OCR` to system PATH.
- **Low Confidence Scores**: Ensure input images are at least 1080p without excessive JPEG compression artifacts. Use the Gemini/Groq Vision fallback for compressed mobile screenshots.
