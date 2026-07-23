"""
Interactive Crop Labeling Utility for Fine-Tuning Dataset Preparation.

Displays each crop image from low_confidence_crops/ in an OpenCV window,
shows PaddleOCR's raw guess, and prompts you to type the correct player name.
Appends verified labels directly to low_confidence_crops/rec_gt.txt.

Usage:
    python label_dataset.py
"""
import glob
import os
import cv2


def run_labeler():
    crops_dir = "low_confidence_crops"
    if not os.path.exists(crops_dir):
        print(f"[{crops_dir}] directory does not exist yet. Run main.py first to generate crops.")
        return

    images = sorted(glob.glob(os.path.join(crops_dir, "*.png")))
    if not images:
        print(f"No PNG crops found in {crops_dir}/.")
        return

    gt_file_path = os.path.join(crops_dir, "rec_gt.txt")
    
    # Load existing labels so we don't re-prompt already labeled images
    labeled = set()
    if os.path.exists(gt_file_path):
        with open(gt_file_path, "r", encoding="utf-8") as f:
            for line in f:
                parts = line.strip().split("\t")
                if parts:
                    labeled.add(parts[0])

    unlabeled = [img for img in images if img not in labeled]
    print(f"\n🏷️ Dataset Labeler: {len(images)} total crops ({len(labeled)} already labeled, {len(unlabeled)} remaining).\n")
    print("Controls:")
    print("  - Type correct text and press [Enter] to save label")
    print("  - Press [Enter] on blank to accept raw guess")
    print("  - Type 's' to skip image")
    print("  - Type 'd' to delete corrupt image")
    print("  - Type 'q' to save and exit\n")

    window_name = "Crop Labeler - Close window or type q to exit"
    cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)
    cv2.resizeWindow(window_name, 500, 150)

    count = 0
    with open(gt_file_path, "a", encoding="utf-8") as gt_file:
        for idx, img_path in enumerate(unlabeled, 1):
            frame = cv2.imread(img_path)
            if frame is None:
                continue

            # Upscale image 4x for clear view in labeling window
            h, w = frame.shape[:2]
            preview = cv2.resize(frame, (w * 4, h * 4), interpolation=cv2.INTER_CUBIC)
            cv2.imshow(window_name, preview)
            cv2.waitKey(100)

            filename = os.path.basename(img_path)
            parts = filename.split("_")
            raw_guess = parts[1] if len(parts) > 1 else ""

            user_input = input(f"[{idx}/{len(unlabeled)}] '{filename}'\n  Guess: '{raw_guess}' -> Correct text: ").strip()

            if user_input.lower() == "q":
                print("Exiting labeler...")
                break

            if user_input.lower() == "s":
                print("Skipped.")
                continue

            if user_input.lower() == "d":
                try:
                    os.remove(img_path)
                    print(f"Deleted {filename}.")
                except Exception as e:
                    print(f"Error deleting: {e}")
                continue

            final_label = user_input if user_input else raw_guess
            gt_file.write(f"{img_path}\t{final_label}\n")
            gt_file.flush()
            count += 1
            print(f" Saved: {img_path} -> '{final_label}'\n")

    cv2.destroyAllWindows()
    print(f"Done! Saved {count} new label(s) to {gt_file_path}.")


if __name__ == "__main__":
    run_labeler()
