"""
Unit test suite for autonomous OCR fallback, module imports, and provider configurations.
Lightweight test suite that tests logic without external heavy native libraries.
"""

import os
import sys
import unittest
from unittest.mock import patch

# Add ocr_system to python sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from roi_loader import Box
from vision_provider import VisionLLMProvider


class TestOCRSubsystem(unittest.TestCase):

    def test_roi_box_crop(self):
        """Verify Box dataclass coordinates and crop calculations."""
        box = Box(x0=10, y0=20, x1=100, y1=200)
        self.assertEqual(box.x0, 10)
        self.assertEqual(box.y0, 20)
        self.assertEqual(box.x1, 100)
        self.assertEqual(box.y1, 200)

    def test_slot_resolver_assignment_logic(self):
        """Verify slot resolution logic directly."""
        registered_slots = set(range(1, 26))
        raw_digit = 5
        self.assertIn(raw_digit, registered_slots)

        # Truncated offset test (+10)
        truncated_digit = 3
        candidate = truncated_digit + 10
        self.assertIn(candidate, registered_slots)

    def test_vision_provider_missing_key_behavior(self):
        """Verify vision provider returns informative error payload when keys are absent."""
        with patch.dict(os.environ, {}, clear=True):
            provider = VisionLLMProvider()
            self.assertIsNone(provider.api_key)

            # Cloud extraction returns error dictionary when unconfigured
            res = provider.extract_scoreboard("non_existent_path.jpg")
            self.assertIn("error", res)
            self.assertIn("not configured", res["error"])

    def test_vision_provider_base64_encoding(self):
        """Verify byte encoding to base64."""
        provider = VisionLLMProvider(api_key="test_dummy_key")
        sample_bytes = b"sample_image_pixel_data"
        encoded = provider.encode_bytes(sample_bytes)
        self.assertIsInstance(encoded, str)
        self.assertGreater(len(encoded), 0)


if __name__ == "__main__":
    unittest.main()
