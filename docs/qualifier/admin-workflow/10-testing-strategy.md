# 10 — Testing Strategy
## Agent 9: QA / Testing Architect

---

## 1. Testing Stack

| Type | Tool | Status |
|------|------|--------|
| Unit tests | Vitest (or Jest) | NEW — Not currently set up |
| Integration tests | Vitest + Supabase test client | NEW |
| E2E tests | Playwright | NEW |
| Manual testing | Admin dashboard | EXISTING |

**Note:** The project currently has **zero automated tests**. This is acceptable for an early-stage product but becomes a risk as the qualifier system adds complexity. The testing strategy below prioritizes high-impact tests first.

---

## 2. Test Priority Matrix

| Priority | Area | Risk if Untested |
|----------|------|-----------------|
| 🔴 P0 | Score aggregation idempotency | Data corruption, wrong rankings |
| 🔴 P0 | Tie-breaker cascade correctness | Wrong team qualifies |
| 🔴 P0 | Qualification determination | Wrong teams advance |
| 🔴 P0 | State machine transitions | Invalid stage states |
| 🟡 P1 | Points carry-forward | Incorrect starting points in next stage |
| 🟡 P1 | Group draw distribution | Unbalanced groups |
| 🟡 P1 | Promotion to next stage | Missing or duplicate teams |
| 🟡 P1 | Disqualification effects on ranking | DQ'd team still qualifies |
| 🟢 P2 | Audit logging | Missing audit trail |
| 🟢 P2 | UI state management | Form bugs |
| 🟢 P2 | Edge case handling | Unexpected errors |

---

## 3. Unit Tests

### 3A. `qualifier-engine.test.ts`

```typescript
describe("applyTieBreakers", () => {
  it("sorts by total_points DESC as primary criterion", () => {})
  it("uses total_kills as secondary when points are tied", () => {})
  it("uses wwcd_count as tertiary when points and kills are tied", () => {})
  it("uses best_match_score as quaternary when all above are tied", () => {})
  it("returns 0 (unresolvable) when all criteria are identical", () => {})
  it("always places disqualified teams last", () => {})
  it("handles empty input array", () => {})
  it("handles single team", () => {})
  it("is stable sort (preserves order of equal elements)", () => {})
})

describe("validateStageTransition", () => {
  it("allows pending → group_draw", () => {})
  it("allows group_draw → ongoing", () => {})
  it("allows ongoing → completed", () => {})
  it("allows completed → ongoing (reopen)", () => {})
  it("rejects pending → ongoing (skip group_draw)", () => {})
  it("rejects pending → completed", () => {})
  it("rejects completed → pending", () => {})
  it("rejects completed → group_draw", () => {})
  it("allows group_draw → group_draw (redo)", () => {})
})

describe("detectCutoffTies", () => {
  it("returns empty array when no ties at cutoff", () => {})
  it("detects tie when teams at cutoff-1 and cutoff have identical stats", () => {})
  it("returns empty when cutoff is 0", () => {})
  it("returns empty when cutoff >= team count", () => {})
  it("detects multiple ties at cutoff boundary", () => {})
})

describe("determineQualification", () => {
  it("marks top N teams as qualified", () => {})
  it("marks remaining as not qualified", () => {})
  it("handles qualify_count > team count (all qualify)", () => {})
  it("handles qualify_count = 0 (none qualify)", () => {})
  it("excludes DQ teams from qualification regardless of rank", () => {})
  it("flags ties at cutoff boundary", () => {})
  it("creates qualification_snapshot", () => {})
})
```

### 3B. `score-aggregation.test.ts`

```typescript
describe("aggregateGroupScores", () => {
  it("correctly sums points from all completed matches in the group", () => {})
  it("correctly sums kills from all completed matches", () => {})
  it("counts WWCD (placement = 1) correctly", () => {})
  it("finds the best single match score correctly", () => {})
  it("counts matches_played correctly", () => {})
  it("ignores matches with status != 'completed'", () => {})
  it("handles team with 0 match results (new to group)", () => {})
  it("is idempotent: same result after 1 call and 100 calls", () => {})
  it("handles penalty_points correctly in aggregation", () => {})
  it("updates stage_group_teams rows correctly", () => {})
})
```

---

## 4. Integration Tests

### 4A. Full Qualification Lifecycle

```typescript
describe("Qualifier Lifecycle Integration", () => {
  // Setup: Create tournament with 32 verified teams
  
  it("Phase 1: Auto-defines a 2-stage pipeline (Qualifier → Finals)", async () => {
    // autoDefineStagesAction creates 2 stages
    // Stage 1: 2 groups of 16, qualify 8 per group
    // Stage 2: 1 group of 16 (finals)
  })

  it("Phase 2: Generates groups for Stage 1 with random seeding", async () => {
    // generateStageGroups creates 2 groups
    // Each group has 16 teams
    // No team appears in both groups
  })

  it("Phase 3: Scores 6 matches per group", async () => {
    // Create 6 matches per group
    // Save scores for each match
    // Verify aggregation after each save
  })

  it("Phase 4: Completes Stage 1 and promotes top 8 from each group", async () => {
    // completeStage triggers auto-qualification
    // Top 8 from each group marked as qualified
    // 16 teams promoted to Stage 2
    // Stage 2 has 1 group of 16
  })

  it("Phase 5: Verifies carry-forward points (when enabled)", async () => {
    // If stage.points_carry_forward = true
    // Teams enter Stage 2 with their Stage 1 total_points
  })

  it("Phase 6: Final stage completion determines winner", async () => {
    // Score finals matches
    // Complete finals stage
    // Tournament marked as completed
    // Rank 1 team is the winner
  })
})
```

### 4B. Disqualification During Qualifier

```typescript
describe("Disqualification During Qualifier", () => {
  it("DQ'd team drops to bottom of rankings", async () => {})
  it("DQ'd team cannot qualify even if in top N", async () => {})
  it("DQ'd team's scores are excluded from aggregation", async () => {})
  it("Requalification after DQ shifts cutoff correctly", async () => {})
  it("DQ'd team removed from next stage if already promoted", async () => {})
})
```

---

## 5. Database Tests

```typescript
describe("Database Constraints", () => {
  it("unique_team_per_group: Cannot insert same team in same group twice", async () => {})
  it("unique_stage_order: Cannot have two stages with same order in a tournament", async () => {})
  it("unique_group_order: Cannot have two groups with same order in a stage", async () => {})
  it("CASCADE: Deleting stage deletes its groups and group_teams", async () => {})
  it("CASCADE: Deleting group deletes its group_teams", async () => {})
  it("FK: Cannot insert stage_group_teams with non-existent team_id", async () => {})
  it("FK: Cannot insert stage_group_teams with non-existent stage_group_id", async () => {})
  it("CHECK: Stage status must be valid enum value", async () => {})
  it("CHECK: Stage type must be valid enum value", async () => {})
})
```

---

## 6. Security Tests

```typescript
describe("Authorization", () => {
  it("Unauthenticated user cannot call stage-actions", async () => {})
  it("Authenticated non-admin user cannot call stage-actions", async () => {})
  it("tournament_admin can create/edit/complete stages", async () => {})
  it("tournament_admin CANNOT reopen completed stages", async () => {})
  it("Only superadmin can reopen completed stages", async () => {})
  it("Only superadmin can view audit logs", async () => {})
})

describe("Data Integrity", () => {
  it("Score aggregation cannot be triggered by non-admin", async () => {})
  it("Audit logs cannot be modified or deleted", async () => {})
  it("Qualification snapshots cannot be modified or deleted", async () => {})
})
```

---

## 7. Concurrency Tests

```typescript
describe("Concurrent Operations", () => {
  it("Two simultaneous score saves produce correct aggregation", async () => {
    // Save scores for match A and match B simultaneously
    // Both in the same group
    // After both complete, verify group standings reflect both matches
  })
  
  it("Score save during stage completion uses fresh data", async () => {
    // Start completing stage (which recalculates)
    // Simultaneously save a score
    // Verify final qualification reflects all scores
  })
  
  it("Two group draw requests don't create duplicate groups", async () => {
    // Call generateStageGroups twice rapidly
    // Second call should clear and recreate (not duplicate)
  })
})
```

---

## 8. E2E Test Cases (Playwright)

```typescript
describe("Admin Qualifier Workflow E2E", () => {
  test("Create tournament → Define stages → Draw groups → Score matches → Complete stage → Promote teams", async ({ page }) => {
    // Full happy path through admin UI
  })

  test("Group draw preview shows correct team distribution", async ({ page }) => {
    // Trigger group draw in preview mode
    // Verify teams are evenly distributed
    // Approve draw
  })

  test("Advancement preview shows correct cutoff and qualified teams", async ({ page }) => {
    // Score all matches
    // Open advancement preview
    // Verify cutoff line position
    // Verify qualified team list
  })

  test("Audit log records all admin actions", async ({ page }) => {
    // Perform several admin actions
    // Navigate to audit log viewer
    // Verify all actions are recorded with correct details
  })
})

describe("Public Qualifier Experience E2E", () => {
  test("Group standings page shows correct rankings", async ({ page }) => {})
  test("Qualification badges appear correctly", async ({ page }) => {})
  test("Bracket view shows advancement paths", async ({ page }) => {})
  test("Leaderboard group tabs filter correctly", async ({ page }) => {})
})
```

---

## 9. Manual Test Checklist

- [ ] Create a tournament with 48 teams
- [ ] Auto-define 3-stage pipeline
- [ ] Generate groups for Stage 1 (3 groups of 16)
- [ ] Preview groups before approving
- [ ] Create and score 6 matches per group
- [ ] Verify group standings update after each match
- [ ] Complete Stage 1 → verify 4 teams per group qualify (12 total)
- [ ] Verify teams are promoted to Stage 2
- [ ] Verify Stage 2 has correct group configuration
- [ ] Score Stage 2 matches
- [ ] Complete Stage 2 → verify finals advancement
- [ ] Complete finals → verify tournament completion
- [ ] Disqualify a team mid-tournament → verify rankings adjust
- [ ] Grant a wildcard → verify team advances
- [ ] Reopen a completed stage → modify scores → re-complete
- [ ] Check audit log for all operations
- [ ] Check qualification snapshots for all stages
