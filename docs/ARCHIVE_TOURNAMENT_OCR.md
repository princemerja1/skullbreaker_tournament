# Historical Archive: Legacy Tournament OCR Prototype (`tournamnet_ocr`)

## Overview
This document preserves the architectural design, lessons learned, and historical context of the early `tournamnet_ocr` prototype before its consolidation into `ocr_system/`.

---

## Technical Composition
The early prototype explored real-time optical character recognition on live video streams and OBS window sources:
- **Engine**: Python 3.11 with FastAPI (`web_server.py`), OpenCV, and an early multi-region bounding box parser (`ocr_engine.py`).
- **Target Video Resolution**: 1080p stream frames with card slot anchoring.
- **Frontend Controller**: Lightweight browser UI (`public/index.html`, `public/app.js`, `public/style.css`) serving live detected slots via Server-Sent Events / WebSocket.

---

## Architectural Lessons & Reasons for Deprecation
1. **Hardcoded Crop Coordinates**: The prototype utilized fixed pixel bounding boxes tailored to a single streamer's aspect ratio and HUD scaling. Any change in broadcast layout invalidated detection.
2. **Heavy Dependencies & Duplication**: Maintained duplicate FastAPI web servers, raw test video frame dumps, and unoptimized model files.
3. **Evolution into `ocr_system/`**:
   - Replaced by dynamic ROI calibration (`roi_calibrator.py`, `roi_profile.json`).
   - Integrated state tracking and sequence voting (`state_tracker.py`).
   - Added hybrid recognition: fast local Tesseract OCR with lightweight TrOCR fallback (`trocr_fallback.py`) and multimodal Vision LLMs (`vision_provider.py`).

All active features, API synchronization endpoints (`/api/match-update`), and scoreboard data models are fully preserved in `ocr_system/`.

