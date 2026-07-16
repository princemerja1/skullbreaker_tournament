import re
import os
import asyncio
import cv2

# Workaround for PaddlePaddle protobuf compatibility error
os.environ['PROTOCOL_BUFFERS_PYTHON_IMPLEMENTATION'] = 'python'
# Prevent MKLDNN (oneDNN) runtime crashes on Windows
os.environ['FLAGS_use_mkldnn'] = '0'

import numpy as np
from paddleocr import PaddleOCR
from PIL import Image, ImageDraw, ImageFont

# Initialize PaddleOCR once (reused across all calls)
# use_angle_cls=True handles rotated text, lang='en' for English, show_log=False reduces console spam
_paddle_ocr = PaddleOCR(use_angle_cls=True, lang='en', show_log=False)

def preprocess_image_for_ocr(img_np):
    """
    Applies Grayscale conversion, CLAHE (Adaptive Histogram Equalization), and Unsharp Masking
    to enhance text contrast and edge sharpness, significantly boosting OCR recognition accuracy.
    """
    # 1. Convert to grayscale
    if len(img_np.shape) == 3:
        gray = cv2.cvtColor(img_np, cv2.COLOR_RGB2GRAY)
    else:
        gray = img_np

    # 2. Apply CLAHE (Contrast Limited Adaptive Histogram Equalization)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)

    # 3. Apply Unsharp Masking / Sharpening using a high-pass kernel
    kernel = np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]])
    sharpened = cv2.filter2D(enhanced, -1, kernel)

    # 4. Convert back to RGB for PaddleOCR
    return cv2.cvtColor(sharpened, cv2.COLOR_GRAY2RGB)

def levenshtein_distance(s1, s2):
    """
    Computes the Levenshtein distance between two strings with custom edit costs
    prioritizing common OCR character substitutions in competitive gaming names.
    """
    if len(s1) < len(s2):
        return levenshtein_distance(s2, s1)
    if len(s2) == 0:
        return len(s1)

    previous_row = range(len(s2) + 1)
    for i, c1 in enumerate(s1):
        current_row = [i + 1]
        for j, c2 in enumerate(s2):
            insertions = previous_row[j + 1] + 1
            deletions = current_row[j] + 1

            # Custom cost substitution for common gaming OCR confusion pairs
            if c1 == c2:
                substitution_cost = 0
            elif (c1 in 'il1|I' and c2 in 'il1|I') or \
                 (c1 in '0oOqQdD' and c2 in '0oOqQdD') or \
                 (c1 in 'sS5' and c2 in 'sS5') or \
                 (c1 in 'bB8' and c2 in 'bB8') or \
                 (c1 in 'uUvV' and c2 in 'uUvV') or \
                 (c1 in 'zZ2' and c2 in 'zZ2'):
                substitution_cost = 0.3 # Low penalty substitution
            else:
                substitution_cost = 1.0

            current_row.append(min(insertions, deletions, previous_row[j] + substitution_cost))
        previous_row = current_row

    return previous_row[-1]

def levenshtein_similarity(s1, s2):
    """
    Normalizes the custom Levenshtein distance to a similarity score between 0.0 and 1.0.
    """
    if not s1 and not s2:
        return 1.0
    if not s1 or not s2:
        return 0.0
    dist = levenshtein_distance(s1, s2)
    return 1.0 - (dist / max(len(s1), len(s2)))

def split_into_segments(name):
    """
    Splits gaming names into segments based on camelCase transitions and punctuation boundaries.
    e.g., "GodLJonathan" -> ["godl", "jonathan"], "Sb_B2k" -> ["sb", "b2k"]
    """
    if not name:
        return []
    # 1. Split camelCase transitions (e.g., lowercase followed by uppercase, or letter followed by uppercase+lowercase)
    s = re.sub(r'([a-zA-Z0-9])([A-Z][a-z])', r'\1 \2', name)
    s = re.sub(r'([a-z0-9])([A-Z])', r'\1 \2', s)
    
    # 2. Split by common gaming name delimiters
    parts = re.split(r'[\s_\-\.xX]', s)
    return [p.strip().lower() for p in parts if len(p.strip()) >= 2]

def partial_levenshtein_similarity(p_name, ocr_name):
    """
    Computes partial similarity by aligning the shorter player name against the best-matching
    sliding window of the OCR name. Excludes tags and resolves typos within the core name.
    """
    if not p_name or not ocr_name:
        return 0.0
    if len(p_name) > len(ocr_name):
        return levenshtein_similarity(p_name, ocr_name)

    best_sim = 0.0
    p_len = len(p_name)
    # Check sliding windows around the same size as the player name (range p_len-1 to p_len+1)
    for w_len in range(max(1, p_len - 1), min(len(ocr_name) + 1, p_len + 2)):
        for i in range(len(ocr_name) - w_len + 1):
            window = ocr_name[i:i+w_len]
            sim = levenshtein_similarity(p_name, window)
            if sim > best_sim:
                best_sim = sim
    return best_sim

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

class OCRLine:
    def __init__(self, text, bbox, confidence, screen_width, screen_height):
        self.text = text
        self.raw_bbox = bbox
        self.confidence = confidence
        
        all_x = [pt[0] for pt in bbox]
        all_y = [pt[1] for pt in bbox]
        self.raw_x = min(all_x)
        self.raw_y = min(all_y)
        self.raw_w = max(all_x) - self.raw_x
        self.raw_h = max(all_y) - self.raw_y
        
        self.x, self.y, self.w, self.h = map_to_standard_coords(
            self.raw_x, self.raw_y, self.raw_w, self.raw_h, screen_width, screen_height
        )
        self.cx = self.x + self.w / 2
        self.cy = self.y + self.h / 2

import difflib

def normalize_name(name):
    if not name:
        return ""
    # Strip spaces and symbols to leave only lowercase alphanumeric chars
    return re.sub(r'[^a-zA-Z0-9]', '', name).lower()

def normalize_name_for_matching(name):
    if not name:
        return ""
    # Strip spaces and symbols to leave only lowercase alphanumeric chars
    name = re.sub(r'[^a-zA-Z0-9]', '', name).lower()
    # Map confusing characters to standard representative characters
    name = re.sub(r'[il1|I]', 'i', name)
    name = re.sub(r'[o0qdOQ]', 'o', name)
    name = re.sub(r'[s5S]', 's', name)
    name = re.sub(r'[b8B]', 'b', name)
    name = re.sub(r'[uvUV]', 'u', name)
    name = re.sub(r'[z2Z]', 'z', name)
    return name

def match_player_name(ocr_text, players_list, threshold=0.65):
    """
    Highly robust player name matching system designed for complex competitive gaming names.
    Uses character normalization to resolve common OCR misreadings, combined with difflib sequence matching
    for robust tag/substring handling.
    """
    if not players_list:
        return None, 0.0
        
    # 1. Clean the OCR text by stripping trailing kills suffix
    kills_suffix_match = list(re.finditer(r'(?:\s+|^)(?:/|\\|l|I|i|t|f|j|\||💀)\s*\d+', ocr_text))
    if kills_suffix_match:
        last_match = kills_suffix_match[-1]
        cleaned_ocr = ocr_text[:last_match.start()].strip()
    else:
        cleaned_ocr = ocr_text.strip()
        kills_match = re.search(r'\s+\d+\s*(?:Elimin|finish|fin|kill|kl|ations|s)*$', cleaned_ocr, re.IGNORECASE)
        if kills_match:
            cleaned_ocr = cleaned_ocr[:kills_match.start()].strip()
        else:
            kills_match = re.search(r'\s+\d+$', cleaned_ocr)
            if kills_match:
                cleaned_ocr = cleaned_ocr[:kills_match.start()].strip()
                
    normalized_ocr = normalize_name_for_matching(cleaned_ocr)
    if not normalized_ocr:
        return None, 0.0
        
    best_match = None
    best_score = 0.0
    
    # Pre-parse OCR name segments using delimiters and camelCase splitting
    ocr_segments = [normalize_name_for_matching(s) for s in split_into_segments(cleaned_ocr)]
    
    for p in players_list:
        p_name = p.get("player_name", "") or p.get("name", "")
        normalized_p = normalize_name_for_matching(p_name)
        if not normalized_p:
            continue
            
        # Strategy 1: Exact Match (Normalized)
        if normalized_p == normalized_ocr:
            return p, 1.0
            
        # Strategy 2: Core Substring Match (e.g., Sb_B2k contains B2k)
        if len(normalized_p) >= 3 and len(normalized_ocr) >= 3:
            if normalized_p in normalized_ocr or normalized_ocr in normalized_p:
                ratio = difflib.SequenceMatcher(None, normalized_p, normalized_ocr).ratio()
                score = 0.8 + (ratio * 0.2)
                if score > best_score:
                    best_score = score
                    best_match = p
                    continue
 
        # Strategy 3: Segment-Based Match (Handles clan tags Sb_, WHATx, camelCase tags like GodL)
        p_segments = [normalize_name_for_matching(s) for s in split_into_segments(p_name)]
        for p_seg in p_segments:
            if len(p_seg) >= 3:
                # Exact segment containment
                if p_seg in normalized_ocr:
                    score = 0.75 + (len(p_seg) / len(p_name)) * 0.15
                    if score > best_score:
                        best_score = score
                        best_match = p
                # Fuzzy segment match against OCR segments
                for ocr_seg in ocr_segments:
                    if len(ocr_seg) >= 3:
                        seg_ratio = difflib.SequenceMatcher(None, p_seg, ocr_seg).ratio()
                        if seg_ratio >= 0.8:
                            score = 0.75 + (seg_ratio * 0.15)
                            if score > best_score:
                                best_score = score
                                best_match = p
                                
        # Strategy 4: Standard Fuzzy Full String Distance (Fallback)
        ratio = difflib.SequenceMatcher(None, normalized_p, normalized_ocr).ratio()
        if ratio > best_score:
            best_score = ratio
            best_match = p
            
    if best_match and best_score >= threshold:
        return best_match, best_score
    return None, 0.0

def extract_kills(ocr_text):
    ocr_text = ocr_text.strip()
    if not ocr_text:
        return 0
        
    # Strategy 1: Look for skull icon / slash patterns followed by digits anywhere in the line.
    # Take the last match in the string to avoid matching character patterns in player names (e.g. "l0" in "TSx1pl0s").
    # Common characters that the skull icon gets misread as: /, \, l, I, i, t, f, j, |, 💀
    skull_matches = list(re.finditer(r'(?:/|\\|l|I|i|t|f|j|\||💀)\s*(\d+)', ocr_text))
    if skull_matches:
        return int(skull_matches[-1].group(1))
        
    # Strategy 2: Look for digits followed by keyword (e.g. "2 Eliminations", "2 finish")
    keyword_pattern = re.search(r'\b(\d+)\s*(?:Elimin|finish|fin|kill|kl)\b', ocr_text, re.IGNORECASE)
    if keyword_pattern:
        return int(keyword_pattern.group(1))
        
    # Strategy 3: Check for trailing digits
    digits_match = re.search(r'\b\d+\b\s*$', ocr_text)
    if digits_match:
        return int(digits_match.group())
        
    # Strategy 4: Standard parse fallback on the last word
    last_word = ocr_text.split()[-1] if ocr_text.split() else ""
    if last_word:
        return parse_kills(last_word)
    return 0

def get_full_text_from_paddle(img):
    img_np = np.array(img)
    preprocessed_np = preprocess_image_for_ocr(img_np)
    result = _paddle_ocr.ocr(preprocessed_np, cls=True)
    if not result or not result[0]:
        return ""
    texts = []
    for line in result[0]:
        texts.append(line[1][0])
    return " ".join(texts).lower()

async def process_match_screenshot(img_path, players_list=None):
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
    
    # Run PaddleOCR on preprocessed image
    img_np = np.array(img)
    preprocessed_np = preprocess_image_for_ocr(img_np)
    result = _paddle_ocr.ocr(preprocessed_np, cls=True)
    
    ocr_lines = []
    if result and result[0]:
        for line in result[0]:
            bbox = line[0]
            text = line[1][0]
            confidence = line[1][1]
            ocr_lines.append(OCRLine(text, bbox, confidence, width, height))
    
    # Draw all detected OCR bounding boxes in dim white
    for oline in ocr_lines:
        x1 = int(oline.raw_x)
        y1 = int(oline.raw_y)
        x2 = int(oline.raw_x + oline.raw_w)
        y2 = int(oline.raw_y + oline.raw_h)
        debug_draw.rectangle([x1, y1, x2, y2], outline=(255, 255, 255, 80), width=1)
            
    # Extract match metadata
    remaining_players = None
    remaining_teams = None
    
    for oline in ocr_lines:
        txt = oline.text.lower()
        if "remain" in txt:
            best_num = None
            min_dist = float("inf")
            for other in ocr_lines:
                if other != oline and other.text.isdigit():
                    dx = other.x - (oline.x + oline.w)
                    dy = abs(other.y - oline.y)
                    if 0 <= dx < 250 and dy < 30:
                        if dx < min_dist:
                            min_dist = dx
                            best_num = int(other.text)
            if best_num is not None:
                remaining_players = best_num
                
        if txt == "team" or "teams" in txt:
            best_num = None
            min_dist = float("inf")
            for other in ocr_lines:
                if other != oline and other.text.isdigit():
                    dx = other.x - (oline.x + oline.w)
                    dy = abs(other.y - oline.y)
                    if 0 <= dx < 250 and dy < 30:
                        if dx < min_dist:
                            min_dist = dx
                            best_num = int(other.text)
            if best_num is not None:
                remaining_teams = best_num

    # 1. Global slot number detection and card anchoring
    detected_slots_global = [] # list of tuple (row, col, slot_num, oline)
    
    for oline in ocr_lines:
        clean_text = re.sub(r'[^0-9]', '', oline.text)
        if clean_text and len(clean_text) <= 2:
            try:
                val = int(clean_text)
                if 1 <= val <= 25:
                    col = None
                    if 320 <= oline.cx <= 440:
                        col = 0
                    elif 990 <= oline.cx <= 1110:
                        col = 1
                    elif 1660 <= oline.cx <= 1780:
                        col = 2
                        
                    row = None
                    if 0 <= oline.cy < 388:
                        row = 0
                    elif 388 <= oline.cy < 742:
                        row = 1
                    elif 742 <= oline.cy <= 1150:
                        row = 2
                        
                    if col is not None and row is not None:
                        # Since tournament slots start at 5, single digits 1-4 must be misreads of 11-14
                        if val in [1, 2, 3, 4]:
                            val = val + 10
                        detected_slots_global.append((row, col, val, oline))
            except ValueError:
                pass

    # Correct single-digit misreads (e.g. 11/21 read as 1, 12/22 read as 2, etc.) using other visible 2-digit slot numbers
    corrected_slots_global = []
    for r, c, val, oline in detected_slots_global:
        corrected_val = val
        if val < 10:
            for other_r, other_c, other_val, _ in detected_slots_global:
                if other_val >= 10:
                    expected = other_val + (c - other_c) + 3 * (r - other_r)
                    if expected > 0 and expected % 10 == val:
                        corrected_val = expected
                        break
        corrected_slots_global.append((r, c, corrected_val, oline))
    detected_slots_global = corrected_slots_global

    # Compute median alignment offset for the entire grid based on detected slot positions
    dx_list = []
    dy_list = []
    for r, c, val, oline in detected_slots_global:
        nominal_cx = CARD_X_START + c * COL_WIDTH + 37
        nominal_cy = CARD_Y_START + r * ROW_HEIGHT + 37
        dx_list.append(oline.cx - nominal_cx)
        dy_list.append(oline.cy - nominal_cy)
        
    grid_dx = np.median(dx_list) if dx_list else 0.0
    grid_dy = np.median(dy_list) if dy_list else 0.0

    # Grid mapping
    grid = {}
    detected_slots = []
    for r, c, val, oline in detected_slots_global:
        detected_slots.append((r, c, val))
    
    for row in range(3):
        for col in range(3):
            # Compute card coordinates aligned dynamically to the screen layout
            card_x = CARD_X_START + col * COL_WIDTH + grid_dx
            card_y = CARD_Y_START + row * ROW_HEIGHT + grid_dy
            
            # Identify slot number from global scan
            slot_header = None
            for r, c, val, oline in detected_slots_global:
                if r == row and c == col:
                    slot_header = val
                    break
            
            # --- DEBUG: Draw card boundary (GREEN) ---
            card_x1, card_y1, card_w, card_h = map_from_standard_coords(
                card_x - 15, card_y - 15, 615, 375, width, height)
            debug_draw.rectangle(
                [int(card_x1), int(card_y1), int(card_x1 + card_w), int(card_y1 + card_h)],
                outline=(0, 255, 0), width=2)
            # Label
            try:
                debug_draw.text((int(card_x1) + 4, int(card_y1) + 2), 
                    f"R{row}C{col} (Slot {slot_header if slot_header is not None else 'NA'})", fill=(0, 255, 0))
            except Exception:
                pass
            
            # --- DEBUG: Draw slot number zone (BLUE) ---
            slot_x1, slot_y1, slot_w, slot_h = map_from_standard_coords(
                card_x - 10, card_y - 10, 75, 75, width, height)
            debug_draw.rectangle(
                [int(slot_x1), int(slot_y1), int(slot_x1 + slot_w), int(slot_y1 + slot_h)],
                outline=(50, 100, 255), width=2)
            
            # Get card specific lines relative to derived card boundaries
            card_lines = []
            for oline in ocr_lines:
                if (card_x - 15 <= oline.cx <= card_x + 600) and (card_y - 15 <= oline.cy <= card_y + 360):
                    card_lines.append(oline)
                        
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
                
                # Collect lines in this row range
                row_lines = []
                for oline in card_lines:
                    if p_y_target - 25 <= oline.cy <= p_y_target + 35:
                        if card_x + 50 <= oline.cx <= card_x + 595:
                            row_lines.append(oline)
                            
                # Sort row lines from left to right (horizontal sequence)
                row_lines.sort(key=lambda item: item.x)
                row_text = " ".join([oline.text for oline in row_lines]).strip()
                
                if row_text:
                    # Extract kills and check alive status (deferred name matching to Phase 2)
                    kills = extract_kills(row_text)
                    alive = check_player_alive(img, card_x, card_y, p_idx)
                    
                    # --- DEBUG: Draw alive check zone (GREEN=alive, RED=dead) ---
                    alive_color = (0, 255, 100) if alive else (255, 50, 50)
                    std_ay = card_y + PLAYER_Y_OFFSETS[p_idx]
                    alive_x1, alive_y1, alive_w, alive_h = map_from_standard_coords(
                        card_x + 60, std_ay, 290, PLAYER_HEIGHT, width, height)
                    debug_draw.rectangle(
                        [int(alive_x1), int(alive_y1), int(alive_x1 + alive_w), int(alive_y1 + alive_h)],
                        outline=alive_color, width=2)
                    
                    players_data.append({
                        "index": p_idx,
                        "row_text": row_text,
                        "eliminations": kills,
                        "alive": alive,
                        "name_x1": name_x1,
                        "name_y1": name_y1
                    })
                    
            grid[(row, col)] = {
                "detected_slot": slot_header,
                "players": players_data
            }

    # Dynamic Slot Reconciliation using Voting System
    reconciled_slots = {}
    for row in range(3):
        for col in range(3):
            # Collect votes for this slot
            votes = {}
            for r, c, slot_val in detected_slots:
                # Slot numbers increment horizontally by 1, and vertically by 3.
                # So we can calculate target slot based on the detected slot:
                predicted_slot = slot_val + (col - c) + 3 * (row - r)
                if predicted_slot > 0:
                    votes[predicted_slot] = votes.get(predicted_slot, 0) + 1
            
            if votes:
                # Use the slot number with the most votes
                slot_num = max(votes, key=votes.get)
                # Since tournament slots start at 5, single digits 1-4 must be corrected to 11-14
                if slot_num in [1, 2, 3, 4]:
                    slot_num = slot_num + 10
            else:
                # Fallback default grid slot mapping (5 to 13) if no slots detected on screen
                slot_num = (5 + col) + 3 * row
                
            card_info = grid[(row, col)]
            slot_name = f"{slot_num:02d}"
            
            # --- PHASE 2: Slot-level Player Matching ---
            # Filter the player list by slot_num. Try both "room_slot" and "slot" keys.
            slot_players = []
            if players_list:
                for p in players_list:
                    p_slot = p.get("room_slot")
                    if p_slot is None:
                        p_slot = p.get("slot")
                    if p_slot is not None:
                        try:
                            if int(p_slot) == int(slot_num):
                                slot_players.append(p)
                        except Exception:
                            pass
            
            players_data_final = []
            for p_info in card_info["players"]:
                row_text = p_info["row_text"]
                # Match using slot-filtered list first
                matched_player, match_score = match_player_name(row_text, slot_players)
                
                # Fallback to full players list if not matched in slot
                if not matched_player and players_list:
                    matched_player, match_score = match_player_name(row_text, players_list)
                    
                if matched_player:
                    player_name = matched_player.get("player_name", "") or matched_player.get("name", "")
                else:
                    # Raw OCR fallback, strip trailing kills digits if present
                    player_name = row_text
                    kills_match = re.search(r'\s+\d+$', player_name)
                    if kills_match:
                        player_name = player_name[:kills_match.start()].strip()
                        
                # Draw debug name label on overlay
                try:
                    alive_color = (0, 255, 100) if p_info["alive"] else (255, 50, 50)
                    label = f"{player_name} | K:{p_info['eliminations']} | {'ALIVE' if p_info['alive'] else 'DEAD'}"
                    debug_draw.text((int(p_info["name_x1"]), int(p_info["name_y1"]) - 12), 
                        label, fill=alive_color)
                except Exception:
                    pass
                    
                players_data_final.append({
                    "index": p_info["index"],
                    "name": player_name,
                    "eliminations": p_info["eliminations"],
                    "alive": p_info["alive"],
                    "matched": matched_player is not None
                })
                
            reconciled_slots[slot_name] = {
                "grid_position": {"row": row, "col": col},
                "players": players_data_final
            }

    # Save debug overlay image
    try:
        debug_img.save("debug_overlay.jpg", "JPEG", quality=95)
    except Exception as e:
        print(f"Failed to save debug image: {e}")
            
    active_slots = {}
    for slot_name, info in reconciled_slots.items():
        if info["players"]:
            active_slots[slot_name] = info
            
    # Calculate resolved offset relative to base 5 for backward compatibility
    all_slot_nums = [slot_val for r, c, slot_val in detected_slots]
    min_slot = min(all_slot_nums) if all_slot_nums else 5
    resolved_offset = max(0, (min_slot - 5) // 3)
            
    return {
        "screen_type": "in_game_overlay",
        "remaining_players": remaining_players,
        "remaining_teams": remaining_teams,
        "scroll_offset": resolved_offset,
        "slots": active_slots
    }

async def process_results_screenshot(img_path, players_list=None):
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
    
    # Run PaddleOCR on preprocessed image
    img_np = np.array(img)
    preprocessed_np = preprocess_image_for_ocr(img_np)
    result = _paddle_ocr.ocr(preprocessed_np, cls=True)
    
    ocr_lines = []
    if result and result[0]:
        for line in result[0]:
            bbox = line[0]
            text = line[1][0]
            confidence = line[1][1]
            ocr_lines.append(OCRLine(text, bbox, confidence, width, height))
    
    # Draw all detected OCR bounding boxes in dim white
    for oline in ocr_lines:
        x1 = int(oline.raw_x)
        y1 = int(oline.raw_y)
        x2 = int(oline.raw_x + oline.raw_w)
        y2 = int(oline.raw_y + oline.raw_h)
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
        
        # --- DEBUG: Draw rank card Y-band ---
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
        
        # --- DEBUG: Draw name zone ---
        name_zx1, name_zy1, name_zw, name_zh = map_from_standard_coords(
            bounds["x_name"][0], bounds["y"][0], 
            bounds["x_name"][1] - bounds["x_name"][0], bounds["y"][1] - bounds["y"][0], width, height)
        debug_draw.rectangle(
            [int(name_zx1), int(name_zy1), int(name_zx1 + name_zw), int(name_zy1 + name_zh)],
            outline=(0, 255, 255), width=1)
        
        # --- DEBUG: Draw elimination zone ---
        elim_zx1, elim_zy1, elim_zw, elim_zh = map_from_standard_coords(
            bounds["x_elim"][0], bounds["y"][0],
            bounds["x_elim"][1] - bounds["x_elim"][0], bounds["y"][1] - bounds["y"][0], width, height)
        debug_draw.rectangle(
            [int(elim_zx1), int(elim_zy1), int(elim_zx1 + elim_zw), int(elim_zy1 + elim_zh)],
            outline=(255, 255, 0), width=1)
        
        # Filter lines inside this card
        card_lines = []
        for oline in ocr_lines:
            if bounds["y"][0] - 15 <= oline.cy <= bounds["y"][1] + 15:
                card_lines.append(oline)
                
        # Group lines vertically by player lines (usually up to 4 lines)
        lines_grouped = []
        for oline in card_lines:
            if (bounds["x_name"][0] <= oline.cx <= bounds["x_name"][1]) or (bounds["x_elim"][0] <= oline.cx <= bounds["x_elim"][1]):
                placed = False
                for group in lines_grouped:
                    avg_y = sum(item.cy for item in group) / len(group)
                    if abs(oline.cy - avg_y) < 25:
                        group.append(oline)
                        placed = True
                        break
                if not placed:
                    lines_grouped.append([oline])
                    
        # Sort rows vertically
        lines_grouped.sort(key=lambda group: sum(item.cy for item in group) / len(group))
        
        players = []
        for idx, group in enumerate(lines_grouped[:4]):
            # Sort row horizontally
            group.sort(key=lambda item: item.x)
            row_text = " ".join([item.text for item in group]).strip()
            
            if row_text:
                # Match database players
                matched_player, match_score = match_player_name(row_text, players_list)
                
                if matched_player:
                    player_name = matched_player.get("player_name", "") or matched_player.get("name", "")
                else:
                    player_name = row_text
                    kills_match = re.search(r'\s+\d+$', player_name)
                    if kills_match:
                        player_name = player_name[:kills_match.start()].strip()
                        
                # Extract finishes
                finishes = extract_kills(row_text)
                
                # --- DEBUG: Label detected player ---
                try:
                    first_item = group[0]
                    lx, ly, lw, lh = map_from_standard_coords(
                        first_item.x, first_item.y - 15, 300, 12, width, height)
                    debug_draw.text((int(lx), int(ly)), 
                        f"{player_name} | F:{finishes}", fill=(0, 255, 255))
                except Exception:
                    pass
                
                players.append({
                    "index": idx,
                    "name": player_name,
                    "finishes": finishes,
                    "matched": matched_player is not None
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

async def process_image(img_path, players_list=None):
    """
    Main entry point. Automatically detects the screen type and processes it.
    """
    if not os.path.exists(img_path):
        return {"error": f"File not found: {img_path}"}
        
    img = Image.open(img_path)
    
    full_text = get_full_text_from_paddle(img)
    
    if "remaining" in full_text or "team" in full_text:
        return await process_match_screenshot(img_path, players_list)
    elif "finish" in full_text or "continue" in full_text:
        return await process_results_screenshot(img_path, players_list)
    else:
        return await process_match_screenshot(img_path, players_list)
