"""
Fetches and caches match roster ONCE at startup, keyed by room_slot (the
big colored digit in the team panel). This is the load-bearing design
decision from our earlier discussion: team identity comes from OCR'ing a
single high-contrast digit and doing a direct dict lookup, NOT from fuzzy-
matching a team name. Fuzzy matching is reserved entirely for player names
within an already-known team (max 4 candidates).
"""
import api_client


class TeamCache:
    def __init__(self, match_id: str):
        self.match_id = match_id
        self.by_room_slot: dict[int, dict] = {}
        self._load()

    def _load(self):
        data = api_client.get_match_details(self.match_id)
        teams_by_id = {t["id"]: t for t in data["teams"]}

        players_by_team: dict[str, list[dict]] = {}
        for p in data["players"]:
            players_by_team.setdefault(p["tournament_team_id"], []).append(
                {"id": p["id"], "player_name": p["player_name"]}
            )

        for team_id, team in teams_by_id.items():
            room_slot = team.get("room_slot")
            if room_slot is None:
                continue
            self.by_room_slot[int(room_slot)] = {
                "team_id": team_id,
                "team_name": team.get("team_name"),
                "players": players_by_team.get(team_id, []),
            }

        print(f"[team_cache] Loaded {len(self.by_room_slot)} teams for match {self.match_id}: "
              f"room slots {sorted(self.by_room_slot.keys())}")

    def lookup(self, room_slot: int) -> dict | None:
        return self.by_room_slot.get(room_slot)
