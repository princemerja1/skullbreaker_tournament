"""
Vision LLM OCR Provider (Google Gemini & Groq Cloud).
Modular vision-based extraction engine for tournament scoreboards.
"""

import base64
import json
import os
import urllib.request
import urllib.error
from typing import Dict, Any, Optional

class VisionLLMProvider:
    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self.api_key = api_key or os.getenv("GEMINI_API_KEY") or os.getenv("GROQ_API_KEY")
        self.model = model or os.getenv("GEMINI_MODEL") or "gemini-2.5-flash"
        self.endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"

    def encode_image_file(self, image_path: str) -> str:
        """Encode image file to base64 string."""
        with open(image_path, "rb") as f:
            return base64.b64encode(f.read()).decode("utf-8")

    def encode_bytes(self, image_bytes: bytes) -> str:
        """Encode raw image bytes to base64 string."""
        return base64.b64encode(image_bytes).decode("utf-8")

    def extract_scoreboard(self, image_input: Any) -> Dict[str, Any]:
        """
        Extracts structured match results, teams, slots, and players using multimodal LLMs.
        Supports file paths, raw bytes, or base64 strings.
        """
        if not self.api_key:
            return {"error": "GEMINI_API_KEY or GROQ_API_KEY not configured in environment."}

        if isinstance(image_input, bytes):
            base64_img = self.encode_bytes(image_input)
            mime_type = "image/jpeg"
        elif isinstance(image_input, str) and os.path.exists(image_input):
            base64_img = self.encode_image_file(image_input)
            mime_type = "image/png" if image_input.lower().endswith(".png") else "image/jpeg"
        else:
            base64_img = str(image_input)
            mime_type = "image/jpeg"

        prompt = """You are an ultra-high precision esports data extraction AI specialized in Battlegrounds Mobile India (BGMI) and PUBG Mobile.
Analyze this tournament screenshot (end-game scoreboard, leaderboard, or live HUD overlay) with 100% accuracy.

For EVERY team / squad / slot visible in the image, extract:
1. Slot Number / Team Rank
2. Team Name (clean name, e.g. "TEAM 05", "GODLIKE", "SOUL")
3. Total Kills / Eliminations for the entire squad
4. Team Status ("alive" or "eliminated")
5. Exactly ALL players visible with:
   - player_name: Exact in-game name (IGN).
   - kills: Individual eliminations/kills count for this player.
   - status: "alive" or "eliminated".

Return ONLY a valid JSON object matching:
{
  "screen_type": "match_results" or "in_game_overlay",
  "teams": [
    {
      "rank_or_slot": 1,
      "team_name": "...",
      "total_kills": 0,
      "status": "alive",
      "players": [
        { "name": "...", "kills": 0, "status": "alive" }
      ]
    }
  ]
}
Do not wrap in markdown code blocks. Output raw JSON only."""

        url = f"{self.endpoint}?key={self.api_key}"
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {
                            "inlineData": {
                                "mimeType": mime_type,
                                "data": base64_img
                            }
                        }
                    ]
                }
            ],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0.1
            }
        }

        try:
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(text)
        except Exception as e:
            return {"error": f"Vision LLM extraction failed: {str(e)}"}

