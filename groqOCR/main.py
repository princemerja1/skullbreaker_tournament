import sys
import os
import json
import time
from pathlib import Path

# Fix Windows cp1252 console encoding
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# Ensure local imports work cleanly
sys.path.insert(0, str(Path(__file__).parent))

import config
from gemini_vision import GeminiVisionOCR
from capture import ScreenCapture
from api_sync import WebAppSync

def print_banner():
    print("=" * 65)
    print("       SkullBreaker BGMI Gemini Vision OCR Engine       ")
    print("=" * 65)
    print(f" Engine      : Gemini 2.5 Flash Vision AI")
    print(f" Target Web  : {config.SERVER_URL}")
    print(f" Match ID    : {config.MATCH_ID or '[Not Set - Set MATCH_ID in .env]'}")
    print("=" * 65)

def get_effective_match_id() -> str:
    if config.MATCH_ID:
        return config.MATCH_ID
    match_id = input("\nEnter Supabase Match ID (UUID) for update: ").strip()
    return match_id

def process_file_mode(ocr_engine: GeminiVisionOCR, sync_client: WebAppSync, image_path: str):
    if not os.path.exists(image_path):
        print(f"\n[Error] Image file not found: {image_path}")
        return

    print(f"\n[Processing] Extracting BGMI scoreboard with Gemini 2.5 Flash Vision AI: {image_path}")
    start_time = time.time()
    result = ocr_engine.extract_bgmi_scoreboard(image_path)
    elapsed = time.time() - start_time

    if "error" in result:
        print(f"[Failed] ({elapsed:.2f}s):", result["error"])
        if "details" in result:
            print("Details:", result["details"])
        return

    print(f"[Success] Gemini Vision OCR completed in {elapsed:.2f}s!")
    print("\n--- Extracted BGMI Match Results ---")
    print(json.dumps(result, indent=2, ensure_ascii=False))

    # Ask if user wants to push to Web App & OBS
    push = input("\nPush results to Web App using Match ID? (y/n): ").strip().lower()
    if push == 'y':
        match_id = get_effective_match_id()
        if not match_id:
            print("[Error] Match ID is required to push updates.")
            return
        sync_res = sync_client.push_match_results(match_id, result)
        print("Sync Status:", sync_res)

def live_monitor_mode(ocr_engine: GeminiVisionOCR, sync_client: WebAppSync):
    match_id = get_effective_match_id()
    if not match_id:
        print("[Error] Match ID is required for live monitor sync.")
        return

    capturer = ScreenCapture()
    print(f"\n[Monitoring] Starting Live Screen Capture Loop for Match ID: {match_id} (Polling every {config.POLL_INTERVAL_SECONDS}s)...")
    print("Press Ctrl + C to stop monitoring.\n")

    try:
        while True:
            print(f"[{time.strftime('%H:%M:%S')}] Capturing screen & processing Gemini Vision AI...")
            img_bytes = capturer.capture_screen_bytes()
            
            result = ocr_engine.extract_bgmi_scoreboard(img_bytes)
            if "error" not in result and result.get("teams"):
                print(f"[Detected] Found {len(result['teams'])} teams! Syncing to Match ID: {match_id}...")
                sync_res = sync_client.push_match_results(match_id, result)
                print("   Sync response:", sync_res)
            else:
                print("   No valid BGMI scoreboard detected in current frame.")

            time.sleep(config.POLL_INTERVAL_SECONDS)
    except KeyboardInterrupt:
        print("\nStopping Live Monitor.")

def main():
    print_banner()

    if not config.GEMINI_API_KEY:
        print("\n[Warning] GEMINI_API_KEY is missing in environment!")
        print("Please configure GEMINI_API_KEY in groqOCR/.env or .env.local file.\n")

    ocr_engine = GeminiVisionOCR()
    sync_client = WebAppSync()

    if len(sys.argv) > 1:
        # Filepath passed as CLI argument
        process_file_mode(ocr_engine, sync_client, sys.argv[1])
        return

    print("\nSelect Mode:")
    print("1. Process a single BGMI screenshot image file")
    print("2. Start Live Screen Capture & Sync Loop")
    print("3. Exit")

    choice = input("\nEnter choice (1-3): ").strip()

    if choice == "1":
        file_path = input("Enter path to BGMI screenshot image (e.g. test.png): ").strip()
        process_file_mode(ocr_engine, sync_client, file_path)
    elif choice == "2":
        live_monitor_mode(ocr_engine, sync_client)
    else:
        print("Exiting.")

if __name__ == "__main__":
    main()
