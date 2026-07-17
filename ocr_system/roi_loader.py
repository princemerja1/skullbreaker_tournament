"""
Loads roi_profile.json and, given a frame of arbitrary size, computes the
actual pixel crop boxes for:
  - remaining_box, team_count_box
  - each of the 9 slots -> team_number_box (row 0 only)
  - each of the 9 slots x 4 rows -> name_box, elim_box

Coordinates in the profile are fractions of the frame at calibration time,
so this works even if the scrcpy window has since been resized (as long as
aspect ratio is preserved - if the user drastically changes aspect ratio,
recalibrate).
"""
import json
from dataclasses import dataclass


@dataclass
class Box:
    x0: int
    y0: int
    x1: int
    y1: int

    def crop(self, frame):
        return frame[self.y0:self.y1, self.x0:self.x1]


class RoiLayout:
    def __init__(self, profile_path: str, frame_w: int, frame_h: int):
        with open(profile_path) as f:
            self.profile = json.load(f)
        self.w = frame_w
        self.h = frame_h

    def _abs_box(self, tl_frac, br_frac) -> Box:
        return Box(
            x0=int(tl_frac[0] * self.w),
            y0=int(tl_frac[1] * self.h),
            x1=int(br_frac[0] * self.w),
            y1=int(br_frac[1] * self.h),
        )

    def remaining_box(self) -> Box:
        b = self.profile["remaining_box"]
        return self._abs_box(b["top_left"], b["bottom_right"])

    def team_count_box(self) -> Box:
        b = self.profile["team_count_box"]
        return self._abs_box(b["top_left"], b["bottom_right"])

    def _grid_box(self) -> Box:
        g = self.profile["grid"]
        return self._abs_box(g["top_left"], g["bottom_right"])

    def slot_cell_box(self, row: int, col: int) -> Box:
        """row, col are 0-indexed within the 3x3 visible grid."""
        grid = self._grid_box()
        rows = self.profile["grid"]["rows"]
        cols = self.profile["grid"]["cols"]
        cell_w = (grid.x1 - grid.x0) / cols
        cell_h = (grid.y1 - grid.y0) / rows
        x0 = int(grid.x0 + col * cell_w)
        x1 = int(grid.x0 + (col + 1) * cell_w)
        y0 = int(grid.y0 + row * cell_h)
        y1 = int(grid.y0 + (row + 1) * cell_h)
        return Box(x0, y0, x1, y1)

    def slot_row_boxes(self, row: int, col: int, sub_row: int):
        """
        Returns (team_number_box_or_None, name_box, elim_box) for the given
        sub_row (0=leader..3) within grid cell (row, col).
        team_number_box is only non-None when sub_row == 0.
        """
        cell = self.slot_cell_box(row, col)
        layout = self.profile["cell_layout"]
        rows_per_slot = layout["rows_per_slot"]
        row_h = (cell.y1 - cell.y0) / rows_per_slot
        ry0 = int(cell.y0 + sub_row * row_h)
        ry1 = int(cell.y0 + (sub_row + 1) * row_h)

        cell_w = cell.x1 - cell.x0
        name_x0 = cell.x0 + int(layout["name_col_start"] * cell_w)
        name_x1 = cell.x0 + int(layout["name_col_end"] * cell_w)
        elim_x0 = cell.x0 + int(layout["elim_col_start"] * cell_w)
        elim_x1 = cell.x0 + int(layout["elim_col_end"] * cell_w)

        name_box = Box(name_x0, ry0, name_x1, ry1)
        elim_box = Box(elim_x0, ry0, elim_x1, ry1)

        team_num_box = None
        if sub_row == 0:
            tn_x1 = cell.x0 + int(layout["team_num_col_end"] * cell_w)
            team_num_box = Box(cell.x0, ry0, tn_x1, ry1)

        return team_num_box, name_box, elim_box

    def all_slots(self):
        """Yields (grid_row, grid_col) for the 9 visible cells, top-left to bottom-right."""
        rows = self.profile["grid"]["rows"]
        cols = self.profile["grid"]["cols"]
        for r in range(rows):
            for c in range(cols):
                yield r, c
