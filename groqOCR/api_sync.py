import json
import urllib.request
import urllib.error
import config

class WebAppSync:
    def __init__(self, server_url: str = None):
        self.server_url = (server_url or config.SERVER_URL).rstrip("/")

    def push_match_results(self, tournament_slug: str, round_name: str, ocr_data: dict) -> dict:
        """
        Sends extracted team results and MVP details to the web application backend.
        """
        endpoint = f"{self.server_url}/api/match-update"
        payload = {
            "slug": tournament_slug or config.TOURNAMENT_SLUG,
            "round": round_name or config.ROUND_NAME,
            "teams": ocr_data.get("teams", []),
            "mvp": ocr_data.get("mvp", {}),
            "match_info": ocr_data.get("match_info", {}),
            "source": "groqOCR"
        }

        try:
            req_data = json.dumps(payload).encode("utf-8")
            req = urllib.request.Request(endpoint, data=req_data, headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=10) as response:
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
            return {"error": f"API returned HTTP {e.code}", "details": err_body}
        except Exception as e:
            return {"error": f"Failed to sync to web app: {str(e)}"}
