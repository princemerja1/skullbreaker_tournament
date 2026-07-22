"""
Client for the two Next.js endpoints documented in the integration guide:
  GET  /api/ocr/match-details?match_id=<id>
  POST /api/match-update?match_id=<id>

Auth via X-API-Key header. Retries with backoff on transient network errors -
does NOT retry on 4xx (bad payload / bad auth), since retrying those just
spams the server with the same broken request.
"""
import time

import requests

import config

_HEADERS = {
    "X-API-Key": config.OCR_API_KEY,
    "Authorization": f"Bearer {config.OCR_API_KEY}",
    "Content-Type": "application/json",
}


class ApiError(Exception):
    pass


def get_match_details(match_id: str) -> dict:
    url = f"{config.API_BASE_URL}/api/ocr/match-details"
    try:
        resp = requests.get(url, params={"match_id": match_id}, headers=_HEADERS, timeout=30)
    except requests.exceptions.ConnectionError as e:
        raise ApiError(
            f"Could not connect to {url} - is the server running and reachable? "
            f"Check API_BASE_URL in .env. Raw error: {e}"
        )
    except requests.exceptions.Timeout:
        raise ApiError(
            f"Request to {url} connected but the server never responded within 30s. "
            f"This usually means the route handler itself is hanging (e.g. an unresolved "
            f"database call) - check your Next.js dev server logs for this request."
        )
    if resp.status_code != 200:
        raise ApiError(f"match-details failed [{resp.status_code}]: {resp.text}")
    return resp.json()


def post_match_update(match_id: str, payload: dict, max_retries: int = 3) -> dict:
    url = f"{config.API_BASE_URL}/api/match-update"
    last_err = None
    for attempt in range(1, max_retries + 1):
        try:
            resp = requests.post(
                url, params={"match_id": match_id}, json=payload, headers=_HEADERS, timeout=30
            )
        except requests.RequestException as e:
            last_err = e
            time.sleep(min(2 ** attempt, 8))
            continue

        if resp.status_code == 200:
            return resp.json()
        if 400 <= resp.status_code < 500:
            # bad payload/auth - don't retry, surface immediately
            raise ApiError(f"match-update rejected [{resp.status_code}]: {resp.text}")
        # 5xx - transient, retry with backoff
        last_err = ApiError(f"match-update server error [{resp.status_code}]: {resp.text}")
        time.sleep(min(2 ** attempt, 8))

    raise last_err or ApiError("match-update failed after retries")
