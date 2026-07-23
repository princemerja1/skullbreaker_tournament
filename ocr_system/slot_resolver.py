"""
Robust Slot Resolution Algorithm for BGMI Tournament Spectator OCR.

Solves:
  1. Truncated digit crops (e.g. '10' -> '0', '11' -> '1', '12' -> '2', '13' -> '3').
  2. Unreadable / dark single digits via 3x3 grid positional sequence deduction.
  3. Roster cross-matching fallback.
"""
import matcher


def resolve_slot(raw_digit: int | None, grid_row: int, grid_col: int,
                 grid_known_slots: dict[tuple[int, int], int],
                 registered_slots: set[int],
                 team_cache=None, frame=None, roi=None, ocr=None) -> tuple[int | None, str]:
    """
    Returns (resolved_room_slot, resolution_method).
    resolution_method is one of: "direct", "offset_10", "positional", "roster_match", or "failed".
    """

    # --- Tier 1: Direct match ---
    if raw_digit is not None and raw_digit in registered_slots:
        return raw_digit, "direct"

    # --- Tier 2: Truncated leading digit offset (+10 or +20) ---
    if raw_digit is not None:
        for offset in (10, 20):
            candidate = raw_digit + offset
            if candidate in registered_slots:
                # If we already know the first cell's slot, verify alignment
                first_slot = grid_known_slots.get((0, 0))
                if first_slot is not None:
                    expected = first_slot + (grid_row * 3 + grid_col)
                    if expected == candidate:
                        return candidate, "offset_10_aligned"
                return candidate, "offset_10"

    # --- Tier 3: Positional Sequence Deduction from 3x3 grid ---
    # The 9 cells in the 3x3 visible grid are arranged sequentially:
    # Cell (r, c) slot = Cell (0, 0) slot + (r * 3 + c)
    first_slot = grid_known_slots.get((0, 0))
    if first_slot is not None:
        cell_index = grid_row * 3 + grid_col
        expected_slot = first_slot + cell_index
        if expected_slot in registered_slots:
            # If raw_digit was read, check if last digit matches expected_slot % 10
            if raw_digit is not None and (raw_digit % 10 == expected_slot % 10):
                return expected_slot, "positional_matched"
            return expected_slot, "positional"

    # If top-left (0,0) wasn't known, try deducting from ANY known cell in the grid
    for (known_r, known_c), known_slot in grid_known_slots.items():
        known_idx = known_r * 3 + known_c
        curr_idx = grid_row * 3 + grid_col
        expected_slot = known_slot + (curr_idx - known_idx)
        if expected_slot in registered_slots:
            if raw_digit is None or (raw_digit % 10 == expected_slot % 10):
                return expected_slot, "positional_relative"

    # --- Tier 4: Roster Cross-Match Fallback ---
    # If digit OCR is completely unreadable/failed, read player name from sub_row 0
    # and test against all registered team rosters.
    if frame is not None and roi is not None and ocr is not None and team_cache is not None:
        try:
            _, name_box, _ = roi.slot_row_boxes(grid_row, grid_col, 0)
            name_crop = name_box.crop(frame)
            if name_crop.size > 0:
                raw_name = ocr.read_text(name_crop, det=True)
                if raw_name:
                    best_slot = None
                    best_score = 0.0
                    for slot in registered_slots:
                        team_info = team_cache.lookup(slot)
                        if team_info and team_info.get("players"):
                            res = matcher.match_player(raw_name, team_info["players"])
                            if res["matched"] and res["score"] > best_score and res["score"] >= 80:
                                best_score = res["score"]
                                best_slot = slot
                    if best_slot is not None:
                        return best_slot, "roster_match"
        except Exception:
            pass

    return None, "failed"
