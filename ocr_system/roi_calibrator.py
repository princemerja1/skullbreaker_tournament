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
NAME_COL_MARGIN = 0.02  # gap kept between the team-number box and where the name column starts
NAME_COL_END = 0.62
ELIM_COL_START = 0.62   # eliminations number sits between the "/" and "Eliminations" label
ELIM_COL_END = 0.85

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


def main():
    cap = get_capture_source()  # respects CAPTURE_MODE in .env - works against a screenshot too
    frame = cap.grab_frame()
    h, w = frame.shape[:2]

    display_scale = min(MAX_DISPLAY_WIDTH / w, MAX_DISPLAY_HEIGHT / h, 1.0)
    disp_w, disp_h = int(w * display_scale), int(h * display_scale)
    base_display = cv2.resize(frame, (disp_w, disp_h), interpolation=cv2.INTER_AREA) if display_scale < 1.0 else frame.copy()

    display = base_display.copy()
    points = []  # stored in DISPLAY coordinates; converted to full-res on save

    col_gap_ratio = 0.125
    row_gap_ratio = 0.15
    team_num_height_coef = 1.3
    team_num_col_end = 0.14  # width of the team-number box, as fraction of card width - THIS is what was too narrow for "11"

    def redraw():
        nonlocal display
        display = base_display.copy()
        
        # Draw clicked points
        for i, p in enumerate(points):
            cv2.circle(display, p, 6, (0, 0, 255), -1)
            cv2.putText(display, str(i + 1), (p[0] + 8, p[1] - 8),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
                        
        if len(points) >= 2:
            # Draw outer grid boundaries (GREEN)
            cv2.rectangle(display, points[0], points[1], (0, 255, 0), 2)
            
            # If all 8 points are clicked, show the interactive layout preview
            if len(points) == POINTS_NEEDED:
                g_x0, g_y0 = points[0]
                g_x1, g_y1 = points[1]
                g_w = g_x1 - g_x0
                g_h = g_y1 - g_y0
                
                rows, cols = 3, 3
                card_w = g_w / (cols + (cols - 1) * col_gap_ratio)
                gap_w = col_gap_ratio * card_w
                
                card_h = g_h / (rows + (rows - 1) * row_gap_ratio)
                gap_h = row_gap_ratio * card_h
                
                for r in range(rows):
                    for c in range(cols):
                        cx0 = int(g_x0 + c * (card_w + gap_w))
                        cx1 = int(cx0 + card_w)
                        cy0 = int(g_y0 + r * (card_h + gap_h))
                        cy1 = int(cy0 + card_h)
                        
                        # Draw card cell borders (BLUE)
                        cv2.rectangle(display, (cx0, cy0), (cx1, cy1), (255, 0, 0), 1)
                        
                        # Draw team number box borders (LIGHT GREEN)
                        tn_x1 = cx0 + int(team_num_col_end * (cx1 - cx0))
                        tn_y1 = int(cy0 + team_num_height_coef * (card_h / 4.0))
                        cv2.rectangle(display, (cx0, cy0), (tn_x1, tn_y1), (0, 255, 0), 1)
                        
        if len(points) >= 4:
            cv2.rectangle(display, points[2], points[3], (255, 0, 0), 2)
        if len(points) >= 6:
            cv2.rectangle(display, points[4], points[5], (0, 255, 255), 2)
        if len(points) == 8:
            cv2.rectangle(display, points[6], points[7], (255, 0, 255), 2)
            
        instruction = POINT_LABELS[len(points)] if len(points) < POINTS_NEEDED else "Tuning: A/D col gap, T/G row gap, W/X height, C/V team# width. S: Save"
        cv2.putText(display, instruction, (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
        
        # Display current values if interactive tuning is active
        if len(points) == POINTS_NEEDED:
            status_text = (f"Col Gap: {col_gap_ratio:.3f} | Row Gap: {row_gap_ratio:.3f} | "
                            f"Height Coef: {team_num_height_coef:.2f} | Team# Width: {team_num_col_end:.3f}")
            cv2.putText(display, status_text, (10, disp_h - 30), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 255), 1)
            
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

    print("Click the 8 points in order (see console/window prompt).")
    print("After 8 clicks, use keys to adjust layout: A/D column gap, T/G row gap, "
          "W/X team-number box height, C/V team-number box width, S to save, R to reset.")

    while True:
        cv2.imshow("ROI Calibration", display)
        key = cv2.waitKey(20) & 0xFF
        if key == ord("r"):
            points.clear()
            redraw()
        elif key == ord("q"):
            print("Quit without saving.")
            sys.exit(0)
        elif key == ord("a"):
            if len(points) == POINTS_NEEDED:
                col_gap_ratio = max(0.0, col_gap_ratio - 0.005)
                redraw()
        elif key == ord("d"):
            if len(points) == POINTS_NEEDED:
                col_gap_ratio = min(0.5, col_gap_ratio + 0.005)
                redraw()
        elif key == ord("t"):
            if len(points) == POINTS_NEEDED:
                row_gap_ratio = min(0.5, row_gap_ratio + 0.005)
                redraw()
        elif key == ord("g"):
            if len(points) == POINTS_NEEDED:
                row_gap_ratio = max(0.0, row_gap_ratio - 0.005)
                redraw()
        elif key == ord("w"):
            if len(points) == POINTS_NEEDED:
                team_num_height_coef = min(2.0, team_num_height_coef + 0.05)
                redraw()
        elif key == ord("x"):
            if len(points) == POINTS_NEEDED:
                team_num_height_coef = max(0.5, team_num_height_coef - 0.05)
                redraw()
        elif key == ord("v"):
            if len(points) == POINTS_NEEDED:
                team_num_col_end = min(0.5, team_num_col_end + 0.01)
                redraw()
        elif key == ord("c"):
            if len(points) == POINTS_NEEDED:
                team_num_col_end = max(0.05, team_num_col_end - 0.01)
                redraw()
        elif key == ord("s"):
            if len(points) != POINTS_NEEDED:
                print(f"Need {POINTS_NEEDED} points, have {len(points)}. Keep clicking.")
                continue
            # points were clicked in DISPLAY space - scale back to full-res
            # frame coordinates before computing fractions.
            full_res_points = [(int(px / display_scale), int(py / display_scale)) for px, py in points]
            custom_regions = calibrate_custom_regions(base_display, display_scale, w, h)
            save_profile(full_res_points, w, h, col_gap_ratio, row_gap_ratio, team_num_height_coef,
                         team_num_col_end, custom_regions)
            break

    cv2.destroyAllWindows()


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


def save_profile(points, frame_w, frame_h, col_gap_ratio, row_gap_ratio, team_num_height_coef,
                  team_num_col_end, custom_regions=None):
    def frac(pt):
        return [pt[0] / frame_w, pt[1] / frame_h]

    profile = {
        "frame_size_at_calibration": [frame_w, frame_h],
        "grid": {
            "top_left": frac(points[0]),
            "bottom_right": frac(points[1]),
            "rows": 3,
            "cols": 3,
            "col_gap_ratio": col_gap_ratio,
            "row_gap_ratio": row_gap_ratio,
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
            # never overlap it, no matter how wide C/V made it during calibration.
            "name_col_start": team_num_col_end + NAME_COL_MARGIN,
            "name_col_end": NAME_COL_END,
            "elim_col_start": ELIM_COL_START,
            "elim_col_end": ELIM_COL_END,
            "team_num_col_end": team_num_col_end,
            "team_num_height_coef": team_num_height_coef,
        },
        "custom_regions": custom_regions or {},
    }
    with open("roi_profile.json", "w") as f:
        json.dump(profile, f, indent=2)
    print("Saved roi_profile.json")
    print(f"team_num_col_end={team_num_col_end:.3f}, name_col_start={team_num_col_end + NAME_COL_MARGIN:.3f}")
    if custom_regions:
        print(f"Custom regions saved: {list(custom_regions.keys())}")


if __name__ == "__main__":
    main()