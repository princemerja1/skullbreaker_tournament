import sys
import os
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import config
from groq_vision import GroqVisionOCR

def test_api():
    print("🔍 Testing Groq API Key and Connection...")
    if not config.GROQ_API_KEY:
        print("❌ Error: GROQ_API_KEY is not set in groqOCR/.env")
        print("Please open groqOCR/.env and add your Groq API key.")
        return False

    print(f"🔑 Key detected: {config.GROQ_API_KEY[:6]}...{config.GROQ_API_KEY[-4:]}")
    print(f"🤖 Model: {config.GROQ_MODEL}")
    
    ocr = GroqVisionOCR()
    print("✅ Groq Vision OCR Engine Initialized Successfully!")
    return True

if __name__ == "__main__":
    test_api()
