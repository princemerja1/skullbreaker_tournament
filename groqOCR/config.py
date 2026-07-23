import os
from pathlib import Path

def parse_env_file(filepath: Path):
    if not filepath.exists():
        return
    with open(filepath, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if "=" in line:
                key, val = line.split("=", 1)
                key = key.strip()
                val = val.strip().strip('"').strip("'")
                if key and key not in os.environ:
                    os.environ[key] = val

# Try importing dotenv, or use native file parser fallback
try:
    from dotenv import load_dotenv
    env_path = Path(__file__).parent / ".env"
    root_env_path = Path(__file__).parent.parent / ".env.local"
    if env_path.exists():
        load_dotenv(env_path)
    if root_env_path.exists():
        load_dotenv(root_env_path)
except ImportError:
    parse_env_file(Path(__file__).parent / ".env")
    parse_env_file(Path(__file__).parent.parent / ".env.local")

# Vision API Configuration (Primary: Gemini Vision)
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.2-90b-vision-preview")

# Web Application API Sync Settings
SERVER_URL = os.getenv("SERVER_URL", "http://localhost:3000")
TOURNAMENT_SLUG = os.getenv("TOURNAMENT_SLUG", "skullbreaker-bgmi-championship")
ROUND_NAME = os.getenv("ROUND_NAME", "Match 1")

# Capture Settings
CAPTURE_WINDOW_TITLE = os.getenv("CAPTURE_WINDOW_TITLE", "OBS Studio") # Window title to capture or "Screen 1"
POLL_INTERVAL_SECONDS = float(os.getenv("POLL_INTERVAL", "5.0"))
DEBUG_SAVE_CROPS = os.getenv("DEBUG_SAVE_CROPS", "true").lower() == "true"
