import json
import urllib.request
import urllib.error
import config

class WebAppSync:
    def __init__(self, server_url: str = None, api_key: str = None):
        self.server_url = (server_url or config.SERVER_URL).rstrip("/")
        self.api_key = api_key or config.OCR_API_KEY or "secret_key_123"

    def push_match_results(self, match_id: str, ocr_data: dict) -> dict:
        """
        Sends extracted team & player results to the Next.js Match Score Update Webhook (/api/match-update?match_id=...).
        """
        target_match_id = match_id or config.MATCH_ID
        if not target_match_id:
            return {"error": "Missing match_id. Please specify MATCH_ID in groqOCR/.env or pass match_id."}

        endpoint = f"{self.server_url}/api/match-update?match_id={target_match_id}"

        raw_screen_type = ocr_data.get("screen_type", "in_game_hud")
        match_info = ocr_data.get("match_info", {})

        if raw_screen_type in ["scoreboard", "mvp", "match_results"]:
            ranks = {}
            for team in ocr_data.get("teams", []):
                rank_num = team.get("rank", 1)
                rank_key = f"rank_{rank_num}"
                players = []
                for p in team.get("players", []):
                    if p.get("player_name"):
                        players.append({
                            "name": p.get("player_name"),
                            "finishes": p.get("kills", 0)
                        })
                ranks[rank_key] = {
                    "rank": rank_num,
                    "players": players
                }
            payload = {
                "screen_type": "match_results",
                "ranks": ranks
            }
        else:
            slots = {}
            for team in ocr_data.get("teams", []):
                slot_num = team.get("slot_number") or team.get("rank") or 1
                slot_key = f"{int(slot_num):02d}"
                players = []
                for p in team.get("players", []):
                    if p.get("player_name"):
                        players.append({
                            "name": p.get("player_name"),
                            "eliminations": p.get("kills", 0),
                            "alive": p.get("status") == "alive"
                        })
                slots[slot_key] = {
                    "players": players
                }
            payload = {
                "screen_type": "in_game_overlay",
                "remaining_players": match_info.get("players_alive", 0),
                "remaining_teams": match_info.get("teams_alive", 0),
                "slots": slots
            }

        try:
            req_data = json.dumps(payload).encode("utf-8")
            headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
                "x-api-key": self.api_key
            }
            req = urllib.request.Request(endpoint, data=req_data, headers=headers)
            with urllib.request.urlopen(req, timeout=15) as response:
                res_body = response.read().decode("utf-8")
                try:
                    res_json = json.loads(res_body)
                except Exception:
                    res_json = res_body
                return {
                    "status_code": response.status,
                    "response": res_json
                }
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8") if e.fp else str(e)
            return {"error": f"Webhook returned HTTP {e.code}", "details": err_body}
        except Exception as e:
            return {"error": f"Failed to send match update webhook: {str(e)}"}
