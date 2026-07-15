import asyncio
from PIL import Image
import ocr_engine

img_path = r"e:\Projects\CodeLab\System_tools\tournamnet_ocr\public\Screenshot_2026-07-11-16-10-08-95_db2300be643d553259cbc11cd691d2a5.jpg.jpeg"
img = Image.open(img_path)
width, height = img.size
scale_x = width / ocr_engine.STD_WIDTH
scale_y = height / ocr_engine.STD_HEIGHT

for row in range(3):
    for col in range(3):
        card_x = ocr_engine.CARD_X_START + col * ocr_engine.COL_WIDTH
        card_y = ocr_engine.CARD_Y_START + row * ocr_engine.ROW_HEIGHT
        
        print(f"Card {row},{col}:")
        for p_idx in range(4):
            std_y_start = card_y + ocr_engine.PLAYER_Y_OFFSETS[p_idx]
            std_y_end = std_y_start + ocr_engine.PLAYER_HEIGHT
            std_x_start = card_x + 60
            std_x_end = card_x + 350
            
            x_start = int(std_x_start * scale_x)
            x_end = int(std_x_end * scale_x)
            y_start = int(std_y_start * scale_y)
            y_end = int(std_y_end * scale_y)
            
            crop_img = img.crop((x_start, y_start, x_end, y_end))
            gray_crop = crop_img.convert('L')
            pixels = list(gray_crop.getdata())
            max_val = max(pixels) if pixels else 0
            mean_val = sum(pixels)/len(pixels) if pixels else 0
            
            print(f"  Player {p_idx}: max={max_val}, mean={mean_val:.1f}")
