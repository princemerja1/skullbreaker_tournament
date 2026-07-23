"""
Keeps local state so we:
  1. Discard stale/out-of-order frames using the monotonically-decreasing
     "Remaining" counter (protects against a mistimed scroll-frame overwriting
     newer data with older data).
  2. Only send a payload to the API when something actually changed, instead
     of hammering the webhook every capture tick.
  3. Enforce one-way transitions locally (kills only go up, alive->dead only)
     with multi-frame hysteresis smoothing to prevent 1-frame transient glitches.
"""
from dataclasses import dataclass, field
import config


@dataclass
class SlotState:
    team_id: str
    slot_index: int  # 0-3 within team
    player_id: str | None = None
    matched_name: str | None = None
    raw_ocr_name: str = ""
    eliminations: int = 0
    alive: bool = True
    alive_history: list[bool] = field(default_factory=list)


class StateTracker:
    def __init__(self):
        self.last_remaining: int | None = None
        self.last_remaining_teams: int | None = None
        self.last_zone_stage: int | None = None
        self.slots: dict[tuple[str, int], SlotState] = {}

    def is_stale(self, remaining: int | None) -> bool:
        if remaining is None:
            return False  # couldn't read it this frame - don't block on it
        if self.last_remaining is not None and remaining > self.last_remaining:
            return True  # remaining should only decrease within a match
        return False

    def update_remaining(self, remaining: int | None, remaining_teams: int | None, zone_stage: int | None = None):
        if remaining is not None:
            self.last_remaining = remaining
        if remaining_teams is not None:
            self.last_remaining_teams = remaining_teams
        if zone_stage is not None:
            self.last_zone_stage = zone_stage

    def merge_slot(self, team_id: str, slot_index: int, player_id, matched_name,
                    raw_ocr_name: str, eliminations: int, alive: bool) -> bool:
        """
        Merges a new OCR reading into local state with multi-frame hysteresis smoothing.
        Returns True if the merged state actually changed (i.e. worth sending).
        """
        key = (team_id, slot_index)
        existing = self.slots.get(key)

        if existing is None:
            initial_history = [alive]
            self.slots[key] = SlotState(
                team_id=team_id, slot_index=slot_index, player_id=player_id,
                matched_name=matched_name, raw_ocr_name=raw_ocr_name,
                eliminations=eliminations, alive=alive,
                alive_history=initial_history,
            )
            return True

        changed = False

        # 1. Monotonic eliminations rule (kills only increase)
        new_elims = max(existing.eliminations, eliminations)
        if new_elims != existing.eliminations:
            existing.eliminations = new_elims
            changed = True

        # 2. Multi-frame temporal state hysteresis for alive -> dead transition
        existing.alive_history.append(alive)
        if len(existing.alive_history) > 3:
            existing.alive_history.pop(0)

        # Require 2 consecutive dead readings in live mode (or 1 in single static test file mode)
        min_dead_confirmations = 1 if config.CAPTURE_MODE == "file" else 2
        dead_confirmations = sum(1 for is_a in existing.alive_history if not is_a)

        target_alive = existing.alive
        if existing.alive and dead_confirmations >= min_dead_confirmations:
            target_alive = False

        if target_alive != existing.alive:
            existing.alive = target_alive
            changed = True

        if player_id and existing.player_id != player_id:
            existing.player_id = player_id
            existing.matched_name = matched_name
            changed = True

        if raw_ocr_name and raw_ocr_name != existing.raw_ocr_name:
            existing.raw_ocr_name = raw_ocr_name
            changed = True

        return changed
