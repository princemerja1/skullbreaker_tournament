# 🚀 groqOCR - BGMI Groq Vision LLM OCR System

A high-performance Vision LLM OCR engine for **Battlegrounds Mobile India (BGMI)** and esports scoreboards built using **Groq Cloud Vision API** (`llama-3.2-11b-vision-preview`).

---

## 🌟 Key Features

1. **Groq Vision Powered**: Extracts complete BGMI scoreboard ranks, team names, total finishes, placement points, total points, and MVP player stats directly from screenshots in < 1 second.
2. **Automatic OBS & Web Sync**: Automatically posts extracted match results to the web application backend (`/api/match-update`) to update OBS overlays in real time.
3. **Live Screen Capture Loop**: Monitors primary display or OBS window every N seconds and automatically processes end-of-match scoreboards.
4. **Single Image File Mode**: Easily test and process static screenshot files directly from the command line.

---

## 📁 Directory Structure

```text
groqOCR/
├── config.py           # System configuration & environment variable loader
├── groq_vision.py      # Groq Vision API client & BGMI structured JSON prompt
├── capture.py          # Fast screen capture utility (mss & PIL)
├── api_sync.py         # Web app backend API sync client
├── main.py             # Main CLI runner & live monitoring loop
├── test_groq.py        # Diagnostic test script
├── .env                # Local API key configuration
├── .env.example        # Environment template
└── requirements.txt    # Python dependencies
```

---

## ⚡ Quick Setup Guide

### 1. Install Dependencies
```bash
cd groqOCR
pip install -r requirements.txt
```

### 2. Configure Groq API Key
Edit the `.env` file inside the `groqOCR` directory and add your Groq API key:
```env
GROQ_API_KEY=gsk_your_actual_groq_api_key_here
GROQ_MODEL=llama-3.2-11b-vision-preview
SERVER_URL=http://localhost:3000
TOURNAMENT_SLUG=skullbreaker-bgmi-championship
ROUND_NAME=Match 1
```

### 3. Test API Key
If you are inside the `groqOCR` folder:
```bash
python test_groq.py
```
If you are in the project root directory:
```bash
python groqOCR/test_groq.py
```

### 4. Run the Engine
If you are inside the `groqOCR` folder:
```bash
python main.py
```
If you are in the project root directory:
```bash
python groqOCR/main.py
```
