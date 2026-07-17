"""
Capture source abstraction. Everything downstream (roi_loader, preprocess,
ocr_engine, main loop) only ever calls .grab_frame() -> BGR numpy array, so
swapping between a live scrcpy window and static test screenshots is a
one-line config change, not a code change.

Modes (set via CAPTURE_MODE in .env):
  window  - live scrcpy window (production)
  file    - a single static image, re-read from disk every call. Useful for
            testing the OCR/matching pipeline against one known screenshot
            (edit config.py's ALIVE_DIM_THRESHOLD etc. and re-run instantly
            without touching a phone).
  folder  - cycles through images in a folder in sorted filename order, one
            per grab_frame() call, looping at the end. Useful for testing
            the state_tracker's staleness/dedupe/merge logic against a real
            sequence of frames (e.g. your two uploaded screenshots in order),
            since that logic depends on seeing multiple frames over time.
"""
import glob
import os

import cv2
import numpy as np

import config


class StaticImageCapture:
    """Re-reads the same file every call - simulates a frozen live feed."""

    def __init__(self, image_path: str):
        if not os.path.isfile(image_path):
            raise FileNotFoundError(f"TEST_IMAGE_PATH not found: {image_path}")
        self.image_path = image_path

    def grab_frame(self) -> np.ndarray:
        frame = cv2.imread(self.image_path)
        if frame is None:
            raise RuntimeError(f"Failed to read image: {self.image_path}")
        return frame

    def close(self):
        pass


class FolderCapture:
    """Advances one image per grab_frame() call, looping. Sorted by filename,
    so name your test screenshots frame_001.jpg, frame_002.jpg, etc. to
    control playback order."""

    def __init__(self, folder_path: str):
        self.paths = sorted(
            glob.glob(os.path.join(folder_path, "*.jpg"))
            + glob.glob(os.path.join(folder_path, "*.jpeg"))
            + glob.glob(os.path.join(folder_path, "*.png"))
        )
        if not self.paths:
            raise FileNotFoundError(f"No images found in TEST_FOLDER_PATH: {folder_path}")
        self._idx = 0
        print(f"[capture_source] FolderCapture loaded {len(self.paths)} frames from {folder_path}")

    def grab_frame(self) -> np.ndarray:
        path = self.paths[self._idx % len(self.paths)]
        frame = cv2.imread(path)
        if frame is None:
            raise RuntimeError(f"Failed to read image: {path}")
        print(f"[capture_source] Frame {self._idx % len(self.paths) + 1}/{len(self.paths)}: {os.path.basename(path)}")
        self._idx += 1
        return frame

    def close(self):
        pass


def get_capture_source():
    mode = config.CAPTURE_MODE
    if mode == "window":
        from window_capture import ScrcpyCapture
        return ScrcpyCapture()
    elif mode == "file":
        return StaticImageCapture(config.TEST_IMAGE_PATH)
    elif mode == "folder":
        return FolderCapture(config.TEST_FOLDER_PATH)
    else:
        raise ValueError(f"Unknown CAPTURE_MODE '{mode}'. Use 'window', 'file', or 'folder'.")
