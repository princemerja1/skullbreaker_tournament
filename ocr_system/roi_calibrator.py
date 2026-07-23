"""
One-time (per phone / per scrcpy window size) calibration tool.

Run this while the BGMI team panel (the "Remaining X Team Y" screen from
your screenshots) is open and visible in the scrcpy window.

Usage:
    python roi_calibrator.py

Click order (8 points):
    1. Top-left corner of the 3x3 team grid (just inside the "05" box)
    2. Bottom-right corner of the 3x3 team grid (bottom-right of the last card)
    3-4. "Remaining" number top-left / bottom-right
    5-6. "Team" count number top-left / bottom-right
    7-8. Zone/stage indicator top-left / bottom-right

After the 8 clicks, there are two tuning modes, toggled with M:

CORNER NUDGE mode (default after the 8th click) - independently move any
single corner point by small pixel steps, so you're not stuck with
whatever precision the mouse click landed at (especially at a scaled-down
display). Since every box is defined by 2 corners (top-left, bottom-right),
nudging each corner independently gives full independent control over that
box's width AND height on every side:
    1-8      - select which corner point to nudge (highlighted yellow)
    W/A/X/D  - nudge selected point up/left/down/right
    -  / =   - decrease/increase nudge step size

LAYOUT TUNING mode - adjust the derived sub-cell ratios (column/row gaps,
team-number box size, name/elimination column boundaries, leader row height)
through one consistent cursor:
    TAB / N  - select next parameter
    B        - select previous parameter
    [        - decrease selected parameter
    ]        - increase selected parameter

Both modes share:
    S        - save
    R        - reset the 8 points
    Q        - quit without saving

All coordinates are saved as FRACTIONS of the captured frame's width/height,
so the same profile keeps working even if you resize the scrcpy window later
(as long as the phone's UI aspect ratio doesn't change).
"""
import json
import sys

import cv2

from capture_source import get_capture_source

NAME_COL_MARGIN = 0.02  # gap always kept between the team-number box and the name column, regardless of tuning

POINTS_NEEDED = 8
POINT_LABELS = [
    "Grid top-left",
    "Grid bottom-right",
    "Remaining number top-left",
    "Remaining number bottom-right",
    "Team count top-left",
    "Team count bottom-right",
    "Zone stage top-left",
    "Zone stage bottom-right",
]

# Cap the calibration WINDOW to fit typical screens - the underlying frame
# stays full resolution, we just scale down for display and scale click
# coordinates back up before saving. This matters at 2772x1240+ capture
# sizes, which exceed most monitors' display area.
MAX_DISPLAY_WIDTH = 1400
MAX_DISPLAY_HEIGHT = 800

# --- Every tunable layout parameter, in one place. Adding a new one later
# means adding one entry here - the cursor/key handling below is generic
# and doesn't need to change. ---
PARAMS = [
    {"key": "col_gap_ratio", "label": "Col Gap", "default": 0.125, "step": 0.005, "min": 0.0, "max": 0.5},
    {"key": "row_gap_ratio", "label": "Row Gap", "default": 0.15, "step": 0.005, "min": 0.0, "max": 0.5},
    {"key": "team_num_height_coef", "label": "Team# Height", "default": 1.3, "step": 0.05, "min": 0.5, "max": 2.5},
    {"key": "team_num_col_end", "label": "Team# Width", "default": 0.14, "step": 0.01, "min": 0.05, "max": 0.5},
    {"key": "name_col_end", "label": "Name Col End", "default": 0.62, "step": 0.01, "min": 0.2, "max": 0.9},
    {"key": "elim_col_start", "label": "Elim Col Start", "default": 0.62, "step": 0.01, "min": 0.2, "max": 0.95},
    {"key": "elim_col_end", "label": "Elim Col End", "default": 0.85, "step": 0.01, "min": 0.3, "max": 0.99},
    # New: the leader row (row 0, containing the team number + first player)
    # visually needs more vertical room than the 3 teammate rows below it.
    # Weight is relative to teammate rows (each fixed at weight 1.0) - a
    # value of 1.3 means the leader row gets 30% more height than each
    # teammate row, instead of all 4 rows being forced equal.
    {"key": "leader_row_height_ratio", "label": "Leader Row Height", "default": 1.15, "step": 0.05, "min": 0.7, "max": 2.0},
]


def main():
    cap = get_capture_source()  # respects CAPTURE_MODE in .env - works against a screenshot too
    frame = cap.grab_frame()
    h, w = frame.shape[:2]

    display_scale = min(MAX_DISPLAY_WIDTH / w, MAX_DISPLAY_HEIGHT / h, 1.0)
    disp_w, disp_h = int(w * display_scale), int(h * display_scale)
    base_display = cv2.resize(frame, (disp_w, disp_h), interpolation=cv2.INTER_AREA) if display_scale < 1.0 else frame.copy()

    display = base_display.copy()
    points = []  # stored in DISPLAY coordinates; converted to full-res on save

    values = {p["key"]: p["default"] for p in PARAMS}
    selected_idx = 0

    # Corner-nudge mode: independently move any of the 8 box corners by
    # small pixel steps, so you're not stuck with whatever precision a
    # mouse click landed at a scaled-down display. Each box is 2 corners
    # (top-left, bottom-right) - moving them independently gives you full
    # independent control over that box's width AND height on each side.
    mode = "corners"  # "corners" or "params" - toggle with 'm'
    selected_point_idx = 0
    nudge_step = 2  # display pixels per press; adjust with -/=

    def redraw():
        nonlocal display
        display = base_display.copy()

        for i, p in enumerate(points):
            is_selected_corner = (mode == "corners" and len(points) == POINTS_NEEDED and i == selected_point_idx)
            color = (255, 255, 0) if is_selected_corner else (0, 0, 255)
            radius = 9 if is_selected_corner else 6
            cv2.circle(display, p, radius, color, -1)
            cv2.putText(display, str(i + 1), (p[0] + 8, p[1] - 8),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)

        if len(points) >= 2:
            cv2.rectangle(display, points[0], points[1], (0, 255, 0), 2)

            if len(points) == POINTS_NEEDED and mode == "params":
                _draw_grid_preview(display, points, values, selected_idx)

        if len(points) >= 4:
            cv2.rectangle(display, points[2], points[3], (255, 0, 0), 2)
        if len(points) >= 6:
            cv2.rectangle(display, points[4], points[5], (0, 255, 255), 2)
        if len(points) == 8:
            cv2.rectangle(display, points[6], points[7], (255, 0, 255), 2)

        if len(points) < POINTS_NEEDED:
            instruction = POINT_LABELS[len(points)]
        elif mode == "corners":
            instruction = "CORNER NUDGE: 1-8 select point, W/A/X/D nudge (up/left/down/right), -/= step size, M: layout tuning, S: save"
        else:
            instruction = "LAYOUT TUNING: TAB/N next param, B prev, [ ]: adjust, M: switch to corner nudge, S: save"
        cv2.putText(display, instruction, (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 255, 0), 2)

        if len(points) == POINTS_NEEDED and mode == "corners":
            label = POINT_LABELS[selected_point_idx]
            cv2.putText(display, f"Selected: [{selected_point_idx + 1}] {label}  (nudge step: {nudge_step}px)",
                        (10, disp_h - 12), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 255), 1)

        if len(points) == POINTS_NEEDED and mode == "params":
            selected = PARAMS[selected_idx]
            status_lines = []
            line = ""
            for i, p in enumerate(PARAMS):
                marker = ">>" if i == selected_idx else "  "
                segment = f"{marker}{p['label']}: {values[p['key']]:.3f}  "
                if len(line) + len(segment) > 90:
                    status_lines.append(line)
                    line = ""
                line += segment
            status_lines.append(line)
            for i, line in enumerate(status_lines):
                y = disp_h - 12 - (len(status_lines) - i) * 18
                color = (0, 255, 255)
                cv2.putText(display, line, (10, y), cv2.FONT_HERSHEY_SIMPLEX, 0.45, color, 1)
            cv2.putText(display, f"Adjusting: {selected['label']} (step {selected['step']})",
                        (10, disp_h - 12 - (len(status_lines) + 1) * 18),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 100, 255), 2)

        if display_scale < 1.0:
            cv2.putText(display, f"(scaled {display_scale:.0%} for display - saved coords are full-res)",
                        (10, disp_h - 8), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (200, 200, 0), 1)

    def on_click(event, x, y, flags, param):
        if event == cv2.EVENT_LBUTTONDOWN and len(points) < POINTS_NEEDED:
            points.append((x, y))
            redraw()

    cv2.namedWindow("ROI Calibration")
    cv2.setMouseCallback("ROI Calibration", on_click)
    redraw()

    print("Click the 8 points in order (see console/window prompt).")
    print("After 8 clicks, you start in CORNER NUDGE mode:")
    print("  1-8: select which corner point to nudge (highlighted yellow)")
    print("  W/A/X/D: nudge selected point up/left/down/right")
    print("  -/=: decrease/increase nudge step size")
    print("  M: switch to LAYOUT TUNING mode (sub-cell ratios: gaps, name/elim columns, etc.)")
    print("  S: save, R: reset all 8 points, Q: quit without saving")

    while True:
        cv2.imshow("ROI Calibration", display)
        key = cv2.waitKey(20) & 0xFF

        if key == ord("r"):
            points.clear()
            redraw()
        elif key == ord("q"):
            print("Quit without saving.")
            sys.exit(0)
        elif key == ord("m"):
            if len(points) == POINTS_NEEDED:
                mode = "params" if mode == "corners" else "corners"
                redraw()
        elif key in (9, ord("n")) and mode == "params":  # Tab or 'n'
            if len(points) == POINTS_NEEDED:
                selected_idx = (selected_idx + 1) % len(PARAMS)
                redraw()
        elif key == ord("b") and mode == "params":
            if len(points) == POINTS_NEEDED:
                selected_idx = (selected_idx - 1) % len(PARAMS)
                redraw()
        elif key == ord("[") and mode == "params":
            if len(points) == POINTS_NEEDED:
                p = PARAMS[selected_idx]
                values[p["key"]] = max(p["min"], values[p["key"]] - p["step"])
                redraw()
        elif key == ord("]") and mode == "params":
            if len(points) == POINTS_NEEDED:
                p = PARAMS[selected_idx]
                values[p["key"]] = min(p["max"], values[p["key"]] + p["step"])
                redraw()
        elif mode == "corners" and len(points) == POINTS_NEEDED and key in range(ord("1"), ord("9")):
            idx = key - ord("1")
            if idx < POINTS_NEEDED:
                selected_point_idx = idx
                redraw()
        elif mode == "corners" and key == ord("-"):
            nudge_step = max(1, nudge_step - 1)
            redraw()
        elif mode == "corners" and key == ord("="):
            nudge_step = min(20, nudge_step + 1)
            redraw()
        elif mode == "corners" and len(points) == POINTS_NEEDED and key in (ord("w"), ord("a"), ord("x"), ord("d")):
            x, y = points[selected_point_idx]
            if key == ord("w"):
                y -= nudge_step
            elif key == ord("x"):
                y += nudge_step
            elif key == ord("a"):
                x -= nudge_step
            elif key == ord("d"):
                x += nudge_step
            x = max(0, min(disp_w - 1, x))
            y = max(0, min(disp_h - 1, y))
            points[selected_point_idx] = (x, y)
            redraw()
        elif key == ord("s"):
            if len(points) != POINTS_NEEDED:
                print(f"Need {POINTS_NEEDED} points, have {len(points)}. Keep clicking.")
                continue
            # points were clicked in DISPLAY space - scale back to full-res
            # frame coordinates before computing fractions.
            full_res_points = [(int(px / display_scale), int(py / display_scale)) for px, py in points]
            custom_regions = calibrate_custom_regions(base_display, display_scale, w, h)
            save_profile(full_res_points, w, h, values, custom_regions)
            break

    cv2.destroyAllWindows()


def _draw_grid_preview(display, points, values, selected_idx):
    """Draws the computed 9-cell grid plus team-number/name/elim sub-boxes
    for every cell, highlighting whichever sub-region matches the
    currently-selected parameter."""
    g_x0, g_y0 = points[0]
    g_x1, g_y1 = points[1]
    g_w = g_x1 - g_x0
    g_h = g_y1 - g_y0

    rows, cols = 3, 3
    col_gap_ratio = values["col_gap_ratio"]
    row_gap_ratio = values["row_gap_ratio"]
    card_w = g_w / (cols + (cols - 1) * col_gap_ratio)
    gap_w = col_gap_ratio * card_w
    card_h = g_h / (rows + (rows - 1) * row_gap_ratio)
    gap_h = row_gap_ratio * card_h

    selected_key = PARAMS[selected_idx]["key"]

    for r in range(rows):
        for c in range(cols):
            cx0 = int(g_x0 + c * (card_w + gap_w))
            cx1 = int(cx0 + card_w)
            cy0 = int(g_y0 + r * (card_h + gap_h))
            cy1 = int(cy0 + card_h)

            card_color = (0, 165, 255) if selected_key in ("col_gap_ratio", "row_gap_ratio") else (255, 0, 0)
            cv2.rectangle(display, (cx0, cy0), (cx1, cy1), card_color, 1)

            # Sub-row heights: leader row (row 0) gets its own weight,
            # teammate rows (1-3) share the rest equally.
            leader_ratio = values["leader_row_height_ratio"]
            total_weight = leader_ratio + 3.0
            leader_h = card_h * (leader_ratio / total_weight)
            teammate_h = card_h * (1.0 / total_weight)

            row_y0 = cy0
            for sub_row in range(4):
                row_h = leader_h if sub_row == 0 else teammate_h
                row_y1 = int(row_y0 + row_h)

                if sub_row == 0:
                    tn_x1 = cx0 + int(values["team_num_col_end"] * (cx1 - cx0))
                    tn_y1 = int(row_y0 + values["team_num_height_coef"] * leader_h)
                    tn_color = (0, 255, 0) if selected_key not in ("team_num_col_end", "team_num_height_coef") else (0, 255, 255)
                    cv2.rectangle(display, (cx0, int(row_y0)), (tn_x1, tn_y1), tn_color, 1)

                name_x0 = cx0 + int((values["team_num_col_end"] + NAME_COL_MARGIN) * (cx1 - cx0))
                name_x1 = cx0 + int(values["name_col_end"] * (cx1 - cx0))
                name_color = (0, 200, 0) if selected_key != "name_col_end" else (0, 255, 255)
                cv2.rectangle(display, (name_x0, int(row_y0)), (name_x1, int(row_y1)), name_color, 1)

                elim_x0 = cx0 + int(values["elim_col_start"] * (cx1 - cx0))
                elim_x1 = cx0 + int(values["elim_col_end"] * (cx1 - cx0))
                elim_color = (200, 0, 200) if selected_key not in ("elim_col_start", "elim_col_end") else (0, 255, 255)
                cv2.rectangle(display, (elim_x0, int(row_y0)), (elim_x1, int(row_y1)), elim_color, 1)

                row_border_color = (0, 255, 255) if selected_key == "leader_row_height_ratio" and sub_row == 0 else (100, 100, 100)
                cv2.rectangle(display, (cx0, int(row_y0)), (cx1, int(row_y1)), row_border_color, 1)

                row_y0 = row_y1


def calibrate_custom_regions(base_display, display_scale, full_w, full_h) -> dict:
    """
    Open-ended extension point for anything beyond the 9-slot grid + zone
    stage: kill-feed box, playzone timer, whatever you want to track next.
    Each region gets a name you choose, saved under
    profile["custom_regions"][name] - read it back at runtime via
    roi.custom_region_box(name). No code changes needed to add a new one,
    just recalibrate.
    """
    regions = {}
    print("\n--- Optional: add named regions (blank + Enter to skip/finish) ---")
    while True:
        name = input("Region name to add: ").strip()
        if not name:
            break

        pts = []
        display = base_display.copy()
        cv2.putText(display, f"Click top-left then bottom-right for '{name}'",
                    (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
        cv2.imshow("ROI Calibration", display)

        def on_click(event, x, y, flags, param):
            if event == cv2.EVENT_LBUTTONDOWN and len(pts) < 2:
                pts.append((x, y))
                d = display.copy()
                for p in pts:
                    cv2.circle(d, p, 6, (0, 255, 255), -1)
                if len(pts) == 2:
                    cv2.rectangle(d, pts[0], pts[1], (0, 255, 255), 2)
                cv2.imshow("ROI Calibration", d)

        cv2.setMouseCallback("ROI Calibration", on_click)
        while len(pts) < 2:
            if cv2.waitKey(20) & 0xFF == ord("q"):
                print("Cancelled adding this region.")
                break

        if len(pts) == 2:
            full_res = [(px / display_scale, py / display_scale) for px, py in pts]
            regions[name] = {
                "top_left": [full_res[0][0] / full_w, full_res[0][1] / full_h],
                "bottom_right": [full_res[1][0] / full_w, full_res[1][1] / full_h],
            }
            print(f"Added region '{name}'.")

    return regions


def save_profile(points, frame_w, frame_h, values: dict, custom_regions=None):
    def frac(pt):
        return [pt[0] / frame_w, pt[1] / frame_h]

    profile = {
        "frame_size_at_calibration": [frame_w, frame_h],
        "grid": {
            "top_left": frac(points[0]),
            "bottom_right": frac(points[1]),
            "rows": 3,
            "cols": 3,
            "col_gap_ratio": values["col_gap_ratio"],
            "row_gap_ratio": values["row_gap_ratio"],
        },
        "remaining_box": {
            "top_left": frac(points[2]),
            "bottom_right": frac(points[3]),
        },
        "team_count_box": {
            "top_left": frac(points[4]),
            "bottom_right": frac(points[5]),
        },
        "zone_stage_box": {
            "top_left": frac(points[6]),
            "bottom_right": frac(points[7]),
        },
        "cell_layout": {
            "rows_per_slot": 4,
            # name column always starts right after the team-number box +
            # a small margin, whatever width you tuned that box to - can
            # never overlap it, no matter how wide you made it.
            "name_col_start": values["team_num_col_end"] + NAME_COL_MARGIN,
            "name_col_end": values["name_col_end"],
            "elim_col_start": values["elim_col_start"],
            "elim_col_end": values["elim_col_end"],
            "team_num_col_end": values["team_num_col_end"],
            "team_num_height_coef": values["team_num_height_coef"],
            "leader_row_height_ratio": values["leader_row_height_ratio"],
        },
        "custom_regions": custom_regions or {},
    }
    with open("roi_profile.json", "w") as f:
        json.dump(profile, f, indent=2)
    print("Saved roi_profile.json")
    for p in PARAMS:
        print(f"  {p['label']}: {values[p['key']]:.3f}")
    if custom_regions:
        print(f"Custom regions saved: {list(custom_regions.keys())}")


if __name__ == "__main__":
    main()
