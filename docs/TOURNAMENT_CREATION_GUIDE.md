# Tournament Creation & Operations Guide

This guide explains how tournament administrators and organization owners set up championships, configure multi-stage qualifiers, assign groups, and manage match scores.

---

## 1. Creating a New Tournament

1. Navigate to `/admin/tournaments/new` or your organization dashboard at `/o/[orgSlug]/admin/tournaments/new`.
2. Configure basic tournament metadata:
   - **Tournament Name & Slug**: Unique URL-safe slug.
   - **Game**: BGMI, Free Fire, Valorant, etc.
   - **Format**: Multi-stage points qualifier or single-bracket knockout.
   - **Registration Prefix**: Custom prefix for assigned squad IDs (e.g. `OCC-S1`).
   - **Entry Fee & Prize Pool**: Free or fee-based with automated payment verification.

---

## 2. Multi-Stage Qualifier Pipeline

For tournaments with 32, 64, or 128+ teams:
1. Select an official bracket template or define custom stages in the **Stage Pipeline Editor**:
   - **Stage 1 (Round 1 Qualifiers)**: 2â€“8 groups, 16 squads each. Top teams qualify.
   - **Stage 2 (Semi-Finals)**: Group winners battle for finals slots.
   - **Stage 3 (Grand Finals)**: Top 16 finalists compete for the prize pool.
2. **Group Draw & Seeding**:
   - Use **Serpentine Seeding** to distribute high-seeded squads fairly across groups.
   - Preview group draws before publishing to participants.

---

## 3. Match Operations & Room Management

1. From `/admin/tournaments/[id]`, click **Create Match**.
2. Assign the match to a specific stage and group.
3. Input map name (Erangel, Miramar, Solara, etc.) and scheduled match time.
4. Input **Room ID** and **Room Password** when ready to distribute to squad captains.

---

## 4. Scorekeeping & Result Ingest

- **OCR Ingest**: When running the Python OCR client, match scores sync automatically to `/api/match-update`.
- **Manual Scorekeeper**:
  - Enter total kills and placement rank per team.
  - The qualifier engine automatically computes tiebreakers (total points, finishes, and WWCDs).
  - Snapshot stage standings to advance qualified teams to the next stage.

