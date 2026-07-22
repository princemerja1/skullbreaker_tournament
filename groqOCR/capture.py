import io

try:
    from PIL import Image
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

try:
    import mss
    import mss.tools
    HAS_MSS = True
except ImportError:
    HAS_MSS = False

class ScreenCapture:
    def __init__(self):
        self.mss_ctx = mss.mss() if (HAS_MSS and HAS_PIL) else None

    def capture_screen_bytes(self, monitor_index: int = 1) -> bytes:
        """Captures primary screen and returns image bytes as JPEG."""
        if not HAS_PIL:
            raise RuntimeError("Pillow is not installed. Please run 'pip install pillow mss' for live screen capture.")

        if HAS_MSS and self.mss_ctx:
            monitors = self.mss_ctx.monitors
            idx = monitor_index if monitor_index < len(monitors) else 1
            sct_img = self.mss_ctx.grab(monitors[idx])
            
            img = Image.frombytes("RGB", sct_img.size, sct_img.bgra, "raw", "BGRX")
            buffer = io.BytesIO()
            img.save(buffer, format="JPEG", quality=85)
            return buffer.getvalue()
        else:
            from PIL import ImageGrab
            img = ImageGrab.grab()
            buffer = io.BytesIO()
            img.save(buffer, format="JPEG", quality=85)
            return buffer.getvalue()

    def capture_screen_file(self, output_path: str = "temp_capture.jpg", monitor_index: int = 1) -> str:
        """Captures screen and saves to filepath."""
        img_bytes = self.capture_screen_bytes(monitor_index)
        with open(output_path, "wb") as f:
            f.write(img_bytes)
        return output_path
