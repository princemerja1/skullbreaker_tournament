"""
Main loop:
  1. Grab a frame from the scrcpy window.
  2. Cheaply OCR the "Remaining" / "Team" / "Zone stage" counters every tick -
     these gate whether we bother doing the expensive full 9-slot x 4-row
     OCR pass.
  3. On a meaningful change (or fallback interval), OCR every visible slot:
     - team number (digit-only, gap-aware grid) -> direct room_slot lookup
       in TeamCache (no fuzzy matching for team identity - see team_cache.py)
     - per row: alive/dead via luminance (NOT OCR), name via PaddleOCR +
       CLAHE preprocessing, eliminations via digit OCR
     - fuzzy-match the OCR'd name against that team's <=4 cached players
  4. Merge results into StateTracker (one-way kill/alive rules, staleness
     guard via the Remaining counter).
  5. POST only the slots that actually changed to /api/match-update.

Run:
    python main.py

Debugging: set DEBUG_MODE=true in .env to print per-cell OCR diagnostics
and save every crop to debug_crops/ - use this whenever a slot goes missing
or a name/number misreads, instead of guessing.

Hotkeys ('keyboard' listens globally, works even without window focus):
    q  -> quit cleanly
"""
import sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

import time

import cv2

import alive_detector
import config
import debug_tools
import matcher
import ocr_engine as ocr_mod
import preprocess
import state_tracker
import team_cache
from capture_source import get_capture_source
from roi_loader import RoiLayout

try:
    import keyboard
except ImportError:
    keyboard = None


import re

def parse_eliminations(raw_text: str) -> int:
    """
    Parses the elimination count from raw OCR text, taking care to handle the leading slash '/'
    and any lookalikes (like 1, I, l, |, \, [, ], t, 7) that are commonly misread.
    Example: '/0' -> 0, '/1' -> 1, '10' (misread slash) -> 0, '110' (misread slash with 10 kills) -> 10.
    """
    s = raw_text.strip().replace(" ", "")
    # Look for a slash or slash-lookalike followed by one or more digits
    match = re.search(r"[/\\[\]|1It7](\d+)", s)
    if match:
        return int(match.group(1))
    
    # Fallback to search for any digit
    match = re.search(r"\d+", s)
    if match:
        val = int(match.group())
        # If it is between 10 and 19 and we didn't explicitly match a slash-lookalike,
        # it is highly likely the leading digit was actually the slash (e.g. '10' -> 0)
        if 10 <= val <= 19:
            return val - 10
        return val
    return 0


def build_slot_payload(room_slot: int, grid_row: int, grid_col: int, roi: RoiLayout,
                        frame, ocr: "ocr_mod.OcrEngine", cache: team_cache.TeamCache,
                        tracker: state_tracker.StateTracker) -> tuple[dict | None, bool]:
    team_info = cache.lookup(room_slot)
    if team_info is None:
        # OCR'd a team number that isn't in this match's registered rooms -
        # almost certainly a misread digit. Skip rather than guess.
        return None, False

    roster = team_info["players"]
    players_payload = []
    any_change = False

    for sub_row in range(config.ROWS_PER_SLOT):
        _, name_box, elim_box = roi.slot_row_boxes(grid_row, grid_col, sub_row)
        name_crop = name_box.crop(frame)
        elim_crop = elim_box.crop(frame)

        if name_crop.size == 0:
            continue

        alive = alive_detector.is_row_alive(name_crop)

        name_prepped = preprocess.prep_text_region(name_crop)
        raw_name = ocr.read_text(name_prepped)

        elim_prepped = preprocess.prep_digit_region(elim_crop)
        raw_elim_text = ocr.read_text(elim_prepped, det=True)
        eliminations = parse_eliminations(raw_elim_text)

        match_result = matcher.match_player(raw_name, roster)

        if config.DEBUG_MODE:
            label = f"r{grid_row}c{grid_col}_row{sub_row}"
            debug_tools.save_crop(name_crop, f"{label}_name_raw")
            debug_tools.save_crop(elim_crop, f"{label}_elim_raw")
            print(f"[debug] slot(room={room_slot}) row={sub_row} raw_name='{raw_name}' "
                  f"-> matched='{match_result['matched_name']}' (score={match_result['score']:.0f}) "
                  f"elims={eliminations} alive={alive}")

        changed = tracker.merge_slot(
            team_id=team_info["team_id"],
            slot_index=sub_row,
            player_id=match_result["player_id"],
            matched_name=match_result["matched_name"],
            raw_ocr_name=raw_name,
            eliminations=eliminations,
            alive=alive,
        )
        any_change = any_change or changed

        players_payload.append({
            "index": sub_row,
            "name": match_result["matched_name"] or raw_name,
            "eliminations": eliminations,
            "alive": alive,
            "matched": match_result["matched"],
        })

    slot_payload = {
        "grid_position": {"row": grid_row, "col": grid_col},
        "players": players_payload,
    }
    return slot_payload, any_change


def run():
    print("[main] Loading team cache...")
    cache = team_cache.TeamCache(config.MATCH_ID)

    print("[main] Loading OCR engine (this can take a few seconds on first run)...")
    ocr = ocr_mod.OcrEngine()

    cap = get_capture_source()
    tracker = state_tracker.StateTracker()

    if config.CAPTURE_MODE == "window":
        print(f"[main] Watching for window matching '{config.SCRCPY_WINDOW_TITLE}'. Press 'q' to quit.")
    else:
        print(f"[main] CAPTURE_MODE='{config.CAPTURE_MODE}' (dev/test mode, no live window needed). Press 'q' to quit.")

    if config.DEBUG_MODE:
        print("[main] DEBUG_MODE is ON - per-cell diagnostics will print and crops save to debug_crops/")

    stop = False

    def on_quit_key(_):
        nonlocal stop
        stop = True

    if keyboard:
        keyboard.on_press_key("q", on_quit_key)

    last_full_ocr_time = 0.0

    # Lazily built once we know the actual captured frame size.
    roi: RoiLayout | None = None

    # Local API call helper, imported here to keep import-order errors loud
    # and early if config validation fails.
    import api_client

    while not stop:
        loop_start = time.time()
        try:
            frame = cap.grab_frame()
        except RuntimeError as e:
            print(f"[main] {e}")
            time.sleep(1.0)
            continue

        h, w = frame.shape[:2]
        if roi is None:
            roi = RoiLayout(config.ROI_PROFILE, w, h)
        else:
            roi.w, roi.h = w, h  # cheap re-scale if window was resized

        # --- cheap gate: read the Remaining / Team / Zone-stage counters every tick ---
        remaining_crop = preprocess.prep_digit_region(roi.remaining_box().crop(frame))
        team_count_crop = preprocess.prep_digit_region(roi.team_count_box().crop(frame))
        remaining = ocr.read_digits(remaining_crop, det=False, translate=False)
        remaining_teams = ocr.read_digits(team_count_crop, det=False, translate=False)

        zone_stage_crop = roi.zone_stage_box().crop(frame)
        zone_stage = ocr.read_digits(zone_stage_crop)

        if tracker.is_stale(remaining):
            print(f"[main] Stale frame (remaining={remaining} > last={tracker.last_remaining}), skipping.")
            time.sleep(config.CAPTURE_INTERVAL_SEC)
            continue

        remaining_changed = remaining is not None and remaining != tracker.last_remaining
        zone_changed = zone_stage is not None and zone_stage != tracker.last_zone_stage
        time_for_fallback = (time.time() - last_full_ocr_time) >= config.FULL_OCR_MIN_INTERVAL_SEC

        if remaining_changed or zone_changed or time_for_fallback:
            tracker.update_remaining(remaining, remaining_teams, zone_stage)
            last_full_ocr_time = time.time()

            changed_slots = {}
            for grid_row, grid_col in roi.all_slots():
                team_num_box, _, _ = roi.slot_row_boxes(grid_row, grid_col, 0)
                team_num_crop_raw = team_num_box.crop(frame)
                team_num_crop = preprocess.prep_digit_region(team_num_crop_raw)
                room_slot = ocr.read_digits(team_num_crop, det=True, translate=True)

                if config.DEBUG_MODE:
                    debug_tools.save_crop(team_num_crop_raw, f"r{grid_row}c{grid_col}_teamnum_raw")
                    raw_ocr_text = ocr.read_text(team_num_crop, det=True)
                    print(f"[debug] cell(row={grid_row},col={grid_col}) team_num_raw_text='{raw_ocr_text}' "
                          f"-> parsed_digit={room_slot}")

                if room_slot is None:
                    print(f"[main] cell(row={grid_row},col={grid_col}): team-number digit unreadable, "
                          f"skipping this slot. Set DEBUG_MODE=true in .env and check "
                          f"debug_crops/r{grid_row}c{grid_col}_teamnum_raw.png")
                    continue

                if cache.lookup(room_slot) is None:
                    print(f"[main] cell(row={grid_row},col={grid_col}): OCR read team number {room_slot}, "
                          f"but no team is registered at that room_slot for this match - likely a misread "
                          f"digit (crop probably includes part of a neighboring cell, or ROI is off). "
                          f"Registered room slots: {sorted(cache.by_room_slot.keys())}")
                    continue

                slot_payload, changed = build_slot_payload(
                    room_slot, grid_row, grid_col, roi, frame, ocr, cache, tracker
                )
                if slot_payload and changed:
                    changed_slots[f"{room_slot:02d}"] = slot_payload

            if changed_slots:
                payload = {
                    "screen_type": "in_game_overlay",
                    "remaining_players": remaining,
                    "remaining_teams": remaining_teams,
                    "zone_stage": tracker.last_zone_stage,
                    "scroll_offset": 0,  # informational only - slots are keyed by room_slot, not position
                    "slots": changed_slots,
                }

                # Any custom regions calibrated via roi_calibrator.py's optional
                # step get OCR'd here generically and attached under "custom" -
                # no code changes needed to add a new one, just recalibrate.
                custom_names = roi.custom_region_names()
                if custom_names:
                    custom_values = {}
                    for region_name in custom_names:
                        box = roi.custom_region_box(region_name)
                        crop = box.crop(frame)
                        if crop.size == 0:
                            continue
                        text = ocr.read_text(preprocess.prep_text_region(crop))
                        custom_values[region_name] = text
                        if config.DEBUG_MODE:
                            debug_tools.save_crop(crop, f"custom_{region_name}")
                            print(f"[debug] custom region '{region_name}' -> '{text}'")
                    if custom_values:
                        payload["custom"] = custom_values

                try:
                    resp = api_client.post_match_update(config.MATCH_ID, payload)
                    print(f"[main] Synced {len(changed_slots)} slot(s) -> {resp}")
                except api_client.ApiError as e:
                    print(f"[main] API error (dropping this update): {e}")

        elapsed = time.time() - loop_start
        sleep_for = max(0.0, config.CAPTURE_INTERVAL_SEC - elapsed)
        time.sleep(sleep_for)

        # Dev/test convenience: CAPTURE_MODE=file has nothing new to ever see,
        # so one full pass is all there is - exit instead of forcing a manual
        # Ctrl+C every time. CAPTURE_MODE=folder keeps looping since cycling
        # through the sequence IS the point (staleness/dedupe testing).
        if config.CAPTURE_MODE == "file" and (remaining_changed or time_for_fallback):
            print("[main] CAPTURE_MODE=file: one full pass complete, exiting. "
                  "(Set CAPTURE_MODE=window or folder for continuous operation.)")
            break

    cap.close()
    print("[main] Stopped.")


if __name__ == "__main__":
    run()
