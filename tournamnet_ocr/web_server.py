import os
import time
import json
import asyncio
import logging
import requests
import uvicorn
import copy
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from PIL import Image, ImageGrab
import win32gui
import win32con
import ocr_engine

TEMPORAL_BUFFER = []
MAX_BUFFER_SIZE = 10

def apply_temporal_voting(new_ocr_data):
    """
    Applies sliding window frame voting (5-10 frames) to stabilize OCR predictions.
    Computes majority vote for player names and elimination counts within each slot.
    """
    if not new_ocr_data or new_ocr_data.get("screen_type") != "in_game_overlay":
        return new_ocr_data

    # Add new frame to buffer
    TEMPORAL_BUFFER.append(new_ocr_data)
    if len(TEMPORAL_BUFFER) > MAX_BUFFER_SIZE:
        TEMPORAL_BUFFER.pop(0)

    # If we only have 1 frame, no voting needed
    if len(TEMPORAL_BUFFER) <= 1:
        return new_ocr_data

    # We will construct a voted ocr_data based on the latest frame's structure
    voted_data = copy.deepcopy(new_ocr_data)
    
    # We want to vote for each slot present in the latest frame
    for slot_name, slot_info in voted_data.get("slots", {}).items():
        players = slot_info.get("players", [])
        for p in players:
            p_idx = p.get("index")
            if p_idx is None:
                continue

            # Collect names and eliminations for this (slot, player_index) across all buffered frames
            name_votes = {}
            elim_votes = {}
            alive_votes = {True: 0, False: 0}
            
            for frame in TEMPORAL_BUFFER:
                frame_slots = frame.get("slots", {})
                if slot_name in frame_slots:
                    frame_players = frame_slots[slot_name].get("players", [])
                    for fp in frame_players:
                        if fp.get("index") == p_idx:
                            name_val = fp.get("name")
                            elim_val = fp.get("eliminations")
                            alive_val = fp.get("alive")
                            
                            if name_val:
                                name_votes[name_val] = name_votes.get(name_val, 0) + 1
                            if elim_val is not None:
                                elim_votes[elim_val] = elim_votes.get(elim_val, 0) + 1
                            if alive_val is not None:
                                alive_votes[alive_val] += 1

            # Select majority vote
            if name_votes:
                best_name = max(name_votes, key=name_votes.get)
                p["name"] = best_name
                # If matched status was true in at least one frame that voted for this name, mark matched=True
                p["matched"] = any(
                    fp.get("matched", False)
                    for frame in TEMPORAL_BUFFER
                    if slot_name in frame.get("slots", {})
                    for fp in frame["slots"][slot_name].get("players", [])
                    if fp.get("index") == p_idx and fp.get("name") == best_name
                )
            if elim_votes:
                best_elim = max(elim_votes, key=elim_votes.get)
                p["eliminations"] = best_elim
            
            # For alive status: dead (False) is an absorbing state in a match.
            # However, OCR can misread alive as dead due to temporary UI overlays or dark backgrounds.
            # If 3 or more frames in the last 10 say they are alive, they are probably alive.
            if sum(alive_votes.values()) > 0:
                p["alive"] = alive_votes[True] >= 3

    # Also vote for global metadata (remaining_players, remaining_teams)
    rem_players_votes = {}
    rem_teams_votes = {}
    for frame in TEMPORAL_BUFFER:
        rp = frame.get("remaining_players")
        rt = frame.get("remaining_teams")
        if rp is not None:
            rem_players_votes[rp] = rem_players_votes.get(rp, 0) + 1
        if rt is not None:
            rem_teams_votes[rt] = rem_teams_votes.get(rt, 0) + 1

    if rem_players_votes:
        voted_data["remaining_players"] = max(rem_players_votes, key=rem_players_votes.get)
    if rem_teams_votes:
        voted_data["remaining_teams"] = max(rem_teams_votes, key=rem_teams_votes.get)

    return voted_data

# Set up logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("TournamentOCR")

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Tournament OCR Dashboard")

# Enable CORS for Next.js frontends
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# CONFIGURATION SAVE PATH
CONFIG_FILE = "config.json"
DEFAULT_CONFIG = {
    "capture_source": "folder",        # "folder" or "window"
    "watcher_path": os.path.abspath("./watch"),
    "window_title": "scrcpy",
    "capture_interval": 3.0,          # seconds
    "webhook_url": "http://localhost:5000/api/match-update",
    "api_key": "secret_key_123",
    "auto_sync": True
}

# Current state
state = {
    "is_running": False,
    "last_processed_time": None,
    "last_processed_source": None,
    "last_result": None,
    "watcher_seen_files": {},         # filename -> mtime
    "logs": [],
    "players": [],                    # Cached list of registered player dicts
    "persistent_slots": {}            # Persistent slot_name -> slot_data across frames
}

def update_state_with_ocr_data(ocr_data, source_desc):
    """
    Updates the server's state with the new OCR result, implementing sliding temporal voting
    and cross-frame persistence for active match slots.
    """
    if not ocr_data or "error" in ocr_data:
        state["last_processed_time"] = time.strftime("%Y-%m-%d %H:%M:%S")
        state["last_processed_source"] = source_desc
        state["last_result"] = ocr_data
        return ocr_data

    # 1. Apply temporal voting
    ocr_data = apply_temporal_voting(ocr_data)

    # 2. Apply cross-frame persistence for slots
    if ocr_data.get("screen_type") == "in_game_overlay":
        new_slots = ocr_data.get("slots", {})
        for slot_name, slot_info in new_slots.items():
            # Override with the latest update for this slot
            state["persistent_slots"][slot_name] = slot_info
        
        # Override the slots in the returned object with all persistent slots collected so far
        ocr_data["slots"] = copy.deepcopy(state["persistent_slots"])
    
    elif ocr_data.get("screen_type") == "match_results":
        # Clear persistent slots since the match results screen indicates the game has ended
        state["persistent_slots"] = {}

    state["last_processed_time"] = time.strftime("%Y-%m-%d %H:%M:%S")
    state["last_processed_source"] = source_desc
    state["last_result"] = ocr_data

    return ocr_data

def log_event(message, level="INFO"):
    timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
    log_str = f"[{timestamp}] [{level}] {message}"
    state["logs"].append(log_str)
    if len(state["logs"]) > 100:
        state["logs"].pop(0)
    if level == "ERROR":
        logger.error(message)
    else:
        logger.info(message)

def load_config():
    if os.path.exists(CONFIG_FILE):
        try:
            with open(CONFIG_FILE, "r") as f:
                config = json.load(f)
                # Merge with defaults for backward compatibility
                for k, v in DEFAULT_CONFIG.items():
                    if k not in config:
                        config[k] = v
                return config
        except Exception as e:
            logger.error(f"Error loading config: {e}")
    return DEFAULT_CONFIG.copy()

def save_config(config):
    try:
        with open(CONFIG_FILE, "w") as f:
            json.dump(config, f, indent=4)
        return True
    except Exception as e:
        logger.error(f"Error saving config: {e}")
        return False

config = load_config()

# Ensure watch folder exists
if not os.path.exists(config["watcher_path"]):
    try:
        os.makedirs(config["watcher_path"])
    except Exception as e:
        logger.error(f"Could not create watcher path: {e}")

# Core Capture Functions
def get_windows_list():
    """Lists all open visible windows with their HWND handles and titles."""
    def enum_cb(hwnd, results):
        if win32gui.IsWindowVisible(hwnd):
            title = win32gui.GetWindowText(hwnd)
            if title:
                results.append({"hwnd": hwnd, "title": title})
    results = []
    win32gui.EnumWindows(enum_cb, results)
    # Sort alphabetically by title
    results.sort(key=lambda x: x["title"].lower())
    return results

def is_image_blank(img):
    try:
        extrema = img.convert("L").getextrema()
        return extrema is None or extrema[0] == extrema[1]
    except Exception:
        return True

def capture_window_client_area(window_title):
    """
    Finds a window by title (prioritizing exact matches, using z-order) and captures its client area.
    Returns a PIL Image or None.
    """
    # Get windows in raw z-order to prefer foreground/topmost windows
    def get_windows_in_z_order():
        def enum_cb(hwnd, results):
            if win32gui.IsWindowVisible(hwnd):
                title = win32gui.GetWindowText(hwnd)
                if title:
                    results.append({"hwnd": hwnd, "title": title})
        results = []
        win32gui.EnumWindows(enum_cb, results)
        return results

    hwnd = None
    windows = get_windows_in_z_order()
    
    # 1. Try exact match first (case-insensitive)
    for w in windows:
        if window_title.lower() == w["title"].lower():
            hwnd = w["hwnd"]
            break
            
    # 2. Fall back to substring match in z-order
    if hwnd is None:
        for w in windows:
            if window_title.lower() in w["title"].lower():
                hwnd = w["hwnd"]
                break
            
    if hwnd is None:
        raise ValueError(f"Window containing '{window_title}' not found.")
        
    # Check if window is minimized
    placement = win32gui.GetWindowPlacement(hwnd)
    if placement[1] == win32con.SW_SHOWMINIMIZED:
        # Restore window
        win32gui.ShowWindow(hwnd, win32con.SW_RESTORE)
        time.sleep(0.25) # wait for restore
        
    # Try capturing directly from DC first (works even if covered by other windows)
    try:
        import win32ui
        # Get client rect
        left, top, right, bottom = win32gui.GetClientRect(hwnd)
        w = right - left
        h = bottom - top
        
        if w > 0 and h > 0:
            hwndDC = win32gui.GetWindowDC(hwnd)
            mfcDC  = win32ui.CreateDCFromHandle(hwndDC)
            saveDC = mfcDC.CreateCompatibleDC()
            
            saveBitMap = win32ui.CreateBitmap()
            saveBitMap.CreateCompatibleBitmap(mfcDC, w, h)
            saveDC.SelectObject(saveBitMap)
            
            # PrintWindow
            result = win32gui.PrintWindow(hwnd, saveDC.GetSafeHdc(), 1)
            
            # Fallback to BitBlt if PrintWindow fails
            if not result:
                clientDC = win32gui.GetDC(hwnd)
                clientMfcDC = win32ui.CreateDCFromHandle(clientDC)
                saveDC.BitBlt((0, 0), (w, h), clientMfcDC, (0, 0), win32con.SRCCOPY)
                clientMfcDC.DeleteDC()
                win32gui.ReleaseDC(hwnd, clientDC)
                
            bmpinfo = saveBitMap.GetInfo()
            bmpstr = saveBitMap.GetBitmapBits(True)
            img = Image.frombuffer('RGB', (bmpinfo['bmWidth'], bmpinfo['bmHeight']), bmpstr, 'raw', 'BGRX', 0, 1)
            
            # Clean up
            win32gui.DeleteObject(saveBitMap.GetHandle())
            saveDC.DeleteDC()
            mfcDC.DeleteDC()
            win32gui.ReleaseDC(hwnd, hwndDC)
            
            if not is_image_blank(img):
                # Successfully captured directly! Export debug image.
                try:
                    img.save("debug_gdi_capture.jpg", "JPEG")
                except Exception:
                    pass
                return img
            else:
                # Captured image was blank. Export blank image for debugging.
                try:
                    img.save("debug_gdi_capture_blank.jpg", "JPEG")
                except Exception:
                    pass
    except Exception as capture_ex:
        log_event(f"Direct DC capture exception: {capture_ex}", "WARNING")

    # Standard Fallback: bring window to foreground and use ImageGrab
    try:
        win32gui.ShowWindow(hwnd, win32con.SW_RESTORE)
        win32gui.SetForegroundWindow(hwnd)
        time.sleep(0.15) # wait for window focus
    except Exception as e:
        # Try advanced thread attachment to bypass Windows SetForegroundWindow restrictions
        try:
            import win32process
            import win32thread
            import win32api
            
            fore_hwnd = win32gui.GetForegroundWindow()
            if fore_hwnd != hwnd:
                fore_thread_id, _ = win32process.GetWindowThreadProcessId(fore_hwnd)
                app_thread_id = win32thread.GetCurrentThreadId()
                
                win32thread.AttachThreadInput(app_thread_id, fore_thread_id, True)
                win32gui.ShowWindow(hwnd, win32con.SW_RESTORE)
                win32gui.SetForegroundWindow(hwnd)
                win32thread.AttachThreadInput(app_thread_id, fore_thread_id, False)
                time.sleep(0.15)
        except Exception:
            pass
            
    # Check if target window is actually in the foreground
    if win32gui.GetForegroundWindow() != hwnd:
        log_event(f"Target window is covered or not in the foreground. Capturing coordinates may grab overlapping windows.", "WARNING")
        
    # Get client rect in screen coordinates
    left, top, right, bottom = win32gui.GetClientRect(hwnd)
    x0, y0 = win32gui.ClientToScreen(hwnd, (left, top))
    x1, y1 = win32gui.ClientToScreen(hwnd, (right, bottom))
    
    width = x1 - x0
    height = y1 - y0
    
    if width <= 0 or height <= 0:
        raise ValueError(f"Invalid window size captured: {width}x{height}")
        
    # Grab the screen rect
    im = ImageGrab.grab(bbox=(x0, y0, x1, y1))
    try:
        im.save("debug_screengrab.jpg", "JPEG")
    except Exception:
        pass
    return im

# Webhook Sync Dispatcher
def sync_to_website(data):
    """Sends the OCR results to the configured leaderboard webhook API."""
    if not config["webhook_url"]:
        log_event("Webhook Sync: No URL configured.", "WARNING")
        return False
        
    headers = {
        "Content-Type": "application/json"
    }
    if config["api_key"]:
        headers["X-API-Key"] = config["api_key"]
        headers["Authorization"] = f"Bearer {config['api_key']}"
        
    try:
        log_event(f"Syncing score updates to webhook: {config['webhook_url']}")
        response = requests.post(config["webhook_url"], json=data, headers=headers, timeout=5)
        if response.status_code in [200, 201]:
            log_event(f"Webhook Sync SUCCESS! Server responded: {response.text}")
            return True
        else:
            log_event(f"Webhook Sync FAILED with status code {response.status_code}: {response.text}", "ERROR")
            return False
    except Exception as e:
        log_event(f"Webhook Sync EXCEPTION: {e}", "ERROR")
        return False

def fetch_and_cache_players():
    """
    Fetches the registered players and teams list from the Next.js API and caches them.
    This ensures that folder watcher and local dashboard uploads can resolve players
    correctly even after a Python server restart.
    """
    if not config.get("webhook_url"):
        return False
        
    try:
        import urllib.parse
        parsed = urllib.parse.urlparse(config["webhook_url"])
        params = urllib.parse.parse_qs(parsed.query)
        match_id = params.get("match_id", [None])[0]
        
        if not match_id:
            return False
            
        base_url = f"{parsed.scheme}://{parsed.netloc}"
        details_url = f"{base_url}/api/ocr/match-details?match_id={match_id}"
        
        headers = {}
        if config.get("api_key"):
            headers["X-API-Key"] = config["api_key"]
            headers["Authorization"] = f"Bearer {config['api_key']}"
            
        log_event(f"Automatically fetching match players from website: {details_url}")
        
        response = requests.get(details_url, headers=headers, timeout=5)
        if response.status_code == 200:
            res_data = response.json()
            teams_map = {t["id"]: t.get("room_slot") for t in res_data.get("teams", [])}
            
            players_list = []
            for p in res_data.get("players", []):
                p_team_id = p.get("tournament_team_id")
                players_list.append({
                    "id": p.get("id"),
                    "player_name": p.get("player_name"),
                    "tournament_team_id": p_team_id,
                    "room_slot": teams_map.get(p_team_id)
                })
                
            state["players"] = players_list
            log_event(f"Successfully fetched and cached {len(players_list)} player rosters from website API.")
            return True
        else:
            log_event(f"Failed to fetch match players from website (status {response.status_code}): {response.text}", "WARNING")
            return False
            
    except Exception as e:
        log_event(f"Error fetching match details from website: {e}", "WARNING")
        return False

# Background Runner Loop
async def background_runner():
    state["is_running"] = True
    log_event("Background OCR processor loop started.")
    
    # Initialize seen files for folder watcher
    if config["capture_source"] == "folder" and os.path.exists(config["watcher_path"]):
        for f in os.listdir(config["watcher_path"]):
            if f.lower().endswith((".jpg", ".jpeg", ".png")):
                path = os.path.join(config["watcher_path"], f)
                state["watcher_seen_files"][f] = os.path.getmtime(path)
                
    while state["is_running"]:
        try:
            current_source = config["capture_source"]
            
            if current_source == "window":
                # Window Capture Mode
                try:
                    title = config["window_title"]
                    img = capture_window_client_area(title)
                    if img:
                        # Save temp frame for processing and display
                        temp_path = os.path.abspath("latest_frame.jpg")
                        img.save(temp_path, "JPEG")
                        
                        log_event(f"Captured client area of '{title}' window successfully.")
                        
                        # Process OCR
                        ocr_data = await ocr_engine.process_image(temp_path)
                        ocr_data = update_state_with_ocr_data(ocr_data, f"Window: {title}")
                        
                        log_event(f"OCR processed window capture. Screen type: {ocr_data.get('screen_type')}")
                        
                        # Webhook sync
                        if config["auto_sync"] and "error" not in ocr_data:
                            sync_to_website(ocr_data)
                except ValueError as ve:
                    log_event(f"Capture error: {ve}", "WARNING")
                except Exception as e:
                    log_event(f"Window capture processing exception: {e}", "ERROR")
                    
            elif current_source == "folder":
                # Folder Watcher Mode
                watcher_path = config["watcher_path"]
                if os.path.exists(watcher_path):
                    files = os.listdir(watcher_path)
                    new_file_detected = False
                    
                    for f in files:
                        if f.lower().endswith((".jpg", ".jpeg", ".png")):
                            full_path = os.path.join(watcher_path, f)
                            mtime = os.path.getmtime(full_path)
                            
                            # If file is new or modified
                            if f not in state["watcher_seen_files"] or state["watcher_seen_files"][f] < mtime:
                                log_event(f"New file detected in watch folder: {f}")
                                state["watcher_seen_files"][f] = mtime
                                new_file_detected = True
                                
                                # Wait a split second for file write to complete
                                await asyncio.sleep(0.3)
                                
                                # Process OCR
                                # Load players list if empty
                                players_list = state.get("players", [])
                                if not players_list:
                                    fetch_and_cache_players()
                                    players_list = state.get("players", [])
                                    
                                ocr_data = await ocr_engine.process_image(full_path, players_list)
                                ocr_data = update_state_with_ocr_data(ocr_data, f"File: {f}")
                                
                                # Save as latest frame
                                try:
                                    img = Image.open(full_path)
                                    img.save("latest_frame.jpg", "JPEG")
                                except Exception as img_err:
                                    pass
                                    
                                log_event(f"OCR processed file '{f}'. Screen type: {ocr_data.get('screen_type')}")
                                
                                # Webhook sync
                                if config["auto_sync"] and "error" not in ocr_data:
                                    sync_to_website(ocr_data)
                                    
                                # Process only one new file per tick to avoid flooding
                                break
                                
        except Exception as loop_ex:
            log_event(f"Background loop error: {loop_ex}", "ERROR")
            
        await asyncio.sleep(config["capture_interval"])

# API ENDPOINTS
class ConfigModel(BaseModel):
    capture_source: str
    watcher_path: str
    window_title: str
    capture_interval: float
    webhook_url: str
    api_key: str
    auto_sync: bool

@app.get("/api/windows")
def api_get_windows():
    try:
        return get_windows_list()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/config")
def api_get_config():
    return config

@app.post("/api/config")
def api_save_config(new_config: ConfigModel):
    global config
    new_data = new_config.dict()
    
    # Verify watcher path exists/is valid
    if new_data["capture_source"] == "folder":
        if not os.path.exists(new_data["watcher_path"]):
            try:
                os.makedirs(new_data["watcher_path"])
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Could not create path: {e}")
                
    config.update(new_data)
    if save_config(config):
        log_event("Configuration updated successfully.")
        return {"status": "ok", "config": config}
    raise HTTPException(status_code=500, detail="Failed to save configuration.")

@app.get("/api/status")
def api_get_status():
    return {
        "is_running": state["is_running"],
        "last_processed_time": state["last_processed_time"],
        "last_processed_source": state["last_processed_source"],
        "last_result": state["last_result"],
        "has_latest_frame": os.path.exists("latest_frame.jpg")
    }

@app.get("/api/logs")
def api_get_logs():
    return {"logs": state["logs"]}

@app.post("/api/upload")
async def api_upload_image(file: UploadFile = File(...), players: str = Form(None)):
    try:
        # Save uploaded file as latest_frame.jpg
        contents = await file.read()
        temp_path = os.path.abspath("latest_frame.jpg")
        with open(temp_path, "wb") as f:
            f.write(contents)
            
        log_event(f"Manual screenshot uploaded: {file.filename}")
        
        # Parse players if provided
        players_list = state.get("players", [])
        if players:
            try:
                players_list = json.loads(players)
                state["players"] = players_list
                log_event(f"Received and cached {len(players_list)} player names from frontend request.")
            except Exception as pe:
                log_event(f"Error parsing players list from form data: {pe}", "WARNING")
                
        # Fallback: if players_list is still empty, try to fetch from Next.js details API
        if not players_list:
            fetch_and_cache_players()
            players_list = state.get("players", [])
        
        # Process OCR
        ocr_data = await ocr_engine.process_image(temp_path, players_list)
        ocr_data = update_state_with_ocr_data(ocr_data, f"Manual Upload: {file.filename}")
        
        log_event(f"OCR processed manual upload. Screen type: {ocr_data.get('screen_type')}")
        
        # Webhook sync
        if config["auto_sync"] and "error" not in ocr_data:
            sync_to_website(ocr_data)
            
        return ocr_data
    except Exception as e:
        log_event(f"Error processing manual upload: {e}", "ERROR")
        raise HTTPException(status_code=500, detail=str(e))

class PlayersModel(BaseModel):
    players: list

@app.post("/api/players")
def api_set_players(payload: PlayersModel):
    state["players"] = payload.players
    state["persistent_slots"] = {}
    log_event(f"Cached {len(payload.players)} players via direct API sync. Reset persistent slots.")
    return {"status": "ok", "count": len(payload.players)}

@app.post("/api/reset_slots")
def api_reset_slots():
    state["persistent_slots"] = {}
    log_event("Persistent slot data reset manually.")
    return {"status": "ok"}

@app.get("/latest_frame.jpg")
def get_latest_frame():
    if os.path.exists("latest_frame.jpg"):
        return StaticFiles(directory=".").lookup_path("latest_frame.jpg")
    raise HTTPException(status_code=404, detail="No frame captured yet.")

@app.get("/api/debug_overlay")
def get_debug_overlay():
    """Serves the debug overlay image with colored detection zone rectangles."""
    from fastapi.responses import FileResponse
    if os.path.exists("debug_overlay.jpg"):
        return FileResponse("debug_overlay.jpg", media_type="image/jpeg")
    raise HTTPException(status_code=404, detail="No debug overlay image. Process an image first.")

@app.post("/api/sync_last")
def api_sync_last():
    if state["last_result"] and "error" not in state["last_result"]:
        success = sync_to_website(state["last_result"])
        return {"status": "success" if success else "failed"}
    raise HTTPException(status_code=400, detail="No valid last result to sync.")

# Serve dashboard static files
# Make sure the public directory exists
os.makedirs("public", exist_ok=True)
app.mount("/dashboard", StaticFiles(directory="public", html=True), name="public")

# Redirect root to dashboard
@app.get("/", response_class=HTMLResponse)
def redirect_to_dashboard():
    return """
    <html>
        <head>
            <meta http-equiv="refresh" content="0; url=/dashboard/" />
        </head>
        <body>
            <p>Redirecting to <a href="/dashboard/">OCR Dashboard</a>...</p>
        </body>
    </html>
    """

# Lifecycle events
@app.on_event("startup")
def startup_event():
    # Fetch active match details from website on startup to populate players cache
    fetch_and_cache_players()
    # Start the background task in the running loop
    asyncio.create_task(background_runner())

@app.on_event("shutdown")
def shutdown_event():
    state["is_running"] = False
