"""
Finds the live scrcpy window and grabs frames from it via mss.
Captures by window title substring, re-locates the window every call so it
keeps working if the user drags/resizes it - which matters because our ROI
profile is stored in FRACTIONAL coordinates (0-1) specifically so window
resizing doesn't break calibration.
"""
from dataclasses import dataclass

import mss
import numpy as np

try:
    import pygetwindow as gw
except ImportError:
    gw = None

import config


@dataclass
class WindowRect:
    left: int
    top: int
    width: int
    height: int


class ScrcpyCapture:
    def __init__(self, title_substring: str = None):
        self.title_substring = title_substring or config.SCRCPY_WINDOW_TITLE
        self._sct = mss.mss()
        self._last_rect: WindowRect | None = None

    def locate_window(self) -> WindowRect:
        if gw is None:
            raise RuntimeError(
                "pygetwindow not available. This capture method requires Windows. "
                "If you're on Linux/Mac, swap this module for a wmctrl/Quartz based finder."
            )
        matches = [w for w in gw.getAllWindows() if self.title_substring.lower() in w.title.lower()]
        if not matches:
            raise RuntimeError(
                f"No window found with title containing '{self.title_substring}'. "
                f"Is scrcpy running? Launch it with: scrcpy --window-title=\"{self.title_substring}\""
            )
        w = matches[0]
        if w.isMinimized:
            raise RuntimeError("scrcpy window is minimized - restore it before capturing.")
        rect = WindowRect(left=w.left, top=w.top, width=w.width, height=w.height)
        self._last_rect = rect
        return rect

    def grab_frame(self) -> np.ndarray:
        """Returns a BGR numpy array (OpenCV-compatible) of the current window."""
        rect = self.locate_window()
        monitor = {"left": rect.left, "top": rect.top, "width": rect.width, "height": rect.height}
        shot = self._sct.grab(monitor)
        frame = np.array(shot)  # BGRA
        return frame[:, :, :3]  # drop alpha -> BGR

    def close(self):
        self._sct.close()
