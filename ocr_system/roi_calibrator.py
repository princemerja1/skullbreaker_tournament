"""
One-time (per phone / per scrcpy window size) calibration tool.

Run this while the BGMI team panel (the "Remaining X Team Y" screen from
your screenshots) is open and visible in the scrcpy window.

Usage:
    python roi_calibrator.py

Click order:
    1. Top-left corner of the 3x3 team grid (just inside the "05" box)
    2. Bottom-right corner of the 3x3 team grid (bottom-right of the "13"/"16" box)
    3. Top-left corner of the "Remaining" number
    4. Bottom-right corner of the "Remaining" number
    5. Top-left corner of the "Team" count number
    6. Bottom-right corner of the "Team" count number

Press 's' to save once all 6 points are clicked, 'r' to reset, 'q' to quit
without saving.

All coordinates are saved as FRACTIONS of the captured frame's width/height,
so the same profile keeps working even if you resize the scrcpy window later
(as long as the phone's UI aspect ratio doesn't change).

Within each of the 9 grid cells we assume a uniform internal layout (this
matches BGMI's actual UI): 4 equal-height rows (leader + 3 teammates), each
row split into a name column and an eliminations-count column. Those
sub-fractions are constants below - tweak NAME_COL_FRAC / ELIM_COL_START if
your crops are landing slightly off after your first test run.
"""
import json
import sys

import cv2

from capture_source import get_capture_source

# --- Tunable sub-cell layout constants (fractions within a single slot cell) ---
NAME_COL_START = 0.16   # name text starts after the small team-number digits (row 0 only)
NAME_COL_END = 0.62
ELIM_COL_START = 0.62   # eliminations number sits between the "/" and "Eliminations" label
ELIM_COL_END = 0.85
TEAM_NUM_COL_END = 0.16  # row 0 only: big colored team number digits

POINTS_NEEDED = 6
POINT_LABELS = [
    "Grid top-left",
    "Grid bottom-right",
    "Remaining number top-left",
    "Remaining number bottom-right",
    "Team count top-left",
    "Team count bottom-right",
]

# Cap the calibration WINDOW to fit typical screens - the underlying frame
# stays full resolution, we just scale down for display and scale click
# coordinates back up before saving. This matters at 2772x1240+ capture
# sizes, which exceed most monitors' display area.
MAX_DISPLAY_WIDTH = 1400
MAX_DISPLAY_HEIGHT = 800


def main():
    cap = get_capture_source()  # respects CAPTURE_MODE in .env - works against a screenshot too
    frame = cap.grab_frame()
    h, w = frame.shape[:2]

    display_scale = min(MAX_DISPLAY_WIDTH / w, MAX_DISPLAY_HEIGHT / h, 1.0)
    disp_w, disp_h = int(w * display_scale), int(h * display_scale)
    base_display = cv2.resize(frame, (disp_w, disp_h), interpolation=cv2.INTER_AREA) if display_scale < 1.0 else frame.copy()

    display = base_display.copy()
    points = []  # stored in DISPLAY coordinates; converted to full-res on save

    def redraw():
        nonlocal display
        display = base_display.copy()
        for i, p in enumerate(points):
            cv2.circle(display, p, 6, (0, 0, 255), -1)
            cv2.putText(display, str(i + 1), (p[0] + 8, p[1] - 8),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
        if len(points) >= 2:
            cv2.rectangle(display, points[0], points[1], (0, 255, 0), 2)
        if len(points) >= 4:
            cv2.rectangle(display, points[2], points[3], (255, 0, 0), 2)
        if len(points) == 6:
            cv2.rectangle(display, points[4], points[5], (0, 255, 255), 2)
        instruction = POINT_LABELS[len(points)] if len(points) < POINTS_NEEDED else "Press 's' to save"
        cv2.putText(display, instruction, (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)
        if display_scale < 1.0:
            cv2.putText(display, f"(scaled {display_scale:.0%} for display - saved coords are full-res)",
                        (10, disp_h - 12), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 0), 1)

    def on_click(event, x, y, flags, param):
        if event == cv2.EVENT_LBUTTONDOWN and len(points) < POINTS_NEEDED:
            points.append((x, y))
            redraw()

    cv2.namedWindow("ROI Calibration")
    cv2.setMouseCallback("ROI Calibration", on_click)
    redraw()

    print("Click the 6 points in order (see console/window prompt). Press 's' to save, 'r' to reset, 'q' to quit.")

    while True:
        cv2.imshow("ROI Calibration", display)
        key = cv2.waitKey(20) & 0xFF
        if key == ord("r"):
            points.clear()
            redraw()
        elif key == ord("q"):
            print("Quit without saving.")
            sys.exit(0)
        elif key == ord("s"):
            if len(points) != POINTS_NEEDED:
                print(f"Need {POINTS_NEEDED} points, have {len(points)}. Keep clicking.")
                continue
            # points were clicked in DISPLAY space - scale back to full-res
            # frame coordinates before computing fractions.
            full_res_points = [(int(px / display_scale), int(py / display_scale)) for px, py in points]
            save_profile(full_res_points, w, h)
            break

    cv2.destroyAllWindows()


def save_profile(points, frame_w, frame_h):
    def frac(pt):
        return [pt[0] / frame_w, pt[1] / frame_h]

    profile = {
        "frame_size_at_calibration": [frame_w, frame_h],
        "grid": {
            "top_left": frac(points[0]),
            "bottom_right": frac(points[1]),
            "rows": 3,
            "cols": 3,
        },
        "remaining_box": {
            "top_left": frac(points[2]),
            "bottom_right": frac(points[3]),
        },
        "team_count_box": {
            "top_left": frac(points[4]),
            "bottom_right": frac(points[5]),
        },
        "cell_layout": {
            "rows_per_slot": 4,
            "name_col_start": NAME_COL_START,
            "name_col_end": NAME_COL_END,
            "elim_col_start": ELIM_COL_START,
            "elim_col_end": ELIM_COL_END,
            "team_num_col_end": TEAM_NUM_COL_END,
        },
    }
    with open("roi_profile.json", "w") as f:
        json.dump(profile, f, indent=2)
    print("Saved roi_profile.json")


if __name__ == "__main__":
    main()