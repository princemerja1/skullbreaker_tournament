"""
Local Web Studio Server for OCR Engine & Fine-Tuning Dataset Management.

Runs a standalone lightweight Web Server on http://localhost:5000
with zero external server dependencies (uses standard library http.server).

Usage:
    python web_studio.py
"""
import glob
import json
import os
import re
import sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

import urllib.parse
from http.server import HTTPServer, BaseHTTPRequestHandler

import cv2

import alive_detector
import config
import matcher
import ocr_engine as ocr_mod
import preprocess
import roi_loader
import slot_resolver
import team_cache
from capture_source import get_capture_source

PORT = 5000
CROPS_DIR = "low_confidence_crops"
GT_FILE_PATH = os.path.join(CROPS_DIR, "rec_gt.txt")


class StudioHandler(BaseHTTPRequestHandler):
    def _send_json(self, data, status=200):
        body = JSONEncoder().encode(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_file(self, file_path, mime_type):
        if not os.path.exists(file_path):
            self.send_response(404)
            self.end_headers()
            return
        with open(file_path, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", mime_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        query = urllib.parse.parse_qs(parsed.query)

        if path == "/" or path == "/index.html":
            ui_path = os.path.join(os.path.dirname(__file__), "web_studio_ui.html")
            self._send_file(ui_path, "text/html; charset=utf-8")

        elif path == "/api/crops":
            saved_labels = {}
            if os.path.exists(GT_FILE_PATH):
                with open(GT_FILE_PATH, "r", encoding="utf-8") as gf:
                    for line in gf:
                        parts = line.strip().split("\t")
                        if len(parts) >= 2:
                            clean_filename = os.path.basename(parts[0].replace("\\", "/"))
                            saved_labels[clean_filename] = parts[1]

            crops = []
            if os.path.exists(CROPS_DIR):
                files = sorted(glob.glob(os.path.join(CROPS_DIR, "*.png")), reverse=True)
                for f in files:
                    filename = os.path.basename(f)
                    match = re.search(r"score(\d+)_(.+?)_\d+\.png", filename)
                    score = int(match.group(1)) if match else 0
                    raw_guess = match.group(2) if match else ""
                    saved_val = saved_labels.get(filename)
                    crops.append({
                        "filename": filename,
                        "filepath": f,
                        "score": score,
                        "raw_guess": raw_guess,
                        "is_saved": saved_val is not None,
                        "saved_label": saved_val or raw_guess,
                    })
            self._send_json(crops)

        elif path == "/crop-img":
            filename = query.get("filename", [""])[0]
            img_path = os.path.join(CROPS_DIR, os.path.basename(filename))
            self._send_file(img_path, "image/png")

        elif path == "/api/export-gt":
            self._send_file(GT_FILE_PATH, "text/plain; charset=utf-8")

        elif path == "/api/roi-profile":
            profile_path = os.path.join(os.path.dirname(__file__), config.ROI_PROFILE)
            if os.path.exists(profile_path):
                with open(profile_path) as f:
                    self._send_json(json.load(f))
            else:
                self._send_json({})

        elif path == "/api/inspect":
            self.handle_inspect()

        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        content_len = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_len).decode("utf-8") if content_len > 0 else "{}"
        data = json.loads(body)

        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/label":
            filename = data.get("filename")
            label = data.get("label", "").strip()
            if filename and label:
                os.makedirs(CROPS_DIR, exist_ok=True)
                img_rel_path = f"{CROPS_DIR}/{filename}"
                with open(GT_FILE_PATH, "a", encoding="utf-8") as f:
                    f.write(f"{img_rel_path}\t{label}\n")
                self._send_json({"status": "success", "label": label})
            else:
                self._send_json({"error": "Missing filename or label"}, status=400)

        elif path == "/api/delete-crop":
            filename = data.get("filename")
            if filename:
                img_path = os.path.join(CROPS_DIR, os.path.basename(filename))
                if os.path.exists(img_path):
                    os.remove(img_path)
                self._send_json({"status": "deleted"})
            else:
                self._send_json({"error": "Missing filename"}, status=400)

        elif path == "/api/save-roi":
            profile_path = os.path.join(os.path.dirname(__file__), config.ROI_PROFILE)
            if os.path.exists(profile_path):
                with open(profile_path, "r") as f:
                    prof = json.load(f)
                if "grid" in prof:
                    prof["grid"]["col_gap_ratio"] = data.get("col_gap_ratio", prof["grid"].get("col_gap_ratio"))
                    prof["grid"]["row_gap_ratio"] = data.get("row_gap_ratio", prof["grid"].get("row_gap_ratio"))
                if "cell_layout" in prof:
                    prof["cell_layout"]["team_num_col_end"] = data.get("team_num_col_end", prof["cell_layout"].get("team_num_col_end"))
                    prof["cell_layout"]["name_col_start"] = data.get("name_col_start", prof["cell_layout"].get("name_col_start"))
                    prof["cell_layout"]["name_col_end"] = data.get("name_col_end", prof["cell_layout"].get("name_col_end"))
                with open(profile_path, "w") as f:
                    json.dump(prof, f, indent=2)
                self._send_json({"status": "saved", "profile": prof})
            else:
                self._send_json({"error": "Profile file not found"}, status=404)

        else:
            self.send_response(404)
            self.end_headers()

    def handle_inspect(self):
        try:
            cache = team_cache.TeamCache(config.MATCH_ID)
            ocr = ocr_mod.OcrEngine()
            cap = get_capture_source()
            frame = cap.grab_frame()
            h, w = frame.shape[:2]
            roi = roi_loader.RoiLayout(config.ROI_PROFILE, w, h)

            grid_known_slots = {}
            registered_slots = set(cache.by_room_slot.keys())
            inspected_slots = []
            matched_count = 0
            affected_teams = set()

            for grid_row, grid_col in roi.all_slots():
                team_num_box, _, _ = roi.slot_row_boxes(grid_row, grid_col, 0)
                team_num_crop_raw = team_num_box.crop(frame)
                team_num_crop = preprocess.prep_digit_region(team_num_crop_raw)
                raw_digit = ocr.read_digits(team_num_crop, det=True, translate=True)

                room_slot, method = slot_resolver.resolve_slot(
                    raw_digit, grid_row, grid_col, grid_known_slots, registered_slots,
                    team_cache=cache, frame=frame, roi=roi, ocr=ocr
                )

                if room_slot is None:
                    continue

                grid_known_slots[(grid_row, grid_col)] = room_slot
                team_info = cache.lookup(room_slot)
                if not team_info:
                    continue

                affected_teams.add(team_info["team_id"])
                roster = team_info["players"]
                players_list = []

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
                    elims = ocr.read_digits(elim_prepped, det=True, translate=False) or 0

                    res = matcher.match_player_with_fallback(raw_name, roster, name_crop)
                    if res["matched"]:
                        matched_count += 1

                    players_list.append({
                        "sub_row": sub_row,
                        "raw_name": raw_name,
                        "matched_name": res.get("matched_name"),
                        "score": res.get("score", 0),
                        "elims": elims,
                        "alive": alive,
                    })

                inspected_slots.append({
                    "room_slot": room_slot,
                    "method": method,
                    "grid": {"row": grid_row, "col": grid_col},
                    "players": players_list,
                })

            self._send_json({
                "synced_slots": len(inspected_slots),
                "matched_players": matched_count,
                "affected_teams": len(affected_teams),
                "slots": inspected_slots,
            })
        except Exception as e:
            self._send_json({"error": str(e)}, status=500)


class JSONEncoder(json.JSONEncoder):
    def default(self, o):
        return super().default(o)


def main():
    server_address = ("", PORT)
    httpd = HTTPServer(server_address, StudioHandler)
    print(f"\n🚀 Skullbreaker OCR & Fine-Tuning Web Studio is running!")
    print(f"👉 Open in browser: http://localhost:{PORT}\n")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Web Studio...")
        httpd.server_close()


if __name__ == "__main__":
    main()
