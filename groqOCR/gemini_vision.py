import base64
import json
import os
import urllib.request
import urllib.error
from typing import Dict, Any, Optional
import config

class GeminiVisionOCR:
    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self.api_key = api_key or config.GEMINI_API_KEY
        self.model = model or config.GEMINI_MODEL or "gemini-2.5-flash"
        self.endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"

    def encode_image(self, image_path: str) -> str:
        """Encode image file to base64 string."""
        with open(image_path, "rb") as image_file:
            return base64.b64encode(image_file.read()).decode("utf-8")

    def encode_bytes(self, image_bytes: bytes) -> str:
        """Encode image bytes to base64 string."""
        return base64.b64encode(image_bytes).decode("utf-8")

    def extract_bgmi_scoreboard(self, image_input: Any) -> Dict[str, Any]:
        """
        Sends BGMI Scoreboard screenshot to Gemini 2.5 Flash Vision AI and extracts structured match & player results.
        image_input can be a filepath (str) or base64 string (str) or raw image bytes (bytes).
        """
        if isinstance(image_input, bytes):
            base64_img = self.encode_bytes(image_input)
        elif isinstance(image_input, str) and os.path.exists(image_input):
            base64_img = self.encode_image(image_input)
        else:
            base64_img = str(image_input)

        if not self.api_key:
            return {"error": "GEMINI_API_KEY is not configured in environment variables or .env file."}

        prompt = """You are an ultra-high precision esports data extraction AI specialized in Battlegrounds Mobile India (BGMI) and PUBG Mobile.
Analyze this tournament screenshot (end-game scoreboard, leaderboard, or live HUD overlay) with 100% accuracy.

For EVERY team / squad / slot visible in the image, extract:
1. Slot Number / Team Rank (e.g. Slot 1, Slot 2, Slot 5, etc.)
2. Team Name (clean name, e.g. "TEAM 05", "GODLIKE", "SOUL", "SBxESPORTS")
3. Total Kills / Eliminations for the entire squad
4. Team Status ("alive" if squad has surviving members, or "eliminated" / "dead")
5. Exactly ALL 4 players (or visible squad members) in each slot with:
   - player_name: Exact in-game name (IGN), clean of OCR artifacts but retaining symbols like "7TEENxERROR", "WTR亗MONSTER".
   - kills: Individual eliminations/kills count for this player.
   - status: "alive" (if active/surviving) or "eliminated" (if dead, greyed out, skull icon, or 0 HP).

Also extract overall match info (map, teams_alive, players_alive) and MVP details if visible.

Output ONLY a strict JSON object matching this exact schema:
{
  "screen_type": "in_game_hud", // "in_game_hud", "scoreboard", "mvp", or "unknown"
  "match_info": {
    "map": "Erangel",
    "teams_alive": 13,
    "players_alive": 47,
    "total_teams": 16
  },
  "teams": [
    {
      "slot_number": 5,
      "rank": 5,
      "team_name": "TEAM 05",
      "total_kills": 0,
      "placement_points": 0,
      "total_points": 0,
      "status": "alive",
      "players": [
        {
          "slot_position": 1,
          "player_name": "7TEENxERROR",
          "kills": 0,
          "status": "alive"
        },
        {
          "slot_position": 2,
          "player_name": "WTR亗MONSTER",
          "kills": 0,
          "status": "alive"
        },
        {
          "slot_position": 3,
          "player_name": "7TEENxGOD8",
          "kills": 0,
          "status": "alive"
        },
        {
          "slot_position": 4,
          "player_name": "7SMUGSxPiCCoLo",
          "kills": 0,
          "status": "alive"
        }
      ]
    }
  ],
  "mvp": {
    "player_name": "PLAYER NAME",
    "team_name": "TEAM NAME",
    "kills": 0,
    "damage": 0
  }
}

CRITICAL INSTRUCTIONS:
- Ensure all numbers (slot_number, rank, kills, total_kills, points) are integers.
- Make sure player names are accurately captured without missing characters or symbols.
- Ensure status accurately reflects "alive" vs "eliminated".
- Do not wrap in markdown or include conversational text. Output pure JSON only.
"""

        url = f"{self.endpoint}?key={self.api_key}"
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {
                            "inline_data": {
                                "mime_type": "image/jpeg",
                                "data": base64_img
                            }
                        }
                    ]
                }
            ],
            "generationConfig": {
                "response_mime_type": "application/json",
                "temperature": 0.1
            }
        }

        try:
            req_data = json.dumps(payload).encode("utf-8")
            req = urllib.request.Request(url, data=req_data, headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=25) as response:
                res_json = json.loads(response.read().decode("utf-8"))
                raw_text = res_json["candidates"][0]["content"]["parts"][0]["text"]
                cleaned = raw_text.strip()
                if cleaned.startswith("```json"):
                    cleaned = cleaned[7:]
                if cleaned.startswith("```"):
                    cleaned = cleaned[3:]
                if cleaned.endswith("```"):
                    cleaned = cleaned[:-3]
                cleaned = cleaned.strip()

                return json.loads(cleaned)
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8") if e.fp else str(e)
            return {"error": f"Gemini API returned HTTP {e.code}", "details": err_body}
        except Exception as e:
            return {"error": f"Gemini Vision extraction failed: {str(e)}"}
