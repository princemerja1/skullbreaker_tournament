# QUALIFIER STATE MODEL & LIFECYCLE
## Agent 2: Qualifier Product Architect

---

## 1. Dual-Hierarchy State Architecture

In a professional esports platform, state cannot be modeled as a single flat string. A qualifier consists of **Tournament-level status**, **Stage-level status**, and **Match/Result status**.

```
TOURNAMENT LEVEL:
[UPCOMING] ➔ [REGISTRATION] ➔ [REGISTRATION_LOCKED] ➔ [ONGOING] ➔ [COMPLETED] ➔ [ARCHIVED]
                                                            │
    ┌───────────────────────────────────────────────────────┴────────────────────────────┐
    ▼                                                                                    ▼
STAGE 1 (Qualifiers)                                                             STAGE 2 (Finals)
[DRAFT]                                                                          [PENDING_UPSTREAM]
   │                                                                                     │
   ▼                                                                                     ▼
[CONFIGURATION_LOCKED]                                                           [CONFIGURATION_LOCKED]
   │                                                                                     │
   ▼                                                                                     ▼
[DRAW_PREVIEW]                                                                   [DRAW_PREVIEW]
   │                                                                                     │
   ▼                                                                                     ▼
[DRAW_LOCKED]                                                                    [DRAW_LOCKED]
   │                                                                                     │
   ▼                                                                                     ▼
[MATCHES_SCHEDULED]                                                              [MATCHES_SCHEDULED]
   │                                                                                     │
   ▼                                                                                     ▼
[LIVE_SCORING] ◄─── (Matches: Scheduled ➔ Live ➔ Completed)                      [LIVE_SCORING]
   │                                                                                     │
   ▼                                                                                     ▼
[ALL_MATCHES_COMPLETED]                                                          [ALL_MATCHES_COMPLETED]
   │                                                                                     │
   ▼                                                                                     ▼
[STANDINGS_AUDITED] (All ties resolved)                                          [STANDINGS_AUDITED]
   │                                                                                     │
   ▼                                                                                     ▼
[ADVANCEMENT_PREVIEW]                                                            [FINAL_PODIUM_PREVIEW]
   │                                                                                     │
   ▼                                                                                     ▼
[STAGE_COMPLETED] ═══════════════════════════════════════════════════════════════►[STAGE_COMPLETED]
(Snapshots frozen, teams promoted)                                              (Tournament Completed)
```

---

## 2. Definitive Stage State Machine

| State | Allowed Previous | Next Allowed | Mutation Capabilities | Safety Invariants |
|---|---|---|---|---|
| **DRAFT / PENDING** | None / Prior stage | `CONFIGURATION_LOCKED` | Name, teams_per_group, qualify_count, seeding method, point system, carry-forward. | Cannot draw groups. No matches can be played. |
| **CONFIGURATION_LOCKED** | `DRAFT`, `DRAW_PREVIEW` | `DRAW_PREVIEW`, `DRAFT` | Teams assigned to stage. Configuration parameters locked. | Teams must be verified. Total teams must match pipeline arithmetic. |
| **DRAW_PREVIEW** | `CONFIGURATION_LOCKED` | `DRAW_LOCKED`, `CONFIGURATION_LOCKED` | Shuffle groups, drag-and-drop manual group swapping. | Ephemeral preview only. No production DB rows committed until approved. |
| **DRAW_LOCKED** | `DRAW_PREVIEW` | `MATCHES_SCHEDULED`, `DRAW_PREVIEW` (reset) | Generate matches, assign lobby rooms and passwords. | Group membership is frozen. `stage_group_teams` rows committed. |
| **MATCHES_SCHEDULED** | `DRAW_LOCKED` | `LIVE_SCORING` | Match times, maps, room IDs, passwords editable. | At least 1 match exists per group. |
| **LIVE_SCORING** | `MATCHES_SCHEDULED` | `ALL_MATCHES_COMPLETED` | Enter/edit match scores, record penalties, recalculate standings. | Scores update `stage_group_teams` automatically via idempotent aggregator. |
| **ALL_MATCHES_COMPLETED** | `LIVE_SCORING` | `STANDINGS_AUDITED`, `LIVE_SCORING` | Re-score match (if correction needed). | Every scheduled match in the stage must have status = `completed`. |
| **STANDINGS_AUDITED** | `ALL_MATCHES_COMPLETED` | `ADVANCEMENT_PREVIEW` | Resolve cutoff ties (manual rule or tiebreaker match). | Tiebreaker cascade evaluated. Zero unresolved ties at cutoff rank `N`. |
| **ADVANCEMENT_PREVIEW** | `STANDINGS_AUDITED` | `STAGE_COMPLETED`, `STANDINGS_AUDITED` | Inspect advancing roster and carry-forward points. | Read-only simulation of next stage seeding. |
| **STAGE_COMPLETED** | `ADVANCEMENT_PREVIEW` | `LIVE_SCORING` *(Superadmin Reopen Only)* | None (Stage is read-only). Snapshot persisted. | Roster and scores 100% immutable. Teams written to next stage. |

---

## 3. Team Status Lifecycle within a Qualifier

A team also transitions through specific micro-states throughout a stage:

```
[REGISTERED]
     │
     ▼ (Payment Approved)
[VERIFIED] ─── (Rules Infraction) ───► [DISQUALIFIED] (Permanent or Appealable)
     │
     ▼ (Group Draw Approved)
[SEEDED_IN_GROUP] (Assigned group_id, seed slot)
     │
     ▼ (Matches in progress)
[COMPETING] (Accumulating points, kills, WWCDs)
     │
     ├─────────────────────────────────┬────────────────────────────────┐
     ▼ (Rank <= Cutoff)                ▼ (Rank = Cutoff tied)           ▼ (Rank > Cutoff)
[QUALIFIED_PENDING]             [CUTOFF_TIED]                    [ELIMINATED_PENDING]
     │                                 │                                │
     ▼ (Stage Completed)               ▼ (Admin Tiebreak)               ▼ (Stage Completed)
[ADVANCED_TO_NEXT_STAGE]        [RESOLVED_QUALIFIED / ELIM]      [ELIMINATED]
```

---

## 4. State Invariants & Failure Guards

1. **The Upstream Guard:** Stage $N$ cannot enter `DRAW_LOCKED` until Stage $N-1$ has achieved `STAGE_COMPLETED` (unless Stage $N$ receives direct wildcard registrations).
2. **The Result Guard:** A stage cannot transition to `STANDINGS_AUDITED` if any match has a status of `scheduled` or `live`, or if any team is missing score rows.
3. **The Tiebreaker Guard:** `ADVANCEMENT_PREVIEW` is strictly blocked if `detectCutoffTies()` returns length $> 0$.
4. **The Snapshot Invariant:** Upon entering `STAGE_COMPLETED`, a row in `qualification_snapshots` MUST be successfully inserted within the same logical transaction as the stage status update.
5. **The Superadmin Privilege:** Transitioning from `STAGE_COMPLETED` back to `LIVE_SCORING` (Reopening) requires `superadmin` role credentials and generates an emergency audit entry.
