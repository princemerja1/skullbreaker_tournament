import base64
import json
import os
import re
import urllib.request
import urllib.error
from typing import Dict, Any, Optional
import config

class GroqVisionOCR:
    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self.api_key = api_key or config.GROQ_API_KEY
        self.gemini_key = config.GEMINI_API_KEY
        self.model = model or config.GROQ_MODEL
        self.endpoint = "https://api.groq.com/openai/v1/chat/completions"

    def encode_image(self, image_path: str) -> str:
        """Encode image file to base64 string."""
        with open(image_path, "rb") as image_file:
            return base64.b64encode(image_file.read()).decode("utf-8")

    def encode_bytes(self, image_bytes: bytes) -> str:
        """Encode image bytes to base64 string."""
        return base64.b64encode(image_bytes).decode("utf-8")

    def extract_bgmi_scoreboard_gemini(self, base64_img: str, prompt: str) -> Dict[str, Any]:
        """Fallback Vision OCR using Gemini 1.5 Flash when Groq Vision endpoints are decommissioned."""
        if not self.gemini_key:
            return {"error": "GEMINI_API_KEY is not configured for fallback."}

        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={self.gemini_key}"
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
            with urllib.request.urlopen(req, timeout=30) as response:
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
            return {"error": f"Gemini Vision fallback failed: {str(e)}"}

    def extract_bgmi_scoreboard(self, image_input: Any) -> Dict[str, Any]:
        """
        Sends BGMI Scoreboard screenshot to Groq Vision model (or Gemini Flash fallback) and extracts structured match results.
        image_input can be a filepath (str) or base64 string (str) or raw image bytes (bytes).
        """
        if isinstance(image_input, bytes):
            base64_img = self.encode_bytes(image_input)
        elif isinstance(image_input, str) and os.path.exists(image_input):
            base64_img = self.encode_image(image_input)
        else:
            base64_img = str(image_input)

        prompt = """You are an expert esports data extraction AI for Battlegrounds Mobile India (BGMI) / PUBG Mobile.
Analyze this tournament end-game scoreboard, leaderboard, or live HUD image with 100% accuracy.

Extract and output ONLY a valid JSON object matching this exact schema:
{
  "screen_type": "scoreboard", // "scoreboard", "mvp", "in_game_hud", or "unknown"
  "match_info": {
    "map": "Erangel",
    "total_teams": 16
  },
  "teams": [
    {
      "rank": 1,
      "team_name": "TEAM NAME",
      "kills": 12,
      "placement_points": 10,
      "total_points": 22,
      "players": [
        {
          "player_name": "PLAYER NAME",
          "kills": 4,
          "status": "alive" // "alive" or "dead"
        }
      ]
    }
  ],
  "mvp": {
    "player_name": "PLAYER NAME",
    "team_name": "TEAM NAME",
    "kills": 8,
    "damage": 1250
  }
}

CRITICAL RULES:
1. Extract every visible team row in rank order (#1, #2, #3, etc.).
2. Extract individual player details for each team: player_name, kills per player, and player status ("alive" or "dead").
3. Player status: mark as "dead" if the player is eliminated, grayed out, has a skull icon, or 0 HP. Otherwise mark as "alive".
4. Ensure team_name and player_name are clean strings without typos or extra symbols.
5. Ensure numbers for rank, kills, placement_points, and total_points are integers.
6. Output STRICT JSON format only. Do not include markdown headers or conversational commentary outside the JSON.
"""

        if not self.api_key:
            print("⚠️ GROQ_API_KEY missing, using Gemini 1.5 Flash Vision engine...")
            return self.extract_bgmi_scoreboard_gemini(base64_img, prompt)

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0"
        }

        payload = {
            "model": self.model,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/jpeg;base64,{base64_img}"
                            }
                        }
                    ]
                }
            ],
            "temperature": 0.1,
            "max_tokens": 2048,
            "response_format": {"type": "json_object"}
        }

        try:
            req_data = json.dumps(payload).encode("utf-8")
            req = urllib.request.Request(self.endpoint, data=req_data, headers=headers)
            with urllib.request.urlopen(req, timeout=30) as response:
                res_data = json.loads(response.read().decode("utf-8"))
                raw_content = res_data["choices"][0]["message"]["content"]
                
                cleaned_json = raw_content.strip()
                if cleaned_json.startswith("```json"):
                    cleaned_json = cleaned_json[7:]
                if cleaned_json.startswith("```"):
                    cleaned_json = cleaned_json[3:]
                if cleaned_json.endswith("```"):
                    cleaned_json = cleaned_json[:-3]
                cleaned_json = cleaned_json.strip()

                return json.loads(cleaned_json)
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8") if e.fp else str(e)
            if "model_decommissioned" in err_body or e.code == 400:
                print("⚠️ Groq Vision model decommissioned. Switching automatically to Gemini 1.5 Flash Vision engine...")
                return self.extract_bgmi_scoreboard_gemini(base64_img, prompt)

            return {"error": f"Groq API returned HTTP {e.code}", "details": err_body}
        except Exception as e:
            print(f"⚠️ Groq request exception: {e}. Falling back to Gemini Vision...")
            return self.extract_bgmi_scoreboard_gemini(base64_img, prompt)
