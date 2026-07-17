"""
Solves the "stylish name with decorative symbols" problem: strip everything
down to the alphanumeric core (matching the Next.js API's normalizeName
exactly, so client-side fuzzy match and server-side exact match agree), then
fuzzy-match against a SMALL candidate set - just the up-to-4 players on the
team the OCR read came from. Restricting the candidate pool (rather than
matching against the whole database) is what makes this reliable even when
OCR output is mangled.
"""
import re
import unicodedata

from rapidfuzz import fuzz, process

import config


def normalize_name(name: str) -> str:
    """Must mirror the TypeScript normalizeName() in the Next.js API exactly:
    lowercase, strip everything that isn't a-z0-9."""
    if not name:
        return ""
    decomposed = unicodedata.normalize("NFKD", name)
    stripped = re.sub(r"[^a-zA-Z0-9]", "", decomposed)
    return stripped.lower()


def match_player(ocr_name: str, roster: list[dict]) -> dict:
    """
    roster: list of {"id": ..., "player_name": ...} for ONE team (max 4 entries).
    Returns {"player_id": str|None, "matched_name": str|None, "score": float,
             "matched": bool, "raw_ocr_name": str}
    """
    normalized_ocr = normalize_name(ocr_name)
    result = {
        "player_id": None,
        "matched_name": None,
        "score": 0.0,
        "matched": False,
        "raw_ocr_name": ocr_name,
    }
    if not normalized_ocr or not roster:
        return result

    # rapidfuzz.process.extractOne with a dict of {key: normalized_value} returns
    # (normalized_value, score, key) - so the display name comes back as the 3rd item.
    candidates = {p["player_name"]: normalize_name(p["player_name"]) for p in roster}
    best = process.extractOne(
        normalized_ocr,
        candidates,
        scorer=fuzz.ratio,
    )
    if best is None:
        return result

    _matched_normalized, score, matched_display_name = best
    result["score"] = score
    if score >= config.FUZZY_MATCH_MIN_SCORE:
        result["matched"] = True
        result["matched_name"] = matched_display_name
        result["player_id"] = next(p["id"] for p in roster if p["player_name"] == matched_display_name)

    return result
