import re
import os
import asyncio
import numpy as np
from paddleocr import PaddleOCR
from PIL import Image, ImageDraw, ImageFont

# Initialize PaddleOCR once (reused across all calls)
# use_angle_cls=True handles rotated text, lang='en' for English
_paddle_ocr = PaddleOCR(use_angle_cls=True, lang='en', show_log=False)

# Global configuration constants for standard 2772x1240 resolution
STD_WIDTH = 2772
STD_HEIGHT = 1240

# Grid coordinates of cards on standard screen
CARD_X_START = 352
CARD_Y_START = 174
COL_WIDTH = 672
ROW_HEIGHT = 354

# Player name offsets relative to card top-left
PLAYER_Y_OFFSETS = [13, 87, 159, 234]
PLAYER_HEIGHT = 30

def map_to_standard_coords(x, y, w, h, screen_width, screen_height):
    """
    Maps screen coordinates (x, y) from an arbitrary screen resolution/aspect ratio
    back to the standard 2772x1240 coordinate system using 16:9 aspect ratio fitting rules.
    """
    # 16:9 canvas dimensions in standard space
    STD_16_9_W = 1240 * (16 / 9) # 2204.44
    STD_PAD_X = (2772 - STD_16_9_W) / 2 # 283.78
    
    # Check aspect ratio of target screen
    target_aspect = screen_width / screen_height
    std_aspect = 16 / 9
    
    if target_aspect > std_aspect:
        # Wider screen (e.g. 20:9) - padded horizontally
        active_w = screen_height * std_aspect
        pad_x = (screen_width - active_w) / 2
        
        # Map x back
        x_rel = (x - pad_x) / active_w
        x_std = STD_PAD_X + x_rel * STD_16_9_W
        
        # Map y back (full height)
        y_std = (y / screen_height) * 1240
        
        w_std = (w / active_w) * STD_16_9_W
        h_std = (h / screen_height) * 1240
    elif target_aspect < std_aspect:
        # Narrower screen (padded vertically)
        active_h = screen_width / std_aspect
        pad_y = (screen_height - active_h) / 2
        
        # Map x back (full width)
        x_rel = x / screen_width
        x_std = STD_PAD_X + x_rel * STD_16_9_W
        
        # Map y back
        y_rel = (y - pad_y) / active_h
        y_std = y_rel * 1240
        
        w_std = (w / screen_width) * STD_16_9_W
        h_std = (h / active_h) * 1240
    else:
        # Exact 16:9 screen
        x_rel = x / screen_width
        x_std = STD_PAD_X + x_rel * STD_16_9_W
        y_std = (y / screen_height) * 1240
        
        w_std = (w / screen_width) * STD_16_9_W
        h_std = (h / screen_height) * 1240
        
    return x_std, y_std, w_std, h_std

def map_from_standard_coords(std_x, std_y, std_w, std_h, screen_width, screen_height):
    """
    Maps standard 2772x1240 coordinates back to the screen space coordinates.
    """
    STD_16_9_W = 1240 * (16 / 9) # 2204.44
    STD_PAD_X = (2772 - STD_16_9_W) / 2 # 283.78
    
    target_aspect = screen_width / screen_height
    std_aspect = 16 / 9
    
    if target_aspect > std_aspect:
        active_w = screen_height * std_aspect
        pad_x = (screen_width - active_w) / 2
        
        x_rel = (std_x - STD_PAD_X) / STD_16_9_W
        x = pad_x + x_rel * active_w
        y = (std_y / 1240) * screen_height
        
        w = (std_w / STD_16_9_W) * active_w
        h = (std_h / 1240) * screen_height
    elif target_aspect < std_aspect:
        active_h = screen_width / std_aspect
        pad_y = (screen_height - active_h) / 2
        
        x_rel = (std_x - STD_PAD_X) / STD_16_9_W
        x = x_rel * screen_width
        
        y_rel = std_y / 1240
        y = pad_y + y_rel * active_h
        
        w = (std_w / STD_16_9_W) * screen_width
        h = (std_h / 1240) * active_h
    else:
        x_rel = (std_x - STD_PAD_X) / STD_16_9_W
        x = x_rel * screen_width
        y = (std_y / 1240) * screen_height
        w = (std_w / STD_16_9_W) * screen_width
        h = (std_h / 1240) * screen_height
        
    return x, y, w, h

def parse_kills(text):
    """
    Cleans up common OCR misreadings of numbers in the elimination text.
    The game shows: [skull_icon][number] e.g. 💀0, 💀2, 💀12
    OCR reads the skull icon as: /, l, I, t, |, f, i, j, etc.
    So we get: /0, l0, I2, t3, |1, /12, l12, etc.
    The actual kill count is the digit(s) AFTER the icon character.
    """
    text = text.strip()
    if not text:
        return 0
    
    # Common characters that the skull icon gets misread as
    skull_icon_chars = {'/', '\\', 'l', 'I', 'i', 't', 'f', 'j', '|', '[', ']', '(', ')', '{', '}'}
    
    # Strategy 1: If text starts with / followed by something, extract after /
    match = re.search(r'/([^ ]+)', text)
    if match:
        after_slash = match.group(1).strip()
        # Extract pure digits from what follows the slash
        digit_match = re.search(r'\d+', after_slash)
        if digit_match:
            return int(digit_match.group())
        # If no digits, map single character (e.g. /O -> 0)
        char = after_slash[0].lower() if after_slash else ''
        zero_chars = {'o', '0', 'q', 'd'}
        if char in zero_chars:
            return 0
        return 0
    
    # Strategy 2: Check for "Eliminations" / "Finishes" keyword pattern
    match = re.search(r'([^\s]+)\s*(?:Elimin|finish|fin)', text, re.IGNORECASE)
    if match:
        text = match.group(1).strip()
    
    # Strategy 3: If text is [icon_char][digits], skip the icon and parse digits
    # e.g. "l0" -> 0, "I2" -> 2, "t12" -> 12, "|3" -> 3
    if len(text) >= 2 and text[0] in skull_icon_chars:
        rest = text[1:]
        digit_match = re.search(r'\d+', rest)
        if digit_match:
            return int(digit_match.group())
        # Rest might be a letter misread of a digit (e.g. lO -> skip l, O -> 0)
        rest_lower = rest.lower().strip()
        if rest_lower in ('o', 'q', 'd'):
            return 0
    
    # Strategy 4: Extract any digits from the full text
    digits = re.findall(r'\d+', text)
    if digits:
        return int(digits[0])
    
    # Strategy 5: Single character number mapping (last resort)
    number_map = {
        '0': 0, 'o': 0, 'O': 0,
        '1': 1,
        '2': 2,
        '3': 3,
        '4': 4,
        '5': 5,
        '6': 6,
        '7': 7,
        '8': 8,
        '9': 9,
    }
    
    clean_val = text.strip()
    if len(clean_val) == 1 and clean_val in number_map:
        return number_map[clean_val]
        
    return 0

def check_player_alive(img, card_x, card_y, player_idx):
    """
    Crops the player's name region and checks if the text is white (Alive) or greyed out (Dead).
    """
    width, height = img.size
    
    # Calculate standard coordinates
    std_y_start = card_y + PLAYER_Y_OFFSETS[player_idx]
    std_y_end = std_y_start + PLAYER_HEIGHT
    std_x_start = card_x + 60
    std_x_end = card_x + 350
    
    # Map to actual screen coordinates
    x_start, y_start, w, h = map_from_standard_coords(std_x_start, std_y_start, std_x_end - std_x_start, std_y_end - std_y_start, width, height)
    x_end = int(x_start + w)
    y_end = int(y_start + h)
    x_start = int(x_start)
    y_start = int(y_start)
    
    if x_end <= x_start or y_end <= y_start:
        return True
        
    try:
        crop_img = img.crop((x_start, y_start, x_end, y_end))
        gray_crop = crop_img.convert('L')
        pixels = list(gray_crop.getdata())
        if not pixels:
            return True
            
        max_brightness = max(pixels)
        return max_brightness >= 120
    except Exception as e:
        print(f"Error checking alive status for player {player_idx}: {e}")
        return True

def run_paddle_ocr(img, width, height):
    """
    Run PaddleOCR on a PIL Image and return words in the standardized format:
    [{text, x, y, w, h, raw_x, raw_y, raw_w, raw_h}, ...]
    
    PaddleOCR returns: result[page][line] = [[[x1,y1],[x2,y2],[x3,y3],[x4,y4]], (text, confidence)]
    We convert polygon bboxes to (x, y, w, h) format and split multi-word lines into individual words.
    """
    # Convert PIL to numpy array for PaddleOCR
    img_np = np.array(img)
    
    # Run OCR (synchronous)
    result = _paddle_ocr.ocr(img_np, cls=True)
    
    words = []
    if not result or not result[0]:
        return words
    
    for line in result[0]:
        bbox = line[0]  # [[x1,y1],[x2,y2],[x3,y3],[x4,y4]]
        text = line[1][0]  # text string
        confidence = line[1][1]  # confidence score
        
        # Convert polygon to (x, y, w, h) - use bounding rectangle of the polygon
        all_x = [pt[0] for pt in bbox]
        all_y = [pt[1] for pt in bbox]
        raw_x = min(all_x)
        raw_y = min(all_y)
        raw_w = max(all_x) - raw_x
        raw_h = max(all_y) - raw_y
        
        # Split multi-word text into individual words with proportional bboxes
        text_parts = text.split()
        if len(text_parts) <= 1:
            # Single word — use the full bbox
            x_std, y_std, w_std, h_std = map_to_standard_coords(raw_x, raw_y, raw_w, raw_h, width, height)
            words.append({
                "text": text.strip(),
                "x": x_std,
                "y": y_std,
                "w": w_std,
                "h": h_std,
                "raw_x": raw_x,
                "raw_y": raw_y,
                "raw_w": raw_w,
                "raw_h": raw_h,
                "confidence": confidence
            })
        else:
            # Multi-word — split bbox proportionally by character count
            total_chars = sum(len(p) for p in text_parts)
            current_x = raw_x
            for part in text_parts:
                part_ratio = len(part) / total_chars if total_chars > 0 else 1.0 / len(text_parts)
                part_w = raw_w * part_ratio
                
                x_std, y_std, w_std, h_std = map_to_standard_coords(current_x, raw_y, part_w, raw_h, width, height)
                words.append({
                    "text": part,
                    "x": x_std,
                    "y": y_std,
                    "w": w_std,
                    "h": h_std,
                    "raw_x": current_x,
                    "raw_y": raw_y,
                    "raw_w": part_w,
                    "raw_h": raw_h,
                    "confidence": confidence
                })
                current_x += part_w
    
    return words

def get_full_text_from_paddle(img):
    """
    Quick OCR scan to get full text for screen type detection.
    Returns lowercase full text string.
    """
    img_np = np.array(img)
    result = _paddle_ocr.ocr(img_np, cls=True)
    
    if not result or not result[0]:
        return ""
    
    texts = []
    for line in result[0]:
        texts.append(line[1][0])
    
    return " ".join(texts).lower()

async def process_match_screenshot(img_path):
    """
    Parses an active game overlay screenshot.
    """
    if not os.path.exists(img_path):
        return {"error": f"File not found: {img_path}"}
        
    img = Image.open(img_path)
    width, height = img.size
    
    # Create debug image copy for drawing rectangles
    debug_img = img.copy()
    debug_draw = ImageDraw.Draw(debug_img)
    
    # Run PaddleOCR and get standardized word list
    words = run_paddle_ocr(img, width, height)
    
    # Draw all detected OCR word bounding boxes in dim white
    for w in words:
        x1 = int(w["raw_x"])
        y1 = int(w["raw_y"])
        x2 = int(w["raw_x"] + w["raw_w"])
        y2 = int(w["raw_y"] + w["raw_h"])
        debug_draw.rectangle([x1, y1, x2, y2], outline=(255, 255, 255, 80), width=1)
            
    # Extract match metadata
    remaining_players = None
    remaining_teams = None
    
    for i, w in enumerate(words):
        txt = w["text"].lower()
        if "remain" in txt:
            best_num = None
            min_dist = float("inf")
            for other in words:
                if other != w and other["text"].isdigit():
                    dx = other["x"] - (w["x"] + w["w"])
                    dy = abs(other["y"] - w["y"])
                    if 0 <= dx < 250 and dy < 30:
                        if dx < min_dist:
                            min_dist = dx
                            best_num = int(other["text"])
            if best_num is not None:
                remaining_players = best_num
                
        if txt == "team":
            best_num = None
            min_dist = float("inf")
            for other in words:
                if other != w and other["text"].isdigit():
                    dx = other["x"] - (w["x"] + w["w"])
                    dy = abs(other["y"] - w["y"])
                    if 0 <= dx < 250 and dy < 30:
                        if dx < min_dist:
                            min_dist = dx
                            best_num = int(other["text"])
            if best_num is not None:
                remaining_teams = best_num

    # Grid mapping
    grid = {}
    detected_slots = []
    
    for row in range(3):
        for col in range(3):
            card_x = CARD_X_START + col * COL_WIDTH
            card_y = CARD_Y_START + row * ROW_HEIGHT
            
            # --- DEBUG: Draw card boundary (GREEN) ---
            card_x1, card_y1, card_w, card_h = map_from_standard_coords(
                card_x - 15, card_y - 15, 615, 375, width, height)
            debug_draw.rectangle(
                [int(card_x1), int(card_y1), int(card_x1 + card_w), int(card_y1 + card_h)],
                outline=(0, 255, 0), width=2)
            # Label
            try:
                debug_draw.text((int(card_x1) + 4, int(card_y1) + 2), 
                    f"R{row}C{col}", fill=(0, 255, 0))
            except Exception:
                pass
            
            # --- DEBUG: Draw slot number zone (BLUE) ---
            slot_x1, slot_y1, slot_w, slot_h = map_from_standard_coords(
                card_x - 10, card_y - 10, 75, 75, width, height)
            debug_draw.rectangle(
                [int(slot_x1), int(slot_y1), int(slot_x1 + slot_w), int(slot_y1 + slot_h)],
                outline=(50, 100, 255), width=2)
            
            card_words = []
            for w in words:
                cx = w["x"] + w["w"]/2
                cy = w["y"] + w["h"]/2
                if (card_x - 15 <= cx <= card_x + 600) and (card_y - 15 <= cy <= card_y + 360):
                    card_words.append(w)
                    
            slot_header = None
            for w in card_words:
                cx = w["x"] + w["w"]/2
                cy = w["y"] + w["h"]/2
                if (card_x - 10 <= cx <= card_x + 65) and (card_y - 10 <= cy <= card_y + 65):
                    clean_text = re.sub(r'[^0-9]', '', w["text"])
                    if clean_text:
                        slot_header = int(clean_text)
                        detected_slots.append((row, col, slot_header))
                        break
                        
            players_data = []
            for p_idx in range(4):
                p_y_target = card_y + PLAYER_Y_OFFSETS[p_idx]
                
                # --- DEBUG: Draw player name zone (CYAN) ---
                name_x1, name_y1, name_w, name_h = map_from_standard_coords(
                    card_x + 50, p_y_target - 25, 360, 60, width, height)
                debug_draw.rectangle(
                    [int(name_x1), int(name_y1), int(name_x1 + name_w), int(name_y1 + name_h)],
                    outline=(0, 255, 255), width=1)
                
                # --- DEBUG: Draw kills zone (YELLOW) ---
                kill_x1, kill_y1, kill_w, kill_h = map_from_standard_coords(
                    card_x + 410, p_y_target - 25, 185, 60, width, height)
                debug_draw.rectangle(
                    [int(kill_x1), int(kill_y1), int(kill_x1 + kill_w), int(kill_y1 + kill_h)],
                    outline=(255, 255, 0), width=1)
                
                name_words = []
                elim_words = []
                
                for w in card_words:
                    cx = w["x"] + w["w"]/2
                    cy = w["y"] + w["h"]/2
                    
                    if (card_x + 50 <= cx <= card_x + 410) and (p_y_target - 25 <= cy <= p_y_target + 35):
                        name_words.append(w)
                    if (card_x + 410 <= cx <= card_x + 595) and (p_y_target - 25 <= cy <= p_y_target + 35):
                        elim_words.append(w)
                
                name_words.sort(key=lambda item: item["x"])
                player_name = " ".join([w["text"] for w in name_words]).strip()
                
                elim_words.sort(key=lambda item: item["x"])
                elim_text = " ".join([w["text"] for w in elim_words]).strip()
                kills = parse_kills(elim_text) if elim_text else 0
                
                if player_name:
                    alive = check_player_alive(img, card_x, card_y, p_idx)
                    
                    # --- DEBUG: Draw alive check zone (GREEN=alive, RED=dead) ---
                    alive_color = (0, 255, 100) if alive else (255, 50, 50)
                    std_ay = card_y + PLAYER_Y_OFFSETS[p_idx]
                    alive_x1, alive_y1, alive_w, alive_h = map_from_standard_coords(
                        card_x + 60, std_ay, 290, PLAYER_HEIGHT, width, height)
                    debug_draw.rectangle(
                        [int(alive_x1), int(alive_y1), int(alive_x1 + alive_w), int(alive_y1 + alive_h)],
                        outline=alive_color, width=2)
                    
                    # --- DEBUG: Label detected name + kills ---
                    try:
                        label = f"{player_name} | K:{kills} | {'ALIVE' if alive else 'DEAD'}"
                        debug_draw.text((int(name_x1), int(name_y1) - 12), 
                            label, fill=alive_color)
                    except Exception:
                        pass
                    
                    players_data.append({
                        "index": p_idx,
                        "name": player_name,
                        "eliminations": kills,
                        "alive": alive
                    })
                    
            grid[(row, col)] = {
                "detected_slot": slot_header,
                "players": players_data
            }

    # Save debug image
    try:
        debug_img.save("debug_overlay.jpg", "JPEG", quality=95)
    except Exception as e:
        print(f"Failed to save debug image: {e}")

    # Slot Sequence Reconciliation
    offset_votes = {}
    for row, col, slot_num in detected_slots:
        val = (slot_num - 5 - col) / 3 - row
        if val.is_integer() and val >= 0:
            offset = int(val)
            offset_votes[offset] = offset_votes.get(offset, 0) + 1
            
    resolved_offset = max(offset_votes, key=offset_votes.get) if offset_votes else 0
        
    reconciled_slots = {}
    for row in range(3):
        for col in range(3):
            slot_num = (5 + col) + 3 * (row + resolved_offset)
            card_info = grid[(row, col)]
            slot_name = f"{slot_num:02d}"
            
            reconciled_slots[slot_name] = {
                "grid_position": {"row": row, "col": col},
                "players": card_info["players"]
            }
            
    active_slots = {}
    for slot_name, info in reconciled_slots.items():
        if info["players"]:
            active_slots[slot_name] = info
            
    return {
        "screen_type": "in_game_overlay",
        "remaining_players": remaining_players,
        "remaining_teams": remaining_teams,
        "scroll_offset": resolved_offset,
        "slots": active_slots
    }

async def process_results_screenshot(img_path):
    """
    Parses the end-of-match results scoreboard.
    """
    if not os.path.exists(img_path):
        return {"error": f"File not found: {img_path}"}
        
    img = Image.open(img_path)
    width, height = img.size
    
    # Create debug image copy for drawing rectangles
    debug_img = img.copy()
    debug_draw = ImageDraw.Draw(debug_img)
    
    # Run PaddleOCR and get standardized word list
    words = run_paddle_ocr(img, width, height)
    
    # Draw all detected OCR word bounding boxes in dim white
    for w in words:
        x1 = int(w["raw_x"])
        y1 = int(w["raw_y"])
        x2 = int(w["raw_x"] + w["raw_w"])
        y2 = int(w["raw_y"] + w["raw_h"])
        debug_draw.rectangle([x1, y1, x2, y2], outline=(255, 255, 255, 80), width=1)
            
    rank_colors = {
        1: (255, 215, 0),    # Gold
        2: (192, 192, 192),  # Silver
        3: (205, 127, 50),   # Bronze
        4: (100, 200, 255),  # Light blue
        5: (200, 150, 255),  # Light purple
    }
    
    rank_bounds = {
        1: {"x_name": [580, 950], "x_elim": [1230, 1380], "y": [180, 540]},
        2: {"x_name": [580, 950], "x_elim": [1230, 1380], "y": [600, 960]},
        3: {"x_name": [1640, 2050], "x_elim": [2220, 2380], "y": [180, 480]},
        4: {"x_name": [1640, 2050], "x_elim": [2220, 2380], "y": [490, 760]},
        5: {"x_name": [1640, 2050], "x_elim": [2220, 2380], "y": [770, 1050]}
    }
    
    results = {}
    
    for rank, bounds in rank_bounds.items():
        color = rank_colors.get(rank, (0, 255, 0))
        
        # --- DEBUG: Draw rank card full Y-band (GREEN outline) ---
        full_x_min = min(bounds["x_name"][0], bounds["x_elim"][0])
        full_x_max = max(bounds["x_name"][1], bounds["x_elim"][1])
        band_x1, band_y1, band_w, band_h = map_from_standard_coords(
            full_x_min, bounds["y"][0], full_x_max - full_x_min, bounds["y"][1] - bounds["y"][0], width, height)
        debug_draw.rectangle(
            [int(band_x1), int(band_y1), int(band_x1 + band_w), int(band_y1 + band_h)],
            outline=color, width=2)
        try:
            debug_draw.text((int(band_x1) + 4, int(band_y1) + 2), f"RANK #{rank}", fill=color)
        except Exception:
            pass
        
        # --- DEBUG: Draw name zone (CYAN) ---
        name_zx1, name_zy1, name_zw, name_zh = map_from_standard_coords(
            bounds["x_name"][0], bounds["y"][0], 
            bounds["x_name"][1] - bounds["x_name"][0], bounds["y"][1] - bounds["y"][0], width, height)
        debug_draw.rectangle(
            [int(name_zx1), int(name_zy1), int(name_zx1 + name_zw), int(name_zy1 + name_zh)],
            outline=(0, 255, 255), width=1)
        
        # --- DEBUG: Draw elimination zone (YELLOW) ---
        elim_zx1, elim_zy1, elim_zw, elim_zh = map_from_standard_coords(
            bounds["x_elim"][0], bounds["y"][0],
            bounds["x_elim"][1] - bounds["x_elim"][0], bounds["y"][1] - bounds["y"][0], width, height)
        debug_draw.rectangle(
            [int(elim_zx1), int(elim_zy1), int(elim_zx1 + elim_zw), int(elim_zy1 + elim_zh)],
            outline=(255, 255, 0), width=1)
        
        card_words = []
        for w in words:
            cx = w["x"] + w["w"]/2
            cy = w["y"] + w["h"]/2
            if bounds["y"][0] <= cy <= bounds["y"][1]:
                card_words.append(w)
                
        name_words_in_card = [w for w in card_words if bounds["x_name"][0] <= (w["x"] + w["w"]/2) <= bounds["x_name"][1]]
        elim_words_in_card = [w for w in card_words if bounds["x_elim"][0] <= (w["x"] + w["w"]/2) <= bounds["x_elim"][1]]
        
        lines = []
        for nw in name_words_in_card:
            placed = False
            for line in lines:
                avg_y = sum(item["y"] for item in line) / len(line)
                if abs(nw["y"] - avg_y) < 20:
                    line.append(nw)
                    placed = True
                    break
            if not placed:
                lines.append([nw])
                
        for line in lines:
            line.sort(key=lambda w: w["x"])
        lines.sort(key=lambda line: sum(w["y"] for w in line) / len(line))
        
        players = []
        for idx, line in enumerate(lines[:4]):
            name = " ".join([w["text"] for w in line]).strip()
            avg_name_y = sum(w["y"] for w in line) / len(line)
            
            line_elim_words = []
            for ew in elim_words_in_card:
                if abs(ew["y"] - avg_name_y) < 25:
                    line_elim_words.append(ew)
            
            line_elim_words.sort(key=lambda w: w["x"])
            elim_text = " ".join([w["text"] for w in line_elim_words]).strip()
            finishes = parse_kills(elim_text) if elim_text else 0
            
            # --- DEBUG: Label detected player ---
            try:
                first_word = line[0]
                lx, ly, lw, lh = map_from_standard_coords(
                    first_word["x"], first_word["y"] - 15, 300, 12, width, height)
                debug_draw.text((int(lx), int(ly)), 
                    f"{name} | F:{finishes}", fill=(0, 255, 255))
            except Exception:
                pass
            
            players.append({
                "index": idx,
                "name": name,
                "finishes": finishes
            })
            
        if players:
            results[f"rank_{rank}"] = {
                "rank": rank,
                "players": players
            }
            
    # Save debug image
    try:
        debug_img.save("debug_overlay.jpg", "JPEG", quality=95)
    except Exception as e:
        print(f"Failed to save debug image: {e}")
    
    return {
        "screen_type": "match_results",
        "ranks": results
    }

async def process_image(img_path):
    """
    Main entry point. Automatically detects the screen type and processes it.
    """
    if not os.path.exists(img_path):
        return {"error": f"File not found: {img_path}"}
        
    img = Image.open(img_path)
    
    full_text = get_full_text_from_paddle(img)
    
    if "remaining" in full_text or "team" in full_text:
        return await process_match_screenshot(img_path)
    elif "finish" in full_text or "continue" in full_text:
        return await process_results_screenshot(img_path)
    else:
        return await process_match_screenshot(img_path)
